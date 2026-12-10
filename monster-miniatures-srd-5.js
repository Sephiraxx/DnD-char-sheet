/* Esculturas de monstruosidades del SRD (lote 5). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));

  sculptures.doppelganger = (m, { trail, spike, eyes, glow, bone }) => {
    const skin = '#a4a1b5';
    const pale = '#cfcbd8';
    const rags = '#55435f';
    const sash = '#8d6a3c';
    for (const s of [-1, 1]) {
      const z = s < 0 ? 0.14 : -0.12;
      const knee = [s * 0.19, 0.62, z + 0.09];
      const foot = [s * 0.23, 0.25, z];
      trail(m, [[s * 0.13, 1.0, 0], knee, foot], [0.1, 0.078, 0.062], skin);
      m.oval(...knee, 0.085, 0.088, 0.085, skin);
      m.oval(foot[0], 0.24, z + 0.08, 0.09, 0.058, 0.15, pale);
    }
    m.form(
      0,
      0.78,
      0,
      [
        [0, 0.29, 0.23],
        [0.24, 0.23, 0.17],
        [0.48, 0.2, 0.15],
        [0.72, 0.3, 0.18],
        [0.83, 0.21, 0.13],
      ],
      rags,
      10,
    );
    // Los jirones de la túnica cuelgan en picos irregulares.
    for (const [i, a] of [-2.5, -1.4, -0.45, 0.4, 1.35, 2.4].entries()) {
      const hem = a => [Math.sin(a) * 0.29, 0.79, Math.cos(a) * 0.23];
      const tip = [Math.sin(a + 0.2) * 0.33, 0.56 - (i % 2) * 0.08, Math.cos(a + 0.2) * 0.27];
      m.membrane(hem(a - 0.3), hem(a + 0.5), tip, rags);
    }
    m.oval(0, 1.03, 0.01, 0.225, 0.06, 0.18, sash);
    m.rod([0, 1.58, 0.01], [0, 1.74, 0.07], 0.078, 0.068, skin);
    m.oval(0, 1.88, 0.1, 0.18, 0.21, 0.18, skin);
    m.oval(0, 1.99, -0.01, 0.165, 0.17, 0.19, skin);
    m.oval(0, 1.84, 0.2, 0.14, 0.15, 0.085, pale);
    // Ojos grandes, blancos y sin pupila: el rasgo que delata al cambiaformas.
    eyes(m, 0, 1.89, 0.255, 0.072, 0.062, glow('#f6f8ee', 0.7));
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.28, 1.53, 0];
      const elbow = [s * 0.47, 1.27, 0.1];
      const hand = s > 0 ? [0.44, 1.2, 0.46] : [-0.48, 1.0, 0.34];
      trail(m, [shoulder, elbow, hand], [0.085, 0.068, 0.056], skin);
      m.oval(...shoulder, 0.125, 0.1, 0.12, rags);
      m.oval(...hand, 0.078, 0.072, 0.082, pale);
      for (const spread of [-1, 0, 1]) {
        const reach = s > 0 ? [0.44 + spread * 0.08, 1.13, 0.68] : [-0.55 + spread * 0.07, 0.9, 0.54];
        spike(m, [hand[0] + spread * 0.035, hand[1], hand[2] + 0.03], reach, 0.04, bone);
      }
    }
  };

  sculptures.ettercap = (m, { trail, spike, glow, bone }) => {
    const hide = '#6c5675';
    const belly = '#c2a874';
    const chitin = '#3b3142';
    const web = { color: '#f1ece0', emission: 0.35 };
    for (const s of [-1, 1]) {
      const hip = [s * 0.17, 0.96, -0.06];
      const knee = [s * 0.37, 0.76, 0.18];
      const ankle = [s * 0.33, 0.44, -0.1];
      const foot = [s * 0.32, 0.26, 0.06];
      trail(m, [hip, knee, ankle, foot], [0.11, 0.075, 0.06, 0.052], chitin);
      m.oval(...knee, 0.08, 0.08, 0.08, hide);
      for (const dx of [-0.05, 0.05])
        spike(m, [foot[0] + dx, 0.25, foot[2]], [foot[0] + dx * 1.6, 0.21, foot[2] + 0.18], 0.045, bone);
    }
    m.oval(0, 1.08, 0.12, 0.3, 0.3, 0.29, belly);
    m.oval(0, 1.38, -0.12, 0.25, 0.24, 0.23, hide);
    m.oval(0, 1.52, 0.08, 0.28, 0.16, 0.21, hide);
    for (const [x, y, z] of [
      [-0.12, 1.56, -0.16],
      [0.12, 1.56, -0.16],
      [0, 1.46, -0.3],
    ])
      spike(m, [x, y, z], [x * 1.4, y + 0.12, z - 0.12], 0.045, chitin);
    // Cabeza de araña adelantada y baja, con quelíceros curvos.
    m.oval(0, 1.64, 0.3, 0.19, 0.17, 0.19, chitin);
    m.oval(0, 1.57, 0.43, 0.135, 0.105, 0.085, hide);
    const red = glow('#ff5845', 0.85);
    for (const s of [-1, 1]) {
      m.oval(s * 0.06, 1.65, 0.45, 0.046, 0.04, 0.028, red);
      m.oval(s * 0.11, 1.72, 0.4, 0.034, 0.03, 0.022, red);
      trail(
        m,
        [
          [s * 0.065, 1.52, 0.46],
          [s * 0.11, 1.42, 0.56],
          [s * 0.04, 1.33, 0.59],
        ],
        [0.048, 0.038, 0.007],
        bone,
      );
      const shoulder = [s * 0.29, 1.54, 0.04];
      const elbow = [s * 0.53, 1.34, 0.05];
      const hand = s > 0 ? [0.47, 1.08, 0.38] : [-0.5, 1.52, 0.42];
      trail(m, [shoulder, elbow, hand], [0.078, 0.06, 0.05], chitin);
      m.oval(...shoulder, 0.1, 0.09, 0.1, hide);
      m.oval(...hand, 0.066, 0.062, 0.066, hide);
      for (const dx of [-0.035, 0.035])
        spike(
          m,
          [hand[0] + dx, hand[1], hand[2] + 0.03],
          [hand[0] + dx * 2, hand[1] - 0.06, hand[2] + 0.2],
          0.036,
          bone,
        );
    }
    // Hilos de telaraña que caen de la mano izquierda hasta la peana.
    const grip = [-0.5, 1.5, 0.46];
    const anchors = [
      [-0.72, 0.24, 0.4],
      [-0.52, 0.24, 0.64],
      [-0.28, 0.24, 0.7],
    ];
    for (const point of anchors) m.rod(grip, point, 0.034, 0.03, web, 5);
    for (const t of [0.45, 0.75]) {
      const ring = anchors.map(p => p.map((n, k) => grip[k] + (n - grip[k]) * t));
      m.rod(ring[0], ring[1], 0.026, 0.026, web, 5);
      m.rod(ring[1], ring[2], 0.026, 0.026, web, 5);
    }
  };

  // Cuerpo de naga: cola en espiral sobre la peana y cuello erguido.
  function naga(m, { trail, eyes, glow }, look) {
    const coil = [];
    const radii = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = 2.4 + t * 1.55 * 2 * Math.PI;
      const r = 0.68 - t * 0.44;
      coil.push([Math.sin(a) * r, 0.26 + t * 0.2, Math.cos(a) * r - 0.06]);
      radii.push(0.025 + t * 0.19);
    }
    trail(m, coil, radii, look.hide);
    for (const [i, [x, y, z]] of coil.entries()) {
      if (i < 3 || i % 2) continue;
      const r = radii[i];
      m.oval(x, y + r * 0.55, z, r * 0.8, r * 0.5, r * 0.8, look.band);
    }
    const rise = [coil.at(-1), [0.02, 0.78, -0.16], [0.04, 1.16, -0.18], [0.05, 1.5, -0.06], [0.05, 1.76, 0.1]];
    trail(m, rise, [0.215, 0.205, 0.19, 0.17, 0.14], look.hide);
    trail(
      m,
      rise.slice(1).map(([x, y, z]) => [x, y - 0.03, z + 0.12]),
      [0.13, 0.125, 0.11, 0.08],
      look.belly,
    );
    m.oval(0.05, 1.94, 0.2, 0.16, 0.18, 0.165, look.hide);
    m.oval(0.05, 1.9, 0.31, 0.12, 0.13, 0.08, look.face);
    eyes(m, 0.05, 1.93, 0.37, 0.06, 0.036, glow(look.eye, 0.8));
    look.crown(m, [0.05, 1.94, 0.2]);
  }

  sculptures['guardian-naga'] = (m, kit) => {
    const gold = kit.metal('#d6b052', 0.55);
    const teal = '#2f8a83';
    naga(m, kit, {
      hide: teal,
      band: '#c9a64e',
      belly: '#e0c77c',
      face: '#e3cd92',
      eye: '#a6f3ff',
      crown(m, [x, y, z]) {
        // Capucha de cobra dorada con el dibujo turquesa por delante.
        m.offset(x, y - 0.24, z - 0.13, 1, 0, -0.22);
        m.oval(0, 0, 0, 0.46, 0.5, 0.07, '#e0bd5f');
        m.oval(0, -0.03, 0.05, 0.34, 0.37, 0.05, teal);
        m.oval(0, -0.05, 0.085, 0.17, 0.27, 0.035, '#e0bd5f');
        m.offset(0, 0, 0);
        m.rod([x, y + 0.13, z + 0.12], [x, y + 0.2, z - 0.1], 0.065, 0.03, gold, 7);
      },
    });
  };

  sculptures['spirit-naga'] = (m, kit) => {
    const { trail, spike } = kit;
    const hair = '#2a2230';
    const crimson = '#a8364d';
    naga(m, kit, {
      hide: '#4b3858',
      band: crimson,
      belly: '#7e5a6e',
      face: '#c2b9ae',
      eye: '#ff5a3c',
      crown(m, [x, y, z]) {
        // Melena negra y lacia que cae por la espalda, con púas carmesí en la nuca.
        m.oval(x, y + 0.1, z - 0.04, 0.17, 0.11, 0.16, hair);
        for (const [dx, dz, fall] of [
          [-0.15, -0.02, 0.5],
          [-0.08, -0.12, 0.62],
          [0, -0.15, 0.7],
          [0.08, -0.12, 0.62],
          [0.15, -0.02, 0.5],
        ])
          trail(
            m,
            [
              [x + dx * 0.6, y + 0.12, z + dz * 0.3],
              [x + dx * 1.3, y - 0.05, z + dz - 0.1],
              [x + dx * 1.5, y - fall, z + dz - 0.22],
            ],
            [0.07, 0.06, 0.01],
            hair,
          );
        for (const [i, dy] of [0.05, -0.2, -0.45].entries())
          spike(m, [x, y + dy - 0.05, z - 0.16 - i * 0.04], [x, y + dy + 0.12, z - 0.38 - i * 0.05], 0.06, crimson);
      },
    });
  };

  sculptures.lamia = (m, { trail, spike, eyes, metal, dark }) => {
    const tawny = '#b3844b';
    const light = '#d8b47a';
    const skin = '#dca78c';
    const hair = '#35252f';
    const silk = '#2d6e74';
    const gold = metal('#dcb553', 0.6);
    m.oval(0, 0.8, -0.26, 0.35, 0.29, 0.54, tawny);
    m.oval(0, 0.83, -0.58, 0.37, 0.32, 0.32, tawny);
    m.oval(0, 0.86, 0.24, 0.33, 0.33, 0.32, light);
    for (const s of [-1, 1]) {
      for (const [z, front] of [
        [0.27, true],
        [-0.62, false],
      ]) {
        const lift = front && s > 0 ? 0.16 : 0;
        const knee = [s * 0.27, 0.52 + lift, z + (front ? 0.1 : -0.16)];
        const paw = [s * 0.28, 0.27 + lift, z + (front ? 0.14 + lift : 0.02)];
        trail(m, [[s * 0.2, 0.84, z], knee, paw], [front ? 0.15 : 0.19, 0.095, 0.075], tawny);
        m.oval(...paw, 0.1, 0.07, 0.13, light);
      }
    }
    trail(
      m,
      [
        [0, 0.95, -0.84],
        [0.18, 1.08, -1.0],
        [0.36, 1.32, -0.98],
        [0.46, 1.48, -0.82],
      ],
      [0.075, 0.06, 0.048, 0.04],
      tawny,
    );
    m.oval(0.48, 1.52, -0.78, 0.085, 0.105, 0.085, hair);
    m.form(
      0,
      0.98,
      0.4,
      [
        [0, 0.27, 0.24],
        [0.28, 0.19, 0.16],
        [0.45, 0.2, 0.16],
        [0.64, 0.29, 0.19],
        [0.76, 0.22, 0.14],
      ],
      skin,
      10,
    );
    // Faja y corpiño de seda con ribetes de oro: el acento de color.
    m.oval(0, 1.03, 0.42, 0.29, 0.085, 0.26, silk);
    m.oval(0, 1.1, 0.42, 0.24, 0.03, 0.22, gold);
    m.oval(0, 1.5, 0.5, 0.235, 0.09, 0.14, silk);
    m.oval(0, 1.72, 0.44, 0.18, 0.04, 0.13, gold);
    m.rod([0, 1.72, 0.44], [0.01, 1.89, 0.49], 0.082, 0.076, skin);
    m.oval(0.01, 1.97, 0.52, 0.165, 0.19, 0.16, skin);
    m.oval(0.01, 2.08, 0.47, 0.18, 0.12, 0.165, hair);
    m.oval(0.01, 1.94, 0.37, 0.165, 0.22, 0.12, hair);
    trail(
      m,
      [
        [0.01, 1.92, 0.33],
        [0.02, 1.62, 0.24],
        [0.0, 1.38, 0.18],
      ],
      [0.165, 0.14, 0.06],
      hair,
    );
    eyes(m, 0.015, 1.99, 0.67, 0.068, 0.027, dark);
    const raised = [0.46, 1.88, 0.6];
    const beckon = [-0.42, 1.44, 0.8];
    trail(m, [[0.27, 1.66, 0.42], [0.48, 1.6, 0.42], raised], [0.094, 0.074, 0.062], skin);
    trail(m, [[-0.27, 1.66, 0.42], [-0.42, 1.46, 0.55], beckon], [0.094, 0.074, 0.062], skin);
    m.oval(...raised, 0.076, 0.078, 0.074, skin);
    m.oval(...beckon, 0.076, 0.07, 0.084, skin);
    m.oval(raised[0], raised[1] - 0.13, raised[2], 0.078, 0.04, 0.078, gold);
    m.oval(beckon[0] + 0.04, beckon[1] - 0.01, beckon[2] - 0.13, 0.078, 0.078, 0.04, gold);
    m.rod([0.46, 1.82, 0.6], [0.46, 1.97, 0.61], 0.044, 0.04, dark, 6);
    m.rod([0.39, 1.94, 0.6], [0.53, 1.94, 0.62], 0.04, 0.04, gold, 6);
    spike(m, [0.46, 1.95, 0.61], [0.46, 2.32, 0.66], 0.062, metal('#d2dad8', 0.7));
  };

  sculptures.merrow = (m, { trail, spike, eyes, glow, metal, bone }) => {
    const hide = '#5c7a58';
    const belly = '#aeab7c';
    const fin = '#3d5d68';
    const wood = '#7a5a3e';
    const tail = [
      [0, 1.0, -0.02],
      [0.04, 0.62, 0.08],
      [0.22, 0.36, 0.16],
      [0.48, 0.3, -0.12],
      [0.38, 0.32, -0.5],
      [0.02, 0.4, -0.62],
      [-0.3, 0.56, -0.56],
    ];
    trail(m, tail, [0.3, 0.27, 0.22, 0.18, 0.14, 0.1, 0.065], hide);
    trail(
      m,
      tail.slice(0, 4).map(([x, y, z]) => [x * 0.9, y, z + 0.14]),
      [0.2, 0.18, 0.15, 0.11],
      belly,
    );
    const caudal = tail.at(-1);
    m.membrane(caudal, [-0.62, 0.86, -0.6], [-0.5, 0.56, -0.74], fin);
    m.membrane(caudal, [-0.5, 0.56, -0.74], [-0.66, 0.3, -0.5], fin);
    m.form(
      0,
      0.95,
      -0.02,
      [
        [0, 0.29, 0.25],
        [0.2, 0.31, 0.25],
        [0.45, 0.42, 0.29, 0, 0.04],
        [0.6, 0.37, 0.25, 0, 0.08],
        [0.68, 0.22, 0.17, 0, 0.1],
      ],
      hide,
      10,
    );
    m.oval(0, 1.17, 0.19, 0.23, 0.22, 0.11, belly);
    m.membrane([0, 1.85, 0.12], [0, 1.95, -0.12], [0, 1.4, -0.3], fin);
    m.oval(0, 1.72, 0.25, 0.19, 0.16, 0.19, hide);
    m.oval(0, 1.61, 0.36, 0.17, 0.075, 0.13, belly);
    m.oval(0, 1.665, 0.43, 0.135, 0.03, 0.075, '#2c2226');
    for (const x of [-0.09, -0.03, 0.03, 0.09]) spike(m, [x, 1.645, 0.46], [x, 1.7, 0.47], 0.024, bone);
    eyes(m, 0, 1.78, 0.41, 0.075, 0.03, glow('#e8d95a', 0.7));
    for (const s of [-1, 1]) {
      spike(m, [s * 0.12, 1.62, 0.42], [s * 0.17, 1.76, 0.47], 0.042, bone);
      m.membrane([s * 0.17, 1.76, 0.2], [s * 0.36, 1.86, 0.1], [s * 0.2, 1.66, 0.08], fin);
      const shoulder = [s * 0.38, 1.53, 0.02];
      const elbow = [s * 0.56, 1.22, 0.08];
      const hand = s > 0 ? [0.56, 1.3, 0.44] : [-0.48, 1.0, 0.42];
      trail(m, [shoulder, elbow, hand], [0.13, 0.1, 0.085], hide);
      m.oval(...shoulder, 0.16, 0.13, 0.15, hide);
      m.oval(...hand, 0.1, 0.095, 0.1, belly);
      if (s < 0)
        for (const dx of [-0.05, 0.02, 0.07])
          spike(
            m,
            [hand[0] + dx, hand[1] - 0.03, hand[2] + 0.05],
            [hand[0] + dx * 1.5, hand[1] - 0.1, hand[2] + 0.22],
            0.036,
            bone,
          );
    }
    // Arpón de pie con púas de acero y una cuerda enrollada en el asta.
    const steel = metal('#b9c7c4', 0.7);
    m.rod([0.62, 0.24, 0.3], [0.52, 2.38, 0.55], 0.04, 0.036, wood, 8);
    spike(m, [0.52, 2.36, 0.55], [0.5, 2.74, 0.6], 0.075, steel);
    for (const s of [-1, 1]) spike(m, [0.515, 2.46, 0.565], [0.51 + s * 0.11, 2.34, 0.56], 0.04, steel);
    for (const y of [0.9, 1.0, 1.1]) m.oval(0.6 - y * 0.045, y, 0.33 + y * 0.11, 0.06, 0.03, 0.06, '#c7ad77');
  };

  sculptures.remorhaz = (m, { trail, spike, eyes, glow, bone, dark }) => {
    const shell = '#a9bccb';
    const plate = '#7f93a8';
    const legs = '#4c566b';
    const heat = glow('#ff8a3a', 0.6);
    // Escala de figura enorme, como la hidra.
    m.figureScale(1.4);
    const spine = [
      [0.5, 0.29, -0.74],
      [0.24, 0.33, -0.62],
      [-0.14, 0.39, -0.46],
      [-0.3, 0.45, -0.14],
      [-0.17, 0.55, 0.16],
      [0.03, 0.75, 0.33],
      [0.09, 1.02, 0.44],
    ];
    const radii = [0.07, 0.17, 0.215, 0.235, 0.245, 0.235, 0.215];
    trail(m, spine, radii, plate);
    for (const [i, [x, y, z]] of spine.entries()) {
      if (i === 0 || i === spine.length - 1) continue;
      const r = radii[i];
      const next = spine[i + 1];
      const dx = next[0] - x,
        dz = next[2] - z;
      const span = Math.hypot(dx, dz) || 1;
      const side = [dz / span, 0, -dx / span];
      m.oval(x, y + r * 0.2, z, r * 1.08, r * 0.88, r * 1.08, shell);
      // Aletas dorsales al rojo vivo.
      for (const s of [-1, 1])
        spike(
          m,
          [x + s * side[0] * r * 0.4, y + r * 0.7, z + s * side[2] * r * 0.4],
          [x + s * side[0] * r * 0.9, y + r * 1.6, z + s * side[2] * r * 0.9 - 0.04],
          r * 0.38,
          heat,
        );
      if (i > 4) continue;
      for (const s of [-1, 1]) {
        const hip = [x + s * side[0] * r * 0.8, y - r * 0.3, z + s * side[2] * r * 0.8];
        const knee = [x + s * side[0] * (r + 0.15), y + 0.04, z + s * side[2] * (r + 0.15)];
        const foot = [x + s * side[0] * (r + 0.24), 0.22, z + s * side[2] * (r + 0.24) + 0.04];
        trail(m, [hip, knee, foot], [0.065, 0.055, 0.022], legs);
      }
    }
    spike(m, spine[0], [0.6, 0.28, -0.8], 0.05, plate);
    // Cabeza ancha y alzada, con alas laterales y grandes mandíbulas.
    const [hx, hy, hz] = spine.at(-1);
    m.offset(hx, hy, hz, 1, 0, -0.2);
    m.oval(0, 0.05, 0.1, 0.33, 0.2, 0.29, shell);
    m.oval(0, -0.06, 0.28, 0.25, 0.1, 0.18, plate);
    m.oval(0, -0.03, 0.38, 0.19, 0.06, 0.1, dark);
    eyes(m, 0, 0.13, 0.33, 0.14, 0.045, glow('#ffd06a', 0.75));
    for (const s of [-1, 1]) {
      m.membrane([s * 0.22, 0.12, 0.0], [s * 0.66, 0.36, -0.2], [s * 0.38, -0.04, -0.2], plate);
      m.membrane([s * 0.22, 0.12, 0.0], [s * 0.38, -0.04, -0.2], [s * 0.24, 0.0, 0.12], plate);
      trail(
        m,
        [
          [s * 0.15, -0.05, 0.36],
          [s * 0.27, -0.07, 0.56],
          [s * 0.08, -0.13, 0.68],
        ],
        [0.068, 0.052, 0.01],
        bone,
      );
      trail(
        m,
        [
          [s * 0.1, 0.2, 0.22],
          [s * 0.2, 0.44, 0.28],
          [s * 0.3, 0.55, 0.12],
        ],
        [0.036, 0.028, 0.008],
        legs,
      );
    }
    m.offset(0, 0, 0);
    m.figureScale(1);
  };

  sculptures.roper = (m, { trail, spike, glow, bone }) => {
    const stone = '#7c7266';
    const ridge = '#a39a8b';
    const tendril = '#a8867a';
    const maw = '#3a262a';
    m.form(
      0,
      0.2,
      -0.02,
      [
        [0, 0.52, 0.48],
        [0.2, 0.46, 0.43],
        [0.55, 0.37, 0.34],
        [0.95, 0.28, 0.26],
        [1.3, 0.18, 0.17],
        [1.62, 0.08, 0.08],
        [1.8, 0.012, 0.012],
      ],
      stone,
      10,
    );
    for (const [i, a] of [0.5, 1.6, 2.5, 3.5, 4.4, 5.4].entries()) {
      const x = Math.sin(a),
        z = Math.cos(a);
      trail(
        m,
        [
          [x * 0.48, 0.32, z * 0.44 - 0.02],
          [x * 0.33, 0.85 + (i % 2) * 0.12, z * 0.3 - 0.02],
          [x * 0.17, 1.45 - (i % 3) * 0.1, z * 0.16 - 0.02],
        ],
        [0.09, 0.07, 0.03],
        ridge,
      );
    }
    m.oval(0, 1.38, 0.17, 0.17, 0.06, 0.1, ridge);
    m.oval(0, 1.24, 0.24, 0.12, 0.11, 0.07, glow('#ffd75e', 0.7));
    m.oval(0, 1.24, 0.3, 0.04, 0.07, 0.02, maw);
    m.oval(0, 0.82, 0.33, 0.24, 0.11, 0.08, maw);
    m.oval(0, 0.82, 0.36, 0.17, 0.06, 0.06, '#7e3a3f');
    for (const x of [-0.16, -0.08, 0, 0.08, 0.16]) {
      spike(m, [x, 0.92, 0.37 - Math.abs(x) * 0.3], [x, 0.84, 0.41 - Math.abs(x) * 0.3], 0.03, bone);
      spike(m, [x + 0.04, 0.72, 0.37 - Math.abs(x) * 0.3], [x + 0.04, 0.8, 0.41 - Math.abs(x) * 0.3], 0.03, bone);
    }
    // Seis zarcillos: dos se alzan hacia la presa, los demás reptan por el suelo.
    for (const [a, lift, reach] of [
      [0.55, 1, 1],
      [-0.55, 1, 0.95],
      [1.6, 0, 1],
      [-1.7, 0, 1],
      [2.6, 0, 0.9],
      [-2.7, 0.4, 0.85],
    ]) {
      const x = Math.sin(a),
        z = Math.cos(a);
      const start = [x * 0.22, 1.02, z * 0.2];
      const points = lift
        ? [
            start,
            [x * 0.5, 1.2, z * 0.5],
            [x * 0.72 * reach, 1.42, z * 0.8 * reach],
            [x * 0.84 * reach, 1.62, z * 0.98 * reach],
            [x * 0.74 * reach, 1.74, z * 1.06 * reach],
          ]
        : [
            start,
            [x * 0.5, 0.78, z * 0.48],
            [x * 0.78 * reach, 0.42 + lift * 0.3, z * 0.78 * reach],
            [x * 1.02 * reach, 0.26 + lift * 0.3, z * 1.02 * reach],
            [x * 1.18 * reach - z * 0.14, 0.3 + lift * 0.4, z * 1.12 * reach + x * 0.14],
          ];
      trail(m, points, [0.068, 0.06, 0.05, 0.038, 0.012], tendril);
    }
  };
})(globalThis);
