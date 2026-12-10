/* Mesa compartida con Supabase. Es opcional: sin configuración, todo sigue guardándose solo en el dispositivo. */
(function (root) {
  'use strict';
  const cfg = root.CLOUD_CONFIG || {};
  const enabled = Boolean(cfg.url && cfg.key);
  const DM_TABLES = 'dnd-cloud-dm-v1';
  // Órdenes que solo el DM puede publicar y que la app del jugador aplica a su ficha.
  const COMMANDS = [
    'damage',
    'heal',
    'temp',
    'condition',
    'exhaustion',
    'rest',
    'gold',
    'item',
    'level',
    'inspiration',
    'bonus-die',
    'effect',
    'gold-remove',
    'xp',
    'reroll',
  ];
  let client = null,
    loading = null,
    timer = null,
    status = 'idle',
    realtimeWorker = false;
  const listeners = new Set(),
    pending = new Map();

  function setRealtimeWorker(on) {
    realtimeWorker = Boolean(on);
  }

  function loadSdk() {
    if (root.supabase) return Promise.resolve();
    return (loading ||= new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = './vendor/supabase.js';
      s.onload = ok;
      s.onerror = () => {
        loading = null;
        fail(Error('No se pudo conectar con la mesa. Revisá tu conexión.'));
      };
      document.head.append(s);
    }));
  }
  function friendly(e) {
    const msg = String(e?.message || e || '');
    if (/fetch|network|Failed to/i.test(msg))
      return Error('Sin conexión con la mesa. Se reintentará al volver la conexión.');
    if (/Anonymous sign-ins are disabled/i.test(msg))
      return Error('La mesa no permite ingresos anónimos. Activalos en Supabase → Authentication → Providers.');
    if (/captcha/i.test(msg)) return Error('Falló la verificación anti-bots. Recargá la página y volvé a intentar.');
    return Error(msg || 'No se pudo completar la operación en la mesa.');
  }
  const check = ({ data, error }) => {
    if (error) throw friendly(error);
    return data;
  };
  async function api() {
    if (!enabled) throw Error('La mesa compartida no está configurada en esta copia de la aplicación.');
    await loadSdk();
    if (!client) {
      const options = {
        auth: {
          storageKey: 'dnd-cloud-auth',
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'implicit',
        },
      };
      if (realtimeWorker && typeof root.Worker === 'function') options.realtime = { worker: true };
      client = root.supabase.createClient(cfg.url, cfg.key, options);
    }
    return client;
  }
  // Verificación anti-bots (Cloudflare Turnstile), solo la primera vez que el navegador se conecta.
  function captcha() {
    return new Promise((resolve, reject) => {
      const box = document.createElement('div');
      box.className = 'captcha-box';
      box.innerHTML = '<p>Verificando que no sos un bot…</p><div></div>';
      document.body.append(box);
      const done = fn => v => {
        box.remove();
        fn(v);
      };
      const draw = () =>
        root.turnstile.render(box.lastChild, {
          sitekey: cfg.captchaSiteKey,
          callback: done(resolve),
          'error-callback': done(() => reject(Error('No se pudo completar la verificación anti-bots. Reintentá.'))),
        });
      if (root.turnstile) return draw();
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.onload = draw;
      s.onerror = done(() => reject(Error('No se pudo cargar la verificación anti-bots. Revisá tu conexión.')));
      document.head.append(s);
    });
  }
  // En desarrollo local no hay captcha: para probar, desactivalo temporalmente en Supabase.
  const isLocal = () => location.hostname === 'localhost' || /^127\.\d+\.\d+\.\d+$/.test(location.hostname);
  async function user() {
    const c = await api();
    const { data } = await c.auth.getSession();
    if (data.session) return data.session.user;
    const captchaToken = cfg.captchaSiteKey && !isLocal() ? await captcha() : undefined;
    const r = await c.auth.signInAnonymously(captchaToken ? { options: { captchaToken } } : undefined);
    if (r.error) throw friendly(r.error);
    // Primera sesión de este navegador (por ejemplo, al unirse a una mesa): empieza la copia en la nube.
    setTimeout(backupMissing, 0);
    return r.data.user;
  }

  // ---------- Acceso con email (la misma ficha en varios dispositivos) ----------
  // Usuario actual, sin crear uno anónimo.
  async function currentUser() {
    if (!enabled) return null;
    const { data } = await (await api()).auth.getSession();
    return data.session?.user || null;
  }
  const returnUrl = () => location.origin + location.pathname;
  function hasLocalCloudData() {
    if (dmTables().length) return true;
    for (let i = 0; i < localStorage.length; i++) if (/-cloud$/.test(localStorage.key(i))) return true;
    return false;
  }
  // Guarda el acceso de este dispositivo con email y contraseña. No se envían correos
  // (en Supabase, «Confirm email» tiene que estar desactivado).
  async function linkEmail(email, password) {
    await user();
    const c = await api();
    let r = await c.auth.updateUser({ email, password });
    // Un intento anterior se cortó después de guardar (recarga, conexión): el servidor ya tiene ese email y
    // esa contraseña y responde «should be different». Se toma como guardado y se refresca la sesión.
    if (r.error && /should be different|same.*password/i.test(r.error.message)) {
      const fresh = await c.auth.refreshSession();
      if (fresh.data?.user?.email?.toLowerCase() === email.toLowerCase())
        r = { data: { user: fresh.data.user }, error: null };
    }
    if (r.error)
      throw /already.*registered|already been registered|exists/i.test(r.error.message)
        ? Object.assign(Error('Ese email ya tiene un acceso.'), { code: 'merge' })
        : friendly(r.error);
    if (r.data.user?.new_email && !r.data.user?.email)
      throw Error('El servidor todavía pide confirmar el email por correo. Avisale a quien administra la mesa.');
    // La sesión guardada todavía dice «anónimo» hasta refrescarla.
    await c.auth.refreshSession().catch(() => {});
    dispatchEvent(new CustomEvent('cloud-login', { detail: { error: '' } }));
    return r.data.user;
  }
  // Cuenta nueva sin pasar por una mesa: sesión anónima, email y contraseña, y copia de todas las fichas
  // de este dispositivo a la cuenta. Devuelve cuántas fichas quedaron vinculadas.
  async function createAccount(email, password) {
    await linkEmail(email, password);
    await backupAll().catch(() => 0);
    return root.CharacterStorage ? ownSheets().length : 0;
  }
  async function requestPasswordReset(email) {
    const captchaToken = cfg.captchaSiteKey && !isLocal() ? await captcha() : undefined;
    check(
      await (
        await api()
      ).auth.resetPasswordForEmail(email, {
        redirectTo: new URL('./recover.html', location.href).href,
        ...(captchaToken ? { captchaToken } : {}),
      }),
    );
  }
  async function changePassword(password) {
    const r = await (await api()).auth.updateUser({ password });
    if (r.error) throw friendly(r.error);
  }
  // En otro dispositivo: entrar con el email y la contraseña guardados.
  async function signIn(email, password) {
    const me = await currentUser();
    // Entrar directo dejaría sin dueño las fichas de este dispositivo: se ofrece juntar las cuentas.
    if (me?.is_anonymous && hasLocalCloudData())
      throw Object.assign(Error('Este dispositivo tiene fichas o mesas con un acceso sin email.'), { code: 'merge' });
    const captchaToken = cfg.captchaSiteKey && !isLocal() ? await captcha() : undefined;
    const r = await (
      await api()
    ).auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
    if (r.error)
      throw /invalid login|credentials/i.test(r.error.message)
        ? Error('Email o contraseña incorrectos.')
        : friendly(r.error);
    // Otra cuenta: las marcas de «ya copiada» eran de la anterior; las fichas de acá se copian a esta.
    try {
      localStorage.removeItem(BACKUP_AT);
    } catch {}
    setTimeout(backupMissing, 0);
    dispatchEvent(new CustomEvent('cloud-login', { detail: { error: '' } }));
  }
  // Juntar cuentas: las fichas, mesas y membresías del acceso anónimo de este dispositivo pasan a la
  // cuenta con email. El código de un solo uso se guarda hasta canjearlo, por si se corta la conexión.
  const MERGE = 'dnd-merge-token-v1';
  async function mergeInto(email, password) {
    const me = await currentUser();
    if (!me?.is_anonymous) throw Error('Este dispositivo ya usa una cuenta con email.');
    const token = check(await (await api()).rpc('create_transfer_token'));
    localStorage.setItem(MERGE, token);
    const captchaToken = cfg.captchaSiteKey && !isLocal() ? await captcha() : undefined;
    const r = await (
      await api()
    ).auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
    if (r.error) {
      localStorage.removeItem(MERGE);
      throw /invalid login|credentials/i.test(r.error.message)
        ? Error('Email o contraseña incorrectos. Usá la contraseña de esa cuenta.')
        : friendly(r.error);
    }
    return finishMerge();
  }
  async function finishMerge() {
    const token = localStorage.getItem(MERGE);
    if (!token) return null;
    const moved = check(await (await api()).rpc('redeem_transfer_token', { p_token: token }));
    localStorage.removeItem(MERGE);
    dispatchEvent(new CustomEvent('cloud-login', { detail: { error: '' } }));
    return moved;
  }
  const mergePending = () => !!localStorage.getItem(MERGE);

  // Los PNJ aliados y enemigos viven en la fila de la mesa: no son fichas propias ni se respaldan en la cuenta.
  const pnjSheet = sheet => sheet?.friendlyNpc === true || sheet?.enemyNpc === true;
  // Fichas propias de este dispositivo (sin las copias de PNJ que usa la pantalla del DM).
  const ownSheets = () => root.CharacterStorage.ownList();
  // Fichas de este usuario en cualquier mesa, para traerlas a este dispositivo.
  async function myCharacters() {
    const me = await currentUser();
    if (!me) return [];
    const c = await api();
    const rows = check(
      await c
        .from('characters')
        .select('id, name, data, updated_at, campaign_id, campaigns(name, code)')
        .eq('owner_id', me.id)
        .order('name'),
    ).filter(row => !pnjSheet(row.data));
    if (rows.some(row => !row.campaigns) && (await supportsPrivateTables(c))) {
      const tables = check(await c.rpc('member_campaigns'));
      for (const row of rows) row.campaigns ||= tables.find(t => t.id === row.campaign_id);
    }
    return rows;
  }
  async function myDmTables() {
    const me = await currentUser();
    if (!me) return [];
    const rows = check(await (await api()).from('campaigns').select('id, name, code').eq('dm_id', me.id));
    rows.forEach(rememberDmTable);
    return rows;
  }
  // Guarda una ficha de la mesa en este dispositivo (vinculada) y devuelve su id local.
  function restore(row) {
    for (const x of root.CharacterStorage.list()) if (link(x.key)?.characterId === row.id) return x.id;
    const npc = pnjSheet(row.data);
    const id = root.CharacterStorage.add(row.data, npc ? row.id : undefined),
      key = 'dnd-character-' + id;
    setLink(key, {
      campaignId: row.campaign_id,
      campaignName: row.campaigns?.name || 'Mesa',
      code: row.campaigns?.code || '',
      characterId: row.id,
      syncedAt: row.updated_at,
      dirty: false,
    });
    return id;
  }
  // Al volver desde el enlace del correo, Supabase deja la sesión en la URL: se toma y se limpia la dirección.
  if (enabled && typeof location !== 'undefined' && /access_token=|error_description=/.test(location.hash)) {
    const err = /error_description=([^&]+)/.exec(location.hash)?.[1];
    api()
      .then(c => c.auth.getSession())
      .catch(() => {})
      .finally(() => {
        history.replaceState(null, '', location.pathname + location.search);
        const detail = { error: err ? decodeURIComponent(err.replace(/\+/g, ' ')) : '' };
        dispatchEvent(new CustomEvent('cloud-login', { detail }));
      });
  }

  // Vínculo local entre una ficha del dispositivo y su copia en la mesa.
  const linkKey = key => key + '-cloud';
  function link(key) {
    try {
      return key ? JSON.parse(localStorage.getItem(linkKey(key)) || 'null') : null;
    } catch {
      return null;
    }
  }
  function setLink(key, value) {
    if (value) localStorage.setItem(linkKey(key), JSON.stringify(value));
    else {
      localStorage.removeItem(linkKey(key));
      pending.delete(key);
    }
  }

  function setStatus(next) {
    status = next;
    listeners.forEach(fn => fn(status));
  }
  function onStatus(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // Mesas creadas o dirigidas desde este dispositivo.
  function dmTables() {
    try {
      const list = JSON.parse(localStorage.getItem(DM_TABLES) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }
  function rememberDmTable(c) {
    const list = dmTables().filter(x => x.id !== c.id);
    localStorage.setItem(DM_TABLES, JSON.stringify([{ id: c.id, name: c.name, code: c.code }, ...list].slice(0, 20)));
  }
  function forgetDmTable(id) {
    localStorage.setItem(DM_TABLES, JSON.stringify(dmTables().filter(x => x.id !== id)));
    localStorage.removeItem(DM_TABLES + '-summary-' + id);
  }
  // Datos ya leídos al abrir una mesa, para consultar su resumen sin otra petición.
  function dmTableSummary(id) {
    try {
      return JSON.parse(localStorage.getItem(DM_TABLES + '-summary-' + id) || 'null');
    } catch {
      return null;
    }
  }
  function rememberDmTableSummary(id, summary) {
    const key = DM_TABLES + '-summary-' + id;
    try {
      const value = JSON.stringify(summary);
      if (localStorage.getItem(key) !== value) localStorage.setItem(key, value);
    } catch {
      // Si el dispositivo no puede guardar el resumen, la mesa sigue funcionando.
    }
  }

  async function createCampaign(name, display) {
    await user();
    const c = check(await (await api()).rpc('create_campaign', { p_name: name, p_display: display }));
    rememberDmTable(c);
    return c;
  }
  // ---------- Ajustes de la mesa (los elige el DM) ----------
  const PENDING = 'dnd-pending-table-v1';
  function cleanSettings(x) {
    const known = Object.keys(root.CampaignData?.sources || {});
    const sources = Array.isArray(x?.sources) ? x.sources.filter(k => known.includes(k)) : [];
    const level = Number(x?.startLevel);
    return {
      sources: !sources.length
        ? (root.CampaignData?.defaults || []).slice()
        : sources.includes('PHB')
          ? sources
          : ['PHB', ...sources],
      startLevel: Number.isInteger(level) && level >= 1 && level <= 20 ? level : 1,
      rules: typeof x?.rules === 'string' ? x.rules.slice(0, 2000) : '',
      showEnemyAC: x?.showEnemyAC === true,
      abilities: cleanAbilityRules(x?.abilities),
      session: cleanSession(x?.session),
      log: Array.isArray(x?.log) ? x.log.map(cleanLog).filter(Boolean).slice(-200) : [],
      // Misiones, calendario y tiempo entre aventuras (chronicle.js).
      ...(root.Chronicle ? root.Chronicle.clean(x) : { quests: [], calendar: null, downtime: [] }),
    };
  }
  // Sesiones: la que está en curso y el registro de las terminadas.
  const isDate = v => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));
  function cleanSession(s) {
    return s && Number.isInteger(s.n) && s.n > 0 && s.n < 100000 && isDate(s.start) ? { n: s.n, start: s.start } : null;
  }
  function cleanLog(e) {
    if (!cleanSession(e) || !isDate(e.end)) return null;
    const n = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
    return {
      n: e.n,
      start: e.start,
      end: e.end,
      minutes: n(e.minutes, 100000),
      xp: n(e.xp, 1000000),
      levelUp: e.levelUp === true,
      notes: typeof e.notes === 'string' ? e.notes.slice(0, 1000) : '',
    };
  }
  // Cómo se generan las características al crear personajes: métodos permitidos y sus parámetros.
  const ABILITY_METHODS = ['manual', 'array', 'pointbuy', 'roll'];
  function cleanAbilityRules(a) {
    const int = (v, min, max, def) =>
      Number.isInteger(Number(v)) && v !== '' && v !== null && Number(v) >= min && Number(v) <= max ? Number(v) : def;
    const methods = Array.isArray(a?.methods) ? ABILITY_METHODS.filter(m => a.methods.includes(m)) : [];
    const array =
      Array.isArray(a?.array) && a.array.length === 6 && a.array.every(v => int(v, 3, 20, null) !== null)
        ? a.array.map(Number)
        : [15, 14, 13, 12, 10, 8];
    return {
      methods: methods.length ? methods : ABILITY_METHODS.slice(),
      array,
      points: int(a?.points, 1, 60, 27),
      rollMin: int(a?.rollMin, 0, 18, 0),
    };
  }
  async function updateSettings(id, settings) {
    const clean = cleanSettings(settings);
    const res = await (await api()).from('campaigns').update({ settings: clean }).eq('id', id).select('id');
    // Sin la migración 016 los ajustes no pueden pasar de 8 KB: misiones, calendario y actividades ocupan más.
    if (res.error && /campaigns_settings_check/.test(res.error.message || ''))
      throw Error(
        'La mesa ya no tiene lugar para guardar más. Corré la migración 016 en Supabase (amplía el espacio de misiones y calendario) o borrá misiones viejas.',
      );
    const rows = check(res);
    if (!rows.length) throw Error('Solo el DM de la mesa puede cambiar sus ajustes.');
    return clean;
  }
  // Unirse sin ficha: la mesa queda pendiente hasta crear el personaje.
  async function joinOnly(code, display) {
    await user();
    const camp = check(await (await api()).rpc('join_campaign', { p_code: code, p_display: display }));
    const pending = { campaignId: camp.id, name: camp.name, code: camp.code, settings: cleanSettings(camp.settings) };
    localStorage.setItem(PENDING, JSON.stringify(pending));
    return pending;
  }
  function pendingTable() {
    try {
      return JSON.parse(localStorage.getItem(PENDING) || 'null');
    } catch {
      return null;
    }
  }
  function clearPending() {
    localStorage.removeItem(PENDING);
  }
  async function joinCampaign(code, display, key, state) {
    await user();
    const c = await api();
    const camp = check(await c.rpc('join_campaign', { p_code: code, p_display: display }));
    return attach(key, state, camp);
  }
  // La ficha privada y su resumen público se actualizan juntos en la misma fila.
  let privateTables;
  async function supportsPrivateTables(c) {
    if (privateTables !== undefined || typeof c.rpc !== 'function') return !!privateTables;
    const res = await c.rpc('member_campaigns');
    if (res.error?.code === 'PGRST202') return (privateTables = false);
    check(res);
    privateTables = true;
    return true;
  }
  function sheetPayload(state, publishSummary) {
    const row = { name: state.name, data: state };
    if (publishSummary && root.PartyView) {
      const { gold, ...summary } = root.PartyView.summarize(state);
      row.public_summary = summary;
    }
    return row;
  }
  // Sube la ficha a una mesa a la que ya se unió este acceso y la vincula.
  async function attach(key, state, camp) {
    const c = await api();
    const fields = sheetPayload(state, await supportsPrivateTables(c));
    const row = check(
      await c
        .from('characters')
        .insert({ campaign_id: camp.id || camp.campaignId, ...fields })
        .select('id, updated_at')
        .single(),
    );
    setLink(key, {
      campaignId: camp.id || camp.campaignId,
      campaignName: camp.name,
      code: camp.code,
      characterId: row.id,
      syncedAt: row.updated_at,
      dirty: false,
    });
    setStatus('synced');
    return { ...camp, settings: cleanSettings(camp.settings) };
  }
  async function createFriendlyNpc(campaign, state) {
    const me = await user();
    if (!campaign?.id || campaign.dm_id !== me.id || state?.friendlyNpc !== true)
      throw Error('Solo el DM puede crear PNJ aliados de esta mesa.');
    const c = await api();
    const fields = sheetPayload(state, await supportsPrivateTables(c));
    return check(
      await c
        .from('characters')
        .insert({ campaign_id: campaign.id, ...fields })
        .select('id')
        .single(),
    );
  }
  async function createEnemyNpc(campaign, state) {
    const r = await (
      await api()
    ).rpc('create_enemy_npc', {
      p_campaign: campaign.id,
      p_data: state,
      p_summary: sheetPayload(state, true).public_summary,
    });
    if (r.error?.code === 'PGRST202') throw Error('Para crear PNJ enemigos, ejecutá la migración 022 en Supabase.');
    return check(r);
  }
  async function addEnemyNpcToInitiative(id, initiative, hidden) {
    return check(
      await (
        await api()
      ).rpc('add_enemy_npc_to_initiative', {
        p_character: id,
        p_init: initiative,
        p_hidden: hidden,
      }),
    );
  }
  async function leave(key) {
    const l = link(key);
    if (!l) return;
    const c = await api(),
      me = await user();
    check(await c.from('characters').delete().eq('id', l.characterId));
    const others = check(await c.from('characters').select('id').eq('campaign_id', l.campaignId).eq('owner_id', me.id));
    if (!others.length) check(await c.from('members').delete().eq('campaign_id', l.campaignId).eq('user_id', me.id));
    setLink(key, null);
    setStatus('idle');
  }

  // El guardado local y la marca dirty permiten retomar las subidas al volver a abrir la ficha.
  function changed(key, state) {
    const l = link(key);
    if (!l) return;
    if (!l.dirty) setLink(key, { ...l, dirty: true });
    pending.set(key, state);
    setStatus('pending');
    clearTimeout(timer);
    timer = setTimeout(flush, 1200);
  }
  let uploadInFlight = null;
  function flush() {
    return (uploadInFlight ||= flushPending().finally(() => {
      uploadInFlight = null;
    }));
  }
  async function readTableSheet(c, l) {
    return check(await c.from('characters').select('data, updated_at').eq('id', l.characterId).maybeSingle());
  }
  async function flushPending() {
    clearTimeout(timer);
    let outcome = 'synced';
    if (!pending.size) return !['offline', 'conflict', 'removed'].includes(status);
    setStatus('syncing');
    try {
      const c = await api();
      for (const [key, state] of pending) {
        pending.delete(key);
        const l = link(key);
        if (!l) continue;
        try {
          let row =
            l.syncedAt &&
            check(
              await c
                .from('characters')
                .update(sheetPayload(state, await supportsPrivateTables(c)))
                .eq('id', l.characterId)
                .eq('updated_at', l.syncedAt)
                .select('updated_at')
                .maybeSingle(),
            );
          if (!row) {
            const remote = await readTableSheet(c, l);
            if (!remote) {
              setLink(key, null);
              pending.delete(key);
              outcome = 'removed';
              continue;
            }
            if (!sameSheet(remote.data, state)) {
              pending.delete(key);
              outcome = 'conflict';
              continue;
            }
            row = remote;
          }
          const current = link(key);
          if (current?.characterId === l.characterId)
            setLink(key, { ...current, syncedAt: row.updated_at, dirty: pending.has(key) });
        } catch (e) {
          if (!pending.has(key)) pending.set(key, state);
          throw e;
        }
      }
    } catch {
      setStatus('offline');
      return false;
    }
    setStatus(outcome);
    return outcome === 'synced';
  }
  if (typeof addEventListener === 'function') addEventListener('online', () => pending.size && flush());

  // ---------- Copia en la nube de cada ficha (también las que no están en una mesa) ----------
  // Solo con una sesión ya abierta en este navegador (mesa o acceso guardado): nunca crea una cuenta sola.
  const BACKUP_AT = 'dnd-backup-at-v1';
  let backupQueue = new Map(),
    backupTimer = null;
  const hasSession = () => {
    try {
      return enabled && !!localStorage.getItem('dnd-cloud-auth');
    } catch {
      return false;
    }
  };
  const localId = key => (key.startsWith('dnd-character-') ? key.slice('dnd-character-'.length) : 'darien');
  function backupTimes() {
    try {
      return JSON.parse(localStorage.getItem(BACKUP_AT) || '{}') || {};
    } catch {
      return {};
    }
  }
  function markBackup(id, at) {
    try {
      localStorage.setItem(BACKUP_AT, JSON.stringify({ ...backupTimes(), [id]: at }));
    } catch {}
  }
  // Dónde está guardada una ficha, sin pedir nada a la red: mesa, copia en la cuenta o solo este dispositivo.
  // «email» es una cuenta que se abre en otro dispositivo; «browser», un acceso anónimo que vive en este navegador.
  function copyState(key) {
    const id = key ? localId(key) : '',
      l = link(key);
    let account = '';
    if (hasSession()) {
      account = 'email';
      try {
        if (JSON.parse(localStorage.getItem('dnd-cloud-auth') || 'null')?.user?.is_anonymous) account = 'browser';
      } catch {}
    }
    return {
      table: l?.campaignName || '',
      account,
      at: (id && backupTimes()[id]) || '',
      pending: !!(id && (dirtySet()[id] || backupQueue.has(id))),
    };
  }
  // Fichas cambiadas en este dispositivo desde su última copia (sobrevive a recargar la página).
  const DIRTY = 'dnd-backup-dirty-v1';
  function dirtySet() {
    try {
      return JSON.parse(localStorage.getItem(DIRTY) || '{}') || {};
    } catch {
      return {};
    }
  }
  function setDirty(id, on) {
    try {
      const d = dirtySet();
      if (on) d[id] = true;
      else delete d[id];
      localStorage.setItem(DIRTY, JSON.stringify(d));
    } catch {}
  }
  function sameSheet(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
      return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && sameSheet(a[k], b[k]));
  }
  function backup(key, state) {
    if (!hasSession() || !key || !state || pnjSheet(state)) return;
    setDirty(localId(key), true);
    backupQueue.set(localId(key), state);
    clearTimeout(backupTimer);
    backupTimer = setTimeout(() => flushBackups().catch(() => {}), 4000);
  }
  let backupUpload = null;
  function flushBackups() {
    return (backupUpload ||= flushBackupQueue().finally(() => {
      backupUpload = null;
    }));
  }
  async function readBackup(c, id) {
    return check(await c.from('backups').select('local_id, name, data, updated_at').eq('local_id', id).maybeSingle());
  }
  // La identidad de mesa viaja en la copia ya existente de JSONB.
  function backupData(row) {
    if (!row) return null;
    const { backupTableCharacterId, ...sheet } = row.data;
    return sheet;
  }
  async function writeBackup(c, id, data, expected) {
    const name = String(data.name || '').slice(0, 100);
    const table = c.from('backups');
    const tableId =
      link('dnd-character-' + id)?.characterId || (id === 'darien' ? link('darien-voss-2014-v1')?.characterId : '');
    const payload = tableId ? { ...data, backupTableCharacterId: tableId } : data;
    const q = expected
      ? table.update({ name, data: payload }).eq('local_id', id).eq('updated_at', expected)
      : table.upsert([{ local_id: id, name, data: payload }], {
          onConflict: 'owner_id,local_id',
          ignoreDuplicates: true,
        });
    const saved = check(await q.select('local_id, updated_at').maybeSingle());
    const row = saved || (await readBackup(c, id));
    if (!row || (!saved && !sameSheet(backupData(row), data))) return { conflict: row };
    markBackup(id, row.updated_at);
    if (!backupQueue.has(id)) setDirty(id, false);
    return { saved: true };
  }
  async function flushBackupQueue() {
    clearTimeout(backupTimer);
    if (!backupQueue.size || !hasSession()) return 0;
    const c = await api();
    let count = 0;
    const failed = new Map();
    let error;
    for (const [id, data] of backupQueue) {
      backupQueue.delete(id);
      if (pnjSheet(data)) {
        setDirty(id, false);
        continue;
      }
      try {
        const result = await writeBackup(c, id, data, backupTimes()[id]);
        if (result.saved) count++;
        else setDirty(id, true);
      } catch (e) {
        failed.set(id, data);
        error ||= e;
      }
    }
    for (const [id, data] of failed) if (!backupQueue.has(id)) backupQueue.set(id, data);
    dispatchEvent(new CustomEvent('cloud-backup'));
    if (error) throw error;
    return count;
  }
  // Copia ya todas las fichas del dispositivo.
  async function backupAll() {
    if (!(await currentUser()))
      throw Error('Conectate a una mesa o guardá tu acceso para activar la copia en la nube.');
    for (const x of ownSheets()) {
      try {
        const id = localId(x.key);
        backupQueue.set(id, JSON.parse(localStorage.getItem(x.key)));
        setDirty(id, true);
      } catch {}
    }
    return flushBackups();
  }
  // «Subir ficha»: deja cada ficha igual en este dispositivo y en la nube, con la versión más nueva.
  // - Solo cambió acá (o no está en la nube) → se sube.
  // - Solo cambió en la nube (otro dispositivo) → se trae.
  // - Cambió en los dos → conflicto: se devuelve para que la persona elija.
  // only: id local de una sola ficha. Devuelve { up, down, same, conflicts, activeChanged }.
  async function syncBackups(only = '') {
    if (!(await currentUser()))
      throw Error('Creá una cuenta o conectate a una mesa para guardar tus fichas en la nube.');
    await backupUpload?.catch(() => {});
    clearTimeout(backupTimer);
    const c = await api();
    let q = c.from('backups').select('local_id, name, data, updated_at');
    if (only) q = q.eq('local_id', only);
    const cloud = new Map(check(await q).map(r => [r.local_id, r]));
    const times = backupTimes(),
      dirty = dirtySet(),
      active = root.CharacterStorage.activeKey(),
      out = { up: [], down: [], same: 0, conflicts: [], activeChanged: false };
    for (const x of ownSheets()) {
      const id = localId(x.key);
      if (only && id !== only) continue;
      const raw = localStorage.getItem(x.key);
      let local;
      try {
        local = JSON.parse(raw);
      } catch {
        continue;
      }
      if (!local) continue;
      backupQueue.delete(id);
      let r = cloud.get(id);
      if (r && sameSheet(local, backupData(r))) {
        markBackup(id, r.updated_at);
        setDirty(id, false);
        out.same++;
        continue;
      }
      if (!r || r.updated_at === times[id]) {
        setDirty(id, true);
        const result = await writeBackup(c, id, local, r?.updated_at);
        if (result.saved) {
          out.up.push(local.name || 'Sin nombre');
          continue;
        }
        r = result.conflict;
        if (!r) throw Error('La copia cambió mientras se sincronizaba. Volvé a intentar.');
      } else if (times[id] && !dirty[id] && !dirtySet()[id] && localStorage.getItem(x.key) === raw) {
        root.CharacterStorage.replace(id, backupData(r));
        markBackup(id, r.updated_at);
        setDirty(id, false);
        out.down.push(r.data.name || x.name);
        if (x.key === active) out.activeChanged = true;
        continue;
      }
      out.conflicts.push({ id, name: x.name, cloudName: r.data?.name || r.name, cloudAt: r.updated_at });
    }
    if (backupQueue.size) backupTimer = setTimeout(() => flushBackups().catch(() => {}), 4000);
    return out;
  }
  // Conflicto resuelto por la persona: 'here' sube la de este dispositivo, 'cloud' la reemplaza por la de la nube.
  async function resolveBackup(id, keep, expected) {
    const x = root.CharacterStorage.list().find(e => localId(e.key) === id);
    if (!x) throw Error('Esa ficha ya no está en este dispositivo.');
    await backupUpload?.catch(() => {});
    const c = await api();
    const r = await readBackup(c, id);
    if (!r || (expected && expected !== r.updated_at))
      throw Error('La copia cambió. Volvé a sincronizar para revisar la versión actual.');
    backupQueue.delete(id);
    if (keep === 'here') {
      const result = await writeBackup(c, id, JSON.parse(localStorage.getItem(x.key)), r.updated_at);
      if (!result.saved) throw Error('La copia cambió. Volvé a sincronizar para revisar la versión actual.');
      return false;
    }
    root.CharacterStorage.replace(id, backupData(r));
    markBackup(id, r.updated_at);
    setDirty(id, false);
    return x.key === root.CharacterStorage.activeKey();
  }
  // Copias de la cuenta. Las de PNJ que se hayan subido antes quedan en el servidor, pero no se listan.
  async function backups() {
    if (!(await currentUser())) return [];
    return check(
      await (
        await api()
      )
        .from('backups')
        .select(
          'local_id, name, updated_at, table_character_id:data->>backupTableCharacterId, friendly_npc:data->>friendlyNpc, enemy_npc:data->>enemyNpc',
        )
        .order('name'),
    )
      .filter(r => r.friendly_npc !== 'true' && r.enemy_npc !== 'true')
      .map(({ friendly_npc, enemy_npc, ...r }) => r);
  }
  // Trae una copia al dispositivo: con el mismo id local, así las copias siguientes actualizan la misma fila.
  async function restoreBackup(local_id) {
    const row = check(
      await (await api()).from('backups').select('local_id, data, updated_at').eq('local_id', local_id).maybeSingle(),
    );
    if (!row) throw Error('Esa copia ya no está en la nube.');
    const id = root.CharacterStorage.add(backupData(row), row.local_id);
    markBackup(row.local_id, row.updated_at);
    return id;
  }
  async function deleteBackup(local_id) {
    check(await (await api()).from('backups').delete().eq('local_id', local_id));
  }
  if (typeof addEventListener === 'function')
    addEventListener('online', () => backupQueue.size && flushBackups().catch(() => {}));
  // Al abrir la app: las fichas que nunca se copiaron (por ejemplo, creadas antes de tener sesión) se suben.
  function backupMissing() {
    if (!hasSession()) return;
    const done = backupTimes(),
      dirty = dirtySet();
    for (const x of ownSheets())
      if (!done[localId(x.key)] || dirty[localId(x.key)])
        try {
          backupQueue.set(localId(x.key), JSON.parse(localStorage.getItem(x.key)));
        } catch {}
    if (backupQueue.size) backupTimer = setTimeout(() => flushBackups().catch(() => {}), 4000);
  }

  // Al abrir la ficha: decide si bajar la versión de la mesa, subir la local o preguntar.
  async function reconcile(key) {
    const l = link(key);
    if (!l) return { action: 'none' };
    const c = await api();
    const privateAccess = await supportsPrivateTables(c);
    const row = check(
      await c
        .from('characters')
        .select(privateAccess ? 'data, updated_at, public_summary' : 'data, updated_at')
        .eq('id', l.characterId)
        .maybeSingle(),
    );
    if (!row) {
      setLink(key, null);
      return { action: 'removed', link: l };
    }
    if (privateAccess && row.public_summary === null && root.PartyView) {
      const summary = sheetPayload(row.data, true).public_summary;
      const refreshed = check(
        await c
          .from('characters')
          .update({ public_summary: summary })
          .eq('id', l.characterId)
          .eq('updated_at', row.updated_at)
          .select('updated_at')
          .maybeSingle(),
      );
      const latest = link(key);
      if (refreshed && latest?.characterId === l.characterId && latest.syncedAt === row.updated_at) {
        l.syncedAt = refreshed.updated_at;
        l.dirty = latest.dirty;
        setLink(key, { ...latest, syncedAt: l.syncedAt });
      }
      if (refreshed) row.updated_at = refreshed.updated_at;
    }
    const remoteNewer = row.updated_at !== l.syncedAt;
    if (remoteNewer && l.dirty) return { action: 'conflict', remote: row.data, updatedAt: row.updated_at };
    if (remoteNewer) return { action: 'pull', remote: row.data, updatedAt: row.updated_at };
    return { action: l.dirty ? 'push' : 'none' };
  }
  function acceptRemote(key, updatedAt) {
    pending.delete(key);
    const l = link(key);
    if (l) setLink(key, { ...l, syncedAt: updatedAt, dirty: false });
    setStatus('synced');
  }

  async function party(campaignId) {
    const c = await api();
    const me = await user();
    const privateAccess = await supportsPrivateTables(c);
    const [campaign, members] = await Promise.all([
      privateAccess
        ? c.rpc('campaign_for_member', { p_campaign: campaignId }).then(check)
        : c.from('campaigns').select('id, name, code, dm_id, settings').eq('id', campaignId).maybeSingle().then(check),
      c.from('members').select('user_id, role, display_name, joined_at').eq('campaign_id', campaignId).then(check),
    ]);
    if (!campaign?.id) throw Error('La mesa ya no existe o no formás parte de ella.');
    const dm = campaign.dm_id === me.id;
    const characters = check(
      await (
        privateAccess && !dm
          ? c.from('character_summaries').select('id, owner_id, name, summary, updated_at')
          : c.from('characters').select('id, owner_id, name, data, updated_at')
      )
        .eq('campaign_id', campaignId)
        .order('name'),
    );
    // Botín y homebrew son opcionales: si la migración 003 no se aplicó, la mesa sigue funcionando.
    const rows = (table, order) =>
      c
        .from(table)
        .select('*')
        .eq('campaign_id', campaignId)
        .order(order)
        .then(r => r.data || []);
    // Combate compartido (migración 004): los jugadores no reciben combatant_secrets (RLS).
    const [loot, homebrew, combatants, secrets, encounter] = await Promise.all([
      rows('loot', 'created_at'),
      rows('homebrew', 'name'),
      rows('combatants', 'created_at'),
      c
        .from('combatant_secrets')
        .select('*')
        .eq('campaign_id', campaignId)
        .then(r => r.data || []),
      c
        .from('encounters')
        .select('*')
        .eq('campaign_id', campaignId)
        .maybeSingle()
        .then(r => r.data || null),
    ]);
    return {
      campaign,
      members,
      characters: characters.filter(c => !(dm && c.owner_id === campaign.dm_id && c.data?.enemyNpc === true)),
      enemyNpcs: dm ? characters.filter(c => c.owner_id === campaign.dm_id && c.data?.enemyNpc === true) : [],
      loot,
      homebrew,
      combatants,
      secrets,
      encounter,
      viewerIsDM: dm,
    };
  }
  async function events(campaignId, limit = 60) {
    return check(
      await (
        await api()
      )
        .from('events')
        .select('*')
        .eq('campaign_id', campaignId)
        .not('payload', 'cs', '{"boardOnly":true}')
        .order('id', { ascending: false })
        .limit(limit),
    );
  }
  async function post(campaignId, kind, payload = {}, { target = null, visibility = 'all' } = {}) {
    const me = await user();
    return check(
      await (
        await api()
      )
        .from('events')
        .insert({ campaign_id: campaignId, author_id: me.id, kind, payload, target_character: target, visibility })
        .select()
        .single(),
    );
  }
  async function spellZones(campaignId, mapId) {
    const db = await api();
    return check(
      await db
        .from('events')
        .select('payload')
        .eq('campaign_id', campaignId)
        .eq('kind', 'spell-zone')
        .eq('payload->>map', mapId)
        .gte('created_at', new Date(Date.now() - 86400000).toISOString())
        .order('id', { ascending: false })
        .limit(300),
    );
  }
  // Órdenes del DM que esta ficha todavía no aplicó (por ejemplo, si estaba sin conexión).
  async function pendingCommands(characterId) {
    return check(
      await (
        await api()
      )
        .from('events')
        .select('*')
        .eq('target_character', characterId)
        .is('applied_at', null)
        .in('kind', COMMANDS)
        .order('id'),
    );
  }
  async function markApplied(ids) {
    if (!ids.length) return;
    check(await (await api()).from('events').update({ applied_at: new Date().toISOString() }).in('id', ids));
  }
  // Apply damage for a hostile sheet that the DM does not have loaded.
  async function applyUnloadedEnemyDamage(campaignId, ids) {
    if (!ids.length) return false;
    const c = await api();
    const events = check(
      await c
        .from('events')
        .select('*')
        .eq('campaign_id', campaignId)
        .in('target_character', ids)
        .eq('kind', 'damage')
        .is('applied_at', null)
        .order('id'),
    );
    let changed = false;
    for (const id of new Set(events.map(e => e.target_character))) {
      const pending = events.filter(e => e.target_character === id).slice(0, 100);
      for (let attempt = 0; attempt < 4; attempt++) {
        const row = check(
          await c
            .from('characters')
            .select('data, updated_at')
            .eq('campaign_id', campaignId)
            .eq('id', id)
            .maybeSingle(),
        );
        if (row?.data?.enemyNpc !== true || row.data.hp === null) break;
        const sheet = root.Rules.validate(row.data);
        const seen = new Set(sheet.dmCommandsApplied || []);
        const missing = pending.filter(e => !seen.has(e.id));
        if (missing.length) {
          for (const e of missing) {
            const p = e.payload || {};
            const amount = Math.min(9999, root.Defenses.apply(sheet, root.Defenses.partsOf(p)).total);
            if (amount) {
              root.Combat.takeDamage(sheet, amount, Boolean(p.crit));
              sheet.log.unshift({
                date: e.created_at,
                text: (p.from || 'Mesa') + ': daño recibido ' + amount + (p.source ? ' (' + p.source + ')' : ''),
              });
            }
            seen.add(e.id);
          }
          sheet.log = sheet.log.slice(0, 100);
          sheet.dmCommandsApplied = [...seen].slice(-500);
          root.Rules.validate(sheet);
          const saved = check(
            await c
              .from('characters')
              .update(sheetPayload(sheet, true))
              .eq('id', id)
              .eq('updated_at', row.updated_at)
              .select('id')
              .maybeSingle(),
          );
          if (!saved) continue;
          changed = true;
        }
        await markApplied(pending.map(e => e.id));
        break;
      }
    }
    return changed;
  }

  // ---------- Combate compartido ----------
  // Orden de iniciativa igual al del servidor (advance_turn).
  const order = (list, active = false) =>
    [...list].sort(
      (a, b) =>
        (active ? (a.round_priority ?? Infinity) - (b.round_priority ?? Infinity) : 0) ||
        (a.turn_priority ?? Infinity) - (b.turn_priority ?? Infinity) ||
        (b.init ?? -999) - (a.init ?? -999) ||
        b.tiebreak - a.tiebreak ||
        String(a.created_at).localeCompare(b.created_at) ||
        String(a.id).localeCompare(b.id),
    );
  async function addCombatant(campaignId, row, secret = null) {
    const c = await api();
    const insert = r => c.from('combatants').insert(r).select().single();
    let result = await insert({ campaign_id: campaignId, ...row });
    // creature_type (039) es opcional: una base sin esa migración guarda el combatiente igual.
    if (row.creature_type !== undefined && /creature_type/i.test(result.error?.message || '')) {
      const { creature_type: _omit, ...rest } = row;
      result = await insert({ campaign_id: campaignId, ...rest });
    }
    const added = check(result);
    if (secret) {
      // damage_traits (029) y state (038) son opcionales: una base sin esas migraciones guarda el resto.
      const { damage_traits, state, ...stats } = secret;
      let row = {
        combatant_id: added.id,
        campaign_id: campaignId,
        ...stats,
        ...(damage_traits ? { damage_traits } : {}),
        ...(state ? { state } : {}),
      };
      let result = await c.from('combatant_secrets').insert(row);
      for (const column of ['state', 'damage_traits']) {
        if (!(column in row) || !new RegExp(column, 'i').test(result.error?.message || '')) continue;
        const { [column]: _omit, ...rest } = row;
        row = rest;
        result = await c.from('combatant_secrets').insert(row);
      }
      check(result);
    }
    return added;
  }
  // Estado del monstruo sin ficha (migración 038).
  async function updateMonsterState(id, state) {
    const result = await (await api()).from('combatant_secrets').update({ state }).eq('combatant_id', id);
    const message = result.error?.message || '';
    if (/\bstate\b/i.test(message) && /column|schema/i.test(message))
      throw Error('Aplicá la migración 038_monster_state.sql para guardar los usos de los monstruos.');
    check(result);
  }
  async function linkBoardMonster(id, profile) {
    const result = await (await api()).rpc('link_board_monster', { p_token: id, p_profile: profile });
    if (result.error?.code === 'PGRST202')
      throw Error('Aplicá la migración 029_board_monster_combat.sql para vincular el bloque a la ficha.');
    return check(result);
  }
  async function updateCombatant(id, patch) {
    check(await (await api()).from('combatants').update(patch).eq('id', id));
  }
  async function updateEncounter(campaignId, patch) {
    check(await (await api()).from('encounters').update(patch).eq('campaign_id', campaignId));
  }
  async function updateSecret(id, patch) {
    check(await (await api()).from('combatant_secrets').update(patch).eq('combatant_id', id));
  }
  async function removeCombatant(id) {
    check(await (await api()).from('combatants').delete().eq('id', id));
  }
  async function advanceTurn(campaignId) {
    return check(await (await api()).rpc('advance_turn', { p_campaign: campaignId }));
  }
  async function setInitiativeOrder(campaignId, mode, ids) {
    const result = await (
      await api()
    ).rpc('set_initiative_order', {
      p_campaign: campaignId,
      p_mode: mode,
      p_order: ids,
    });
    if (result.error?.code === 'PGRST202') {
      if (mode === 'individual') return;
      throw Error('Para usar esta regla de iniciativa, ejecutá la migración 021 en Supabase.');
    }
    check(result);
  }
  let hiddenTurnsSupport = false;
  async function hiddenTurnsReady() {
    if (hiddenTurnsSupport) return true;
    const c = await api();
    await user();
    const result = await c.rpc('combatant_is_hidden', { p_id: '00000000-0000-0000-0000-000000000000' });
    if (result.error?.code === 'PGRST202') return false;
    check(result);
    hiddenTurnsSupport = true;
    return true;
  }
  async function endCombat(campaignId) {
    check(await (await api()).rpc('end_combat', { p_campaign: campaignId }));
  }
  async function resolveAttack(target, total, natural, label, attacker) {
    return check(
      await (
        await api()
      ).rpc('resolve_attack', {
        p_target: target,
        p_total: total,
        p_natural: natural,
        p_label: label,
        p_attacker: attacker,
      }),
    );
  }
  async function damageCombatant(target, amount, label, attacker, details) {
    const c = await api();
    const args = { p_target: target, p_amount: amount, p_label: label, p_attacker: attacker };
    if (details) {
      const normalize = type => globalThis.Defenses?.normalize(type) || type || '';
      details = { ...details, type: normalize(details.type) };
      if (Array.isArray(details.parts))
        details.parts = details.parts.map(part => ({
          ...part,
          type: normalize(part.type),
          ...(details.magical === undefined ? {} : { magical: part.magical ?? details.magical }),
        }));
      else if (details.magical === true) details.parts = [{ amount, type: details.type, magical: true }];
      const r = await c.rpc('damage_combatant', { ...args, p_details: details });
      if (r.error?.code !== 'PGRST202') return check(r);
    }
    return check(await c.rpc('damage_combatant', args));
  }

  // ---------- Botín de la party ----------
  function missingLootColumn(error, column) {
    const message = error?.message || '';
    return (
      new RegExp(`\\b${column}\\b`, 'i').test(message) &&
      (['PGRST204', '42703'].includes(error?.code) ||
        /\bcolumn\b.*(?:does not exist|not found|schema cache)/i.test(message))
    );
  }
  function requireLootHidden({ error }) {
    if (missingLootColumn(error, 'hidden'))
      throw Error('Actualizá la base de datos para ocultar el botín (migración 031).');
  }
  async function addLoot(campaignId, item) {
    const insert = async row => {
      const result = await (
        await api()
      )
        .from('loot')
        .insert({ campaign_id: campaignId, ...row })
        .select()
        .single();
      requireLootHidden(result);
      return result;
    };
    const res = await insert(item);
    // Sin la migración 013 no existe la columna data: se agrega como texto y se avisa.
    if (item.data && missingLootColumn(res.error, 'data')) {
      const { data, ...plain } = item;
      return { ...check(await insert(plain)), legacy: true };
    }
    return check(res);
  }
  async function setLootHidden(ids, hidden) {
    const result = await (await api()).from('loot').update({ hidden }).is('claimed_character', null).in('id', ids);
    requireLootHidden(result);
    return check(result);
  }
  async function removeLoot(id) {
    check(await (await api()).from('loot').delete().eq('id', id));
  }
  // La reserva del objeto y su evento de entrega se graban en la misma transacción.
  async function claimLoot(id, characterId) {
    const r = await (await api()).rpc('claim_loot_for_delivery', { p_loot: id, p_character: characterId });
    if (r.error?.code === 'PGRST202')
      throw Error('Actualizá la base de datos para activar el botín recuperable (migración 018).');
    return check(r);
  }
  // ---------- Homebrew de la mesa ----------
  async function saveHomebrew(campaignId, entry, id = null) {
    const c = await api();
    const row = { campaign_id: campaignId, kind: entry.kind, name: entry.name, data: entry.data || {} };
    return check(
      await (id ? c.from('homebrew').update(row).eq('id', id) : c.from('homebrew').insert(row)).select().single(),
    );
  }
  async function removeHomebrew(id) {
    check(await (await api()).from('homebrew').delete().eq('id', id));
  }
  async function removeCharacter(id) {
    check(await (await api()).from('characters').delete().eq('id', id));
  }
  async function deleteCampaign(id) {
    const gone = check(await (await api()).from('campaigns').delete().eq('id', id).select('id'));
    if (!gone.length) throw Error('No se pudo eliminar: solo el DM que creó la mesa puede hacerlo, desde su acceso.');
    forgetDmTable(id);
  }

  // ---------- Huella de la mesa ----------
  // Lo mínimo para saber si el canal en vivo se perdió un cambio: fichas (id y última modificación), combatientes,
  // turno y el último evento. Comparar la huella local con la del servidor cuesta unos pocos KB; recargar toda la
  // mesa (fichas completas con retratos) cuesta cientos.
  function partyStamp(party, feed = null) {
    if (!party) return null;
    const chars = [...(party.characters || []), ...(party.enemyNpcs || [])]
      .map(c => c.id + '@' + (c.updated_at || ''))
      .sort()
      .join(',');
    const fighters = (party.combatants || [])
      .map(c => [c.id, c.status || '', c.init ?? '', c.hidden ? 1 : 0, (c.conditions || []).join('+')].join(':'))
      .sort()
      .join(',');
    const e = party.encounter;
    const enc = e ? [e.active ? 1 : 0, e.round ?? '', e.current_id ?? ''].join(':') : '';
    const ev = Array.isArray(feed) ? String(feed.reduce((m, x) => Math.max(m, Number(x?.id) || 0), 0)) : null;
    return { chars, fighters, enc, ev };
  }
  async function remoteStamp(campaignId, { dm = false, events = false } = {}) {
    const c = await api();
    const privateAccess = await supportsPrivateTables(c);
    const [characters, combatants, encounter, last] = await Promise.all([
      (privateAccess && !dm ? c.from('character_summaries') : c.from('characters'))
        .select('id, updated_at')
        .eq('campaign_id', campaignId)
        .then(check),
      c
        .from('combatants')
        .select('id, status, init, hidden, conditions')
        .eq('campaign_id', campaignId)
        .then(r => r.data || []),
      c
        .from('encounters')
        .select('active, round, current_id')
        .eq('campaign_id', campaignId)
        .maybeSingle()
        .then(r => r.data || null),
      events
        ? c
            .from('events')
            .select('id')
            .eq('campaign_id', campaignId)
            .not('payload', 'cs', '{"boardOnly":true}')
            .order('id', { ascending: false })
            .limit(1)
            .then(r => r.data || [])
        : null,
    ]);
    return partyStamp({ characters, combatants, encounter }, last);
  }
  // true si el servidor tiene algo que la copia local no recibió por el canal en vivo.
  async function missedChanges(campaignId, { party, feed = null } = {}) {
    const local = partyStamp(party, feed);
    if (!local) return true;
    const remote = await remoteStamp(campaignId, { dm: party.viewerIsDM === true, events: local.ev !== null });
    return (
      local.chars !== remote.chars ||
      local.fighters !== remote.fighters ||
      local.enc !== remote.enc ||
      (local.ev !== null && local.ev !== remote.ev)
    );
  }

  // Cambios en vivo de fichas, integrantes y eventos de la mesa.
  // `presence`: datos para mostrar quién tiene la aplicación abierta (por ejemplo { characterId } o { role: 'dm' }).
  // `stamp`: devuelve { party, feed } locales; con él, el control periódico solo recarga si falta algo.
  async function subscribe(campaignId, handler, presence = null, { whileHidden = false, stamp = null } = {}) {
    const c = await api();
    const me = await user();
    const filter = 'campaign_id=eq.' + campaignId;
    const channel = c.channel('mesa-' + campaignId);
    let closed = false,
      syncing = false;
    const catchUp = async () => {
      if (
        closed ||
        syncing ||
        (!whileHidden && typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden'))
      )
        return;
      syncing = true;
      try {
        await handler('resync', { campaignId });
      } catch {
      } finally {
        syncing = false;
      }
    };
    const privateAccess = await supportsPrivateTables(c);
    const campaign = privateAccess ? check(await c.rpc('campaign_for_member', { p_campaign: campaignId })) : null;
    for (const table of [
      privateAccess && campaign?.dm_id !== me.id ? 'character_summaries' : 'characters',
      'events',
      'members',
      'loot',
      'homebrew',
      'encounters',
      'combatants',
      'combatant_secrets',
    ])
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, p =>
        handler(table === 'character_summaries' ? 'characters' : table, p),
      );
    channel.on('presence', { event: 'sync' }, () => handler('presence', Object.values(channel.presenceState()).flat()));
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED' && presence) channel.track(presence);
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') catchUp();
    });
    // Realtime can silently miss updates after sleep or a short network interruption.
    // With a local stamp, check a small fingerprint every 30 s and reload only on a mismatch; without one,
    // fall back to the old full catch-up every 10 s.
    const every = stamp ? 30000 : 10000;
    const visible = () =>
      whileHidden || typeof document === 'undefined' || !(document.hidden || document.visibilityState === 'hidden');
    const tick = async () => {
      if (closed) return;
      try {
        if (!stamp) catchUp();
        else if (!syncing && visible() && (await missedChanges(campaignId, stamp() || {}))) await catchUp();
      } catch {
        await catchUp();
      } finally {
        if (!closed) timer = setTimeout(tick, every);
      }
    };
    let timer = setTimeout(tick, every);
    return () => {
      closed = true;
      clearTimeout(timer);
      return c.removeChannel(channel);
    };
  }

  // ---------- Preparación privada de la mesa (migración 024) ----------
  const preparedTable = 'prepared_encounters';
  function checkPrepared(result) {
    if (['42P01', 'PGRST205'].includes(result.error?.code))
      throw Error('Falta ejecutar la migración 024 en Supabase para sincronizar los encuentros.');
    return check(result);
  }
  async function importPreparedEncounters(campaignId, drafts) {
    if (!drafts.length) return;
    checkPrepared(
      await (await api()).from(preparedTable).upsert(
        drafts.map(data => ({ campaign_id: campaignId, id: data.id, data })),
        { onConflict: 'campaign_id,id', ignoreDuplicates: true },
      ),
    );
  }
  async function preparedEncounters(campaignId) {
    const c = await api();
    const key = 'dnd-dm-prepared-' + campaignId;
    const raw = localStorage.getItem(key);
    if (raw) {
      const drafts = JSON.parse(raw);
      if (!Array.isArray(drafts)) throw Error('No se pudo leer la copia de encuentros de este dispositivo.');
      await importPreparedEncounters(
        campaignId,
        drafts.map(draft => ({
          ...draft,
          monsters: (draft.monsters || []).map((m, i) => ({ ...m, uid: m.uid || 'legacy-' + i })),
        })),
      );
      if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
    }
    const rows = [];
    for (let from = 0; ; from += 200) {
      const page = checkPrepared(
        await c
          .from(preparedTable)
          .select('data,revision')
          .eq('campaign_id', campaignId)
          .not('data', 'is', null)
          .order('created_at')
          .order('id')
          .range(from, from + 199),
      );
      rows.push(...page);
      if (page.length < 200) return rows;
    }
  }
  async function savePreparedEncounter(campaignId, id, data, revision = null) {
    const table = (await api()).from(preparedTable);
    if (revision === null)
      return checkPrepared(await table.insert({ campaign_id: campaignId, id, data }).select('data,revision').single());
    return checkPrepared(
      await table
        .update({ data, revision: revision + 1 })
        .eq('campaign_id', campaignId)
        .eq('id', id)
        .eq('revision', revision)
        .select('data,revision')
        .maybeSingle(),
    );
  }

  // ---------- Tiendas del DM (migración 041): solo el DM de la mesa las lee y las escribe ----------
  function checkShops(result) {
    if (['42P01', 'PGRST205'].includes(result.error?.code))
      throw Error('Falta ejecutar la migración 041 en Supabase para guardar las tiendas.');
    return check(result);
  }
  async function shops(campaignId) {
    const c = await api();
    const rows = [];
    for (let from = 0; ; from += 200) {
      const page = checkShops(
        await c
          .from('shops')
          .select('data,revision')
          .eq('campaign_id', campaignId)
          .order('created_at')
          .order('id')
          .range(from, from + 199),
      );
      rows.push(...page);
      if (page.length < 200) return rows;
    }
  }
  // Con revisión: solo guarda si nadie la cambió en otro dispositivo (devuelve null si cambió).
  async function saveShop(campaignId, id, data, revision = null) {
    const table = (await api()).from('shops');
    if (revision === null)
      return checkShops(await table.insert({ campaign_id: campaignId, id, data }).select('data,revision').single());
    return checkShops(
      await table
        .update({ data, revision: revision + 1 })
        .eq('campaign_id', campaignId)
        .eq('id', id)
        .eq('revision', revision)
        .select('data,revision')
        .maybeSingle(),
    );
  }
  async function deleteShop(campaignId, id) {
    checkShops(await (await api()).from('shops').delete().eq('campaign_id', campaignId).eq('id', id));
  }

  // ---------- Tablero (migración 008): mapas, fichas sobre el mapa y niebla ----------
  async function board(campaignId, { liveOnly = false } = {}) {
    const c = await api();
    await user();
    if (liveOnly) {
      const board = check(await c.from('boards').select('map_id').eq('campaign_id', campaignId).maybeSingle());
      if (!board?.map_id) return { board, maps: [], tokens: [] };
      const [maps, tokens] = await Promise.all([
        c.from('maps').select('*').eq('campaign_id', campaignId).eq('id', board.map_id).then(check),
        c
          .from('map_tokens')
          .select('*')
          .eq('campaign_id', campaignId)
          .eq('map_id', board.map_id)
          .eq('hidden', false)
          .then(check),
      ]);
      // Sólo nombres para los marcadores; nunca descargamos el terreno vecino en la pantalla.
      const neighbours = [
        ...new Set(
          Object.values(maps[0]?.terrain?.edges || {})
            .map(edge => edge?.map)
            .filter(id => typeof id === 'string' && id !== board.map_id),
        ),
      ];
      if (neighbours.length)
        maps.push(...check(await c.from('maps').select('id,name').eq('campaign_id', campaignId).in('id', neighbours)));
      return { board, maps, tokens };
    }
    const [b, maps] = await Promise.all([
      c.from('boards').select('*').eq('campaign_id', campaignId).maybeSingle().then(check),
      c.from('maps').select('*').eq('campaign_id', campaignId).order('sort').order('created_at').then(check),
    ]);
    const tokens = check(await c.from('map_tokens').select('*').eq('campaign_id', campaignId));
    return { board: b, maps, tokens };
  }
  async function saveMap(campaignId, row, id = null) {
    const c = await api();
    const q = id
      ? c.from('maps').update(row).eq('campaign_id', campaignId).eq('id', id)
      : c.from('maps').insert({ ...row, campaign_id: campaignId });
    return check(await q.select().single());
  }
  async function deleteMap(id, imagePath) {
    const c = await api();
    check(await c.from('maps').delete().eq('id', id));
    if (imagePath) await c.storage.from('maps').remove([imagePath]);
  }
  async function setBoardMap(campaignId, mapId) {
    check(
      await (
        await api()
      )
        .from('boards')
        .upsert({ campaign_id: campaignId, map_id: mapId }, { onConflict: 'campaign_id' }),
    );
  }
  async function addTokens(rows) {
    if (!rows.length) return [];
    return check(await (await api()).from('map_tokens').insert(rows).select());
  }
  async function updateToken(id, patch) {
    return check(await (await api()).from('map_tokens').update(patch).eq('id', id).select());
  }
  async function poseTokens(campaign, map, changes) {
    return check(
      await (
        await api()
      ).rpc('commit_board_token_poses', {
        p_campaign: campaign,
        p_map: map,
        p_changes: changes,
      }),
    );
  }
  async function removeToken(id) {
    check(await (await api()).from('map_tokens').delete().eq('id', id));
  }
  // Encuentros preparados en el tablero (migración 010): fichas marcadas «enc:<encuentro>:<criatura>».
  async function stagedTokens(campaignId, encounterId) {
    const rows = check(
      await (await api()).from('map_tokens').select('id, map_id, stage, combatant_id').eq('campaign_id', campaignId),
    );
    return rows.filter(r => String(r.stage || '').startsWith('enc:' + encounterId + ':'));
  }
  // Al lanzar: cada criatura nueva ocupa su ficha preparada (y aparece donde la dejó el DM).
  async function linkStaged(campaignId, links) {
    const c = await api();
    for (const l of links) {
      if (l.npcId) {
        check(
          await c.rpc('link_prepared_npc', { p_campaign: campaignId, p_stage: l.stage, p_combatant: l.combatantId }),
        );
        if (l.appearance)
          check(
            await c
              .from('map_tokens')
              .update({ ...l.appearance, label: l.label })
              .eq('campaign_id', campaignId)
              .eq('stage', l.stage)
              .eq('combatant_id', l.combatantId),
          );
        continue;
      }
      const patch = {
        combatant_id: l.combatantId,
        name: l.name,
        label: l.label,
        hidden: !!l.hidden,
        ...(l.appearance || {}),
      };
      const dropOthers = async keep => {
        if (!keep.length) return;
        let q = c.from('map_tokens').delete().eq('campaign_id', campaignId).eq('combatant_id', l.combatantId);
        for (const id of keep) q = q.neq('id', id);
        check(await q);
      };
      const updateStaged = () =>
        c.from('map_tokens').update(patch).eq('campaign_id', campaignId).eq('stage', l.stage).select('id');
      let res = await updateStaged();
      if (res.error && (res.error.code === '23505' || /duplicate|unique/i.test(res.error.message || ''))) {
        const keep = check(
          await c.from('map_tokens').select('id').eq('campaign_id', campaignId).eq('stage', l.stage),
        ).map(r => r.id);
        await dropOthers(keep);
        res = await updateStaged();
      }
      const updated = check(res);
      await dropOthers(updated.map(r => r.id));
    }
  }
  async function uploadMapImage(campaignId, blob, ext = 'webp') {
    const path = campaignId + '/' + crypto.randomUUID() + '.' + ext;
    check(
      await (
        await api()
      ).storage
        .from('maps')
        .upload(path, blob, { contentType: blob.type || 'image/' + ext, cacheControl: '31536000', upsert: false }),
    );
    return path;
  }
  async function downloadMapImage(path) {
    return check(await (await api()).storage.from('maps').download(path));
  }
  async function removeMapImages(paths) {
    check(await (await api()).storage.from('maps').remove(paths));
  }
  async function restoreCampaignArchive(id, archive) {
    const response = await (
      await api()
    ).rpc('restore_campaign_archive', {
      p_campaign: id,
      p_settings: archive.settings,
      p_maps: archive.maps,
      p_tokens: archive.tokens,
      p_homebrew: archive.homebrew,
      p_active: archive.active,
    });
    if (response.error?.code === 'PGRST202') throw Error('La importación requiere la migración 020.');
    check(response);
  }
  async function mapImageUrl(path) {
    const r = check(await (await api()).storage.from('maps').createSignedUrl(path, 6 * 3600));
    return r.signedUrl;
  }
  // Cambios en vivo del tablero (aparte de subscribe: así una mesa sin la migración 008 sigue funcionando)
  // y un canal efímero para arrastres en curso y señales («ping»), que no se guardan.
  async function broadcastSpellTargets(campaignId, kinds, targets, spell = null) {
    const c = await api();
    const board = check(await c.from('boards').select('map_id').eq('campaign_id', campaignId).maybeSingle());
    if (!board?.map_id) return;
    return broadcastBoardSpell(campaignId, {
      t: 'spell-targets',
      map: board.map_id,
      kinds,
      targets,
      ...(spell ? { spell } : {}),
    });
  }
  async function broadcastBoardSpell(campaignId, payload) {
    const c = await api();
    const result = await c.channel('tablero-' + campaignId).httpSend('board', payload);
    if (!result.success) throw Error(result.error);
  }
  async function subscribeBoard(campaignId, handler, onMessage, onConnection) {
    const c = await api();
    await user();
    const filter = 'campaign_id=eq.' + campaignId;
    const channel = c.channel('tablero-' + campaignId, { config: { broadcast: { self: false } } });
    for (const table of ['maps', 'boards', 'map_tokens'])
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, p => handler(table, p));
    channel.on('broadcast', { event: 'board' }, p => onMessage?.(p.payload));
    let connected = false;
    await new Promise(ok =>
      channel.subscribe(status => {
        connected = status === 'SUBSCRIBED';
        onConnection?.(connected);
        if (connected || ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) ok();
      }),
    );
    return {
      get connected() {
        return connected;
      },
      send: payload => channel.send({ type: 'broadcast', event: 'board', payload }),
      close: () => c.removeChannel(channel),
    };
  }

  // ---------- Biblioteca (migración 011): lo importado de los libros de cada uno ----------
  const LIBRARY_HINT = 'Falta ejecutar supabase/migrations/011_library.sql en Supabase (SQL Editor).';
  const libraryError = e => (/library_|does not exist|PGRST20[05]/i.test(e.message) ? Error(LIBRARY_HINT) : e);
  async function libraryBooks() {
    const c = await api();
    await user();
    try {
      return check(await c.from('library_books').select('*').order('created_at'));
    } catch (e) {
      throw libraryError(e);
    }
  }
  async function saveLibraryBook(row) {
    const c = await api();
    const me = await user();
    try {
      return check(
        await c
          .from('library_books')
          .insert({ ...row, owner_id: me.id })
          .select()
          .single(),
      );
    } catch (e) {
      throw libraryError(e);
    }
  }
  async function updateLibraryBook(id, patch) {
    const c = await api();
    return check(await c.from('library_books').update(patch).eq('id', id).select().single());
  }
  async function deleteLibraryBook(id) {
    const c = await api();
    check(await c.from('library_books').delete().eq('id', id));
  }
  // De a tandas: un libro grande tiene cientos de entradas. onProgress(hechas, total).
  async function addLibraryEntries(bookId, entries, onProgress) {
    const c = await api();
    const me = await user();
    for (let i = 0; i < entries.length; i += 100) {
      const rows = entries.slice(i, i + 100).map(e => ({
        book_id: bookId,
        owner_id: me.id,
        kind: e.kind,
        key: e.data.id,
        name: String(e.data.name || 'Sin nombre').slice(0, 200),
        data: e.data,
      }));
      check(await c.from('library_entries').upsert(rows, { onConflict: 'book_id,kind,key' }));
      onProgress?.(Math.min(entries.length, i + 100), entries.length);
    }
  }
  // Todas las entradas de un tipo que esta cuenta puede ver (las suyas y las de libros compartidos).
  async function libraryEntries(kind) {
    const c = await api();
    await user();
    const out = [];
    try {
      for (let from = 0; ; from += 1000) {
        const page = check(
          await c
            .from('library_entries')
            .select('book_id,key,name,data')
            .eq('kind', kind)
            .order('name')
            .range(from, from + 999),
        );
        out.push(...page);
        if (page.length < 1000) break;
      }
    } catch (e) {
      throw libraryError(e);
    }
    return out;
  }

  async function deleteLibraryEntry(bookId, kind, key) {
    const c = await api();
    check(await c.from('library_entries').delete().eq('book_id', bookId).eq('kind', kind).eq('key', key));
  }
  // Mesas de las que esta cuenta es parte (como DM o jugador), para compartir una colección.
  async function myTables() {
    const me = await currentUser();
    if (!me) return [];
    const c = await api();
    if (await supportsPrivateTables(c))
      return check(await c.rpc('member_campaigns')).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const rows = check(await c.from('members').select('campaign_id, role, campaigns(name)').eq('user_id', me.id));
    return rows
      .map(r => ({ id: r.campaign_id, name: r.campaigns?.name || 'Mesa', role: r.role }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  root.Cloud = {
    deleteLibraryEntry,
    myTables,
    libraryBooks,
    saveLibraryBook,
    updateLibraryBook,
    deleteLibraryBook,
    addLibraryEntries,
    libraryEntries,
    stagedTokens,
    linkStaged,
    board,
    preparedEncounters,
    importPreparedEncounters,
    savePreparedEncounter,
    shops,
    saveShop,
    deleteShop,
    saveMap,
    deleteMap,
    setBoardMap,
    addTokens,
    updateToken,
    poseTokens,
    removeToken,
    uploadMapImage,
    mapImageUrl,
    downloadMapImage,
    removeMapImages,
    restoreCampaignArchive,
    subscribeBoard,
    broadcastSpellTargets,
    broadcastBoardSpell,
    enabled,
    order,
    addCombatant,
    linkBoardMonster,
    updateCombatant,
    updateEncounter,
    updateSecret,
    updateMonsterState,
    removeCombatant,
    advanceTurn,
    setInitiativeOrder,
    hiddenTurnsReady,
    endCombat,
    resolveAttack,
    damageCombatant,
    addLoot,
    setLootHidden,
    removeLoot,
    claimLoot,
    saveHomebrew,
    removeHomebrew,
    cleanSettings,
    mergeInto,
    finishMerge,
    mergePending,
    updateSettings,
    joinOnly,
    pendingTable,
    clearPending,
    attach,
    createFriendlyNpc,
    createEnemyNpc,
    addEnemyNpcToInitiative,
    currentUser,
    linkEmail,
    createAccount,
    changePassword,
    requestPasswordReset,
    signIn,
    myCharacters,
    myDmTables,
    restore,
    backup,
    backupAll,
    syncBackups,
    resolveBackup,
    backupMissing,
    flushBackups,
    backups,
    backupTimes,
    copyState,
    restoreBackup,
    deleteBackup,
    hasSession,
    COMMANDS,
    user,
    link,
    setLink,
    status: () => status,
    onStatus,
    dmTables,
    dmTableSummary,
    rememberDmTableSummary,
    rememberDmTable,
    forgetDmTable,
    createCampaign,
    joinCampaign,
    leave,
    changed,
    flush,
    reconcile,
    acceptRemote,
    party,
    events,
    spellZones,
    post,
    pendingCommands,
    markApplied,
    applyUnloadedEnemyDamage,
    removeCharacter,
    deleteCampaign,
    subscribe,
    partyStamp,
    missedChanges,
    setRealtimeWorker,
  };
})(typeof window !== 'undefined' ? window : globalThis);
