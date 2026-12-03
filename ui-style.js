/* Preferencia del dispositivo. Cargar antes de las hojas de estilo. */
const UIStyle = (() => {
  const KEY = 'dnd-ui-style';
  const LEGACY_KEY = 'dnd-board-spell-effects';
  const valid = value => value === 'clean' || value === 'pixel';
  const current = () => document.documentElement.dataset.uiStyle;

  function read(storage) {
    try {
      const saved = storage.getItem(KEY);
      if (valid(saved)) return saved;
      let legacy;
      try {
        legacy = JSON.parse(storage.getItem(LEGACY_KEY));
      } catch {}
      const style = legacy?.hudStyle === 'clean' ? 'clean' : 'pixel';
      try {
        storage.setItem(KEY, style);
        if (legacy && Object.hasOwn(legacy, 'hudStyle')) {
          delete legacy.hudStyle;
          storage.setItem(LEGACY_KEY, JSON.stringify(legacy));
        }
      } catch {}
      return style;
    } catch {
      return 'pixel';
    }
  }

  function apply(doc, style) {
    doc.documentElement.dataset.uiStyle = style;
    doc.querySelectorAll('.board-shell').forEach(shell => (shell.dataset.hudStyle = style));
    doc.querySelectorAll('[data-ui-style-select]').forEach(select => (select.value = style));
  }

  function set(style) {
    if (!valid(style)) return;
    try {
      localStorage.setItem(KEY, style);
    } catch {}
    apply(document, style);
  }

  function field({ action = '', styled = true } = {}) {
    const style = current();
    return `<label class="field${styled ? ' ui-field' : ''}">Estilo de la interfaz<select ${styled ? 'class="ui-control"' : ''} data-ui-style-select ${action ? `data-action="${action}"` : ''}><option value="clean" ${style === 'clean' ? 'selected' : ''}>Limpio</option><option value="pixel" ${style === 'pixel' ? 'selected' : ''}>Pixelado</option></select></label>`;
  }

  function init() {
    let style = 'pixel';
    try {
      style = read(window.localStorage);
    } catch {}
    apply(document, style);
    window.addEventListener('storage', event => {
      if (event.storageArea !== window.localStorage || (event.key !== KEY && event.key !== null)) return;
      apply(document, read(window.localStorage));
    });
    document.addEventListener('change', event => {
      if (event.target.matches('[data-ui-style-select]')) set(event.target.value);
    });
    document.addEventListener('click', event => {
      const pip = event.target.closest('button.ui-pip[aria-pressed]');
      if (!pip || pip.disabled || pip.hasAttribute('data-pip-controlled') || !pip.closest('.ui-pips')) return;
      pip.setAttribute('aria-pressed', String(pip.getAttribute('aria-pressed') !== 'true'));
      pip.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  if (typeof document !== 'undefined') init();
  if (typeof module !== 'undefined') module.exports = { KEY, read, apply };
  return { current, set, field };
})();
