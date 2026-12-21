/* El tablero dentro de la ficha: el jugador mueve su ficha, toca a quién atacar y usa sus ataques,
   conjuros y acciones sin salir del mapa (la vista compacta de combate va al costado).
   Avisa los ataques de oportunidad cuando un enemigo sale de su alcance. */
(function () {
  'use strict';
  const actorId = () => TableUI.link()?.characterId || null;
  const mine = t => !!t?.character_id && t.character_id === actorId();
  // Alcance cuerpo a cuerpo: 10 pies con un arma con la propiedad Alcance.
  function reach() {
    if (!state) return 5;
    try {
      if (state.block) return Math.max(5, ...state.block.attacks.filter(a => a.kind === 'melee').map(a => a.reach));
      return Attacks.options(state).some(i => !i.unarmed && Attacks.profile(state, i).weapon?.reach) ? 10 : 5;
    } catch {
      return 5;
    }
  }
  function disengaged() {
    const c = Combat.data(state);
    return c.active && c.onTurn && /Destrab|Bálsamo de paz/i.test((c.action || '') + ' ' + (c.bonus || ''));
  }
  // Velocidad del turno: la de la ficha (con armadura pesada, forma salvaje…) y el doble si usó Correr.
  function speed() {
    if (!state || typeof combatSpeed !== 'function') return null;
    const c = Combat.data(state),
      dash = c.active && c.onTurn && /Correr/i.test((c.action || '') + ' ' + (c.bonus || ''));
    return combatSpeed() * (dash ? 2 : 1);
  }
  function opportunity({ reactor, mover }) {
    if (!state || !mine(reactor)) return;
    const why = Combat.blocked(state, 'reaction');
    if (why) return toast(`${mover.name} sale de tu alcance, pero no podés reaccionar: ${why}`);
    if (document.getElementById('modal').open)
      return toast(`${mover.name} sale de tu alcance: tenés un ataque de oportunidad (Reacción).`);
    // El objetivo del ataque es quien se va.
    const ctx = Board.context();
    TableUI.setBoardContext({
      ...ctx,
      target: { id: mover.id, name: mover.name, combatantId: mover.combatant_id },
      combatantId: mover.combatant_id || null,
      characterId: null,
      name: mover.name,
      distance: 5,
      flank: false,
      foeAdjacent: false,
    });
    const list = AttackUI.choices('reaction');
    modal(
      'Ataque de oportunidad',
      `<p><b>${esc(mover.name)}</b> sale de tu alcance. Podés usar tu reacción para un ataque cuerpo a cuerpo justo antes de que se vaya.</p>${list ? `<div class="battle-choices cc-list">${list}</div>` : '<p class="muted">No tenés un arma cuerpo a cuerpo lista.</p>'}`,
      null,
    );
    document.getElementById('modal').addEventListener('close', () => TableUI.setBoardContext(Board.context()), {
      once: true,
    });
  }
  let requestsSeen = new Set();
  function dock() {
    if (!state) return '';
    const requests = TableUI.openRequests();
    if (requests.some(r => !requestsSeen.has(r.id))) setTimeout(() => Board.expand(), 0);
    requestsSeen = new Set(requests.map(r => r.id));
    return (
      TableUI.requestBanner(true) +
      '<div class="actions">' +
      button('Tirar prueba', 'board-check', '') +
      '</div>' +
      (typeof combatCompact === 'function' ? combatCompact({ drawer: true }) : '')
    );
  }
  Object.assign(actions, {
    'board-check': () => RollUI.checkPicker(RollUI.checkChoices(state)),
    'board-check-roll': e => RollUI.check(state, { type: e.dataset.type, id: e.dataset.id }),
  });
  const hooks = {
    actorId,
    doorData: () => state,
    spells: () => [...new Set(Classes.usable(state))].map(spellById).filter(Boolean).concat(Combat.blockActions(state)),
    cast,
    compactCast: true,
    spiritualTurn: () => Combat.data(state).turn,
    prepareSpiritualAttack: strike => {
      if (!strike.first) commit('Acción adicional: Arma espiritual', s => Combat.use(s, 'bonus', 'Arma espiritual'));
    },
    spiritualAttack: strike => {
      const sp = spellById('spiritual-weapon');
      if (sp) RollUI.spell(sp, strike.slot, { placement: { hits: strike.hits }, spiritualStrike: strike });
    },
    prepareVineLash: strike => {
      if (!strike.first) commit('Acción adicional: Enredadera', s => Combat.use(s, 'bonus', 'Enredadera'));
    },
    prepareTraversal: id => {
      if (id === 'freedom-of-the-winds')
        commit('Reacción: Libertad de los vientos', s => {
          Combat.use(s, 'reaction', 'Libertad de los vientos');
          Combat.endConcentration(s);
        });
    },
    prepareMovingEffect: ({ id, first }) => {
      if (!first)
        commit('Mover: ' + BoardSpells.movingEffect(id).label, s =>
          Combat.use(s, BoardSpells.movingEffect(id).bonus ? 'bonus' : 'action', BoardSpells.movingEffect(id).label),
        );
    },
    prepareDustMove: move => {
      if (!move.first) commit('Acción adicional: Remolino', s => Combat.use(s, 'bonus', 'Remolino'));
    },
    prepareMoveMark: target => {
      commit('Mover la marca', s => Effects.moveMark(s, target));
    },
    vineLash: strike =>
      RollUI.resolveBoardCast(spellById('grasping-vine'), strike.slot, {
        placement: { hits: strike.hits },
        boardCast: strike.boardCast,
        form: new FormData(),
      }),
    pick: c => TableUI.setBoardContext(c),
    dock,
    reach: t => (mine(t) ? reach() : null),
    disengaged: t => mine(t) && disengaged(),
    speed: t => (mine(t) ? speed() : null),
    opportunity,
    shareRoll: (payload, visibility) =>
      TableUI.shareRoll({ ...payload, character: state?.name || payload.character }, visibility),
  };
  const scripts = [
    './board-core.js',
    './board-art.js',
    './board-scene-fx.js',
    './board-spells.js',
    './board-ink.js',
    './board-spell-fx.js',
    './board-props.js',
    './board-pixel-props.js',
    './board-pixel-props-00.js',
    './board-pixel-props-01.js',
    './board-pixel-props-02.js',
    './board-pixel-props-03.js',
    './board-pixel-props-04.js',
    './board-pixel-props-05.js',
    './board-pixel-props-06.js',
    './board-pixel-props-07.js',
    './board-pixel-props-08.js',
    './board-gen.js',
    './sigils.js',
    './board-casting.js',
    './board-dice.js',
    './board.js',
  ];
  let loading;
  function loadBoard() {
    if (loading) return loading;
    const load = (src, isStyle = false) =>
      new Promise((resolve, reject) => {
        const el = document.createElement(isStyle ? 'link' : 'script');
        if (isStyle) {
          el.rel = 'stylesheet';
          el.href = src;
        } else el.src = src;
        el.onload = resolve;
        el.onerror = () => {
          el.remove();
          reject(Error('No se pudo cargar el tablero. Revisá tu conexión y reintentá.'));
        };
        document.head.append(el);
      });
    loading = (async () => {
      if (!document.querySelector('link[href="./board.css"]')) await load('./board.css', true);
      if (!document.querySelector('link[href="./board-casting.css"]')) await load('./board-casting.css', true);
      for (const src of scripts) {
        if (src === './board-art.js') await Miniatures.loadTerrainArt();
        else if (!document.querySelector('script[src="' + src + '"]')) await load(src);
      }
    })().catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }
  const loadVisibleBoard = () => loadBoard().then(() => BoardSpells.loadPixelFX());
  window.BoardPlayer = {
    async weaponHit(target, { melee, reach = 5 }) {
      if (!melee || state.concentration !== 'thunderous-smite') return false;
      const sp = spellById('thunderous-smite');
      if (!sp) return;
      const strike = TableUI.link() && globalThis.Board?.smiteStrike(target, reach);
      if (strike === false) return false;
      commit('Castigo atronador: impacto', s => Combat.endConcentration(s));
      if (strike)
        await RollUI.resolveBoardCast(sp, sp.level, {
          placement: { hits: strike.hits },
          boardCast: strike.boardCast,
          form: new FormData(),
          trigger: true,
        }).catch(err => toast(err.message));
      return true;
    },
    async openCast(id) {
      const link = TableUI.link();
      if (!link) return cast(id);
      try {
        await loadVisibleBoard();
        if (TableUI.link()?.campaignId !== link.campaignId) return;
        document.getElementById('modal').close();
        if (!Board.isOpen()) Board.open(link.campaignId, hooks);
        if (!RollDice.readDiceMode() && !document.getElementById('modal')?.open) await RollDice.askDiceMode(modal);
        await Board.startCasting(id);
      } catch (error) {
        toast(error.message);
      }
    },
    async resolveSpellSave(campaign, request, subject, result) {
      await loadBoard();
      return Board.resolveSpellSave(campaign, request, subject, result);
    },
    async spellHit(campaign, meta, subject, spellId) {
      await loadBoard();
      return Board.spellHit(campaign, meta, subject, spellId);
    },
    projectAbility(id, name, target = null) {
      const l = TableUI.link();
      if (!l) return;
      const targets = [target || { character: l.characterId }];
      const spell = {
        id,
        name,
        caster: l.characterId,
        castId: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
      };
      if (!globalThis.Board?.projectAbility(l.campaignId, spell, targets))
        Cloud.broadcastSpellTargets(l.campaignId, ['magic'], targets, spell).catch(() => {});
    },
    // Rasgo de clase usado desde la ficha ('feat:smite', 'res:rage' o la clave de SubclassFX): si tiene
    // animación, la muestra en el tablero sobre la criatura elegida (aliado o enemigo) o sobre el lanzador.
    projectFeature(from) {
      const a = globalThis.BoardSpells?.abilityFor(from);
      if (!a || !TableUI.link()) return;
      const picked = ['ally', 'foe'].includes(a.target) && TableUI.boardContext()?.target?.id;
      this.projectAbility(a.id, a.name, picked ? { token: picked } : null);
    },
  };
  Object.assign(actions, {
    'spell-map-aim': e => {
      const id = e.dataset.id,
        link = TableUI.link();
      if (!link) throw Error('Unite a una mesa para apuntar en el tablero.');
      loadVisibleBoard()
        .then(async () => {
          if (TableUI.link()?.campaignId !== link.campaignId) return;
          document.getElementById('modal').close();
          Board.open(link.campaignId, hooks);
          if (!RollDice.readDiceMode() && !document.getElementById('modal')?.open) await RollDice.askDiceMode(modal);
          Board.startCasting(id).catch(err => toast(err.message));
        })
        .catch(err => toast(err.message));
    },
    'board-open': e => {
      const l = TableUI.link();
      if (!l) throw Error('Unite a una mesa para usar el tablero.');
      if (e) e.disabled = true;
      loadVisibleBoard()
        .then(() => {
          if (TableUI.link()?.campaignId === l.campaignId) {
            Board.open(l.campaignId, hooks);
            if (!RollDice.readDiceMode() && !document.getElementById('modal')?.open) void RollDice.askDiceMode(modal);
          }
        })
        .catch(error => toast(error.message))
        .finally(() => {
          if (e) e.disabled = false;
        });
    },
  });
})();
