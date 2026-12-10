// Carga los scripts del navegador en un contexto de Node, en el mismo orden que app.html.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const LOGIC = [
  'dice.js',
  'icons.js',
  'ui-dialog.js',
  'catalog.js',
  'class-data.js',
  'names-es.js',
  'feat-data.js',
  'feats.js',
  'subclass-fx-data.js',
  'subclass-fx-uses.js',
  'subclass-fx-states.js',
  'subclass-fx-choices.js',
  'subclass-fx-companions.js',
  'subclass-fx-reminders.js',
  'subclass-fx.js',
  'magic-items.js',
  'metamagic.js',
  'cannon.js',
  'companions.js',
  'campaign-data.js',
  'traits-es-data.js',
  'book-content-data.js',
  'book-content.js',
  'official-content-data.js',
  'official-text-data.js',
  'official-monsters-data.js',
  'shared-spell-data.js',
  'shared-reference-data.js',
  'shared-reference-text.js',
  'official-item-names.js',
  'official-content.js',
  'content-index.js',
  'equipment-data.js',
  'board-spells.js',
  'homebrew.js',
  'equipment.js',
  'class-rules.js',
  'asi.js',
  'party-store.js',
  'combat-engine.js',
  'effects.js',
  'miniature-mesh.js',
  'campaign-mini-models.js',
  'monster-mini-models.js',
  'monster-mini-aliases.js',
  'campaign-miniatures.js',
  'monster-miniatures-fiends.js',
  'monster-miniatures-dragons.js',
  'monster-miniatures-undead.js',
  'monster-miniatures-aberrations.js',
  'monster-miniatures-monstrosities.js',
  'monster-miniatures-celestials.js',
  'monster-miniatures-elementals.js',
  'monster-miniatures-humanoids.js',
  'monster-miniatures-families-1.js',
  'monster-miniatures-families-2.js',
  'monster-miniatures-families-3.js',
  'monster-miniatures-families-5.js',
  'monster-miniatures-families-4.js',
  'creature-miniatures.js',
  'miniature-ancestries.js',
  'miniature-wardrobe.js',
  'miniatures.js',
  'rules.js',
  'attacks.js',
  'campaign.js',
  'grant-data.js',
  'grants.js',
  'defenses.js',
  'persona.js',
  'surge.js',
  'spores.js',
  'interop.js',
  'chronicle.js',
  'shop.js',
  'shops.js',
  'dm-reference.js',
  'creation-skills.js',
];

function load(files = LOGIC) {
  const store = new Map();
  const context = {
    console,
    crypto: require('crypto').webcrypto,
    structuredClone,
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
      clear: () => store.clear(),
    },
    location: { reload() {} },
  };
  context.globalThis = context;
  vm.createContext(context);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), context, { filename: f });
  return context;
}

const fixture = name => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));

module.exports = { load, fixture, LOGIC };
