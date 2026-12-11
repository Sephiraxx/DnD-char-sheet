/* Esculturas de elementales del Manual de Monstruos (lote 6). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  function smoothTrail(m, points, radii, color) {
    const curve = [[...points[0], radii[0]]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const ra = radii[i - 1];
      const rb = radii[i];
      curve.push(
        [a[0] * 0.72 + b[0] * 0.28, a[1] * 0.72 + b[1] * 0.28, a[2] * 0.72 + b[2] * 0.28, ra * 0.72 + rb * 0.28],
        [a[0] * 0.28 + b[0] * 0.72, a[1] * 0.28 + b[1] * 0.72, a[2] * 0.28 + b[2] * 0.72, ra * 0.28 + rb * 0.72],
      );
    }
    curve.push([...points.at(-1), radii.at(-1)]);
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay, az, ar] = curve[i - 1];
      const [bx, by, bz, br] = curve[i];
      m.rod([ax, ay, az], [bx, by, bz], ar, br, color, 10);
      m.oval(bx, by, bz, br, br, br, color);
    }
  }

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    const fingers = tips.map(mirror);
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.055, 0.035, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.028, 0.005, rib, 6);
    }
  }

  function swirl(m, [x, y, z], [start, sweep, rise], [inner, outer], [base, tip], color) {
    const segments = Math.ceil(Math.abs(sweep) / 0.35);
    const rings = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = start + t * sweep;
      const radius = inner + t * (outer - inner);
      const width = base + t * (tip - base);
      rings.push(
        Array.from({ length: 7 }, (_, j) => {
          const section = (j * Math.PI * 2) / 7;
          const lip = radius + width * Math.cos(section);
          return [x + lip * Math.cos(angle), y + t * rise + width * Math.sin(section) * 0.7, z + lip * Math.sin(angle)];
        }),
      );
    }
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < rings[i].length; j++) {
        const k = (j + 1) % rings[i].length;
        m.membrane(rings[i - 1][j], rings[i - 1][k], rings[i][j], color);
        m.membrane(rings[i][j], rings[i - 1][k], rings[i][k], color);
      }
  }

  function block(m, [x, y, z], [w, h, d], color, turn = 0, pitch = 0) {
    m.offset(x, y, z, 1, turn, pitch);
    m.form(
      0,
      0,
      0,
      [
        [-h, w * 0.78, d * 0.76],
        [-h * 0.66, w, d],
        [h * 0.63, w, d],
        [h, w * 0.8, d * 0.82],
      ],
      color,
      8,
    );
    m.offset(0, 0, 0);
  }

  function flame(m, spike, from, to, radius, outer, inner) {
    spike(m, from, to, radius, outer);
    const lift = [from[0], from[1], from[2] + radius * 0.45];
    spike(m, lift, mix(lift, [to[0], to[1], to[2] + radius * 0.45], 0.62), radius * 0.58, inner);
  }

  sculptures['water-weird'] = (m, { eyes, glow }) => {
    const deep = '#145c73';
    const water = '#29a2bd';
    const crest = '#6ae0df';
    const foam = '#e4fff8';
    const eye = glow('#eaffff', 0.9);

    // Remolino de agua en la base del que emerge el cuerpo serpentino.
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.58, 0.54],
        [0.08, 0.61, 0.56],
        [0.2, 0.42, 0.39],
        [0.34, 0.22, 0.21],
      ],
      deep,
      14,
      true,
    );
    swirl(m, [0, 0.23, 0], [0.4, 7.2, 0.42], [0.56, 0.24], [0.095, 0.04], water);
    swirl(m, [0, 0.28, 0], [2.2, 4.6, 0.22], [0.58, 0.38], [0.06, 0.02], foam);

    // Cuerpo en S fluido de serpiente acuática, sin brazos.
    const spine = [
      [-0.36, 0.34, 0.16],
      [-0.24, 0.44, -0.26],
      [0.14, 0.62, -0.34],
      [0.34, 0.92, -0.06],
      [0.12, 1.24, 0.16],
      [-0.12, 1.56, -0.04],
      [-0.03, 1.86, 0.18],
      [0.0, 2.02, 0.36],
    ];
    smoothTrail(m, spine, [0.21, 0.22, 0.21, 0.19, 0.17, 0.155, 0.14, 0.13], water);
    for (const [x, y, z, r] of [
      [0.12, 1.24, 0.16, 0.15],
      [-0.1, 1.56, 0.02, 0.13],
      [-0.03, 1.84, 0.24, 0.12],
    ]) {
      m.oval(x, y - 0.02, z + r * 0.65, r * 0.72, r * 0.85, r * 0.48, crest);
    }

    // Cresta dorsal de aletas acuáticas curvadas hacia atrás.
    const dorsal = [
      [0.26, 1.04, -0.04, 0.16, -0.22],
      [0.0, 1.4, 0.04, 0.2, -0.24],
      [-0.08, 1.72, 0.02, 0.2, -0.24],
      [-0.01, 2.02, 0.24, 0.2, -0.22],
    ];
    for (const [x, y, z, rise, backZ] of dorsal) {
      const tip = [x, y + rise, z + backZ];
      m.membrane([x, y + 0.03, z + 0.04], tip, [x, y - 0.22, z - 0.08], crest);
      m.rod([x, y + 0.02, z + 0.02], tip, 0.034, 0.01, foam, 6);
    }

    // Cabeza de sierpe marina con aletas laterales abiertas hacia atrás y ojos luminosos.
    m.oval(0, 2.04, 0.42, 0.17, 0.15, 0.22, water);
    m.oval(0, 2.04, 0.6, 0.125, 0.09, 0.19, crest);
    m.oval(0, 1.92, 0.58, 0.11, 0.055, 0.17, deep);
    m.oval(0, 1.86, 0.54, 0.105, 0.045, 0.16, water);
    eyes(m, 0, 2.11, 0.56, 0.105, 0.048, eye);
    for (const s of sides) {
      const root = [s * 0.15, 2.04, 0.36];
      const topFin = [s * 0.44, 2.16, 0.04];
      const lowFin = [s * 0.38, 1.86, 0.02];
      m.membrane(root, topFin, lowFin, crest);
      m.rod(root, topFin, 0.034, 0.008, water, 6);
      m.rod(root, lowFin, 0.028, 0.008, foam, 6);
    }
  };

  sculptures['galeb-duhr'] = (m, { trail, eyes, glow }) => {
    const rock = '#6d6860';
    const ridge = '#999284';
    const shade = '#46423d';
    const moss = '#658044';
    const eye = glow('#ffba4a', 0.9);

    // Piernas cortas y pies anchos de roca sosteniendo el cuerpo de peñasco.
    for (const s of sides) {
      const z = s < 0 ? 0.08 : -0.06;
      const hip = [s * 0.26, 0.62, z];
      const foot = [s * 0.32, 0.28, z];
      trail(m, [hip, foot], [0.18, 0.155], shade);
      block(m, [foot[0], 0.26, z + 0.06], [0.165, 0.09, 0.21], rock, -s * 0.12);
    }

    // Cuerpo macizo en forma de peñasco redondeado y facetado, sin cuello.
    m.form(
      0,
      0.46,
      -0.02,
      [
        [0, 0.42, 0.34],
        [0.24, 0.54, 0.44],
        [0.58, 0.56, 0.45],
        [0.88, 0.46, 0.38],
        [1.1, 0.26, 0.24],
      ],
      rock,
      10,
    );
    block(m, [-0.18, 1.18, -0.08], [0.34, 0.28, 0.32], ridge, 0.25, -0.14);
    block(m, [0.2, 1.08, -0.12], [0.32, 0.26, 0.3], rock, -0.22, 0.12);
    block(m, [0.0, 1.38, -0.02], [0.3, 0.2, 0.28], ridge, 0.08, 0.1);

    // Musgo sobre la coronilla y los hombros del peñasco.
    for (const [x, y, z, w, h, d] of [
      [-0.14, 1.54, -0.02, 0.2, 0.08, 0.18],
      [0.14, 1.48, -0.12, 0.18, 0.075, 0.16],
      [-0.38, 1.24, -0.1, 0.14, 0.07, 0.14],
      [0.36, 1.18, -0.14, 0.14, 0.065, 0.14],
      [0.02, 1.36, -0.34, 0.18, 0.08, 0.12],
    ]) {
      m.oval(x, y, z, w, h, d, moss);
    }

    // Rostro tallado directo en el frente de la roca: ceño alto, ojos ámbar bien despejados y boca ancha.
    block(m, [0, 1.26, 0.34], [0.28, 0.075, 0.12], ridge, 0, -0.08);
    eyes(m, 0, 1.12, 0.49, 0.13, 0.058, eye);
    m.oval(0, 0.91, 0.45, 0.22, 0.065, 0.09, shade);
    block(m, [0, 0.78, 0.4], [0.24, 0.085, 0.12], ridge, 0, 0.1);

    // Brazos cortos y gruesos con puños enormes pegados al peñasco.
    for (const s of sides) {
      const shoulder = [s * 0.48, 0.98, 0.04];
      const elbow = [s * 0.62, 0.76, 0.16];
      const fist = s > 0 ? [0.5, 0.88, 0.42] : [-0.52, 0.66, 0.38];
      trail(m, [shoulder, elbow, fist], [0.17, 0.145, 0.14], rock);
      block(m, shoulder, [0.18, 0.17, 0.18], ridge, s * 0.2);
      block(m, fist, [0.16, 0.15, 0.16], ridge, -s * 0.25);
    }
  };

  sculptures.marid = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#56b3ad';
    const fin = '#8ee0d4';
    const tail = '#245e73';
    const gold = metal('#e2b24e', 0.68);
    const steel = metal('#d4ebef', 0.75);
    const eye = glow('#f0fff8', 0.88);

    // Cola marina fluida enroscada sobre la base, con aleta caudal abierta atrás.
    const coil = [
      [-0.58, 0.84, -0.34],
      [-0.46, 0.46, -0.44],
      [-0.02, 0.34, -0.52],
      [0.42, 0.34, -0.26],
      [0.42, 0.42, 0.2],
      [0.06, 0.62, 0.22],
      [0.0, 0.96, 0.04],
      [0.0, 1.2, 0.0],
    ];
    smoothTrail(m, coil, [0.075, 0.14, 0.19, 0.22, 0.24, 0.26, 0.28, 0.3], tail);
    // Aleta caudal bífida ancha en el extremo de la cola.
    const fork = [-0.58, 0.84, -0.34];
    for (const [dx, dy, dz] of [
      [-0.28, 0.42, -0.2],
      [-0.36, -0.12, -0.26],
    ]) {
      const tip = [fork[0] + dx, fork[1] + dy, fork[2] + dz];
      const mid = [fork[0] + dx * 0.55, fork[1] + dy * 0.55, fork[2] + dz * 0.55];
      m.membrane(fork, tip, [mid[0] + 0.05, mid[1] + 0.18, mid[2]], fin);
      m.membrane(fork, tip, [mid[0] - 0.05, mid[1] - 0.12, mid[2]], fin);
      m.rod(fork, tip, 0.045, 0.012, tail, 6);
    }

    // Faja y cinturón de oro, torso ancho de genio marino.
    m.oval(0, 1.22, 0.0, 0.36, 0.13, 0.28, tail);
    m.oval(0, 1.22, 0.27, 0.11, 0.1, 0.05, gold);
    m.form(
      0,
      1.22,
      0,
      [
        [0, 0.29, 0.22],
        [0.24, 0.3, 0.22],
        [0.48, 0.43, 0.26],
        [0.72, 0.5, 0.28],
        [0.84, 0.32, 0.22],
      ],
      skin,
      12,
    );
    m.oval(0, 1.84, 0.13, 0.29, 0.14, 0.15, fin);
    m.rod([0, 2.0, 0.0], [0, 2.13, 0.04], 0.11, 0.1, skin);

    // Cabeza con cabello oscuro, diadema dorada, aletas laterales y barba.
    m.oval(0, 2.24, 0.06, 0.16, 0.18, 0.15, skin);
    m.oval(0, 2.35, 0.03, 0.15, 0.12, 0.145, tail);
    eyes(m, 0, 2.27, 0.2, 0.062, 0.034, eye);
    spike(m, [0, 2.1, 0.19], [0, 1.9, 0.25], 0.075, tail);
    m.form(
      0,
      2.32,
      0.04,
      [
        [0, 0.165, 0.155],
        [0.065, 0.175, 0.165],
      ],
      gold,
      10,
    );
    spike(m, [0, 2.38, 0.2], [0, 2.52, 0.19], 0.048, gold);
    for (const s of sides) {
      const ear = [s * 0.15, 2.24, 0.06];
      const finTop = [s * 0.36, 2.38, -0.06];
      const finLow = [s * 0.33, 2.1, -0.08];
      m.membrane(ear, finTop, finLow, fin);
      m.rod(ear, finTop, 0.028, 0.008, tail, 6);
      m.rod(ear, finLow, 0.024, 0.008, tail, 6);

      const shoulder = [s * 0.46, 1.9, 0];
      const elbow = s > 0 ? [0.7, 2.04, 0.1] : [-0.72, 1.56, -0.02];
      const hand = s > 0 ? [0.68, 2.36, 0.22] : [-0.42, 1.32, 0.18];
      trail(m, [shoulder, elbow, hand], [0.16, 0.12, 0.1], skin);
      m.oval(shoulder[0], shoulder[1] + 0.02, shoulder[2], 0.2, 0.17, 0.19, gold);
      m.rod(mix(elbow, hand, 0.4), mix(elbow, hand, 0.85), 0.12, 0.11, gold, 10);
      m.oval(...hand, 0.1, 0.1, 0.1, skin);
      m.membrane(elbow, [elbow[0] + s * 0.18, elbow[1] - 0.16, elbow[2] - 0.12], hand, fin);
    }

    // Tridente dorado y acero en la mano derecha.
    m.rod([0.64, 0.34, 0.3], [0.69, 2.66, 0.2], 0.042, 0.04, gold, 8);
    m.rod([0.48, 2.66, 0.2], [0.9, 2.66, 0.2], 0.045, 0.045, gold, 8);
    for (const [dx, top] of [
      [-0.18, 3.06],
      [0.0, 3.2],
      [0.18, 3.06],
    ]) {
      spike(m, [0.69 + dx, 2.66, 0.2], [0.69 + dx, top, 0.18], 0.048, steel);
    }
  };

  sculptures.dao = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#a87c52';
    const earth = '#4b3e37';
    const rock = '#7d6754';
    const emerald = '#2b7a58';
    const gold = metal('#e0b04c', 0.68);
    const eye = glow('#ffe070', 0.88);

    // Columna giratoria de tierra y piedras en lugar de piernas.
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.12, 0.12],
        [0.24, 0.24, 0.22],
        [0.54, 0.34, 0.31],
        [0.84, 0.4, 0.34],
        [1.06, 0.38, 0.32],
      ],
      earth,
      10,
    );
    swirl(m, [0, 0.24, 0], [0.3, 8.2, 0.92], [0.16, 0.46], [0.06, 0.13], rock);
    for (const [a, y, r, s] of [
      [0.4, 0.36, 0.46, 0.12],
      [1.8, 0.56, 0.52, 0.13],
      [3.1, 0.44, 0.48, 0.11],
      [4.4, 0.74, 0.5, 0.12],
      [5.5, 0.88, 0.48, 0.11],
    ]) {
      block(m, [Math.cos(a) * r, y, Math.sin(a) * r], [s, s * 0.85, s], rock, a);
    }

    // Cinturón dorado sobre faja esmeralda y torso macizo de genio de tierra.
    m.oval(0, 1.24, 0.0, 0.42, 0.14, 0.32, emerald);
    m.oval(0, 1.24, 0.3, 0.12, 0.11, 0.055, gold);
    m.form(
      0,
      1.24,
      0,
      [
        [0, 0.34, 0.25],
        [0.24, 0.36, 0.25],
        [0.48, 0.49, 0.3],
        [0.72, 0.56, 0.31],
        [0.86, 0.36, 0.24],
      ],
      skin,
      12,
    );
    // Solapas esmeralda limpias sobre el pecho y la espalda, sin quedar hundidas.
    for (const s of sides) {
      m.oval(s * 0.23, 1.54, 0.22, 0.11, 0.24, 0.09, emerald);
      m.oval(s * 0.23, 1.54, -0.2, 0.11, 0.24, 0.09, emerald);
    }
    m.rod([0, 2.02, 0.0], [0, 2.14, 0.04], 0.125, 0.11, skin);

    // Cabeza recia con barba trenzada oscura, corona dorada y cuernos cortos.
    m.oval(0, 2.26, 0.06, 0.175, 0.185, 0.16, skin);
    eyes(m, 0, 2.29, 0.21, 0.066, 0.036, eye);
    spike(m, [0, 2.11, 0.2], [0, 1.82, 0.27], 0.09, earth);
    m.oval(0, 1.98, 0.23, 0.065, 0.045, 0.045, gold);
    m.oval(0, 2.38, 0.03, 0.17, 0.1, 0.16, earth);
    m.form(
      0,
      2.34,
      0.04,
      [
        [0, 0.18, 0.165],
        [0.075, 0.185, 0.17],
      ],
      gold,
      8,
    );
    for (const s of sides) {
      spike(m, [s * 0.13, 2.36, 0.08], [s * 0.28, 2.54, 0.0], 0.06, earth);
      const shoulder = [s * 0.52, 1.9, 0];
      const elbow = s > 0 ? [0.76, 1.6, 0.18] : [-0.74, 1.54, 0.18];
      const hand = s > 0 ? [0.46, 1.66, 0.44] : [-0.14, 1.32, 0.48];
      trail(m, [shoulder, elbow, hand], [0.18, 0.14, 0.115], skin);
      m.oval(...shoulder, 0.21, 0.17, 0.19, gold);
      m.rod(mix(elbow, hand, 0.4), mix(elbow, hand, 0.85), 0.135, 0.125, gold, 10);
      m.oval(...hand, 0.115, 0.115, 0.115, skin);
    }

    // Gran maza de piedra y oro sostenida en diagonal a dos manos.
    m.rod([-0.24, 1.24, 0.49], [0.68, 2.26, 0.34], 0.052, 0.052, earth, 8);
    block(m, [0.68, 2.26, 0.34], [0.22, 0.24, 0.38], rock, -0.55, 0.55);
    block(m, [0.68, 2.26, 0.34], [0.26, 0.09, 0.18], gold, -0.55, 0.55);
  };

  sculptures['fire-snake'] = (m, { trail, spike, eyes, glow }) => {
    const scale = '#a63324';
    const ridge = '#522325';
    const belly = glow('#f28b29', 0.48);
    const fire = glow('#ff6521', 0.68);
    const blaze = glow('#ffe264', 0.88);

    // Espiral suave sobre la base y cuello alzado como una cobra de fuego.
    const coil = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = 0.2 + t * Math.PI * 2.15;
      const r = 0.46 - t * 0.22;
      coil.push([Math.sin(a) * r, 0.28 + t * 0.14, Math.cos(a) * r]);
    }
    const radii = coil.map((_, i) => 0.035 + Math.min(i, 9) * 0.015);
    smoothTrail(m, coil, radii, scale);
    const tailTip = coil[0];
    flame(m, spike, tailTip, [tailTip[0] * 1.35, 0.54, tailTip[2] * 1.35], 0.065, fire, blaze);

    const neck = [coil.at(-1), [0.06, 0.72, -0.14], [0.02, 1.06, -0.02], [0.0, 1.34, 0.18], [0.0, 1.54, 0.32]];
    trail(m, neck, [0.165, 0.175, 0.16, 0.14, 0.13], scale);
    // Capucha dorsal ancha de serpiente de fuego y placas ventrales encendidas.
    m.oval(0, 1.22, 0.11, 0.26, 0.26, 0.12, scale);
    m.oval(0, 1.18, 0.21, 0.135, 0.22, 0.075, belly);
    m.oval(0.02, 0.9, 0.1, 0.12, 0.18, 0.075, belly);

    // Cabeza de víbora con hocico, mandíbula y ojos brillantes.
    m.oval(0, 1.58, 0.36, 0.17, 0.13, 0.17, scale);
    m.oval(0, 1.55, 0.54, 0.12, 0.075, 0.14, scale);
    m.oval(0, 1.48, 0.52, 0.1, 0.045, 0.12, ridge);
    m.oval(0, 1.45, 0.5, 0.095, 0.04, 0.12, belly);
    eyes(m, 0, 1.63, 0.48, 0.095, 0.04, blaze);
    spike(m, [0, 1.49, 0.64], [0, 1.44, 0.8], 0.024, blaze);

    // Cresta de llamas bajando por el cuello y las espiras.
    for (const [x, y, z, tx, ty, tz, r] of [
      [0, 1.68, 0.3, 0, 2.06, 0.08, 0.1],
      [0, 1.42, 0.08, 0, 1.72, -0.16, 0.095],
      [0.02, 1.12, -0.1, 0.04, 1.38, -0.34, 0.09],
      [0.06, 0.78, -0.22, 0.08, 1.02, -0.44, 0.085],
    ]) {
      flame(m, spike, [x, y, z], [tx, ty, tz], r, fire, blaze);
    }
    for (let i = 2; i < coil.length - 3; i += 3) {
      const [x, y, z] = coil[i];
      spike(m, [x, y + 0.07, z], [x * 1.15, y + 0.3, z * 1.15], 0.065, fire);
    }
  };

  function mephit(m, { trail, spike, eyes, stand }, look) {
    const { skin, shade, wing, rib, eye, horn } = look;
    stand(m, 0.62, 0, -0.04);
    m.oval(0, 0.72, -0.04, 0.2, 0.17, 0.18, shade);
    m.oval(0, 0.88, 0.03, 0.19, 0.2, 0.17, skin);
    m.oval(0, 1.15, 0.18, 0.21, 0.19, 0.19, skin);
    m.oval(0, 1.1, 0.31, 0.14, 0.09, 0.1, shade);
    eyes(m, 0, 1.18, 0.33, 0.08, 0.045, eye);
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.12, 1.28, 0.18],
          [s * 0.2, 1.4, 0.1],
          [s * 0.22, 1.46, -0.02],
        ],
        [0.055, 0.04, 0.004],
        horn,
      );
      spike(m, [s * 0.17, 1.17, 0.14], [s * 0.33, 1.22, 0.05], 0.06, skin);
      const fist = [s * 0.31, 0.78 + s * 0.05, 0.33];
      trail(m, [[s * 0.15, 0.96, 0.06], [s * 0.3, 0.86, 0.12], fist], [0.08, 0.06, 0.06], skin);
      m.oval(...fist, 0.075, 0.075, 0.085, shade);
      const heel = [s * 0.16, 0.5 + s * 0.04, -0.06];
      trail(m, [[s * 0.1, 0.72, -0.03], [s * 0.24, 0.62, 0.1], heel], [0.075, 0.065, 0.05], skin);
      m.oval(heel[0], heel[1] - 0.02, 0.02, 0.07, 0.05, 0.12, shade);
      batWing(
        m,
        s,
        [0.12, 0.98, -0.1],
        [0.46, 1.34, -0.18],
        [
          [0.9, 1.44, -0.12],
          [0.8, 1.04, -0.34],
          [0.56, 0.86, -0.36],
          [0.2, 0.86, -0.24],
        ],
        rib,
        wing,
      );
    }
    trail(
      m,
      [
        [0, 0.68, -0.18],
        [-0.16, 0.56, -0.38],
        [-0.38, 0.56, -0.48],
        [-0.48, 0.68, -0.42],
      ],
      [0.07, 0.055, 0.04, 0.005],
      skin,
    );
  }

  sculptures['mud-mephit'] = (m, kit) => {
    const gloss = { color: '#926d47', shine: 28, roughness: 0.4 };
    const mud = '#4a3524';
    mephit(m, kit, {
      skin: '#725338',
      shade: mud,
      wing: '#836345',
      rib: '#3d2c1f',
      horn: '#423328',
      eye: kit.glow('#d8f263', 0.88),
    });
    // Charco de barro sobre la peana, goterones en los puños y pegotes húmedos en lomo y hombros.
    m.oval(0, 0.205, 0.04, 0.34, 0.025, 0.3, mud);
    m.oval(0.08, 0.215, 0.1, 0.17, 0.022, 0.14, gloss);
    for (const s of sides) {
      const fist = [s * 0.31, 0.78 + s * 0.05, 0.33];
      kit.spike(m, [fist[0], fist[1] - 0.05, fist[2]], [fist[0], fist[1] - 0.24, fist[2] + 0.02], 0.055, gloss);
      m.oval(s * 0.18, 1.02, 0.04, 0.1, 0.085, 0.09, gloss);
    }
    m.oval(0, 0.88, 0.17, 0.12, 0.12, 0.07, gloss);
  };

  sculptures['smoke-mephit'] = (m, kit) => {
    const smoke = '#7b818c';
    const wisp = '#adb3bd';
    const ember = kit.glow('#ff7828', 0.88);
    mephit(m, kit, {
      skin: '#3b3d44',
      shade: '#23242a',
      wing: '#565963',
      rib: '#23242a',
      horn: '#1e1f24',
      eye: ember,
    });
    // Brasa encendida en el pecho y volutas de humo detrás de la cabeza y alrededor de los pies.
    m.oval(0, 0.9, 0.17, 0.095, 0.11, 0.055, ember);
    swirl(m, [0, 0.28, -0.02], [0.2, 6.8, 0.36], [0.32, 0.2], [0.065, 0.025], smoke);
    for (const [x, y, z, r, color] of [
      [0, 1.38, -0.08, 0.13, smoke],
      [0.12, 1.52, -0.16, 0.1, wisp],
      [-0.1, 1.6, -0.2, 0.09, smoke],
      [0.02, 1.72, -0.24, 0.07, wisp],
      [0.24, 1.08, -0.06, 0.095, smoke],
      [-0.24, 1.08, -0.06, 0.095, smoke],
    ]) {
      m.oval(x, y, z, r, r * 0.85, r, color);
    }
    kit.trail(
      m,
      [
        [-0.48, 0.68, -0.42],
        [-0.56, 0.96, -0.44],
        [-0.44, 1.24, -0.46],
      ],
      [0.07, 0.055, 0.012],
      wisp,
    );
  };
})(globalThis);
