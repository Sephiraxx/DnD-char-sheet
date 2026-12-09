/* Campos de efectos de un objeto: los mismos en los ajustes de cada arma (ficha) y en el creador de objetos
   homebrew de la mesa (DM). Escriben y leen el esquema de MagicItems: bonos al ataque y al daño, daño extra
   con dado o fijo y su tipo, mágica, plateada, adamantina, resistencias que ignora; y para objetos que no son
   armas, CA, salvaciones, características fijas, resistencias, cargas y curación. */
const ItemFxUI = (() => {
  'use strict';
  const M = () => MagicItems;
  const esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const ROWS = 3;
  const types = () => (globalThis.Defenses?.TYPES || []).filter(([k]) => M().TYPE_KEYS.includes(k));
  const input = (label, name, value = '', type = 'text', attrs = '') =>
    `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
  const choose = (label, name, options, value = '') =>
    `<label class="field">${label}<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const check = (name, label, on, value = 'on') =>
    `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${on ? 'checked' : ''}>${label}</label>`;
  const typeList = (legend, name, on = []) =>
    `<fieldset class="campaign-sources"><legend>${legend}</legend><div class="source-grid">${types()
      .map(([k, l]) => check(name, esc(l), on.includes(k), k))
      .join('')}</div></fieldset>`;
  const bonus = (label, name, value) => input(label, name, value || 0, 'number', 'min="-5" max="10" step="1"');

  // «Solo contra»: un tipo de criatura (se marca solo al atacar a una criatura de ese tipo) u otra condición escrita.
  function vsFields(r, i) {
    const type = M().vsTypeOf(r);
    const pick = type || (r.vs ? 'other' : '');
    const opts = [
      ['', 'Contra cualquiera'],
      ...M().CREATURE_TYPES.map(([k, l]) => [k, 'Solo contra ' + l]),
      ['other', 'Otra condición…'],
    ];
    return `${choose('Solo contra', 'fxVsType' + i, opts, pick)}<span data-vs-other ${pick === 'other' ? '' : 'hidden'}>${input('Condición', 'fxVs' + i, pick === 'other' ? r.vs || '' : '', 'text', 'maxlength="60" placeholder="lanzada como rayo"')}</span>`;
  }
  // Con «Otra condición…» aparece el texto; con un tipo, se oculta.
  if (typeof document !== 'undefined')
    document.addEventListener('change', e => {
      const select = e.target;
      if (!select?.name?.startsWith?.('fxVsType')) return;
      const other = select.closest('.item-fx-row')?.querySelector('[data-vs-other]');
      if (other) other.hidden = select.value !== 'other';
    });

  // ---------- Arma o munición ----------
  // fx: lo guardado (ajustes del arma o `magic` del objeto). opts.both: { name, label, value } del bono +N.
  function weaponFields(fx = {}, { both = null, magical = false } = {}) {
    const rows = Array.isArray(fx.extraDamage) ? fx.extraDamage : M().parseExtra(fx.extra);
    const typeOpts = [['', 'El del arma'], ...types()];
    const extra = Array.from({ length: ROWS }, (_, i) => {
      const r = rows[i] || {};
      const kind = r.dice ? 'dice' : r.flat ? 'flat' : '';
      return `<div class="form-grid item-fx-row">${choose(
        `Daño extra ${i + 1}`,
        'fxKind' + i,
        [
          ['', 'No agrega'],
          ['dice', 'Dado'],
          ['flat', 'Fijo'],
        ],
        kind,
      )}${input('Dados o número', 'fxAmount' + i, r.dice || r.flat || '', 'text', 'maxlength="7" placeholder="1d6 o 3"')}${choose('Tipo', 'fxType' + i, typeOpts, r.type || '')}${vsFields(r, i)}${check('fxCrit' + i, 'Solo en crítico', r.crit)}</div>`;
    }).join('');
    return `<div class="item-fx" data-item-fx="weapon"><div class="form-grid">${both ? bonus(both.label, both.name, both.value) : ''}${bonus('Bono solo al ataque', 'fxHit', fx.hitBonus)}${bonus('Bono solo al daño', 'fxDmg', fx.dmgBonus)}${choose('Tipo de daño del arma', 'fxDamageType', typeOpts, fx.damageType || '')}</div><fieldset class="campaign-sources"><legend>¿Agrega daño? Dado o fijo, con su tipo</legend>${extra}</fieldset><div class="source-grid">${check('fxMagical', 'Mágica (supera la resistencia a ataques no mágicos)', fx.magical ?? magical)}${check('fxSilvered', 'Plateada', fx.silvered)}${check('fxAdamantine', 'Adamantina', fx.adamantine)}${check('fxFinesse', 'Sutil', fx.finesse)}</div>${typeList('Ignora la resistencia a…', 'fxIgnore', fx.ignoreResistance || [])}</div>`;
  }
  const intOf = (fd, name, min, max, label) => {
    const raw = String(fd.get(name) ?? '').trim();
    if (!raw) return 0;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < min || n > max) throw Error(`${label}: usá un entero entre ${min} y ${max}.`);
    return n;
  };
  // Lee los campos de weaponFields. Devuelve el objeto del esquema (validado).
  function readWeapon(fd) {
    const extraDamage = [];
    for (let i = 0; i < ROWS; i++) {
      const kind = fd.get('fxKind' + i);
      if (!kind) continue;
      const amount = String(fd.get('fxAmount' + i) || '')
        .trim()
        .toLowerCase();
      const row = {};
      if (kind === 'dice') {
        if (!/^[1-9]\d?d[1-9]\d{0,2}$/.test(amount)) throw Error(`Daño extra ${i + 1}: escribí el dado como «1d6».`);
        row.dice = amount;
      } else {
        const n = Number(amount);
        if (!Number.isInteger(n) || n < 1 || n > 99)
          throw Error(`Daño extra ${i + 1}: escribí un número entre 1 y 99.`);
        row.flat = n;
      }
      row.type = String(fd.get('fxType' + i) || '');
      const vsType = String(fd.get('fxVsType' + i) || '');
      if (vsType === 'other') {
        const vs = String(fd.get('fxVs' + i) || '').trim();
        if (!vs) throw Error(`Daño extra ${i + 1}: escribí la condición o elegí un tipo de criatura.`);
        row.vs = vs.slice(0, 60);
      } else if (vsType) {
        row.vsType = vsType;
        row.vs = M().creatureLabel(vsType);
      }
      if (fd.has('fxCrit' + i)) row.crit = true;
      extraDamage.push(row);
    }
    return M().cleanFx({
      hitBonus: intOf(fd, 'fxHit', -5, 10, 'Bono al ataque'),
      dmgBonus: intOf(fd, 'fxDmg', -5, 10, 'Bono al daño'),
      extraDamage,
      damageType: String(fd.get('fxDamageType') || ''),
      magical: fd.has('fxMagical'),
      silvered: fd.has('fxSilvered'),
      adamantine: fd.has('fxAdamantine'),
      finesse: fd.has('fxFinesse'),
      ignoreResistance: fd.getAll('fxIgnore').map(String),
    });
  }

  // ---------- Otros objetos (anillos, capas, amuletos, pociones…) ----------
  const NUMS = [
    ['ac', 'Bono a la CA'],
    ['save', 'Bono a todas las salvaciones'],
    ['check', 'Bono a las pruebas de característica'],
    ['spellAttack', 'Bono al ataque de conjuro'],
    ['spellDC', 'Bono a la CD de conjuros'],
  ];
  const ABIL = [
    ['str', 'Fuerza'],
    ['dex', 'Destreza'],
    ['con', 'Constitución'],
    ['int', 'Inteligencia'],
    ['wis', 'Sabiduría'],
    ['cha', 'Carisma'],
  ];
  function otherFields(m = {}) {
    const c = m.charges || {};
    return `<div class="item-fx" data-item-fx="other"><div class="form-grid">${NUMS.map(([k, l]) => bonus(l, 'fx_' + k, m[k])).join('')}</div><fieldset class="campaign-sources"><legend>Características fijas (vacío = no cambia)</legend><div class="form-grid">${ABIL.map(
      ([k, l]) => input(l, 'fxSet_' + k, m.set?.[k] || '', 'number', 'min="1" max="30" step="1"'),
    ).join(
      '',
    )}</div></fieldset>${typeList('Resistencia a', 'fxResist', m.resist || [])}${typeList('Inmunidad a', 'fxImmune', m.immune || [])}<div class="form-grid">${input('Cargas máximas (0 = sin cargas)', 'fxCharges', c.max || 0, 'number', 'min="0" max="100" step="1"')}${input('Recupera al amanecer (ej. 1d6+1)', 'fxRegain', c.regain ?? '1d6+1', 'text', 'maxlength="12"')}${input('Curación al usarla (ej. 2d4+2)', 'fxHeal', m.heal || '', 'text', 'maxlength="20" placeholder="2d4+2"')}</div></div>`;
  }
  function readOther(fd) {
    const out = {};
    for (const [k, l] of NUMS) {
      const n = intOf(fd, 'fx_' + k, -5, 10, l);
      if (n) out[k] = n;
    }
    for (const [k, l] of ABIL) {
      const n = intOf(fd, 'fxSet_' + k, 1, 30, l);
      if (n) (out.set ||= {})[k] = n;
    }
    for (const [k, name] of [
      ['resist', 'fxResist'],
      ['immune', 'fxImmune'],
    ]) {
      const list = fd.getAll(name).map(String);
      if (list.length) out[k] = list;
    }
    const max = intOf(fd, 'fxCharges', 0, 100, 'Cargas');
    if (max) {
      const regain = String(fd.get('fxRegain') || '0').replace(/\s/g, '') || '0';
      if (!/^\d+(d\d+)?(\+\d+)?$/.test(regain)) throw Error('Recuperación: usá un número o dados como 1d6+1.');
      out.charges = { max, regain, spent: 0 };
    }
    const heal = String(fd.get('fxHeal') || '').replace(/\s/g, '');
    if (heal) {
      if (!/^\d+d\d+\+\d+$/.test(heal)) throw Error('Curación: escribila como «2d4+2».');
      out.heal = heal;
    }
    return out;
  }

  return { weaponFields, readWeapon, otherFields, readOther };
})();
if (typeof globalThis !== 'undefined') globalThis.ItemFxUI = ItemFxUI;
