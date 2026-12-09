/* Esculturas de los diablos del SRD y la saga nocturna. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const mirror = ([x, y, z], side) => [side * x, y, z];
  const between = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);

  // Ala de murciélago: hueso del brazo, dedos y membrana festoneada entre ellos.
  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const shoulder = mirror(joint, side);
    const knuckle = mirror(wrist, side);
    const fingers = tips.map(tip => mirror(tip, side));
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.06, 0.038, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.032, 0.006, rib, 6);
    }
  }

  // Pluma ancha con dos caras, como las alas de los ángeles caídos.
  function vane(m, base, tip, width, color, edge = color) {
    const mid = between(base, tip, 0.48);
    const a = mid.map((n, i) => n + width[i]);
    const b = mid.map((n, i) => n - width[i]);
    const keel = [mid[0], mid[1] + 0.033, mid[2] + 0.047];
    m.membrane(base, a, keel, color);
    m.membrane(base, keel, b, edge);
    m.membrane(tip, keel, a, color);
    m.membrane(tip, b, keel, edge);
    m.membrane(base, b, a, edge);
    m.membrane(tip, a, b, color);
  }

  // Hoja plana con arista central, visible de canto.
  function blade(m, outline, ridge, face, edge) {
    for (const side of [-1, 1]) {
      const center = [ridge[0], ridge[1], ridge[2] + side * ridge[3]];
      for (let i = 0; i < outline.length; i++)
        m.membrane(center, outline[i], outline[(i + 1) % outline.length], i % 2 ? edge : face);
    }
  }

  // Cadena gruesa: eslabones alternos que se leen como un cordón metálico a 32 px.
  function chain(m, points, radius, color, dark) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const length = Math.hypot(...b.map((n, axis) => n - a[axis]));
      const count = Math.max(2, Math.round(length / (radius * 1.7)));
      for (let k = 0; k < count; k++) {
        const [x, y, z] = between(a, b, k / count);
        const big = (i + k) % 2 === 0;
        m.oval(
          x,
          y,
          z,
          radius * (big ? 1.05 : 0.8),
          radius * (big ? 1.05 : 0.8),
          radius * (big ? 1.05 : 0.8),
          big ? color : dark,
        );
      }
    }
    const [x, y, z] = points.at(-1);
    m.oval(x, y, z, radius, radius, radius, color);
  }

  sculptures['bearded-devil'] = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#a3704a';
    const belly = '#c79a6c';
    const shade = '#6e4632';
    const beard = '#3d5a36';
    const tendril = '#7a9a4c';
    const haft = '#4a3126';
    const steel = metal('#c2cbcc');
    const edge = metal('#e5ece6');

    // Torso enjuto y erguido, piel ocre curtida.
    m.form(
      0,
      0.9,
      -0.06,
      [
        [0, 0.21, 0.16],
        [0.24, 0.19, 0.15],
        [0.5, 0.28, 0.2],
        [0.66, 0.22, 0.15],
      ],
      hide,
      10,
    );
    m.oval(0, 1.24, 0.09, 0.19, 0.2, 0.09, belly);
    m.oval(0, 0.95, -0.04, 0.24, 0.1, 0.19, shade);

    // Cabeza alargada con orejas puntiagudas.
    m.rod([0, 1.52, -0.02], [0, 1.66, 0.06], 0.1, 0.09, hide);
    m.oval(0, 1.78, 0.08, 0.16, 0.18, 0.16, hide);
    m.oval(0, 1.72, 0.2, 0.11, 0.09, 0.1, belly);
    eyes(m, 0, 1.8, 0.21, 0.075, 0.04, glow('#ffd35a'));
    for (const s of [-1, 1]) spike(m, [s * 0.13, 1.82, 0.04], [s * 0.36, 1.95, -0.08], 0.07, hide);

    // Barba de tentáculos verdinegros que cuelga sobre el pecho.
    m.oval(0, 1.56, 0.22, 0.2, 0.17, 0.13, beard);
    for (const [x, z, end, curl] of [
      [-0.14, 0.26, 1.2, -0.08],
      [-0.05, 0.32, 1.1, 0.05],
      [0.05, 0.32, 1.14, -0.05],
      [0.14, 0.26, 1.22, 0.08],
      [0, 0.3, 1.04, 0],
    ]) {
      trail(
        m,
        [
          [x, 1.62, z],
          [x * 1.3 + curl, 1.42, z + 0.07],
          [x * 1.1 - curl, end, z + 0.05],
        ],
        [0.07, 0.058, 0.014],
        Math.abs(x) > 0.1 ? beard : tendril,
      );
    }

    for (const s of [-1, 1]) {
      // Piernas de pie firme con garras.
      const z = s < 0 ? 0.14 : -0.12;
      const knee = [s * 0.2, 0.62, z + 0.1];
      const foot = [s * 0.24, 0.26, z];
      trail(m, [[s * 0.12, 0.96, -0.05], knee, foot], [0.12, 0.09, 0.07], hide);
      m.oval(foot[0], 0.24, z + 0.07, 0.09, 0.06, 0.15, shade);
      spike(m, [foot[0], 0.23, z + 0.18], [foot[0], 0.2, z + 0.29], 0.035, '#e7d8b8');

      // Brazos flacos que empuñan la guja frente al cuerpo.
      const shoulder = [s * 0.27, 1.48, -0.02];
      const elbow = [s * 0.4, 1.2, 0.12];
      const hand = s > 0 ? [0.22, 1.3, 0.38] : [-0.18, 0.98, 0.4];
      trail(m, [shoulder, elbow, hand], [0.1, 0.075, 0.062], hide);
      m.oval(...shoulder, 0.12, 0.11, 0.11, shade);
      m.oval(...hand, 0.075, 0.08, 0.075, belly);
    }

    // Cola con punta de flecha.
    trail(
      m,
      [
        [0, 0.95, -0.2],
        [0.2, 0.7, -0.45],
        [0.46, 0.5, -0.5],
        [0.66, 0.46, -0.3],
      ],
      [0.07, 0.058, 0.044, 0.03],
      hide,
    );
    spike(m, [0.66, 0.46, -0.3], [0.78, 0.48, -0.12], 0.07, shade);

    // Guja: asta larga y hoja ancha dentada.
    const butt = [-0.36, 0.42, 0.46];
    const top = [0.42, 2.2, 0.3];
    m.rod(butt, top, 0.04, 0.04, haft, 7);
    m.rod(between(butt, top, 0.9), top, 0.058, 0.058, steel, 6);
    blade(
      m,
      [
        [0.4, 2.12, 0.31],
        [0.64, 2.28, 0.31],
        [0.7, 2.58, 0.27],
        [0.58, 2.82, 0.23],
        [0.5, 2.62, 0.25],
        [0.44, 2.4, 0.28],
      ],
      [0.52, 2.42, 0.28, 0.035],
      steel,
      edge,
    );
    spike(m, [0.4, 2.28, 0.3], [0.2, 2.46, 0.3], 0.05, steel);
  };

  sculptures['bone-devil'] = (m, { trail, spike, eyes, glow }) => {
    const bone = '#dccfa8';
    const sinew = '#a08e6e';
    const shade = '#6d5e4c';
    const wing = '#5f5346';
    const stinger = '#2f2a2c';
    const eye = glow('#ff6a3d');

    // Torso descarnado: costillas a la vista y espinazo marcado.
    m.form(
      0,
      0.98,
      -0.08,
      [
        [0, 0.15, 0.12],
        [0.22, 0.13, 0.11],
        [0.5, 0.25, 0.18],
        [0.72, 0.27, 0.17],
        [0.84, 0.17, 0.12],
      ],
      sinew,
      10,
    );
    for (const [y, w] of [
      [1.32, 0.24],
      [1.44, 0.27],
      [1.56, 0.28],
    ])
      m.form(
        0,
        y,
        -0.06,
        [
          [0, w, 0.18],
          [0.045, w, 0.18],
        ],
        bone,
        10,
      );
    m.oval(0, 1.02, -0.07, 0.2, 0.09, 0.16, bone);

    // Cráneo alargado, cuencas oscuras y mandíbula saliente.
    m.rod([0, 1.78, -0.04], [0, 1.9, 0.08], 0.07, 0.07, sinew);
    m.oval(0, 2.02, 0.08, 0.16, 0.16, 0.2, bone);
    m.oval(0, 1.92, 0.24, 0.11, 0.07, 0.11, bone);
    m.oval(0, 1.87, 0.26, 0.09, 0.03, 0.09, stinger);
    eyes(m, 0, 2.03, 0.24, 0.07, 0.045, stinger);
    eyes(m, 0, 2.03, 0.27, 0.07, 0.03, eye);
    for (const s of [-1, 1]) spike(m, [s * 0.1, 2.12, 0.02], [s * 0.2, 2.3, -0.16], 0.06, shade);

    for (const s of [-1, 1]) {
      // Piernas largas y huesudas.
      const z = s < 0 ? 0.14 : -0.12;
      const knee = [s * 0.22, 0.66, z + 0.14];
      const foot = [s * 0.26, 0.24, z];
      trail(m, [[s * 0.12, 1.0, -0.06], knee, foot], [0.09, 0.065, 0.05], sinew);
      m.oval(...knee, 0.075, 0.08, 0.075, bone);
      m.oval(foot[0], 0.22, z + 0.07, 0.08, 0.05, 0.15, bone);

      // Brazos larguísimos con garras abiertas.
      const shoulder = [s * 0.3, 1.66, -0.05];
      const elbow = [s * 0.5, 1.32, 0.08];
      const hand = [s * 0.5, 1.02, 0.34];
      trail(m, [shoulder, elbow, hand], [0.08, 0.06, 0.05], sinew);
      m.oval(...shoulder, 0.1, 0.09, 0.09, bone);
      m.oval(...elbow, 0.06, 0.06, 0.06, bone);
      for (const dx of [-0.05, 0, 0.05])
        spike(m, hand, [hand[0] + dx * 1.6, hand[1] - 0.16, hand[2] + 0.12], 0.035, bone);

      // Alas raídas y oscuras.
      batWing(
        m,
        s,
        [0.14, 1.62, -0.2],
        [0.52, 2.05, -0.38],
        [
          [0.92, 2.1, -0.5],
          [0.95, 1.6, -0.62],
          [0.72, 1.24, -0.6],
          [0.38, 1.3, -0.44],
        ],
        sinew,
        wing,
      );
    }

    // Cola de escorpión que se arquea sobre la cabeza con el aguijón al frente.
    const tail = [
      [0, 1.0, -0.2],
      [0, 0.9, -0.48],
      [0, 1.1, -0.74],
      [0, 1.55, -0.86],
      [0, 2.05, -0.74],
      [0, 2.4, -0.44],
      [0, 2.52, -0.1],
    ];
    trail(m, tail, [0.1, 0.095, 0.09, 0.085, 0.08, 0.07, 0.06], sinew);
    for (const point of tail.slice(1)) m.oval(...point, 0.1, 0.1, 0.1, bone);
    m.oval(0, 2.46, 0.04, 0.09, 0.1, 0.12, bone);
    spike(m, [0, 2.44, 0.1], [0, 2.22, 0.34], 0.075, stinger);
  };

  sculptures['chain-devil'] = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#c6a493';
    const shade = '#8e6c62';
    const iron = metal('#8f969c', 0.72, 0.3);
    const darkIron = metal('#545a60', 0.6, 0.36);
    const hook = metal('#c9cfd2');
    const cloth = '#4b2a30';
    const eye = glow('#ff4a3a');

    // Cuerpo pálido envuelto en vueltas de cadena.
    m.form(
      0,
      0.88,
      -0.04,
      [
        [0, 0.2, 0.15],
        [0.25, 0.18, 0.14],
        [0.52, 0.27, 0.18],
        [0.7, 0.21, 0.14],
      ],
      skin,
      10,
    );
    m.form(
      0,
      0.62,
      0.0,
      [
        [0, 0.25, 0.2],
        [0.36, 0.2, 0.16],
      ],
      cloth,
      9,
    );
    for (const [y, rx, rz, tilt] of [
      [0.98, 0.22, 0.17, 0.06],
      [1.18, 0.21, 0.16, -0.07],
      [1.38, 0.27, 0.2, 0.08],
    ]) {
      const ring = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [Math.sin(a) * rx, y + Math.sin(a) * tilt, Math.cos(a) * rz - 0.02];
      });
      chain(m, ring, 0.045, iron, darkIron);
    }
    chain(
      m,
      [
        [-0.25, 1.58, 0.06],
        [0, 1.3, 0.2],
        [0.22, 0.98, 0.16],
      ],
      0.05,
      iron,
      darkIron,
    );

    // Cabeza calva vendada de cadenas, solo asoman los ojos rojos.
    m.rod([0, 1.55, -0.02], [0, 1.68, 0.03], 0.09, 0.085, skin);
    m.oval(0, 1.8, 0.05, 0.15, 0.17, 0.15, skin);
    eyes(m, 0, 1.82, 0.18, 0.065, 0.038, eye);
    chain(
      m,
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return [Math.sin(a) * 0.16, 1.74 + Math.cos(a) * 0.02, Math.cos(a) * 0.16 + 0.05];
      }),
      0.04,
      iron,
      darkIron,
    );

    for (const s of [-1, 1]) {
      const z = s < 0 ? 0.12 : -0.1;
      const knee = [s * 0.2, 0.6, z + 0.08];
      const foot = [s * 0.25, 0.25, z];
      trail(m, [[s * 0.12, 0.92, -0.04], knee, foot], [0.11, 0.085, 0.065], skin);
      chain(m, [[s * 0.21, 0.5, z + 0.1], knee], 0.04, iron, darkIron);
      m.oval(foot[0], 0.23, z + 0.06, 0.085, 0.055, 0.14, shade);

      // Brazos abiertos: de cada mano cuelga una cadena con garfio.
      const shoulder = [s * 0.27, 1.5, -0.02];
      const elbow = [s * 0.46, 1.32, 0.06];
      const hand = [s * 0.58, 1.28, 0.24];
      trail(m, [shoulder, elbow, hand], [0.1, 0.075, 0.062], skin);
      m.oval(...shoulder, 0.11, 0.1, 0.1, shade);
      m.oval(...hand, 0.075, 0.075, 0.075, shade);
    }

    // Cadena derecha girando en arco por encima; izquierda arrastrada hasta el suelo.
    const swing = [
      [0.58, 1.28, 0.24],
      [0.74, 1.62, 0.3],
      [0.7, 2.02, 0.12],
      [0.42, 2.24, -0.12],
      [0.06, 2.24, -0.26],
    ];
    chain(m, swing, 0.05, iron, darkIron);
    spike(m, [0.06, 2.24, -0.26], [-0.18, 2.14, -0.28], 0.06, hook);
    spike(m, [0.06, 2.24, -0.26], [0.0, 2.44, -0.3], 0.045, hook);
    const drag = [
      [-0.58, 1.28, 0.24],
      [-0.66, 0.86, 0.36],
      [-0.6, 0.42, 0.5],
      [-0.36, 0.24, 0.62],
    ];
    chain(m, drag, 0.05, iron, darkIron);
    spike(m, [-0.36, 0.24, 0.62], [-0.18, 0.32, 0.72], 0.06, hook);
    spike(m, [-0.36, 0.24, 0.62], [-0.3, 0.42, 0.74], 0.045, hook);
  };

  sculptures['horned-devil'] = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#463a40';
    const belly = '#6d5654';
    const shade = '#2c2428';
    const horn = '#d6c090';
    const wing = '#7a2b2b';
    const iron = metal('#8c9198', 0.74, 0.28);
    const tine = metal('#d4d9dc');
    const eye = glow('#ff9a2e');

    // Corpachón encorvado hacia adelante.
    m.oval(0, 0.95, -0.08, 0.3, 0.22, 0.24, shade);
    m.form(
      0,
      0.95,
      -0.06,
      [
        [0, 0.28, 0.22],
        [0.26, 0.3, 0.24],
        [0.56, 0.42, 0.3],
        [0.76, 0.34, 0.24],
      ],
      hide,
      10,
    );
    m.oval(0, 1.36, 0.16, 0.28, 0.24, 0.12, belly);

    // Cabeza baja con dos cuernos enormes curvados al frente.
    m.oval(0, 1.78, 0.22, 0.19, 0.18, 0.19, hide);
    m.oval(0, 1.7, 0.36, 0.13, 0.09, 0.1, belly);
    m.oval(0, 1.64, 0.38, 0.1, 0.03, 0.07, shade);
    eyes(m, 0, 1.8, 0.37, 0.085, 0.042, eye);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.13, 1.88, 0.16],
          [s * 0.32, 2.02, 0.06],
          [s * 0.44, 2.2, 0.16],
          [s * 0.4, 2.34, 0.36],
          [s * 0.3, 2.36, 0.48],
        ],
        [0.1, 0.085, 0.065, 0.04, 0.006],
        horn,
      );

      // Piernas gruesas de pezuña.
      const z = s < 0 ? 0.16 : -0.14;
      const knee = [s * 0.3, 0.64, z + 0.12];
      const foot = [s * 0.34, 0.25, z];
      trail(m, [[s * 0.18, 0.98, -0.06], knee, foot], [0.16, 0.12, 0.09], hide);
      m.oval(foot[0], 0.24, z + 0.07, 0.12, 0.07, 0.17, shade);

      // Brazos pesados que sujetan la horquilla.
      const shoulder = [s * 0.42, 1.6, 0.0];
      const elbow = [s * 0.54, 1.3, 0.16];
      const hand = s > 0 ? [0.3, 1.3, 0.46] : [-0.2, 1.0, 0.5];
      trail(m, [shoulder, elbow, hand], [0.14, 0.11, 0.09], hide);
      m.oval(...shoulder, 0.17, 0.15, 0.15, belly);
      m.oval(...hand, 0.09, 0.09, 0.09, belly);
      spike(m, [s * 0.38, 1.72, -0.04], [s * 0.48, 1.92, -0.14], 0.07, horn);

      // Alas grandes de membrana rojo oscuro.
      batWing(
        m,
        s,
        [0.2, 1.62, -0.24],
        [0.7, 2.12, -0.42],
        [
          [1.2, 2.06, -0.5],
          [1.14, 1.42, -0.66],
          [0.78, 1.04, -0.66],
          [0.36, 1.12, -0.46],
        ],
        shade,
        wing,
      );
    }

    // Cola gruesa con punta de púa.
    trail(
      m,
      [
        [0, 0.96, -0.26],
        [-0.22, 0.68, -0.56],
        [-0.52, 0.5, -0.62],
        [-0.78, 0.52, -0.38],
      ],
      [0.1, 0.08, 0.06, 0.04],
      hide,
    );
    spike(m, [-0.78, 0.52, -0.38], [-0.86, 0.72, -0.16], 0.09, horn);

    // Horquilla de dos puntas apuntando al frente.
    const butt = [-0.46, 0.66, 0.36];
    const head = [0.62, 1.78, 0.62];
    m.rod(butt, head, 0.05, 0.05, '#4d342a', 7);
    m.rod([0.48, 1.8, 0.56], [0.76, 1.6, 0.7], 0.055, 0.055, iron, 6);
    for (const [a, b] of [
      [
        [0.48, 1.8, 0.56],
        [0.74, 2.24, 0.68],
      ],
      [
        [0.76, 1.6, 0.7],
        [1.02, 2.0, 0.84],
      ],
    ]) {
      m.rod(a, between(a, b, 0.7), 0.05, 0.045, iron, 6);
      spike(m, between(a, b, 0.7), b, 0.05, tine);
    }
  };

  sculptures['ice-devil'] = (m, { trail, spike, eyes, glow, metal }) => {
    const chitin = '#b8d6e6';
    const shade = '#6f98bb';
    const belly = '#eaf4f7';
    const dark = '#34506e';
    const eye = glow('#64f0ff');
    const shaft = metal('#9fb4c4');
    const ice = { color: '#bff4ff', emission: 0.5 };

    // Tórax de insecto erguido sobre un abdomen segmentado.
    m.form(
      0,
      0.9,
      -0.1,
      [
        [0, 0.2, 0.16],
        [0.18, 0.24, 0.2],
        [0.36, 0.2, 0.17],
      ],
      shade,
      10,
    );
    m.form(
      0,
      1.2,
      -0.02,
      [
        [0, 0.18, 0.15],
        [0.22, 0.27, 0.2],
        [0.46, 0.33, 0.22],
        [0.6, 0.22, 0.16],
      ],
      chitin,
      10,
    );
    for (const y of [1.28, 1.42, 1.56]) m.oval(0, y, 0.15, 0.16, 0.05, 0.08, belly);

    // Cabeza bulbosa con ojos compuestos y mandíbulas.
    m.oval(0, 1.94, 0.1, 0.2, 0.19, 0.2, chitin);
    m.oval(0, 2.06, 0.0, 0.17, 0.12, 0.16, shade);
    m.oval(0, 1.84, 0.26, 0.12, 0.09, 0.1, belly);
    for (const s of [-1, 1]) {
      m.oval(s * 0.13, 1.98, 0.22, 0.08, 0.09, 0.07, eye);
      trail(
        m,
        [
          [s * 0.08, 1.8, 0.3],
          [s * 0.13, 1.72, 0.42],
          [s * 0.04, 1.68, 0.5],
        ],
        [0.045, 0.035, 0.006],
        dark,
      );
      spike(m, [s * 0.1, 2.12, 0.02], [s * 0.22, 2.34, -0.16], 0.05, shade);

      // Patas articuladas de insecto.
      const z = s < 0 ? 0.14 : -0.12;
      const hip = [s * 0.16, 0.96, -0.1];
      const knee = [s * 0.32, 0.72, z + 0.18];
      const hock = [s * 0.3, 0.44, z - 0.08];
      const foot = [s * 0.32, 0.24, z + 0.06];
      trail(m, [hip, knee, hock, foot], [0.1, 0.075, 0.06, 0.05], chitin);
      m.oval(...knee, 0.075, 0.075, 0.075, shade);
      spike(m, [foot[0], 0.22, z + 0.06], [foot[0], 0.2, z + 0.24], 0.05, dark);

      // Brazos con pinzas.
      const shoulder = [s * 0.32, 1.66, -0.02];
      const elbow = [s * 0.48, 1.38, 0.1];
      const hand = s > 0 ? [0.5, 1.4, 0.34] : [-0.36, 1.1, 0.38];
      trail(m, [shoulder, elbow, hand], [0.1, 0.075, 0.06], chitin);
      m.oval(...shoulder, 0.13, 0.11, 0.12, shade);
      m.oval(...elbow, 0.07, 0.07, 0.07, dark);
      spike(m, hand, [hand[0] + s * 0.06, hand[1] - 0.06, hand[2] + 0.18], 0.05, dark);
      spike(m, hand, [hand[0] - s * 0.06, hand[1] - 0.1, hand[2] + 0.16], 0.045, dark);
    }

    // Cola larga con hilera de púas de hielo.
    const tail = [
      [0, 0.96, -0.24],
      [0.14, 0.7, -0.52],
      [0.38, 0.5, -0.7],
      [0.68, 0.44, -0.62],
      [0.88, 0.5, -0.36],
    ];
    trail(m, tail, [0.1, 0.085, 0.068, 0.05, 0.02], chitin);
    for (const [x, y, z] of tail.slice(0, -1)) spike(m, [x, y, z], [x, y + 0.2, z - 0.06], 0.05, belly);

    // Lanza con punta de hielo brillante.
    const butt = [0.52, 0.24, 0.44];
    const top = [0.48, 2.3, 0.3];
    m.rod(butt, top, 0.035, 0.035, shaft, 7);
    m.form(
      0.48,
      2.28,
      0.3,
      [
        [0, 0.03, 0.03],
        [0.1, 0.085, 0.085],
        [0.5, 0.006, 0.006],
      ],
      ice,
      6,
    );
  };

  sculptures['pit-fiend'] = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#a0262a';
    const scale = '#5c1b24';
    const belly = '#c4473d';
    const horn = '#2a2226';
    const wing = '#6a1c2a';
    const gold = metal('#d3a64a', 0.82, 0.24);
    const iron = metal('#3d3a42', 0.7, 0.3);
    const eye = glow('#ffd040');

    // Cuerpo colosal con espalda escamosa.
    m.oval(0, 0.98, -0.08, 0.32, 0.24, 0.25, scale);
    m.form(
      0,
      0.98,
      -0.05,
      [
        [0, 0.3, 0.22],
        [0.28, 0.3, 0.23],
        [0.6, 0.46, 0.3],
        [0.82, 0.36, 0.24],
      ],
      hide,
      10,
    );
    m.oval(0, 1.4, 0.18, 0.3, 0.26, 0.12, belly);
    m.oval(0, 1.02, 0.02, 0.33, 0.08, 0.25, gold);

    // Cabeza de fauces anchas con corona de cuernos hacia atrás.
    m.oval(0, 1.92, 0.14, 0.2, 0.2, 0.19, hide);
    m.oval(0, 1.82, 0.3, 0.15, 0.1, 0.11, belly);
    m.oval(0, 1.76, 0.33, 0.12, 0.035, 0.08, horn);
    eyes(m, 0, 1.96, 0.3, 0.09, 0.044, eye);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.14, 2.04, 0.12],
          [s * 0.28, 2.2, 0.02],
          [s * 0.34, 2.38, -0.18],
          [s * 0.3, 2.5, -0.34],
        ],
        [0.09, 0.07, 0.045, 0.006],
        horn,
      );
      spike(m, [s * 0.06, 2.08, 0.06], [s * 0.1, 2.3, -0.04], 0.055, horn);

      // Piernas macizas.
      const z = s < 0 ? 0.16 : -0.14;
      const knee = [s * 0.3, 0.66, z + 0.12];
      const foot = [s * 0.34, 0.26, z];
      trail(m, [[s * 0.18, 1.0, -0.05], knee, foot], [0.16, 0.13, 0.1], hide);
      m.oval(foot[0], 0.24, z + 0.08, 0.13, 0.07, 0.18, scale);

      // Hombros anchos; maza alzada a la derecha y garra abierta a la izquierda.
      const shoulder = [s * 0.44, 1.66, -0.02];
      const elbow = s > 0 ? [0.66, 1.62, 0.08] : [-0.56, 1.3, 0.16];
      const hand = s > 0 ? [0.62, 1.96, 0.28] : [-0.44, 1.1, 0.46];
      trail(m, [shoulder, elbow, hand], [0.15, 0.12, 0.1], hide);
      m.oval(...shoulder, 0.18, 0.15, 0.16, scale);
      m.oval(...hand, 0.1, 0.1, 0.1, belly);
      if (s < 0)
        for (const dx of [-0.06, 0, 0.06])
          spike(m, hand, [hand[0] + dx * 1.5, hand[1] - 0.12, hand[2] + 0.18], 0.04, horn);

      // Alas inmensas alzadas por encima de la cabeza.
      batWing(
        m,
        s,
        [0.22, 1.72, -0.24],
        [0.62, 2.5, -0.4],
        [
          [0.92, 2.82, -0.5],
          [1.18, 2.1, -0.62],
          [1.06, 1.28, -0.66],
          [0.68, 0.86, -0.6],
          [0.3, 1.14, -0.42],
        ],
        horn,
        wing,
      );
    }

    // Cola larga detrás.
    trail(
      m,
      [
        [0, 1.0, -0.28],
        [0.2, 0.68, -0.58],
        [0.5, 0.48, -0.7],
        [0.82, 0.5, -0.52],
      ],
      [0.11, 0.09, 0.065, 0.02],
      hide,
    );

    // Maza de oro con cabeza de pinchos.
    const grip = [0.62, 1.96, 0.28];
    const head = [0.66, 2.56, 0.18];
    m.rod([0.6, 1.78, 0.3], head, 0.045, 0.05, iron, 7);
    m.oval(...head, 0.15, 0.16, 0.15, gold);
    for (const [dx, dy, dz] of [
      [0.22, 0, 0],
      [-0.22, 0, 0],
      [0, 0.22, 0],
      [0, 0, 0.22],
      [0, 0, -0.22],
    ])
      spike(m, head, [head[0] + dx, head[1] + dy, head[2] + dz], 0.06, gold);
    m.oval(...grip, 0.11, 0.1, 0.1, belly);
  };

  sculptures.erinyes = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#e0bca6';
    const hair = '#2a2230';
    const armor = metal('#5e5470', 0.7, 0.3);
    const trim = metal('#a43a46', 0.6, 0.3);
    const sword = metal('#d7dee4');
    const feather = '#29232f';
    const plume = '#433a4e';
    const rope = '#c0353f';

    // Coraza oscura y faldón de láminas.
    m.form(
      0,
      0.5,
      0,
      [
        [0, 0.27, 0.22],
        [0.3, 0.23, 0.18],
        [0.48, 0.19, 0.15],
      ],
      armor,
      10,
    );
    m.form(
      0,
      0.96,
      -0.01,
      [
        [0, 0.18, 0.14],
        [0.22, 0.16, 0.13],
        [0.48, 0.24, 0.17],
        [0.64, 0.19, 0.13],
      ],
      armor,
      10,
    );
    m.oval(0, 1.0, 0.0, 0.2, 0.06, 0.16, trim);
    m.oval(0, 1.38, 0.11, 0.16, 0.1, 0.07, trim);

    // Rostro pálido con melena negra hacia atrás.
    m.rod([0, 1.58, 0.0], [0, 1.68, 0.04], 0.07, 0.065, skin);
    m.oval(0, 1.8, 0.05, 0.13, 0.15, 0.13, skin);
    m.oval(0, 1.88, -0.02, 0.15, 0.1, 0.14, hair);
    m.oval(0, 1.72, -0.1, 0.13, 0.18, 0.09, hair);
    eyes(m, 0, 1.81, 0.17, 0.055, 0.032, glow('#ff5a48'));
    trail(
      m,
      [
        [0, 1.8, -0.1],
        [0, 1.56, -0.2],
        [0.05, 1.34, -0.24],
      ],
      [0.1, 0.08, 0.02],
      hair,
    );

    for (const s of [-1, 1]) {
      // Piernas con grebas.
      const z = s < 0 ? 0.1 : -0.08;
      const knee = [s * 0.15, 0.62, z + 0.06];
      const foot = [s * 0.18, 0.25, z];
      trail(m, [[s * 0.1, 0.9, 0], knee, foot], [0.09, 0.075, 0.06], armor);
      m.oval(foot[0], 0.23, z + 0.06, 0.07, 0.05, 0.13, armor);

      // Brazos: espada en alto a la derecha, cuerda enrollada a la izquierda.
      const shoulder = [s * 0.23, 1.5, -0.01];
      const elbow = s > 0 ? [0.42, 1.52, 0.1] : [-0.36, 1.2, 0.08];
      const hand = s > 0 ? [0.44, 1.82, 0.26] : [-0.32, 1.0, 0.28];
      trail(m, [shoulder, elbow, hand], [0.075, 0.06, 0.05], skin);
      m.oval(...shoulder, 0.11, 0.09, 0.1, trim);
      m.rod(between(elbow, hand, 0.4), hand, 0.06, 0.055, armor);
      m.oval(...hand, 0.055, 0.06, 0.055, skin);

      // Alas de plumas negras plegadas hacia arriba.
      const base = [s * 0.12, 1.5, -0.16];
      for (const [i, tip] of [
        [0.6, 2.36, -0.34],
        [0.82, 2.0, -0.4],
        [0.86, 1.52, -0.44],
        [0.7, 1.06, -0.42],
        [0.44, 0.8, -0.36],
      ].entries()) {
        const root = between(base, mirror([0.46, 2.0, -0.3], s), i * 0.12);
        vane(m, root, mirror(tip, s), mirror([0.07, 0.06, 0.05], s), i % 2 ? plume : feather, feather);
      }
      m.rod(base, mirror([0.46, 2.0, -0.3], s), 0.07, 0.05, feather, 8);
    }

    // Cuerda de enredar roja en la mano izquierda.
    for (const [dy, r] of [
      [0, 0.12],
      [-0.08, 0.11],
      [-0.16, 0.1],
    ])
      m.form(
        -0.34,
        0.9 + dy,
        0.3,
        [
          [0, r, r * 0.7],
          [0.05, r, r * 0.7],
        ],
        rope,
        10,
      );
    trail(
      m,
      [
        [-0.34, 0.72, 0.36],
        [-0.3, 0.46, 0.42],
        [-0.2, 0.26, 0.5],
      ],
      [0.035, 0.03, 0.025],
      rope,
    );

    // Espada larga alzada.
    m.rod([0.44, 1.74, 0.26], [0.44, 1.9, 0.26], 0.04, 0.04, '#3a2a2c', 6);
    m.rod([0.28, 1.92, 0.26], [0.6, 1.92, 0.26], 0.045, 0.045, trim, 6);
    blade(
      m,
      [
        [0.38, 1.94, 0.26],
        [0.5, 1.94, 0.26],
        [0.5, 2.62, 0.21],
        [0.44, 2.8, 0.19],
        [0.38, 2.62, 0.21],
      ],
      [0.44, 2.3, 0.235, 0.03],
      sword,
      sword,
    );
  };

  sculptures.lemure = (m, { trail, eyes, glow }) => {
    const flesh = '#c06a5e';
    const melt = '#934049';
    const dark = '#55253a';
    const eye = glow('#ffb24a', 0.6);

    // Charco de carne derretida en la base.
    m.oval(0, 0.24, 0.02, 0.5, 0.08, 0.46, melt);
    for (const [x, z, r] of [
      [0.34, 0.26, 0.14],
      [-0.36, 0.18, 0.12],
      [0.12, -0.38, 0.15],
      [-0.2, 0.36, 0.1],
    ])
      m.oval(x, 0.25, z, r, 0.06, r, melt);

    // Torso que se escurre hacia arriba, inclinado al frente.
    m.form(
      0,
      0.26,
      -0.02,
      [
        [0, 0.34, 0.32],
        [0.2, 0.26, 0.24],
        [0.5, 0.21, 0.19],
        [0.78, 0.22, 0.18],
        [0.94, 0.14, 0.13],
      ],
      flesh,
      12,
      true,
    );
    m.oval(0.02, 0.92, 0.1, 0.24, 0.16, 0.16, flesh);
    m.oval(0.02, 1.16, 0.12, 0.13, 0.06, 0.12, dark);

    // Cabeza caída y deforme, boca abierta oscura.
    m.oval(0.03, 1.32, 0.18, 0.2, 0.18, 0.18, flesh);
    m.oval(0.03, 1.24, 0.3, 0.14, 0.1, 0.1, melt);
    m.oval(0.03, 1.2, 0.37, 0.08, 0.06, 0.05, dark);
    eyes(m, 0.03, 1.36, 0.33, 0.08, 0.045, eye);

    // Brazos derretidos colgando hasta el charco.
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.22, 1.08, 0.06],
          [s * 0.42, 0.86, 0.16],
          [s * 0.46, 0.52, 0.26],
          [s * 0.42, 0.3, 0.32],
        ],
        [0.11, 0.09, 0.085, 0.1],
        flesh,
      );
      m.oval(s * 0.42, 0.28, 0.34, 0.13, 0.06, 0.14, melt);
      // Gotas que chorrean por el cuerpo.
      trail(
        m,
        [
          [s * 0.14, 1.0, 0.2],
          [s * 0.18, 0.7, 0.26],
          [s * 0.2, 0.46, 0.3],
        ],
        [0.05, 0.06, 0.04],
        melt,
      );
    }
  };

  sculptures['night-hag'] = (m, { trail, spike, eyes, glow }) => {
    const skin = '#4c5288';
    const shade = '#323766';
    const hair = '#e8e2dc';
    const horn = '#2a2228';
    const robe = '#2c2532';
    const rag = '#4e3e58';
    const claw = '#e2d6c4';
    const heart = glow('#e65cff', 0.7);

    // Harapos negros hasta el suelo.
    m.form(
      0,
      0.22,
      -0.06,
      [
        [0, 0.28, 0.22],
        [0.14, 0.3, 0.24],
        [0.46, 0.25, 0.19],
        [0.8, 0.21, 0.15],
      ],
      robe,
      9,
    );
    for (const a of [0.4, 1.3, 2.2, 3.1, 4.0, 4.9, 5.8]) {
      const x = Math.sin(a) * 0.29;
      const z = Math.cos(a) * 0.23 - 0.06;
      m.membrane([x * 0.8, 0.7, z * 0.8], [x * 1.1 + 0.05, 0.22, z * 1.1], [x * 1.1 - 0.05, 0.22, z * 1.1], rag);
    }

    // Torso jorobado hacia adelante.
    m.oval(0, 1.12, -0.1, 0.28, 0.32, 0.25, robe);
    m.oval(0, 1.36, -0.04, 0.3, 0.22, 0.24, rag);
    m.oval(0, 1.24, 0.14, 0.16, 0.18, 0.1, skin);

    // Corazón de piedra colgando del cuello.
    trail(
      m,
      [
        [-0.1, 1.44, 0.16],
        [0, 1.26, 0.26],
        [0.1, 1.44, 0.16],
      ],
      [0.015, 0.015, 0.015],
      claw,
    );
    m.oval(0, 1.22, 0.27, 0.075, 0.09, 0.055, heart);

    // Cabeza adelantada, piel azul noche, cuernos y melena blanca salvaje.
    m.rod([0, 1.42, 0.02], [0, 1.54, 0.22], 0.09, 0.085, skin);
    m.oval(0, 1.62, 0.26, 0.14, 0.16, 0.14, skin);
    m.oval(0, 1.52, 0.36, 0.09, 0.07, 0.08, shade);
    trail(
      m,
      [
        [0, 1.62, 0.38],
        [0, 1.56, 0.48],
        [0, 1.48, 0.46],
      ],
      [0.045, 0.04, 0.01],
      shade,
    );
    eyes(m, 0, 1.66, 0.37, 0.07, 0.034, glow('#ffe66a'));
    m.oval(0, 1.72, 0.1, 0.16, 0.1, 0.14, hair);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.09, 1.72, 0.3],
          [s * 0.2, 1.88, 0.3],
          [s * 0.24, 2.02, 0.16],
        ],
        [0.065, 0.045, 0.006],
        horn,
      );
      for (const [i, z] of [0.2, 0.08, -0.04].entries())
        trail(
          m,
          [
            [s * 0.12, 1.74, z],
            [s * (0.28 + i * 0.03), 1.6, z - 0.06],
            [s * (0.32 + i * 0.04), 1.3 + i * 0.06, z - 0.14],
          ],
          [0.06, 0.05, 0.008],
          hair,
        );

      // Brazos largos con zarpas extendidas al frente.
      const shoulder = [s * 0.28, 1.36, -0.02];
      const elbow = [s * 0.44, 1.12, 0.12];
      const hand = s > 0 ? [0.36, 1.22, 0.48] : [-0.46, 0.98, 0.42];
      trail(m, [shoulder, elbow, hand], [0.1, 0.07, 0.058], skin);
      m.oval(...shoulder, 0.14, 0.12, 0.12, rag);
      m.oval(...hand, 0.07, 0.07, 0.07, shade);
      for (const dx of [-0.05, 0, 0.05])
        spike(m, hand, [hand[0] + dx * 1.6, hand[1] - 0.06, hand[2] + 0.2], 0.03, claw);

      m.oval(s * 0.16, 0.23, s < 0 ? 0.22 : 0.12, 0.09, 0.055, 0.13, shade);
    }
  };
})(globalThis);
