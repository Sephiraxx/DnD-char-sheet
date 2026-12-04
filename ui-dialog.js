/* Marco compartido de los diálogos nativos. */
const UIDialog = (() => {
  const sessions = new WeakMap();
  const focusable = 'button, input, select, textarea, a[href], summary, iframe, [tabindex]';
  let clicked;
  let rule;
  let nestedId = 0;

  const escape = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  const focus = node => node?.focus?.({ preventScroll: true });
  const visible = node => node?.isConnected && node.getClientRects().length && !node.closest('[inert], [hidden]');
  const closeButton = (label = 'Cerrar', attrs = 'data-close') =>
    `<button type="button" class="ui-button ui-quiet ui-icon-button dialog-close" ${attrs} aria-label="${label}">${UIIcons.html('close')}</button>`;
  const section = html => `<section class="ui-section dialog-section">${html}</section>`;
  const note = html => `<p class="dialog-note">${html}</p>`;
  const help = (title, text) =>
    closeButton(
      'Regla de ' + escape(title),
      `data-rule-title="${escape(title)}" data-rule-text="${escape(text)}" aria-expanded="false"`,
    ).replace(UIIcons.html('close'), '<span aria-hidden="true">?</span>');

  function segment(name, label, options, selected) {
    return `<div class="ui-segment dialog-segment" role="group" aria-label="${escape(label)}">${options
      .map(
        ([value, text]) =>
          `<label class="ui-button"><input type="radio" name="${name}" value="${escape(value)}" ${value === selected ? 'checked' : ''}><span>${escape(text)}</span></label>`,
      )
      .join('')}</div>`;
  }

  const creatureSizes = {
    tiny: 'Diminuto · ½ casilla',
    small: 'Pequeño · 1 casilla',
    medium: 'Mediano · 1 casilla',
    large: 'Grande · 2 × 2',
    huge: 'Enorme · 3 × 3',
    gargantuan: 'Gargantuesco · 4 × 4',
  };
  function creatureOptions(selected) {
    const { options, groups } = globalThis.CreatureMiniatures;
    const option = key =>
      `<option value="${escape(key)}" ${selected === key ? 'selected' : ''}>${escape(options[key])}</option>`;
    return (
      option('sigil') +
      Object.entries(groups)
        .map(([group, keys]) => `<optgroup label="${escape(group)}">${keys.map(option).join('')}</optgroup>`)
        .join('')
    );
  }
  function creatureForms(model) {
    if (!model) return '';
    const C = globalThis.CreatureMiniatures;
    const forms = C.forms(model.id);
    if (!forms.length) return '';
    const option = (value, label, size) =>
      `<option value="${escape(value)}" ${value === (model.age || model.variant || '') ? 'selected' : ''}>${escape(label)} · ${creatureSizes[size]}</option>`;
    const base = C.metadata(model.id, { base: true });
    return (
      (forms.some(f => f.age) ? '' : option('', base.name, base.size)) +
      forms.map(f => option(f.age || f.variant, f.label, f.size)).join('')
    );
  }

  function npcMiniFields(choice) {
    return `<fieldset class="npc-mini"><legend>Miniatura</legend>
      ${segment(
        'mini_type',
        'Tipo de miniatura',
        [
          ['figure', 'Figura del personaje'],
          ['creature', 'Miniatura de criatura'],
        ],
        choice ? 'creature' : 'figure',
      )}
      <div class="form-grid" data-npc-creature hidden>
        <label class="field">Criatura<select name="creature_model" aria-label="Criatura"><option value="">Elegí una criatura</option>${creatureOptions(choice?.model)}</select></label>
        <label class="field" data-npc-form hidden>Edad o variante<select name="model_form" aria-label="Edad o variante"></select></label>
      </div>
      <figure class="npc-mini-preview"><canvas width="160" height="160" role="img" aria-label="Vista previa de la miniatura"></canvas><figcaption class="small muted" aria-live="polite"></figcaption></figure>
    </fieldset>`;
  }
  function npcMiniChoice(fd) {
    if (fd.get('mini_type') !== 'creature' || !fd.get('creature_model')) return null;
    return globalThis.CreatureMiniatures.cleanChoice({ model: fd.get('creature_model'), form: fd.get('model_form') });
  }
  function bindNpcMini(form, figure, choice) {
    const C = globalThis.CreatureMiniatures;
    const M = globalThis.Miniatures;
    const { mini_type: type, creature_model: model, model_form: variant } = form.elements;
    const canvas = form.querySelector('.npc-mini-preview canvas');
    const caption = canvas.nextElementSibling;
    const ctx = canvas.getContext('2d');
    const draw = () => {
      const active = type.value === 'creature';
      form.querySelector('[data-npc-creature]').hidden = model.disabled = !active;
      model.required = active;
      variant.closest('label').hidden = !variant.options.length;
      variant.disabled = !active || !variant.options.length;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const creature = active && model.value && C.selection('', model.value, variant.disabled ? null : variant.value);
      if (creature) {
        C.draw(ctx, creature.id, canvas.width, creature);
        const age = C.forms(creature.id).find(f => f.age === creature.age)?.label;
        caption.textContent = [creature.name, age, creatureSizes[creature.size]].filter(Boolean).join(' · ');
      } else {
        if (!active) M.drawPixel(ctx, figure(), canvas.width, { view: 'front' });
        caption.textContent = active && model.value === 'sigil' ? C.options.sigil : '';
      }
      canvas.hidden = active && !creature;
    };
    const syncForms = value => {
      variant.innerHTML = creatureForms(C.selection('', model.value, value));
      draw();
    };
    form.addEventListener('change', event => {
      if (event.target === model) syncForms(null);
      else if (['mini_type', 'model_form', 'class', 'race'].includes(event.target.name)) draw();
    });
    syncForms(choice?.form);
  }

  function setError(error, message, field) {
    if (!error) return;
    error.textContent = message;
    if (field && message) {
      field.setAttribute('aria-invalid', 'true');
      const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      ids.add(error.id);
      field.setAttribute('aria-describedby', [...ids].join(' '));
      focus(field);
    }
    if (message) error.scrollIntoView({ block: 'nearest' });
  }

  function selectorFor(node) {
    if (node?.id) return '#' + CSS.escape(node.id);
    if (!node) return '';
    const attrs = [...node.attributes].filter(a => a.name.startsWith('data-') || a.name === 'aria-label');
    return attrs.length ? node.localName + attrs.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '';
  }

  function restore(session) {
    const replacement = session.selector ? [...document.querySelectorAll(session.selector)].find(visible) : null;
    const target = visible(session.opener) ? session.opener : replacement;
    focus(target);
  }

  function open(dialog, opener, previous = sessions.get(dialog)) {
    const current = opener || clicked || document.activeElement;
    const source = dialog.contains(current) ? previous?.opener : current;
    const title = document.getElementById(dialog.getAttribute('aria-labelledby'));
    const session = { opener: source, selector: selectorFor(source) };
    if (!session.selector && previous && source === previous.opener) session.selector = previous.selector;
    sessions.set(dialog, session);
    dialog.classList.add('ui-surface', 'ui-dialog');
    if (title) {
      title.classList.add('ui-heading');
      title.tabIndex = -1;
    }
    dialog.showModal();
    if (!dialog.querySelector('[autofocus]')) focus(title);
    dialog.querySelector('.ui-dialog-body')?.scrollTo(0, 0);
    return dialog;
  }

  function show(title, html, submit, saveLabel = 'Guardar', options = {}) {
    const id = options.nested ? 'nested-dialog-' + ++nestedId : 'dialog';
    const dialog = options.nested ? document.createElement('dialog') : document.getElementById('modal');
    if (options.nested) {
      dialog.classList.add('ui-nested-dialog');
      dialog.setAttribute('aria-labelledby', id + '-title');
      document.body.append(dialog);
    }
    const previous = dialog.open ? sessions.get(dialog) : null;
    const trigger = options.opener || clicked || document.activeElement;
    const opener = dialog.contains(trigger) ? previous?.opener : trigger;
    if (rule?.dialog === dialog) closeRule(false);
    if (dialog.open) dialog.close();
    dialog.classList.remove('learning-modal');
    dialog.toggleAttribute('data-bottom-sheet', Boolean(options.bottomSheet));
    dialog.toggleAttribute('data-danger', Boolean(options.danger));
    const primarySubmit = submit
      ? `<button class="ui-button ui-primary" type="submit">${escape(saveLabel)}</button>`
      : '';
    const repeatSubmit =
      submit && options.repeatLabel
        ? `<button class="ui-button ui-secondary" type="submit" name="dialog-submit" value="continue">${escape(options.repeatLabel)}</button>`
        : '';
    const cancelLabel = options.done || (submit ? 'Cancelar' : 'Listo');
    const formId = id + '-form';
    const errorId = options.nested ? id + '-error' : 'form-error';
    const head = `<header class="modal-head ui-dialog-head"><h2 id="${id}-title">${escape(title)}</h2>${closeButton()}</header>`;
    const contents = `<div class="modal-body ui-dialog-body">${html}<p class="form-error" id="${errorId}" role="alert"></p></div><footer class="modal-actions ui-dialog-actions"><button type="button" class="ui-button ui-quiet" data-close>${cancelLabel}</button>${primarySubmit}${repeatSubmit}</footer>`;
    const container = options.nested ? dialog : document.getElementById('modal-content');
    container.innerHTML = options.form === false ? head + contents : `<form id="${formId}">${head}${contents}</form>`;
    const form = container.querySelector('form');
    const error = container.querySelector('#' + errorId);
    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type=submit]');
      if (!submit || !button || button.disabled) return;
      let pending = [];
      try {
        const data = new FormData(form, options.repeatLabel ? event.submitter : null);
        const result = submit(data);
        if (result === false) return;
        if (result && typeof result.then === 'function') {
          pending = options.repeatLabel ? form.querySelectorAll('button[type=submit]:enabled') : [button];
          for (const control of pending) control.disabled = true;
          if ((await result) === false) return;
        }
        if (form.isConnected && dialog.open) dialog.close();
      } catch (err) {
        if (dialog.open && form.isConnected)
          setError(error, err.message, options.errorField ? form.elements.namedItem(options.errorField) : null);
      } finally {
        for (const control of pending) control.disabled = false;
      }
    });
    if (options.errorField) {
      form.elements.namedItem(options.errorField)?.addEventListener('input', event => {
        event.target.removeAttribute('aria-invalid');
        error.textContent = '';
      });
    }
    open(dialog, opener, previous);
    const session = sessions.get(dialog);
    const parent = options.nested && trigger?.closest('dialog');
    const closeNested = () => {
      if (!parent.open && dialog.open) dialog.close();
    };
    parent?.addEventListener('close', closeNested);
    session.onClose = () => {
      if (options.nested) dialog.remove();
      parent?.removeEventListener('close', closeNested);
      options.onClose?.();
    };
    return form;
  }

  function primary(form, selector) {
    const button = form.querySelector(selector);
    if (!button) return;
    button.classList.remove('button', 'secondary');
    button.classList.add('ui-button', 'ui-primary');
    form.querySelector('.ui-dialog-actions').append(button);
  }

  function closeRule(restoreFocus) {
    if (!rule) return;
    const { panel, source } = rule;
    rule = null;
    source.setAttribute('aria-expanded', 'false');
    panel.remove();
    if (restoreFocus) focus(source);
  }

  function positionRule() {
    if (!rule) return;
    const { panel, source } = rule;
    const r = source.getBoundingClientRect();
    const { width, height } = panel.getBoundingClientRect();
    const x = Math.max(12, Math.min(r.right - width, innerWidth - width - 12));
    const y = r.bottom + height + 18 <= innerHeight ? r.bottom + 6 : r.top - height - 6;
    panel.style.left = x + 'px';
    panel.style.top = Math.max(12, Math.min(y, innerHeight - height - 12)) + 'px';
  }

  function showRule(source) {
    if (rule?.source === source) return closeRule(true);
    closeRule(false);
    const dialog = source.closest('dialog');
    const panel = document.createElement('aside');
    panel.className = 'ui-drawer ui-dialog-rule';
    panel.setAttribute('popover', 'manual');
    panel.setAttribute('aria-labelledby', 'dialog-rule-title');
    panel.innerHTML = `<header class="ui-dialog-rule-head"><h3 id="dialog-rule-title">${escape(source.dataset.ruleTitle)}</h3>${closeButton('Cerrar regla', 'data-rule-close')}</header><p>${escape(source.dataset.ruleText)}</p>`;
    (dialog || document.body).append(panel);
    rule = { panel, source, dialog };
    source.setAttribute('aria-expanded', 'true');
    panel.showPopover();
    positionRule();
    focus(panel.querySelector('button'));
  }

  function notify(host, message, dismiss) {
    const icon = UIIcons.element('check');
    const body = document.createElement('span');
    body.className = 'ui-toast-message';
    body.append(...(Array.isArray(message) ? message : [message]));
    host.classList.add('ui-toast');
    host.replaceChildren(...(icon ? [icon] : []), body);
    if (dismiss) {
      host.insertAdjacentHTML('beforeend', closeButton('Cerrar aviso', 'data-toast-close'));
      host.lastElementChild.addEventListener('click', dismiss);
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener(
      'click',
      event => {
        clicked = event.target.closest('button, a, [tabindex]');
        const trigger = clicked;
        setTimeout(() => {
          if (clicked === trigger) clicked = null;
        });
        const source = event.target.closest('[data-rule-title]');
        if (source) showRule(source);
        else if (event.target.closest('[data-rule-close]')) closeRule(true);
        else if (rule && !rule.panel.contains(event.target)) closeRule(false);
        const close = event.target.closest('[data-close]');
        if (close?.closest('dialog.ui-dialog')) {
          event.preventDefault();
          event.stopPropagation();
          close.closest('dialog').close();
        }
      },
      true,
    );
    document.addEventListener(
      'close',
      event => {
        const dialog = event.target;
        if (dialog.open || !sessions.has(dialog)) return;
        if (rule?.dialog === dialog) closeRule(false);
        const session = sessions.get(dialog);
        sessions.delete(dialog);
        restore(session);
        session.onClose?.();
      },
      true,
    );
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && rule) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRule(true);
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = [...document.querySelectorAll('dialog.ui-dialog:modal')].at(-1);
      if (!dialog) return;
      const nodes = [...(rule?.dialog === dialog ? rule.panel : dialog).querySelectorAll(focusable)].filter(node => {
        if (node.tabIndex < 0 || node.matches(':disabled') || !visible(node)) return false;
        if (node.matches('input[type=radio]:not(:checked)') && node.name)
          return ![...(node.form?.elements || [])].some(other => other.name === node.name && other.checked);
        return true;
      });
      const current = document.activeElement;
      if (!nodes.includes(current) || current === (event.shiftKey ? nodes[0] : nodes.at(-1))) {
        event.preventDefault();
        focus((event.shiftKey ? nodes.at(-1) : nodes[0]) || dialog.querySelector('.ui-heading'));
      }
    });
    addEventListener('scroll', positionRule, true);
    addEventListener('resize', positionRule);
  }

  return Object.freeze({
    show,
    open,
    section,
    note,
    help,
    segment,
    setError,
    notify,
    primary,
    creatureOptions,
    creatureForms,
    npcMiniFields,
    npcMiniChoice,
    bindNpcMini,
  });
})();
