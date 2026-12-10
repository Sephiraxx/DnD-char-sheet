/* Tablero: lógica sin interfaz (cuadrícula, terreno, niebla, paredes, distancias e importación de mapas).
   La usan board.js en el navegador y los tests en Node. Coordenadas en casillas: (0,0) es la esquina superior izquierda. */
(function (root) {
  'use strict';
  const MAX_SIDE = 200; // casillas por lado

  // ---------- Terreno: una letra por casilla ----------
  // blocks: corta la niebla al revelar una sala. difficult: terreno difícil (se marca al medir).
  const TERRAIN = [
    { code: '.', name: 'Borrar', color: '' },
    { code: 'f', name: 'Piso de piedra', color: '#8b8172' },
    { code: 'm', name: 'Madera', color: '#8a5a33' },
    { code: 'g', name: 'Pasto', color: '#4f7a3a' },
    { code: 'a', name: 'Tierra', color: '#8a6d45' },
    { code: 's', name: 'Arena', color: '#cdb27a' },
    { code: 'w', name: 'Agua', color: '#3f79a8', difficult: true },
    { code: 'W', name: 'Agua profunda', color: '#244f78', difficult: true },
    { code: 'd', name: 'Escombros', color: '#6d6458', difficult: true },
    { code: 'h', name: 'Hielo', color: '#bfe1ee', difficult: true },
    { code: 't', name: 'Árboles', color: '#2f5a2c', difficult: true },
    { code: 'r', name: 'Roca', color: '#55524d', blocks: true },
    { code: '#', name: 'Muro', color: '#2a2724', blocks: true },
    { code: 'D', name: 'Puerta', color: '#a0692e', blocks: true },
    { code: 'O', name: 'Puerta abierta', color: '#c79a5b' },
    { code: 'L', name: 'Puerta trabada', color: '#7a4a1c', blocks: true },
    { code: 'S', name: 'Escalera', color: '#9a9488' },
    { code: 'p', name: 'Abismo', color: '#0d0b0b' },
    { code: 'l', name: 'Lava', color: '#d4501d', difficult: true },
  ];
  const BY_CODE = Object.fromEntries(TERRAIN.map(t => [t.code, t]));
  const terrainType = c => BY_CODE[c] || BY_CODE['.'];
  // Puertas: cerrada (D), abierta (O) o trabada (L). Abrir y cerrar alterna D y O; la trabada no se mueve.
  const isDoor = c => c === 'D' || c === 'O' || c === 'L';
  const DOOR_NEXT = { D: 'O', O: 'D' };
  // Las puntas ordenadas identifican un tramo aun si se dibujó en sentido contrario.
  function wallDoorKey(w) {
    const a = w.slice(0, 2).map(round2),
      b = w.slice(2, 4).map(round2);
    return 'w:' + (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [...a, ...b] : [...b, ...a]).join(',');
  }
  function doorOverlap(w, x, y, g, terrain) {
    let lo = 0,
      hi = 1;
    for (const [start, delta, min, max] of [
      [w[0], w[2] - w[0], x, x + 1],
      [w[1], w[3] - w[1], y, y + 1],
    ]) {
      if (Math.abs(delta) < 0.0001) {
        if (start < min - 0.001 || start > max + 0.001) return null;
      } else {
        const a = (min - start) / delta,
          b = (max - start) / delta;
        lo = Math.max(lo, Math.min(a, b));
        hi = Math.min(hi, Math.max(a, b));
      }
    }
    if (hi - lo <= 0.001) return null;
    const mid = (lo + hi) / 2,
      mx = w[0] + (w[2] - w[0]) * mid,
      my = w[1] + (w[3] - w[1]) * mid;
    if (mx > x + 0.001 && mx < x + 0.999 && my > y + 0.001 && my < y + 0.999) return [lo, hi];
    // Along an edge, use the same doorway orientation as BoardArt.paintPixel.
    const wall = (dx, dy) => ['#', 'D', 'O', 'L'].includes(at(g, terrain, x + dx, y + dy)),
      vertical = wall(0, -1) && wall(0, 1) && !(wall(-1, 0) && wall(1, 0));
    return (vertical ? Math.abs(w[2] - w[0]) < 0.0001 : Math.abs(w[3] - w[1]) < 0.0001) ? [lo, hi] : null;
  }
  function doorGroup(g, terrain, walls, ref) {
    const cs = new Set(),
      ws = new Set();
    if (typeof ref === 'string' && ref.startsWith('w:')) {
      const i = walls.findIndex(w => isWallDoor(w) && wallDoorKey(w) === ref);
      if (i >= 0) ws.add(i);
    } else {
      const [x, y] = String(ref).split(',').map(Number);
      if (Number.isInteger(x) && Number.isInteger(y) && isDoor(at(g, terrain, x, y))) cs.add(x + ',' + y);
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        if (!isWallDoor(w)) continue;
        for (
          let y = Math.max(0, Math.ceil(Math.min(w[1], w[3])) - 1);
          y < Math.min(g.rows, Math.floor(Math.max(w[1], w[3])) + 1);
          y++
        )
          for (
            let x = Math.max(0, Math.ceil(Math.min(w[0], w[2])) - 1);
            x < Math.min(g.cols, Math.floor(Math.max(w[0], w[2])) + 1);
            x++
          ) {
            const k = x + ',' + y;
            if (!isDoor(at(g, terrain, x, y)) || !doorOverlap(w, x, y, g, terrain) || (!ws.has(i) && !cs.has(k)))
              continue;
            if (!ws.has(i) || !cs.has(k)) changed = true;
            ws.add(i);
            cs.add(k);
          }
      }
    }
    const cellKeys = [...cs].sort(),
      wallKeys = [...ws].map(i => wallDoorKey(walls[i])).sort();
    return {
      key: cellKeys[0] || wallKeys[0] || null,
      cells: cellKeys,
      walls: [...ws],
      aliases: [...cellKeys, ...wallKeys],
    };
  }
  function doorState(g, terrain, walls, group) {
    const states = [
      ...group.cells.map(k => at(g, terrain, ...k.split(',').map(Number))),
      ...group.walls.map(i => ({ 1: 'D', 2: 'O', 3: 'L' })[wallKind(walls[i])]),
    ];
    return states.includes('L') ? 'L' : states.includes('O') ? 'O' : 'D';
  }
  function setDoorState(g, terrain, walls, ref, state) {
    const group = doorGroup(g, terrain, walls, ref);
    if (!group.key || !isDoor(state)) return { cells: terrain, walls };
    return {
      cells: paint(
        g,
        terrain,
        group.cells.map(k => k.split(',').map(Number)),
        state,
      ),
      walls: walls.map((w, i) =>
        group.walls.includes(i) ? [...w.slice(0, 4), { D: WALL.door, O: WALL.open, L: WALL.locked }[state]] : w,
      ),
    };
  }
  function normLock(raw = {}) {
    const dc = (n, d) => (Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= 100 ? Number(n) : d);
    return {
      pickDC: dc(raw?.pickDC, 15),
      breakDC: raw?.breakDC === null ? null : dc(raw?.breakDC, 20),
      key: typeof raw?.key === 'string' ? raw.key.trim().slice(0, 120) : '',
      notify: raw?.notify !== false,
      broken: raw?.broken === true,
    };
  }
  function normLocks(g, terrain, walls, raw) {
    const source = { ...raw };
    // Borrar la celda pintada conserva la cerradura si sigue existiendo su puerta de Paredes.
    for (const [ref, value] of Object.entries(source)) {
      if (!/^\d+,\d+$/.test(ref)) continue;
      const [x, y] = ref.split(',').map(Number);
      if (isDoor(at(g, terrain, x, y))) continue;
      const wall = walls.find(w => isWallDoor(w) && doorOverlap(w, x, y, g, terrain));
      if (wall) source[wallDoorKey(wall)] ??= value;
    }
    const out = {},
      visited = new Set();
    const refs = [
      ...Object.keys(source),
      ...Array.from(terrain, (c, i) => (c === 'L' ? (i % g.cols) + ',' + Math.floor(i / g.cols) : null)).filter(
        Boolean,
      ),
      ...walls.filter(w => wallKind(w) === WALL.locked).map(wallDoorKey),
    ];
    for (const ref of refs) {
      const group = doorGroup(g, terrain, walls, ref);
      if (!group.key || visited.has(group.key)) continue;
      visited.add(group.key);
      const value = group.aliases.map(k => source[k]).find(v => v && typeof v === 'object' && !Array.isArray(v));
      if (value || doorState(g, terrain, walls, group) === 'L') out[group.key] = normLock(value);
    }
    return out;
  }
  function doorTerrain(g, raw = {}) {
    let terrain = cells(g, raw.cells),
      walls = normWalls(raw.walls);
    // Una pared que cruza una puerta pintada deja una abertura del mismo tamaño.
    for (let n = 0; n < terrain.length; n++)
      if (isDoor(terrain[n])) {
        const x = n % g.cols,
          y = Math.floor(n / g.cols);
        for (const w of [...walls])
          if (wallKind(w) === WALL.wall) {
            const hit = doorOverlap(w, x, y, g, terrain);
            if (!hit) continue;
            const [a, b] = hit,
              segment = [
                w[0] + (w[2] - w[0]) * a,
                w[1] + (w[3] - w[1]) * a,
                w[0] + (w[2] - w[0]) * b,
                w[1] + (w[3] - w[1]) * b,
                { D: 1, O: 2, L: 3 }[terrain[n]],
              ];
            walls = addWall(walls, segment);
          }
      }
    const visited = new Set();
    for (const w of walls.filter(isWallDoor)) {
      const group = doorGroup(g, terrain, walls, wallDoorKey(w));
      if (visited.has(group.key)) continue;
      visited.add(group.key);
      const next = setDoorState(g, terrain, walls, group.key, doorState(g, terrain, walls, group));
      terrain = next.cells;
      walls = next.walls;
    }
    return { ...raw, cells: terrain, walls, locks: normLocks(g, terrain, walls, raw.locks) };
  }
  const itemName = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  function carries(s, name) {
    return (s?.inventory || []).some(
      i =>
        (i.qty ?? 1) > 0 &&
        !/mula|carro|carreta|caballo|montura|campamento|casa|guardad|cofre|almac|banco|barco|depósito|deposito|stored|away/i.test(
          i.location || '',
        ) &&
        itemName(i.name) === itemName(name),
    );
  }
  function hasThievesTools(s) {
    return (
      carries(s, 'Herramientas de ladrón') ||
      carries(s, "Thieves' tools") ||
      (s?.inventory || []).some(
        i =>
          (i.qty ?? 1) > 0 &&
          i.equipmentId === 'thieves-tools' &&
          !/mula|carro|carreta|caballo|montura|campamento|casa|guardad|cofre|almac|banco|barco|depósito|deposito|stored|away/i.test(
            i.location || '',
          ),
      )
    );
  }
  function thievesBonus(s, rules = root.Rules, grants = root.Grants) {
    const proficient = grants?.proficiencies(s, 'tool').includes("thieves' tools"),
      expert = grants?.proficiencies(s, 'expertise').includes("thieves' tools");
    return proficient && grants.toolBonus
      ? grants.toolBonus(s, "thieves' tools", 'dex')
      : rules.stats(s).mods.dex + (proficient ? rules.stats(s).prof * (expert ? 2 : 1) : 0);
  }
  function resolveLock(raw, method, total, s, creature = false) {
    const lock = normLock(raw);
    const success =
      method === 'key'
        ? !!lock.key && carries(s, lock.key)
        : method === 'pick'
          ? (creature || hasThievesTools(s)) && Number.isFinite(total) && total >= lock.pickDC
          : method === 'break' && lock.breakDC !== null && Number.isFinite(total) && total >= lock.breakDC;
    return {
      success: !!success,
      state: success ? 'O' : 'L',
      lock: { ...lock, broken: lock.broken || (success && method === 'break') },
      loud: method === 'break',
    };
  }
  // Devuelve el terreno con la puerta de (x,y) abierta o cerrada; null si no hay puerta o está trabada.
  function toggleDoor(g, s, x, y) {
    const to = DOOR_NEXT[at(g, s, x, y)];
    return to ? paint(g, s, [[x, y]], to) : null;
  }
  // Escaleras y trampillas que llevan a otro mapa: { 'x,y': idDelMapa }. Se descartan las que ya no pisan una escalera.
  function links(g, s, raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [k, v] of Object.entries(raw)) {
      const m = /^(\d{1,3}),(\d{1,3})$/.exec(k);
      if (!m || typeof v !== 'string' || !v || v.length > 64) continue;
      if (at(g, s, Number(m[1]), Number(m[2])) === 'S') out[k] = v;
    }
    return out;
  }
  // Casilla de escalera de este mapa que lleva al mapa `to` (para aparecer al lado al llegar), o la primera escalera.
  function arrival(g, s, raw, to) {
    const all = links(g, s, raw);
    const hit = Object.entries(all).find(([, v]) => v === to);
    if (hit) return hit[0].split(',').map(Number);
    const i = cells(g, s).indexOf('S');
    return i < 0 ? null : [i % g.cols, Math.floor(i / g.cols)];
  }

  const OPPOSITE = { n: 's', s: 'n', e: 'w', w: 'e' };
  // El índice siempre crece de izquierda a derecha o de arriba hacia abajo.
  function edges(raw, maps = null, own = null) {
    const out = {},
      ids = maps && new Set(maps.map(m => (typeof m === 'string' ? m : m.id)));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const side of Object.keys(OPPOSITE)) {
      const v = raw[side];
      if (
        !v ||
        typeof v.map !== 'string' ||
        !v.map.trim() ||
        v.map.length > 64 ||
        v.map === own ||
        (ids && !ids.has(v.map))
      )
        continue;
      if (v.offset != null && (!Number.isInteger(v.offset) || Math.abs(v.offset) > MAX_SIDE)) continue;
      out[side] = { map: v.map, offset: v.offset ?? 0 };
    }
    return out;
  }
  // Parches puros: reemplazar una unión libera también los extremos anteriores.
  // side=null borra todas las uniones de un mapa (antes de eliminarlo).
  function edgeChanges(maps, id, side = null, to = null, offset = 0) {
    if (!maps.some(m => m.id === id) || (side && !OPPOSITE[side])) throw Error('Borde inválido.');
    if (to && (!maps.some(m => m.id === to) || to === id || !Number.isInteger(offset) || Math.abs(offset) > MAX_SIDE))
      throw Error('Unión inválida.');
    const all = new Map(maps.map(m => [m.id, edges(m.terrain?.edges, maps, m.id)]));
    const detach = (mid, s) => {
      const link = all.get(mid)[s];
      delete all.get(mid)[s];
      if (link && all.get(link.map)?.[OPPOSITE[s]]?.map === mid) delete all.get(link.map)[OPPOSITE[s]];
      for (const [other, es] of all) if (other !== mid && es[OPPOSITE[s]]?.map === mid) delete es[OPPOSITE[s]];
    };
    if (side) detach(id, side);
    else for (const s of Object.keys(OPPOSITE)) detach(id, s);
    if (side && to) {
      detach(to, OPPOSITE[side]);
      all.get(id)[side] = { map: to, offset };
      all.get(to)[OPPOSITE[side]] = { map: id, offset: -offset || 0 };
    }
    return maps.flatMap(m =>
      JSON.stringify(m.terrain?.edges || {}) === JSON.stringify(all.get(m.id))
        ? []
        : [{ id: m.id, terrain: { ...m.terrain, edges: all.get(m.id) } }],
    );
  }
  const edgeLength = (g, side) => ('ns'.includes(side) ? g.cols : g.rows);
  const edgeCell = (g, side, i, depth = 0) =>
    side === 'n'
      ? [i, depth]
      : side === 's'
        ? [i, g.rows - 1 - depth]
        : side === 'w'
          ? [depth, i]
          : [g.cols - 1 - depth, i];
  const seamWalkable = c => typeof c === 'string' && c.length === 1 && !'.#rtWplDL'.includes(c);
  function edgeBand(g, terrain, side, depth = 4) {
    return Array.from({ length: depth }, (_, d) =>
      Array.from({ length: edgeLength(g, side) }, (_, i) => at(g, terrain, ...edgeCell(g, side, i, d))).join(''),
    );
  }
  function exitSide(g, terrain) {
    return ['s', 'n', 'e', 'w']
      .map(side => ({
        side,
        score: [...edgeBand(g, terrain, side, 1)[0]].reduce(
          (n, c) => n + ('amSO'.includes(c) ? 10 : seamWalkable(c) ? 1 : 0),
          0,
        ),
      }))
      .sort((a, b) => b.score - a.score)[0].side;
  }
  // Traslada la formación entera: la retaguardia queda en la primera casilla del vecino.
  function edgeArrival(
    source,
    target,
    terrain,
    side,
    offset,
    party,
    occupied = [],
    walls = [],
    props = [],
    allowEmpty = false,
  ) {
    if (!party.length) return [];
    const vertical = 'ns'.includes(side),
      axis = vertical ? 'y' : 'x',
      forward = side === 's' || side === 'e',
      shift = forward
        ? -Math.min(...party.map(t => t[axis]))
        : (vertical ? target.rows : target.cols) - Math.max(...party.map(t => t[axis] + tokenSpan(t)));
    const desired = party.map(t => {
      const p = vertical ? { x: t.x + offset, y: t.y + shift } : { x: t.x + shift, y: t.y + offset };
      return { ...t, ...p };
    });
    const valid = (t, placed) => {
      if (!roomFor(target, terrain, t, placed)) return false;
      const f = footprintRect(t);
      for (let y = Math.floor(f.y); y < f.bottom; y++)
        for (let x = Math.floor(f.x); x < f.right; x++) {
          const code = at(target, terrain, x, y);
          if (!seamWalkable(code) && !(allowEmpty && code === '.')) return false;
        }
      if (walls.some(w => blocksMove(w) && wallDistance(w, f.x + f.span / 2, f.y + f.span / 2) < f.span / 2))
        return false;
      const P = root.BoardProps;
      return (
        !P ||
        !props.some(([x, y, id, rot]) => {
          const [w, h] = P.footprint(id, rot);
          return x < f.right && x + w > f.x && y < f.bottom && y + h > f.y;
        })
      );
    };
    const shifts = [],
      locations = [],
      step = party.some(t => tokenSpan(t) === 0.5) ? 0.5 : 1;
    for (let y = 0; y < target.rows; y += step)
      for (let x = 0; x < target.cols; x += step) {
        locations.push({ x, y });
        shifts.push({ x: x - desired[0].x, y: y - desired[0].y });
      }
    shifts.sort((a, b) => a.x * a.x + a.y * a.y - b.x * b.x - b.y * b.y);
    for (const shift of shifts) {
      const result = [],
        placed = [...occupied];
      for (const t of desired) {
        const p = { ...t, x: t.x + shift.x, y: t.y + shift.y };
        if (!valid(p, placed)) break;
        placed.push(p);
        result.push(p);
      }
      if (result.length === desired.length) return result;
    }
    const result = [],
      placed = [...occupied];
    for (const t of desired) {
      let p = null,
        distance = Infinity;
      for (const spot of locations) {
        const d = (spot.x - t.x) ** 2 + (spot.y - t.y) ** 2,
          candidate = { ...t, ...spot };
        if (d < distance && valid(candidate, placed)) {
          p = candidate;
          distance = d;
        }
      }
      if (!p) throw Error('No hay lugar libre para los personajes junto a ese borde.');
      result.push(p);
      placed.push(p);
    }
    return result;
  }

  const clampSide = n => Math.max(1, Math.min(MAX_SIDE, Math.round(Number(n) || 1)));
  // Cuadrícula normalizada: cols/rows (casillas), size (px por casilla en la imagen), ox/oy (desfase en px).
  const WEATHER = { clear: 'Despejado', rain: 'Lluvia', storm: 'Tormenta', mist: 'Bruma' };
  function normGrid(g = {}) {
    return {
      cols: clampSide(g.cols ?? 30),
      rows: clampSide(g.rows ?? 20),
      size: Math.max(8, Math.min(1000, Number(g.size) || 64)),
      ox: Number(g.ox) || 0,
      oy: Number(g.oy) || 0,
      feet: Math.max(1, Math.min(100, Number(g.feet) || 5)),
      show: g.show !== false,
      color: typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#000000',
      opacity: Math.max(0, Math.min(1, g.opacity ?? 0.35)),
      rotation: {
        mode: ['off', 'travel', 'enemy'].includes(g.rotation?.mode) ? g.rotation.mode : 'travel',
        marker: g.rotation?.marker === true,
        playerMonsters: g.rotation?.playerMonsters === true,
      },
      // Visión: los = los jugadores solo ven lo que sus personajes tienen a la vista; dark = mapa a oscuras
      // (se ve hasta la luz que lleva la party, o hasta la visión en la oscuridad de cada uno).
      vision: {
        los: g.vision?.los === true,
        own: g.vision?.own === true,
        memory: g.vision?.memory === true,
        dark: g.vision?.dark === true,
        light: Math.max(0, Math.min(600, Math.round(Number(g.vision?.light ?? 40)) || 0)),
      },
      weather: typeof g.weather === 'string' && Object.hasOwn(WEATHER, g.weather) ? g.weather : 'clear',
      // Sonido de ambiente del mapa (taberna, cueva…); '' = ninguno.
      ambient: typeof g.ambient === 'string' && /^[a-z]{1,12}$/.test(g.ambient) ? g.ambient : '',
    };
  }
  const inside = (g, x, y) => x >= 0 && y >= 0 && x < g.cols && y < g.rows;

  // Cadena de terreno con exactamente cols*rows letras.
  function cells(g, s = '') {
    const n = g.cols * g.rows;
    s = String(s || '');
    return s.length === n ? s : (s + '.'.repeat(n)).slice(0, n);
  }
  // Pinta un conjunto de casillas [[x,y],…] con un código.
  function paint(g, s, list, code) {
    const arr = cells(g, s).split('');
    for (const [x, y] of list) if (inside(g, x, y)) arr[y * g.cols + x] = code;
    return arr.join('');
  }
  const at = (g, s, x, y) => (inside(g, x, y) ? s[y * g.cols + x] || '.' : '.');
  // Rectángulo (inclusive) y pincel redondo: listas de casillas.
  function rect(x1, y1, x2, y2) {
    const out = [];
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) out.push([x, y]);
    return out;
  }
  function brush(cx, cy, r) {
    const out = [];
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r) out.push([x, y]);
    return out;
  }
  // Borde de un rectángulo (para trazar salas con muros).
  function outline(x1, y1, x2, y2) {
    return rect(x1, y1, x2, y2).filter(
      ([x, y]) => x === Math.min(x1, x2) || x === Math.max(x1, x2) || y === Math.min(y1, y2) || y === Math.max(y1, y2),
    );
  }

  // ---------- Niebla de guerra: un bit por casilla, guardado en base64 ----------
  const b64e = bytes => {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64');
  };
  const b64d = str => {
    const s = typeof atob === 'function' ? atob(str) : Buffer.from(str, 'base64').toString('binary');
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  function fogBits(g, revealed) {
    const bits = new Uint8Array(Math.ceil((g.cols * g.rows) / 8));
    if (revealed) {
      try {
        const src = b64d(revealed);
        bits.set(src.subarray(0, bits.length));
      } catch {
        /* niebla dañada: todo cubierto */
      }
    }
    return bits;
  }
  const fogEncode = bits => b64e(bits);
  const isRevealed = (g, bits, x, y) => {
    if (!inside(g, x, y)) return false;
    const i = y * g.cols + x;
    return !!(bits[i >> 3] & (1 << (i & 7)));
  };
  function setFog(g, bits, list, reveal) {
    const out = bits.slice();
    for (const [x, y] of list) {
      if (!inside(g, x, y)) continue;
      const i = y * g.cols + x;
      if (reveal) out[i >> 3] |= 1 << (i & 7);
      else out[i >> 3] &= ~(1 << (i & 7));
    }
    return out;
  }
  const fogAll = (g, reveal) =>
    reveal
      ? new Uint8Array(Math.ceil((g.cols * g.rows) / 8)).fill(255)
      : new Uint8Array(Math.ceil((g.cols * g.rows) / 8));
  const countRevealed = (g, bits) => {
    let n = 0;
    for (let y = 0; y < g.rows; y++) for (let x = 0; x < g.cols; x++) if (isRevealed(g, bits, x, y)) n++;
    return n;
  };

  // ---------- Paredes (segmentos en casillas) ----------
  // Cada pared es [x1, y1, x2, y2, tipo]. El tipo dice qué tapa: la vista, el paso o nada.
  const WALL = { wall: 0, door: 1, open: 2, locked: 3, window: 4 };
  const WALL_KINDS = [
    [WALL.wall, 'Pared'],
    [WALL.door, 'Puerta cerrada'],
    [WALL.open, 'Puerta abierta'],
    [WALL.locked, 'Puerta trabada'],
    [WALL.window, 'Ventana'],
  ];
  const MAX_WALLS = 4000;
  const wallKind = w => {
    const k = Number(w?.[4]) || 0;
    return Number.isInteger(k) && k >= 0 && k <= 4 ? k : 0;
  };
  const isWallDoor = w => [WALL.door, WALL.open, WALL.locked].includes(wallKind(w));
  // Las puertas abiertas y las ventanas dejan ver; solo las puertas abiertas dejan pasar.
  const blocksSight = w => [WALL.wall, WALL.door, WALL.locked].includes(wallKind(w));
  const blocksMove = w => wallKind(w) !== WALL.open;
  // Paredes guardadas: descarta lo que no sea un segmento válido y redondea a centésimas de casilla.
  function normWalls(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const w of raw) {
      if (!Array.isArray(w) || w.length < 4) continue;
      const p = w.slice(0, 4).map(Number);
      if (!p.every(n => Number.isFinite(n) && Math.abs(n) <= MAX_SIDE * 2)) continue;
      if (p[0] === p[2] && p[1] === p[3]) continue;
      out.push([...p.map(round2), wallKind(w)]);
      if (out.length >= MAX_WALLS) break;
    }
    return out;
  }
  // Distancia de un punto al segmento de una pared, en casillas.
  function wallDistance(w, x, y) {
    const [ax, ay, bx, by] = w,
      dx = bx - ax,
      dy = by - ay,
      len = dx * dx + dy * dy,
      t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
    return Math.hypot(ax + dx * t - x, ay + dy * t - y);
  }
  // Índice de la pared más cercana a (x,y) que cumple `keep`, si está a menos de `max` casillas; -1 si no hay.
  function nearestWall(walls, x, y, max = 0.4, keep = () => true) {
    let best = -1,
      dist = max;
    walls.forEach((w, i) => {
      if (!keep(w)) return;
      const d = wallDistance(w, x, y);
      if (d <= dist) {
        best = i;
        dist = d;
      }
    });
    return best;
  }
  // Abre o cierra la puerta i. Devuelve las paredes nuevas, o null si no es una puerta que se pueda mover.
  function toggleWallDoor(walls, i) {
    const w = walls[i],
      k = wallKind(w);
    if (k !== WALL.door && k !== WALL.open) return null;
    return walls.map((x, j) => (j === i ? [...x.slice(0, 4), k === WALL.door ? WALL.open : WALL.door] : x));
  }
  const setWallKind = (walls, i, kind) =>
    walls[i] ? walls.map((x, j) => (j === i ? [...x.slice(0, 4), wallKind([0, 0, 0, 0, kind])] : x)) : walls;
  // Quita de la pared w el tramo a-b (si está sobre la misma recta). Devuelve 0, 1 o 2 tramos.
  function cutWall(w, a, b, eps = 0.06) {
    const [ax, ay, bx, by] = w,
      dx = bx - ax,
      dy = by - ay,
      len = Math.hypot(dx, dy);
    if (!len) return [w];
    const off = p => Math.abs((p[0] - ax) * dy - (p[1] - ay) * dx) / len,
      along = p => ((p[0] - ax) * dx + (p[1] - ay) * dy) / (len * len);
    if (off(a) > eps || off(b) > eps) return [w];
    const lo = Math.min(along(a), along(b)),
      hi = Math.max(along(a), along(b)),
      tiny = eps / len;
    if (hi <= tiny || lo >= 1 - tiny) return [w];
    const at = t => [round2(ax + dx * t), round2(ay + dy * t)],
      out = [];
    if (lo > tiny) out.push([ax, ay, ...at(lo), wallKind(w)]);
    if (hi < 1 - tiny) out.push([...at(hi), bx, by, wallKind(w)]);
    return out;
  }
  // Agrega un tramo. Una puerta o una ventana dibujada encima de una pared la corta: la abertura queda hecha.
  function addWall(walls, seg) {
    const [x1, y1, x2, y2] = seg.map(round2),
      kind = wallKind(seg);
    if (Math.hypot(x2 - x1, y2 - y1) < 0.05) return walls;
    let out = walls;
    if (kind !== WALL.wall)
      out = walls.flatMap(w => (wallKind(w) === WALL.wall ? cutWall(w, [x1, y1], [x2, y2]) : [w]));
    return out.length >= MAX_WALLS ? out : [...out, [x1, y1, x2, y2, kind]];
  }
  // Punto donde apoyar un tramo: el extremo de una pared cercana o, con `grid`, la esquina de casilla más cercana.
  function snapWallPoint(walls, p, grid = true, radius = 0.3) {
    let best = null,
      dist = radius;
    for (const w of walls)
      for (const [x, y] of [
        [w[0], w[1]],
        [w[2], w[3]],
      ]) {
        const d = Math.hypot(x - p.x, y - p.y);
        if (d <= dist) {
          best = { x, y };
          dist = d;
        }
      }
    if (best) return best;
    return grid ? { x: Math.round(p.x), y: Math.round(p.y) } : { x: round2(p.x), y: round2(p.y) };
  }
  // Al cambiar el tamaño o el desfase de la cuadrícula de una imagen, las paredes siguen pegadas al dibujo.
  function regridWalls(walls, from, to) {
    if (from.size === to.size && from.ox === to.ox && from.oy === to.oy) return walls;
    const x = v => round2((from.ox + v * from.size - to.ox) / to.size),
      y = v => round2((from.oy + v * from.size - to.oy) / to.size);
    return walls.map(w => [x(w[0]), y(w[1]), x(w[2]), y(w[3]), wallKind(w)]);
  }
  // Primera pared que corta el recorrido de una ficha (posiciones sucesivas de su esquina), o null.
  // Se mide de centro a centro de su espacio: pasar en diagonal justo por la punta de una pared también choca.
  function wallOnPath(walls, path, span = 1) {
    if (path.length < 2) return null;
    const half = span / 2,
      pts = path.map(p => [p.x + half, p.y + half]),
      x0 = Math.min(...pts.map(p => p[0])) - 0.01,
      x1 = Math.max(...pts.map(p => p[0])) + 0.01,
      y0 = Math.min(...pts.map(p => p[1])) - 0.01,
      y1 = Math.max(...pts.map(p => p[1])) + 0.01;
    const near = walls.filter(
      w =>
        blocksMove(w) &&
        Math.max(w[0], w[2]) >= x0 &&
        Math.min(w[0], w[2]) <= x1 &&
        Math.max(w[1], w[3]) >= y0 &&
        Math.min(w[1], w[3]) <= y1,
    );
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1],
        [bx, by] = pts[i];
      if (ax === bx && ay === by) continue;
      const hit = near.find(w => crosses(ax, ay, bx, by, w[0], w[1], w[2], w[3]));
      if (hit) return hit;
    }
    return null;
  }
  // ¿El segmento p1-p2 corta al segmento q1-q2? (sin contar toques en los extremos)
  function crosses(ax, ay, bx, by, cx, cy, dx, dy) {
    const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
    if (Math.abs(d) < 1e-9) return false;
    const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d,
      u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
    return t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6;
  }
  // Bordes bloqueados entre casillas vecinas: right[i] (hacia x+1) y down[i] (hacia y+1).
  function wallEdges(g, walls = []) {
    const right = new Uint8Array(g.cols * g.rows),
      down = new Uint8Array(g.cols * g.rows);
    for (const w of walls) {
      const [x1, y1, x2, y2] = w;
      const minX = Math.max(0, Math.floor(Math.min(x1, x2) - 1)),
        maxX = Math.min(g.cols - 1, Math.ceil(Math.max(x1, x2) + 1)),
        minY = Math.max(0, Math.floor(Math.min(y1, y2) - 1)),
        maxY = Math.min(g.rows - 1, Math.ceil(Math.max(y1, y2) + 1));
      for (let y = minY; y <= maxY; y++)
        for (let x = minX; x <= maxX; x++) {
          const cx = x + 0.5,
            cy = y + 0.5,
            i = y * g.cols + x;
          if (x + 1 < g.cols && crosses(cx, cy, cx + 1, cy, x1, y1, x2, y2)) right[i] = 1;
          if (y + 1 < g.rows && crosses(cx, cy, cx, cy + 1, x1, y1, x2, y2)) down[i] = 1;
        }
    }
    return { right, down };
  }
  // «Revelar sala»: casillas conectadas desde (sx,sy) sin atravesar muros, puertas ni paredes.
  // Incluye los muros y puertas que la rodean, para que se vean los bordes de la sala.
  function room(g, terrain, walls, sx, sy, limit = 2500) {
    if (!inside(g, sx, sy)) return [];
    const t = cells(g, terrain),
      edges = wallEdges(g, walls.filter(blocksMove)),
      seen = new Uint8Array(g.cols * g.rows),
      out = [],
      queue = [[sx, sy]];
    const blocked = (x, y) => !!terrainType(at(g, t, x, y)).blocks;
    if (blocked(sx, sy)) return [[sx, sy]];
    seen[sy * g.cols + sx] = 1;
    while (queue.length && out.length < limit) {
      const [x, y] = queue.shift();
      out.push([x, y]);
      if (blocked(x, y)) continue; // borde de la sala: se ve, pero no se sigue
      const i = y * g.cols + x;
      const next = [
        [x + 1, y, !edges.right[i]],
        [x - 1, y, x > 0 && !edges.right[i - 1]],
        [x, y + 1, !edges.down[i]],
        [x, y - 1, y > 0 && !edges.down[i - g.cols]],
      ];
      for (const [nx, ny, open] of next) {
        if (!open || !inside(g, nx, ny)) continue;
        const j = ny * g.cols + nx;
        if (seen[j]) continue;
        seen[j] = 1;
        queue.push([nx, ny]);
      }
    }
    // Las esquinas de muro (vecinas en diagonal) también se ven.
    const extra = [];
    for (const [x, y] of out) {
      if (blocked(x, y)) continue;
      for (const [dx, dy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy;
        if (inside(g, nx, ny) && blocked(nx, ny) && !seen[ny * g.cols + nx]) {
          seen[ny * g.cols + nx] = 1;
          extra.push([nx, ny]);
        }
      }
    }
    return out.concat(extra);
  }

  // ---------- Movimiento y medidas ----------
  // Regla del Manual del Jugador: cada casilla, también en diagonal, son 5 pies.
  const squares = (a, b) =>
    Math.max(Math.abs(Math.round(a.x) - Math.round(b.x)), Math.abs(Math.round(a.y) - Math.round(b.y)));
  const feet = (g, a, b) => squares(a, b) * g.feet;
  // ¿Pasa por terreno difícil? (casillas atravesadas por la línea, aproximado)
  function difficultOnPath(g, terrain, a, b) {
    const t = cells(g, terrain),
      n = Math.max(1, squares(a, b));
    for (let i = 1; i <= n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n),
        y = Math.round(a.y + ((b.y - a.y) * i) / n);
      if (terrainType(at(g, t, x, y)).difficult) return true;
    }
    return false;
  }
  const snap = (v, size = 1) => (size % 2 === 1 || size < 1 ? Math.round(v) : Math.round(v - 0.5) + 0.5);
  const tokenSpan = k => (Number(k.size) === 0.5 ? 0.5 : Math.ceil(k.size || 1));
  const snapToken = (v, size = 1) => (Number(size) === 0.5 ? Math.round(v * 2) / 2 : Math.round(v));
  const headings = ['S', 'SO', 'O', 'NO', 'N', 'NE', 'E', 'SE'];
  const heading = n => ((Math.round(Number(n) || 0) % 8) + 8) % 8;
  const headingDelta = (a, b) => ((heading(b - a) + 4) % 8) - 4;
  const headingTo = (dx, dy) => (dx || dy ? heading(Math.atan2(-dx, dy) / (Math.PI / 4)) : null);
  function facingTo(from, to) {
    const offset = (tokenSpan(to) - tokenSpan(from)) / 2;
    return headingTo(to.x - from.x + offset, to.y - from.y + offset);
  }
  function footprintRect(token) {
    const span = tokenSpan(token),
      x = snapToken(token.x, span),
      y = snapToken(token.y, span);
    return { x, y, right: x + span, bottom: y + span, span };
  }
  function depthOrder(a, b) {
    const fa = footprintRect(a),
      fb = footprintRect(b);
    return fa.bottom - fb.bottom || fa.right - fb.right || String(a.id).localeCompare(String(b.id));
  }
  function inFootprint(token, x, y) {
    const f = footprintRect(token);
    return x >= f.x && x < f.right && y >= f.y && y < f.bottom;
  }
  function overlaps(a, b) {
    const m = tokenSpan(a),
      n = tokenSpan(b);
    return a.x < b.x + n && a.x + m > b.x && a.y < b.y + n && a.y + m > b.y;
  }
  function roomFor(g, terrain, token, tokens) {
    const { x, y } = token,
      endX = x + tokenSpan(token),
      endY = y + tokenSpan(token);
    if (x < 0 || y < 0 || endX > g.cols || endY > g.rows) return false;
    if (tokens.some(other => !other.away && overlaps(token, other))) return false;
    for (let yy = Math.floor(y); yy < endY; yy++)
      for (let xx = Math.floor(x); xx < endX; xx++) if (terrainType(at(g, terrain, xx, yy)).blocks) return false;
    return true;
  }

  // Casilla libre más cercana para una ficha nueva (espiral desde «near»).
  function freeSpot(g, tokens, near = { x: 0, y: 0 }, terrain = '', footprint = 1) {
    const t = cells(g, terrain);
    const span = tokenSpan({ size: footprint });
    const sx = Math.max(0, Math.min(g.cols - span, snapToken(near.x, footprint))),
      sy = Math.max(0, Math.min(g.rows - span, snapToken(near.y, footprint)));
    const cx = Math.floor(sx),
      cy = Math.floor(sy);
    const corners =
      span === 0.5
        ? [
            [0, 0],
            [0.5, 0],
            [0, 0.5],
            [0.5, 0.5],
          ]
        : [[0, 0]];
    if (span === 0.5)
      corners.sort(
        ([ax, ay], [bx, by]) => Math.hypot(cx + ax - sx, cy + ay - sy) - Math.hypot(cx + bx - sx, cy + by - sy),
      );
    if (span > Math.min(g.cols, g.rows)) return { x: cx, y: cy };
    for (let r = 0; r <= Math.max(g.cols, g.rows); r++)
      for (let dy = -r; dy <= r; dy++) {
        const edgeStep = Math.abs(dy) === r ? 1 : 2 * r;
        for (let dx = -r; dx <= r; dx += edgeStep) {
          for (const [ox, oy] of corners) {
            const x = cx + dx + ox,
              y = cy + dy + oy;
            if (roomFor(g, t, { x, y, size: footprint }, tokens)) return { x, y };
          }
        }
      }
    return { x: cx, y: cy };
  }

  // ---------- Combate en el tablero: alcance, flanqueo y ataques de oportunidad ----------
  // Una ficha ocupa casillas enteras: (x, y) es su esquina superior izquierda y size su lado (mínimo 1).
  const side = k => Math.max(1, Math.round(k.size || 1));
  const cellOrigin = (v, token) => (tokenSpan(token) < 1 ? Math.floor(v) : Math.round(v));
  // Casillas de separación entre dos fichas, de borde a borde (1 = adyacentes, también en diagonal).
  function gap(a, b) {
    const ax = cellOrigin(a.x, a),
      ay = cellOrigin(a.y, a),
      bx = cellOrigin(b.x, b),
      by = cellOrigin(b.y, b);
    const dx = Math.max(0, bx - (ax + side(a) - 1), ax - (bx + side(b) - 1)),
      dy = Math.max(0, by - (ay + side(a) - 1), ay - (by + side(b) - 1));
    return Math.max(dx, dy);
  }
  const distanceFt = (a, b, feetPerSquare = 5) => gap(a, b) * feetPerSquare;
  // ¿b está dentro del alcance de a? (alcance en pies, 5 por defecto)
  const inReach = (a, b, reach = 5, feetPerSquare = 5) => {
    const g = gap(a, b);
    return g > 0 && g * feetPerSquare <= reach;
  };
  // Flanqueo (regla opcional de la Guía del DM): atacante y aliado adyacentes al objetivo y la línea
  // entre los centros de sus espacios entra y sale por lados (o esquinas) opuestos del espacio del objetivo.
  function flanks(attacker, ally, target) {
    if (gap(attacker, target) !== 1 || gap(ally, target) !== 1) return false;
    const c = k => ({ x: cellOrigin(k.x, k) + side(k) / 2, y: cellOrigin(k.y, k) + side(k) / 2 });
    const x0 = cellOrigin(target.x, target),
      y0 = cellOrigin(target.y, target),
      x1 = x0 + side(target),
      y1 = y0 + side(target);
    const p = c(attacker),
      q = c(ally),
      dx = q.x - p.x,
      dy = q.y - p.y,
      eps = 1e-9;
    let t0 = 0,
      t1 = 1;
    for (const [pp, qq] of [
      [-dx, p.x - x0],
      [dx, x1 - p.x],
      [-dy, p.y - y0],
      [dy, y1 - p.y],
    ]) {
      if (Math.abs(pp) < eps) {
        if (qq < -eps) return false;
      } else {
        const r = qq / pp;
        if (pp < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
    }
    if (t0 >= t1 - eps) return false; // no cruza (o solo roza una esquina)
    const sides = t => {
      const x = p.x + dx * t,
        y = p.y + dy * t,
        s = new Set();
      if (Math.abs(x - x0) < 1e-6) s.add('L');
      if (Math.abs(x - x1) < 1e-6) s.add('R');
      if (Math.abs(y - y0) < 1e-6) s.add('T');
      if (Math.abs(y - y1) < 1e-6) s.add('B');
      return s;
    };
    const a = sides(t0),
      b = sides(t1);
    return (
      (a.has('L') && b.has('R')) ||
      (a.has('R') && b.has('L')) ||
      (a.has('T') && b.has('B')) ||
      (a.has('B') && b.has('T'))
    );
  }
  // Primer aliado que flanquea con el atacante (o null).
  const flankingAlly = (attacker, target, allies) =>
    allies.find(a => a.id !== attacker.id && a.id !== target.id && flanks(attacker, a, target)) || null;
  // Ataques de oportunidad: quiénes ven salir de su alcance a la ficha a lo largo de su recorrido.
  // path: posiciones sucesivas del que se mueve; others: [{ token, reach }] de los enemigos que pueden reaccionar.
  function provokers(mover, path, others, feetPerSquare = 5) {
    const out = [];
    for (const { token, reach } of others) {
      if (token.id === mover.id) continue;
      for (let i = 1; i < path.length; i++) {
        const before = { ...mover, ...path[i - 1] },
          after = { ...mover, ...path[i] };
        if (inReach(token, before, reach, feetPerSquare) && !inReach(token, after, reach, feetPerSquare)) {
          out.push({ token, at: path[i - 1] });
          break;
        }
      }
    }
    return out;
  }
  // Recorrido casilla por casilla entre dos puntos (para completar arrastres rápidos).
  function steps(a, b, step = 1) {
    if (step === 0.5)
      return steps({ x: a.x * 2, y: a.y * 2 }, { x: b.x * 2, y: b.y * 2 }).map(({ x, y }) => ({ x: x / 2, y: y / 2 }));
    const out = [{ x: Math.round(a.x), y: Math.round(a.y) }],
      n = Math.max(Math.abs(Math.round(b.x) - Math.round(a.x)), Math.abs(Math.round(b.y) - Math.round(a.y)));
    for (let i = 1; i <= n; i++)
      out.push({ x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) });
    return out;
  }
  // Pies que cuesta un recorrido casilla por casilla: el terreno difícil cuesta el doble.
  function pathCost(g, terrain, path, span = 1) {
    const t = cells(g, terrain || '');
    let ft = 0;
    for (let i = 1; i < path.length; i++) {
      const { x, y, right, bottom } = footprintRect({ ...path[i], size: span });
      let difficult = false;
      for (let yy = Math.floor(y); yy < bottom; yy++)
        for (let xx = Math.floor(x); xx < right; xx++) difficult ||= terrainType(at(g, t, xx, yy)).difficult;
      ft += g.feet * Math.min(1, span) * (difficult ? 2 : 1);
    }
    return ft;
  }
  // Movimiento del turno: puntos donde la ficha se detuvo (con los pies gastados hasta ahí).
  // Volver a un punto anterior devuelve el movimiento (sirve para corregir un arrastre).
  function moveTo(g, terrain, pts, to, budget, span = 1) {
    const back = pts.findIndex(p => p.x === to.x && p.y === to.y);
    if (back >= 0) return { ok: true, pts: pts.slice(0, back + 1), used: pts[back].ft, cost: 0 };
    const last = pts[pts.length - 1],
      cost = pathCost(g, terrain, steps(last, to, Math.min(1, span)), span),
      used = last.ft + cost;
    if (used > budget) return { ok: false, pts, used: last.ft, cost, left: budget - last.ft };
    return { ok: true, pts: [...pts, { x: to.x, y: to.y, ft: used }], used, cost };
  }
  // Alcance de un monstruo según sus acciones («Alcance 10 pies» / «reach 10 ft.»). 5 si no dice.
  function reachFromText(texts) {
    let best = 5;
    for (const t of texts) {
      for (const m of String(t || '').matchAll(/(?:alcance|reach)\s*(\d+)\s*(?:pies|ft)/gi))
        best = Math.max(best, Number(m[1]));
    }
    return best;
  }

  // ---------- Fichas ----------
  const PALETTE = ['#e0be80', '#83c8bd', '#b39ddb', '#90caf9', '#a5d6a7', '#ffcc80', '#f48fb1', '#80deea'];
  function initials(name) {
    const words = String(name || '?')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return '?';
    const n = (words.at(-1).match(/^\d+$/) || [''])[0]; // «Goblin 3» → «G3»
    return ((words[0][0] || '?') + (n || (words[1]?.[0] ?? ''))).toUpperCase().slice(0, 3);
  }
  function colorFor(id, kind) {
    if (kind === 'monster') return '#d9534f';
    if (kind === 'object') return '#9e9e9e';
    let h = 0;
    for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }
  // Tamaño en casillas a partir del tamaño de la criatura.
  const SIZE = { Diminuto: 0.5, Pequeño: 1, Mediano: 1, Grande: 2, Enorme: 3, Gargantuesco: 4 };
  const sizeFor = s =>
    SIZE[s] ||
    (/tiny|diminut/i.test(s)
      ? 0.5
      : /large|grande/i.test(s)
        ? 2
        : /huge|enorme/i.test(s)
          ? 3
          : /garg/i.test(s)
            ? 4
            : 1);
  const RACE_MIGRATION_MSG =
    'Aplicá la migración 034_race_miniatures.sql en Supabase para que los jugadores vean la figura de la raza.';
  const PROP_MIGRATION_MSG =
    'Aplicá la migración 036_object_props.sql en Supabase para guardar la apariencia de los objetos.';
  const isRaceModel = model => typeof model === 'string' && model.startsWith('race-');
  const isPropModel = model => typeof model === 'string' && model.startsWith('prop:');
  const propModelId = model => (isPropModel(model) ? model.slice(5) || null : null);
  const isRaceModelCheckError = err => {
    const msg = String(err?.message || '');
    return (
      /map_tokens_creature_model_allowed/i.test(msg) || (/creature_model/i.test(msg) && /check constraint/i.test(msg))
    );
  };
  let raceMigrationWarned = false;
  function warnRaceMigration(show) {
    if (raceMigrationWarned) return false;
    raceMigrationWarned = true;
    show?.(RACE_MIGRATION_MSG);
    return true;
  }
  // La figura de la raza viaja en el stage de la ficha (fig1:…). Las fichas de un encuentro preparado ya usan el
  // stage para el encuentro, así que esas piden `raceModel` y la llevan como creature_model race-<clave> (034).
  function blockTokenAppearance(block, { raceModel = false } = {}) {
    const size = sizeFor(block.size);
    if (block.mini?.race) {
      const key = raceModel && block.race ? root.Miniatures?.raceKey?.({ raceId: block.race }) || null : null;
      return { size, creature_model: key ? 'race-' + key : null, model_form: null };
    }
    return {
      size,
      creature_model: block.mini?.model || null,
      model_form: block.mini?.form ?? null,
    };
  }
  // Separa la party y los PNJ guardados de la mesa en tres listas ordenadas.
  function boardRoster(party) {
    const byName = (a, b) => String(a?.name || '').localeCompare(String(b?.name || ''), 'es');
    const characters = [...(party?.characters || [])].sort(byName);
    return {
      pcs: characters.filter(c => c.data?.friendlyNpc !== true),
      allies: characters.filter(c => c.data?.friendlyNpc === true),
      enemies: [...(party?.enemyNpcs || [])].filter(c => c.data?.combatSheet?.temp !== true).sort(byName),
    };
  }
  function characterTokenSpec(row, spot, combatant = null) {
    const data = row.data;
    const C = root.CreatureMiniatures;
    const appearance = data?.friendlyNpc || data?.enemyNpc ? C?.sheetChoice(data) : null;
    const blockSize = data?.block?.size && !data.creatureModel ? sizeFor(data.block.size) : undefined;
    const creature = appearance && C.selection(row.name, appearance.model, appearance.form, blockSize);
    const size = blockSize ?? C?.footprints[creature?.size];
    const form = appearance?.form ?? creature?.age ?? creature?.variant;
    const mini = {
      ...(appearance && { creature_model: appearance.model }),
      ...((appearance || form != null) && { model_form: form ?? null }),
      ...(size && { size }),
    };
    if (row?.data?.enemyNpc === true) {
      return {
        kind: 'monster',
        ...(row.data.block ? blockTokenAppearance(row.data.block) : {}),
        character_id: row.id,
        combatant_id: combatant?.id || null,
        name: row.name,
        stage: 'placed',
        hidden: combatant ? !!combatant.hidden : true,
        ...mini,
        x: spot.x,
        y: spot.y,
      };
    }
    return {
      kind: appearance ? 'npc' : 'pc',
      character_id: row.id,
      name: row.name,
      hidden: false,
      ...mini,
      x: spot.x,
      y: spot.y,
    };
  }

  // ---------- Importar mapas de Dungeondraft / Dungeon Alchemist (Universal VTT: .dd2vtt / .uvtt) ----------
  function parseUVTT(json) {
    const d = typeof json === 'string' ? JSON.parse(json) : json;
    const r = d?.resolution;
    if (!r?.map_size || !r.pixels_per_grid || !d.image)
      throw Error('El archivo no es un mapa Universal VTT (.dd2vtt / .uvtt) válido.');
    const ox = Number(r.map_origin?.x) || 0,
      oy = Number(r.map_origin?.y) || 0;
    const pt = p => [Number(p.x) - ox, Number(p.y) - oy];
    const walls = [];
    const add = (line, door = 0) => {
      for (let i = 1; i < line.length; i++) walls.push([...pt(line[i - 1]), ...pt(line[i]), door].map(round2));
    };
    for (const line of [...(d.line_of_sight || []), ...(d.objects_line_of_sight || [])]) add(line || []);
    for (const portal of d.portals || [])
      if (portal.bounds?.length >= 2) add(portal.bounds, portal.closed === false ? WALL.open : WALL.door);
    // Luces del archivo: posición y radio en casillas (5 pies cada una).
    const lights = (Array.isArray(d.lights) ? d.lights : [])
      .map(l => [...pt(l?.position || {}), Math.round((Number(l?.range) || 0) * 5)])
      .filter(([x, y, ft]) => Number.isFinite(x) && Number.isFinite(y) && ft > 0);
    const grid = normGrid({ cols: r.map_size.x, rows: r.map_size.y, size: r.pixels_per_grid, ox: 0, oy: 0 });
    return {
      grid,
      image: 'data:image/png;base64,' + String(d.image).replace(/^data:[^,]*,/, ''),
      walls: walls.slice(0, 4000),
      lights: normLights(grid, lights),
    };
  }
  const round2 = n => Math.round(n * 100) / 100;

  // Cuántas casillas entran en una imagen, dado el tamaño de la casilla en píxeles.
  function gridForImage(width, height, size, ox = 0, oy = 0) {
    return normGrid({
      cols: Math.max(1, Math.round((width - ox) / size)),
      rows: Math.max(1, Math.round((height - oy) / size)),
      size,
      ox,
      oy,
    });
  }

  const api = {
    MAX_SIDE,
    WEATHER,
    TERRAIN,
    terrainType,
    wallDoorKey,
    doorOverlap,
    doorGroup,
    doorState,
    setDoorState,
    normLock,
    normLocks,
    doorTerrain,
    carries,
    hasThievesTools,
    thievesBonus,
    resolveLock,
    normGrid,
    inside,
    cells,
    paint,
    at,
    rect,
    brush,
    outline,
    fogBits,
    fogEncode,
    isRevealed,
    setFog,
    fogAll,
    countRevealed,
    crosses,
    wallEdges,
    room,
    WALL,
    WALL_KINDS,
    MAX_WALLS,
    wallKind,
    isWallDoor,
    blocksSight,
    blocksMove,
    normWalls,
    wallDistance,
    nearestWall,
    toggleWallDoor,
    setWallKind,
    cutWall,
    addWall,
    snapWallPoint,
    regridWalls,
    wallOnPath,
    squares,
    feet,
    difficultOnPath,
    snap,
    snapToken,
    headings,
    heading,
    headingDelta,
    headingTo,
    facingTo,
    tokenSpan,
    footprintRect,
    depthOrder,
    inFootprint,
    cellOrigin,
    overlaps,
    roomFor,
    freeSpot,
    initials,
    colorFor,
    sizeFor,
    boardRoster,
    characterTokenSpec,
    blockTokenAppearance,
    RACE_MIGRATION_MSG,
    PROP_MIGRATION_MSG,
    isRaceModel,
    isPropModel,
    propModelId,
    isRaceModelCheckError,
    warnRaceMigration,
    parseUVTT,
    gridForImage,
    gap,
    distanceFt,
    inReach,
    flanks,
    flankingAlly,
    provokers,
    steps,
    reachFromText,
    pathCost,
    moveTo,
  };
  // ---------- Áreas de efecto ----------
  // Plantilla: { kind: 'circle' | 'cone' | 'line' | 'cube', x, y (origen, en casillas), dir (radianes), feet, width (pies, líneas) }.
  // Devuelve las casillas cuyo centro queda dentro. El cono mide tan ancho como largo (53° de apertura).
  const SHAPES = { circle: 'Esfera o radio', cone: 'Cono', line: 'Línea', cube: 'Cubo' };
  const CONE_HALF = Math.atan(0.5);
  function centeredCube(g, t) {
    const offset = Math.round(t.feet / g.feet) % 2 ? 0.5 : 0;
    const snap = (v, limit) => Math.max(offset, Math.min(limit - offset, Math.round(v - offset) + offset));
    return { ...t, x: snap(t.x, g.cols), y: snap(t.y, g.rows), dir: 0, centered: true };
  }
  function templateCells(g, t) {
    const len = Math.max(0, t.feet / g.feet),
      out = [];
    if (!len) return out;
    const cos = Math.cos(t.dir || 0),
      sin = Math.sin(t.dir || 0),
      half = Math.max(g.feet, t.width || g.feet) / g.feet / 2,
      x0 = Math.max(0, Math.floor(t.x - len - 1)),
      x1 = Math.min(g.cols - 1, Math.ceil(t.x + len + 1)),
      y0 = Math.max(0, Math.floor(t.y - len - 1)),
      y1 = Math.min(g.rows - 1, Math.ceil(t.y + len + 1)),
      cubeStart = t.centered ? -len / 2 : 0,
      eps = 1e-6;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - t.x,
          dy = y + 0.5 - t.y,
          along = dx * cos + dy * sin, // distancia a lo largo de la dirección
          side = Math.abs(-dx * sin + dy * cos), // distancia hacia el costado
          dist = Math.hypot(dx, dy);
        let hit = false;
        if (t.kind === 'circle') hit = dist <= len + eps;
        else if (t.kind === 'cone') hit = along > eps && dist <= len + eps && side <= along * Math.tan(CONE_HALF) + eps;
        else if (t.kind === 'line') hit = along > -eps && along <= len + eps && side <= half + eps;
        else if (t.kind === 'cube')
          hit = along > cubeStart - eps && along <= cubeStart + len + eps && side <= len / 2 + eps;
        if (hit) out.push([x, y]);
      }
    return out;
  }
  // Contorno de la plantilla, en casillas, para dibujarla.
  function templateOutline(g, t) {
    const len = t.feet / g.feet,
      cos = Math.cos(t.dir || 0),
      sin = Math.sin(t.dir || 0),
      at = (a, s) => [t.x + a * cos - s * sin, t.y + a * sin + s * cos];
    if (t.kind === 'circle')
      return Array.from({ length: 48 }, (_, i) => [
        t.x + len * Math.cos((i * Math.PI) / 24),
        t.y + len * Math.sin((i * Math.PI) / 24),
      ]);
    if (t.kind === 'cone') {
      const pts = [[t.x, t.y]];
      for (let i = 0; i <= 12; i++) {
        const a = (t.dir || 0) - CONE_HALF + (i * 2 * CONE_HALF) / 12;
        pts.push([t.x + len * Math.cos(a), t.y + len * Math.sin(a)]);
      }
      return pts;
    }
    const half = t.kind === 'cube' ? len / 2 : Math.max(g.feet, t.width || g.feet) / g.feet / 2;
    const start = t.kind === 'cube' && t.centered ? -half : 0;
    return [at(start, -half), at(start + len, -half), at(start + len, half), at(start, half)];
  }
  // Fichas tocadas por la plantilla (alguna de sus casillas cae dentro).
  function templateHits(g, t, tokens) {
    const set = new Set(templateCells(g, t).map(([x, y]) => x + ',' + y));
    return tokens.filter(k => {
      const f = footprintRect(k);
      for (let y = Math.floor(f.y); y < f.bottom; y++)
        for (let x = Math.floor(f.x); x < f.right; x++) if (set.has(x + ',' + y)) return true;
      return false;
    });
  }

  // ---------- Línea de visión ----------
  // Segmentos que tapan la vista: paredes importadas y los bordes de las casillas de muro, roca o puerta.
  function sightBlockers(g, terrain = '', walls = []) {
    const segs = walls.filter(blocksSight).map(w => [w[0], w[1], w[2], w[3]]);
    const solid = (x, y) => inside(g, x, y) && !!terrainType(terrain[y * g.cols + x] || '.').blocks;
    // Bordes entre una casilla sólida y una abierta, unidos en tramos largos (menos segmentos que recorrer).
    for (let y = 0; y <= g.rows; y++) {
      let start = -1;
      for (let x = 0; x <= g.cols; x++) {
        const edge = x < g.cols && solid(x, y - 1) !== solid(x, y);
        if (edge && start < 0) start = x;
        if (!edge && start >= 0) {
          segs.push([start, y, x, y]);
          start = -1;
        }
      }
    }
    for (let x = 0; x <= g.cols; x++) {
      let start = -1;
      for (let y = 0; y <= g.rows; y++) {
        const edge = y < g.rows && solid(x - 1, y) !== solid(x, y);
        if (edge && start < 0) start = y;
        if (!edge && start >= 0) {
          segs.push([x, start, x, y]);
          start = -1;
        }
      }
    }
    return segs;
  }
  // ---------- Polígono de visión ----------
  // Lo que se ve desde (ox, oy) dentro de la caja { x0, y0, x1, y1 }, con los segmentos que tapan:
  // rayos hacia cada extremo (y apenas a los costados), cortados en la primera pared. Devuelve [[x, y], …] en orden.
  function clipSegment(s, b) {
    let [ax, ay, bx, by] = s,
      t0 = 0,
      t1 = 1;
    const dx = bx - ax,
      dy = by - ay;
    for (const [p, q] of [
      [-dx, ax - b.x0],
      [dx, b.x1 - ax],
      [-dy, ay - b.y0],
      [dy, b.y1 - ay],
    ]) {
      if (Math.abs(p) < 1e-12) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
        if (t0 > t1) return null;
      }
    }
    return [ax + dx * t0, ay + dy * t0, ax + dx * t1, ay + dy * t1];
  }
  function visibilityPolygon(ox, oy, segs, box) {
    const b = { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 };
    if (!(b.x1 > b.x0 && b.y1 > b.y0)) return [];
    const list = [];
    for (const s of segs) {
      const c = clipSegment(s, b);
      if (c && (c[0] !== c[2] || c[1] !== c[3])) list.push(c);
    }
    list.push([b.x0, b.y0, b.x1, b.y0], [b.x1, b.y0, b.x1, b.y1], [b.x1, b.y1, b.x0, b.y1], [b.x0, b.y1, b.x0, b.y0]);
    // Cubetas: cada rayo recorre solo las cercanas, en orden, hasta chocar.
    const size = Math.max(1, Math.max(b.x1 - b.x0, b.y1 - b.y0) / 48),
      nx = Math.max(1, Math.ceil((b.x1 - b.x0) / size)),
      ny = Math.max(1, Math.ceil((b.y1 - b.y0) / size)),
      buckets = Array.from({ length: nx * ny }, () => []);
    const col = x => Math.max(0, Math.min(nx - 1, Math.floor((x - b.x0) / size))),
      row = y => Math.max(0, Math.min(ny - 1, Math.floor((y - b.y0) / size)));
    list.forEach((s, i) => {
      for (let y = row(Math.min(s[1], s[3])); y <= row(Math.max(s[1], s[3])); y++)
        for (let x = col(Math.min(s[0], s[2])); x <= col(Math.max(s[0], s[2])); x++) buckets[y * nx + x].push(i);
    });
    const stamp = new Int32Array(list.length).fill(-1);
    let ray = 0;
    function cast(dx, dy) {
      ray++;
      let best = Infinity,
        cx = col(ox),
        cy = row(oy);
      const stepX = dx > 0 ? 1 : -1,
        stepY = dy > 0 ? 1 : -1,
        nextX = Math.abs(dx) < 1e-12 ? Infinity : (b.x0 + (cx + (dx > 0 ? 1 : 0)) * size - ox) / dx,
        nextY = Math.abs(dy) < 1e-12 ? Infinity : (b.y0 + (cy + (dy > 0 ? 1 : 0)) * size - oy) / dy,
        stepTX = Math.abs(dx) < 1e-12 ? Infinity : size / Math.abs(dx),
        stepTY = Math.abs(dy) < 1e-12 ? Infinity : size / Math.abs(dy);
      let tx = nextX,
        ty = nextY;
      for (;;) {
        for (const i of buckets[cy * nx + cx]) {
          if (stamp[i] === ray) continue;
          stamp[i] = ray;
          const [ax, ay, bx, by] = list[i],
            sx = bx - ax,
            sy = by - ay,
            den = dx * sy - dy * sx;
          if (Math.abs(den) < 1e-12) continue;
          const t = ((ax - ox) * sy - (ay - oy) * sx) / den,
            u = ((ax - ox) * dy - (ay - oy) * dx) / den;
          if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) best = t;
        }
        const exit = Math.min(tx, ty);
        if (best <= exit) break;
        if (tx < ty) {
          cx += stepX;
          tx += stepTX;
        } else {
          cy += stepY;
          ty += stepTY;
        }
        if (cx < 0 || cy < 0 || cx >= nx || cy >= ny) break;
      }
      return Number.isFinite(best) ? best : 0;
    }
    const angles = [];
    for (const s of list)
      for (const [x, y] of [
        [s[0], s[1]],
        [s[2], s[3]],
      ]) {
        const a = Math.atan2(y - oy, x - ox);
        angles.push(a - 1e-4, a, a + 1e-4);
      }
    angles.sort((p, q) => p - q);
    const out = [];
    let last = NaN;
    for (const a of angles) {
      if (a - last < 1e-7) continue;
      last = a;
      const dx = Math.cos(a),
        dy = Math.sin(a),
        t = cast(dx, dy);
      out.push([ox + dx * t, oy + dy * t]);
    }
    return out;
  }
  // ¿El punto (x, y) cae dentro del polígono? (para pruebas y para decidir qué se dibuja)
  function inPolygon(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i],
        [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  // Casillas visibles desde los observadores [{ x, y (centro, en casillas), range (casillas; Infinity = sin límite) }].
  // Un muro se ve (su cara), pero no lo que hay detrás.
  // A cloud can obscure both its contents and anything viewed through it.
  function cloudBlocks(from, to, clouds) {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = dx * dx + dy * dy;
    return clouds.some(({ x, y, r }) => {
      const at = length ? Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / length)) : 0;
      return Math.hypot(from.x + dx * at - x, from.y + dy * at - y) < r;
    });
  }
  // Con nubes de conjuro (que no son segmentos), casilla por casilla con rayos; si no, con polígonos y caché.
  function visibleCells(g, terrain, walls, viewers, clouds = [], context = null) {
    if (clouds.length) return rayCells(g, terrain, walls, viewers, clouds);
    const c = context || sightContext(g, terrain, walls),
      out = new Uint8Array(g.cols * g.rows);
    for (const v of viewers) orInto(out, c.visible(v.x, v.y, v.range));
    return out;
  }
  const orInto = (out, src) => {
    for (let i = 0; i < out.length; i++) if (src[i]) out[i] = 1;
    return out;
  };
  // ---------- Visión precalculada de un mapa ----------
  // Guarda los segmentos que tapan y, por cada fuente (un personaje, una luz) y alcance, su polígono y las casillas
  // que ve. Al moverse una ficha solo se recalcula esa: las demás salen de la caché.
  // previous (opcional): el contexto anterior del mismo mapa. Si cambiaron pocas paredes (una puerta que se abre),
  // se conservan los polígonos que no llegan a ninguna de ellas.
  function sightContext(g, terrain = '', walls = [], previous = null) {
    const n = g.cols * g.rows,
      t = cells(g, terrain),
      segs = sightBlockers(g, t, walls),
      solid = new Uint8Array(n),
      solidRows = new Uint8Array(g.rows);
    for (let i = 0; i < n; i++)
      if (terrainType(t[i]).blocks) {
        solid[i] = 1;
        solidRows[Math.floor(i / g.cols)] = 1;
      }
    const polys = new Map(), // clave → { poly, box: [x0, y0, x1, y1] }
      rasters = new Map(); // clave → { out, poly: clave del polígono }
    const keyOf = (x, y, r) => `${x},${y},${Number.isFinite(r) ? r : 'all'}`;
    if (previous && previous.grid.cols === g.cols && previous.grid.rows === g.rows) {
      const segKey = q => q.map(v => Math.round(v * 100)).join(','),
        before = new Set(previous.segs.map(segKey)),
        after = new Set(segs.map(segKey)),
        changed = [...previous.segs.filter(q => !after.has(segKey(q))), ...segs.filter(q => !before.has(segKey(q)))];
      if (changed.length <= 200) {
        const touches = b =>
          changed.some(
            q =>
              Math.max(q[0], q[2]) >= b[0] - 0.05 &&
              Math.min(q[0], q[2]) <= b[2] + 0.05 &&
              Math.max(q[1], q[3]) >= b[1] - 0.05 &&
              Math.min(q[1], q[3]) <= b[3] + 0.05,
          );
        for (const [key, entry] of previous.polys) if (!touches(entry.box)) polys.set(key, entry);
        for (const [key, entry] of previous.rasters) if (polys.has(entry.poly)) rasters.set(key, entry);
      }
    }
    // Polígono hasta el alcance (con una casilla de margen); sin alcance, todo el mapa.
    function polygon(x, y, range = Infinity) {
      const key = keyOf(x, y, range);
      let entry = polys.get(key);
      if (!entry) {
        if (polys.size > 400) {
          polys.clear();
          rasters.clear();
        }
        const r = Number.isFinite(range) ? range + 1 : Infinity;
        const poly = visibilityPolygon(x, y, segs, {
          x0: Math.max(0, x - r),
          y0: Math.max(0, y - r),
          x1: Math.min(g.cols, x + r),
          y1: Math.min(g.rows, y + r),
        });
        const box = [Infinity, Infinity, -Infinity, -Infinity];
        for (const [px, py] of poly) {
          box[0] = Math.min(box[0], px);
          box[1] = Math.min(box[1], py);
          box[2] = Math.max(box[2], px);
          box[3] = Math.max(box[3], py);
        }
        polys.set(key, (entry = { poly, box }));
      }
      return entry.poly;
    }
    // Casillas que se ven desde (x, y) hasta `range`, usando el polígono de alcance `box` (el de todo el mapa para
    // los personajes, que lo necesitan igual para ver luces lejanas). Misma regla que con rayos: una casilla abierta
    // se ve si se ve su centro; un muro, si se ve alguna de sus caras.
    function visible(x, y, range = Infinity, box = range) {
      const key = keyOf(x, y, range) + '|' + (Number.isFinite(box) ? box : 'all'),
        cached = rasters.get(key);
      if (cached) return cached.out;
      if (rasters.size > 400) rasters.clear();
      const out = new Uint8Array(n);
      rasters.set(key, { out, poly: keyOf(x, y, box) });
      if (range < 0) return out;
      const poly = polygon(x, y, box),
        r = Number.isFinite(range) ? range : Infinity,
        y0 = Math.max(0, Number.isFinite(r) ? Math.floor(y - r - 1) : 0),
        y1 = Math.min(g.rows - 1, Number.isFinite(r) ? Math.ceil(y + r + 1) : g.rows - 1);
      if (poly.length < 3) return out;
      // Cruces del borde del polígono con cada línea horizontal pedida.
      const lines = [];
      for (let yy = y0; yy <= y1; yy++) {
        lines.push(yy + 0.5);
        if (solidRows[yy]) lines.push(yy - 0.01, yy + 1.01);
      }
      const hits = new Map(lines.map(l => [l, []]));
      const sorted = [...lines].sort((a, b) => a - b);
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ax, ay] = poly[j],
          [bx, by] = poly[i];
        if (ay === by) continue;
        const lo = Math.min(ay, by),
          hi = Math.max(ay, by);
        // Primera línea >= lo (búsqueda binaria) y todas las que caen en [lo, hi).
        let a = 0,
          b = sorted.length;
        while (a < b) {
          const m = (a + b) >> 1;
          if (sorted[m] < lo) a = m + 1;
          else b = m;
        }
        for (let k = a; k < sorted.length && sorted[k] < hi; k++) {
          const sy = sorted[k];
          hits.get(sy).push(ax + ((sy - ay) * (bx - ax)) / (by - ay));
        }
      }
      for (const list of hits.values()) list.sort((p, q) => p - q);
      const inside = (sy, px) => {
        const list = hits.get(sy);
        let a = 0,
          b = list.length;
        while (a < b) {
          const m = (a + b) >> 1;
          if (list[m] < px) a = m + 1;
          else b = m;
        }
        return (a & 1) === 1;
      };
      const reach = r + 0.5;
      for (let yy = y0; yy <= y1; yy++) {
        const cy = yy + 0.5,
          dy = cy - y,
          span = Number.isFinite(reach) ? Math.sqrt(Math.max(0, reach * reach - dy * dy)) : Infinity;
        if (Math.abs(dy) > reach) continue;
        const x0 = Math.max(0, Math.floor(x - span - 0.5)),
          x1 = Math.min(g.cols - 1, Math.ceil(x + span));
        for (let xx = x0; xx <= x1; xx++) {
          const cx = xx + 0.5,
            i = yy * g.cols + xx;
          if (Math.hypot(cx - x, dy) > reach) continue;
          if (!solid[i]) {
            if (inside(cy, cx)) out[i] = 1;
          } else if (inside(cy, xx - 0.01) || inside(cy, xx + 1.01) || inside(yy - 0.01, cx) || inside(yy + 1.01, cx))
            out[i] = 1;
        }
      }
      return out;
    }
    return { grid: g, terrain, walls, segs, polys, rasters, polygon, visible };
  }
  function rayCells(g, terrain, walls, viewers, clouds = []) {
    const vis = new Uint8Array(g.cols * g.rows),
      segs = sightBlockers(g, terrain, walls);
    for (const v of viewers) {
      const r = Number.isFinite(v.range) ? v.range : Math.max(g.cols, g.rows) * 2,
        x0 = Math.max(0, Math.floor(v.x - r)),
        x1 = Math.min(g.cols - 1, Math.ceil(v.x + r)),
        y0 = Math.max(0, Math.floor(v.y - r)),
        y1 = Math.min(g.rows - 1, Math.ceil(v.y + r));
      // Solo los segmentos cercanos al observador.
      const near = segs.filter(
        s =>
          Math.max(s[0], s[2]) >= x0 - 1 &&
          Math.min(s[0], s[2]) <= x1 + 2 &&
          Math.max(s[1], s[3]) >= y0 - 1 &&
          Math.min(s[1], s[3]) <= y1 + 2,
      );
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = y * g.cols + x;
          if (vis[i]) continue;
          const cx = x + 0.5,
            cy = y + 0.5;
          if (Math.hypot(cx - v.x, cy - v.y) > r + 0.5) continue;
          // Una casilla abierta se ve si se ve su centro; un muro, si se ve alguna de sus caras.
          const targets = terrainType(terrain[i] || '.').blocks
            ? [
                [cx - 0.51, cy],
                [cx + 0.51, cy],
                [cx, cy - 0.51],
                [cx, cy + 0.51],
              ]
            : [[cx, cy]];
          let blocked = true;
          for (const [tx, ty] of targets) {
            if (clouds.length && cloudBlocks(v, { x: tx, y: ty }, clouds)) continue;
            let hit = false;
            for (const s of near)
              if (crosses(v.x, v.y, tx, ty, s[0], s[1], s[2], s[3])) {
                hit = true;
                break;
              }
            if (!hit) {
              blocked = false;
              break;
            }
          }
          if (!blocked) vis[i] = 1;
        }
    }
    return vis;
  }
  // ---------- Fuentes de luz ----------
  // Una ficha ilumina si su campo `stage` dice «light:<pies>» (antorcha 40, farol 60…).
  const LIGHTS = [
    ['candle', 'Vela', 10, '🕯️'],
    ['torch', 'Antorcha', 40, '🔥'],
    ['lantern', 'Farol', 60, '🏮'],
    ['campfire', 'Fogata', 40, '🔥'],
    ['spell', 'Conjuro de luz', 40, '✨'],
    ['daylight', 'Luz del día', 120, '☀️'],
  ];
  function lightFeet(stage) {
    const m = /^light:(\d{1,3})$/.exec(String(stage || ''));
    return m ? Math.max(0, Math.min(300, Number(m[1]))) : 0;
  }
  // Luces fijas del mapa (invisibles: lámparas del dibujo, luces importadas): [[x, y, pies], …].
  const MAX_FIXED_LIGHTS = 200;
  function normLights(g, raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const l of raw) {
      if (!Array.isArray(l)) continue;
      const [x, y, ft] = l.map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > g.cols || y > g.rows) continue;
      const feet = Math.max(5, Math.min(300, Math.round((Number.isFinite(ft) ? ft : 0) / 5) * 5));
      out.push([round2(x), round2(y), feet]);
      if (out.length >= MAX_FIXED_LIGHTS) break;
    }
    return out;
  }
  // Luz de los monstruos (la lleva el mapa, porque las fichas de criaturas usan su propio campo): { idDeFicha: pies }.
  function normTokenLights(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [id, ft] of Object.entries(raw).slice(0, 500)) {
      const feet = Math.round(Number(ft));
      if (/^[\w-]{1,64}$/.test(id) && feet > 0 && feet <= 300) out[id] = feet;
    }
    return out;
  }
  // Zonas de luz pintadas, una letra por casilla: «b» bien iluminada, «d» penumbra, «n» oscura, «.» como el mapa.
  const AMBIENT = [
    ['b', 'Iluminada', 2],
    ['d', 'Penumbra', 1],
    ['n', 'Oscura', 0],
  ];
  const ambientCells = (g, s) => cells(g, String(s || '').replace(/[^.bdn]/g, '.'));
  // ¿La zona pintada cambia algo? En un mapa iluminado, solo la penumbra y la oscuridad; a oscuras, cualquier zona.
  const ambientMatters = (s, dark) => (dark ? /[bdn]/ : /[dn]/).test(s || '');
  function ambientLevels(g, s, dark) {
    const t = ambientCells(g, s),
      base = dark ? 0 : 2,
      out = new Uint8Array(g.cols * g.rows);
    for (let i = 0; i < out.length; i++) out[i] = t[i] === 'b' ? 2 : t[i] === 'd' ? 1 : t[i] === 'n' ? 0 : base;
    return out;
  }
  // Luz en un mapa a oscuras, casilla por casilla: 0 no se ve, 1 penumbra, 2 bien iluminada.
  // viewers: [{ x, y, range }] con range = visión en la oscuridad (casillas); lights: [{ x, y, bright, dim }].
  // Se ve lo que alguna luz alumbra y el observador tiene a la vista (por lejos que esté), y lo que está
  // al alcance de su visión en la oscuridad: la oscuridad como penumbra y la penumbra como luz brillante.
  // ambient (opcional): la luz que ya tiene cada casilla (zonas pintadas), 0 a 2.
  // context (opcional): un sightContext del mismo mapa, para no recalcular lo que no se movió.
  function sightLevels(g, terrain, walls, viewers, lights, clouds = [], ambient = null, context = null) {
    const n = g.cols * g.rows,
      out = new Uint8Array(n);
    if (!viewers.length) return out;
    const needFar = lights.length || ambient?.some(Boolean);
    let dark, far, dim, bright;
    if (clouds.length) {
      dark = rayCells(g, terrain, walls, viewers, clouds);
      far = needFar
        ? rayCells(
            g,
            terrain,
            walls,
            viewers.map(v => ({ ...v, range: Infinity })),
            clouds,
          )
        : null;
      dim = lights.length
        ? rayCells(
            g,
            terrain,
            walls,
            lights.map(l => ({ x: l.x, y: l.y, range: l.dim })),
          )
        : null;
      bright = lights.some(l => l.bright > 0)
        ? rayCells(
            g,
            terrain,
            walls,
            lights.filter(l => l.bright > 0).map(l => ({ x: l.x, y: l.y, range: l.bright })),
          )
        : null;
    } else {
      // Los personajes usan el polígono de todo el mapa; las luces, el de su alcance.
      const c = context || sightContext(g, terrain, walls);
      dark = new Uint8Array(n);
      for (const v of viewers) orInto(dark, c.visible(v.x, v.y, v.range, Infinity));
      far = needFar ? new Uint8Array(n) : null;
      if (far) for (const v of viewers) orInto(far, c.visible(v.x, v.y, Infinity));
      dim = lights.length ? new Uint8Array(n) : null;
      bright = lights.some(l => l.bright > 0) ? new Uint8Array(n) : null;
      for (const l of lights) {
        orInto(dim, c.visible(l.x, l.y, l.dim));
        if (l.bright > 0) orInto(bright, c.visible(l.x, l.y, l.bright, l.dim));
      }
    }
    for (let i = 0; i < n; i++) {
      const lit = Math.max(dim?.[i] ? (bright?.[i] ? 2 : 1) : 0, ambient?.[i] || 0);
      let level = far?.[i] ? lit : 0;
      if (dark[i]) level = Math.max(level, lit ? 2 : 1);
      out[i] = level;
    }
    return out;
  }
  // Lo que se ve en un mapa a oscuras (0/1). Las luces [{ x, y, range }] alumbran la mitad de su radio con luz
  // brillante y el resto con penumbra, como una antorcha (20 + 20 pies).
  function sight(g, terrain, walls, viewers, lights, clouds = []) {
    if (!lights.length) return visibleCells(g, terrain, walls, viewers, clouds);
    const levels = sightLevels(
      g,
      terrain,
      walls,
      viewers,
      lights.map(l => ({ x: l.x, y: l.y, dim: l.range, bright: l.range / 2 })),
      clouds,
    );
    return levels.map(v => (v ? 1 : 0));
  }
  // Casillas visibles que todavía están cubiertas por la niebla manual (paredes, puertas cerradas y luz).
  function fogRevealCells(
    g,
    terrain,
    walls,
    viewers,
    { dark = false, lights = [], clouds = [], ambient = null, context = null, fog = null } = {},
  ) {
    if (!viewers?.length) return [];
    const seen = dark
      ? sightLevels(g, terrain, walls, viewers, lights, clouds, ambient, context)
      : visibleCells(g, terrain, walls, viewers, clouds, context);
    const out = [];
    for (let y = 0; y < g.rows; y++)
      for (let x = 0; x < g.cols; x++) {
        if (!seen[y * g.cols + x]) continue;
        if (fog && isRevealed(g, fog, x, y)) continue;
        out.push([x, y]);
      }
    return out;
  }
  // Distancia en pies contando la altura (misma regla que las diagonales: vale el tramo más largo).
  const distance3d = (a, b, feetPerSquare = 5) =>
    Math.max(gap(a, b) * feetPerSquare, Math.abs((a.elev || 0) - (b.elev || 0)));

  /** Palette for compact spell-aim overlays; switches to danger red for damage areas. */
  function castAimPalette({ damage = false, wall = false, area = true } = {}) {
    if (damage && area) {
      return {
        danger: true,
        outline: '#ff5a4a',
        fill: wall ? '#ff5a4a66' : '#ff5a4a47',
        hit: '#ff5a4a',
        ally: '#f5b841',
        hitBadge: '✓',
        allyBadge: '!',
        labelBg: 'rgba(38, 10, 10, 0.82)',
        labelBorder: '#ff5a4a',
        labelText: '#ffd4ce',
        direction: '#ff5a4a',
      };
    }
    return {
      danger: false,
      outline: '#f5ca78',
      fill: wall ? '#f171356f' : '#f7c36846',
      hit: '#82e3bf',
      ally: '#ff9871',
      hitBadge: '✓',
      allyBadge: '✓',
      labelBg: 'rgba(0,0,0,0.65)',
      labelBorder: '',
      labelText: '#f1f1e8',
      direction: wall ? '#ff9b61' : '#f5ca78',
    };
  }

  /** Splits affected tokens into non-ally hits and allies (optionally treating the caster as an ally). */
  function castAimTargets(placement, { includeCasterAsAlly = false } = {}) {
    const tokens = [...new Set(placement?.tokens || [])];
    const allySet = new Set(placement?.allies || []);
    if (includeCasterAsAlly && placement?.caster && tokens.includes(placement.caster)) allySet.add(placement.caster);
    const allies = tokens.filter(id => allySet.has(id));
    const hits = tokens.filter(id => !allySet.has(id));
    return { tokens, hits, allies, allySet };
  }

  /** Spanish summary count for creatures and allies inside an aimed spell area. */
  function castAimCount(creatures, allies = 0) {
    const total = Math.max(0, Math.trunc(Number(creatures) || 0));
    const allyCount = Math.max(0, Math.min(total, Math.trunc(Number(allies) || 0)));
    if (total === 0) return 'Nadie en el área';
    const head = total === 1 ? '1 criatura' : `${total} criaturas`;
    if (allyCount === 0) return head;
    const tail = allyCount === 1 ? '1 aliado' : `${allyCount} aliados`;
    return `${head} · ${tail}`;
  }

  /** Positions the floating map confirm box above (or below) the area without covering its centre. */
  function castConfirmPosition(areaBox, boxSize, viewport) {
    const width = viewport.width || 0;
    const height = viewport.height || 0;
    const margin = viewport.margin ?? 8;
    const gap = viewport.gap ?? 10;
    const topBound = viewport.top ?? 8;
    if (areaBox.maxX < 0 || areaBox.minX > width || areaBox.maxY < 0 || areaBox.minY > height) return null;
    const left =
      boxSize.width > width - margin * 2
        ? Math.max(0, Math.round((width - boxSize.width) / 2))
        : Math.round(Math.max(margin, Math.min(width - margin - boxSize.width, areaBox.cx - boxSize.width / 2)));
    const minTop = Math.max(margin, topBound);
    const maxTop = Math.max(minTop, height - margin - boxSize.height);
    const above = areaBox.minY - gap - boxSize.height;
    const below = areaBox.maxY + gap;
    let y;
    if (above >= minTop && above <= maxTop) y = above;
    else if (below >= minTop && below <= maxTop) y = below;
    else {
      const clears = t => t + boxSize.height <= areaBox.cy - 14 || t >= areaBox.cy + 14;
      const dist = t => Math.abs(t + boxSize.height / 2 - areaBox.cy);
      if (clears(minTop) !== clears(maxTop)) y = clears(minTop) ? minTop : maxTop;
      else y = dist(minTop) >= dist(maxTop) ? minTop : maxTop;
    }
    return { left, top: Math.round(y) };
  }

  function preparedEncounterId(stage) {
    if (typeof stage !== 'string' || !stage.startsWith('enc:')) return null;
    const parts = stage.split(':');
    return parts.length >= 3 && parts[1] ? parts.slice(1, -1).join(':') : null;
  }

  // «Empezar combate» y «Pedir iniciativa» del tablero pasan primero por board-combat-*: si hay encuentros
  // preparados sin lanzar, el DM elige uno antes (ver combatPickerModel). «Pedir iniciativa» solo existe en
  // el modo individual, como en la pantalla del DM.
  function dmCombatControls({ entries = [], turn = -1, round = 0, mode = 'individual' } = {}, active = false) {
    const isActive = Boolean(active);
    const individual = !mode || mode === 'individual';
    const hasParticipants = entries.some(e => !e.boardOnly);
    const turnEntry = isActive && turn >= 0 ? entries[turn] || null : null;
    const request = primary => ({ action: 'board-combat-request', label: 'Pedir iniciativa', primary });
    const actions = isActive
      ? [
          { action: 'init-next', label: 'Siguiente turno', primary: true },
          { action: 'init-end', label: 'Terminar combate', primary: false },
        ]
      : hasParticipants
        ? [
            { action: 'board-combat-start', label: 'Empezar combate', primary: true },
            ...(individual ? [request(false)] : []),
            { action: 'init-mode', label: 'Modo de iniciativa', primary: false },
          ]
        : individual
          ? [request(true), { action: 'init-mode', label: 'Modo de iniciativa', primary: false }]
          : [
              { action: 'board-combat-start', label: 'Empezar combate', primary: true },
              { action: 'init-mode', label: 'Modo de iniciativa', primary: false },
            ];
    return { active: isActive, hasParticipants, turnEntry, round: isActive ? round : 0, mode, actions };
  }
  // Encuentros preparados que se pueden lanzar al empezar el combate: primero los que tienen fichas en el mapa.
  function combatPickerModel({
    encounters = [],
    tokens = [],
    mapId = null,
    mode = 'individual',
    hasParticipants = false,
    kind = 'start',
  } = {}) {
    const choices = encounters
      .filter(e => e && !e.launched && e.monsters?.length)
      .map((e, i) => ({
        id: e.id,
        name: e.name,
        count: e.monsters.length,
        here: tokens.filter(t => t.map_id === mapId && String(t.stage || '').startsWith('enc:' + e.id + ':')).length,
        i,
      }))
      .sort((a, b) => Number(b.here > 0) - Number(a.here > 0) || a.i - b.i)
      .map(({ i: _i, ...x }) => x);
    const individual = !mode || mode === 'individual';
    const extras = [
      ...(individual ? [{ action: 'init-request', label: 'Solo pedir iniciativa' }] : []),
      ...(hasParticipants ? [{ action: 'init-next', label: 'Empezar sin encuentro' }] : []),
    ];
    const fallback = kind === 'request' ? 'init-request' : 'init-next';
    return { show: choices.length > 0, choices, extras, fallback };
  }

  const BLOCK_MOVE = { walk: '', fly: 'volar', swim: 'nadar', climb: 'trepar', burrow: 'excavar' };
  const BLOCK_ABIL = { str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
  const BLOCK_AREA = {
    cone: 'cono',
    line: 'línea',
    circle: 'esfera',
    cube: 'cubo',
    cylinder: 'cilindro',
    wall: 'muro',
  };
  function formatBlockMove(speed) {
    if (!speed) return '';
    if (typeof speed === 'string') return speed;
    return Object.entries(BLOCK_MOVE)
      .filter(([k]) => k === 'walk' || speed[k])
      .map(
        ([k, label]) =>
          `${label ? label + ' ' : ''}${speed[k] || 0} pies${k === 'fly' && speed.hover ? ' (estacionario)' : ''}`,
      )
      .join(', ');
  }

  /** Builds a compact DM dock model (attacks, save actions, spells, speed) from a stat-block sheet. */
  function dmBlockDockModel(data, { spellById, moveText } = {}) {
    const b = data?.block;
    if (!b) return null;
    const resources = Array.isArray(data.extraResources) ? data.extraResources : [];
    const lookupSpell = id =>
      (typeof spellById === 'function' ? spellById(id) : null) ||
      globalThis.Rules?.allSpells?.(data)?.find(s => s.id === id) ||
      null;
    const attacks = (b.attacks || []).map((a, i) => {
      const dmg = (a.dmg || []).map(([f, t]) => `${f} ${t}`).join(' + ');
      const reach = a.reach ? `alcance ${a.reach} pies` : '';
      const range =
        Array.isArray(a.range) && a.range.length
          ? `dist. ${a.range[0] === a.range[1] || a.range.length === 1 ? a.range[0] : `${a.range[0]}/${a.range[1]}`} pies`
          : '';
      return {
        id: 'block-attack-' + i,
        mode: a.slot || 'action',
        slot: a.slot || 'action',
        name: a.name,
        summary: [`${a.atk >= 0 ? '+' : ''}${a.atk} al ataque`, dmg, reach, range].filter(Boolean).join(' · '),
      };
    });
    const saveActions = (b.saveActions || []).map((a, i) => {
      const id = 'block-save-' + i;
      const res = a.recharge ? resources.find(r => r.id === id) : null;
      const left = a.recharge ? Math.max(0, (res?.max ?? 1) - (res?.spent || 0)) : null;
      const abil = BLOCK_ABIL[a.ability] || String(a.ability || '').toUpperCase();
      const dmg = (a.dmg || []).map(([f, t]) => `${f} ${t}`).join(' + ');
      const area = a.area ? `${BLOCK_AREA[a.area.kind] || a.area.kind} ${a.area.feet} pies` : '';
      const recharge = a.recharge
        ? (a.recharge === '1/day' ? '1/día' : 'Recarga ' + a.recharge) +
          (left === 0 ? ` (${a.recharge === '1/day' ? 'gastado' : 'descargado'})` : '')
        : '';
      return {
        id,
        name: a.name,
        slot: a.slot || 'action',
        left,
        disabled: left === 0,
        summary: [`Salvación ${abil} CD ${a.dc}`, dmg, area, a.onSave === 'half' ? 'mitad' : '', recharge]
          .filter(Boolean)
          .join(' · '),
      };
    });
    const slots = b.spellcasting?.slots || [];
    const spent = data.slotsSpent || [];
    const spells = (b.spellcasting?.spells || [])
      .map((entry, index) => {
        const sp = lookupSpell(entry.id);
        const level = sp?.level || 0;
        let useLabel = '';
        let left = null;
        if (entry.use === 'will') {
          useLabel = 'A voluntad';
        } else if (entry.use?.endsWith('/day')) {
          const res = resources.find(r => r.id === 'block-spell-' + index);
          const max = res?.max ?? (Number(entry.use[0]) || 1);
          left = Math.max(0, max - (res?.spent || 0));
          useLabel = `${max}/día · quedan ${left}`;
        } else if (entry.use === 'slot') {
          if (level === 0) {
            useLabel = 'Truco';
          } else {
            let compatibleLeft = 0;
            for (let l = level; l <= 9; l++) {
              compatibleLeft += Math.max(0, (slots[l - 1] || 0) - (spent[l - 1] || 0));
            }
            const ownMax = slots[level - 1] || 0;
            const ownLeft = Math.max(0, ownMax - (spent[level - 1] || 0));
            left = compatibleLeft;
            useLabel =
              left === 0 ? 'Sin espacios' : ownMax ? `Nv. ${level} · ${ownLeft}/${ownMax} esp.` : `Nv. ${level}`;
          }
        }
        const name = sp?.name || entry.id;
        return {
          id: entry.id,
          name,
          level,
          use: entry.use,
          useLabel,
          meta: [useLabel, sp?.range, sp?.concentration ? 'Conc.' : ''].filter(Boolean).join(' · '),
          left,
          disabled: left === 0,
        };
      })
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'));
    return {
      speed: moveText ? moveText(b.speed) : formatBlockMove(b.speed),
      multiattack: b.multiattack || 1,
      spellDc: b.spellcasting?.dc ?? null,
      spellAttack: b.spellcasting?.attack ?? null,
      attacks,
      saveActions,
      spells,
    };
  }

  /** Decides whether a DM NPC sheet shows the stat-block dock and which footer actions it gets. */
  function dmSheetDockPolicy(sheet, { inInitiative = false } = {}) {
    const hasBlock = Boolean(sheet?.block);
    const isAlly = sheet?.friendlyNpc === true;
    const showBlock = hasBlock && (inInitiative || isAlly);
    return {
      showBlock,
      showControl: !(isAlly && hasBlock),
      showAddInit: !inInitiative,
    };
  }

  /** Builds the DM boardPick snapshot for the selected actor (with or without a tracker entry). */
  function dmBoardPickFor(c, entry = null) {
    const entryId = entry?.id || null;
    const actorCharacterId = entry?.characterId || c?.actor?.characterId || null;
    if (!entryId && !actorCharacterId) return null;
    return {
      entryId,
      actorCharacterId,
      combatantId: c?.combatantId || null,
      characterId: c?.characterId || null,
      name: c?.name || '',
      distance: c?.distance ?? 0,
      flank: Boolean(c?.flank),
      flankWith: c?.flankWith || '',
      foeAdjacent: Boolean(c?.foeAdjacent),
    };
  }

  /** Returns boardPick if it belongs to the given tracker entry or character sheet. */
  function dmMatchBoardPick(boardPick, { entryId = '', characterId = '' } = {}) {
    if (!boardPick) return null;
    if (entryId) return boardPick.entryId === entryId ? boardPick : null;
    if (characterId) return !boardPick.entryId && boardPick.actorCharacterId === characterId ? boardPick : null;
    return null;
  }

  Object.assign(api, {
    LIGHTS,
    lightFeet,
    MAX_FIXED_LIGHTS,
    normLights,
    normTokenLights,
    AMBIENT,
    ambientCells,
    ambientMatters,
    ambientLevels,
    sight,
    sightLevels,
    sightContext,
    fogRevealCells,
    visibilityPolygon,
    inPolygon,
    SHAPES,
    centeredCube,
    templateCells,
    templateOutline,
    templateHits,
    sightBlockers,
    isDoor,
    toggleDoor,
    links,
    arrival,
    edges,
    edgeChanges,
    OPPOSITE,
    edgeLength,
    edgeCell,
    edgeBand,
    exitSide,
    seamWalkable,
    edgeArrival,
    visibleCells,
    distance3d,
    castAimPalette,
    castAimTargets,
    castAimCount,
    castConfirmPosition,
    preparedEncounterId,
    dmCombatControls,
    combatPickerModel,
    dmBlockDockModel,
    dmSheetDockPolicy,
    dmBoardPickFor,
    dmMatchBoardPick,
  });
  if (typeof module !== 'undefined') module.exports = api;
  root.BoardCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
