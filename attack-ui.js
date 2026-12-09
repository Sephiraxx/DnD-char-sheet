/* Ataques en la pantalla de combate: tarjetas por arma, tirada de ataque y daño, y ajustes por arma. */
const AttackUI = (() => {
  'use strict';
  const A = Attacks;
  const MODES = {
    action: 'Acción · Atacar',
    bonus: 'Acción adicional · otra mano',
    reaction: 'Reacción · oportunidad',
    legendary: 'Legendaria',
  };
  let session = null; // ataque abierto: { itemId, mode, attacks, last }

  const rnd = sides => roll(sides)[0];
  const itemById = id => A.options(state).find(x => x.id === id);
  const dmgText = p =>
    `${/d/.test(p.dice) ? p.dice + (p.dmgMod ? ' ' + sign(p.dmgMod) : '') : Math.max(0, Number(p.dice) + p.dmgMod)} ${esc(p.type)}${p.extra ? ' + ' + esc(p.extra) : ''}${p.bonus ? ' + ' + esc(p.bonus.dice) + ' necrótico' : ''}`;

  const dmgDice = p =>
    /d/.test(p.dice) ? p.dice + (p.dmgMod ? ' ' + sign(p.dmgMod) : '') : String(Math.max(0, Number(p.dice) + p.dmgMod));

  function eligible(item, mode) {
    if (item.natural) return item.natural.slot === mode;
    if (mode === 'legendary') return false;
    const w = item.unarmed ? item.weapon : A.weaponOf(item);
    if (mode === 'bonus') return !item.unarmed && w.light && !w.ranged;
    if (mode === 'reaction') return !w.ranged;
    return true;
  }
  function reason(mode) {
    const c = Combat.data(state);
    if (mode === 'action' && c.active && c.onTurn && c.action?.startsWith('Atacar')) return '';
    return Combat.blocked(state, mode);
  }

  function choices(tab, row) {
    const n = A.attacksPerAction(state),
      why = reason(tab);
    const list = A.options(state)
      .filter(x => eligible(x, tab))
      .map(item => {
        const p = A.profile(state, item, { mode: tab });
        const w = p.weapon;
        const meta = [
          w.range
            ? (w.ranged ? 'Distancia ' : 'Arrojadiza ') + w.range + ' pies'
            : w.reachFeet
              ? 'Alcance ' + w.reachFeet + ' pies'
              : w.reach
                ? 'Alcance 10 pies'
                : '',
          w.versatile ? 'Versátil ' + w.versatile : '',
          ...(w.props || []).filter(x => !['Versátil', 'Arrojadiza', 'Alcance'].includes(x) && x),
        ].filter(Boolean);
        if (row)
          return row({
            name: item.name,
            meta: MODES[tab] + (tab === 'action' && n > 1 ? ' · ' + n + ' ataques' : ''),
            properties: meta.join(' · '),
            impact: sign(p.toHit),
            effect: dmgText(p),
            reason: why,
            rule: `<p>Impacto ${sign(p.toHit)} · ${dmgText(p)}.</p>${[meta, p.notes]
              .filter(x => x.length)
              .map(x => `<p>${esc(x.join(' · '))}</p>`)
              .join(
                '',
              )}${item.unarmed || item.natural ? '' : button('Ajustes', 'attack-settings', 'secondary', `data-id="${esc(item.id)}"`)}`,
            action: ['Atacar', 'attack-open', `data-id="${esc(item.id)}" data-mode="${tab}"`],
          });
        return `<article class="battle-choice attack-choice"><div><span class="eyebrow">${MODES[tab]}${tab === 'action' && n > 1 ? ' · ' + n + ' ataques' : ''}</span><h3>${esc(item.name)}</h3><div class="attack-stats"><span><small>Impacto</small><b>${sign(p.toHit)}</b></span><span><small>Daño</small><b>${dmgDice(p)}</b><em>${esc(p.type)}${p.extra ? ' + ' + esc(p.extra) : ''}${p.bonus ? ' + ' + esc(p.bonus.dice) + ' necrótico' : ''}</em></span></div>${meta.length ? `<p class="small">${esc(meta.join(' · '))}</p>` : ''}${p.notes.length ? `<p class="small muted">${esc(p.notes.join(' · '))}</p>` : ''}</div><div class="choice-bottom">${why ? `<p class="choice-reason">${esc(why)}</p>` : ''}<div class="actions">${item.unarmed || item.natural ? '' : button('Ajustes', 'attack-settings', 'secondary', `data-id="${esc(item.id)}"`)}${button('Atacar', 'attack-open', '', `data-id="${esc(item.id)}" data-mode="${tab}" ${why ? 'disabled' : ''}`)}</div></div></article>`;
      });
    return row ? list : list.join('');
  }

  function current() {
    const item = itemById(session.itemId);
    if (!item) throw Error('Esa arma ya no está en tu inventario.');
    const twoHands = Boolean(document.querySelector('#dialog-form [name=twoHands]')?.checked);
    const target = document.querySelector('#dialog-form [name=target]')?.value || null;
    const p = A.profile(state, item, { mode: session.mode, twoHands, target }),
      ammo = A.ammoFor(state, item),
      row = ammo?.rows.find(x => x.id === document.querySelector('#dialog-form [name=ammo]')?.value) || ammo?.next;
    // La munición mágica suma sus efectos a los del arma en este disparo (bono, daño extra, plateada…).
    return { item, ammoId: row?.id || '', p: A.withAmmo(p, row) };
  }
  // Daño extra del arma (o de la munición) que depende del objetivo: se marca al tirar el daño.
  // Si el daño es contra un tipo de criatura y el objetivo elegido es de ese tipo, la casilla viene marcada.
  const targetType = () => {
    const id = document.querySelector('#dialog-form [name=target]')?.value;
    return id ? TableUI.targets().monsters.find(f => f.id === id)?.creatureType || null : null;
  };
  function extraFields(p, type = targetType()) {
    const rows = (p.extraDamage || []).map((x, i) => [x, i]).filter(([x]) => x.vs || x.vsType);
    if (!rows.length) return '';
    const auto = MagicItems.autoExtras(p.extraDamage, type);
    return `<fieldset class="attack-riders"><legend>Daño extra del arma</legend>${rows
      .map(([x, i]) => {
        const kind = MagicItems.vsTypeOf(x);
        const when = kind ? 'contra ' + MagicItems.creatureLabel(kind) : x.vs;
        return `<label class="check"><input type="checkbox" name="weaponExtra" value="${i}" ${auto.includes(i) ? 'checked' : ''}>+${esc(MagicItems.extraText([{ ...x, vs: '' }]) || x.dice || x.flat)} · ${esc(when)}</label>`;
      })
      .join('')}</fieldset>`;
  }
  // Con dados propios: cuánto de la suma es de cada daño extra con dados (para aplicar bien su tipo).
  function extraDiceFields(p) {
    return (p.extraDamage || [])
      .map((x, i) => [x, i])
      .filter(([x]) => x.dice)
      .map(([x, i]) =>
        field(
          `De ese total, daño extra ${esc(MagicItems.extraText([x]))}`,
          'myExtra' + i,
          '',
          'number',
          'min="0" max="999" inputmode="numeric"',
        ),
      )
      .join('');
  }
  const extraPicked = () =>
    [...document.querySelectorAll('#dialog-form [name=weaponExtra]:checked')].map(x => Number(x.value));
  // Munición del arma: cuánta queda y cuál usar (la común primero; la mágica suma su bono).
  function ammoField(item, chosen = '') {
    const a = A.ammoFor(state, item);
    if (!a) return '';
    if (!a.total)
      return `<p class="small">No te quedan ${a.label} en el inventario. Anotalas en Equipo si tenés, o resolvelo con el DM.</p>`;
    const pickId = a.rows.some(r => r.id === chosen) ? chosen : a.next.id;
    const label = r => {
      const fx = [
        A.ammoBonus(r) ? `+${A.ammoBonus(r)} al ataque y al daño` : '',
        ...(r.magic ? MagicItems.fxLines(r.magic) : []),
      ].filter(Boolean);
      return `${r.name} × ${r.qty}${fx.length ? ` (${fx.join(', ')})` : ''}`;
    };
    return a.rows.length > 1
      ? select(
          `Munición · ${a.total} ${a.label}`,
          'ammo',
          a.rows.map(r => [r.id, label(r)]),
          pickId,
        )
      : `<p class="small">Munición: <b>${esc(label(a.rows[0]))}</b> · cada ataque gasta 1.</p><input type="hidden" name="ammo" value="${esc(a.rows[0].id)}">`;
  }
  // Ataques que permite este modo en el turno: los de la acción de Atacar, o uno.
  const cap = () => (session.mode === 'action' ? A.attacksPerAction(state) : 1);
  const rollKey = () => 'atk:' + session.mode;
  function drawLog() {
    const el = document.getElementById('attack-log');
    if (!el) return;
    const left = Combat.rollsLeft(state, rollKey(), cap());
    el.innerHTML =
      (session.log.length
        ? session.log.map(x => `<p class="${x.cls || ''}">${x.html}</p>`).join('')
        : '<p class="small muted">Tirá el ataque y después el daño si impacta.</p>') +
      (left === 0
        ? `<p class="small roll-locked">${UIIcons.html('lock')} Ya tiraste ${cap() > 1 ? 'los ' + cap() + ' ataques' : 'el ataque'} de ${session.mode === 'action' ? 'tu acción' : session.mode === 'bonus' ? 'tu acción adicional' : 'tu reacción'} en este turno. Si hay que repetir, el DM puede habilitarte otra tirada.</p>`
        : '');
    const submit = document.querySelector('#dialog-form button[type=submit]');
    if (submit) submit.disabled = left === 0;
    const dmg = document.querySelector('[data-action=attack-damage]');
    if (dmg) {
      dmg.disabled = !session.last;
      dmg.textContent = session.last?.crit ? 'Tirar daño crítico' : 'Tirar daño';
    }
  }

  // Registra el uso de acción, adicional o reacción la primera vez en este turno.
  function spendAction(name) {
    const c = Combat.data(state);
    if (session.spent || !c.active) return;
    if (session.mode === 'action') {
      if (c.action?.startsWith('Atacar')) return (session.spent = true);
      commit('Acción: Atacar con ' + name, s => Combat.use(s, 'action', 'Atacar'));
    } else if (session.mode === 'bonus')
      commit('Adicional: ataque con ' + name, s => Combat.use(s, 'bonus', 'Ataque con ' + name));
    else if (session.mode === 'reaction') {
      const label = itemById(session.itemId)?.natural ? 'Ataque' : 'Ataque de oportunidad';
      commit('Reacción: ' + label.toLowerCase() + ' con ' + name, s => Combat.use(s, 'reaction', label));
    }
    session.spent = true;
  }

  function open(id, mode) {
    const item = itemById(id);
    if (!item) throw Error('Arma no encontrada.');
    if (!eligible(item, mode)) throw Error('Ese ataque no se puede usar en ese momento.');
    const why = reason(mode);
    if (why) throw Error(why);
    // Reabrir la misma arma en el mismo turno conserva lo tirado (un impacto sin daño sigue pendiente).
    const turnNow = Combat.data(state).turn;
    session =
      session && session.itemId === id && session.mode === mode && session.turn === turnNow
        ? session
        : { itemId: id, mode, attacks: 0, last: null, log: [], spent: false, target: null, turn: turnNow };
    const foes = TableUI.targets().monsters;
    const p = A.profile(state, item, { mode, target: foes.length ? TableUI.preferredTarget(foes) : null }),
      w = p.weapon,
      n = mode === 'action' ? A.attacksPerAction(state) : 1;
    const pendingSmite = session.last?.smite && session.last.profile.riders?.find(r => r.id === 'thunderous-smite');
    if (pendingSmite && !p.riders.some(r => r.id === pendingSmite.id)) p.riders.push(pendingSmite);
    const reach = w.reachFeet ?? (w.reach ? 10 : 5);
    const ownDamage = item.natural
      ? [[p.dice, p.type], ...p.extraRows]
          .map(([formula, type], i) =>
            /d/.test(formula)
              ? field(
                  'Suma de mis dados · ' + type,
                  i ? 'myDamage' + i : 'myDamage',
                  '',
                  'number',
                  'min="0" max="9999" inputmode="numeric"',
                )
              : '',
          )
          .join('')
      : field('Suma de mis dados de daño', 'myDamage', '', 'number', 'min="0" max="999" inputmode="numeric"');
    modal(
      (mode === 'reaction' && !item.natural ? 'Ataque de oportunidad con ' : 'Atacar con ') + item.name,
      `<p>${mode === 'action' && n > 1 ? `Tu acción de Atacar permite <b>${n} ataques</b>; podés repartirlos entre objetivos y moverte entre ellos.` : item.natural ? esc(dmgText(p)) : mode === 'bonus' ? 'Ataque con la otra mano: requiere haber atacado con un arma ligera en la otra mano en este turno.' : mode === 'reaction' ? 'Cuando un enemigo sale de tu alcance usando su movimiento.' : 'Un ataque con tu acción de Atacar.'}</p>
      ${foes.length ? select('Objetivo', 'target', [...foes.map(f => [f.id, f.name + ' · ' + TableUI.statusLabel(f.status)]), ['', 'Otro objetivo (lo resuelve la mesa)']], TableUI.preferredTarget(foes)) : ''}
      ${RollUI.d20Fields(RollUI.boardMods(RollUI.conditionMods(state, 'attack', p.ability), { ranged: !!w.ranged || (!!w.range && (TableUI.boardContext()?.distance || 0) > reach), reach }), '', { kind: 'attack', physical: false })}
      <div id="attack-ammo">${ammoField(item)}</div>
      <div id="attack-riders">${riderFields(p)}</div>
      <div id="attack-extra">${extraFields(A.withAmmo(p, A.ammoFor(state, item)?.next), foes.find(f => f.id === TableUI.preferredTarget(foes))?.creatureType || null)}</div>
      ${w.versatile && mode !== 'bonus' ? `<label class="check"><input type="checkbox" name="twoHands">A dos manos (${esc(w.versatile)})</label>` : ''}
      <details class="physical-dice"><summary>Uso mis propios dados</summary><p class="small">Escribí lo que salió en la mesa y la ficha suma tus bonos. Con ventaja o desventaja, anotá el d20 que conservás. En un crítico, sumá todos los dados duplicados.</p><div class="form-grid">${field('Mi d20', 'myD20', '', 'number', 'min="1" max="20" inputmode="numeric"')}${ownDamage}${p.riders.some(r => r.id === 'thunderous-smite') ? `${field('Con dados propios: de ese total, daño de Castigo atronador', 'mySmiteDamage', '', 'number', 'min="0" max="999" inputmode="numeric"')}` : ''}</div><div id="attack-extra-dice" class="form-grid">${item.natural ? '' : extraDiceFields(A.withAmmo(p, A.ammoFor(state, item)?.next))}</div></details>
      ${UIDialog.section(`<h3>Daño</h3>${UIDialog.note('Al aplicar el daño, se tienen en cuenta las resistencias, inmunidades y vulnerabilidades del objetivo.')}<div class="attack-log dialog-result" id="attack-log" aria-live="polite"></div>
      <div class="actions">${button('Tirar daño', 'attack-damage', 'secondary', 'disabled')}</div>`)}`,
      () => {
        attack();
        return false;
      },
      'Tirar ataque',
    );
    // Otra munición puede traer otro daño extra.
    document.querySelector('#dialog-form [name=ammo]')?.addEventListener('change', () => {
      const shot = current().p,
        box = document.getElementById('attack-extra'),
        dice = document.getElementById('attack-extra-dice');
      if (box) box.innerHTML = extraFields(shot);
      if (dice) dice.innerHTML = extraDiceFields(shot);
    });
    drawLog();
    document.querySelector('#dialog-form [name=target]')?.addEventListener('change', () => {
      const box = document.getElementById('attack-riders');
      if (box) box.innerHTML = riderFields(current().p);
      const extra = document.getElementById('attack-extra');
      if (extra) extra.innerHTML = extraFields(current().p);
    });
  }

  // Daño extra de la subclase: casillas que se suman al tirar daño. Las de «una vez por turno» vienen
  // marcadas hasta usarlas en el turno.
  function riderFields(p) {
    if (!p.riders?.length) return '';
    return `<fieldset class="attack-riders"><legend>Daño extra de tus rasgos</legend>${p.riders
      .map(
        r =>
          `<label class="check"><input type="checkbox" name="rider" value="${esc(r.id)}" ${r.available ? (r.checked !== false ? 'checked' : '') : 'disabled'}>${esc(r.label)}: +${esc([r.dice, r.flat].filter(Boolean).join(' + '))}${r.type ? ' ' + esc(Defenses.label(r.type)) : ''}${r.once ? (r.available ? ' · una vez por turno' : ' · ya usado este turno') : ''}${r.cost ? ` · gasta ${esc(r.cost.label)} (quedan ${r.cost.left})` : ''}</label>`,
      )
      .join('')}</fieldset>`;
  }
  function attack() {
    const { item, p, ammoId } = current();
    let shot = '';
    const heroic = Boolean(document.querySelector('#dialog-form [name=heroic]')?.checked);
    let adv = document.querySelector('#dialog-form [name=adv]:checked')?.value || '';
    if (heroic) adv = adv === 'dis' ? '' : 'adv';
    const form = new FormData(document.getElementById('dialog-form'));
    const extra = RollUI.readBonus(form),
      target = form.get('target') || '',
      foe = target && TableUI.targets().monsters.find(f => f.id === target);
    const input = takeInput('myD20', 1, 20);
    const mine = input === null ? null : characterD20(input);
    // En combate, cada ataque se tira una sola vez (el DM puede habilitar otra tirada).
    if (item.natural) {
      const ctx = TableUI.boardContext();
      if (target && [ctx?.characterId, ctx?.combatantId].includes(target)) {
        const range = p.weapon.ranged || ctx.distance > p.reach ? p.range : null;
        if (ctx.distance > (range?.[1] ?? p.reach)) throw Error('El objetivo está fuera de alcance.');
        if (range && ctx.distance > range[0]) adv = adv === 'adv' ? '' : 'dis';
      }
    }
    if (session.mode !== 'legendary')
      commit('Tirada de ataque con ' + item.name, s => Combat.takeRoll(s, rollKey(), cap()));
    spendAction(item.name);
    const r =
        mine === null
          ? A.rollAttack(p, adv, () => characterD20())
          : {
              rolls: [mine],
              kept: mine,
              total: mine + p.toHit,
              crit: mine >= (p.crit || 20),
              fumble: mine === 1,
              physical: true,
            },
      n = session.mode === 'action' ? A.attacksPerAction(state) : 1;
    r.total += extra.total;
    const rolledDice = r.physical ? RollDice.faces(20, [input]) : RollDice.d20(r.rolls, r.kept);
    session.attacks++;
    session.last = r.fumble ? null : { crit: r.crit, profile: p };
    const label = `Ataque ${session.attacks}${n > 1 ? ' de ' + n : ''}`;
    const dice =
      (r.rolls.length > 1 ? `d20 ${r.rolls.join(' / ')} → ${r.kept}` : `d20 ${r.kept}`) +
      (r.physical ? ' (dado físico)' : '') +
      extra.text;
    const entry = {
      html: `<b>${label}:</b> ${dice} ${sign(p.toHit)}${p.ammoBonus ? ` <span class="muted">(incluye +${p.ammoBonus} de la munición)</span>` : ''} = <b>${r.total}</b>${r.crit ? ' · <b>¡Crítico!</b>' : r.fumble ? ' · Pifia: falla automáticamente' : ''}${session.attacks > n ? ' <span class="muted">(más ataques que los de tu acción: confirmalo con el DM)</span>' : ''}`,
      cls: r.crit ? 'crit' : r.fumble ? 'fumble' : '',
    };
    const landed = RollFX.show({
      label: label + ' · ' + item.name + (foe ? ' → ' + foe.name : ''),
      total: r.total,
      face: r.kept,
      detail: dice + ' ' + sign(p.toHit),
      crit: r.crit,
      fumble: r.fumble,
    });
    // Con objetivo, el impacto lo decide el servidor (CA oculta); sin objetivo, la mesa.
    const verdict = foe
      ? TableUI.resolveTarget(target, r.total, r.kept, 'Ataque con ' + item.name, r.crit, {
          rolls: r.rolls,
          dice: rolledDice,
        }).catch(err => {
          toast(err.message);
          return null;
        })
      : Promise.resolve(null);
    if (foe) session.last = null;
    Promise.all([landed, verdict]).then(async ([, out]) => {
      if (out) {
        entry.html += out.hit ? ` → <b>impacta a ${esc(out.name)}</b>` : ` → <b>falla contra ${esc(out.name)}</b>`;
        entry.cls = out.hit ? entry.cls || 'hit' : 'fumble';
        session.last = out.hit ? { crit: r.crit, profile: p, attack: { total: r.total, natural: r.kept } } : null;
        session.target = out.hit ? target : null;
        if (out.hit && session.last) {
          const last = session.last;
          last.smitePromise = globalThis.BoardPlayer?.weaponHit(target, {
            melee: !item.unarmed && !p.weapon.ranged,
            reach: p.reach ?? (p.weapon.reach ? 10 : 5),
          }).catch(err => toast(err.message));
          last.smite = await last.smitePromise;
        }
      } else {
        // Sin respuesta del servidor: se resuelve en la mesa como un ataque sin objetivo.
        session.target = null;
        if (foe && !r.fumble) session.last = { crit: r.crit, profile: p };
      }
      session.log.unshift(entry);
      drawLog();
    });
    commit(
      `${item.name}: ataque ${dice} ${sign(p.toHit)} = ${r.total}${r.crit ? ' (crítico)' : ''}${heroic ? ' (Inspiración)' : ''}`,
      s => {
        if (heroic) s.heroicInspiration = false;
        RollUI.spendBonus(s, extra.ids);
        shot = A.spendAmmo(s, item, ammoId);
        Effects.endSanctuary?.(s);
      },
    );
    // Munición: actualiza lo que queda y avisa cuando se termina.
    const left = A.ammoFor(state, item),
      ammoBox = document.getElementById('attack-ammo');
    if (ammoBox && left) ammoBox.innerHTML = ammoField(item, ammoId);
    if (shot && left && !left.total) toast(`Se te terminaron las ${left.label}.`);
    document.querySelectorAll('#dialog-form [name=bonusDie]:checked').forEach(x => x.closest('.bonus-die').remove());
    const box = document.querySelector('#dialog-form [name=heroic]');
    if (heroic && box) box.closest('label').remove();
    if (!foe)
      TableUI.shareRoll({
        label: 'Ataque con ' + item.name + (r.crit ? ' (crítico)' : ''),
        rolls: r.rolls,
        dice: rolledDice,
        bonus: p.toHit,
        total: r.total,
        physical: Boolean(r.physical),
      });
  }

  async function damage() {
    if (!session?.last) throw Error('Tirá primero un ataque que no sea pifia.');
    const shot = current(),
      { item } = shot,
      p = A.pickExtras(shot.p, extraPicked());
    if (session.last.smitePromise) session.last.smite = await session.last.smitePromise;
    // Tirar daño confirma el impacto cuando lo resuelve la mesa.
    else if (!session.target && session.last.smite === undefined)
      session.last.smite = await globalThis.BoardPlayer?.weaponHit(null, {
        melee: !item.unarmed && !p.weapon.ranged,
        reach: p.reach ?? (p.weapon.reach ? 10 : 5),
      });
    const smite = session.last.profile.riders?.find(r => r.id === 'thunderous-smite');
    p.riders = (p.riders || []).filter(r => r.id !== 'thunderous-smite');
    if (session.last.smite && smite) p.riders.push(smite);
    const physical = item.natural
      ? [p.dice, ...p.extraRows.map(([formula]) => formula)].map((_, i) =>
          takeInput(i ? 'myDamage' + i : 'myDamage', 0, 9999, false),
        )
      : [];
    if (physical.some(n => n !== null)) physical.forEach((_, i) => takeInput(i ? 'myDamage' + i : 'myDamage', 0, 9999));
    const crit = session.last.crit,
      mine = item.natural ? null : takeInput('myDamage', 0, 999),
      picked = [...document.querySelectorAll('#dialog-form [name=rider]:checked')].map(x => x.value),
      riders = (p.riders || []).filter(r => r.available && picked.includes(r.id)),
      split = (p.extraDamage || []).map((x, i) => (x.dice ? takeInput('myExtra' + i, 0, 999, false) : null)),
      dmg =
        mine === null ? A.rollDamage(p, crit, rnd, riders, physical) : A.physicalDamage(p, mine, crit, riders, split);
    document.querySelectorAll('#dialog-form [name^=myExtra]').forEach(x => (x.value = ''));
    const smiteRider = riders.find(r => r.id === 'thunderous-smite');
    let damageParts = item.natural
      ? dmg.physical
        ? undefined
        : dmg.parts.map(part => {
            const r = riders.find(x => x.label === part.label);
            return {
              amount: part.sum,
              type: r ? r.type || p.type : part.label,
              magical: Boolean(r?.magical || p.magical),
            };
          })
      : A.damageParts(p, dmg, riders);
    if (smiteRider) {
      let thunder;
      try {
        thunder = dmg.physical
          ? takeInput('mySmiteDamage', 0, mine)
          : dmg.parts.find(part => part.label === smiteRider.label).sum;
        if (thunder === null) throw Error('Anotá cuánto del total de tus dados es daño de Castigo atronador.');
      } catch (err) {
        const input = document.querySelector('#dialog-form [name=myDamage]');
        if (input && dmg.physical) input.value = String(mine);
        throw err;
      }
      if (dmg.physical)
        damageParts = damageParts
          ? A.moveDamage(damageParts, thunder, 'thunder')
          : [
              { amount: Math.max(0, dmg.total - thunder), type: p.type, magical: p.magical },
              { amount: thunder, type: 'thunder', magical: true },
            ];
    } else if (!damageParts) {
      damageParts = Effects.riderDamageParts?.(p, dmg, riders);
    }
    // Lo de «una vez por turno» queda gastado y la casilla se apaga.
    // Lo que cuesta un dado de superioridad, ki o Inspiración se descuenta al tirar.
    if (riders.some(r => r.once || r.cost))
      commit('Daño extra: ' + riders.map(r => r.label).join(', '), s => {
        for (const r of riders) {
          if (r.once) SubclassFX.markOnce(s, r.id);
          if (r.cost) SubclassFX.pay(s, r.cost.res, r.cost.n || 1);
        }
      });
    for (const r of riders) {
      const box = document.querySelector(`#dialog-form [name=rider][value="${CSS.escape(r.id)}"]`);
      if (box && r.once && SubclassFX.onceUsed(state, r.id)) ((box.checked = false), (box.disabled = true));
      else if (box && r.cost) box.checked = false;
    }
    const parts = dmg.physical
      ? 'dados físicos ' + mine
      : dmg.parts
          .filter(x => x.rolls.length)
          .map(x => `${x.rolls.join('+')} ${esc(x.label)}`)
          .join(' · ');
    const entry = {
      html: `<b>Daño${crit ? ' crítico' : ''}:</b> ${parts || 'fijo'}${p.dmgMod && (!item.natural || dmg.physical) ? ' ' + sign(p.dmgMod) : ''} = <b>${dmg.total}</b>`,
      cls: 'damage',
    };
    const target = session.target;
    const rolledDice = dmg.physical
      ? RollDice.physical(
          [p.dice, ...A.extraRows(p, crit).map(x => x.dice), p.bonus?.dice, ...riders.map(r => r.dice)].flatMap(expr =>
            RollDice.groups(expr, crit ? 2 : 1),
          ),
          mine,
        )
      : RollDice.parts(dmg.parts);
    const applied = target
      ? TableUI.damageTarget(target, dmg.total, 'Daño con ' + item.name, {
          crit,
          type: p.type,
          magical: p.magical,
          ...(p.silvered ? { silvered: true } : {}),
          ...(p.adamantine ? { adamantine: true } : {}),
          attack: session.last.attack,
          ...(damageParts ? { parts: damageParts } : {}),
        }).catch(err => {
          toast(err.message);
          return null;
        })
      : Promise.resolve(null);
    Promise.all([
      RollFX.show({
        label: 'Daño · ' + item.name,
        total: dmg.total,
        faceIcon: 'enc',
        detail: parts || 'fijo',
        crit,
        die: RollFX.dieOf(p.dice) || 20,
        dice: dmg.parts.flatMap(x => (x.sides ? x.rolls.map(v => ({ die: x.sides, v })) : [])),
      }),
      applied,
    ]).then(([, out]) => {
      if (out) entry.html += ` → ${esc(out.name)}: <b>${esc(TableUI.damageLabel(out))}</b>`;
      session.log.unshift(entry);
      drawLog();
    });
    session.last = null;
    session.target = null;
    commit(`${item.name}: daño ${dmg.total}${crit ? ' (crítico)' : ''}`, () => {});
    TableUI.shareRoll({
      label: 'Daño con ' + item.name + (crit ? ' (crítico)' : ''),
      rolls: dmg.parts.flatMap(x => x.rolls),
      dice: rolledDice,
      damageType: p.type,
      diceTypes: RollDice.partTypes(
        dmg.parts.map(part => ({ ...part, type: riders.find(r => r.label === part.label)?.type })),
      ),
      bonus: p.dmgMod,
      total: dmg.total,
      physical: Boolean(dmg.physical) || physical.some(n => n !== null),
      ...(target ? { boardOnly: true } : {}),
    });
    const btn = document.querySelector('[data-action=attack-damage]');
    if (btn) btn.disabled = true;
  }

  // Lee y vacía un campo de dado físico; null si quedó vacío.
  function takeInput(name, min, max, clear = true) {
    const el = document.querySelector(`#dialog-form [name=${name}]`);
    if (!el || el.value === '') return null;
    const n = Number(el.value);
    if (!Number.isInteger(n) || n < min || n > max) throw Error(`Revisá tu dado: entre ${min} y ${max}.`);
    if (clear) el.value = '';
    return n;
  }

  function settingsModal(id) {
    const item = state.inventory.find(x => x.id === id);
    if (!item) throw Error('Arma no encontrada.');
    const cfg = A.settings(item),
      auto = A.profile(state, { ...item, attack: undefined });
    modal(
      'Ajustes de ' + item.name,
      `<p class="small">Automático: ${esc(Rules.attrs[auto.ability])}, ${auto.proficient ? 'con' : 'sin'} competencia. Cambialo si un rasgo, dote u objeto lo modifica (por ejemplo, Pacto del filo con CAR).</p>${select(
        'Característica',
        'ability',
        [['auto', 'Automática'], ...Object.entries(Rules.attrs)],
        cfg.ability,
      )}${select(
        'Competencia',
        'proficient',
        [
          ['auto', 'Automática'],
          ['yes', 'Sí'],
          ['no', 'No'],
        ],
        cfg.proficient === 'auto' ? 'auto' : cfg.proficient ? 'yes' : 'no',
      )}${ItemFxUI.weaponFields(cfg, {
        both: { name: 'magic', label: 'Bono mágico al ataque y al daño (+1, +2, +3)', value: cfg.magic },
        magical: A.profile(state, item).magical,
      })}`,
      fd => {
        const p = fd.get('proficient');
        const { magical, ...fx } = ItemFxUI.readWeapon(fd);
        const attack = {
          ability: fd.get('ability'),
          proficient: p === 'auto' ? 'auto' : p === 'yes',
          magic: number(fd, 'magic', -5, 10),
          extra: '',
          ...fx,
        };
        // «Mágica» se guarda solo si cambia lo automático (objeto mágico o bono mágico).
        if (magical !== A.profile(state, { ...item, attack }).magical) attack.magical = magical;
        commit('Ajustes de ataque: ' + item.name, s => {
          s.inventory.find(i => i.id === id).attack = attack;
        });
      },
    );
  }

  function install() {
    Object.assign(actions, {
      'attack-open': e => open(e.dataset.id, e.dataset.mode),
      'attack-damage': () => damage().catch(err => toast(err.message)),
      'attack-settings': e => settingsModal(e.dataset.id),
    });
  }
  return { choices, install };
})();
