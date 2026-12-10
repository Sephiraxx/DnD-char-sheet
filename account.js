/* Cuenta con email y contraseña: crearla (con o sin mesa) vincula las fichas de este dispositivo, y entrar
   con ella en otro dispositivo las trae.
   El correo se usa para recuperar el acceso. */
const AccountUI = (() => {
  'use strict';
  const esc = PartyView.esc;
  let rows = [],
    clouds = [];
  const ago = iso => {
    if (!iso) return 'nunca';
    const min = Math.round((Date.now() - new Date(iso)) / 60000);
    return min < 1
      ? 'recién'
      : min < 60
        ? `hace ${min} min`
        : min < 1440
          ? `hace ${Math.round(min / 60)} h`
          : new Date(iso).toLocaleDateString('es-AR');
  };
  // Estado de la copia de una ficha, con las mismas palabras en todas las pantallas.
  function copyLabel(key) {
    const c = Cloud.copyState(key);
    const table = c.table ? `En la mesa «${c.table}»` : '';
    if (c.account === 'email') {
      const copy = !c.at
        ? 'Copia en tu cuenta · todavía no se subió'
        : c.pending
          ? 'Copia en tu cuenta · cambios por subir'
          : `Copia en tu cuenta · ${ago(c.at)}`;
      return {
        text: table ? `${table} · ${copy[0].toLowerCase() + copy.slice(1)}` : copy,
        kind: 'cloud',
      };
    }
    if (c.account === 'browser')
      return {
        text: `${table ? table + ' · ' : ''}Copia en la nube de este navegador · creá una cuenta para abrirla en otro dispositivo`,
        kind: 'browser',
      };
    return { text: table || 'Solo en este dispositivo', kind: table ? 'table' : 'local' };
  }
  const copyTag = key => {
    const c = copyLabel(key);
    return `<span class="copy-state copy-${c.kind}">${esc(c.text)}</span>`;
  };
  const localIds = () =>
    new Set(CharacterStorage.list().map(x => (x.key.startsWith('dnd-character-') ? x.key.slice(14) : 'darien')));
  // Copia en la nube: estado de este dispositivo y fichas que están en la nube pero no acá.
  function backupHtml(list, opening = false) {
    if (list === null)
      return '<div class="cloud-backup"><h3>Copia en la nube</h3><p class="small muted">Todavía no está disponible: falta actualizar la base de datos (migración 007).</p></div>';
    const here = localIds(),
      times = Cloud.backupTimes(),
      mine = CharacterStorage.ownList(),
      copied = mine.filter(x => times[x.id]).length,
      tableIds = new Set(rows.map(r => r.id)),
      away = list.filter(r => !here.has(r.local_id) && !tableIds.has(r.table_character_id));
    const last = Object.values(times).sort().at(-1);
    return `<div class="cloud-backup ui-section rest-compact"><h3>Copia en la nube</h3>${
      opening
        ? ''
        : `<p class="rest-meta">Cada cambio de tus fichas se copia solo a tu cuenta, también las que no están en una mesa. ${mine.length ? `Este dispositivo: <b>${copied} de ${mine.length}</b> ficha(s) copiada(s) · última copia ${ago(last)}.` : 'Este dispositivo todavía no tiene fichas.'}</p><p class="rest-meta">«Sincronizar» deja cada ficha con su versión más nueva: sube lo que cambiaste acá y trae lo que cambiaste en otro dispositivo.</p><div class="rest-cluster"><button type="button" class="ui-button ui-secondary" data-sync-all>Sincronizar fichas</button></div>`
    }${
      away.length
        ? `<p class="rest-meta">${opening ? 'Fichas guardadas en tu cuenta' : 'En la nube, disponibles para traer a este dispositivo'}</p><ul class="ui-action-list rest-rows">${away
            .map(
              r =>
                `<li class="ui-action-row"><div class="ui-action-name">${esc(r.name || 'Sin nombre')}<small>Copia ${esc(ago(r.updated_at))}</small></div><div class="rest-cluster"><button type="button" class="ui-button ui-secondary" data-backup-restore="${esc(r.local_id)}">${opening ? 'Abrir' : 'Traer'}</button>${opening ? '' : `<button type="button" class="ui-button ui-quiet" data-backup-delete="${esc(r.local_id)}" data-name="${esc(r.name)}">Borrar</button>`}</div></li>`,
            )
            .join('')}</ul>`
        : opening
          ? '<p class="rest-meta">No hay fichas para traer a este dispositivo.</p>'
          : ''
    }</div>`;
  }

  function card(kind) {
    setTimeout(() => fill(kind));
    const title = kind === 'restore' ? '¿Ya tenés una cuenta?' : 'Tu cuenta';
    return `<section class="account-card rest-account ui-section rest-stack section-space" id="account-${kind}"><h2 class="ui-heading">${title}</h2><div class="account-body"><p class="rest-meta" role="status">Cargando…</p></div></section>`;
  }
  const form = (mode, label, { newPassword = false } = {}) =>
    `<form class="account-form rest-compact" data-account="${mode}"><div class="form-grid">${mode === 'password' ? '' : `<label class="ui-field">Email<input class="ui-control" type="email" name="email" required maxlength="200" autocomplete="email" placeholder="tu@email.com"></label>`}<label class="ui-field">Contraseña<input class="ui-control" type="password" name="password" required minlength="6" maxlength="72" autocomplete="${newPassword ? 'new-password' : 'current-password'}"></label>${newPassword && mode !== 'password' ? `<label class="ui-field">Repetí la contraseña<input class="ui-control" type="password" name="again" required minlength="6" maxlength="72" autocomplete="new-password"></label>` : ''}</div><div class="rest-cluster"><button class="ui-button ui-primary" type="submit">${label}</button></div><p class="form-error" role="alert"></p></form>`;
  const resetBlock = () =>
    `<details class="rest-fold"><summary>Olvidé mi contraseña</summary><form class="account-form rest-compact" data-account="reset"><p class="rest-meta">Ingresá el email con el que guardaste tu cuenta.</p><label class="ui-field">Email de tu cuenta<input class="ui-control" type="email" name="email" required maxlength="200" autocomplete="email"></label><div class="rest-cluster"><button class="ui-button ui-secondary" type="submit">Enviar enlace de recuperación</button></div><p class="form-error" role="status"></p></form></details>`;
  const loginBlock = intro => `<p>${intro}</p>${form('login', 'Entrar')}${resetBlock()}`;

  // Cuenta nueva: guarda todas las fichas de este dispositivo en ella, sin necesidad de una mesa.
  const fichas = () => {
    const n = CharacterStorage.ownList().length;
    return n === 1
      ? 'tu ficha de este dispositivo queda vinculada'
      : n
        ? `tus ${n} fichas de este dispositivo quedan vinculadas`
        : 'las fichas que crees quedan vinculadas';
  };
  const createBlock = () =>
    `<p>Creá una cuenta con email y contraseña: ${fichas()} a ella, para abrir todo desde cualquier dispositivo aunque no estés en una mesa. No te llega ningún correo.</p>${form('create', 'Crear cuenta y vincular fichas', { newPassword: true })}`;

  function accountHtml(me) {
    if (!me)
      return `${createBlock()}<details class="rest-fold"><summary>Ya tengo cuenta</summary>${loginBlock('Entrá con tu email y contraseña.')}</details>`;
    if (me.is_anonymous)
      return `<p class="rest-status">${UIIcons.html('lock')} Acceso anónimo</p><p>Tu acceso está guardado en este navegador. Vinculalo a un email para recuperar tus fichas y mesas o usarlas en otro dispositivo. No te llega ningún correo.</p><details class="rest-fold"><summary>Guardar con email</summary><p>Al crear la cuenta, ${fichas()}.</p>${form('link', 'Crear cuenta y vincular fichas', { newPassword: true })}</details><details class="rest-fold"><summary>Ya guardé mi acceso en otro dispositivo</summary>${loginBlock('Entrá con ese email y contraseña.')}</details>`;
    return `<p class="rest-status rest-good">${UIIcons.html('check')} Acceso guardado con email</p><p><b>${esc(me.email)}</b></p><p class="rest-meta">En otro dispositivo, tocá «¿Ya tenés una cuenta?» en la portada o «Tu cuenta» en Personajes o en la pantalla del DM. Entrá con este email y tu contraseña.</p><details class="rest-fold"><summary>Cambiar contraseña</summary>${form('password', 'Cambiar', { newPassword: true })}</details>${resetBlock()}`;
  }
  async function restoreHtml(me) {
    if (me && !me.is_anonymous) {
      rows = await Cloud.myCharacters();
      const local = new Set(
        CharacterStorage.list()
          .map(x => Cloud.link(x.key)?.characterId)
          .filter(Boolean),
      );
      return `${accountHtml(me)}<section class="ui-section rest-compact"><h3>Fichas en mesas</h3>${
        rows.length
          ? `<ul class="ui-action-list rest-rows">${rows
              .map(
                r =>
                  `<li class="ui-action-row"><div class="ui-action-name">${esc(r.name)}<small>${esc(r.campaigns?.name || 'Mesa')}</small></div><button type="button" class="ui-button ui-secondary" data-account-restore="${esc(r.id)}">${local.has(r.id) ? 'Abrir' : 'Traer'}</button></li>`,
              )
              .join('')}</ul>`
          : '<p class="rest-meta">No tenés fichas en ninguna mesa con este acceso.</p>'
      }<p class="rest-meta">Encontrá tus mesas en la <a href="./dm.html">Pantalla del DM</a>.</p></section>`;
    }
    // Acceso anónimo (por ejemplo, salió de la mesa): crear la cuenta sobre ese acceso.
    if (me?.is_anonymous) return accountHtml(me);
    // Con fichas en este dispositivo, lo primero es ofrecer crear la cuenta; sin fichas, entrar.
    return CharacterStorage.ownList().length
      ? `${createBlock()}<details class="rest-fold"><summary>Ya tengo cuenta</summary>${loginBlock('Entrá con tu email y contraseña.')}</details>`
      : `${loginBlock('Entrá con el email y la contraseña de tu cuenta.')}<details class="rest-fold"><summary>No tengo cuenta: crear una</summary>${createBlock()}</details>`;
  }

  function deviceHtml(me) {
    return `<section class="ui-section rest-compact"><h3>Dispositivos</h3><ul class="ui-action-list rest-rows"><li class="ui-action-row"><div class="ui-action-name">${UIIcons.html('tv')} Este dispositivo<small>${me && !me.is_anonymous ? 'Acceso con email' : me ? 'Acceso guardado en este navegador' : 'Sin una sesión iniciada'}</small></div></li></ul></section>`;
  }
  function localBackupHtml() {
    const n = CharacterStorage.ownList().length;
    return `<section class="ui-section rest-compact rest-account-copies"><h3>Copia de tus personajes</h3><p class="rest-meta">${n ? `${n} ${n === 1 ? 'ficha disponible' : 'fichas disponibles'} para exportar.` : 'Todavía no hay fichas para exportar.'} Podés importar una copia en formato JSON.</p>
      <div class="rest-cluster">${
        typeof PartyUI === 'undefined'
          ? '<a class="ui-button ui-secondary" href="./app.html?cuenta=copias">Gestionar copias en Personajes</a>'
          : `<button class="ui-button ui-secondary" type="button" data-action="party-export" ${n ? '' : 'disabled'}>Exportar todas las fichas</button><button class="ui-button ui-secondary" type="button" data-action="party-import">Importar copia</button>`
      }</div>
    </section>`;
  }

  async function fill(kind) {
    const box = document.querySelector(`#account-${kind} .account-body`);
    if (!box) return;
    try {
      let me = await Cloud.currentUser();
      // Un juntado que quedó a medias (se cortó la conexión después de entrar): se termina solo.
      if (me && !me.is_anonymous && Cloud.mergePending()) {
        await Cloud.finishMerge().catch(() => {});
        me = await Cloud.currentUser();
      }
      clouds = me ? await Cloud.backups().catch(() => null) : [];
      const access = kind === 'restore' ? await restoreHtml(me) : accountHtml(me);
      const email = me && !me.is_anonymous;
      const backup =
        me && (kind !== 'restore' || !email || clouds === null || clouds.length || CharacterStorage.ownList().length)
          ? backupHtml(clouds, kind === 'restore' && Boolean(email))
          : '';
      box.innerHTML = `<div class="rest-columns rest-account-columns"><div class="rest-stack"><section class="ui-card rest-card rest-stack"><h3>Acceso</h3>${access}</section>${deviceHtml(me)}</div><div class="rest-stack">${localBackupHtml()}${backup}</div></div>`;
      const h = box.parentElement.querySelector('h2');
      if (h) h.textContent = 'Tu cuenta';
    } catch (e) {
      box.innerHTML = `<p class="small muted">${esc(e.message)}</p>`;
    }
  }
  const refill = () => ['account', 'restore'].forEach(k => document.getElementById('account-' + k) && fill(k));

  document.addEventListener('submit', async e => {
    const f = e.target.closest('form[data-account]');
    if (!f) return;
    e.preventDefault();
    const out = f.querySelector('.form-error'),
      btn = f.querySelector('button[type=submit]'),
      fd = new FormData(f),
      email = String(fd.get('email') || '').trim(),
      password = String(fd.get('password') || '');
    if (fd.has('again') && fd.get('again') !== password) {
      out.dataset.state = 'error';
      out.textContent = 'Las contraseñas no coinciden.';
      return;
    }
    btn.disabled = true;
    delete out.dataset.state;
    out.textContent = 'Un momento…';
    try {
      if (f.dataset.account === 'reset') {
        await Cloud.requestPasswordReset(email);
        out.dataset.state = 'success';
        out.textContent = 'Si ese email tiene una cuenta, vas a recibir un enlace para cambiar la contraseña.';
        btn.disabled = false;
        return;
      }
      if (f.dataset.account === 'create') {
        const n = await Cloud.createAccount(email, password);
        if (typeof toast === 'function') toast(`Cuenta creada: ${email}.${n ? ` ${n} ficha(s) vinculada(s).` : ''}`);
      } else if (f.dataset.account === 'link') {
        await Cloud.linkEmail(email, password);
        await Cloud.backupAll().catch(() => 0);
        if (typeof toast === 'function') toast(`Cuenta creada: ${email}. Tus fichas y mesas quedaron vinculadas.`);
      } else if (f.dataset.account === 'login') await Cloud.signIn(email, password);
      else {
        await Cloud.changePassword(password);
        out.dataset.state = 'success';
        out.textContent = 'Contraseña cambiada.';
        btn.disabled = false;
        return;
      }
      refill();
    } catch (err) {
      out.dataset.state = 'error';
      out.textContent = err.message;
      btn.disabled = false;
      if (err.code === 'merge') offerMerge(f, email, password);
    }
  });
  // El email ya tiene una cuenta (o se quiere entrar con fichas sin guardar): juntar las dos.
  function offerMerge(f, email, password) {
    f.parentElement.querySelector('.account-merge')?.remove();
    const box = document.createElement('div');
    box.className = 'banner account-merge';
    box.innerHTML = `<div><p><b>Ya tenés un acceso con ${esc(email)}.</b> ¿Juntar las fichas y mesas de este dispositivo con esa cuenta? Después abrís todo con ese email, en cualquier dispositivo. Nada se borra.</p><label class="field">Contraseña de esa cuenta<input type="password" autocomplete="current-password" maxlength="72"></label><div class="actions"><button type="button" class="button" data-merge-go>Juntar con mi cuenta</button><button type="button" class="button secondary" data-merge-cancel>Cancelar</button></div><p class="form-error" role="alert"></p></div>`;
    const pass = box.querySelector('input');
    pass.value = password;
    f.after(box);
    box.querySelector('[data-merge-cancel]').onclick = () => box.remove();
    box.querySelector('[data-merge-go]').onclick = async e => {
      const out = box.querySelector('.form-error');
      e.target.disabled = true;
      out.textContent = 'Juntando…';
      try {
        const moved = await Cloud.mergeInto(email, pass.value);
        const parts = [
          moved?.characters ? moved.characters + ' ficha(s)' : '',
          moved?.tables ? moved.tables + ' mesa(s) nueva(s)' : '',
          moved?.dm ? moved.dm + ' mesa(s) como DM' : '',
          moved?.backups ? moved.backups + ' copia(s) en la nube' : '',
        ].filter(Boolean);
        Cloud.backupAll().catch(() => 0);
        const msg = `Listo: ahora entrás con ${email}.${parts.length ? ' Se sumaron ' + parts.join(', ') + ' de este dispositivo.' : ''}`;
        box.remove();
        refill();
        if (typeof toast === 'function') toast(msg);
      } catch (err) {
        out.textContent = err.message;
        e.target.disabled = false;
      }
    };
  }
  const when = iso => new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  const notify = msg => (typeof toast === 'function' ? toast(msg) : alert(msg));
  // Sincroniza con la nube (todas las fichas, o solo una) y pregunta qué versión quedarse si cambió en los dos lados.
  async function sync(only = '') {
    const r = await Cloud.syncBackups(only);
    const parts = [
      r.up.length ? `subida(s): ${r.up.join(', ')}` : '',
      r.down.length ? `traída(s) de la nube: ${r.down.join(', ')}` : '',
    ].filter(Boolean);
    if (!r.conflicts.length) {
      notify(
        parts.length ? 'Listo · ' + parts.join(' · ') : 'Todo al día: este dispositivo y la nube tienen lo mismo.',
      );
      if (r.activeChanged) setTimeout(() => location.reload(), 900);
      else refill();
      return;
    }
    const pick = c =>
      `<fieldset class="sync-conflict"><legend><b>${esc(c.name)}</b> cambió acá y en otro dispositivo</legend><label class="check"><input type="radio" name="keep-${esc(c.id)}" value="here" checked>Quedarme con la de este dispositivo (se sube)</label><label class="check"><input type="radio" name="keep-${esc(c.id)}" value="cloud">Usar la de la nube${c.cloudName && c.cloudName !== c.name ? ` («${esc(c.cloudName)}»)` : ''} · ${esc(when(c.cloudAt))}</label></fieldset>`;
    const run = async fd => {
      let reload = r.activeChanged;
      for (const c of r.conflicts)
        reload = (await Cloud.resolveBackup(c.id, fd.get('keep-' + c.id), c.cloudAt)) || reload;
      notify('Fichas sincronizadas.');
      if (reload) setTimeout(() => location.reload(), 900);
      else refill();
    };
    const html = `${parts.length ? `<p class="small">${esc(parts.join(' · '))}.</p>` : ''}<p>Elegí qué versión queda. La otra se pierde.</p>${r.conflicts.map(pick).join('')}`;
    if (typeof modal === 'function')
      modal(
        'Elegí la versión de cada ficha',
        html,
        fd => {
          run(fd).catch(err => notify(err.message));
        },
        'Sincronizar',
      );
    else {
      const fd = new FormData();
      for (const c of r.conflicts)
        fd.set('keep-' + c.id, confirm(`«${c.name}» cambió en los dos lados. ¿Usar la de la nube?`) ? 'cloud' : 'here');
      await run(fd);
    }
  }
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-sync-all], [data-sheet-sync]');
    if (!t) return;
    t.disabled = true;
    const label = t.textContent;
    t.textContent = 'Sincronizando…';
    try {
      const key = CharacterStorage.activeKey();
      await sync(
        t.dataset.sheetSync !== undefined && key ? (key.startsWith('dnd-character-') ? key.slice(14) : 'darien') : '',
      );
    } catch (err) {
      notify(err.message);
    }
    t.disabled = false;
    t.textContent = label;
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-backup-restore], [data-backup-delete]');
    if (!t) return;
    const box = t.closest('.cloud-backup');
    t.disabled = true;
    try {
      if (t.dataset.backupRestore) {
        const id = await Cloud.restoreBackup(t.dataset.backupRestore);
        CharacterStorage.activate(id);
      } else if (t.dataset.backupDelete) {
        if (
          !confirm(`¿Borrar de la nube la copia de «${t.dataset.name || 'esta ficha'}»? No está en este dispositivo.`)
        ) {
          t.disabled = false;
          return;
        }
        await Cloud.deleteBackup(t.dataset.backupDelete);
        refill();
      }
    } catch (err) {
      t.disabled = false;
      const p = document.createElement('p');
      p.className = 'form-error';
      p.textContent = err.message;
      box?.append(p);
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-account-restore]');
    if (!b) return;
    const row = rows.find(r => r.id === b.dataset.accountRestore);
    if (!row) return;
    try {
      CharacterStorage.activate(Cloud.restore(row));
    } catch (err) {
      b.textContent = err.message;
    }
  });
  // Al volver de un enlace viejo por correo, o al entrar/guardar desde otra tarjeta.
  addEventListener('cloud-backup', () => document.querySelector('#account-account .cloud-backup') && refill());
  addEventListener('cloud-login', e => {
    if (e.detail?.error) {
      const t = document.getElementById('toast');
      if (t) {
        t.textContent = 'No se pudo completar el ingreso: ' + e.detail.error;
        t.hidden = false;
        t.classList.add('visible');
        setTimeout(() => {
          t.classList.remove('visible');
          t.hidden = true;
        }, 5000);
      }
    }
    refill();
  });
  return { card, refill, sync, copyLabel, copyTag };
})();
