/* Caras compartidas y preparación del tiro, independientes del reloj y del navegador. */
(function (root) {
  'use strict';
  const faces = (die, rolls) => rolls.map(v => ({ die, v }));
  function d20(rolls, kept) {
    const index = rolls.indexOf(kept);
    return faces(20, rolls).map((d, i) => (index !== -1 && i !== index ? { ...d, dropped: true } : d));
  }
  const parts = groups => groups.flatMap(p => faces(p.sides, p.rolls));
  const partTypes = groups => groups.flatMap(p => p.rolls.map(() => p.type || p.label || ''));
  const groups = (formula, multiplier = 1) =>
    [...String(formula || '').matchAll(/(\d+)d(\d+)/g)].map(([, n, die]) => [Number(n) * multiplier, Number(die)]);

  // Los formularios físicos de daño guardan una suma. Solo identifica una cara si hubo un único dado.
  function physical(groups, total) {
    const [[count, die] = []] = groups;
    return groups.length === 1 && count === 1 && Number.isInteger(total) && total >= 1 && total <= die
      ? [{ die, v: total }]
      : [];
  }

  const d20Label =
    /^(?:ataque\b|salvaci[oó]n\b|concentraci[oó]n\b|iniciativa\b|prueba\b|fuerza|destreza|constituci[oó]n|inteligencia|sabidur[ií]a|carisma|acrobacias|atletismo|arcanos|engaño|historia|interpretaci[oó]n|intimidaci[oó]n|investigaci[oó]n|juego de manos|medicina|naturaleza|percepci[oó]n|perspicacia|persuasi[oó]n|religi[oó]n|sigilo|supervivencia|trato con animales)/i;
  function fromEvent(ev, request) {
    const p = ev.payload || {};
    if (Array.isArray(p.dice)) return p.dice;
    if (!Array.isArray(p.rolls)) return [];
    const checked =
      ['attack', 'initiative', 'roll-response', 'creature-save-result'].includes(ev.kind) ||
      request?.kind === 'area-save' ||
      Number.isInteger(p.natural) ||
      d20Label.test(p.label || '');
    if (!checked) return [];
    return d20(p.rolls, p.natural ?? p.total - (p.bonus || 0));
  }

  function plan(ev, request) {
    const p = ev.payload || {};
    const list = fromEvent(ev, request).flatMap((d, i) => {
      if (!d || ![4, 6, 8, 10, 12, 20, 100].includes(d.die) || !Number.isInteger(d.v) || d.v < 1 || d.v > d.die)
        return [];
      const type = p.diceTypes?.[i] || p.damageType;
      const die = type ? { ...d, type } : d;
      if (d.die !== 100) return [die];
      const tens = Math.floor((d.v % 100) / 10),
        units = d.v % 10;
      return [
        { ...die, die: 10, v: tens * 10, percentile: true },
        { ...die, die: 10, v: units, percentileUnits: true },
      ];
    });
    let seed = 2166136261;
    for (const ch of String(ev.id)) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const dice = list.slice(0, 12);
    return { dice, extra: list.length - dice.length, seed: seed >>> 0 };
  }

  const DICE_MODE_KEY = 'dnd-dice-mode';
  const AUTOSAVE_LOCK_PREFIX = 'dnd-dm-autosave-';
  const validDiceMode = v => v === 'auto' || v === 'physical';

  function readDiceMode(storage = globalThis.localStorage) {
    try {
      const v = storage?.getItem(DICE_MODE_KEY);
      return validDiceMode(v) ? v : null;
    } catch {
      return null;
    }
  }

  function syncDiceModeSelects(mode) {
    if (typeof document === 'undefined') return;
    const value = mode || 'auto';
    document.querySelectorAll('[data-dice-mode-select]').forEach(select => {
      select.value = value;
    });
  }

  function writeDiceMode(mode, storage = globalThis.localStorage) {
    if (!validDiceMode(mode)) return null;
    try {
      storage?.setItem(DICE_MODE_KEY, mode);
    } catch {}
    syncDiceModeSelects(mode);
    return mode;
  }

  function diceModeField({ action = '', styled = true, storage = globalThis.localStorage } = {}) {
    const mode = readDiceMode(storage) || 'auto';
    return `<label class="field${styled ? ' ui-field' : ''}">Dados<select ${styled ? 'class="ui-control"' : ''} data-dice-mode-select ${action ? `data-action="${action}"` : ''}><option value="auto" ${mode === 'auto' ? 'selected' : ''}>En la mesa (automáticos)</option><option value="physical" ${mode === 'physical' ? 'selected' : ''}>Físicos</option></select></label>`;
  }

  let diceModePrompt = null;
  function askDiceMode(openModal, { storage = globalThis.localStorage } = {}) {
    const existing = readDiceMode(storage);
    if (existing) return Promise.resolve(existing);
    if (diceModePrompt) return diceModePrompt;
    diceModePrompt = new Promise(resolve => {
      let settled = false;
      const done = mode => {
        if (settled) return;
        settled = true;
        diceModePrompt = null;
        resolve(mode);
      };
      const body =
        '<div class="dialog-section"><p>Elegí una vez cómo querés resolver tus tiradas en esta mesa. Podés cambiarlo en Ajustes.</p>' +
        '<div class="dice-mode-choices">' +
        '<button type="button" class="ui-button ui-secondary dice-mode-choice" data-dice-mode-pick="auto"><strong>En la mesa (automáticos)</strong><small>Las salvaciones se tiran solas en el tablero; te avisa si tenés Inspiración.</small></button>' +
        '<button type="button" class="ui-button ui-secondary dice-mode-choice" data-dice-mode-pick="physical"><strong>Físicos</strong><small>Tirás tus dados reales y anotás el resultado en el diálogo.</small></button>' +
        '</div></div>';
      const form = openModal('¿Cómo tirás los dados?', body, null, undefined, {
        done: 'Ahora no',
        onClose: () => done(readDiceMode(storage) || null),
      });
      const dialog =
        form?.closest('dialog') || (typeof document !== 'undefined' ? document.getElementById('modal') : null);
      dialog?.querySelectorAll('[data-dice-mode-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
          const picked = writeDiceMode(btn.dataset.diceModePick, storage);
          done(picked);
          if (dialog.open) dialog.close();
        });
      });
    });
    return diceModePrompt;
  }

  const combineAdvantage = (mode = '', heroic = false) =>
    heroic ? (mode === 'dis' ? '' : 'adv') : mode === 'adv' || mode === 'dis' ? mode : '';

  function keepD20(rolls, mode = '') {
    const list = Array.isArray(rolls) ? rolls.slice(0, 2) : [];
    if (!mode || list.length < 2) {
      const kept = list[0];
      const single = kept == null ? [] : [kept];
      return { rolls: single, kept, dice: kept == null ? [] : d20(single, kept) };
    }
    const kept = mode === 'adv' ? Math.max(list[0], list[1]) : Math.min(list[0], list[1]);
    return { rolls: list, kept, dice: d20(list, kept) };
  }

  const round3 = n => Math.round(n * 1000) / 1000;
  function missPoint(origin, target, overshoot = 0.7, grid = null) {
    if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y)) return target;
    const ox = Number.isFinite(origin?.x) ? origin.x : target.x - 1;
    const oy = Number.isFinite(origin?.y) ? origin.y : target.y;
    const dx = target.x - ox,
      dy = target.y - oy;
    const dist = Math.hypot(dx, dy);
    const ux = dist > 1e-6 ? dx / dist : 1;
    const uy = dist > 1e-6 ? dy / dist : 0;
    let x = target.x + ux * overshoot;
    let y = target.y + uy * overshoot;
    if (grid && Number.isFinite(grid.cols) && Number.isFinite(grid.rows)) {
      x = Math.max(0.05, Math.min(grid.cols - 0.05, x));
      y = Math.max(0.05, Math.min(grid.rows - 0.05, y));
    }
    return { x: round3(x), y: round3(y) };
  }

  function createSaveWaiter(
    keys,
    { timeoutMs = 25000, onUpdate, setTimer = setTimeout, clearTimer = clearTimeout } = {},
  ) {
    const expected = new Set((keys || []).filter(Boolean));
    const answered = new Set();
    let done = false;
    let reason = null;
    let timer = null;
    let resolvePromise;
    const promise = new Promise(resolve => {
      resolvePromise = resolve;
    });
    const status = () => ({ answered: answered.size, total: expected.size, done, reason });
    const finish = why => {
      if (done) return status();
      done = true;
      reason = why;
      if (timer != null) {
        clearTimer(timer);
        timer = null;
      }
      const snapshot = status();
      resolvePromise(snapshot);
      return snapshot;
    };
    if (!expected.size) {
      finish('all');
    } else {
      timer = setTimer(() => finish('timeout'), timeoutMs);
    }
    return {
      promise,
      status,
      mark(key, detail) {
        if (done || !expected.has(key) || answered.has(key)) return false;
        answered.add(key);
        onUpdate?.(status(), key, detail);
        if (answered.size >= expected.size) finish('all');
        return true;
      },
      skip: () => finish('skip'),
      cancel: () => finish('cancel'),
    };
  }

  function claimSaveLock(
    key,
    { storage = globalThis.localStorage, ttlMs = 60000, now = () => Date.now(), ownerId } = {},
  ) {
    const owner = ownerId || 'tab-' + Math.random().toString(36).slice(2);
    const fullKey = AUTOSAVE_LOCK_PREFIX + key;
    const t = now();
    try {
      if (!storage) return true;
      for (let i = Number.isInteger(storage.length) ? storage.length - 1 : -1; i >= 0; i--) {
        const k = storage.key(i);
        if (!k?.startsWith(AUTOSAVE_LOCK_PREFIX)) continue;
        try {
          const parsed = JSON.parse(storage.getItem(k) || 'null');
          if (!parsed || !Number.isFinite(parsed.at) || t - parsed.at >= ttlMs) storage.removeItem(k);
        } catch {
          storage.removeItem(k);
        }
      }
      const existing = storage.getItem(fullKey);
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          if (parsed && Number.isFinite(parsed.at) && t - parsed.at < ttlMs && parsed.owner !== owner) return false;
        } catch {}
      }
      storage.setItem(fullKey, JSON.stringify({ owner, at: t }));
      const check = JSON.parse(storage.getItem(fullKey) || 'null');
      return check?.owner === owner;
    } catch {
      return true;
    }
  }

  const OLD_ORDER_SPELLS = new Set([
    'spiritual-weapon',
    'thunderous-smite',
    'steel-wind-strike',
    'grasping-vine',
    'dust-devil',
  ]);
  function shouldDelaySpellFX(sp, info, point, spells = globalThis.BoardSpells) {
    if (!sp || !point || !info || !(info.attack || info.dice || info.save)) return false;
    if (OLD_ORDER_SPELLS.has(sp.id) || point.teleport) return false;
    const zone = spells?.zoneRule?.(sp.id);
    if (zone && !zone.initial) return false;
    if (
      spells?.movingEffect?.(sp.id) ||
      spells?.awayRule?.(sp.id) ||
      spells?.targetTeleport?.(sp.id) ||
      spells?.passengerSpell?.(sp.id) ||
      spells?.destinationRange?.(sp.id) ||
      spells?.placedSquare?.(sp.id) ||
      spells?.kindFor?.(sp.id) === 'summon'
    )
      return false;
    return true;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('change', event => {
      if (event.target.matches('[data-dice-mode-select]')) writeDiceMode(event.target.value);
    });
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('storage', event => {
        if (event.storageArea !== window.localStorage || (event.key !== DICE_MODE_KEY && event.key !== null)) return;
        syncDiceModeSelects(readDiceMode(window.localStorage));
      });
    }
  }

  function randD20() {
    if (globalThis.crypto?.getRandomValues) {
      const a = new Uint32Array(1);
      let x;
      do x = globalThis.crypto.getRandomValues(a)[0];
      while (x >= 4294967280);
      return (x % 20) + 1;
    }
    return Math.floor(Math.random() * 20) + 1;
  }

  /** Resolves one creature's saving throw, applies damage/conditions, and posts creature-save-result. */
  async function resolveCreatureSave(
    req,
    creature,
    {
      own = null,
      target = null,
      enemy = null,
      campaignId,
      rollD20 = randD20,
      defenses = globalThis.Defenses,
      cloud = globalThis.Cloud,
      postResult,
      resolveBoardSave,
      onBoardError = () => {},
    } = {},
  ) {
    const p = req?.payload || {};
    const targetId = creature?.id ?? target?.id;
    const t = target || (p.targets || []).find(x => x.id === targetId);
    if (!creature || !t) throw Error('Esa criatura ya no está en el encuentro.');
    const bonus = Number(creature.saves?.[p.ability] ?? 0);
    const natural = own ?? rollD20();
    const total = natural + bonus;
    // Paralizada, aturdida, inconsciente o petrificada: falla sola las salvaciones de FUE y DES.
    const out =
      ['str', 'dex'].includes(p.ability) &&
      ['Paralizado', 'Aturdido', 'Inconsciente', 'Petrificado'].some(x => (creature.conditions || []).includes(x));
    const success = !out && natural !== 1 && (natural === 20 || total >= Number(p.dc));
    const lure = p.spellId === 'lightning-lure' && p.board;
    let movement;
    if (lure && resolveBoardSave) {
      try {
        movement = await resolveBoardSave(campaignId, p, { combatant: targetId }, { saved: success });
      } catch (err) {
        onBoardError(err);
      }
    }
    const parts = defenses.partsAfterSave(
      defenses.partsOf({
        ...p,
        amount: lure && movement?.damageAllowed === false ? 0 : p.damage,
        magical: p.magical ?? Boolean(p.spellId),
      }),
      success,
      p.half,
    );
    const damageTraits = creature.damageTraits ?? creature.damage_traits;
    const damage = enemy ? defenses.apply(enemy, parts).total : defenses.monsterDamage(damageTraits, parts);
    const hp = Math.max(0, (creature.hp ?? 0) - damage);
    if (enemy) {
      const raw = parts.reduce((sum, part) => sum + part.amount, 0);
      if (raw)
        await cloud.damageCombatant(creature.id, raw, p.spell, p.caster, {
          parts,
          magical: p.magical ?? Boolean(p.spellId),
        });
    } else if (damage) await cloud.updateSecret(creature.id, { hp });
    if (!success && p.spellId === 'thunderous-smite')
      await cloud.updateCombatant(creature.id, {
        conditions: [...new Set([...(creature.conditions || []), 'Derribado'])],
      });
    const max = (creature.max ?? creature.max_hp) || 1;
    const status =
      hp <= 0
        ? 'derrotado'
        : hp * 4 < max
          ? 'a punto de caer'
          : hp * 2 < max
            ? 'malherido'
            : hp < max
              ? 'herido'
              : 'ileso';
    const visibility = creature.hidden || p.secret ? 'dm' : 'all';
    const resultPayload = {
      requestId: req.id,
      targetId,
      combatantId: targetId,
      name: t.name,
      spell: p.spell,
      roll: natural,
      dice: faces(20, [natural]),
      total,
      success,
      damage,
      status,
    };
    const event = postResult
      ? await postResult(resultPayload, visibility)
      : await cloud.post(campaignId, 'creature-save-result', resultPayload, { visibility });
    if (p.board && !lure && resolveBoardSave)
      Promise.resolve(
        resolveBoardSave(
          campaignId,
          p,
          { combatant: targetId },
          { saved: success, destroyed: damage > 0 && Number(creature.hp) > 0 && hp === 0 },
        ),
      ).catch(onBoardError);
    return { name: t.name, natural, total, success, damage, status, visibility, event };
  }

  const FREE_DICE = Object.freeze([2, 4, 6, 8, 10, 12, 20, 100]);
  const FREE_LIMITS = Object.freeze({ minCount: 1, maxCount: 10, minMod: -20, maxMod: 20, maxReason: 80 });

  function randInt(sides) {
    if (!Number.isInteger(sides) || sides < 2) throw new RangeError('Dado inválido.');
    if (globalThis.crypto?.getRandomValues) {
      const a = new Uint32Array(1);
      const limit = Math.floor(4294967296 / sides) * sides;
      let x;
      do x = globalThis.crypto.getRandomValues(a)[0];
      while (x >= limit);
      return (x % sides) + 1;
    }
    return Math.floor(Math.random() * sides) + 1;
  }

  function rollPercentile(rollDie = randInt) {
    const tens = (rollDie(10) % 10) * 10;
    const units = rollDie(10) % 10;
    const value = tens + units === 0 ? 100 : tens + units;
    return { tens, units, value };
  }

  function rollFree(input = {}, { rollDie = randInt } = {}) {
    const rawDie = typeof input.die === 'string' ? input.die.trim().toLowerCase() : input.die;
    const die = rawDie === 'coin' || rawDie === 'moneda' ? 2 : Number(input.die);
    if (!FREE_DICE.includes(die)) throw Error('Elegí un dado válido.');

    const reason = String(input.reason ?? '')
      .trim()
      .slice(0, FREE_LIMITS.maxReason);
    const label = reason || 'Tirada libre';
    const rawPhysical =
      input.physical == null
        ? ''
        : Array.isArray(input.physical)
          ? input.physical.join(', ').trim()
          : String(input.physical).trim();
    const isPhysical = rawPhysical !== '';
    const modSuffix = m => (m > 0 ? ' + ' + m : m < 0 ? ' - ' + Math.abs(m) : '');

    if (die === 2) {
      let v;
      if (isPhysical) {
        const pick = rawPhysical.toLowerCase();
        if (pick === 'cara' || pick === '1') v = 1;
        else if (pick === 'cruz' || pick === '2') v = 2;
        else throw Error('Elegí Cara o Cruz para tu moneda.');
      } else {
        v = rollDie(2);
      }
      const coin = v === 1 ? 'Cara' : 'Cruz';
      const detail = isPhysical ? 'Moneda (física)' : 'Moneda';
      return {
        die: 2,
        count: 1,
        modifier: 0,
        mode: '',
        label,
        reason,
        physical: isPhysical,
        rolls: [],
        kept: null,
        coin,
        percentile: null,
        dice: [{ die: 2, v }],
        total: coin,
        crit: false,
        fumble: false,
        detail,
        payload: {
          label,
          rolls: [],
          dice: [{ die: 2, v }],
          coin,
          total: coin,
          bonus: 0,
          ...(isPhysical ? { physical: true } : {}),
        },
        fx: {
          label,
          total: coin,
          face: '',
          faceIcon: 'coin',
          detail,
          crit: false,
          fumble: false,
          die: 2,
          dice: [],
        },
      };
    }

    const mode = die === 20 && (input.mode === 'adv' || input.mode === 'dis') ? input.mode : '';
    const modifier =
      input.modifier === undefined || input.modifier === '' || input.modifier === null ? 0 : Number(input.modifier);
    if (!Number.isInteger(modifier) || modifier < FREE_LIMITS.minMod || modifier > FREE_LIMITS.maxMod)
      throw Error('El modificador va de -20 a +20.');

    const count = mode
      ? 1
      : input.count === undefined || input.count === '' || input.count === null
        ? 1
        : Number(input.count);
    if (!Number.isInteger(count) || count < FREE_LIMITS.minCount || count > FREE_LIMITS.maxCount)
      throw Error('La cantidad va de 1 a 10.');

    const parseNums = str =>
      str
        .split(/[\s,+/]+/)
        .filter(Boolean)
        .map(Number);

    if (die === 20 && mode) {
      let keptInfo;
      if (isPhysical) {
        const nums = parseNums(rawPhysical);
        if (nums.length < 1 || nums.length > 2 || nums.some(n => !Number.isInteger(n) || n < 1 || n > 20))
          throw Error('Anotá uno o dos d20 entre 1 y 20.');
        keptInfo =
          nums.length === 1 ? { rolls: [nums[0]], kept: nums[0], dice: faces(20, [nums[0]]) } : keepD20(nums, mode);
      } else {
        keptInfo = keepD20([rollDie(20), rollDie(20)], mode);
      }
      const total = keptInfo.kept + modifier;
      const modeText = mode === 'adv' ? 'ventaja' : 'desventaja';
      const pairText =
        keptInfo.rolls.length > 1
          ? `${keptInfo.rolls[0]} / ${keptInfo.rolls[1]} → ${keptInfo.kept}`
          : String(keptInfo.kept);
      const detail = `d20 con ${modeText}: ${pairText}${modifier ? `${modSuffix(modifier)} = ${total}` : ''}${isPhysical ? ' (dado físico)' : ''}`;
      return {
        die: 20,
        count: 1,
        modifier,
        mode,
        label,
        reason,
        physical: isPhysical,
        rolls: keptInfo.rolls,
        kept: keptInfo.kept,
        coin: null,
        percentile: null,
        dice: keptInfo.dice,
        total,
        crit: keptInfo.kept === 20,
        fumble: keptInfo.kept === 1,
        detail,
        payload: {
          label,
          rolls: keptInfo.rolls,
          dice: keptInfo.dice,
          natural: keptInfo.kept,
          bonus: modifier,
          total,
          mode,
          ...(isPhysical ? { physical: true } : {}),
        },
        fx: {
          label,
          total,
          face: keptInfo.kept,
          detail,
          crit: keptInfo.kept === 20,
          fumble: keptInfo.kept === 1,
          die: 20,
          dice: keptInfo.dice,
        },
      };
    }

    if (die === 100) {
      let percentile;
      if (isPhysical) {
        const nums = parseNums(rawPhysical);
        if (nums.length !== count || nums.some(n => !Number.isInteger(n) || n < 1 || n > 100))
          throw Error(
            count === 1
              ? 'Tu d100 tiene que ser un entero entre 1 y 100.'
              : `Anotá ${count} resultados entre 1 y 100, separados por comas.`,
          );
        percentile = nums.map(v => ({ tens: Math.floor((v % 100) / 10) * 10, units: v % 10, value: v }));
      } else {
        percentile = Array.from({ length: count }, () => rollPercentile(rollDie));
      }
      const rolls = percentile.map(p => p.value);
      const sum = rolls.reduce((a, b) => a + b, 0);
      const total = sum + modifier;
      const dice = faces(100, rolls);
      const fmtP = p => `${String(p.tens).padStart(2, '0')} + ${p.units} → ${p.value}`;
      const physTag = isPhysical ? (count > 1 ? ' (dados físicos)' : ' (dado físico)') : '';
      const detail =
        count === 1
          ? modifier
            ? `d100${modSuffix(modifier)} = ${total} (${fmtP(percentile[0])})${physTag}`
            : `d100: ${fmtP(percentile[0])}${physTag}`
          : `${count}d100${modSuffix(modifier)} = ${total} (${rolls.join(', ')})${physTag}`;
      const fxDice =
        count === 1
          ? [
              { die: 10, v: percentile[0].tens },
              { die: 10, v: percentile[0].units },
            ]
          : dice;
      return {
        die: 100,
        count,
        modifier,
        mode: '',
        label,
        reason,
        physical: isPhysical,
        rolls,
        kept: null,
        coin: null,
        percentile,
        dice,
        total,
        crit: false,
        fumble: false,
        detail,
        payload: {
          label,
          rolls,
          dice,
          bonus: modifier,
          total,
          ...(isPhysical ? { physical: true } : {}),
        },
        fx: {
          label,
          total,
          face: count === 1 ? rolls[0] : '',
          ...(count > 1 ? { faceIcon: 'dice' } : {}),
          detail,
          crit: false,
          fumble: false,
          die: 100,
          dice: fxDice,
        },
      };
    }

    let rolls;
    if (isPhysical) {
      const nums = parseNums(rawPhysical);
      if (nums.length !== count || nums.some(n => !Number.isInteger(n) || n < 1 || n > die))
        throw Error(
          count === 1
            ? `Tu d${die} tiene que ser un entero entre 1 y ${die}.`
            : `Anotá ${count} resultados entre 1 y ${die}, separados por comas.`,
        );
      rolls = nums;
    } else {
      rolls = Array.from({ length: count }, () => rollDie(die));
    }
    const sum = rolls.reduce((a, b) => a + b, 0);
    const total = sum + modifier;
    const dice = faces(die, rolls);
    const singleD20 = die === 20 && count === 1;
    const kept = singleD20 ? rolls[0] : null;
    const crit = singleD20 && rolls[0] === 20;
    const fumble = singleD20 && rolls[0] === 1;
    const physTag = isPhysical ? (count > 1 ? ' (dados físicos)' : ' (dado físico)') : '';
    const detail =
      count > 1
        ? `${count}d${die}${modSuffix(modifier)} = ${total} (${rolls.join(', ')})${physTag}`
        : modifier
          ? `1d${die}${modSuffix(modifier)} = ${total} (${rolls[0]})${physTag}`
          : `1d${die} = ${total}${physTag}`;
    return {
      die,
      count,
      modifier,
      mode: '',
      label,
      reason,
      physical: isPhysical,
      rolls,
      kept,
      coin: null,
      percentile: null,
      dice,
      total,
      crit,
      fumble,
      detail,
      payload: {
        label,
        rolls,
        dice,
        ...(singleD20 ? { natural: rolls[0] } : {}),
        bonus: modifier,
        total,
        ...(isPhysical ? { physical: true } : {}),
      },
      fx: {
        label,
        total,
        face: count === 1 ? rolls[0] : '',
        ...(count > 1 ? { faceIcon: 'dice' } : {}),
        detail,
        crit,
        fumble,
        die,
        dice,
      },
    };
  }

  const api = {
    faces,
    d20,
    parts,
    partTypes,
    groups,
    physical,
    fromEvent,
    plan,
    FREE_DICE,
    FREE_LIMITS,
    randInt,
    rollPercentile,
    rollFree,
    DICE_MODE_KEY,
    readDiceMode,
    writeDiceMode,
    diceModeField,
    askDiceMode,
    combineAdvantage,
    keepD20,
    missPoint,
    createSaveWaiter,
    claimSaveLock,
    shouldDelaySpellFX,
    resolveCreatureSave,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RollDice = api;
})(globalThis);
