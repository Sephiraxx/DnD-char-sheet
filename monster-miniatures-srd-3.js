/* Esculturas de elementales del SRD: azer, genios, gárgola, acechador, magmin, salamandra, xorn y mefits. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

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

  // Una lengua de fuego: la llama grande y una más clara delante, más corta.
  function flame(m, spike, from, to, radius, outer, inner) {
    spike(m, from, to, radius, outer);
    const lift = [from[0], from[1], from[2] + radius * 0.45];
    spike(m, lift, mix(lift, [to[0], to[1], to[2] + radius * 0.45], 0.62), radius * 0.58, inner);
  }

  // Un tubo que gira alrededor de un eje vertical: remolinos de viento y humo.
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

  // Hoja curva: un lomo de varilla para que no desaparezca de canto y el filo hacia `bend`.
  function scimitar(m, hilt, up, bend, length, width, steel, edge) {
    const points = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      points.push(hilt.map((value, k) => value + up[k] * length * t + bend[k] * length * 0.3 * t * t));
    }
    for (let i = 1; i < points.length; i++) {
      const t0 = (i - 1) / 6;
      const t1 = i / 6;
      const w0 = width * (i === 1 ? 0.8 : 1 + t0 * 0.35);
      const w1 = i === points.length - 1 ? 0.004 : width * (1 + t1 * 0.35);
      const e0 = points[i - 1].map((value, k) => value + bend[k] * w0);
      const e1 = points[i].map((value, k) => value + bend[k] * w1);
      m.membrane(points[i - 1], e0, e1, edge);
      m.membrane(points[i - 1], e1, points[i], steel);
      m.rod(points[i - 1], points[i], 0.026, i === points.length - 1 ? 0.006 : 0.024, steel, 6);
    }
  }

  sculptures.azer = (m, { trail, spike, eyes, glow, metal }) => {
    const bronze = '#b77a3f';
    const brass = metal('#d6a253', 0.6);
    const kilt = '#4c3a35';
    const fire = glow('#f2702a', 0.62);
    const blaze = glow('#ffd25c', 0.78);
    // Piernas cortas y anchas: el azer tiene planta de enano.
    for (const s of sides) {
      const z = s < 0 ? 0.12 : -0.1;
      const knee = [s * 0.19, 0.56, z + 0.06];
      const ankle = [s * 0.21, 0.28, z];
      trail(m, [[s * 0.13, 0.86, 0], knee, ankle], [0.125, 0.11, 0.095], bronze);
      m.oval(ankle[0], 0.255, z + 0.07, 0.115, 0.075, 0.16, brass);
    }
    m.form(
      0,
      0.66,
      0,
      [
        [0, 0.3, 0.23],
        [0.16, 0.27, 0.205],
        [0.33, 0.24, 0.18],
      ],
      kilt,
      10,
    );
    m.form(
      0,
      0.96,
      0,
      [
        [0, 0.24, 0.17],
        [0.24, 0.27, 0.19],
        [0.46, 0.34, 0.22],
        [0.62, 0.31, 0.2],
        [0.7, 0.19, 0.14],
      ],
      bronze,
      10,
    );
    m.oval(0, 1.0, 0.01, 0.27, 0.065, 0.2, brass);
    m.oval(0, 1.0, 0.2, 0.07, 0.07, 0.03, blaze);
    m.oval(0, 1.79, 0.05, 0.155, 0.165, 0.15, bronze);
    eyes(m, 0, 1.81, 0.18, 0.062, 0.035, blaze);
    // Barba y cabellera son llamas vivas.
    flame(m, spike, [0, 1.71, 0.15], [0, 1.4, 0.3], 0.13, fire, blaze);
    for (const s of sides) flame(m, spike, [s * 0.1, 1.72, 0.1], [s * 0.17, 1.47, 0.2], 0.08, fire, blaze);
    flame(m, spike, [0, 1.92, 0.04], [0, 2.32, -0.08], 0.13, fire, blaze);
    for (const s of sides) {
      flame(m, spike, [s * 0.1, 1.9, -0.02], [s * 0.22, 2.2, -0.15], 0.1, fire, blaze);
      spike(m, [s * 0.12, 1.84, -0.07], [s * 0.2, 1.98, -0.3], 0.08, fire);
    }
    // Martillo de guerra en alto y el puño izquierdo encendido.
    for (const s of sides) {
      const shoulder = [s * 0.31, 1.56, 0];
      const elbow = s > 0 ? [0.47, 1.3, 0.08] : [-0.45, 1.24, 0.06];
      const hand = s > 0 ? [0.43, 1.47, 0.3] : [-0.37, 1.05, 0.3];
      trail(m, [shoulder, elbow, hand], [0.11, 0.09, 0.085], bronze);
      m.oval(...shoulder, 0.14, 0.11, 0.13, brass);
      m.rod(mix(elbow, hand, 0.35), mix(elbow, hand, 0.8), 0.088, 0.085, brass, 8);
      m.oval(...hand, 0.085, 0.085, 0.085, bronze);
    }
    flame(m, spike, [-0.37, 1.1, 0.32], [-0.4, 1.36, 0.36], 0.07, fire, blaze);
    m.rod([0.42, 1.08, 0.33], [0.45, 2.05, 0.27], 0.035, 0.035, '#5b3b2c', 8);
    m.rod([0.31, 2.04, 0.27], [0.62, 2.04, 0.27], 0.1, 0.1, brass, 8);
    spike(m, [0.31, 2.04, 0.27], [0.21, 2.04, 0.27], 0.07, brass);
  };

  // Mitad superior de genio sobre un remolino; djinni y efreeti cambian solo materiales y brazos.
  sculptures.djinni = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#4f93cf';
    const light = '#7dbbe0';
    const cloud = '#d7e9ef';
    const mist = '#9cc3d6';
    const sash = '#f2efe6';
    const gold = metal('#e0b04e', 0.66);
    const steel = metal('#cfd8dc', 0.7);
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.07, 0.07],
        [0.22, 0.16, 0.15],
        [0.5, 0.26, 0.24],
        [0.8, 0.34, 0.3],
        [1.04, 0.36, 0.3],
      ],
      mist,
      12,
    );
    swirl(m, [0, 0.22, 0], [0.6, 9.4, 0.98], [0.1, 0.44], [0.05, 0.13], cloud);
    swirl(m, [0, 0.62, 0], [3.4, 3.4, 0.3], [0.32, 0.56], [0.08, 0.02], cloud);
    m.oval(0, 1.24, 0.0, 0.38, 0.14, 0.3, sash);
    m.oval(0, 1.24, 0.29, 0.1, 0.09, 0.05, gold);
    m.form(
      0,
      1.24,
      0,
      [
        [0, 0.3, 0.22],
        [0.22, 0.3, 0.22],
        [0.46, 0.42, 0.26],
        [0.7, 0.5, 0.28],
        [0.82, 0.32, 0.22],
      ],
      skin,
      12,
    );
    m.oval(0, 1.84, 0.13, 0.3, 0.14, 0.15, light);
    m.rod([0, 2.0, 0.0], [0, 2.12, 0.04], 0.11, 0.1, skin);
    m.oval(0, 2.24, 0.06, 0.155, 0.18, 0.15, skin);
    m.oval(0, 2.21, 0.17, 0.12, 0.12, 0.08, light);
    eyes(m, 0, 2.27, 0.2, 0.06, 0.032, glow('#f6f6d8', 0.8));
    // Coleta alta y perilla negras; aros de oro.
    const hair = '#262833';
    trail(
      m,
      [
        [0, 2.38, -0.02],
        [0, 2.56, -0.08],
        [0, 2.62, -0.24],
        [0, 2.48, -0.38],
      ],
      [0.075, 0.07, 0.055, 0.01],
      hair,
    );
    spike(m, [0, 2.1, 0.19], [0, 1.92, 0.25], 0.06, hair);
    for (const s of sides) m.oval(s * 0.155, 2.17, 0.05, 0.035, 0.05, 0.035, gold);
    // Brazo derecho alza la cimitarra; el izquierdo apoyado en la cadera.
    const right = [
      [0.46, 1.9, 0],
      [0.72, 2.2, 0.05],
      [0.66, 2.55, 0.16],
    ];
    const left = [
      [-0.46, 1.9, 0],
      [-0.74, 1.6, -0.06],
      [-0.42, 1.34, 0.14],
    ];
    for (const arm of [right, left]) {
      trail(m, arm, [0.16, 0.12, 0.1], skin);
      m.oval(...arm[0], 0.18, 0.16, 0.17, light);
      m.rod(mix(arm[1], arm[2], 0.4), mix(arm[1], arm[2], 0.85), 0.12, 0.11, gold, 10);
      m.oval(...arm[2], 0.1, 0.1, 0.1, skin);
    }
    m.rod([0.66, 2.48, 0.16], [0.66, 2.66, 0.16], 0.04, 0.04, '#5a3c2c', 6);
    m.rod([0.58, 2.66, 0.16], [0.74, 2.66, 0.16], 0.035, 0.035, gold, 6);
    scimitar(m, [0.66, 2.66, 0.16], [-0.25, 0.95, 0.15], [0.92, 0.25, 0.3], 0.78, 0.075, steel, steel);
  };

  sculptures.efreeti = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#b53d2c';
    const light = '#d4614a';
    const pants = '#3a2c33';
    const brass = metal('#cf9a46', 0.66);
    const steel = metal('#bfc4c4', 0.7);
    const fire = glow('#f6772d', 0.66);
    const blaze = glow('#ffd35e', 0.8);
    // Piernas abiertas con bombachas; los pies se pierden en llamas.
    for (const s of sides) {
      const hip = [s * 0.2, 1.08, 0];
      const knee = [s * 0.36, 0.66, s < 0 ? 0.15 : -0.05];
      const foot = [s * 0.42, 0.28, s < 0 ? 0.12 : -0.08];
      trail(m, [hip, knee, foot], [0.19, 0.2, 0.12], pants);
      m.oval(foot[0], 0.25, foot[2] + 0.06, 0.12, 0.07, 0.17, skin);
      for (const [dx, dz, h] of [
        [-0.1, 0.05, 0.3],
        [0.1, 0.0, 0.26],
        [0, -0.1, 0.22],
      ])
        flame(
          m,
          spike,
          [foot[0] + dx, 0.24, foot[2] + dz],
          [foot[0] + dx * 1.6, 0.24 + h, foot[2] + dz * 1.5],
          0.08,
          fire,
          blaze,
        );
    }
    m.form(
      0,
      0.98,
      0,
      [
        [0, 0.36, 0.25],
        [0.18, 0.34, 0.24],
      ],
      pants,
      12,
    );
    m.form(
      0,
      1.12,
      0,
      [
        [0, 0.33, 0.23],
        [0.24, 0.32, 0.23],
        [0.5, 0.46, 0.27],
        [0.74, 0.54, 0.29],
        [0.86, 0.34, 0.23],
      ],
      skin,
      12,
    );
    m.oval(0, 1.13, 0.0, 0.37, 0.09, 0.27, brass);
    m.oval(0, 1.13, 0.27, 0.12, 0.1, 0.05, blaze);
    m.oval(0, 1.76, 0.14, 0.32, 0.15, 0.16, light);
    m.rod([0, 1.94, 0.0], [0, 2.06, 0.04], 0.12, 0.11, skin);
    m.oval(0, 2.18, 0.06, 0.165, 0.185, 0.155, skin);
    eyes(m, 0, 2.21, 0.2, 0.065, 0.034, blaze);
    // Barba negra partida, cuernos hacia atrás y cresta de fuego.
    const beard = '#221b22';
    for (const s of sides) spike(m, [s * 0.06, 2.06, 0.17], [s * 0.1, 1.82, 0.25], 0.075, beard);
    for (const s of sides)
      trail(
        m,
        [
          [s * 0.12, 2.3, 0.07],
          [s * 0.22, 2.42, -0.02],
          [s * 0.26, 2.47, -0.17],
          [s * 0.24, 2.44, -0.27],
        ],
        [0.06, 0.05, 0.035, 0.005],
        beard,
      );
    flame(m, spike, [0, 2.32, 0.02], [0, 2.72, -0.12], 0.13, fire, blaze);
    flame(m, spike, [0, 2.26, -0.1], [0, 2.55, -0.36], 0.11, fire, blaze);
    // Hombrera de bronce a la izquierda; espada ancha baja a la derecha y bola de fuego a la izquierda.
    const right = [
      [0.5, 1.86, 0],
      [0.74, 1.5, 0.06],
      [0.64, 1.2, 0.34],
    ];
    const left = [
      [-0.5, 1.86, 0],
      [-0.78, 1.82, 0.12],
      [-0.66, 2.12, 0.36],
    ];
    for (const arm of [right, left]) {
      trail(m, arm, [0.17, 0.13, 0.11], skin);
      m.rod(mix(arm[1], arm[2], 0.4), mix(arm[1], arm[2], 0.85), 0.13, 0.12, brass, 10);
      m.oval(...arm[2], 0.11, 0.11, 0.11, skin);
    }
    m.oval(...right[0], 0.18, 0.16, 0.17, light);
    m.oval(-0.5, 1.9, 0, 0.24, 0.15, 0.22, brass);
    spike(m, [-0.58, 1.98, 0], [-0.78, 2.12, -0.04], 0.07, brass);
    m.oval(-0.66, 2.35, 0.4, 0.15, 0.15, 0.15, fire);
    m.oval(-0.64, 2.36, 0.48, 0.09, 0.09, 0.08, blaze);
    flame(m, spike, [-0.66, 2.42, 0.38], [-0.7, 2.72, 0.32], 0.1, fire, blaze);
    m.rod([0.64, 1.3, 0.34], [0.64, 1.1, 0.34], 0.045, 0.045, '#4a3128', 6);
    m.rod([0.54, 1.12, 0.34], [0.76, 1.12, 0.34], 0.04, 0.04, brass, 6);
    scimitar(m, [0.64, 1.1, 0.36], [0.35, -0.55, 0.62], [0.55, 0.62, -0.1], 0.9, 0.12, steel, steel);
  };

  sculptures.gargoyle = (m, { trail, spike, eyes, glow }) => {
    const stone = '#958f84';
    const dusk = '#6c6760';
    const pale = '#bab3a3';
    const horn = '#44424a';
    // Agazapada sobre la peana, con las alas medio abiertas.
    for (const s of sides) {
      const hip = [s * 0.16, 0.66, -0.14];
      const knee = [s * 0.31, 0.86, 0.2];
      const ankle = [s * 0.27, 0.32, 0.02];
      trail(m, [hip, knee, ankle], [0.13, 0.11, 0.08], stone);
      m.oval(...knee, 0.11, 0.1, 0.1, pale);
      m.oval(ankle[0], 0.26, 0.12, 0.1, 0.07, 0.16, dusk);
      for (const dx of [-0.06, 0.06])
        spike(m, [ankle[0] + dx, 0.26, 0.24], [ankle[0] + dx * 1.4, 0.22, 0.34], 0.035, horn);
    }
    m.oval(0, 0.78, -0.1, 0.25, 0.22, 0.24, dusk);
    m.oval(0, 1.06, 0.04, 0.31, 0.25, 0.26, stone);
    m.oval(0, 1.06, 0.2, 0.2, 0.17, 0.12, pale);
    m.oval(0, 1.31, 0.3, 0.19, 0.17, 0.18, stone);
    m.oval(0, 1.23, 0.46, 0.14, 0.085, 0.13, pale);
    m.oval(0, 1.18, 0.53, 0.11, 0.03, 0.08, horn);
    eyes(m, 0, 1.35, 0.46, 0.085, 0.04, glow('#ff7a36', 0.85));
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.1, 1.42, 0.3],
          [s * 0.2, 1.56, 0.22],
          [s * 0.24, 1.64, 0.05],
          [s * 0.22, 1.6, -0.06],
        ],
        [0.06, 0.05, 0.03, 0.005],
        horn,
      );
      spike(m, [s * 0.15, 1.3, 0.28], [s * 0.3, 1.36, 0.2], 0.05, stone);
      const shoulder = [s * 0.3, 1.18, 0.12];
      const elbow = [s * 0.46, 0.92, 0.22];
      const hand = [s * 0.34, 0.5, 0.42];
      trail(m, [shoulder, elbow, hand], [0.12, 0.09, 0.08], stone);
      m.oval(...shoulder, 0.13, 0.12, 0.12, dusk);
      m.oval(...hand, 0.08, 0.06, 0.1, dusk);
      for (const dx of [-0.05, 0, 0.05])
        spike(m, [hand[0] + dx, 0.46, 0.5], [hand[0] + dx * 1.5, 0.4, 0.58], 0.03, horn);
      batWing(
        m,
        s,
        [0.16, 1.22, -0.1],
        [0.48, 1.66, -0.26],
        [
          [0.8, 1.94, -0.38],
          [0.84, 1.48, -0.52],
          [0.62, 1.14, -0.5],
          [0.32, 1.02, -0.3],
        ],
        dusk,
        '#837d73',
      );
    }
    trail(
      m,
      [
        [0, 0.7, -0.3],
        [0.12, 0.42, -0.52],
        [0.38, 0.3, -0.56],
        [0.56, 0.32, -0.36],
      ],
      [0.09, 0.07, 0.05, 0.03],
      stone,
    );
    spike(m, [0.56, 0.32, -0.36], [0.62, 0.33, -0.18], 0.07, horn);
  };

  sculptures['invisible-stalker'] = (m, { trail, eyes, glow }) => {
    const veil = { color: '#cfe2ea', alpha: 0.62, layered: true, emission: 0.12 };
    const gust = '#a9c6d4';
    const streak = '#eef7f8';
    const eye = glow('#e8fbff', 0.9);
    // Un cazador de aire agachado: cuerpo velado sobre un embudo de viento y ráfagas que lo dibujan.
    m.form(
      0,
      0.2,
      0,
      [
        [0, 0.05, 0.05],
        [0.3, 0.14, 0.14],
        [0.62, 0.24, 0.22],
        [0.86, 0.3, 0.25],
      ],
      veil,
      10,
    );
    swirl(m, [0, 0.22, 0], [0.3, 7.4, 0.78], [0.06, 0.34], [0.03, 0.07], gust);
    m.form(
      0,
      1.0,
      0.08,
      [
        [0, 0.27, 0.21],
        [0.22, 0.31, 0.22],
        [0.44, 0.38, 0.25],
        [0.58, 0.24, 0.18],
      ],
      veil,
      10,
    );
    m.oval(0, 1.62, 0.3, 0.17, 0.17, 0.18, veil);
    eyes(m, 0, 1.64, 0.45, 0.075, 0.045, eye);
    for (const s of sides) {
      const shoulder = [s * 0.36, 1.44, 0.08];
      const elbow = [s * 0.6, 1.24, 0.26];
      const hand = [s * 0.46, 1.08, 0.58];
      trail(m, [shoulder, elbow, hand], [0.12, 0.1, 0.085], veil);
      m.oval(...hand, 0.09, 0.08, 0.1, veil);
      for (const dx of [-0.05, 0.05])
        trail(
          m,
          [
            [hand[0] + dx, hand[1], hand[2] + 0.06],
            [hand[0] + dx * 1.6, hand[1] - 0.08, hand[2] + 0.2],
          ],
          [0.03, 0.005],
          streak,
        );
      // Ráfagas que se desprenden de los hombros hacia atrás.
      trail(
        m,
        [
          [s * 0.3, 1.56, 0.0],
          [s * 0.42, 1.7, -0.22],
          [s * 0.3, 1.76, -0.44],
          [s * 0.12, 1.66, -0.56],
        ],
        [0.05, 0.045, 0.035, 0.006],
        streak,
      );
    }
    trail(
      m,
      [
        [0, 1.76, 0.24],
        [0, 1.86, 0.04],
        [0.1, 1.8, -0.2],
        [0.22, 1.62, -0.34],
      ],
      [0.05, 0.045, 0.03, 0.006],
      streak,
    );
  };

  sculptures.magmin = (m, { trail, spike, eyes, glow }) => {
    const crust = '#4a302b';
    const cinder = '#734034';
    const lava = glow('#f4682a', 0.66);
    const blaze = glow('#ffd35c', 0.82);
    // Costra de roca fundida con grietas de lava y una llama de vela en la coronilla.
    m.form(
      0,
      0.32,
      0,
      [
        [0, 0.24, 0.22],
        [0.26, 0.32, 0.29],
        [0.56, 0.31, 0.28],
        [0.8, 0.24, 0.22],
        [0.98, 0.15, 0.14],
      ],
      crust,
      12,
    );
    m.oval(0, 0.66, 0.21, 0.17, 0.2, 0.1, lava);
    for (const [x, y, z, w, h, d] of [
      [0.12, 0.74, 0.25, 0.1, 0.12, 0.06],
      [-0.13, 0.62, 0.25, 0.1, 0.14, 0.06],
      [0.02, 0.5, 0.27, 0.13, 0.07, 0.06],
    ])
      m.oval(x, y, z, w, h, d, cinder);
    for (const [a, b] of [
      [
        [0.24, 0.48, 0.16],
        [0.3, 0.72, 0.06],
      ],
      [
        [-0.26, 0.52, 0.12],
        [-0.28, 0.82, -0.02],
      ],
      [
        [0.1, 0.5, -0.27],
        [-0.1, 0.84, -0.22],
      ],
    ])
      trail(m, [a, b], [0.035, 0.03], lava);
    m.oval(0, 1.24, 0.05, 0.19, 0.17, 0.18, crust);
    m.oval(0, 1.19, 0.19, 0.13, 0.09, 0.07, cinder);
    eyes(m, 0, 1.27, 0.2, 0.075, 0.045, blaze);
    m.oval(0, 1.13, 0.22, 0.07, 0.025, 0.03, lava);
    flame(m, spike, [0, 1.36, 0.02], [0, 1.86, -0.08], 0.15, lava, blaze);
    for (const s of sides) {
      flame(m, spike, [s * 0.08, 1.34, -0.02], [s * 0.22, 1.6, -0.12], 0.09, lava, blaze);
      const shoulder = [s * 0.26, 0.98, 0.04];
      const elbow = [s * 0.46, 0.92, 0.14];
      const hand = [s * 0.5, 1.16, 0.28];
      trail(m, [shoulder, elbow, hand], [0.1, 0.085, 0.085], crust);
      m.oval(...hand, 0.095, 0.095, 0.095, lava);
      spike(m, hand, [hand[0] + s * 0.02, hand[1] + 0.22, hand[2] + 0.02], 0.07, blaze);
      const foot = [s * 0.18, 0.25, 0.08];
      trail(m, [[s * 0.15, 0.42, 0.0], foot], [0.11, 0.1], crust);
      m.oval(foot[0], 0.24, foot[2] + 0.05, 0.11, 0.06, 0.14, cinder);
    }
  };

  sculptures.salamander = (m, { trail, spike, eyes, glow, metal }) => {
    const scale = '#bf4e2b';
    const tail = '#93392a';
    const belly = '#e49a48';
    const fin = '#7a2a25';
    const fire = glow('#f8772c', 0.64);
    const blaze = glow('#ffd35e', 0.8);
    const iron = metal('#4c4447', 0.6);
    // Cola de serpiente enroscada en espiral sobre la peana; el torso se alza al frente.
    const coil = [
      [0.05, 1.0, 0.06],
      [0.05, 0.68, 0.1],
    ];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = 0.2 + t * Math.PI * 1.85;
      const r = 0.46 - t * 0.06 + (i > 10 ? (i - 10) * 0.12 : 0);
      coil.push([Math.sin(a) * r, 0.34 - t * 0.1 + (i > 10 ? (i - 10) * 0.08 : 0), Math.cos(a) * r]);
    }
    trail(m, coil.slice(0, 3), [0.22, 0.2, 0.18], scale);
    trail(
      m,
      coil.slice(2),
      coil.slice(2).map((_, i) => Math.max(0.015, 0.18 - i * 0.014)),
      tail,
    );
    const tip = coil.at(-1);
    flame(m, spike, tip, [tip[0], tip[1] + 0.28, tip[2]], 0.06, fire, blaze);
    for (let i = 3; i < coil.length - 3; i += 2) {
      const [x, y, z] = coil[i];
      const out = Math.hypot(x, z) || 1;
      spike(m, [x, y + 0.06, z], [x + (x / out) * 0.05, y + 0.26 - i * 0.008, z + (z / out) * 0.05], 0.06, fire);
    }
    m.form(
      0.05,
      0.95,
      0.06,
      [
        [0, 0.22, 0.19],
        [0.28, 0.25, 0.2],
        [0.56, 0.33, 0.22],
        [0.74, 0.3, 0.2],
        [0.82, 0.18, 0.14],
      ],
      scale,
      12,
    );
    m.oval(0.05, 1.3, 0.2, 0.17, 0.3, 0.08, belly);
    // Cabeza de lagarto con el hocico al frente y una cresta de aletas encendidas.
    m.rod([0.05, 1.74, 0.04], [0.05, 1.9, 0.12], 0.1, 0.09, scale);
    m.oval(0.05, 1.98, 0.15, 0.15, 0.13, 0.16, scale);
    m.oval(0.05, 1.93, 0.33, 0.11, 0.07, 0.14, scale);
    m.oval(0.05, 1.89, 0.36, 0.09, 0.03, 0.11, belly);
    eyes(m, 0.05, 2.04, 0.26, 0.09, 0.035, blaze);
    for (const [y, z, h, back] of [
      [2.08, 0.1, 0.32, -0.1],
      [1.96, -0.06, 0.3, -0.22],
      [1.7, -0.14, 0.28, -0.3],
      [1.42, -0.16, 0.26, -0.32],
      [1.14, -0.16, 0.22, -0.3],
    ]) {
      m.membrane([0.05, y, z + 0.05], [0.05, y + h, z + back], [0.05, y - 0.16, z - 0.04], fin);
      spike(m, [0.05, y, z], [0.05, y + h, z + back], 0.04, fire);
    }
    for (const s of sides) {
      const shoulder = [0.05 + s * 0.31, 1.66, 0.04];
      const elbow = s > 0 ? [0.5, 1.4, 0.12] : [-0.48, 1.36, 0.16];
      const hand = s > 0 ? [0.44, 1.52, 0.36] : [-0.34, 1.18, 0.4];
      trail(m, [shoulder, elbow, hand], [0.11, 0.09, 0.08], scale);
      m.oval(...hand, 0.08, 0.08, 0.08, belly);
      spike(
        m,
        [shoulder[0], shoulder[1] + 0.05, -0.05],
        [shoulder[0] + s * 0.06, shoulder[1] + 0.25, -0.2],
        0.06,
        fire,
      );
    }
    // Lanza de hierro con la punta al rojo.
    m.rod([0.46, 0.3, 0.46], [0.42, 2.3, 0.3], 0.035, 0.035, iron, 8);
    spike(m, [0.42, 2.26, 0.3], [0.41, 2.62, 0.28], 0.08, fire);
    spike(m, [0.42, 2.28, 0.3], [0.415, 2.48, 0.32], 0.045, blaze);
  };

  sculptures.xorn = (m, { trail, spike, eyes, glow, bone, dark }) => {
    const hide = '#80705c';
    const pebble = '#a38c6c';
    const shade = '#5a4c43';
    const gem = glow('#e9b648', 0.7);
    // Barril de roca con la boca arriba; tres brazos, tres piernas y tres ojos, simetría de tres.
    m.form(
      0,
      0.36,
      0,
      [
        [0, 0.26, 0.26],
        [0.22, 0.38, 0.38],
        [0.52, 0.43, 0.43],
        [0.8, 0.4, 0.4],
        [0.98, 0.33, 0.33],
      ],
      hide,
      12,
    );
    m.oval(0, 1.34, 0, 0.3, 0.06, 0.3, shade);
    m.oval(0, 1.36, 0, 0.19, 0.05, 0.19, dark);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3;
      const out = [Math.sin(a), Math.cos(a)];
      const at = (r, y) => [out[0] * r, y, out[1] * r];
      const sideways = [out[1], 0, -out[0]];
      // Ojos entre los brazos, mirando hacia afuera.
      const eyeA = a + Math.PI / 3;
      m.oval(Math.sin(eyeA) * 0.31, 1.22, Math.cos(eyeA) * 0.31, 0.065, 0.06, 0.065, gem);
      // Brazo que sale del borde y se curva hacia arriba con tres garras.
      const shoulder = at(0.34, 1.2);
      const elbow = at(0.58, 1.38);
      const hand = at(0.6, 1.66);
      trail(m, [shoulder, elbow, hand], [0.11, 0.09, 0.08], hide);
      m.oval(...elbow, 0.1, 0.09, 0.1, pebble);
      for (const t of [-1, 0, 1])
        spike(
          m,
          hand,
          [hand[0] + sideways[0] * t * 0.08, hand[1] + 0.17, hand[2] + sideways[2] * t * 0.08],
          0.04,
          bone,
        );
      // Pierna corta y gruesa debajo, desplazada sesenta grados.
      const legA = a + Math.PI / 3;
      const foot = [Math.sin(legA) * 0.42, 0.26, Math.cos(legA) * 0.42];
      trail(m, [[Math.sin(legA) * 0.22, 0.46, Math.cos(legA) * 0.22], foot], [0.13, 0.11], shade);
      m.oval(...foot, 0.12, 0.06, 0.12, pebble);
      // Dientes del borde de la boca.
      for (const j of [0, 1]) {
        const t = a + (j * Math.PI) / 3 + Math.PI / 6;
        const rim = [Math.sin(t) * 0.24, 1.35, Math.cos(t) * 0.24];
        spike(m, rim, [rim[0] * 0.65, 1.47, rim[2] * 0.65], 0.045, bone);
      }
    }
    for (const [a, y, r] of [
      [0.3, 0.6, 0.1],
      [1.6, 0.86, 0.12],
      [2.8, 0.55, 0.1],
      [3.9, 0.9, 0.11],
      [5.1, 0.66, 0.12],
      [0.9, 1.08, 0.09],
      [2.2, 1.1, 0.09],
      [4.5, 1.12, 0.09],
    ])
      m.oval(Math.sin(a) * 0.4, y, Math.cos(a) * 0.4, r, r * 0.8, r, pebble);
  };

  // Los cuatro mefits comparten cuerpo y alas; cambian piel, alas y el detalle de su elemento.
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
      m.oval(...fist, 0.07, 0.07, 0.08, shade);
      const heel = [s * 0.16, 0.5 + s * 0.04, -0.06];
      trail(m, [[s * 0.1, 0.72, -0.03], [s * 0.24, 0.62, 0.1], heel], [0.075, 0.065, 0.05], skin);
      m.oval(heel[0], heel[1] - 0.02, 0.02, 0.07, 0.05, 0.12, shade);
      if (!look.shards)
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

  sculptures['dust-mephit'] = (m, kit) => {
    const dust = '#d1bf98';
    mephit(m, kit, {
      skin: '#a68d6b',
      shade: '#6e5e4c',
      wing: '#86745e',
      rib: '#55493f',
      horn: '#3e3833',
      eye: kit.glow('#ffe28c', 0.85),
    });
    // Un remolino de polvo alrededor de las piernas y una estela que se levanta detrás.
    swirl(m, [0, 0.3, -0.02], [0.4, 7.2, 0.34], [0.34, 0.22], [0.06, 0.02], dust);
    kit.trail(
      m,
      [
        [0, 0.95, -0.2],
        [0.1, 1.2, -0.36],
        [-0.04, 1.44, -0.46],
      ],
      [0.08, 0.06, 0.01],
      dust,
    );
  };
  sculptures['ice-mephit'] = (m, kit) => {
    const frost = '#e4f4f8';
    const ice = '#a7d6e6';
    mephit(m, kit, {
      skin: '#7fb3d2',
      shade: '#5584aa',
      horn: frost,
      eye: kit.glow('#eaffff', 0.9),
      shards: true,
    });
    // Alas de esquirlas de hielo y carámbanos por el lomo.
    for (const s of sides) {
      for (const [tip, radius] of [
        [[0.78, 1.48, -0.22], 0.1],
        [[0.74, 1.08, -0.36], 0.09],
        [[0.5, 0.82, -0.38], 0.08],
      ]) {
        kit.spike(m, [s * 0.14, 1.0, -0.12], [s * tip[0], tip[1], tip[2]], radius, ice);
        kit.spike(m, [s * 0.16, 1.02, -0.08], [s * tip[0] * 0.8, tip[1] * 0.97, tip[2] * 0.8], radius * 0.5, frost);
      }
    }
    for (const [y, z, h] of [
      [1.32, 0.12, 0.24],
      [1.22, -0.02, 0.22],
      [1.02, -0.1, 0.2],
    ])
      kit.spike(m, [0, y, z], [0, y + h, z - 0.12], 0.06, frost);
  };

  sculptures['magma-mephit'] = (m, kit) => {
    const lava = kit.glow('#f4682a', 0.66);
    const blaze = kit.glow('#ffd35c', 0.82);
    mephit(m, kit, {
      skin: '#4b2f2b',
      shade: lava,
      wing: '#7c3527',
      rib: '#2f2222',
      horn: '#2a2024',
      eye: blaze,
    });
    // Gotas de lava en los puños y el pecho encendido.
    m.oval(0, 0.9, 0.17, 0.12, 0.13, 0.06, lava);
    for (const s of sides) {
      const fist = [s * 0.31, 0.78 + s * 0.05, 0.33];
      kit.spike(m, [fist[0], fist[1] - 0.05, fist[2]], [fist[0], fist[1] - 0.22, fist[2] + 0.02], 0.05, lava);
      flame(m, kit.spike, [s * 0.1, 1.3, 0.12], [s * 0.12, 1.5, 0.04], 0.06, lava, blaze);
    }
  };

  sculptures['steam-mephit'] = (m, kit) => {
    const steam = '#eef1f1';
    const puff = '#c9d0d3';
    mephit(m, kit, {
      skin: '#d6c6c0',
      shade: '#a79089',
      wing: '#9aa7b3',
      rib: '#6e7883',
      horn: '#6d5e5e',
      eye: kit.glow('#ff7c5c', 0.85),
    });
    // Vapor que hierve sobre la cabeza y los hombros.
    for (const [x, y, z, r, color] of [
      [0, 1.44, 0.06, 0.13, steam],
      [0.12, 1.56, -0.02, 0.1, puff],
      [-0.1, 1.62, -0.06, 0.09, steam],
      [0.02, 1.72, -0.1, 0.07, puff],
      [0.26, 1.08, -0.02, 0.09, steam],
      [-0.26, 1.08, -0.02, 0.09, steam],
    ])
      m.oval(x, y, z, r, r * 0.85, r, color);
  };
})(globalThis);
