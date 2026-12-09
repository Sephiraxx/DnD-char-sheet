/* Esculturas de los licántropos (forma híbrida), el grimlock y el veterano semidragón rojo. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  // Pata de bestia erguida: muslo, rodilla adelante, corvejón atrás y pie largo.
  function hindLeg(m, { trail }, s, { hip, knee, hock, toes, radii, thigh, shin, foot }) {
    const at = ([x, y, z]) => [s * x, y, z];
    trail(m, [at(hip), at(knee)], [radii[0], radii[1]], thigh);
    trail(m, [at(knee), at(hock), at(toes)], [radii[1], radii[2], radii[3]], shin);
    m.oval(s * toes[0], toes[1], toes[2] + 0.05, foot[0], foot[1], foot[2], shin);
  }

  // Garras: tres espinas que salen de la mano hacia adelante y abajo.
  function claws(m, { spike }, [x, y, z], r, color, reach = 0.16) {
    for (const dx of [-0.06, 0, 0.06])
      spike(m, [x + dx, y - 0.03, z + 0.06], [x + dx * 1.4, y - reach, z + reach * 0.7], r, color);
  }

  sculptures.werewolf = (m, kit) => {
    const { trail, spike, eyes, glow, bone } = kit;
    const fur = '#8b6a45';
    const back = '#5b4431';
    const belly = '#c39d70';
    const pants = '#46617c';
    const gums = '#5c2e34';
    // Cadera con el pantalón rasgado de la forma humana.
    m.oval(0, 0.99, -0.08, 0.255, 0.19, 0.2, pants);
    trail(
      m,
      [
        [0, 1.02, -0.08],
        [0, 1.28, 0.02],
        [0, 1.5, 0.16],
      ],
      [0.2, 0.24, 0.29],
      fur,
    );
    m.oval(0, 1.53, 0.04, 0.37, 0.27, 0.27, back);
    m.oval(0, 1.33, 0.21, 0.2, 0.2, 0.13, belly);
    m.oval(0, 1.72, 0.32, 0.185, 0.17, 0.18, fur);
    m.oval(0, 1.67, 0.55, 0.1, 0.085, 0.21, fur);
    m.oval(0, 1.6, 0.58, 0.09, 0.045, 0.17, gums);
    m.oval(0, 1.575, 0.56, 0.09, 0.035, 0.16, belly);
    m.oval(0, 1.7, 0.75, 0.055, 0.045, 0.045, '#2c2325');
    eyes(m, 0, 1.78, 0.47, 0.075, 0.036, glow('#ffd65c', 0.8));
    // Cola tupida, baja y hacia atrás.
    trail(
      m,
      [
        [0, 1.0, -0.26],
        [0.1, 0.84, -0.5],
        [0.2, 0.62, -0.62],
        [0.24, 0.42, -0.6],
      ],
      [0.08, 0.11, 0.09, 0.02],
      back,
    );
    for (const s of sides) {
      const lead = s > 0 ? 0.14 : -0.08;
      hindLeg(m, kit, s, {
        hip: [0.16, 0.98, -0.09],
        knee: [0.24, 0.66, 0.14 + lead],
        hock: [0.28, 0.44, -0.18 + lead],
        toes: [0.3, 0.24, 0.03 + lead],
        radii: [0.14, 0.12, 0.075, 0.07],
        thigh: pants,
        shin: fur,
        foot: [0.1, 0.065, 0.16],
      });
      // Jirones del pantalón en la rodilla.
      spike(m, [s * 0.24, 0.72, 0.1 + lead], [s * 0.3, 0.58, 0.06 + lead], 0.06, pants);
      spike(m, [s * 0.2, 0.72, 0.2 + lead], [s * 0.2, 0.6, 0.26 + lead], 0.05, pants);
      // Orejas altas y puntiagudas.
      spike(m, [s * 0.11, 1.82, 0.28], [s * 0.16, 2.1, 0.2], 0.08, back);
      spike(m, [s * 0.05, 1.6, 0.7], [s * 0.05, 1.52, 0.72], 0.026, bone);
      // Brazos largos con garras abiertas, uno adelantado.
      const shoulder = [s * 0.32, 1.53, 0.07];
      const elbow = [s * 0.5, 1.22, s > 0 ? 0.24 : 0.02];
      const hand = s > 0 ? [0.47, 1.17, 0.58] : [-0.56, 0.98, 0.3];
      trail(m, [shoulder, elbow, hand], [0.15, 0.1, 0.075], fur);
      m.oval(...hand, 0.1, 0.09, 0.1, back);
      claws(m, kit, hand, 0.032, bone, 0.15);
      // Pelaje erizado del lomo.
      spike(m, [s * 0.18, 1.66, -0.05], [s * 0.3, 1.62, -0.26], 0.09, back);
    }
    spike(m, [0, 1.72, -0.02], [0, 1.68, -0.3], 0.1, back);
  };

  sculptures.werebear = (m, kit) => {
    const { trail, spike, eyes, metal, bone } = kit;
    const fur = '#5c4031';
    const face = '#86603f';
    const deep = '#3a2a24';
    const muzzle = '#b08a60';
    const kilt = '#5f6f3c';
    const haft = '#7b5638';
    const blade = metal('#b8c3c1');
    m.oval(0, 0.98, -0.05, 0.31, 0.22, 0.25, kilt);
    m.form(
      0,
      0.94,
      -0.04,
      [
        [0, 0.3, 0.24],
        [0.3, 0.36, 0.29],
        [0.5, 0.45, 0.31],
        [0.64, 0.38, 0.26],
        [0.7, 0.2, 0.15],
      ],
      fur,
      10,
    );
    m.oval(0, 1.3, 0.22, 0.22, 0.2, 0.11, face);
    m.rod([0, 1.6, 0.05], [0, 1.84, 0.16], 0.16, 0.15, fur);
    m.oval(0, 1.94, 0.2, 0.2, 0.18, 0.18, face);
    m.oval(0, 1.88, 0.38, 0.12, 0.1, 0.12, muzzle);
    m.oval(0, 1.91, 0.5, 0.06, 0.05, 0.04, '#2a2226');
    eyes(m, 0, 2.0, 0.35, 0.085, 0.032, '#1f1a1c');
    // Faldón con el borde rasgado.
    for (const x of [-0.2, 0, 0.2]) spike(m, [x, 0.9, 0.12], [x * 1.15, 0.72, 0.18], 0.08, kilt);
    for (const s of sides) {
      m.oval(s * 0.16, 2.1, 0.14, 0.08, 0.08, 0.05, deep);
      const z = s > 0 ? 0.1 : -0.06;
      const knee = [s * 0.21, 0.62, z + 0.06];
      const ankle = [s * 0.24, 0.27, z];
      trail(m, [[s * 0.16, 0.98, -0.03], knee, ankle], [0.17, 0.15, 0.12], fur);
      m.oval(ankle[0], 0.24, z + 0.07, 0.13, 0.08, 0.18, deep);
      const shoulder = [s * 0.4, 1.5, 0.03];
      m.oval(...shoulder, 0.16, 0.14, 0.15, fur);
      const elbow = [s * 0.55, 1.22, 0.1];
      const hand = [s * 0.3, 1.24, 0.42];
      trail(m, [shoulder, elbow, hand], [0.15, 0.13, 0.1], fur);
      m.oval(...hand, 0.11, 0.1, 0.1, deep);
      spike(m, [hand[0], hand[1] - 0.06, hand[2] + 0.06], [hand[0] * 1.1, hand[1] - 0.16, hand[2] + 0.12], 0.03, bone);
    }
    // Hacha a dos manos cruzada por delante.
    m.rod([-0.5, 0.95, 0.5], [0.6, 1.75, 0.38], 0.04, 0.035, haft, 8);
    m.oval(0.72, 1.66, 0.36, 0.13, 0.2, 0.04, blade);
    m.oval(0.4, 1.86, 0.4, 0.1, 0.15, 0.035, blade);
    m.oval(0.56, 1.76, 0.38, 0.07, 0.07, 0.06, metal('#6f7779'));
  };

  sculptures.wereboar = (m, kit) => {
    const { trail, spike, eyes, metal, bone, glow } = kit;
    const hide = '#75696a';
    const bristle = '#2e2729';
    const snout = '#c79489';
    const harness = '#5a3b2b';
    const iron = metal('#7d8386');
    m.oval(0, 0.98, -0.07, 0.28, 0.2, 0.22, harness);
    trail(
      m,
      [
        [0, 1.0, -0.07],
        [0, 1.26, 0.04],
        [0, 1.46, 0.18],
      ],
      [0.24, 0.31, 0.33],
      hide,
    );
    m.oval(0, 1.48, 0.06, 0.4, 0.27, 0.3, hide);
    // Cabeza baja y grande, hocico chato con colmillos.
    m.oval(0, 1.5, 0.38, 0.2, 0.19, 0.2, hide);
    m.oval(0, 1.44, 0.6, 0.13, 0.11, 0.17, snout);
    m.oval(0, 1.45, 0.76, 0.1, 0.09, 0.035, '#a06b67');
    eyes(m, 0, 1.6, 0.5, 0.09, 0.03, glow('#ff8a4a', 0.7));
    // Correa cruzada sobre el pecho.
    m.rod([0.3, 1.62, 0.14], [-0.24, 1.08, 0.22], 0.05, 0.05, harness, 6);
    for (const s of sides) {
      spike(m, [s * 0.1, 1.38, 0.7], [s * 0.24, 1.68, 0.66], 0.07, '#f2e6c6');
      spike(m, [s * 0.15, 1.65, 0.36], [s * 0.25, 1.75, 0.3], 0.06, bristle);
      const lead = s > 0 ? 0.1 : -0.08;
      hindLeg(m, kit, s, {
        hip: [0.17, 0.98, -0.08],
        knee: [0.24, 0.66, 0.1 + lead],
        hock: [0.27, 0.44, -0.12 + lead],
        toes: [0.28, 0.25, 0.02 + lead],
        radii: [0.15, 0.13, 0.085, 0.08],
        thigh: hide,
        shin: hide,
        foot: [0.09, 0.07, 0.11],
      });
      m.oval(s * 0.28, 0.22, 0.11 + lead, 0.08, 0.05, 0.06, bristle);
      const shoulder = [s * 0.36, 1.5, 0.12];
      const elbow = [s * 0.48, 1.2, 0.2];
      const hand = [s * 0.18, 1.12, 0.48];
      trail(m, [shoulder, elbow, hand], [0.15, 0.12, 0.09], hide);
      m.oval(...hand, 0.09, 0.09, 0.09, snout);
    }
    // Cresta de cerdas desde la nuca hasta la cola.
    trail(
      m,
      [
        [0, 1.66, 0.36],
        [0, 1.74, 0.1],
        [0, 1.62, -0.16],
        [0, 1.3, -0.3],
      ],
      [0.08, 0.1, 0.09, 0.05],
      bristle,
    );
    for (const [y, z, h] of [
      [1.68, 0.28, 0.18],
      [1.74, 0.08, 0.2],
      [1.64, -0.12, 0.16],
    ])
      spike(m, [0, y, z], [0, y + h, z - 0.12], 0.07, bristle);
    // Maza de hierro sujeta con las dos manos, cabeza en alto.
    m.rod([0.02, 0.95, 0.62], [0.42, 1.98, 0.34], 0.035, 0.035, '#6e4e34', 8);
    m.offset(0.42, 2.0, 0.34, 1, 0, 0);
    m.form(
      0,
      -0.1,
      0,
      [
        [0, 0.1, 0.1],
        [0.06, 0.13, 0.13],
        [0.18, 0.13, 0.13],
        [0.22, 0.08, 0.08],
      ],
      iron,
      8,
    );
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      spike(m, [x * 0.1, 0.02, z * 0.1], [x * 0.21, 0.02, z * 0.21], 0.04, iron);
    m.offset(0, 0, 0);
  };

  sculptures.wererat = (m, kit) => {
    const { trail, spike, eyes, metal, glow } = kit;
    const fur = '#7b7164';
    const dark = '#4b453f';
    const pink = '#d79a95';
    const cloak = '#363b47';
    const blade = metal('#c7cfcd');
    m.oval(0, 0.9, -0.07, 0.21, 0.17, 0.18, cloak);
    trail(
      m,
      [
        [0, 0.92, -0.08],
        [0, 1.14, 0.0],
        [0, 1.34, 0.12],
      ],
      [0.18, 0.21, 0.22],
      fur,
    );
    // Capa con capucha echada hacia atrás.
    m.oval(0, 1.4, -0.02, 0.29, 0.2, 0.22, cloak);
    m.oval(0, 1.48, -0.12, 0.16, 0.12, 0.13, cloak);
    // Cabeza de rata: hocico largo y puntiagudo, orejas redondas rosadas.
    m.oval(0, 1.52, 0.22, 0.14, 0.13, 0.14, fur);
    m.form(
      0,
      1.47,
      0.32,
      [
        [0, 0.1, 0.08],
        [0, 0.07, 0.07],
      ],
      fur,
      6,
    );
    trail(
      m,
      [
        [0, 1.5, 0.3],
        [0, 1.45, 0.5],
      ],
      [0.095, 0.035],
      fur,
    );
    m.oval(0, 1.45, 0.53, 0.035, 0.03, 0.03, pink);
    eyes(m, 0, 1.58, 0.33, 0.065, 0.026, glow('#ff5a4f', 0.75));
    for (const s of sides) {
      m.oval(s * 0.13, 1.66, 0.17, 0.085, 0.085, 0.03, pink);
      const lead = s > 0 ? 0.12 : -0.06;
      hindLeg(m, kit, s, {
        hip: [0.13, 0.9, -0.08],
        knee: [0.2, 0.62, 0.12 + lead],
        hock: [0.23, 0.42, -0.12 + lead],
        toes: [0.24, 0.24, 0.02 + lead],
        radii: [0.11, 0.09, 0.06, 0.055],
        thigh: fur,
        shin: dark,
        foot: [0.07, 0.05, 0.13],
      });
      m.oval(s * 0.24, 0.22, 0.13 + lead, 0.06, 0.04, 0.05, pink);
      // Faldones de la capa.
      m.membrane([s * 0.24, 1.46, -0.05], [s * 0.34, 0.74, -0.24], [0, 0.82, -0.34], cloak);
    }
    // Brazo derecho con espada corta adelantada; el izquierdo recogido.
    trail(
      m,
      [
        [0.24, 1.38, 0.06],
        [0.4, 1.12, 0.14],
        [0.38, 1.1, 0.4],
      ],
      [0.085, 0.07, 0.055],
      fur,
    );
    m.oval(0.38, 1.1, 0.42, 0.065, 0.06, 0.06, pink);
    m.rod([0.38, 1.1, 0.4], [0.4, 1.24, 0.82], 0.045, 0.01, blade, 6);
    m.rod([0.33, 1.07, 0.46], [0.44, 1.14, 0.44], 0.025, 0.025, metal('#b79552'), 6);
    trail(
      m,
      [
        [-0.24, 1.38, 0.06],
        [-0.36, 1.12, 0.1],
        [-0.26, 1.18, 0.32],
      ],
      [0.085, 0.07, 0.055],
      fur,
    );
    m.oval(-0.26, 1.18, 0.34, 0.06, 0.055, 0.055, pink);
    // Cola larga y pelada, enroscada sobre el suelo.
    trail(
      m,
      [
        [0, 0.86, -0.24],
        [-0.12, 0.6, -0.42],
        [-0.36, 0.32, -0.5],
        [-0.56, 0.24, -0.3],
        [-0.6, 0.26, -0.05],
      ],
      [0.06, 0.05, 0.042, 0.032, 0.012],
      pink,
    );
  };

  sculptures.weretiger = (m, kit) => {
    const { trail, spike, eyes, metal, glow, bone } = kit;
    const fur = '#d0813a';
    const stripe = '#2e2420';
    const white = '#eee2c9';
    const sash = '#7b2d4c';
    const blade = metal('#d2d9d6');
    const gold = metal('#c9a24f');
    m.oval(0, 1.0, -0.05, 0.24, 0.17, 0.19, sash);
    m.form(
      0,
      1.02,
      -0.04,
      [
        [0, 0.21, 0.17],
        [0.22, 0.23, 0.19],
        [0.5, 0.33, 0.22],
        [0.66, 0.31, 0.2],
        [0.74, 0.2, 0.14],
      ],
      fur,
      10,
    );
    m.oval(0, 1.38, 0.12, 0.17, 0.22, 0.1, white);
    // Rayas: tres franjas oscuras sobre los flancos y la espalda.
    for (const [y, w, d] of [
      [1.32, 0.27, 0.21],
      [1.56, 0.33, 0.22],
      [1.72, 0.27, 0.17],
    ])
      for (const s of sides)
        trail(
          m,
          [
            [s * w * 0.98, y + 0.05, 0.02],
            [s * w * 0.76, y, -d * 0.76 - 0.04],
            [0, y - 0.05, -d - 0.06],
          ],
          [0.045, 0.05, 0.05],
          stripe,
        );
    m.oval(0, 1.92, 0.1, 0.18, 0.17, 0.17, fur);
    m.oval(0, 1.86, 0.25, 0.12, 0.09, 0.1, white);
    m.oval(0, 1.89, 0.34, 0.045, 0.035, 0.03, '#5a3434');
    m.rod([0, 2.07, 0.14], [0, 1.95, 0.27], 0.03, 0.02, stripe, 6);
    eyes(m, 0, 1.96, 0.24, 0.075, 0.032, glow('#c8f06a', 0.75));
    m.oval(0, 1.72, 0.02, 0.13, 0.08, 0.13, fur);
    for (const s of sides) {
      m.oval(s * 0.14, 2.06, 0.06, 0.065, 0.065, 0.04, fur);
      m.oval(s * 0.15, 1.87, 0.18, 0.06, 0.06, 0.06, white);
      const lead = s > 0 ? 0.12 : -0.1;
      hindLeg(m, kit, s, {
        hip: [0.14, 1.0, -0.05],
        knee: [0.21, 0.67, 0.13 + lead],
        hock: [0.24, 0.44, -0.14 + lead],
        toes: [0.25, 0.24, 0.03 + lead],
        radii: [0.12, 0.1, 0.07, 0.065],
        thigh: fur,
        shin: fur,
        foot: [0.08, 0.06, 0.13],
      });
      m.rod([s * 0.13, 0.86, 0.04 + lead * 0.5], [s * 0.3, 0.82, 0.02 + lead * 0.5], 0.035, 0.035, stripe, 6);
      m.oval(s * 0.3, 1.64, 0.0, 0.12, 0.1, 0.11, fur);
    }
    // Brazo derecho alza la cimitarra; el izquierdo, garra al frente.
    const hand = [0.46, 1.86, 0.2];
    trail(m, [[0.3, 1.64, 0], [0.5, 1.48, 0.06], hand], [0.095, 0.08, 0.06], fur);
    m.rod([0.33, 1.6, 0.02], [0.52, 1.5, 0.06], 0.035, 0.035, stripe, 6);
    m.oval(...hand, 0.07, 0.07, 0.07, white);
    m.rod([0.43, 1.8, 0.2], [0.49, 1.92, 0.2], 0.04, 0.04, gold, 6);
    trail(
      m,
      [
        [0.47, 1.92, 0.2],
        [0.42, 2.18, 0.1],
        [0.26, 2.4, -0.02],
        [0.06, 2.48, -0.06],
      ],
      [0.045, 0.055, 0.045, 0.006],
      blade,
    );
    trail(
      m,
      [
        [-0.3, 1.64, 0],
        [-0.46, 1.36, 0.14],
        [-0.36, 1.32, 0.44],
      ],
      [0.095, 0.08, 0.06],
      fur,
    );
    m.rod([-0.34, 1.58, 0.02], [-0.48, 1.42, 0.1], 0.035, 0.035, stripe, 6);
    m.oval(-0.36, 1.32, 0.46, 0.075, 0.07, 0.07, white);
    claws(m, kit, [-0.36, 1.32, 0.46], 0.028, bone, 0.12);
    // Cola rayada que se curva hacia arriba.
    trail(
      m,
      [
        [0, 1.0, -0.2],
        [0.16, 0.82, -0.46],
        [0.36, 0.86, -0.64],
        [0.48, 1.08, -0.68],
      ],
      [0.06, 0.055, 0.05, 0.04],
      fur,
    );
    m.oval(0.48, 1.1, -0.68, 0.055, 0.06, 0.055, stripe);
    m.oval(0.26, 0.82, -0.56, 0.06, 0.06, 0.06, stripe);
    spike(m, [0, 1.62, 0.15], [0, 1.66, 0.22], 0.05, gold);
  };

  sculptures.grimlock = (m, kit) => {
    const { trail, spike, bone } = kit;
    const skin = '#8f948d';
    const shade = '#646a66';
    const hair = '#2b282b';
    const cloth = '#6d553d';
    const mouth = '#5a2d33';
    m.oval(0, 0.95, -0.06, 0.23, 0.17, 0.19, cloth);
    m.membrane([-0.18, 0.92, 0.14], [0.18, 0.92, 0.14], [0, 0.62, 0.2], cloth);
    trail(
      m,
      [
        [0, 0.98, -0.06],
        [0, 1.22, 0.02],
        [0, 1.44, 0.12],
      ],
      [0.19, 0.24, 0.3],
      skin,
    );
    m.oval(0, 1.46, 0.02, 0.36, 0.22, 0.24, skin);
    // Cabeza sin ojos: una frente lisa y una boca de dientes.
    m.oval(0, 1.62, 0.28, 0.15, 0.15, 0.15, skin);
    m.oval(0, 1.66, 0.36, 0.12, 0.08, 0.08, shade);
    m.oval(0, 1.52, 0.38, 0.1, 0.045, 0.06, mouth);
    for (const x of [-0.06, -0.02, 0.02, 0.06]) spike(m, [x, 1.545, 0.42], [x, 1.5, 0.44], 0.018, bone);
    // Melena negra y lacia hacia atrás.
    m.oval(0, 1.72, 0.18, 0.16, 0.08, 0.15, hair);
    trail(
      m,
      [
        [0, 1.72, 0.12],
        [0, 1.6, -0.08],
        [0, 1.36, -0.2],
      ],
      [0.12, 0.13, 0.04],
      hair,
    );
    for (const s of sides) {
      const z = s > 0 ? 0.12 : -0.08;
      const knee = [s * 0.2, 0.64, z + 0.1];
      const ankle = [s * 0.23, 0.27, z];
      trail(m, [[s * 0.13, 0.97, -0.05], knee, ankle], [0.11, 0.09, 0.07], skin);
      m.oval(ankle[0], 0.24, z + 0.06, 0.1, 0.06, 0.15, shade);
      m.oval(s * 0.33, 1.5, 0.02, 0.13, 0.12, 0.12, skin);
    }
    // Garrote de hueso con púas en alto; la otra mano, garra baja.
    const hand = [0.48, 1.62, 0.18];
    trail(m, [[0.33, 1.5, 0.02], [0.52, 1.3, 0.0], hand], [0.11, 0.09, 0.08], skin);
    m.oval(...hand, 0.09, 0.09, 0.09, shade);
    trail(
      m,
      [
        [0.47, 1.5, 0.18],
        [0.4, 1.86, 0.06],
        [0.3, 2.2, -0.06],
      ],
      [0.04, 0.06, 0.1],
      bone,
    );
    for (const [x, y, z, dx, dz] of [
      [0.34, 2.08, -0.02, 0.14, 0.02],
      [0.31, 2.18, -0.06, -0.12, -0.04],
      [0.36, 1.98, 0.02, 0.04, 0.14],
    ])
      spike(m, [x, y, z], [x + dx, y + 0.04, z + dz], 0.035, shade);
    const claw = [-0.42, 1.02, 0.34];
    trail(m, [[-0.33, 1.5, 0.02], [-0.48, 1.22, 0.12], claw], [0.11, 0.09, 0.08], skin);
    m.oval(...claw, 0.1, 0.09, 0.1, shade);
    claws(m, kit, claw, 0.03, bone, 0.14);
  };

  sculptures['half-red-dragon-veteran'] = (m, kit) => {
    const { trail, spike, eyes, metal, glow } = kit;
    const scales = '#a5342c';
    const belly = '#d9874f';
    const horn = '#3d302d';
    const plate = metal('#55585f');
    const trim = metal('#c79b48');
    const steel = metal('#cfd8d6');
    const cloth = '#2f2c38';
    m.form(
      0,
      0.9,
      -0.02,
      [
        [0, 0.25, 0.19],
        [0.22, 0.23, 0.18],
        [0.5, 0.33, 0.22],
        [0.7, 0.33, 0.2],
        [0.8, 0.22, 0.15],
      ],
      plate,
      10,
    );
    m.oval(0, 1.0, 0.03, 0.27, 0.07, 0.21, trim);
    m.membrane([-0.2, 0.98, 0.18], [0.2, 0.98, 0.18], [0, 0.6, 0.22], cloth);
    m.oval(0, 1.38, 0.17, 0.12, 0.14, 0.06, trim);
    // Cuello y cabeza de dragón con cuernos hacia atrás.
    m.rod([0, 1.66, 0.02], [0, 1.82, 0.08], 0.1, 0.09, scales);
    m.oval(0, 1.92, 0.1, 0.15, 0.15, 0.16, scales);
    m.oval(0, 1.86, 0.3, 0.1, 0.075, 0.16, scales);
    m.oval(0, 1.81, 0.28, 0.085, 0.04, 0.14, belly);
    eyes(m, 0, 1.97, 0.22, 0.08, 0.03, glow('#ffb347', 0.85));
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.09, 2.02, 0.06],
          [s * 0.16, 2.12, -0.1],
          [s * 0.18, 2.16, -0.28],
        ],
        [0.05, 0.04, 0.005],
        horn,
      );
      spike(m, [s * 0.12, 1.88, 0.0], [s * 0.26, 1.84, -0.1], 0.05, scales);
      const z = s < 0 ? 0.16 : -0.12;
      const knee = [s * 0.16, 0.62, z + 0.06];
      const ankle = [s * 0.19, 0.27, z];
      trail(m, [[s * 0.12, 0.98, 0], knee, ankle], [0.1, 0.08, 0.065], plate);
      m.oval(...knee, 0.08, 0.09, 0.08, trim);
      m.oval(ankle[0], 0.24, z + 0.06, 0.09, 0.07, 0.14, plate);
      const shoulder = [s * 0.28, 1.64, -0.02];
      m.oval(...shoulder, 0.14, 0.11, 0.13, plate);
      m.rod([s * 0.2, 1.7, -0.1], [s * 0.34, 1.05, -0.34], 0.09, 0.14, cloth, 6);
    }
    // Espada larga en alto a la derecha; espada corta baja a la izquierda.
    const hand = [0.44, 1.58, 0.3];
    trail(m, [[0.28, 1.64, -0.02], [0.46, 1.36, 0.06], hand], [0.08, 0.07, 0.06], plate);
    m.oval(...hand, 0.06, 0.065, 0.06, scales);
    m.rod([0.36, 1.6, 0.3], [0.52, 1.56, 0.3], 0.025, 0.025, trim, 6);
    m.rod([0.44, 1.58, 0.3], [0.44, 1.48, 0.32], 0.03, 0.03, trim, 6);
    m.rod([0.44, 1.6, 0.3], [0.46, 2.38, 0.22], 0.05, 0.012, steel, 6);
    const low = [-0.4, 1.06, 0.3];
    trail(m, [[-0.28, 1.64, -0.02], [-0.44, 1.32, 0.04], low], [0.08, 0.07, 0.06], plate);
    m.oval(...low, 0.06, 0.065, 0.06, scales);
    m.rod([-0.4, 1.06, 0.3], [-0.42, 1.18, 0.74], 0.04, 0.01, steel, 6);
    m.rod([-0.47, 1.05, 0.34], [-0.33, 1.07, 0.34], 0.022, 0.022, trim, 6);
  };
})(globalThis);
