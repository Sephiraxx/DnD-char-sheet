/* Galería de conjuros: lanza cualquier conjuro del catálogo sobre un tablero de muestra con el mismo motor de
   animaciones pixeladas que usa la mesa (board-spell-fx.js + board-pixel-fx.js + fx/spells). */
(function () {
  'use strict';
  const CELL = 64,
    COLS = 13,
    ROWS = 8,
    W = COLS * CELL,
    H = ROWS * CELL;
  const grid = { cols: COLS, rows: ROWS, feet: 5 };
  const Spells = window.BoardSpells;
  const catalog = (window.Catalog?.spells || []).filter(s => Spells.implemented(s.id));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- escena
  const CASTER = { x: 2.5, y: 4.6 };
  const tokens = [
    { id: 'caster', mini: 'druid', rot: '315', ...CASTER },
    { id: 'ally', mini: 'forjado', rot: '315', x: 3.2, y: 2.7 },
    { id: 'goblin', mini: 'goblin', rot: '045', x: 8.6, y: 2.9 },
    { id: 'bugbear', mini: 'bugbear', rot: '045', x: 10.3, y: 4.4 },
    { id: 'orc', mini: 'orc', rot: '045', x: 8.4, y: 6.2 },
    { id: 'gnoll', mini: 'gnoll', rot: '045', x: 11.2, y: 6.6 },
  ];
  const ENEMIES = ['goblin', 'bugbear', 'orc'];
  const ENEMY_POINT = { x: 9.6, y: 4.9 };

  const kindNames = {
    projectile: 'Proyectil',
    beam: 'Rayo',
    line: 'Línea',
    cone: 'Cono',
    sphere: 'Esfera',
    column: 'Columna',
    cube: 'Área',
    wall: 'Muro',
    strike: 'Golpe a distancia',
    'on-hit': 'Al impactar',
    'aura-instant': 'Onda desde el lanzador',
    'aura-persistent': 'Aura',
    touch: 'Toque',
    buff: 'Efecto sobre una criatura',
    heal: 'Curación',
    summon: 'Invocación',
    teleport: 'Teletransporte',
    multi: 'Varios impactos',
    utility: 'Utilidad',
  };
  // Mismos nombres de elemento que usa el tablero (BoardSceneFX.typeKey).
  const elementOf = sp => {
    const t = sp.damageTypes?.[0];
    if (t) return { fuego: 'fire', frío: 'frost', relámpago: 'lightning' }[t] || t;
    return Spells.kindFor(sp.id) === 'heal' ? 'heal' : 'magic';
  };
  const levelName = l => (l === 0 ? 'Truco' : `Nivel ${l}`);
  const fold = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .toLowerCase();

  // Conjuros que apuntan a enemigos aunque el tablero los dibuje como «mejora» (sin salvación ni ataque).
  const hostileBuffs = new Set([
    'hex',
    'hunters-mark',
    'power-word-kill',
    'power-word-stun',
    'power-word-pain',
    'silvery',
    'mislead',
  ]);
  const multiTarget = id =>
    /^mass-/.test(id) || ['chain-lightning', 'aid', 'bless', 'bane', 'heroism', 'warding-bond'].includes(id);

  function areaOf(sp, slot) {
    const shape = Spells.areaFor({ id: sp.id, level: slot }, slot);
    if (!shape) return null;
    const friendly = ['heal', 'buff'].includes(Spells.kindFor(sp.id));
    const at = shape.self ? { ...CASTER } : friendly ? { x: 3, y: 3.8 } : { ...ENEMY_POINT };
    const dir = Math.atan2(4.4 - CASTER.y, 10.3 - CASTER.x);
    return { ...shape, ...at, dir, origin: at };
  }

  function targetsOf(sp, kind, area) {
    const friendly = ['heal', 'buff'].includes(kind);
    const hostile =
      !friendly ||
      hostileBuffs.has(sp.id) ||
      Boolean(sp.saveAbility?.length || sp.attackKind?.length || sp.damageTypes?.length);
    if (!hostile) {
      if (/^personal/i.test(sp.range || '')) return ['caster'];
      return multiTarget(sp.id) || area ? ['caster', 'ally'] : ['ally'];
    }
    if (multiTarget(sp.id) || area) return ENEMIES;
    return ['bugbear'];
  }

  // ---------------------------------------------------------------- terreno
  function terrain(light) {
    const c = document.createElement('canvas');
    c.width = COLS * 16;
    c.height = ROWS * 16;
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    const base = light
      ? [
          [214, 199, 160],
          [201, 185, 146],
          [226, 213, 178],
          [188, 172, 134],
        ]
      : [
          [52, 77, 50],
          [44, 67, 44],
          [61, 88, 56],
          [38, 58, 40],
        ];
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const n = v - Math.floor(v);
        const blob = Math.sin(x / 9) + Math.cos(y / 7 + x / 13);
        const k = n < 0.08 ? 3 : n > 0.93 ? 2 : blob > 0.9 ? 1 : 0;
        const i = (y * c.width + x) * 4;
        [img.data[i], img.data[i + 1], img.data[i + 2]] = base[k];
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    return c;
  }
  let bright = false;
  let ground = terrain(false);

  // ---------------------------------------------------------------- miniaturas
  const MINIS = './assets/minis-pixel/';
  let miniIndex = new Map();
  const images = new Map();
  fetch(MINIS + 'index.json')
    .then(r => (r.ok ? r.json() : []))
    .catch(() => [])
    .then(list => (miniIndex = new Map(list.map(e => [e.id, e]))));
  function mini(id, rot) {
    const entry = miniIndex.get(id);
    const frame = entry?.rotations?.[rot];
    if (!frame) return null;
    const src = MINIS + frame.image;
    if (!images.has(src)) {
      const img = new Image();
      img.src = src;
      images.set(src, img);
    }
    const img = images.get(src);
    return img.complete && img.naturalWidth ? { img, anchor: frame.anchor, ppc: entry.pixelsPerSquare } : null;
  }

  // ---------------------------------------------------------------- lanzamiento
  let vnow = 0,
    last = performance.now(),
    speed = 1,
    loop = false,
    castCount = 0,
    events = [],
    current = null,
    slot = 1,
    tour = null,
    pixelReady = false;

  function fire() {
    const sp = current;
    if (!sp || !pixelReady) return;
    castCount++;
    const kind = Spells.kindFor(sp.id);
    const level = sp.level > 0 ? Math.max(sp.level, slot) : 0;
    const area = sp.ability ? null : areaOf(sp, Math.max(1, level));
    // Un rasgo de clase va sobre el enemigo o el aliado elegido, o sobre el lanzador.
    const targets = sp.ability
      ? [{ foe: 'bugbear', ally: 'ally' }[sp.ability.target] || 'caster']
      : targetsOf(sp, kind, area);
    const event = {
      id: sp.id,
      name: sp.name,
      school: sp.school,
      kind,
      element: elementOf(sp),
      level,
      castId: 'galeria' + castCount,
      caster: 'caster',
      started: vnow,
      seed: castCount * 7,
      slot: Math.max(1, level),
      targets,
      darts: [],
      rays: [],
      beats: 1,
      saved: new Map(),
      saveTargets: new Set(),
      area,
      point: area ? { x: area.x, y: area.y } : null,
    };
    if (sp.id === 'magic-missile' || sp.id === 'jims-magic-missile') {
      const order = ['goblin', 'bugbear', 'orc', 'gnoll'];
      event.darts = Array.from({ length: 2 + Math.max(1, level) }, (_, i) => order[i % order.length]);
      event.targets = [...new Set(event.darts)];
    }
    if (sp.id === 'eldritch-blast') {
      event.rays = ['goblin', 'bugbear', 'orc'];
      event.beats = 3;
      event.targets = event.rays.slice();
    }
    if (kind === 'teleport') event.teleport = { from: { ...CASTER }, to: { x: 5.5, y: 2.6 } };
    // Los efectos que duran (zonas, muros, auras) se quedan unos segundos para que se vean.
    if (lasting(event)) event.lingerUntil = vnow + 4500;
    if (sp.id === 'spiritual-weapon') {
      const at = vnow + 1800;
      const point = { x: 10.3, y: 4.4 - 0.62 };
      event.swing = { at, point };
      event.attackImpact = { at: at + 260, point, span: 1 };
    }
    window.BoardInk?.prepare(event.id, event.kind);
    events = [event];
  }
  const lasting = event => ['ground', 'air', 'fog'].some(layer => window.BoardPixelFX?.lingers(event, layer));

  // ---------------------------------------------------------------- dibujo
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  function poseOf(tok, now) {
    let x = tok.x,
      y = tok.y;
    for (const e of events) {
      const r = BoardSpellFX.reaction(e, tok.id, now, false);
      if (r) {
        x += r.x;
        y += r.y;
      }
    }
    return { id: tok.id, x, y: y - 0.62, baseX: x, baseY: y, span: 1 };
  }
  function drawMini(m, x, y) {
    const s = CELL / m.ppc;
    ctx.imageSmoothingEnabled = m.ppc >= CELL;
    ctx.drawImage(m.img, x - m.anchor.x * s, y - m.anchor.y * s, m.img.naturalWidth * s, m.img.naturalHeight * s);
    ctx.imageSmoothingEnabled = true;
  }
  function draw(now) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const shake = { x: 0, y: 0 };
    for (const e of events) {
      const s = BoardSpellFX.shake(e, now);
      shake.x += s?.x || 0;
      shake.y += s?.y || 0;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#071014';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr, 0, 0, dpr, dpr * shake.x, dpr * shake.y);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(ground, 0, 0, W, H);
    ctx.strokeStyle = bright ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= COLS; x++) {
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, H);
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(W, y * CELL + 0.5);
    }
    ctx.stroke();

    const poses = new Map(tokens.map(t => [t.id, poseOf(t, now)]));
    const spellPoses = [];
    events = events.filter(event => {
      const p = BoardSpellFX.phase(event, now, false);
      const linger = event.lingerUntil ? Math.max(0, Math.min(1, (event.lingerUntil + 500 - now) / 500)) : 0;
      if (p.done && p.decal >= 1 && !linger) return false;
      const hand = poses.get('caster');
      const targets = event.targets.map(id => poses.get(id)).filter(Boolean);
      const area =
        event.area?.self && event.kind === 'aura-persistent' && event.id !== 'globe-of-invulnerability'
          ? { ...event.area, x: hand.baseX, y: hand.baseY }
          : event.area;
      spellPoses.push({
        event,
        hand,
        base: { x: hand.baseX, y: hand.baseY, span: 1 },
        area,
        target: area ? event.point : targets[0],
        targets,
        linger,
        fogAlpha: event.id === 'fog-cloud' && p.hit ? Math.min(1, p.elapsed / 450) * (linger || (p.done ? 0 : 1)) : 0,
        swing: event.swing,
        allies: new Set(['ally']),
        top: 0,
        rowY: 0,
      });
      return true;
    });
    if (!events.length && current && (loop || tour)) {
      if (tour) step(1, true);
      else fire();
    }
    const layer = which => {
      ctx.save();
      ctx.scale(CELL, CELL);
      ctx.beginPath();
      ctx.rect(0, 0, COLS, ROWS);
      ctx.clip();
      const budget = BoardSpellFX.beginFrame();
      for (const pose of spellPoses)
        if (which === 'ground') BoardSpellFX.drawGround(ctx, pose.event, pose, now, false, grid, budget);
        else if (which === 'fog') BoardSpellFX.drawFog(ctx, pose, now, false, grid, false);
        else BoardSpellFX.drawAir(ctx, pose.event, pose, now, false, grid, budget);
      ctx.restore();
    };
    layer('ground');
    for (const tok of [...tokens].sort((a, b) => poses.get(a.id).baseY - poses.get(b.id).baseY)) {
      const m = mini(tok.mini, tok.rot),
        p = poses.get(tok.id);
      if (!m) continue;
      // Teletransporte: igual que en el tablero, la figura se desvanece y reaparece en el destino.
      const tele = tok.id === 'caster' && events.find(e => e.teleport);
      const travel = tele ? now - tele.started : 0;
      const end = tele && (travel < 535 ? tele.teleport.from : tele.teleport.to);
      const fade = !tele
        ? 1
        : travel < 495
          ? Math.min(1, (495 - travel) / 145)
          : travel < 690
            ? 0
            : Math.min(1, (travel - 690) / 190);
      const x = (end ? end.x : p.baseX) * CELL,
        y = (end ? end.y : p.baseY) * CELL + CELL * 0.18;
      const pose = BoardFigureMotion.pose(events, tok, id => poses.get(id), now, false, null);
      if (!pose) {
        ctx.globalAlpha = fade;
        drawMini(m, x, y);
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.save();
      ctx.globalAlpha = pose.alpha * fade;
      ctx.translate(pose.dx * CELL, pose.dy * CELL);
      BoardFigureMotion.apply(ctx, x, y, pose);
      drawMini(m, x, y);
      const s = CELL / m.ppc;
      BoardFigureMotion.flash(
        ctx,
        m.img,
        x - m.anchor.x * s,
        y - m.anchor.y * s,
        m.img.naturalWidth * s,
        m.img.naturalHeight * s,
        pose.flash,
      );
      ctx.restore();
      BoardFigureMotion.dust(ctx, x, y, pose.dust, CELL / 32, tok.id.length);
    }
    layer('air');
    layer('fog');
    for (const e of events) {
      const f = BoardSpellFX.flash(e, now);
      if (!f) continue;
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      break;
    }
  }
  let paused = false;
  function tick(t) {
    if (!paused) vnow += (t - last) * speed;
    last = t;
    try {
      draw(vnow);
    } catch (error) {
      // Un conjuro roto no debe congelar la galería: se descarta y se sigue dibujando.
      console.error(error);
      events = [];
    }
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------- lista y filtros
  const $ = id => document.getElementById(id);
  const list = $('list'),
    search = $('search'),
    damage = $('damage'),
    levelsBar = $('levels'),
    info = $('info'),
    slotSelect = $('slot');
  const spells = catalog
    .map(sp => ({ ...sp, key: fold(sp.name + ' ' + (sp.english || '') + ' ' + sp.id) }))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'));
  const CLASS_NAMES = {
    artificer: 'Artífice',
    barbarian: 'Bárbaro',
    bard: 'Bardo',
    cleric: 'Clérigo',
    druid: 'Druida',
    fighter: 'Guerrero',
    monk: 'Monje',
    paladin: 'Paladín',
    ranger: 'Explorador',
    rogue: 'Pícaro',
    sorcerer: 'Hechicero',
    warlock: 'Brujo',
    wizard: 'Mago',
    feat: 'Dotes',
  };
  const TARGET_NAMES = {
    self: 'Sobre quien lo usa',
    around: 'Desde quien lo usa hacia su alrededor',
    ally: 'Sobre el aliado elegido',
    foe: 'Sobre el enemigo elegido',
  };
  const CLASS_ORDER = Object.keys(CLASS_NAMES);
  const abilities = Object.values(Spells.classAbilities || {})
    .map(a => ({
      id: a.id,
      name: a.name,
      english: a.english,
      cls: a.cls,
      level: -1,
      ability: a,
      key: fold(a.name + ' ' + a.english + ' ' + (CLASS_NAMES[a.cls] || a.cls)),
    }))
    .sort((a, b) => CLASS_ORDER.indexOf(a.cls) - CLASS_ORDER.indexOf(b.cls) || a.name.localeCompare(b.name, 'es'));
  const everything = [...spells, ...abilities];
  let mode = 'spells',
    levelFilter = null,
    classFilter = null;
  let shown = [];

  const types = [...new Set(spells.flatMap(s => s.damageTypes || []))].sort((a, b) => a.localeCompare(b, 'es'));
  damage.append(new Option('Todos', ''), new Option('Sin daño', '-'));
  for (const t of types) damage.append(new Option(t[0].toUpperCase() + t.slice(1), t));

  const levelButton = (label, value) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ui-chip';
    b.textContent = label;
    const now = mode === 'spells' ? levelFilter : classFilter;
    b.setAttribute('aria-pressed', String(value === now));
    b.addEventListener('click', () => {
      if (mode === 'spells') levelFilter = levelFilter === value ? null : value;
      else classFilter = classFilter === value ? null : value;
      renderLevels();
      renderList();
    });
    return b;
  };
  // Conjuros: filtro por nivel y daño. Rasgos de clase: filtro por clase.
  function renderLevels() {
    levelsBar.setAttribute('aria-label', mode === 'spells' ? 'Nivel' : 'Clase');
    damage.closest('label').hidden = mode !== 'spells';
    if (mode === 'spells')
      levelsBar.replaceChildren(
        levelButton('Todos', null),
        levelButton('Trucos', 0),
        ...Array.from({ length: 9 }, (_, i) => levelButton(String(i + 1), i + 1)),
      );
    else
      levelsBar.replaceChildren(
        levelButton('Todas', null),
        ...CLASS_ORDER.filter(c => abilities.some(a => a.cls === c)).map(c => levelButton(CLASS_NAMES[c], c)),
      );
  }
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    for (const b of document.querySelectorAll('[data-mode]'))
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    search.placeholder = mode === 'spells' ? 'Buscar (español o inglés)…' : 'Buscar rasgo o clase…';
    renderLevels();
    renderList();
  }
  for (const b of document.querySelectorAll('[data-mode]'))
    b.addEventListener('click', () => {
      setMode(b.dataset.mode);
      if (shown.length && !shown.some(s => s.id === current?.id)) select(shown[0].id, { play: !reducedMotion });
    });

  function renderList() {
    const q = fold(search.value.trim());
    const dmg = damage.value;
    const words = q.split(/\s+/).filter(Boolean);
    shown =
      mode === 'spells'
        ? spells.filter(
            s =>
              (levelFilter === null || s.level === levelFilter) &&
              words.every(w => s.key.includes(w)) &&
              (!dmg || (dmg === '-' ? !s.damageTypes?.length : s.damageTypes?.includes(dmg))),
          )
        : abilities.filter(a => (classFilter === null || a.cls === classFilter) && words.every(w => a.key.includes(w)));
    const noun = mode === 'spells' ? ['conjuro', 'conjuros'] : ['rasgo', 'rasgos'];
    $('count').textContent = shown.length === 1 ? '1 ' + noun[0] : `${shown.length} ${noun[1]}`;
    const frag = document.createDocumentFragment();
    let lastGroup = null;
    for (const s of shown) {
      const group = s.ability ? CLASS_NAMES[s.cls] || s.cls : s.level === 0 ? 'Trucos' : `Nivel ${s.level}`;
      if (group !== lastGroup) {
        lastGroup = group;
        const h = document.createElement('li');
        h.className = 'group';
        h.setAttribute('role', 'presentation');
        h.textContent = group;
        frag.append(h);
      }
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.dataset.id = s.id;
      li.tabIndex = -1;
      li.setAttribute('aria-selected', String(current?.id === s.id));
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = s.name;
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = s.english && s.english !== s.name ? s.english : kindNames[Spells.kindFor(s.id)];
      const dot = document.createElement('span');
      dot.className = 'dot el-' + elementOf(s);
      dot.setAttribute('aria-hidden', 'true');
      li.append(dot, name, sub);
      frag.append(li);
    }
    if (!shown.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = `Ningún ${noun[0]} coincide con la búsqueda.`;
      frag.append(li);
    }
    list.replaceChildren(frag);
  }
  list.addEventListener('click', e => {
    const li = e.target.closest('[data-id]');
    if (!li) return;
    stopTour();
    select(li.dataset.id);
  });
  search.addEventListener('input', renderList);
  damage.addEventListener('change', renderList);

  // ---------------------------------------------------------------- selección
  const field = (label, value) => {
    if (!value) return '';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    return [dt, dd];
  };
  function renderAbility(a) {
    const h = document.createElement('h2');
    h.textContent = a.name;
    const sub = document.createElement('p');
    sub.className = 'meta';
    sub.textContent = [a.english, 'Rasgo de clase', CLASS_NAMES[a.cls] || a.cls].join(' · ');
    const tags = document.createElement('p');
    tags.className = 'tags';
    for (const text of [kindNames[a.ability.kind] || a.ability.kind, TARGET_NAMES[a.ability.target]]) {
      const t = document.createElement('span');
      t.className = 'tag';
      t.textContent = text;
      tags.append(t);
    }
    const text = document.createElement('p');
    text.className = 'brief';
    text.textContent =
      'Se ve en el tablero de la mesa cuando lo usás desde la ficha.' +
      (['ally', 'foe'].includes(a.ability.target)
        ? ' Tocá antes en el tablero la criatura a la que apuntás; sin elegir ninguna, se dibuja sobre vos.'
        : '');
    info.replaceChildren(h, sub, tags, text);
  }
  function renderInfo(sp) {
    if (sp.ability) return renderAbility(sp);
    const kind = Spells.kindFor(sp.id);
    const h = document.createElement('h2');
    h.textContent = sp.name;
    const sub = document.createElement('p');
    sub.className = 'meta';
    sub.textContent = [sp.english && sp.english !== sp.name ? sp.english : null, levelName(sp.level), sp.school || null]
      .filter(Boolean)
      .join(' · ');
    const tags = document.createElement('p');
    tags.className = 'tags';
    const tag = (text, cls = '') => {
      const s = document.createElement('span');
      s.className = 'tag ' + cls;
      s.textContent = text;
      tags.append(s);
    };
    tag(kindNames[kind] || kind);
    for (const t of sp.damageTypes || []) tag(t, 'el-' + elementOf({ damageTypes: [t] }));
    if (sp.concentration) tag('Concentración');
    if (sp.ritual) tag('Ritual');
    if (lasting({ id: sp.id, kind })) tag('Queda en el tablero');
    const dl = document.createElement('dl');
    dl.append(
      ...[
        field('Tiempo', sp.castingTimeEs || sp.time),
        field('Alcance', sp.range),
        field('Componentes', sp.components),
        field('Duración', sp.duration),
      ].flat(),
    );
    const text = document.createElement('p');
    text.className = 'brief';
    text.textContent = sp.brief || sp.text || '';
    info.replaceChildren(h, sub, tags, dl, text);
  }
  function renderSlots(sp) {
    $('slot-wrap').hidden = !(sp.level > 0) || !sp.higherLevels;
    slotSelect.replaceChildren(
      ...Array.from({ length: 10 - Math.max(1, sp.level) }, (_, i) => {
        const l = Math.max(1, sp.level) + i;
        return new Option(`Nivel ${l}`, l);
      }),
    );
    slot = Math.max(1, sp.level);
    slotSelect.value = String(slot);
  }
  slotSelect.addEventListener('change', () => {
    slot = Number(slotSelect.value);
    fire();
  });

  function select(id, { play = true, scroll = true } = {}) {
    const sp = everything.find(s => s.id === id);
    if (!sp) return;
    current = sp;
    setMode(sp.ability ? 'abilities' : 'spells');
    renderSlots(sp);
    renderInfo(sp);
    for (const li of list.querySelectorAll('[aria-selected]'))
      li.setAttribute('aria-selected', String(li.dataset.id === id));
    const li = list.querySelector(`[data-id="${CSS.escape(id)}"]`);
    // Solo se desplaza la lista, no la página (scrollIntoView movería todo el documento).
    if (li && scroll) {
      const head = list.querySelector('.group')?.offsetHeight || 0;
      const top = li.offsetTop - list.offsetTop;
      if (top - head < list.scrollTop) list.scrollTop = top - head;
      else if (top + li.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top + li.offsetHeight - list.clientHeight;
    }
    if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    document.title = `${sp.name} · Galería de conjuros`;
    if (play) fire();
    else events = [];
  }
  function step(dir, fromTour = false) {
    if (!shown.length) return;
    if (!fromTour) stopTour();
    const i = shown.findIndex(s => s.id === current?.id);
    const next = shown[(i + dir + shown.length) % shown.length];
    select(next.id);
  }

  // ---------------------------------------------------------------- controles
  const toggle = (id, fn) => {
    const b = $(id);
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      fn(on);
    });
  };
  toggle('slow', on => (speed = on ? 0.25 : 1));
  toggle('loop', on => {
    loop = on;
    if (on && !events.length) fire();
  });
  toggle('bright', on => {
    bright = on;
    ground = terrain(on);
  });
  toggle('tour', on => {
    tour = on || null;
    if (on && !events.length) step(1, true);
  });
  function stopTour() {
    tour = null;
    $('tour').setAttribute('aria-pressed', 'false');
  }
  $('replay').addEventListener('click', () => fire());
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') step(-1);
    else if (e.key === ' ' || e.key === 'Enter') fire();
    else return;
    e.preventDefault();
  });
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter' && shown.length) {
      e.preventDefault();
      select(shown[0].id);
    }
  });
  addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (id && id !== current?.id) select(id);
  });

  // ---------------------------------------------------------------- inicio
  renderLevels();
  renderList();
  requestAnimationFrame(tick);
  const first = everything.find(s => s.id === location.hash.slice(1)) || spells.find(s => s.id === 'fireball');
  // Con «reducir movimiento» la galería no lanza nada sola: espera a que elijas un conjuro.
  select(first.id, { play: false });
  Spells.loadPixelFX()
    .then(() => {
      pixelReady = true;
      $('loading').hidden = true;
      if (!reducedMotion) fire();
    })
    .catch(error => {
      $('loading').textContent = error.message;
    });
  // Para pruebas: congela el reloj y dibuja un instante exacto.
  window.SpellGallery = {
    spells,
    abilities,
    select,
    at(ms) {
      paused = true;
      vnow = ms;
      draw(vnow);
    },
    get events() {
      return events;
    },
  };
})();
