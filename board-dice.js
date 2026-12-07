/* Dados 3D sobre la mesa. La simulación termina antes de elegir las caras y reproducir el tiro. */
(function (root) {
  'use strict';
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, k) => a.map(v => v * k);
  const dot = ([x, y, z], b) => x * b[0] + y * b[1] + z * b[2];
  const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  const length = v => Math.hypot(...v);
  const unit = v => mul(v, 1 / (length(v) || 1));
  const mean = points => mul(points.reduce(add), 1 / points.length);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const Z = [0, 0, 1];
  const pitch = (55 * Math.PI) / 180;
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  const view = [0, cos, sin],
    screenUp = [0, -sin, cos];

  function quaternion(axis, angle) {
    return [...mul(unit(axis), Math.sin(angle / 2)), Math.cos(angle / 2)];
  }

  function product([x, y, z, w], [a, b, c, d]) {
    return [
      w * a + x * d + y * c - z * b,
      w * b - x * c + y * d + z * a,
      w * c + x * b - y * a + z * d,
      w * d - x * a - y * b - z * c,
    ];
  }

  function matrix([x, y, z, w]) {
    return [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ];
  }

  const transform = (m, p) => [dot(m[0], p), dot(m[1], p), dot(m[2], p)];
  const inverse = ([x, y, z, w]) => [-x, -y, -z, w];

  function interpolate(a, b, t) {
    if (a.reduce((d, v, i) => d + v * b[i], 0) < 0) b = mul(b, -1);
    return unit(a.map((v, i) => v + (b[i] - v) * t));
  }

  // Agrupa los triángulos coplanares en las caras de cada poliedro.
  function hull(vertices) {
    const faces = new Map();
    for (let a = 0; a < vertices.length - 2; a++) {
      for (let b = a + 1; b < vertices.length - 1; b++) {
        for (let c = b + 1; c < vertices.length; c++) {
          const normal = unit(cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a])));
          if (length(normal) < 0.5) continue;
          const distances = vertices.map(v => dot(normal, sub(v, vertices[a])));
          if (Math.max(...distances) > 1e-6 && Math.min(...distances) < -1e-6) continue;
          const ids = distances.flatMap((d, i) => (Math.abs(d) < 1e-6 ? [i] : []));
          const n = dot(normal, vertices[a]) < 0 ? mul(normal, -1) : normal;
          const center = mean(ids.map(i => vertices[i]));
          const base = unit(sub(vertices[ids[0]], center));
          const other = cross(n, base);
          const angle = i => Math.atan2(dot(sub(vertices[i], center), other), dot(sub(vertices[i], center), base));
          const key = ids.join(',');
          faces.set(key, { ids: ids.sort((i, j) => angle(i) - angle(j)), n, center, key });
        }
      }
    }
    return [...faces.values()];
  }

  const dual = vertices => hull(vertices).map(f => mul(f.n, 1 / dot(f.n, f.center)));
  const phi = (1 + Math.sqrt(5)) / 2;
  const ico = [-1, 1].flatMap(a =>
    [-phi, phi].flatMap(b => [
      [0, a, b],
      [a, b, 0],
      [b, 0, a],
    ]),
  );
  const ringHeight = Math.sqrt((2 * Math.sin(Math.PI / 5)) ** 2 - (2 * Math.sin(Math.PI / 10)) ** 2) / 2;
  const antiprism = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5;
    return [Math.cos(a), Math.sin(a), i % 2 ? -ringHeight : ringHeight];
  });
  const cube = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z])));

  function mesh(raw, sides) {
    const radius = Math.max(...raw.map(length));
    const vertices = raw.map(v => mul(v, 1 / radius));
    const faces = hull(vertices);
    const faceByKey = new Map(faces.map((f, i) => [f.key, i]));
    const edgeAxes = [],
      faceAxes = [];
    const addAxis = (axes, axis) => {
      if (axes.every(n => Math.abs(dot(n, axis)) < 0.999999)) axes.push(axis);
    };
    const oppositeSum = sides === 10 ? 9 : sides + 1;
    let number = sides === 10 ? 0 : 1;
    for (const face of faces) {
      const { ids, n, center } = face;
      addAxis(faceAxes, n);
      const edges = ids.map((i, k) => sub(vertices[ids[(k + 1) % ids.length]], vertices[i]));
      edges.forEach(e => addAxis(edgeAxes, unit(e)));
      face.inradius = Math.min(...edges.map((e, k) => length(cross(unit(e), sub(center, vertices[ids[k]])))));
      face.up = unit(sub(vertices[ids[0]], center));
      if (face.value !== undefined) continue;
      face.value = number++;
      const opposite = faces.find(f => dot(n, f.n) < -0.999999);
      if (opposite) opposite.value = oppositeSum - face.value;
    }

    // Las simetrías del sólido conservan las caras vecinas y opuestas al renumerarlo.
    const reference = faces[0];
    const basis = (f, id) => {
      const u = unit(sub(vertices[id], f.center));
      return [u, cross(f.n, u), f.n];
    };
    const from = basis(reference, reference.ids[0]);
    const rotations = [];
    for (const face of faces) {
      for (const id of face.ids) {
        const to = basis(face, id);
        const rotate = v =>
          add(add(mul(to[0], dot(from[0], v)), mul(to[1], dot(from[1], v))), mul(to[2], dot(from[2], v)));
        const vertexMap = vertices.map(v => {
          const p = rotate(v);
          return vertices.findIndex(w => length(sub(w, p)) < 1e-5);
        });
        if (vertexMap.includes(-1)) continue;
        const faceMap = faces.map(f =>
          faceByKey.get(
            f.ids
              .map(i => vertexMap[i])
              .sort((a, b) => a - b)
              .join(','),
          ),
        );
        rotations.push({ vertexMap, faceMap, rotate });
      }
    }
    return { sides, vertices, faces, rotations, edgeAxes, faceAxes };
  }

  const meshes = {
    4: mesh(
      cube.filter(v => v.reduce((p, x) => p * x, 1) > 0),
      4,
    ),
    6: mesh(cube, 6),
    8: mesh([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], Z, [0, 0, -1]], 8),
    10: mesh(dual(antiprism), 10),
    12: mesh(dual(ico), 12),
    20: mesh(ico, 20),
  };

  function random(seed) {
    let state = seed;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let n = Math.imul(state ^ (state >>> 15), state | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  const materials = {
    gold: { rgb: [216, 161, 79], ink: '#25170e' },
    ivory: { rgb: [229, 214, 176], ink: '#27221b' },
    fire: { rgb: [206, 77, 37], ink: '#fff0cb' },
    slashing: { rgb: [92, 119, 151], ink: '#f4f6ef' },
    necrotic: { rgb: [55, 104, 65], ink: '#eeefbd' },
    cold: { rgb: [134, 199, 222], ink: '#172b3b' },
    radiant: { rgb: [240, 208, 123], ink: '#33221a' },
    acid: { rgb: [164, 190, 78], ink: '#202514' },
    poison: { rgb: [113, 150, 57], ink: '#192417' },
    lightning: { rgb: [171, 154, 232], ink: '#272143' },
    thunder: { rgb: [101, 131, 144], ink: '#f4f6ef' },
    force: { rgb: [172, 92, 163], ink: '#fff0de' },
    psychic: { rgb: [198, 120, 163], ink: '#301929' },
    piercing: { rgb: [111, 135, 115], ink: '#f4f6ef' },
    bludgeoning: { rgb: [155, 113, 92], ink: '#fff0cb' },
  };
  const damageColors = {
    acido: 'acid',
    contundente: 'bludgeoning',
    cortante: 'slashing',
    electrico: 'lightning',
    frio: 'cold',
    fuego: 'fire',
    fuerza: 'force',
    necrotico: 'necrotic',
    perforante: 'piercing',
    psiquico: 'psychic',
    radiante: 'radiant',
    relampago: 'lightning',
    trueno: 'thunder',
    veneno: 'poison',
  };

  function colorFor({ die, type, dropped, percentile }) {
    const name = String(type || '')
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/\p{M}/gu, '');
    const color = damageColors[name] || name;
    if (Object.hasOwn(materials, color)) return color;
    if (die === 20 && !dropped) return 'gold';
    return percentile ? 'cold' : 'ivory';
  }

  const STEP = 1 / 120;
  const DURATION = 1.78;
  const rollerPoint = [-5.15, 2.6, 0];

  function refresh(body) {
    body.m = matrix(body.q);
    body.vertices = body.mesh.vertices.map(p => mul(transform(body.m, p), body.radius));
    body.low = Math.min(...body.vertices.map(p => p[2]));
    body.axes = null;
  }

  function launch(dice, seed) {
    const rng = random(seed);
    const jitter = amount => (rng() * 2 - 1) * amount;
    return dice.map((die, index) => {
      const { die: sides, dropped, percentile: tens, percentileUnits, v: value } = die;
      const count = dice.length;
      const lane = (index + 0.5) / count - 0.5;
      const ring = rng() * Math.PI * 2;
      const spin = 13 + rng() * 11;
      const radius = (sides === 4 ? 1.13 : sides === 10 ? 1.02 : 1.06) * (count >= 8 ? 0.87 : 1);
      const body = {
        mesh: meshes[sides],
        color: colorFor(die),
        dropped: dropped === true,
        tens,
        percentileUnits,
        value,
        radius,
        moment: 0.34 * radius * radius,
        delay: count === 1 ? 0 : Math.floor(index / 3) * 0.09 + (index % 3) * 0.033,
        p: [
          rollerPoint[0] + 0.88 + (index % 3) * 0.63 + jitter(0.12),
          rollerPoint[1] - 0.62 + lane * 2.9,
          2.35 + (index % 3) * 0.72 + rng() * 0.46,
        ],
        v: [7.5 + (index % 3) * 1.3 + jitter(1.5), -2.9 + lane * 8.7 + jitter(0.95), 3 + rng() * 2.5],
        q: quaternion([jitter(1), jitter(1), jitter(1)], rng() * Math.PI * 2),
        w: [Math.cos(ring) * spin * 0.76, Math.sin(ring) * spin, jitter(10)],
        ground: false,
      };
      refresh(body);
      return body;
    });
  }

  function velocityAt(body, arm) {
    return body ? add(body.v, cross(body.w, arm)) : [0, 0, 0];
  }

  function effectiveMass(body, arm, direction) {
    if (!body || body.lock) return 0;
    const lever = cross(arm, direction);
    return 1 + dot(lever, lever) / body.moment;
  }

  function applyImpulse(body, arm, j) {
    if (!body || body.lock) return;
    body.v = add(body.v, j);
    body.w = add(body.w, mul(cross(arm, j), 1 / body.moment));
  }

  // La normal va de B a A. La fricción de Coulomb limita el impulso tangencial.
  function contact(a, b, ra, rb, normal, restitution, friction) {
    const relative = sub(velocityAt(a, ra), velocityAt(b, rb));
    const speed = dot(relative, normal);
    if (speed >= 0) return;
    const mass = effectiveMass(a, ra, normal) + effectiveMass(b, rb, normal);
    if (!mass) return;
    const force = (-(1 + restitution) * speed) / mass;
    const tangent = sub(relative, mul(normal, speed));
    const direction = unit(tangent);
    const tangentMass = effectiveMass(a, ra, direction) + effectiveMass(b, rb, direction);
    const slip = Math.min(friction * force, length(tangent) / tangentMass);
    const impulse = sub(mul(normal, force), mul(direction, slip || 0));
    applyImpulse(a, ra, impulse);
    applyImpulse(b, rb, mul(impulse, -1));
  }

  function plane(body) {
    if (body.p[2] + body.low > 0.013) return false;
    body.p[2] = Math.max(body.p[2], -body.low);
    const touching = body.vertices.filter(v => v[2] <= body.low + 0.042);
    for (const arm of touching) {
      const speed = velocityAt(body, arm)[2];
      contact(body, null, arm, null, Z, speed < -2.2 ? 0.43 : 0, 0.63);
    }
    return true;
  }

  function extent(vertices, axis) {
    let lo = Infinity,
      hi = -Infinity;
    for (const v of vertices) {
      const p = dot(v, axis);
      lo = Math.min(lo, p);
      hi = Math.max(hi, p);
    }
    return [lo, hi];
  }

  function axes(body) {
    return (body.axes ||= {
      f: body.mesh.faceAxes.map(n => transform(body.m, n)),
      e: body.mesh.edgeAxes.map(n => transform(body.m, n)),
    });
  }

  function overlap(a, b, delta) {
    let depth = Infinity,
      normal;
    function test(axis) {
      const distance = dot(delta, axis);
      const [loA, hiA] = extent(a.vertices, axis);
      const [loB, hiB] = extent(b.vertices, axis);
      const positive = hiA - loB - distance;
      const negative = hiB - loA + distance;
      const penetration = Math.min(positive, negative);
      if (penetration <= 0) return false;
      if (penetration < depth) {
        depth = penetration;
        normal = positive < negative ? mul(axis, -1) : axis;
      }
      return true;
    }
    const aa = axes(a),
      ba = axes(b);
    for (const n of [...aa.f, ...ba.f]) if (!test(n)) return null;
    for (const e of aa.e) {
      for (const f of ba.e) {
        const n = cross(e, f);
        const size = length(n);
        if (size > 1e-5 && !test(mul(n, 1 / size))) return null;
      }
    }
    return { depth, normal };
  }

  function support(vertices, axis) {
    const high = extent(vertices, axis)[1];
    return mean(vertices.filter(v => dot(v, axis) > high - 0.065));
  }

  function collide(a, b) {
    const delta = sub(b.p, a.p);
    if (dot(delta, delta) >= (a.radius + b.radius) ** 2) return;
    const hit = overlap(a, b, delta);
    if (!hit) return;
    let { normal, depth } = hit;
    const grounded = a.ground && b.ground;
    if (grounded) {
      // Dos dados apoyados se separan en el plano de la mesa.
      const horizontal = [normal[0], normal[1], 0];
      const usable = length(horizontal) > 0.27;
      normal = unit(usable ? horizontal : [delta[0] || 0.01, delta[1], 0]);
      depth /= usable ? length(horizontal) : 1;
    }
    const ra = support(a.vertices, mul(normal, -1));
    const rb = support(b.vertices, normal);
    contact(a, b, ra, rb, normal, 0.28, 0.34);
    const correction = mul(normal, (depth + 0.004) * 0.51);
    a.p = add(a.p, correction);
    b.p = sub(b.p, correction);
    return true;
  }

  function restingPose(body) {
    const down = [0, 0, -1];
    const normals = body.mesh.faces.map(face => transform(body.m, face.n));
    const n = normals.reduce((a, b) => (dot(a, down) > dot(b, down) ? a : b));
    const angle = Math.acos(clamp(dot(n, down), -1, 1));
    return angle < 1e-6 ? body.q : unit(product(quaternion(cross(n, down), angle), body.q));
  }

  function integrate(body, t) {
    if (body.lock) {
      const f = clamp((t - body.lock.start) / 0.24, 0, 1);
      body.q = interpolate(body.lock.from, body.lock.to, f * f * (3 - 2 * f));
      refresh(body);
      body.p[2] = -body.low;
      return;
    }
    body.v[2] -= 30 * STEP;
    body.p = add(body.p, mul(body.v, STEP));
    const spin = length(body.w);
    if (spin > 0.001) body.q = unit(product(quaternion(body.w, spin * STEP), body.q));
    refresh(body);
    body.ground = plane(body);
    const drag = body.ground ? 0.963 : 0.997;
    body.v[0] *= drag;
    body.v[1] *= drag;
    body.w = mul(body.w, body.ground ? 0.947 : 0.998);
    for (const [axis, min, max] of [
      [0, -7.1, 7.1],
      [1, -4.7, 4.45],
    ]) {
      if (body.p[axis] < min || body.p[axis] > max) {
        body.p[axis] = clamp(body.p[axis], min, max);
        body.v[axis] *= -0.45;
      }
    }
    if ((t > 1.14 && body.ground && length(body.w) < 2.9 && length(body.v) < 1.1) || t >= DURATION - 0.25) {
      body.lock = { start: t, from: body.q, to: restingPose(body) };
      body.v = body.w = [0, 0, 0];
      body.ground = true;
    }
  }

  function simulate(dice, seed, heading = 0) {
    const bodies = launch(dice, seed);
    const turn = heading ? quaternion(Z, heading) : null;
    const yaw = turn && matrix(turn);
    const frames = [];
    const ticks = Math.ceil(DURATION / STEP);
    for (let tick = 0; tick <= ticks; tick++) {
      const t = tick * STEP;
      const active = bodies.filter(d => d.delay <= t);
      if (tick) {
        for (const body of active) integrate(body, t);
        for (let pass = 0; pass < 5; pass++) {
          let contactFound = false;
          for (let a = 0; a < active.length; a++) {
            for (let b = a + 1; b < active.length; b++) {
              if (collide(active[a], active[b])) contactFound = true;
            }
          }
          if (!contactFound) break;
          for (const body of active) {
            if (body.lock) body.p[2] = -body.low;
            else plane(body);
          }
        }
      }
      frames.push(
        bodies.map(body => {
          if (t < body.delay) return null;
          const local = sub(body.p, rollerPoint);
          return { p: yaw ? transform(yaw, local) : local, q: turn ? product(turn, body.q) : body.q };
        }),
      );
      if (t >= 1.2 && bodies.every(body => body.lock && t >= body.lock.start + 0.24)) break;
    }
    bodies.forEach((body, i) => {
      body.q = frames.at(-1)[i].q;
      body.m = matrix(body.q);
      body.marks = labels(body);
    });
    return { bodies, frames };
  }

  function frameAt(frames, elapsed) {
    const tick = clamp(elapsed / STEP, 0, frames.length - 1);
    const index = Math.floor(tick);
    if (index === tick) return frames[index];
    const t = tick - index;
    return frames[index].map((pose, i) => {
      if (!pose) return null;
      const next = frames[index + 1][i];
      return { p: add(pose.p, mul(sub(next.p, pose.p), t)), q: interpolate(pose.q, next.q, t) };
    });
  }

  function labels(body) {
    const { mesh: m } = body;
    const orientation = body.m;
    const highest = vectors =>
      vectors.reduce((best, v, i) => (dot(orientation[2], v) > dot(orientation[2], vectors[best]) ? i : best), 0);
    const isD4 = m.sides === 4;
    const upFace = highest(m.faces.map(f => f.n));
    const upVertex = isD4 ? highest(m.vertices) : -1;
    const target = body.tens ? body.value / 10 : m.sides === 10 && !body.percentileUnits ? body.value - 1 : body.value;
    const from = isD4 ? target - 1 : m.faces.findIndex(f => f.value === target);
    const rotation = m.rotations.find(r => (isD4 ? r.vertexMap[from] === upVertex : r.faceMap[from] === upFace));
    const numbers = [];
    for (const [index, face] of m.faces.entries()) {
      const f = m.faces[rotation.faceMap[index]];
      if (isD4) {
        numbers[rotation.faceMap[index]] = face.ids.map(id => {
          const vertex = m.vertices[rotation.vertexMap[id]];
          const up = unit(sub(vertex, f.center));
          return {
            text: String(id + 1),
            p: add(f.center, mul(sub(vertex, f.center), 0.59)),
            up,
            size: f.inradius * 0.76,
          };
        });
      } else {
        let up = rotation.rotate(face.up);
        if (f === m.faces[upFace]) {
          const cameraUp = transform(matrix(inverse(body.q)), screenUp);
          up = unit(sub(cameraUp, mul(f.n, dot(cameraUp, f.n))));
        }
        const value = m.sides === 10 && !body.tens && !body.percentileUnits ? face.value + 1 : face.value;
        numbers[rotation.faceMap[index]] = [
          {
            text: body.tens ? String(value * 10).padStart(2, '0') : String(value),
            p: f.center,
            up,
            size: f.inradius * (value > 9 || body.tens ? 1.37 : 1.57),
          },
        ];
      }
    }
    return numbers;
  }

  const css = (rgb, light = 1, highlight = 0) =>
    'rgb(' + rgb.map((v, i) => Math.round(clamp(v * light + highlight * [1, 0.92, 0.75][i], 0, 255))).join(',') + ')';
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));

  for (const m of Object.values(materials)) {
    m.outline = mix(m.rgb, [26, 19, 35], 0.87);
    m.ramp = [mix(m.rgb, [37, 29, 61], 0.56), mix(m.rgb, [39, 41, 58], 0.26), m.rgb, mix(m.rgb, [255, 237, 183], 0.42)];
    m.print = [1, 3, 5].map(i => parseInt(m.ink.slice(i, i + 2), 16));
  }

  const tileSize = 36,
    tileScale = 13.8;
  let pixelBuffer;
  function createPixelBuffer() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = tileSize;
    const tileCtx = tile.getContext('2d');
    return {
      tile,
      tileCtx,
      pixelImage: tileCtx.createImageData(tileSize, tileSize),
      depth: new Float32Array(tileSize * tileSize),
      coverage: new Uint8Array(tileSize * tileSize),
    };
  }
  const glyphs = [
    [7, 5, 5, 5, 7],
    [2, 6, 2, 2, 7],
    [7, 1, 7, 4, 7],
    [7, 1, 7, 1, 7],
    [5, 5, 7, 1, 1],
    [7, 4, 7, 1, 7],
    [7, 4, 7, 5, 7],
    [7, 1, 2, 2, 2],
    [7, 5, 7, 5, 7],
    [7, 5, 7, 1, 7],
  ];
  const key = unit([-0.46, -0.51, 0.73]);
  const rim = unit([0.75, 0.05, 0.52]);
  const half = unit(add(key, view));

  function screenVector(p) {
    return [p[0], -dot(p, screenUp), dot(p, view)];
  }

  function shade(n) {
    const k = Math.max(0, dot(n, key));
    const r = Math.max(0, dot(n, rim));
    const glint = Math.max(0, dot(n, half));
    return { light: 0.46 + 0.67 * k + 0.24 * r + 0.06 * Math.max(0, n[2]), glint, r };
  }

  function shadow(ctx, project, scale, body, pose, alpha, pixel) {
    const air = Math.max(0, pose.p[2] - body.radius * 0.66);
    const [x, y] = project([pose.p[0] + air * 0.22, pose.p[1] + air * 0.32, 0]);
    const spread = scale * (body.radius * 0.93 + air * 0.24);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(spread, spread * 0.62);
    ctx.globalAlpha = alpha * (0.68 / (1 + air * 0.52));
    if (pixel) {
      ctx.fillStyle = '#12122466';
      ctx.fillRect(-0.79, -0.62, 1.58, 1.24);
      ctx.fillRect(-0.56, -0.83, 1.12, 1.66);
    } else {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, '#10131d');
      gradient.addColorStop(0.42, '#10131dc9');
      gradient.addColorStop(1, '#10131d00');
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.restore();
  }

  function outlinePath(points) {
    const path = new Path2D();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    return path;
  }

  function surfaces(body, pose, density) {
    const m = matrix(pose.q);
    const place = p => mul(screenVector(transform(m, p)), body.radius * density);
    const direction = v => screenVector(transform(m, v));
    const points = body.mesh.vertices.map(place);
    const faces = [];
    body.mesh.faces.forEach((face, i) => {
      const n = transform(m, face.n);
      if (dot(n, view) < 0.006) return;
      faces.push({
        points: face.ids.map(id => points[id]),
        center: place(face.center),
        light: shade(n),
        marks: body.marks[i].map(mark => ({
          text: mark.text,
          p: place(mark.p),
          down: mul(direction(mark.up), -1),
          right: direction(cross(face.n, mark.up)),
          size: mark.size * body.radius * density,
        })),
      });
    });
    return faces;
  }

  function cleanDie(ctx, project, scale, body, pose, alpha) {
    const origin = project(pose.p);
    const material = materials[body.color];
    const faces = surfaces(body, pose, scale);
    ctx.save();
    ctx.translate(...origin);
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const face of faces) {
      const { light, glint, r } = face.light;
      const hot = glint ** 17 * 56 + glint ** 5 * 13;
      const path = outlinePath(face.points);
      const [x, y] = face.center;
      const span = Math.max(2, ...face.points.map(p => Math.hypot(p[0] - x, p[1] - y)));
      const offset = (1 - glint) * span;
      const gradient = ctx.createRadialGradient(x - offset, y - offset * 0.74, 0, x, y, span * 1.22);
      gradient.addColorStop(0, css(material.rgb, light * 1.1, hot));
      gradient.addColorStop(0.64, css(material.rgb, light, hot * 0.32));
      gradient.addColorStop(1, css(material.rgb, light * 0.84, r * 7));
      ctx.save();
      ctx.clip(path);
      ctx.fillStyle = gradient;
      ctx.fillRect(x - span, y - span, span * 2, span * 2);
      // El bisel levanta los bordes que reciben la luz.
      ctx.lineWidth = clamp(scale * 0.065, 0.8, 1.8);
      face.points.forEach((a, i) => {
        const b = face.points[(i + 1) % face.points.length];
        const edgeLight = clamp(0.5 + (x - (a[0] + b[0]) / 2 + y - (a[1] + b[1]) / 2) / (span * 2.1), 0, 1);
        ctx.strokeStyle = css(material.rgb, light * (0.66 + edgeLight * 0.57), edgeLight * (9 + hot * 0.7));
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      });
      for (const mark of face.marks) {
        ctx.save();
        ctx.transform(mark.right[0], mark.right[1], mark.down[0], mark.down[1], mark.p[0], mark.p[1]);
        ctx.font = '800 ' + mark.size + 'px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = material.ink;
        ctx.fillText(mark.text, 0, mark.size * 0.042);
        if (mark.text === '6' || mark.text === '9')
          ctx.fillRect(-mark.size * 0.17, mark.size * 0.34, mark.size * 0.34, Math.max(0.65, mark.size * 0.07));
        ctx.restore();
      }
      ctx.restore();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = css(material.rgb, 0.37 + light * 0.26);
      ctx.stroke(path);
    }
    ctx.restore();
  }

  function pixelMark(mark) {
    const {
      right: [rx, ry],
      down: [dx, dy],
      p,
      text,
      size,
    } = mark;
    const det = rx * dy - dx * ry;
    const cell = size * 0.175;
    const width = text.length * 4 - 1;
    return (x, y) => {
      const px = x - p[0],
        py = y - p[1];
      const col = Math.floor((px * dy - py * dx) / (det * cell) + width / 2);
      const row = Math.floor((rx * py - ry * px) / (det * cell) + 2.5);
      if (col < 0 || col >= width || row < 0 || row > 5) return false;
      if (row === 5) return text === '6' || text === '9';
      return col % 4 < 3 && glyphs[+text[Math.floor(col / 4)]][row] & (4 >> (col % 4));
    };
  }

  function pixelTriangle(a, b, c, tone, print, marks, { pixelImage, depth, coverage }) {
    const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(area) < 1e-6) return;
    const half = tileSize / 2;
    const left = Math.max(1, Math.floor(Math.min(a[0], b[0], c[0]) + half));
    const right = Math.min(tileSize - 2, Math.ceil(Math.max(a[0], b[0], c[0]) + half));
    const top = Math.max(1, Math.floor(Math.min(a[1], b[1], c[1]) + half));
    const bottom = Math.min(tileSize - 2, Math.ceil(Math.max(a[1], b[1], c[1]) + half));
    const ax = (b[1] - c[1]) / area,
      ay = (c[0] - b[0]) / area;
    const bx = (c[1] - a[1]) / area,
      by = (a[0] - c[0]) / area;
    for (let y = top; y <= bottom; y++) {
      const py = y + 0.5 - half;
      for (let x = left; x <= right; x++) {
        const px = x + 0.5 - half;
        const wa = ax * (px - c[0]) + ay * (py - c[1]),
          wb = bx * (px - c[0]) + by * (py - c[1]);
        const wc = 1 - wa - wb;
        if (Math.min(wa, wb, wc) < -1e-5) continue;
        const z = wa * a[2] + wb * b[2] + wc * c[2];
        const i = y * tileSize + x;
        if (z <= depth[i]) continue;
        depth[i] = z;
        coverage[i] = 1;
        pixelImage.data.set(marks.some(mark => mark(px, py)) ? print : tone, i * 4);
        pixelImage.data[i * 4 + 3] = 255;
      }
    }
  }

  function pixelDie(ctx, project, scale, body, pose, alpha) {
    pixelBuffer ||= createPixelBuffer();
    const { tile, tileCtx, pixelImage, depth, coverage } = pixelBuffer;
    const material = materials[body.color];
    pixelImage.data.fill(0);
    coverage.fill(0);
    depth.fill(-Infinity);
    for (const face of surfaces(body, pose, tileScale)) {
      const { light, glint } = face.light;
      const t = light + 0.22 * glint ** 9;
      const tone = material.ramp[t < 0.62 ? 0 : t < 0.89 ? 1 : t < 1.155 ? 2 : 3];
      const marks = face.marks.map(pixelMark);
      const points = face.points;
      for (let i = 1; i < points.length - 1; i++)
        pixelTriangle(points[0], points[i], points[i + 1], tone, material.print, marks, pixelBuffer);
    }
    for (let y = 0; y < tileSize; y++) {
      for (let x = 0; x < tileSize; x++) {
        const i = y * tileSize + x;
        if (coverage[i]) continue;
        if (
          (x > 0 && coverage[i - 1]) ||
          (x + 1 < tileSize && coverage[i + 1]) ||
          coverage[i - tileSize] ||
          coverage[i + tileSize]
        ) {
          pixelImage.data.set(material.outline, i * 4);
          pixelImage.data[i * 4 + 3] = 255;
        }
      }
    }
    tileCtx.putImageData(pixelImage, 0, 0);
    const [x, y] = project(pose.p);
    const size = Math.round((tileSize * scale) / tileScale);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tile, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    ctx.globalAlpha = 1;
  }

  // Las unidades de la simulación equivalen a una fracción de casilla. El piso sigue
  // la cámara del tablero aun cuando la figura usa su tamaño de lectura mínimo.
  const CELL_FRACTION = 0.29;
  const MIN_SCALE = 22;

  function sweep(frames) {
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity,
      lift = 0;
    for (const frame of frames) {
      for (const pose of frame) {
        if (!pose) continue;
        const [x, y, z] = pose.p;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y * sin);
        bottom = Math.max(bottom, y * sin);
        lift = Math.max(lift, z * cos);
      }
    }
    return { left, right, top, bottom, lift };
  }

  function createLayer(layer) {
    const throws = new Set();

    function remove(shot) {
      clearTimeout(shot.bubble);
      shot.fade?.cancel();
      shot.group.remove();
      throws.delete(shot);
    }

    function land(shot, reduced) {
      shot.group.dataset.settled = 'true';
      const wait = reduced ? 160 : 360;
      shot.bubble = setTimeout(shot.onLand, wait);
      // Fundido del compositor. El dado quieto queda en el canvas.
      const frames = reduced
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.69 }, { opacity: 0 }]
        : [{ opacity: 1 }, { opacity: 1, offset: 0.77 }, { opacity: 0 }];
      shot.fade = shot.group.animate(frames, { duration: reduced ? 1350 : 1845, fill: 'forwards' });
      shot.fade.onfinish = () => remove(shot);
    }

    function throwDice(ev, plan, { reduced, anchor, heading, cell, token, privateRoll, onLand }) {
      const { bodies, frames } = simulate(plan.dice, plan.seed, heading);
      const group = document.createElement('div');
      group.className = 'board-dice-throw';
      group.dataset.event = ev.id;
      group.dataset.anchor = JSON.stringify(anchor);
      group.dataset.settled = 'false';
      group.dataset.dice = JSON.stringify(
        bodies.map(body => ({
          die: body.mesh.sides,
          face: body.tens ? String(body.value).padStart(2, '0') : String(body.value),
          dropped: body.dropped,
          color: body.color,
        })),
      );
      if (token) group.dataset.token = token;
      const canvas = document.createElement('canvas');
      canvas.className = 'board-dice-canvas';
      group.append(canvas);
      let extra;
      if (plan.extra) {
        extra = document.createElement('span');
        extra.className = 'board-dice-extra';
        extra.textContent = '+' + plan.extra;
        group.append(extra);
      }
      const unit = cell * CELL_FRACTION;
      group.dataset.positions = JSON.stringify(
        frames.at(-1).map(({ p }) => [anchor.x + p[0] * unit, anchor.y + p[1] * unit * sin, p[2] * unit]),
      );
      const shot = {
        group,
        canvas,
        ctx: canvas.getContext('2d'),
        extra,
        anchor,
        unit,
        token,
        privateRoll,
        onLand,
        bodies,
        frames,
        range: sweep(reduced ? [frames.at(-1)] : frames),
        start: performance.now(),
      };
      layer.append(group);
      throws.add(shot);
      if (reduced) land(shot, true);
    }

    function throwCoin(ev, face, { reduced, anchor, cell, token, privateRoll, onLand }) {
      const group = document.createElement('div');
      group.className = 'board-dice-throw';
      group.dataset.event = ev.id;
      group.dataset.anchor = JSON.stringify(anchor);
      group.dataset.settled = 'false';
      group.dataset.dice = JSON.stringify([{ die: 2, face, color: 'gold' }]);
      if (token) group.dataset.token = token;
      const canvas = document.createElement('canvas');
      canvas.className = 'board-dice-canvas';
      group.append(canvas);
      const unit = cell * CELL_FRACTION;
      const shot = {
        group,
        canvas,
        ctx: canvas.getContext('2d'),
        anchor,
        unit,
        token,
        privateRoll,
        onLand,
        coin: face,
        duration: 0.95,
        range: { left: -1.6, right: 1.6, top: -1.6, bottom: 1.6, lift: 5.2 },
        start: performance.now(),
      };
      layer.append(group);
      throws.add(shot);
      if (reduced) land(shot, true);
    }

    function draw(now, camera, board, reduced, dm, pieces) {
      const pixel = document.documentElement.dataset.uiStyle === 'pixel';
      const dpr = window.devicePixelRatio || 1;
      const ratio = Math.min(dpr, 2);
      const width = board.width / dpr;
      const height = board.height / dpr;
      for (const shot of throws) {
        const { group, token, frames } = shot;
        if (pieces && token) shot.obscured = !pieces.some(p => p.t.id === token && p.alpha >= 0.76);
        const hidden = !!shot.obscured || (shot.privateRoll && !dm);
        if (group.hidden !== hidden) group.hidden = hidden;
        const elapsed = (now - shot.start) / 1000;
        let settled = group.dataset.settled === 'true';
        if (shot.coin) {
          const t = reduced ? 1 : clamp(elapsed / shot.duration, 0, 1);
          const landing = !settled && (reduced || t >= 1);
          if (landing) {
            land(shot, reduced);
            settled = true;
          }
          if (!group.hidden) paintCoin(shot, settled ? 1 : t, settled, pixel, camera, width, height, ratio);
          continue;
        }
        const landing = !settled && (reduced || elapsed >= (frames.length - 1) * STEP);
        if (landing) {
          land(shot, reduced);
          settled = true;
        }
        if (!group.hidden)
          paint(shot, settled ? frames.at(-1) : frameAt(frames, elapsed), settled, pixel, camera, width, height, ratio);
      }
    }

    return { throwDice, throwCoin, draw, clear: () => throws.forEach(remove), active: () => throws.size > 0 };
  }

  function paintCoin(shot, t, settled, pixel, camera, width, height, ratio) {
    const { group, canvas, ctx, anchor, unit, range, coin } = shot;
    const ground = unit * camera.s;
    const x = camera.x + anchor.x * camera.s;
    const y = camera.y + anchor.y * camera.s;
    const cached = shot.paint;
    const viewChanged =
      !cached ||
      cached.x !== x ||
      cached.y !== y ||
      cached.ground !== ground ||
      cached.width !== width ||
      cached.height !== height ||
      cached.ratio !== ratio;
    const scale = Math.max(MIN_SCALE, ground);
    if (viewChanged) {
      const pad = scale * 2.1;
      const left = Math.max(0, Math.floor(x + range.left * ground - pad));
      const top = Math.max(0, Math.floor(y + range.top * ground - range.lift * scale - pad));
      const w = Math.min(Math.ceil(width), Math.ceil(x + range.right * ground + pad)) - left;
      const h = Math.min(Math.ceil(height), Math.ceil(y + range.bottom * ground + pad)) - top;
      shot.paint = { x, y, ground, width, height, ratio, left, top, w, h };
      group.style.visibility = w <= 0 || h <= 0 ? 'hidden' : '';
      if (w <= 0 || h <= 0) return;
      const pixelWidth = Math.ceil(w * ratio);
      const pixelHeight = Math.ceil(h * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      canvas.style.left = left + 'px';
      canvas.style.top = top + 'px';
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(pixelWidth / w, 0, 0, pixelHeight / h, 0, 0);
    }
    const state = shot.paint;
    const { left, top, w, h } = state;
    if (w <= 0 || h <= 0 || (settled && state.settled && state.pixel === pixel)) return;
    if (state.pixel !== pixel) canvas.dataset.style = pixel ? 'pixel' : 'clean';
    state.settled = settled;
    state.pixel = pixel;
    ctx.clearRect(0, 0, w, h);
    const project = ([px, py, pz]) => [x - left + px * ground, y - top + py * sin * ground - pz * cos * scale];
    const z = settled ? 0 : 4.2 * Math.sin(t * Math.PI) * (1 - 0.15 * t);
    const [sx, sy] = project([z * 0.22, z * 0.32, 0]);
    const [cx, cy] = project([0, 0, z]);
    const r = scale * 0.92;
    const ry = settled ? 0.72 : Math.max(0.18, Math.abs(Math.cos(t * Math.PI * 6))) * 0.85;
    ctx.save();
    ctx.globalAlpha = 0.55 / (1 + z * 0.35);
    if (pixel) {
      ctx.fillStyle = '#12122488';
      ctx.fillRect(Math.round(sx - r * 0.7), Math.round(sy - r * 0.35), Math.round(r * 1.4), Math.round(r * 0.7));
    } else {
      ctx.fillStyle = '#10131d';
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * 0.82, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.imageSmoothingEnabled = !pixel;
    ctx.translate(cx, cy);
    ctx.fillStyle = '#8a6324';
    ctx.beginPath();
    ctx.ellipse(0, Math.max(2, scale * 0.12), r, r * ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8a14f';
    ctx.strokeStyle = '#25170e';
    ctx.lineWidth = pixel ? 2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#b27d32';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.78, r * ry * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (ry > 0.35) {
      ctx.scale(1, ry);
      ctx.fillStyle = '#25170e';
      ctx.font = `800 ${Math.round(r * 0.95)}px ${pixel ? 'monospace' : 'Georgia, serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(coin === 'Cruz' ? 'X' : 'C', 0, r * 0.05);
    }
    ctx.restore();
  }

  function paint(shot, poses, settled, pixel, camera, width, height, ratio) {
    const { group, canvas, ctx, extra, anchor, unit, bodies, range } = shot;
    const ground = unit * camera.s;
    const x = camera.x + anchor.x * camera.s;
    const y = camera.y + anchor.y * camera.s;
    const cached = shot.paint;
    const viewChanged =
      !cached ||
      cached.x !== x ||
      cached.y !== y ||
      cached.ground !== ground ||
      cached.width !== width ||
      cached.height !== height ||
      cached.ratio !== ratio;
    const scale = Math.max(MIN_SCALE, ground);
    if (viewChanged) {
      const pad = scale * 2.1;
      const left = Math.max(0, Math.floor(x + range.left * ground - pad));
      const top = Math.max(0, Math.floor(y + range.top * ground - range.lift * scale - pad));
      const w = Math.min(Math.ceil(width), Math.ceil(x + range.right * ground + pad)) - left;
      const h = Math.min(Math.ceil(height), Math.ceil(y + range.bottom * ground + pad)) - top;
      shot.paint = { x, y, ground, width, height, ratio, left, top, w, h };
      group.style.visibility = w <= 0 || h <= 0 ? 'hidden' : '';
      if (w <= 0 || h <= 0) return;
      const pixelWidth = Math.ceil(w * ratio);
      const pixelHeight = Math.ceil(h * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      canvas.style.left = left + 'px';
      canvas.style.top = top + 'px';
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(pixelWidth / w, 0, 0, pixelHeight / h, 0, 0);
      if (extra) {
        extra.style.left = clamp(x + ((range.left + range.right) * ground) / 2, 22, width - 22) + 'px';
        extra.style.top = clamp(y + range.bottom * ground + scale, 0, height - 22) + 'px';
      }
    }
    const state = shot.paint;
    const { left, top, w, h } = state;
    if (w <= 0 || h <= 0 || (settled && state.settled && state.pixel === pixel)) return;
    if (state.pixel !== pixel) canvas.dataset.style = pixel ? 'pixel' : 'clean';
    state.settled = settled;
    state.pixel = pixel;
    ctx.clearRect(0, 0, w, h);
    const project = ([px, py, pz]) => [x - left + px * ground, y - top + py * sin * ground - pz * cos * scale];
    const scene = [];
    for (const [i, pose] of poses.entries()) {
      if (pose) scene.push({ pose, body: bodies[i], alpha: settled && bodies[i].dropped ? 0.39 : 1 });
    }
    for (const { body, pose, alpha } of scene) shadow(ctx, project, scale, body, pose, alpha, pixel);
    scene.sort((a, b) => dot(a.pose.p, view) - dot(b.pose.p, view));
    const drawDie = pixel ? pixelDie : cleanDie;
    for (const { body, pose, alpha } of scene) drawDie(ctx, project, scale, body, pose, alpha);
  }

  const api = { createLayer, simulate, frameAt, STEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoardDice = api;
})(globalThis);
