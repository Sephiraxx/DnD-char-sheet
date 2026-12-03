/* Generador de mapas para el tablero: caminos, bosques, ríos, cuevas, mazmorras…
   Devuelve terreno pintado (los mismos códigos que el pincel), así que el resultado se puede retocar a mano.
   Con la misma semilla sale siempre el mismo mapa. Lógica sin navegador. */
(function (root) {
  'use strict';
  // Muebles: el generador necesita saber cuánto ocupa cada pieza.
  const P =
    typeof module !== 'undefined' && typeof require === 'function' ? require('./board-props.js') : root.BoardProps;
  const BC =
    typeof module !== 'undefined' && typeof require === 'function' ? require('./board-core.js') : root.BoardCore;
  const TYPES = [
    ['trail', 'Camino en el bosque', 'Un sendero que serpentea entre árboles: emboscadas y encuentros de viaje.'],
    ['woods', 'Bosque cerrado', 'Arboleda densa con uno o dos claros donde pelear.'],
    ['river', 'Cruce de río', 'Un río con su puente o su vado, y el camino que lo cruza.'],
    ['coast', 'Costa', 'Playa, agua poco profunda y mar abierto de un lado; tierra firme del otro.'],
    ['swamp', 'Pantano', 'Charcas, barro y árboles sueltos: terreno difícil por todas partes.'],
    ['desert', 'Desierto', 'Arena abierta, peñascos para cubrirse y un oasis.'],
    ['ice', 'Paso helado', 'Suelo duro, placas de hielo, rocas y una grieta.'],
    ['cave', 'Caverna', 'Galerías naturales de roca, con escombros y algún charco.'],
    ['lava', 'Caverna de lava', 'Una caverna atravesada por un río de lava.'],
    ['dungeon', 'Mazmorra', 'Salas de piedra unidas por pasillos y puertas.'],
    ['ruins', 'Ruinas', 'Restos de edificios a cielo abierto, comidos por el pasto.'],
    [
      'tavern',
      'Taberna',
      'Salón con barra, cocina y depósito; habitaciones en los pisos de arriba y, si querés, sótano.',
    ],
    ['village', 'Aldea', 'Un cruce de caminos con casas, una plaza y un pozo.'],
    [
      'castle',
      'Castillo',
      'Muralla con torres, foso y patio; la torre del homenaje puede tener pisos, camino de ronda y mazmorras.',
    ],
    ['ship', 'Barco', 'La cubierta de un velero en mar abierto, con camarote y bodega.'],
  ];
  const SIZES = {
    small: ['Chico', 20, 14],
    medium: ['Mediano', 30, 20],
    large: ['Grande', 40, 28],
  };

  // Generador pseudoaleatorio con semilla (mulberry32).
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function make(cols, rows, seed) {
    const R = rng(seed),
      cells = new Array(cols * rows).fill('.'),
      inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows,
      get = (x, y) => (inside(x, y) ? cells[y * cols + x] : null),
      set = (x, y, c) => {
        if (inside(x, y)) cells[y * cols + x] = c;
      },
      int = (a, b) => a + Math.floor(R() * (b - a + 1)),
      // Ruido suave en [0, 1): una grilla de valores al azar, interpolada.
      lattice = new Map(),
      val = (i, j, k) => {
        const key = i + ',' + j + ',' + k;
        if (!lattice.has(key)) lattice.set(key, R());
        return lattice.get(key);
      },
      noise = (x, y, scale = 6, k = 0) => {
        const fx = x / scale,
          fy = y / scale,
          i = Math.floor(fx),
          j = Math.floor(fy),
          u = fx - i,
          v = fy - j,
          su = u * u * (3 - 2 * u),
          sv = v * v * (3 - 2 * v);
        return (
          (val(i, j, k) * (1 - su) + val(i + 1, j, k) * su) * (1 - sv) +
          (val(i, j + 1, k) * (1 - su) + val(i + 1, j + 1, k) * su) * sv
        );
      },
      each = fn => {
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) fn(x, y, cells[y * cols + x]);
      },
      fill = c => cells.fill(c),
      // Una línea que serpentea de lado a lado: devuelve la coordenada transversal para cada paso.
      meander = (length, span, k, wobble = 0.3) => {
        const base = span * (0.3 + R() * 0.4),
          out = [];
        for (let i = 0; i < length; i++)
          out.push(
            Math.max(
              2,
              Math.min(
                span - 3,
                Math.round(base + (noise(i, 0, 7, k) - 0.5) * span * wobble * 2 + (noise(i, 0, 3, k + 1) - 0.5) * 2),
              ),
            ),
          );
        return out;
      },
      // Pinta una franja: horizontal (a lo largo de x) o vertical, de cierto ancho.
      band = (line, width, code, horizontal, keep) => {
        line.forEach((c, i) => {
          for (let d = -Math.floor(width / 2); d < Math.ceil(width / 2); d++) {
            const x = horizontal ? i : c + d,
              y = horizontal ? c + d : i;
            if (!keep || keep(get(x, y), x, y)) set(x, y, code);
          }
        });
      },
      blob = (cx, cy, r, code, keep) => {
        for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
          for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
            const d = Math.hypot(x - cx, y - cy) + (noise(x, y, 3, 77) - 0.5) * 1.6;
            if (d <= r && (!keep || keep(get(x, y), x, y))) set(x, y, code);
          }
      },
      near = (x, y, codes, dist = 1) => {
        for (let dy = -dist; dy <= dist; dy++)
          for (let dx = -dist; dx <= dist; dx++) if (codes.includes(get(x + dx, y + dy))) return true;
        return false;
      },
      scatter = (code, chance, on) =>
        each((x, y, c) => {
          if (on(c, x, y) && R() < chance) set(x, y, code);
        });
    // Muebles: [x, y, id, giro]. `free` dice si una casilla no tiene ya una pieza con cuerpo (las alfombras no cuentan).
    const api = {
      R,
      cols,
      rows,
      cells,
      inside,
      get,
      set,
      int,
      noise,
      each,
      fill,
      meander,
      band,
      blob,
      near,
      scatter,
      props: [],
    };
    const held = new Set();
    api.free = (x, y) => !held.has(x + ',' + y);
    api.hold = (x, y, w = 1, h = 1) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) held.add(x + i + ',' + (y + j));
    };
    api.retake = () => {
      held.clear();
      for (const [x, y, id, rot] of api.props) if (!P.get(id).flat) api.hold(x, y, ...P.footprint(id, rot));
    };
    // Coloca una pieza si todas sus casillas cumplen `ok` (por defecto: dentro del mapa y libres).
    api.put = (x, y, id, rot = 0, ok = null) => {
      if (!P || !P.get(id)) return false;
      const [w, h] = P.footprint(id, rot),
        solid = !P.get(id).flat;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          if (!inside(x + i, y + j) || (solid && !api.free(x + i, y + j))) return false;
          if (ok && !ok(get(x + i, y + j), x + i, y + j)) return false;
        }
      api.props.push([x, y, id, rot & 3]);
      if (solid) api.hold(x, y, w, h);
      return true;
    };
    api.pick = list => list[int(0, list.length - 1)];
    return api;
  }

  // Amuebla un cuarto (rectángulo interior x0..x1, y0..y1): `wall` son piezas que se apoyan contra una pared
  // con el frente hacia adentro; `center`, piezas sueltas en el medio. Nada queda pegado a una puerta o escalera.
  // Cada entrada puede ser un id o [id, probabilidad].
  function fitOut(m, x0, y0, x1, y1, wall = [], center = []) {
    if (!P || x1 < x0 || y1 < y0) return;
    const slots = [];
    for (let x = x0; x <= x1; x++) {
      slots.push([x, y0, 0]);
      if (y1 > y0) slots.push([x, y1, 2]);
    }
    for (let y = y0; y <= y1; y++) {
      slots.push([x0, y, 3]);
      if (x1 > x0) slots.push([x1, y, 1]);
    }
    for (let i = slots.length - 1; i > 0; i--) {
      const j = m.int(0, i);
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    const inRoom = (x, y, w, h) => x >= x0 && y >= y0 && x + w - 1 <= x1 && y + h - 1 <= y1,
      clear = (x, y, w, h) => {
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) if (m.near(x + i, y + j, ['D', 'O', 'L', 'S'], 1)) return false;
        return true;
      },
      each = (list, fn) => {
        for (const it of list) {
          const [id, chance] = Array.isArray(it) ? it : [it, 1];
          if (P.get(id) && m.R() < chance) fn(id);
        }
      };
    each(wall, id => {
      for (const [sx, sy, rot] of slots) {
        const [w, h] = P.footprint(id, rot),
          x = rot === 1 ? x1 - w + 1 : sx,
          y = rot === 2 ? y1 - h + 1 : sy;
        if (inRoom(x, y, w, h) && clear(x, y, w, h) && m.put(x, y, id, rot)) return;
      }
    });
    each(center, id => {
      const rot = P.get(id).w === P.get(id).h ? 0 : m.int(0, 1),
        [w, h] = P.footprint(id, rot);
      for (let tries = 0; tries < 12; tries++) {
        const x = m.int(x0 + 1, x1 - w),
          y = m.int(y0 + 1, y1 - h);
        if (x < x0 + 1 || y < y0 + 1) return;
        if (clear(x, y, w, h) && m.put(x, y, id, rot)) {
          // Sillas alrededor de una mesa.
          if (id.startsWith('table'))
            for (const [dx, dy, r] of [
              [0, -1, 0],
              [w - 1, h, 2],
              [-1, 0, 3],
              [w, h - 1, 1],
            ])
              if (m.R() < 0.6 && inRoom(x + dx, y + dy, 1, 1) && clear(x + dx, y + dy, 1, 1))
                m.put(x + dx, y + dy, m.pick(['chair', 'stool', 'chair']), r);
          return;
        }
      }
    });
  }
  // Qué hay en cada casa de la aldea.
  const HOUSES = {
    home: [
      ['bed', 'chest', ['wardrobe', 0.6], ['hearth', 0.5], ['shelf', 0.6], ['barrel', 0.4], ['candles', 0.3]],
      ['table', ['rug2', 0.5]],
    ],
    farm: [
      ['bed', 'sacks', 'barrel', ['crate', 0.7], ['woodpile', 0.6], ['stove', 0.5], ['shelf', 0.5]],
      ['table', ['hay', 0.4]],
    ],
    smithy: [
      ['forge', 'rack', 'barrel', ['crates', 0.6], ['woodpile', 0.6], ['shelf', 0.4]],
      ['anvil', ['table', 0.4]],
    ],
    shop: [
      ['shelf', 'shelf', 'crates', 'barrels', ['sacks', 0.7], ['chest', 0.5], ['bookshelf', 0.4]],
      ['bar', ['table', 0.5], ['crate', 0.4]],
    ],
    chapel: [
      ['altar', 'candles', 'candles', ['statue', 0.6], ['bookshelf', 0.4]],
      ['bench', 'bench', ['rug', 0.6]],
    ],
    elder: [
      ['bed2', 'desk', 'bookshelf', 'wardrobe', ['chest', 0.8], ['hearth', 0.7]],
      ['table2', ['rug', 0.6]],
    ],
  };

  // Árboles según un ruido: más cerrados donde el ruido es alto.
  function forest(m, threshold, k = 1, on = c => c === 'g') {
    m.each((x, y, c) => {
      if (on(c) && m.noise(x, y, 4, k) * 0.7 + m.noise(x, y, 2, k + 1) * 0.3 > threshold) m.set(x, y, 't');
    });
  }
  const DUNGEON_DIRS = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const roomPort = (r, dx, dy, offset) => [
    dx > 0 ? r.x + r.w : dx < 0 ? r.x - 1 : r.x + offset,
    dy > 0 ? r.y + r.h : dy < 0 ? r.y - 1 : r.y + offset,
  ];
  const inRoom = (r, x, y) => r.x <= x && x < r.x + r.w && r.y <= y && y < r.y + r.h;

  function dungeonLayout(m, length, span, start, steps, count, boss) {
    const margin = span > 2 ? 1 : 0,
      minX = start === 1 ? 1 : start + 1,
      scale = Math.max(3, Math.min(16, Math.round(Math.sqrt((length * span) / count) * 0.6))),
      occupied = new Uint8Array(length * span),
      at = (x, y) => occupied[y * length + x],
      inside = (x, y) => x >= minX && x < length - 1 && y >= margin && y < span - margin;

    const fits = r => {
      if (!inside(r.x, r.y) || !inside(r.x + r.w - 1, r.y + r.h - 1)) return false;
      for (let y = Math.max(0, r.y - 1); y <= Math.min(span - 1, r.y + r.h); y++)
        for (let x = r.x - 1; x <= r.x + r.w; x++) if (at(x, y)) return false;
      return true;
    };
    const clear = (path, from, to) =>
      path.every(([x, y], i) => {
        if (!inside(x, y) || at(x, y)) return false;
        return DUNGEON_DIRS.every(([dx, dy]) => {
          const nx = x + dx,
            ny = y + dy;
          if (inRoom(from, nx, ny)) return i === 0;
          if (inRoom(to, nx, ny)) return i === path.length - 1;
          return !at(nx, ny);
        });
      });
    const occupy = ({ r, path }, value) => {
      for (let y = r.y; y < r.y + r.h; y++) occupied.fill(value, y * length + r.x, y * length + r.x + r.w);
      for (const [x, y] of path) occupied[y * length + x] = value;
    };

    // Se priorizan los sectores que todavía quedan lejos del recorrido.
    const samples = Array.from({ length: 16 }, (_, i) => [
      start + (((i % 4) + 0.5) * (length - start)) / 4,
      ((Math.floor(i / 4) + 0.5) * span) / 4,
    ]);
    const distance = (r, x, y) =>
      Math.hypot(Math.max(0, r.x - x, x - (r.x + r.w - 1)), Math.max(0, r.y - y, y - (r.y + r.h - 1)));
    const cover = (r, distances) => samples.map(([x, y], i) => Math.min(distances[i], distance(r, x, y)));

    function extensions(sources, distances, main, compact, bossArea = 0) {
      const candidates = new Map(),
        tries = main ? 64 : Math.max(112, sources.length * 12),
        roomSize = Math.max(3, scale - Number(compact));
      const consider = (from, path, exit, w, h, offset) => {
        const [endX, endY] = path.at(-1),
          [ex, ey] = DUNGEON_DIRS[exit],
          r = {
            x: ex > 0 ? endX + 1 : ex < 0 ? endX - w : endX - offset,
            y: ey > 0 ? endY + 1 : ey < 0 ? endY - h : endY - offset,
            w,
            h,
            index: main ? from.index + 1 : from.index,
            main,
            boss: Boolean(bossArea),
            dir: exit,
          };
        if (!fits(r) || !clear(path, from, r)) return;
        const covered = cover(r, distances),
          spread = distances.reduce((sum, d, i) => sum + d - covered[i], 0),
          score = spread * (main ? 0.8 : 0.55) + w * h * 0.34 + (path.length === 1 ? 0 : 14) + m.R() * 24,
          key = ((r.x + r.w / 2) >> 1) + ',' + ((r.y + r.h / 2) >> 1);
        if ((candidates.get(key)?.score ?? -Infinity) < score) candidates.set(key, { r, path, from, score, covered });
      };
      for (let attempt = 0; attempt < tries; attempt++) {
        const from = m.pick(sources),
          dir = m.int(0, 3),
          [dx, dy] = DUNGEON_DIRS[dir],
          len = m.R() < (main ? 0.15 : 0.27) ? 1 : Math.min(m.int(4, 10), m.int(4, main ? 10 : 7)),
          bend = len >= 4 && m.R() < 0.46,
          exit = bend ? (dir + m.pick([1, 3])) % 4 : dir,
          [ex, ey] = DUNGEON_DIRS[exit],
          leg = bend ? m.int(2, len - 2) : len,
          [x, y] = roomPort(from, dx, dy, m.int(0, (dx ? from.h : from.w) - 1)),
          path = Array.from({ length: len }, (_, i) => [
            x + dx * Math.min(i, leg - 1) + ex * Math.max(0, i - leg + 1),
            y + dy * Math.min(i, leg - 1) + ey * Math.max(0, i - leg + 1),
          ]),
          [endX, endY] = path.at(-1);
        if (!inside(x, y) || !inside(endX, endY)) continue;
        const short = bossArea
            ? m.int(roomSize - 1, roomSize + 1)
            : m.int(main && !compact ? 3 : 2, main ? roomSize : compact ? 2 : 3),
          long = bossArea
            ? Math.max(short, Math.ceil(bossArea / short))
            : m.int(short, main ? roomSize + 2 : compact ? 3 : 4),
          swap = m.R() < 0.5,
          w = swap ? short : long,
          h = swap ? long : short;
        consider(from, path, exit, w, h, m.int(0, (ex ? h : w) - 1));
      }
      // Si no salió un ramal al azar, todavía puede caber una sala chica contra una pared libre.
      if (!main && !candidates.size)
        for (const from of sources)
          for (const [exit, [dx, dy]] of DUNGEON_DIRS.entries())
            for (let i = 0; i < (dx ? from.h : from.w); i++) {
              const [x, y] = roomPort(from, dx, dy, i);
              for (const len of [1, 4]) {
                const path = Array.from({ length: len }, (_, j) => [x + dx * j, y + dy * j]);
                for (const offset of [0, 1]) consider(from, path, exit, 2, 2, offset);
              }
            }
      return [...candidates.values()].sort((a, b) => b.score - a.score);
    }

    let best;
    if (span >= 6 && length - start >= 8)
      for (let trial = 0; trial < 14; trial++) {
        occupied.fill(0);
        const target = trial >= 10 && !best ? Math.max(3, count - Math.ceil((count * (trial - 9)) / 20)) : count,
          compact = trial >= 5 || span <= 9,
          minCorridors = span >= 10 && length - start >= 12 ? Math.floor((target - 1) / 2) + 1 : 0,
          w = m.int(3, scale),
          h = Math.min(span - 2 * margin, m.int(3, scale + 1)),
          edge = steps.length ? m.pick(steps) : m.int(margin, span - 1 - margin),
          entrance = {
            x: start,
            y: Math.max(margin, Math.min(span - margin - h, edge - (h >> 1))),
            w,
            h,
            index: 0,
            main: true,
            boss: false,
          },
          main = [{ r: entrance, path: [] }],
          side = [];
        occupy(main[0], 1);
        let remaining = count * 12;
        // Si el extremo queda encerrado, se deshacen las últimas salas y se prueba otra dirección.
        function route(distances, maxArea, corridors) {
          if (corridors + target - main.length < minCorridors) return null;
          if (main.length === target) return distances;
          if (remaining-- <= 0) return null;
          const bossArea =
            boss && main.length === target - 1 ? Math.max(Math.min(20, (span - 2 * margin) * 3), maxArea + 1) : 0;
          for (const next of extensions([main.at(-1).r], distances, true, compact, bossArea).slice(0, 5)) {
            occupy(next, 1);
            main.push(next);
            const covered = route(
              next.covered,
              Math.max(maxArea, next.r.w * next.r.h),
              corridors + Number(next.path.length > 1),
            );
            if (covered) return covered;
            main.pop();
            occupy(next, 0);
          }
          return null;
        }
        let distances = route(
          cover(
            entrance,
            samples.map(() => Infinity),
          ),
          w * h,
          0,
        );
        if (!distances) continue;
        const sources = main.map(link => link.r).filter(r => !r.boss);
        while (side.length < target) {
          const [next] = extensions(sources, distances, false, compact);
          if (!next) break;
          occupy(next, 1);
          distances = next.covered;
          side.push(next);
        }
        const area = main.reduce((sum, { r, path }) => sum + r.w * r.h + path.length, 0),
          corridors = [...main, ...side].filter(({ path }) => path.length > 1).length,
          score = area - distances.reduce((a, b) => a + b) * 2 + side.length * 42 + corridors * 14;
        if (!best || target > best.main.length || (target === best.main.length && score > best.score))
          best = { main, side, score };
        if (trial >= 3 && best.side.length >= count) break;
      }
    if (!best) {
      // Una junta muy angosta admite una sola hilera, incluso con seis casillas de profundidad.
      const target = Math.min(count, Math.floor((length - start) / 2)),
        w = Math.floor((length - start - target) / target),
        h = span - 2 * margin < 6 ? span - 2 * margin : Math.min(4, Math.floor(span / 2)),
        y = Math.floor((span - h) / 2),
        main = Array.from({ length: target }, (_, index) => {
          const x = start + index * (w + 1),
            isBoss = boss && index === target - 1;
          return {
            r: { x, y, w: w + Number(isBoss), h, index, main: true, boss: isBoss, dir: 0 },
            path: index ? [[x - 1, y + (h >> 1)]] : [],
          };
        });
      best = { main, side: [] };
    }

    let loop;
    if (m.R() < 0.45) {
      occupied.fill(0);
      for (const link of [...best.main, ...best.side]) occupy(link, 1);
      for (const { r, path, from } of best.side) {
        const [dx, dy] = DUNGEON_DIRS[r.dir],
          [x, y] = path[0],
          [ex, ey] = path.at(-1);
        if (dx * (ey - y) !== dy * (ex - x)) continue;
        for (const offset of [2, -2, 3, -3]) {
          const other = path.map(([x, y]) => [x + dy * offset, y - dx * offset]),
            [ax, ay] = other[0],
            [bx, by] = other.at(-1);
          if (inRoom(from, ax - dx, ay - dy) && inRoom(r, bx + dx, by + dy) && clear(other, from, r)) {
            loop = other;
            break;
          }
        }
        if (loop) break;
      }
    }
    return { ...best, loop };
  }

  // La planta se dibuja desde el borde de entrada y luego se orienta sobre el tablero.
  function dungeon(m, { branches, boss, seam }) {
    const band = seam && BC.OPPOSITE[seam.side] && Array.isArray(seam.band) && seam.band[0],
      edges = m.cols > m.rows * 2 ? ['w', 'e'] : m.rows > m.cols * 2 ? ['n', 's'] : ['n', 'e', 's', 'w'],
      entrySide = band ? seam.side : m.pick(edges),
      vertical = 'ns'.includes(entrySide),
      length = vertical ? m.rows : m.cols,
      span = vertical ? m.cols : m.rows,
      start = band ? 4 : 1,
      point = (x, y) => BC.edgeCell(m, entrySide, y, x),
      get = (x, y) => m.get(...point(x, y)),
      set = (x, y, code) => m.set(...point(x, y), code),
      centerY = r => r.y + (r.h >> 1),
      indexOf = (x, y) => y * m.cols + x,
      depthAt = (x, y) => {
        const depth = vertical ? y : x;
        return 'se'.includes(entrySide) ? length - 1 - depth : depth;
      };
    if (band && (typeof band !== 'string' || band.length !== span))
      throw Error('El borde vecino debe tener la misma cantidad de casillas.');

    const steps = band ? [...band].flatMap((code, y) => (BC.seamWalkable(code) || 'DL'.includes(code) ? [y] : [])) : [],
      area = length * span,
      estimate = Math.round(Math.sqrt(area) * 0.4 - 2.6),
      count = Math.max(3, estimate + (area < 280 ? 0 : estimate === 4 ? m.int(0, 1) : m.int(-1, 1))),
      plan = dungeonLayout(m, length, span, start, steps, count, boss),
      sideCount = branches === 'none' ? 0 : branches === 'many' ? plan.main.length : Math.round(plan.main.length / 3),
      links = [...plan.main, ...plan.side.slice(0, sideCount)],
      rooms = links.map(({ r }) => r);
    const paintPath = path => path.forEach(([x, y], i) => set(x, y, i === 0 || i === path.length - 1 ? 'D' : 'f'));
    for (const { r, path } of links) {
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, 'f');
      paintPath(path);
    }
    if (branches === 'many' && plan.loop) paintPath(plan.loop);

    const entrance = rooms[0];
    if (band) {
      // La galería del borde desemboca únicamente en la primera sala.
      if (steps.length) {
        const mid = centerY(entrance);
        for (let y = Math.min(steps[0], mid); y <= Math.max(steps.at(-1), mid); y++) set(start - 1, y, 'f');
      }
    } else set(0, centerY(entrance), 'O');

    const stairsY = Array.from({ length: entrance.h }, (_, i) => entrance.y + i).filter(
      y => !m.near(...point(entrance.x, y), ['O', 'D'], 1),
    );
    set(entrance.x, stairsY.length ? m.pick(stairsY) : entrance.y, 'S');

    const furnished = new Set();
    for (const r of rooms) {
      if (r.boss) {
        const [dx, dy] = DUNGEON_DIRS[r.dir],
          width = dx ? r.h : r.w,
          offset = Math.floor((width - 1) / 2),
          [x, y] = roomPort(r, dx, dy, offset),
          [ax, ay] = point(x - dx, y - dy),
          [bx, by] = point(x, y),
          direction = DUNGEON_DIRS.findIndex(([nx, ny]) => nx === bx - ax && ny === by - ay),
          rotation = (direction + 1) % 4,
          id = width >= 4 && m.R() < 0.5 ? 'altar' : 'throne';
        m.put(ax, ay, id, rotation);
        const accent = m.pick(['brazier', 'pillar']);
        for (const i of [0, width - 1]) {
          const [px, py] = roomPort(r, dx, dy, i);
          m.put(...point(px - 2 * dx, py - 2 * dy), accent);
        }
        continue;
      }

      // Esquinas quebradas y accidentes en el interior; se conserva el paso junto a las paredes.
      if (r.w >= 4 && r.h >= 4)
        for (const x of [r.x, r.x + r.w - 1])
          for (const y of [r.y, r.y + r.h - 1])
            if (m.R() < 0.3 && get(x, y) === 'f' && !m.near(...point(x, y), ['D', 'O', 'S'], 1)) set(x, y, '#');

      const roll = m.R();
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          furnished.add(indexOf(...point(x, y)));
          if (r !== entrance && roll < 0.2 && get(x, y) === 'f') set(x, y, 'm');
        }
      if (r !== entrance && r.w >= 3 && r.h >= 3) {
        const x = m.int(r.x + 1, r.x + r.w - 2),
          y = m.int(r.y + 1, r.y + r.h - 2);
        if (roll >= 0.2 && roll < 0.65) set(x, y, roll < 0.29 ? 'p' : roll < 0.38 ? 'w' : 'd');
      }
    }

    if (band)
      for (let y = 0; y < span; y++) {
        const code = band[y];
        for (let x = 0; x < start - 1; x++)
          set(x, y, BC.seamWalkable(code) || 'DL'.includes(code) ? (code === 'w' ? 'w' : 'f') : code);
      }
    m.each((x, y, c) => {
      if (c !== '.' || (band && depthAt(x, y) < start - 1)) return;
      if (m.near(x, y, ['f', 'D', 'O', 'S', 'm', 'd', 'w', 'p'])) m.set(x, y, '#');
    });
    decor(m, DECOR.dungeon, (x, y) => furnished.has(indexOf(x, y)));

    return rooms.map(({ x, y, w, h, index, main, boss }) => {
      const [ax, ay] = point(x, y),
        [bx, by] = point(x + w - 1, y + h - 1);
      return {
        index,
        main,
        boss,
        bounds: { x: Math.min(ax, bx), y: Math.min(ay, by), w: vertical ? h : w, h: vertical ? w : h },
      };
    });
  }

  const GEN = {
    trail(m) {
      m.fill('g');
      forest(m, 0.52);
      const horizontal = m.cols >= m.rows,
        line = m.meander(horizontal ? m.cols : m.rows, horizontal ? m.rows : m.cols, 20, 0.2);
      // El sendero y un margen despejado a los costados.
      m.band(line, 5, 'g', horizontal, c => c === 't' && m.R() < 0.75);
      m.band(line, m.int(2, 3), 'a', horizontal);
      m.scatter('r', 0.012, c => c === 'g');
      m.scatter('d', 0.05, (c, x, y) => c === 'a' && m.near(x, y, ['g', 't']));
    },
    woods(m) {
      m.fill('g');
      forest(m, 0.46);
      // Claros.
      for (let i = 0, n = m.int(1, 2) + (m.cols > 30 ? 1 : 0); i < n; i++)
        m.blob(m.int(5, m.cols - 6), m.int(4, m.rows - 5), m.int(3, 5), 'g');
      if (m.R() < 0.6) m.blob(m.int(4, m.cols - 5), m.int(4, m.rows - 5), m.int(1, 2), 'w');
      m.scatter('r', 0.015, c => c === 'g');
      m.scatter('d', 0.02, c => c === 'g');
    },
    river(m) {
      m.fill('g');
      forest(m, 0.56);
      const vertical = m.cols >= m.rows,
        line = m.meander(vertical ? m.rows : m.cols, vertical ? m.cols : m.rows, 30, 0.16),
        width = m.int(4, 6);
      m.band(line, width + 2, 'g', !vertical, c => c === 't');
      m.band(line, width, 'w', !vertical);
      if (width >= 4) m.band(line, width - 2, 'W', !vertical);
      // Orillas de arena en algunos tramos.
      m.each((x, y, c) => {
        if (c === 'g' && m.near(x, y, ['w']) && m.noise(x, y, 5, 40) > 0.6) m.set(x, y, 's');
      });
      // El camino que cruza, con un puente de madera (o un vado de arena).
      const road = m.meander(vertical ? m.cols : m.rows, vertical ? m.rows : m.cols, 50, 0.12),
        ford = m.R() < 0.3;
      road.forEach((c, i) => {
        for (let d = 0; d < 2; d++) {
          const x = vertical ? i : c + d,
            y = vertical ? c + d : i,
            cur = m.get(x, y);
          m.set(x, y, cur === 'w' || cur === 'W' ? (ford ? 's' : 'm') : 'a');
        }
      });
      m.scatter('r', 0.01, c => c === 'g');
    },
    coast(m) {
      // El mar queda del lado derecho o de abajo; la orilla la dibuja un ruido.
      const side = m.cols >= m.rows;
      m.each((x, y) => {
        const t = (side ? x / m.cols : y / m.rows) + (m.noise(x, y, 7, 60) - 0.5) * 0.28;
        m.set(x, y, t > 0.78 ? 'W' : t > 0.6 ? 'w' : t > 0.48 ? 's' : 'g');
      });
      forest(m, 0.56, 3);
      m.scatter('r', 0.03, c => c === 's');
      m.scatter('d', 0.02, c => c === 's');
      m.scatter('r', 0.012, c => c === 'w');
    },
    swamp(m) {
      m.each((x, y) => {
        const n = m.noise(x, y, 5, 70) * 0.7 + m.noise(x, y, 2.5, 71) * 0.3;
        m.set(x, y, n < 0.24 ? 'W' : n < 0.4 ? 'w' : n < 0.54 ? 'a' : 'g');
      });
      m.scatter('t', 0.14, c => c === 'g');
      m.scatter('t', 0.04, c => c === 'a');
      m.scatter('d', 0.04, c => c === 'a');
      m.scatter('r', 0.008, c => c === 'g' || c === 'a');
    },
    desert(m) {
      m.fill('s');
      m.each((x, y) => {
        const n = m.noise(x, y, 5, 80);
        if (n > 0.72) m.set(x, y, 'r');
        else if (n > 0.64) m.set(x, y, 'd');
        else if (m.noise(x, y, 6, 81) > 0.74) m.set(x, y, 'a');
      });
      // Oasis: agua, un anillo de pasto y palmeras.
      const ox = m.int(5, m.cols - 6),
        oy = m.int(4, m.rows - 5);
      m.blob(ox, oy, 4, 'g');
      m.blob(ox, oy, 2, 'w');
      m.scatter('t', 0.3, (c, x, y) => c === 'g' && Math.hypot(x - ox, y - oy) < 6);
    },
    ice(m) {
      m.each((x, y) => {
        const n = m.noise(x, y, 6, 90) * 0.75 + m.noise(x, y, 3, 91) * 0.25;
        m.set(x, y, n > 0.6 ? 'h' : n < 0.3 ? 'd' : 'a');
      });
      m.scatter('r', 0.05, c => c === 'd');
      m.scatter('r', 0.012, c => c === 'a');
      m.scatter('t', 0.03, c => c === 'a');
      // Una grieta que corta parte del mapa.
      const line = m.meander(m.cols, m.rows, 95, 0.15),
        from = m.int(2, Math.floor(m.cols / 3)),
        to = m.int(Math.floor((m.cols * 2) / 3), m.cols - 3);
      for (let x = from; x <= to; x++) m.set(x, line[x], 'p');
    },
    cave(m, floor = 'a') {
      // Autómata celular: empieza con ruido y se suaviza hasta formar galerías.
      // Si sale muy cerrada, se repite con menos roca.
      const at = (g, x, y) => m.inside(x, y) && g[y * m.cols + x];
      let seen, best, bestSize;
      for (let attempt = 0; attempt < 6; attempt++) {
        let open = [];
        for (let y = 0; y < m.rows; y++)
          for (let x = 0; x < m.cols; x++)
            open.push(x > 0 && y > 0 && x < m.cols - 1 && y < m.rows - 1 && m.R() > 0.44 - attempt * 0.03);
        for (let pass = 0; pass < 4; pass++)
          open = open.map((_, i) => {
            const x = i % m.cols,
              y = (i / m.cols) | 0;
            if (x === 0 || y === 0 || x === m.cols - 1 || y === m.rows - 1) return false;
            let n = 0;
            for (let dy = -1; dy <= 1; dy++)
              for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(open, x + dx, y + dy)) n++;
            return n >= 5 || (n >= 4 && at(open, x, y));
          });
        // Solo queda la galería más grande: nadie arranca encerrado.
        seen = new Int32Array(m.cols * m.rows);
        best = 0;
        bestSize = 0;
        let id = 0;
        open.forEach((o, i) => {
          if (!o || seen[i]) return;
          id++;
          let size = 0;
          const stack = [i];
          seen[i] = id;
          while (stack.length) {
            const c = stack.pop(),
              x = c % m.cols,
              y = (c / m.cols) | 0;
            size++;
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const j = (y + dy) * m.cols + x + dx;
              if (at(open, x + dx, y + dy) && !seen[j]) {
                seen[j] = id;
                stack.push(j);
              }
            }
          }
          if (size > bestSize) {
            bestSize = size;
            best = id;
          }
        });
        if (bestSize >= m.cols * m.rows * 0.4) break;
      }
      m.each((x, y) => m.set(x, y, seen[y * m.cols + x] === best && best ? floor : 'r'));
      m.scatter('d', 0.06, (c, x, y) => c === floor && m.near(x, y, ['r']));
      if (floor === 'a' && m.R() < 0.7) {
        const spots = [];
        m.each((x, y, c) => c === floor && !m.near(x, y, ['r'], 2) && spots.push([x, y]));
        if (spots.length) {
          const [px, py] = spots[m.int(0, spots.length - 1)];
          m.blob(px, py, 2, 'w', c => c === floor);
        }
      }
    },
    lava(m) {
      GEN.cave(m, 'd');
      m.each((x, y, c) => {
        if (c === 'd' && m.noise(x, y, 4, 99) > 0.42) m.set(x, y, 'a');
      });
      const line = m.meander(m.cols, m.rows, 100, 0.25);
      m.band(line, m.int(2, 3), 'l', true, c => c !== 'r');
      // Pasos para cruzar.
      for (let i = 0, n = m.int(1, 2); i < n; i++) {
        const x = m.int(3, m.cols - 4);
        for (let y = 0; y < m.rows; y++) if (m.get(x, y) === 'l') m.set(x, y, 'd');
      }
    },
    dungeon,
    ruins(m) {
      m.fill('g');
      forest(m, 0.6);
      const horizontal = m.cols >= m.rows,
        line = m.meander(horizontal ? m.cols : m.rows, horizontal ? m.rows : m.cols, 110, 0.15);
      m.band(line, 2, 'a', horizontal);
      const made = [];
      for (let tries = 0; tries < 80 && made.length < (m.cols > 30 ? 4 : 3); tries++) {
        const w = m.int(5, 9),
          h = m.int(4, 7),
          x = m.int(1, m.cols - w - 1),
          y = m.int(1, m.rows - h - 1);
        if (
          x < 1 ||
          y < 1 ||
          made.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)
        )
          continue;
        made.push({ x, y, w, h });
        for (let j = y; j < y + h; j++)
          for (let i = x; i < x + w; i++) {
            const edge = i === x || j === y || i === x + w - 1 || j === y + h - 1,
              roll = m.R();
            if (edge) m.set(i, j, roll < 0.6 ? '#' : roll < 0.85 ? 'd' : 'g');
            else m.set(i, j, roll < 0.7 ? 'f' : roll < 0.85 ? 'd' : 'g');
          }
      }
      m.scatter('d', 0.02, c => c === 'g');
      m.scatter('r', 0.01, c => c === 'g');
    },
    tavern(m, opt = {}) {
      const floorsN = Math.max(1, Math.min(3, Math.trunc(opt.floors) || 2)),
        cellar = Boolean(opt.cellar);
      m.fill('g');
      // La calle abajo y el edificio ocupando el resto (después se espeja todo al azar, piso por piso igual).
      for (let y = m.rows - 3; y < m.rows; y++) for (let x = 0; x < m.cols; x++) m.set(x, y, 'a');
      const x0 = m.int(1, 3),
        y0 = m.int(1, 2),
        x1 = m.cols - 1 - m.int(1, 3),
        y1 = m.rows - 5,
        ix0 = x0 + 1,
        ix1 = x1 - 1,
        iy0 = y0 + 1,
        iy1 = y1 - 1,
        W = ix1 - ix0 + 1,
        H = iy1 - iy0 + 1;
      const shell = (k, floor) => {
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) k.set(x, y, x === x0 || y === y0 || x === x1 || y === y1 ? '#' : floor);
      };
      // Escaleras: en el rincón de abajo a la derecha, una al lado de la otra; la del sótano, en el depósito.
      const UP = [ix1, iy1],
        UP2 = [ix1 - 1, iy1],
        DOWN = [ix1, iy0];
      const wood = c => c === 'm',
        // Casillas que tienen que quedar libres: frente a cada puerta y junto a las escaleras.
        keep = (k, x, y, w = 1, h = 1) => k.hold(x, y, w, h);

      // ----- Planta baja -----
      shell(m, 'm');
      const bh = H < 8 ? 2 : H < 12 ? 3 : 4,
        split = iy0 + bh,
        kx = ix0 + Math.max(3, Math.round(W * (0.36 + m.R() * 0.12)));
      for (let x = ix0; x <= ix1; x++) m.set(x, split, '#');
      for (let y = iy0; y < split; y++) m.set(kx, y, '#');
      for (let y = iy0; y < split; y++) for (let x = ix0; x < kx; x++) m.set(x, y, 'f');
      const kDoor = m.int(ix0 + 1, kx - 1),
        sDoor = m.int(kx + 2, ix1 - 3),
        entrance = m.int(ix0 + 2, Math.max(ix0 + 2, ix1 - 4));
      m.set(kDoor, split, 'D');
      m.set(sDoor, split, 'D');
      m.set(entrance, y1, 'D');
      for (const d of [kDoor, sDoor]) {
        keep(m, d, split - 1);
        keep(m, d, split + 1);
      }
      keep(m, entrance, iy1 - 1, 1, 2);
      keep(m, ix1 - 2, iy1 - 1, 3, 2);
      m.set(...UP, 'S');
      if (floorsN > 2) m.set(...UP2, 'S');
      if (cellar) {
        m.set(...DOWN, 'S');
        keep(m, ix1 - 1, iy0, 2, 2);
      }
      // Cocina: fuego, caldero, estante y una mesa de trabajo.
      const stone = c => c === 'f';
      m.put(ix0, iy0, 'stove', 0, stone);
      m.put(ix0 + 1, iy0, 'cauldron', 0, stone);
      m.put(kx - 2, iy0, 'shelf', 0, stone);
      if (bh >= 3) m.put(ix0, split - 1, m.pick(['sacks', 'crate', 'barrel']), 0, stone);
      if (bh >= 3 && kx - ix0 >= 5) m.put(ix0 + 2, iy0 + 1, 'table2', 0, stone);
      // Depósito: toneles y cajones contra la pared del fondo.
      for (let x = kx + 1; x <= ix1 - (cellar ? 2 : 0);) {
        const id = m.pick(['barrel', 'barrels', 'keg', 'crate', 'crates', 'sacks', 'barrel']),
          w = P.get(id).w;
        if (m.R() < 0.8) m.put(x, iy0, id, 0, wood);
        x += w;
      }
      if (bh >= 3)
        for (let x = kx + 1; x <= ix1; x++)
          if (m.R() < 0.3) m.put(x, split - 1, m.pick(['barrel', 'crate', 'sacks']), 0, wood);
      // Barra frente a la cocina, con toneles detrás y banquetas delante.
      const common = iy1 - split,
        deep = common >= 5,
        by = split + (deep ? 2 : 1),
        barLen = Math.max(3, Math.min(8, kx - ix0));
      for (let x = ix0; x < ix0 + barLen; x++) {
        if (deep && x === kDoor) continue; // el paso del cantinero a la cocina
        m.put(x, by, 'bar', 0, wood);
        if (m.R() < 0.7) m.put(x, by + 1, 'stool', 0, wood);
      }
      if (deep)
        for (let x = ix0; x < ix0 + barLen - 1; x++)
          if (x !== kDoor && x + 1 !== kDoor && m.R() < 0.5) {
            m.put(x, split + 1, m.pick(['keg', 'barrels', 'shelf']), 0, wood);
            x++;
          }
      keep(m, ix0, by + 1, barLen + 1, 1);
      // Hogar contra la pared del depósito, con su alfombra.
      let hx = Math.min(ix1 - 3, Math.max(kx + 1, sDoor + 2));
      if (hx + 1 >= ix1 || hx <= sDoor) hx = kx + 1 === sDoor ? sDoor + 1 : kx + 1;
      if (m.put(hx, split + 1, 'hearth', 0, wood) && common >= 4) {
        m.put(Math.max(ix0, Math.min(ix1 - 2, hx - 1)), split + 2, 'rug', 0, wood);
        keep(m, hx, split + 2, 2, 1);
      }
      // Mesas: se prueban conjuntos (mesa y sus sillas) casilla por casilla, dejando un paso entre ellos.
      const room = (x, y, w, h) => {
        for (let j = -1; j <= h; j++)
          for (let i = -1; i <= w; i++) {
            const c = m.get(x + i, y + j),
              border = i < 0 || j < 0 || i === w || j === h;
            if (border ? c === 'm' && !m.free(x + i, y + j) && false : c !== 'm' || !m.free(x + i, y + j)) return false;
          }
        return true;
      };
      const SETS = [
        // [ancho, alto, piezas [dx, dy, id, giro, probabilidad]]
        [
          3,
          3,
          [
            [1, 1, 'table'],
            [1, 0, 'chair', 0, 0.8],
            [1, 2, 'chair', 2, 0.8],
            [0, 1, 'chair', 3, 0.6],
            [2, 1, 'chair', 1, 0.6],
          ],
        ],
        [
          2,
          3,
          [
            [0, 1, 'table2'],
            [0, 0, 'bench'],
            [0, 2, 'bench'],
          ],
        ],
        [
          4,
          4,
          [
            [1, 1, 'table4'],
            [1, 0, 'chair', 0, 0.9],
            [2, 0, 'chair', 0, 0.7],
            [1, 3, 'chair', 2, 0.9],
            [2, 3, 'chair', 2, 0.7],
            [0, 1, 'chair', 3, 0.7],
            [3, 2, 'chair', 1, 0.7],
          ],
        ],
        [
          3,
          2,
          [
            [1, 0, 'table'],
            [0, 0, 'stool', 0, 0.9],
            [2, 0, 'stool', 0, 0.9],
            [1, 1, 'stool', 0, 0.6],
          ],
        ],
      ];
      for (let y = split + 1; y <= iy1; y++)
        for (let x = ix0; x <= ix1; x++) {
          const set = SETS[m.R() < 0.14 && common >= 6 ? 2 : m.pick([0, 0, 1, 1, 3])];
          if (m.R() < 0.75 && room(x, y, set[0], set[1])) {
            for (const [dx, dy, id, rot = 0, chance = 1] of set[2])
              if (m.R() < chance) m.put(x + dx, y + dy, id, rot, wood);
            m.hold(x - 1, y - 1, set[0] + 2, set[1] + 2);
          }
        }
      // Afuera: cartel y farol junto a la puerta, y la calle con su carro.
      m.props.push([entrance + 1, y1 + 1, 'sign', 0], [entrance - 1, y1 + 1, 'lamp', 0]);
      m.retake();
      const dirt = c => c === 'a',
        grass = c => c === 'g';
      for (let n = 0, tries = 0; n < 3 && tries < 30; tries++)
        if (
          m.put(
            m.int(1, m.cols - 3),
            m.int(m.rows - 2, m.rows - 1),
            m.pick(['cart', 'hay', 'trough', 'barrel', 'crates']),
            0,
            dirt,
          )
        )
          n++;
      m.scatter('t', 0.25, (c, x) => c === 'g' && (x < x0 || x > x1));
      for (let n = 0, tries = 0; n < 4 && tries < 40; tries++)
        if (
          m.put(
            m.int(0, m.cols - 2),
            m.int(0, y1),
            m.pick(['bush', 'woodpile', 'barrel', 'stump', 'well', 'hay']),
            0,
            grass,
          )
        )
          n++;

      // ----- Pisos de arriba: un pasillo y habitaciones -----
      const floors = [{ name: 'Planta baja', m, ambient: 'tavern', links: {} }];
      const bedroom = (k, rx0, ry0, rx1, ry1, doorX, below, grand) => {
        // `below`: la puerta está abajo (la cama va contra la pared de arriba). Si no, todo al revés.
        const w = rx1 - rx0 + 1,
          h = ry1 - ry0 + 1,
          at = (lx, ly, id, rot = 0) => {
            const [pw, ph] = P.footprint(id, rot);
            return (
              k.put(
                rx0 + lx,
                below ? ry0 + ly : ry1 - ly - (ph - 1),
                id,
                below || rot % 2 ? rot : (rot + 2) & 3,
                wood,
              ) && pw
            );
          };
        k.hold(doorX, below ? ry1 : ry0);
        if (h >= 3 && w >= 3 && k.R() < 0.5)
          at(Math.max(0, Math.floor((w - 2) / 2)), Math.max(1, h - 3), w >= 5 && k.R() < 0.5 ? 'rug' : 'rug2', 0);
        const big = grand || (w >= 5 && k.R() < 0.35);
        let x = k.R() < 0.5 ? 0 : Math.max(0, w - (big ? 2 : 1) - (w >= 4 ? 1 : 0));
        if (h < 2) return at(0, 0, 'chest');
        at(x, 0, big ? 'bed2' : 'bed');
        const side = x + (big ? 2 : 1) < w ? x + (big ? 2 : 1) : x - 1;
        if (side >= 0) at(side, 0, k.pick(['chest', 'candles', 'chest', 'stool']));
        // El resto de la pared del fondo: ropero, escritorio o biblioteca.
        for (let lx = 0; lx + 1 < w; lx++)
          if (
            k.R() < 0.6 &&
            at(lx, 0, k.pick(grand ? ['wardrobe', 'bookshelf', 'desk'] : ['wardrobe', 'desk', 'shelf']))
          )
            lx += 2;
        if (grand && h >= 4 && k.R() < 0.35) at(w - 1, h - 3, 'tub', 0);
        if (h >= 4 && k.R() < 0.5) at(k.int(0, w - 1), h - 1, k.pick(['chair', 'stool', 'crate', 'barrel']), 2);
      };
      const upper = idx => {
        const k = make(m.cols, m.rows, (opt.seed + idx * 7919) >>> 0),
          top = idx === floorsN - 1;
        shell(k, 'm');
        const rooms = (ax, bx, wallY, ry0, ry1, below) => {
          // Parte el ancho en habitaciones de 3 a 6 casillas, con una puerta cada una hacia el pasillo.
          let x = ax;
          while (x <= bx) {
            let w = top && k.R() < 0.4 ? k.int(5, 7) : k.int(3, 5);
            if (bx - (x + w) < 4) w = bx - x + 1;
            const rx1 = x + w - 1;
            if (rx1 < bx) for (let y = ry0; y <= ry1; y++) k.set(rx1 + 1, y, '#');
            const door = k.int(x + (w > 2 ? 1 : 0), rx1 - (w > 3 ? 1 : 0));
            k.set(door, wallY, 'D');
            k.hold(door, below ? wallY + 1 : wallY - 1);
            bedroom(k, x, ry0, rx1, ry1, door, below, top && w >= 5);
            x = rx1 + 2;
          }
        };
        if (H < 10) {
          // Edificio bajo: pasillo abajo y habitaciones arriba.
          const wallY = iy1 - 1;
          for (let x = ix0; x <= ix1; x++) k.set(x, wallY, '#');
          rooms(ix0, ix1, wallY, iy0, wallY - 1, true);
        } else {
          // Pasillo al medio, habitaciones a los dos lados y el descanso de la escalera a la derecha.
          const cy = iy0 + Math.floor((H - 2) / 2);
          for (let x = ix0; x <= ix1; x++) k.set(x, cy - 1, '#');
          for (let x = ix0; x <= ix1 - 3; x++) k.set(x, cy + 2, '#');
          for (let y = cy + 2; y <= iy1; y++) k.set(ix1 - 2, y, '#');
          rooms(ix0, ix1, cy - 1, iy0, cy - 2, true);
          rooms(ix0, ix1 - 3, cy + 2, cy + 3, iy1, false);
          if (k.R() < 0.7) k.put(ix0 + 1, cy, 'rug', 0, wood);
          k.put(ix1, cy + 3 <= iy1 - 2 ? cy + 3 : cy, k.pick(['candles', 'barrel', 'crate']), 0, wood);
        }
        // Lo de afuera del edificio no existe en un piso alto.
        k.each((x, y) => {
          if (x < x0 || x > x1 || y < y0 || y > y1) k.set(x, y, '.');
        });
        const stairsDown = idx === 1 ? UP : UP2;
        k.set(...stairsDown, 'S');
        const links = { [stairsDown.join(',')]: idx - 1 };
        if (idx < floorsN - 1) {
          k.set(...UP2, 'S');
          links[UP2.join(',')] = idx + 1;
        }
        // Nada delante de las escaleras.
        k.props = k.props.filter(([px, py, id, rot]) => {
          const [w, h] = P.footprint(id, rot);
          return P.get(id).flat || px + w <= ix1 - 2 || py + h <= iy1 - (H < 10 ? 0 : 1);
        });
        return { name: ['', 'Primer piso', 'Segundo piso'][idx], m: k, ambient: '', links };
      };
      floors[0].links[UP.join(',')] = floorsN > 1 ? 1 : null;
      if (floorsN > 2) floors[0].links[UP2.join(',')] = null; // la segunda escalera de la planta baja es de adorno
      for (let idx = 1; idx < floorsN; idx++) floors.push(upper(idx));
      if (floorsN > 2) {
        // Con tres pisos: planta baja → primero por UP; primero → segundo por UP2. En la planta baja queda una sola.
        m.set(...UP2, 'm');
        delete floors[0].links[UP2.join(',')];
      }
      if (floorsN < 2) delete floors[0].links[UP.join(',')];
      if (cellar) {
        const k = make(m.cols, m.rows, (opt.seed + 104729) >>> 0),
          stoneFloor = c => c === 'f';
        k.fill('.');
        shell(k, 'f');
        k.set(...DOWN, 'S');
        k.hold(ix1 - 1, iy0, 2, 2);
        for (let y = iy0 + 2; y <= iy1 - 2; y += 4)
          for (let x = ix0 + 3; x <= ix1 - 3; x += 5) k.put(x, y, 'pillar', 0, stoneFloor);
        for (let x = ix0; x <= ix1 - 3;) {
          const id = k.pick(['keg', 'keg', 'barrels', 'barrel', 'crates', 'shelf']);
          if (k.R() < 0.8) k.put(x, iy0, id, 0, stoneFloor);
          x += P.get(id).w;
        }
        for (let x = ix0; x <= ix1;) {
          const id = k.pick(['crates', 'crate', 'sacks', 'barrel', 'barrels', 'chest']);
          if (k.R() < 0.6) k.put(x, iy1, id, 0, stoneFloor);
          x += P.get(id).w;
        }
        for (const [cx, cy, rot] of [
          [ix0, iy1, 3],
          [ix1, iy1, 2],
          [ix0, iy0, 0],
        ])
          if (k.R() < 0.7) k.props.push([cx, cy, 'web', rot]);
        for (let n = 0; n < 4 + Math.round(W / 4); n++)
          k.put(
            k.int(ix0 + 1, ix1 - 2),
            k.int(iy0 + 2, iy1 - 2),
            k.pick(['table2', 'bones', 'crates', 'candles', 'barrels', 'keg', 'sacks']),
            k.int(0, 1),
            stoneFloor,
          );
        floors[0].links[DOWN.join(',')] = floors.length;
        floors.push({ name: 'Sótano', m: k, ambient: 'cave', links: { [DOWN.join(',')]: 0 } });
      }
      // Todo el edificio se espeja igual, piso por piso.
      const flipH = m.R() < 0.5,
        flipV = m.R() < 0.5;
      for (const f of floors) {
        if (flipH) mirror(f.m, true);
        if (flipV) mirror(f.m, false);
        f.links = Object.fromEntries(
          Object.entries(f.links).map(([key, to]) => {
            const [x, y] = key.split(',').map(Number);
            return [(flipH ? m.cols - 1 - x : x) + ',' + (flipV ? m.rows - 1 - y : y), to];
          }),
        );
      }
      return { floors };
    },
    village(m) {
      m.fill('g');
      // Dos caminos que se cruzan en una plaza empedrada con su pozo.
      const h = m.meander(m.cols, m.rows, 120, 0.1),
        v = m.meander(m.rows, m.cols, 121, 0.1);
      m.band(h, 2, 'a', true);
      m.band(v, 2, 'a', false);
      const px = v[Math.min(m.rows - 1, h[Math.floor(m.cols / 2)])],
        py = h[Math.min(m.cols - 1, px)];
      for (let y = py - 2; y <= py + 3; y++)
        for (let x = px - 3; x <= px + 3; x++) if (m.inside(x, y)) m.set(x, y, 'f');
      // El pozo del medio de la plaza es una pieza (con su brocal), no un charco.
      m.put(px, py, 'well', 0, c => c === 'f');
      // Casas: paredes, piso de madera y una puerta hacia el camino más cercano.
      const houses = [];
      for (let tries = 0; tries < 1500 && houses.length < Math.round((m.cols * m.rows) / 85); tries++) {
        // En un mapa chico, o si no entran, las casas se achican.
        const snug = m.cols < 24 || tries > 600,
          w = snug ? m.int(4, 6) : m.int(5, 8),
          hh = snug ? m.int(4, 5) : m.int(5, 7),
          x = m.int(1, m.cols - w - 1),
          y = m.int(1, m.rows - hh - 1);
        let clear = x >= 1 && y >= 1;
        for (let j = y - 1; clear && j <= y + hh; j++)
          for (let i = x - 1; i <= x + w; i++) if (m.get(i, j) !== 'g') clear = false;
        if (!clear) continue;
        // Tiene que quedar cerca de un camino.
        let close = false;
        for (let j = y - 3; j <= y + hh + 2; j++)
          for (let i = x - 3; i <= x + w + 2; i++) if (m.get(i, j) === 'a' || m.get(i, j) === 'f') close = true;
        if (!close) continue;
        houses.push({ x, y, w, h: hh });
        for (let j = y; j < y + hh; j++)
          for (let i = x; i < x + w; i++)
            m.set(i, j, i === x || j === y || i === x + w - 1 || j === y + hh - 1 ? '#' : 'm');
      }
      for (const r of houses) {
        // Puerta en el lado que mira al camino más cercano, y un senderito hasta él.
        const sides = [
          [r.x + m.int(1, r.w - 2), r.y, 0, -1],
          [r.x + m.int(1, r.w - 2), r.y + r.h - 1, 0, 1],
          [r.x, r.y + m.int(1, r.h - 2), -1, 0],
          [r.x + r.w - 1, r.y + m.int(1, r.h - 2), 1, 0],
        ]
          .map(([dx, dy, sx, sy]) => {
            let n = 1;
            while (n < 12 && m.get(dx + sx * n, dy + sy * n) === 'g') n++;
            const hit = m.get(dx + sx * n, dy + sy * n);
            return { dx, dy, sx, sy, n: hit === 'a' || hit === 'f' ? n : 99 };
          })
          .sort((a, b) => a.n - b.n)[0];
        m.set(sides.dx, sides.dy, 'D');
        if (sides.n < 99)
          for (let n = 1; n < sides.n; n++) m.set(sides.dx + sides.sx * n, sides.dy + sides.sy * n, 'a');
      }
      // Cada casa es algo: la más grande, la del anciano; después herrería, almacén, capilla y hogares.
      const kinds = ['elder', 'smithy', 'shop', 'chapel'];
      [...houses]
        .sort((a, b) => b.w * b.h - a.w * a.h)
        .forEach((r, i) => {
          const kind = kinds[i] || m.pick(['home', 'home', 'farm']),
            [wall, center] = HOUSES[kind];
          fitOut(m, r.x + 1, r.y + 1, r.x + r.w - 2, r.y + r.h - 2, wall, center);
          // Afuera: huerta junto a las granjas, leña y barriles contra la pared, cartel en los negocios.
          const grass = c => c === 'g';
          if (kind === 'farm' || m.R() < 0.3)
            m.put(r.x + m.int(0, 2), r.y + r.h + 1, 'crops', 0, grass) || m.put(r.x + r.w + 1, r.y, 'crops', 0, grass);
          if (m.R() < 0.7)
            m.put(r.x - 1, r.y + m.int(1, r.h - 2), m.pick(['woodpile', 'barrel', 'hay', 'crate', 'bush']), 0, grass);
          if (m.R() < 0.5)
            m.put(r.x + r.w, r.y + m.int(1, r.h - 2), m.pick(['barrel', 'bush', 'trough', 'hay']), 0, grass);
        });
      // La plaza: puestos de feria alrededor del pozo y un farol en cada punta.
      const paved = c => c === 'f';
      for (const [dx, dy] of [
        [-3, -2],
        [2, 3],
        [-3, 3],
        [2, -2],
      ])
        if (m.R() < 0.75) m.put(px + dx, py + dy, m.pick(['stall', 'stall', 'cart', 'crates']), 0, paved);
      for (const [dx, dy] of [
        [-1, -1],
        [1, 1],
      ])
        m.put(px + dx * 2, py + dy * 2, 'lamp', 0, paved);
      forest(m, 0.62, 5);
      m.scatter('d', 0.01, c => c === 'g');
    },
    castle(m, opt = {}) {
      const floorsN = Math.max(1, Math.min(3, Math.trunc(opt.floors) || 1)),
        cellar = Boolean(opt.cellar);
      m.fill('g');
      forest(m, 0.66, 6);
      // Foso, muralla y patio.
      const mx0 = 1,
        my0 = 1,
        mx1 = m.cols - 2,
        my1 = m.rows - 2,
        x0 = mx0 + 2,
        y0 = my0 + 2,
        x1 = mx1 - 2,
        y1 = my1 - 2;
      for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) m.set(x, y, 'w');
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) m.set(x, y, x === x0 || y === y0 || x === x1 || y === y1 ? '#' : 'a');
      m.each((x, y, c) => {
        if (c === 'a' && m.noise(x, y, 4, 130) > 0.62) m.set(x, y, 'g');
      });
      // En un castillo chico no hay lugar para separar la torre del homenaje: se apoya en la muralla misma.
      const tight = y1 - y0 < 12;
      // Torres en las esquinas: macizas por fuera, con un cuarto adentro.
      for (const [tx, ty] of [
        [x0, y0],
        [x1 - 2, y0],
        [x0, y1 - 2],
        [x1 - 2, y1 - 2],
      ]) {
        for (let y = ty - 1; y <= ty + 3; y++)
          for (let x = tx - 1; x <= tx + 3; x++) if (x >= mx0 && y >= my0 && x <= mx1 && y <= my1) m.set(x, y, '#');
        for (let y = ty; y <= ty + 2; y++) for (let x = tx; x <= tx + 2; x++) m.set(x, y, 'f');
        const ix = tx === x0 ? tx + 3 : tx - 1,
          iy = ty + 1;
        // En un castillo chico la torre del homenaje tapa el costado de las torres del fondo: se entra por abajo.
        if (tight && ty === y0) m.set(tx + 1, ty + 3, 'D');
        else m.set(ix, iy, 'D');
        fitOut(m, tx, ty, tx + 2, ty + 2, [
          m.pick(['rack', 'barrels', 'crates']),
          ['barrel', 0.6],
          ['bed', 0.4],
          ['chest', 0.3],
        ]);
      }
      const TOWERS = [
        [x0, y0],
        [x1 - 2, y0],
        [x0, y1 - 2],
        [x1 - 2, y1 - 2],
      ];
      // Puerta principal abajo, con su puente sobre el foso y el camino que llega.
      const gate = m.int(x0 + 5, x1 - 6);
      for (let d = 0; d < 2; d++) {
        m.set(gate + d, y1, 'D');
        for (let y = y1 + 1; y <= my1; y++) m.set(gate + d, y, 'm');
        for (let y = my1 + 1; y < m.rows; y++) m.set(gate + d, y, 'a');
        for (let y = y1 - 3; y < y1; y++) m.set(gate + d, y, 'a');
      }
      // Torre del homenaje contra la muralla del fondo, con salón de piedra y una cámara.
      const kw = Math.max(5, Math.min(x1 - x0 - 7, Math.max(7, Math.round((x1 - x0) * 0.4)))),
        kh = tight ? 4 : Math.max(5, Math.round((y1 - y0) * 0.4)),
        kx = m.int(x0 + 4, Math.max(x0 + 4, x1 - kw - 4)),
        ky = tight ? y0 : y0 + 2;
      for (let y = ky; y < ky + kh; y++)
        for (let x = kx; x < kx + kw; x++)
          m.set(x, y, x === kx || y === ky || x === kx + kw - 1 || y === ky + kh - 1 ? '#' : 'f');
      // Con lugar, una pared separa el salón de la cámara; si no, es una sola sala.
      const split = kw >= 7,
        wall = split ? kx + Math.round(kw * 0.62) : kx + kw - 1;
      if (split) for (let y = ky + 1; y < ky + kh - 1; y++) m.set(wall, y, '#');
      // Las torres de arriba, si quedaron pegadas a las de abajo, se comunican con ellas.
      if (tight) for (const tx of [x0, x1 - 2]) if (m.get(tx + 1, y0 + 4) === '#') m.set(tx + 1, y0 + 4, 'D');
      // Escaleras de la torre: dos en el salón (subir) y una en la cámara (bajar a las mazmorras).
      const K1 = [kx + 1, ky + 1],
        K2 = [kx + 2, ky + 1],
        KD = [kx + kw - 2, ky + 1],
        kix1 = kx + kw - 2,
        kiy1 = ky + kh - 2;
      if (split) m.set(wall, m.int(ky + 2, Math.max(ky + 2, kiy1)), 'D');
      m.set(m.int(kx + 2, Math.max(kx + 2, wall - 1)), ky + kh - 1, 'D');
      m.set(...K1, 'S');
      if (cellar) m.set(...KD, 'S');
      // Gran salón: trono, mesas largas, hogar y armas en las paredes. La cámara de al lado es cocina y despensa.
      fitOut(
        m,
        kx + 1,
        ky + 1,
        wall - 1,
        kiy1,
        ['throne', 'hearth', ['rack', 0.7], ['brazier', 0.6], ['statue', 0.4]],
        ['table2', ['table2', 0.6], ['rug', 0.5]],
      );
      fitOut(
        m,
        wall + 1,
        ky + 1,
        kix1,
        kiy1,
        ['stove', 'barrels', ['shelf', 0.7], ['sacks', 0.6], ['crate', 0.5]],
        [['table', 0.5]],
      );
      // Establo de madera y pozo en el patio.
      const sx = kx > (x0 + x1) / 2 ? x0 + 4 : x1 - 7,
        sy = y1 - 4;
      for (let y = sy; y < sy + 2; y++)
        for (let x = sx; x < sx + 4; x++) if (m.get(x, y) === 'a' || m.get(x, y) === 'g') m.set(x, y, 'm');
      const planks = c => c === 'm';
      m.put(sx, sy, 'hay', 0, planks);
      m.put(sx + 2, sy, 'trough', 0, planks);
      m.put(sx + 1, sy + 1, m.pick(['hay', 'barrel', 'sacks']), 0, planks);
      const spots = [];
      m.each(
        (x, y, c) =>
          (c === 'a' || c === 'g') && x > x0 + 4 && x < x1 - 4 && y > ky + kh + 1 && y < y1 - 5 && spots.push([x, y]),
      );
      if (spots.length) m.put(...spots[m.int(0, spots.length - 1)], 'well', 0);
      m.scatter('d', 0.02, c => c === 'a');

      // ----- Pisos de arriba y mazmorras -----
      const floors = [
        { name: floorsN > 1 || cellar ? 'Patio y planta baja' : 'Castillo', m, ambient: 'wind', links: {} },
      ];
      const keepShell = (k, floor) => {
        for (let y = ky; y < ky + kh; y++)
          for (let x = kx; x < kx + kw; x++)
            k.set(x, y, x === kx || y === ky || x === kx + kw - 1 || y === ky + kh - 1 ? '#' : floor);
      };
      if (floorsN > 1) {
        // Primer piso: el camino de ronda sobre la muralla, las torres y los aposentos del señor.
        const k = make(m.cols, m.rows, (opt.seed + 7919) >>> 0);
        k.fill('.');
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) if (x === x0 || y === y0 || x === x1 || y === y1) k.set(x, y, 'f');
        for (const [tx, ty] of TOWERS) {
          for (let y = ty - 1; y <= ty + 3; y++)
            for (let x = tx - 1; x <= tx + 3; x++)
              if (x >= mx0 && y >= my0 && x <= mx1 && y <= my1)
                k.set(x, y, x >= tx && x <= tx + 2 && y >= ty && y <= ty + 2 ? 'f' : '#');
          // Una puerta hacia cada tramo de muralla que llega a la torre.
          k.set(tx === x0 ? tx + 3 : tx - 1, ty === y0 ? y0 : y1, 'D');
          k.set(tx === x0 ? x0 : x1, ty === y0 ? ty + 3 : ty - 1, 'D');
          fitOut(k, tx, ty, tx + 2, ty + 2, [k.pick(['rack', 'crates', 'bed']), ['barrel', 0.6], ['brazier', 0.4]]);
        }
        const walk = c => c === 'f';
        for (let n = 0, tries = 0; n < 6 && tries < 60; tries++) {
          const along = k.R() < 0.5,
            x = along ? k.int(x0 + 5, x1 - 5) : k.pick([x0, x1]),
            y = along ? k.pick([y0, y1]) : k.int(y0 + 5, y1 - 5);
          if (
            !k.near(x, y, ['D'], 2) &&
            k.put(x, y, k.pick(['brazier', 'barrel', 'crate', 'rack']), along ? 0 : 1, walk)
          )
            n++;
        }
        keepShell(k, 'm');
        const wall2 = kx + Math.round(kw * 0.45),
          bx = kix1;
        for (let y = ky + 1; y <= kiy1; y++) k.set(wall2, y, '#');
        k.set(wall2, k.int(ky + 2, Math.max(ky + 2, kiy1)), 'D');
        // Pasarela de madera de la torre a la muralla del fondo.
        if (tight) {
          // Sin separación: se sale por el costado, a un tablón que sube a la muralla o directo a la torre vecina.
          k.set(kx + kw - 1, ky + 1, 'D');
          k.set(kx + kw, ky + 1, k.get(kx + kw, ky + 1) === '#' ? 'D' : 'm');
        } else {
          k.set(bx, ky, 'D');
          k.set(bx, y0 + 1, 'm');
        }
        k.set(...K1, 'S');
        const links = { [K1.join(',')]: 0 };
        if (floorsN > 2) {
          k.set(...K2, 'S');
          links[K2.join(',')] = 2;
        }
        fitOut(
          k,
          kx + 1,
          ky + 1,
          wall2 - 1,
          kiy1,
          ['bookshelf', 'desk', ['shelf', 0.5], ['candles', 0.6]],
          [['rug2', 0.5]],
        );
        fitOut(
          k,
          wall2 + 1,
          ky + 1,
          kix1,
          kiy1,
          [kix1 - wall2 >= 2 ? 'bed2' : 'bed', 'wardrobe', 'chest', ['hearth', 0.8], ['desk', 0.5], ['tub', 0.3]],
          [
            ['rug', 0.6],
            ['table', 0.4],
          ],
        );
        floors[0].links[K1.join(',')] = 1;
        floors.push({ name: 'Murallas y aposentos', m: k, ambient: 'wind', links });
      }
      if (floorsN > 2) {
        // Lo alto de la torre: capilla y, tras una puerta trabada, el tesoro.
        const k = make(m.cols, m.rows, (opt.seed + 15838) >>> 0);
        k.fill('.');
        keepShell(k, 'm');
        const wallT = kx + Math.max(4, Math.round(kw * 0.62));
        if (wallT < kix1) {
          for (let y = ky + 1; y <= kiy1; y++) k.set(wallT, y, '#');
          k.set(wallT, k.int(ky + 2, Math.max(ky + 2, kiy1)), 'L');
          fitOut(k, wallT + 1, ky + 1, kix1, kiy1, [
            'chest',
            'chest',
            ['sacks', 0.8],
            ['crates', 0.6],
            ['rack', 0.5],
            ['statue', 0.3],
          ]);
        }
        k.set(...K2, 'S');
        fitOut(
          k,
          kx + 1,
          ky + 1,
          Math.min(wallT, kix1 + 1) - 1,
          kiy1,
          ['altar', 'candles', ['candles', 0.7], ['statue', 0.6], ['bookshelf', 0.4]],
          ['bench', ['bench', 0.7], ['rug', 0.5]],
        );
        floors.push({ name: 'Lo alto de la torre', m: k, ambient: 'wind', links: { [K2.join(',')]: 1 } });
      }
      if (cellar) {
        // Mazmorras bajo la torre: sala de guardia junto a la escalera y un pasillo de celdas trabadas.
        const k = make(m.cols, m.rows, (opt.seed + 104729) >>> 0),
          cx0 = Math.max(x0 + 2, kx - 3),
          cx1 = kx + kw - 1,
          cy0 = ky,
          cy1 = Math.min(y1 - 2, ky + kh + 4);
        k.fill('.');
        for (let y = cy0; y <= cy1; y++)
          for (let x = cx0; x <= cx1; x++) k.set(x, y, x === cx0 || y === cy0 || x === cx1 || y === cy1 ? '#' : 'f');
        k.set(...KD, 'S');
        const gx = cx1 - 4, // pared entre las celdas y la guardia
          cr = Math.floor((cy0 + cy1) / 2);
        if (cy1 - cy0 >= 8 && gx - cx0 >= 5) {
          for (let y = cy0 + 1; y < cy1; y++) k.set(gx, y, '#');
          k.set(gx, cr, 'D');
          for (let x = cx0 + 1; x < gx; x++) {
            k.set(x, cr - 1, '#');
            k.set(x, cr + 1, '#');
          }
          for (let x = cx0 + 1; x < gx; x += 3) {
            const right = Math.min(gx - 1, x + 1);
            if (right + 1 < gx) for (let y = cy0 + 1; y < cy1; y++) if (y !== cr) k.set(right + 1, y, '#');
            k.set(x, cr - 1, 'L');
            k.set(x, cr + 1, k.R() < 0.3 ? 'D' : 'L');
            fitOut(k, x, cy0 + 1, right, cr - 2, [k.pick(['bones', 'hay', 'cage']), ['bones', 0.4], ['web', 0.4]]);
            fitOut(k, x, cr + 2, right, cy1 - 1, [k.pick(['bones', 'hay', 'coffin']), ['web', 0.5], ['bones', 0.3]]);
          }
          fitOut(
            k,
            gx + 1,
            cy0 + 1,
            cx1 - 1,
            cy1 - 1,
            ['rack', 'barrel', 'brazier', ['chest', 0.6], ['bed', 0.5], ['crates', 0.5]],
            ['table', ['cage', 0.4]],
          );
        } else
          fitOut(
            k,
            cx0 + 1,
            cy0 + 1,
            cx1 - 1,
            cy1 - 1,
            ['cage', 'cage', 'rack', 'brazier', 'bones', ['barrel', 0.6], ['web', 0.6]],
            [['table', 0.6]],
          );
        floors[0].links[KD.join(',')] = floors.length;
        floors.push({ name: 'Mazmorras', m: k, ambient: 'dungeon', links: { [KD.join(',')]: 0 } });
      }
      // Una puerta que da a un muro o al vacío se tapia.
      for (const f of floors) {
        const k = f.m,
          open = (x, y) => {
            const c = k.get(x, y);
            return c !== null && c !== '#' && c !== '.' && c !== 'w' && c !== 'W';
          };
        k.each((x, y, c) => {
          if (c === 'D' && !(open(x - 1, y) && open(x + 1, y)) && !(open(x, y - 1) && open(x, y + 1))) k.set(x, y, '#');
        });
      }
      return { floors };
    },
    ship(m) {
      m.fill('W');
      m.each((x, y) => {
        if (m.noise(x, y, 5, 140) > 0.7) m.set(x, y, 'w');
      });
      // Casco: ancho al centro, popa recta a la izquierda y proa en punta a la derecha (después se espeja al azar).
      const cy = (m.rows - 1) / 2,
        left = 2,
        right = m.cols - 3,
        half = Math.min(Math.floor(m.rows / 2) - 2, Math.max(3, Math.round(m.cols / 7))),
        deck = (x, y) => {
          if (x < left || x > right) return false;
          const t = (x - left) / (right - left),
            w =
              t < 0.12
                ? half * (0.75 + t * 2)
                : t > 0.6
                  ? half * Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2))
                  : half;
          return Math.abs(y - cy) <= w + 0.01;
        };
      m.each((x, y) => {
        if (!deck(x, y)) return;
        const edge = !deck(x - 1, y) || !deck(x + 1, y) || !deck(x, y - 1) || !deck(x, y + 1);
        m.set(x, y, edge ? '#' : 'm');
      });
      // Camarote de popa, con su puerta.
      const cabin = left + Math.max(4, Math.round((right - left) * 0.2));
      for (let y = 0; y < m.rows; y++) if (m.get(cabin, y) === 'm') m.set(cabin, y, '#');
      m.set(cabin, Math.round(cy) + m.int(-1, 1), 'D');
      // Mástiles, la escotilla de la bodega y carga en cubierta.
      for (const t of [0.42, 0.68]) m.set(Math.round(left + (right - left) * t), Math.round(cy), '#');
      const hx = Math.round(left + (right - left) * 0.55);
      for (let d = 0; d < 2; d++) if (m.get(hx + d, Math.round(cy) + 2) === 'm') m.set(hx + d, Math.round(cy) + 2, 'p');
      m.scatter('d', 0.05, (c, x, y) => c === 'm' && x > cabin + 1 && !m.near(x, y, ['D', 'p']));
      // Un bote amarrado al costado.
      const bx = Math.round(left + (right - left) * 0.3),
        by = Math.round(cy) + half + 2;
      if (by + 1 < m.rows) for (let x = bx; x < bx + 3; x++) m.set(x, by, 'm');
      if (m.R() < 0.5) mirror(m, true);
      if (m.R() < 0.5) mirror(m, false);
    },
  };
  // Espeja el mapa de izquierda a derecha (o de arriba abajo).
  function mirror(m, horizontal) {
    const copy = m.cells.slice();
    for (let y = 0; y < m.rows; y++)
      for (let x = 0; x < m.cols; x++)
        m.cells[y * m.cols + x] = copy[(horizontal ? y : m.rows - 1 - y) * m.cols + (horizontal ? m.cols - 1 - x : x)];
    if (m.props?.length && P) {
      m.props = P.mirror(m.props, m.cols, m.rows, horizontal);
      m.retake();
    }
  }

  // Genera un mapa: { type, name, cols, rows, seed, terrain } (terrain: una letra por casilla, por filas).
  // Sonido de ambiente que le va a cada tipo de mapa.
  const AMBIENT = {
    trail: 'forest',
    woods: 'forest',
    river: 'forest',
    swamp: 'forest',
    village: 'forest',
    ruins: 'wind',
    desert: 'wind',
    ice: 'wind',
    coast: 'sea',
    ship: 'sea',
    cave: 'cave',
    lava: 'cave',
    dungeon: 'dungeon',
    castle: 'wind',
    tavern: 'tavern',
  };
  const ambient = type => AMBIENT[type] || '';
  // Mapas techados: una escalera contra una pared, para unirlos con el piso de arriba o de abajo.
  const STAIRS = { ship: 'm', cave: 'f' };
  function stairs(m, floor) {
    const spots = [];
    m.each((x, y, c) => {
      if (c !== floor && !(floor === 'f' && c === 'a')) return;
      if (m.near(x, y, ['D', 'd', 'w', 'W', 'l', 'p'])) return;
      const solid = (dx, dy) => '#r'.includes(m.get(x + dx, y + dy));
      // Contra una pared de un solo lado: no tapa un pasillo.
      const sides = [solid(0, -1), solid(1, 0), solid(0, 1), solid(-1, 0)].filter(Boolean).length;
      if (sides === 1) spots.push([x, y]);
    });
    if (spots.length) m.set(...spots[m.int(0, spots.length - 1)], 'S');
  }
  // Decorado de los demás mapas: piezas contra las paredes (`wall`), sueltas en lugares abiertos (`open`)
  // y al aire libre (`out`: [códigos de terreno, piezas]). `n` = cuántas por cada 100 casillas aptas.
  const DECOR = {
    dungeon: {
      floor: 'fm',
      wall: ['barrel', 'crate', 'crates', 'rack', 'bones', 'web', 'chest', 'sacks', 'coffin', 'cage'],
      open: ['pillar', 'statue', 'brazier', 'bones', 'altar', 'table2', 'candles'],
      n: 10,
    },
    castle: {
      out: ['a', ['cart', 'hay', 'barrel', 'crates', 'trough', 'woodpile', 'anvil']],
      outN: 3,
    },
    ruins: {
      floor: 'f',
      wall: ['web', 'bones', 'crate'],
      open: ['pillar', 'bones', 'statue', 'boulder'],
      n: 4,
      out: ['gad', ['boulder', 'bush', 'bones', 'stump', 'log']],
      outN: 1.5,
    },
    cave: { floor: 'af', wall: ['web', 'bones'], open: ['boulder', 'bones', 'boulder', 'campfire'], n: 2 },
    lava: { floor: 'af', wall: ['bones'], open: ['boulder', 'bones'], n: 2 },
    ship: {
      floor: 'm',
      wall: ['barrel', 'crate', 'crates', 'rope', 'barrels', 'cannon', 'hammock', 'chest'],
      open: ['rope', 'crate', 'table', 'barrel'],
      n: 12,
    },
    village: {
      out: ['ga', ['cart', 'hay', 'stall', 'sign', 'lamp', 'crops', 'barrel', 'trough', 'bush', 'woodpile', 'fence']],
      outN: 2,
    },
    trail: { out: ['g', ['log', 'stump', 'boulder', 'bush', 'bush']], outN: 1.6 },
    woods: { out: ['g', ['log', 'stump', 'boulder', 'bush', 'bush', 'campfire']], outN: 1.6 },
    river: { out: ['gs', ['log', 'boulder', 'bush', 'stump', 'boat']], outN: 1.3 },
    swamp: { out: ['ga', ['log', 'stump', 'bones', 'bush']], outN: 1.3 },
    coast: { out: ['sg', ['boat', 'log', 'boulder', 'crate', 'barrel', 'bush']], outN: 1.2 },
    desert: { out: ['sa', ['boulder', 'bones', 'boulder']], outN: 0.9 },
    ice: { out: ['hg', ['boulder', 'log', 'bones']], outN: 0.8 },
  };
  function decor(m, d, area = () => true) {
    if (!P) return;
    const solid = (x, y) => {
      const c = m.get(x, y);
      return c === '#' || c === 'r' || c === null;
    };
    if (d.floor) {
      const floorOnly = (c, x, y) => d.floor.includes(c) && area(x, y),
        is = (x, y) => floorOnly(m.get(x, y), x, y),
        wall = [],
        open = [];
      let total = 0;
      m.each((x, y, c) => {
        if (!floorOnly(c, x, y)) return;
        total++;
        if (m.near(x, y, ['D', 'O', 'L', 'S'], 1)) return;
        const sides = [solid(x, y - 1), solid(x + 1, y), solid(x, y + 1), solid(x - 1, y)],
          count = sides.filter(Boolean).length;
        // Contra una sola pared y con lugar enfrente: no tapa un pasillo de una casilla.
        if (count === 1 || (count === 2 && sides[0] !== sides[2])) {
          const rot = sides.indexOf(true),
            [ox, oy] = [
              [0, 1],
              [-1, 0],
              [0, -1],
              [1, 0],
            ][rot];
          if (is(x + ox, y + oy) && is(x + ox * 2, y + oy * 2)) wall.push([x, y, rot]);
        } else if (count === 0) {
          let all = true;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!is(x + dx, y + dy)) all = false;
          if (all) open.push([x, y]);
        }
      });
      const want = wall.length + open.length ? Math.round((total * d.n) / 100) : 0;
      for (let n = 0, tries = 0; n < want && tries < want * 12; tries++) {
        if (wall.length && (m.R() < 0.65 || !open.length)) {
          const [x, y, rot] = m.pick(wall),
            id = m.pick(d.wall),
            [w, h] = P.footprint(id, rot);
          // Las piezas de dos casillas se apoyan a lo largo de la pared.
          const along = (i, j) => solid(x + i + [0, 1, 0, -1][rot], y + j + [-1, 0, 1, 0][rot]);
          let fine = true;
          for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++)
              if (!along(i, j) && (rot % 2 ? i === (rot === 1 ? w - 1 : 0) : j === (rot === 0 ? 0 : h - 1)))
                fine = false;
          if (fine && !m.near(x + w - 1, y + h - 1, ['D', 'O', 'L', 'S'], 1) && m.put(x, y, id, rot, floorOnly)) n++;
        } else if (open.length) {
          const [x, y] = m.pick(open),
            id = m.pick(d.open);
          if (
            !m.near(x, y, ['D', 'S'], 2) &&
            m.put(x, y, id, m.int(0, 1) * (P.get(id).w === P.get(id).h ? 0 : 1), floorOnly)
          ) {
            m.hold(x - 1, y - 1, 3, 3);
            n++;
          }
        }
      }
    }
    if (d.out) {
      const [codes, list] = d.out,
        on = c => codes.includes(c),
        spots = [];
      m.each((x, y, c) => on(c) && spots.push([x, y]));
      const want = Math.round((spots.length * d.outN) / 100);
      for (let n = 0, tries = 0; n < want && tries < want * 5; tries++) {
        const [x, y] = m.pick(spots),
          id = m.pick(list),
          // Los cultivos, sobre el pasto; los botes, en la arena de la orilla.
          ok = id === 'crops' ? c => c === 'g' : id === 'boat' ? c => c === 's' : on;
        if (!m.near(x, y, ['D', 'O', 'S'], 1) && m.put(x, y, id, m.int(0, 3), ok)) {
          m.hold(x - 1, y - 1, 3, 3);
          n++;
        }
      }
    }
  }

  // Genera un mapa: { type, name, cols, rows, seed, terrain, props, floors }.
  // terrain: una letra por casilla, por filas. props: muebles [x, y, id, giro].
  // floors: los pisos del lugar (el primero es la planta principal), cada uno con su terreno, sus muebles
  // y sus escaleras: links = { 'x,y': índice del piso al que lleva }.
  // Opciones: floors (1–3) y cellar para los edificios que los admiten (MULTI).
  const MULTI = { tavern: { floors: [1, 2, 3], cellar: true }, castle: { floors: [1, 2, 3], cellar: true } };
  function blendSeam(m, seam, type) {
    if (!seam || !BC.OPPOSITE[seam.side] || !Array.isArray(seam.band) || !seam.band.length) return;
    const side = seam.side,
      band = seam.band[0],
      length = BC.edgeLength(m, side),
      depth = 'ns'.includes(side) ? m.rows : m.cols;
    if (typeof band !== 'string' || band.length !== length)
      throw Error('El borde vecino debe tener la misma cantidad de casillas.');
    const index = (i, d) => {
      const [x, y] = BC.edgeCell(m, side, i, d);
      return y * m.cols + x;
    };
    const inward = i =>
      side === 'n'
        ? Math.floor(i / m.cols)
        : side === 's'
          ? m.rows - 1 - Math.floor(i / m.cols)
          : side === 'w'
            ? i % m.cols
            : m.cols - 1 - (i % m.cols);
    const protectedCells = new Set(),
      cleared = new Set(),
      native = m.cells.slice(),
      natural = ['cave', 'lava', 'woods', 'trail', 'swamp', 'ice', 'desert'].includes(type);
    const floor = code =>
      code === 'w'
        ? code
        : type === 'cave' || type === 'lava' || type === 'ice'
          ? 'a'
          : type === 'swamp'
            ? code === 'g'
              ? 'g'
              : 'a'
            : type === 'woods' || type === 'trail'
              ? 'am'.includes(code)
                ? 'a'
                : 'g'
              : type === 'desert'
                ? 's'
                : type === 'dungeon'
                  ? 'f'
                  : code;
    // El perfil exterior sigue al origen; los pasos usan suelo del bioma de destino.
    for (let i = 0; i < length; i++) {
      for (let d = 0; d < Math.min(depth, 6); d++) {
        const j = index(i, d),
          code =
            BC.seamWalkable(band[i]) || 'DL'.includes(band[i])
              ? floor('DL'.includes(band[i]) ? 'O' : band[i])
              : band[i];
        if (d < 3 || m.noise(i, d, 3, 911) > (d - 2) / 4) m.cells[j] = code;
        if (d === 0 || (d < 3 && (!natural || BC.seamWalkable(code)))) protectedCells.add(j);
        cleared.add(j);
      }
    }
    // Ensanchar con un pincel desigual evita recortes rectangulares en terreno natural.
    const carve = (j, code) => {
      m.cells[j] = code;
      cleared.add(j);
      if (!natural) return;
      const x = j % m.cols,
        y = Math.floor(j / m.cols),
        radius = 1.2 + m.noise(x, y, 2, 913) * 1.5;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx,
            yy = y + dy,
            k = yy * m.cols + xx;
          if (!m.inside(xx, yy) || protectedCells.has(k) || Math.hypot(dx, dy) > radius) continue;
          if ('r#t'.includes(m.cells[k]) || (['woods', 'trail'].includes(type) && code === 'a' && m.cells[k] === 'g')) {
            m.cells[k] = floor(code);
            cleared.add(k);
          }
        }
    };
    if (natural)
      for (let i = 0; i < length; i++)
        if (BC.seamWalkable(band[i]) || 'DL'.includes(band[i]))
          for (let d = 1; d < Math.min(depth, 6); d++)
            if (BC.seamWalkable(m.cells[index(i, d)])) carve(index(i, d), floor(band[i]));
    const neighbours = i => {
      const x = i % m.cols,
        y = Math.floor(i / m.cols);
      return [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]
        .filter(([x, y]) => m.inside(x, y))
        .map(([x, y]) => y * m.cols + x);
    };
    // Área propia más grande, fuera de la franja: cada entrada se conecta a ella.
    const visited = new Set();
    let largest = [];
    for (let start = 0; start < m.cells.length; start++) {
      if (visited.has(start) || inward(start) < 3 || !BC.seamWalkable(m.cells[start])) continue;
      const component = [start];
      visited.add(start);
      for (let k = 0; k < component.length; k++)
        for (const j of neighbours(component[k]))
          if (!visited.has(j) && inward(j) >= 3 && BC.seamWalkable(m.cells[j])) {
            visited.add(j);
            component.push(j);
          }
      if (component.length > largest.length) largest = component;
    }
    if (!largest.length) {
      const j = index(Math.floor(length / 2), Math.min(depth - 1, 6));
      m.cells[j] = floor('a');
      largest = [j];
    }
    const network = new Set(largest);
    // Dijkstra desde la red: favorece caminos existentes y evita cortar agua o paredes.
    const routes = goals => {
      const dist = new Float64Array(m.cells.length).fill(Infinity),
        prev = new Int32Array(m.cells.length).fill(-1),
        heap = [];
      const push = (i, cost) => {
        let k = heap.length;
        heap.push([i, cost]);
        while (k) {
          const p = (k - 1) >> 1;
          if (heap[p][1] <= cost) break;
          heap[k] = heap[p];
          k = p;
        }
        heap[k] = [i, cost];
      };
      const pop = () => {
        const first = heap[0],
          last = heap.pop();
        if (heap.length) {
          let k = 0;
          while (k * 2 + 1 < heap.length) {
            let j = k * 2 + 1;
            if (j + 1 < heap.length && heap[j + 1][1] < heap[j][1]) j++;
            if (heap[j][1] >= last[1]) break;
            heap[k] = heap[j];
            k = j;
          }
          heap[k] = last;
        }
        return first;
      };
      for (const i of goals) {
        dist[i] = 0;
        push(i, 0);
      }
      while (heap.length) {
        const [i, cost] = pop();
        if (cost !== dist[i]) continue;
        for (const j of neighbours(i)) {
          if (protectedCells.has(j)) continue;
          const n = cost + (BC.seamWalkable(m.cells[j]) ? 1 : 'wWpl'.includes(m.cells[j]) ? 15 : 8);
          if (n < dist[j]) {
            dist[j] = n;
            prev[j] = i;
            push(j, n);
          }
        }
      }
      return prev;
    };
    const prev = routes(network),
      roads = new Set(
        native.flatMap((code, i) => (inward(i) >= 6 && network.has(i) && 'am'.includes(code) ? [i] : [])),
      ),
      roadPrev = roads.size ? routes(roads) : prev;
    for (let i = 0; i < length; i++)
      if (BC.seamWalkable(band[i]) || 'DL'.includes(band[i])) {
        let j = index(i, 3);
        const code = floor('amfs'.includes(band[i]) ? band[i] : 'a'),
          road = ['trail', 'river', 'village'].includes(type) && 'am'.includes(band[i]) && roads.size,
          route = road ? roadPrev : prev,
          ends = road ? roads : network;
        while (j >= 0 && !ends.has(j)) {
          if (road && !'am'.includes(m.cells[j])) carve(j, 'wW'.includes(m.cells[j]) ? 'm' : code);
          else if (!BC.seamWalkable(m.cells[j])) carve(j, 'DL'.includes(m.cells[j]) ? 'O' : code);
          cleared.add(j);
          network.add(j);
          j = route[j];
        }
      }
    // Ninguna pieza invade entradas ni los pasillos recién abiertos.
    m.props = m.props.filter(([x, y, id, rot]) => {
      const [w, h] = P.footprint(id, rot);
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++) if (cleared.has((y + dy) * m.cols + x + dx)) return false;
      return true;
    });
  }
  function generate(
    type,
    { size = 'medium', cols, rows, seed, floors, cellar, seam, branches = 'few', boss = true } = {},
  ) {
    const info = TYPES.find(t => t[0] === type);
    if (!info) throw Error('Ese tipo de mapa no existe.');
    const s = SIZES[size] || SIZES.medium,
      c = Math.max(seam && 'ns'.includes(seam.side) ? 1 : 12, Math.min(200, Math.trunc(cols) || s[1])),
      r = Math.max(seam && 'ew'.includes(seam.side) ? 1 : 10, Math.min(200, Math.trunc(rows) || s[2])),
      sd = (seed ?? Math.floor(Math.random() * 4294967296)) >>> 0,
      m = make(c, r, sd);
    let rooms, built;
    if (type === 'dungeon') rooms = GEN.dungeon(m, { branches, boss, seam });
    else {
      built = MULTI[type] ? GEN[type](m, { floors, cellar, seed: sd }) : GEN[type](m);
      if (STAIRS[type]) stairs(m, STAIRS[type]);
      if (DECOR[type]) decor(m, DECOR[type]);
      blendSeam(m, seam, type);
    }
    // Lo que haya quedado sobre un muro, una puerta, una escalera o el vacío se descarta.
    const bad = ch => ch === '.' || ch === '#' || ch === 'r' || 'DOLSpWl'.includes(ch),
      clean = k =>
        !P
          ? []
          : P.norm({ cols: c, rows: r }, k.props).filter(([x, y, id, rot]) => {
              const [w, h] = P.footprint(id, rot);
              for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bad(k.get(x + i, y + j))) return false;
              return true;
            });
    const list = built?.floors
      ? built.floors.map(f => ({
          name: f.name,
          terrain: f.m.cells.join(''),
          props: clean(f.m),
          links: Object.fromEntries(Object.entries(f.links).filter(([, to]) => Number.isInteger(to))),
          ambient: f.ambient,
        }))
      : [{ name: info[1], terrain: m.cells.join(''), props: clean(m), links: {}, ambient: ambient(type) }];
    return {
      type,
      name: info[1],
      cols: c,
      rows: r,
      seed: sd,
      terrain: list[0].terrain,
      props: list[0].props,
      floors: list,
      ...(rooms && { rooms }),
    };
  }
  const api = { TYPES, SIZES, MULTI, generate, rng, ambient };
  if (typeof module !== 'undefined') module.exports = api;
  root.BoardGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
