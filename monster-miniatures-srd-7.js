/* Esculturas de bestias del SRD: picohacha, babuino, tejón, camello, mula, caballo, chacal y comadreja. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));

  // Pata de tres tramos con casco o pie ovalado al final.
  function leg(m, trail, points, radii, color, foot, footColor = color) {
    trail(m, points, radii, color);
    const end = points.at(-1);
    m.oval(
      end[0],
      foot[1] ?? 0.225,
      end[2] + (foot[2] ?? 0.03),
      foot[0],
      foot[3] ?? 0.05,
      foot[4] ?? foot[0] * 1.25,
      footColor,
    );
  }

  sculptures['axe-beak'] = (m, { trail, spike, eyes, dark }) => {
    m.figureScale(1.08);
    const plume = '#7c6650';
    const back = '#584638';
    const breast = '#b49c78';
    const beak = '#e1b64a';
    const shin = '#8c8f96';
    // Cuerpo de ave corredora, inclinado hacia adelante, con la cola en abanico alzada.
    m.oval(0, 1.12, -0.12, 0.28, 0.27, 0.42, plume);
    m.oval(0, 1.24, -0.2, 0.22, 0.13, 0.34, back);
    m.oval(0, 1.04, 0.15, 0.22, 0.24, 0.24, breast);
    for (const [x, tip] of [
      [-0.12, [-0.2, 1.46, -0.7]],
      [0, [0, 1.52, -0.74]],
      [0.12, [0.2, 1.46, -0.7]],
    ])
      spike(m, [x * 0.6, 1.2, -0.44], tip, 0.1, x ? back : plume);
    // Cuello largo y cabeza con el pico alto y plano en forma de hoja de hacha.
    trail(
      m,
      [
        [0, 1.2, 0.24],
        [0, 1.5, 0.36],
        [0, 1.78, 0.4],
      ],
      [0.14, 0.11, 0.1],
      plume,
    );
    m.oval(0, 1.84, 0.42, 0.12, 0.12, 0.14, plume);
    m.oval(0, 1.8, 0.66, 0.075, 0.21, 0.21, beak);
    spike(m, [0, 1.94, 0.78], [0, 1.7, 0.94], 0.08, beak);
    m.oval(0, 1.7, 0.6, 0.06, 0.05, 0.15, '#b98c34');
    eyes(m, 0, 1.88, 0.5, 0.095, 0.03, dark);
    for (const s of [-1, 1]) {
      spike(m, [s * 0.04, 1.93, 0.34], [s * 0.08, 2.07, 0.18], 0.045, back);
      // Ala corta y plegada, inútil para volar.
      m.membrane([s * 0.24, 1.22, 0.12], [s * 0.3, 1.0, -0.36], [s * 0.27, 1.26, -0.3], back);
      spike(m, [s * 0.26, 1.18, 0.0], [s * 0.32, 0.96, -0.42], 0.06, back);
      // Muslo emplumado y pata escamosa con tres dedos.
      m.oval(s * 0.15, 0.95, -0.04, 0.13, 0.2, 0.17, plume);
      const forward = s < 0 ? 0.14 : -0.06;
      const hock = [s * 0.17, 0.58, -0.16 + forward * 0.3];
      const foot = [s * 0.17, 0.23, 0.02 + forward];
      trail(m, [[s * 0.16, 0.86, -0.04], hock, foot], [0.075, 0.055, 0.05], shin);
      for (const dx of [-0.07, 0, 0.07])
        spike(m, foot, [foot[0] + dx, 0.205, foot[2] + 0.17 - Math.abs(dx)], 0.035, shin);
    }
  };

  sculptures.baboon = (m, { trail, eyes, dark }) => {
    const fur = '#7b6b55';
    const mane = '#bdb6a6';
    const face = '#d86e60';
    const palm = '#4e4442';
    // Andar en cuatro patas, hombros altos bajo la capa de pelo y la cola en arco.
    trail(
      m,
      [
        [0, 0.72, -0.32],
        [0, 0.8, -0.06],
        [0, 0.9, 0.16],
      ],
      [0.19, 0.2, 0.2],
      fur,
    );
    m.oval(0, 0.98, 0.16, 0.27, 0.23, 0.25, mane);
    m.oval(0, 0.82, -0.36, 0.2, 0.17, 0.16, fur);
    m.oval(0, 0.82, -0.48, 0.12, 0.1, 0.06, face);
    m.oval(0, 1.02, 0.4, 0.19, 0.18, 0.17, mane);
    // Hocico largo de perro, rosado, con la nariz oscura al frente.
    m.oval(0, 0.95, 0.62, 0.105, 0.1, 0.2, face);
    m.oval(0, 0.96, 0.8, 0.065, 0.055, 0.045, palm);
    m.oval(0, 1.06, 0.5, 0.13, 0.04, 0.06, palm);
    eyes(m, 0, 1.01, 0.53, 0.06, 0.026, '#e8b05a');
    for (const s of [-1, 1]) {
      leg(
        m,
        trail,
        [
          [s * 0.16, 0.88, 0.2],
          [s * 0.18, 0.56, 0.3 + (s < 0 ? 0.08 : 0)],
          [s * 0.17, 0.25, 0.32 + (s < 0 ? 0.12 : 0)],
        ],
        [0.085, 0.07, 0.06],
        fur,
        [0.07, 0.22, 0.04],
        palm,
      );
      const foot = [s * 0.17, 0.25, -0.28 + (s > 0 ? 0.1 : 0)];
      m.oval(s * 0.14, 0.74, -0.3, 0.11, 0.15, 0.15, fur);
      leg(
        m,
        trail,
        [[s * 0.15, 0.72, -0.3], [s * 0.2, 0.5, -0.12], foot],
        [0.09, 0.07, 0.06],
        fur,
        [0.07, 0.22, 0.05],
        palm,
      );
    }
    trail(
      m,
      [
        [0, 0.86, -0.44],
        [0, 1.12, -0.5],
        [0.02, 1.2, -0.64],
        [0.06, 0.96, -0.8],
      ],
      [0.075, 0.07, 0.06, 0.04],
      fur,
    );
  };

  sculptures.badger = (m, { trail, spike, bone, dark }) => {
    const grizzle = '#8f8a84';
    const black = '#2e2b2e';
    const white = '#ebe5d8';
    // Cuerpo ancho y achatado, pegado al suelo, con patas cortas y negras.
    m.oval(0, 0.48, -0.08, 0.32, 0.21, 0.44, grizzle);
    m.oval(0, 0.56, -0.14, 0.25, 0.13, 0.32, '#a29d95');
    m.oval(0, 0.38, -0.02, 0.27, 0.11, 0.36, black);
    for (const s of [-1, 1])
      for (const front of [1, -1]) {
        const z = front > 0 ? 0.22 : -0.34;
        const paw = [s * 0.27, 0.23, z + 0.06];
        trail(m, [[s * 0.22, 0.44, z], paw], [0.1, 0.085], black);
        m.oval(paw[0], 0.22, paw[2] + 0.04, 0.09, 0.045, 0.11, black);
        if (front > 0)
          for (const dx of [-0.045, 0, 0.045])
            spike(m, [paw[0] + dx, 0.22, paw[2] + 0.1], [paw[0] + dx, 0.2, paw[2] + 0.19], 0.022, bone);
      }
    trail(
      m,
      [
        [0, 0.5, -0.5],
        [0, 0.48, -0.62],
      ],
      [0.08, 0.03],
      grizzle,
    );
    // Cabeza en cuña blanca con las dos franjas negras sobre los ojos.
    m.oval(0, 0.54, 0.36, 0.18, 0.15, 0.17, white);
    trail(
      m,
      [
        [0, 0.52, 0.42],
        [0, 0.46, 0.62],
      ],
      [0.12, 0.055],
      white,
    );
    m.oval(0, 0.455, 0.66, 0.045, 0.035, 0.03, black);
    for (const s of [-1, 1]) {
      m.oval(s * 0.085, 0.58, 0.42, 0.06, 0.08, 0.19, black);
      m.oval(s * 0.14, 0.66, 0.3, 0.05, 0.045, 0.035, white);
    }
  };

  sculptures.camel = (m, { trail, spike, eyes, dark, leather }) => {
    m.figureScale(1.06);
    const sand = '#c49a62';
    const shag = '#9b7449';
    const pad = '#6e5543';
    const blanket = '#d8743a';
    const stripe = '#7a2c2c';
    // Tronco alto sobre patas largas y una sola joroba envuelta en una manta.
    m.oval(0, 1.18, -0.1, 0.24, 0.24, 0.46, sand);
    m.oval(0, 1.1, 0.26, 0.2, 0.22, 0.2, sand);
    m.oval(0, 1.47, -0.08, 0.19, 0.22, 0.25, sand);
    // Cuello en U: baja hacia adelante y sube hasta la cabeza.
    trail(
      m,
      [
        [0, 1.18, 0.36],
        [0, 1.06, 0.6],
        [0, 1.22, 0.78],
        [0, 1.5, 0.82],
      ],
      [0.13, 0.1, 0.09, 0.085],
      sand,
    );
    trail(
      m,
      [
        [0, 1.02, 0.5],
        [0, 0.97, 0.66],
        [0, 1.08, 0.78],
      ],
      [0.08, 0.075, 0.05],
      shag,
    );
    m.oval(0, 1.58, 0.84, 0.11, 0.1, 0.13, sand);
    m.oval(0, 1.52, 1.0, 0.08, 0.075, 0.13, sand);
    m.oval(0, 1.45, 1.04, 0.065, 0.04, 0.09, pad);
    eyes(m, 0, 1.63, 0.9, 0.09, 0.025, dark);
    for (const s of [-1, 1]) {
      spike(m, [s * 0.07, 1.66, 0.78], [s * 0.11, 1.74, 0.74], 0.035, sand);
      m.membrane([s * 0.255, 1.4, 0.24], [s * 0.26, 1.06, 0.2], [s * 0.26, 1.06, -0.36], blanket);
      m.membrane([s * 0.255, 1.4, 0.24], [s * 0.26, 1.06, -0.36], [s * 0.255, 1.4, -0.4], blanket);
      m.rod([s * 0.262, 1.07, 0.2], [s * 0.262, 1.07, -0.36], 0.026, 0.026, stripe, 6);
      for (const [z, lead] of [
        [0.3, s < 0 ? 0.12 : -0.04],
        [-0.44, s > 0 ? 0.1 : -0.06],
      ]) {
        const knee = [s * 0.17, 0.66, z + lead * 0.5];
        const foot = [s * 0.17, 0.24, z + lead];
        m.oval(s * 0.16, 1.02, z, 0.12, 0.2, 0.14, sand);
        trail(m, [[s * 0.16, 0.98, z], knee, foot], [0.085, 0.055, 0.05], sand);
        m.oval(...knee, 0.07, 0.07, 0.07, shag);
        m.oval(foot[0], 0.22, foot[2] + 0.04, 0.095, 0.045, 0.12, pad);
      }
    }
    trail(
      m,
      [
        [0, 1.2, -0.55],
        [0, 1.0, -0.62],
        [0.02, 0.86, -0.62],
      ],
      [0.04, 0.03, 0.02],
      sand,
    );
    m.oval(0.02, 0.83, -0.62, 0.04, 0.07, 0.04, shag);
  };

  sculptures.mule = (m, { trail, spike, eyes, dark, leather }) => {
    m.figureScale(1.1);
    const coat = '#7a6656';
    const pale = '#cdbfa8';
    const points = '#3b3332';
    const sack = '#c8b78c';
    const bedroll = '#4f7d5d';
    // Cuerpo de equino bajo y macizo, con carga a los costados.
    m.oval(0, 0.82, -0.16, 0.22, 0.22, 0.34, coat);
    m.oval(0, 0.84, 0.16, 0.21, 0.23, 0.24, coat);
    m.oval(0, 0.72, -0.04, 0.17, 0.12, 0.3, pale);
    trail(
      m,
      [
        [0, 0.9, 0.3],
        [0, 1.1, 0.44],
        [0, 1.24, 0.5],
      ],
      [0.15, 0.12, 0.1],
      coat,
    );
    // Cabeza grande, hocico claro y orejas largas de asno.
    m.oval(0, 1.27, 0.56, 0.12, 0.12, 0.14, coat);
    m.oval(0, 1.15, 0.74, 0.09, 0.085, 0.15, coat);
    m.oval(0, 1.12, 0.84, 0.08, 0.07, 0.07, pale);
    eyes(m, 0, 1.29, 0.62, 0.105, 0.028, dark);
    for (const s of [-1, 1]) spike(m, [s * 0.06, 1.35, 0.52], [s * 0.15, 1.62, 0.44], 0.055, coat);
    // Crin corta y erguida y cola fina con borla.
    trail(
      m,
      [
        [0, 1.4, 0.5],
        [0, 1.26, 0.4],
        [0, 1.08, 0.26],
      ],
      [0.045, 0.05, 0.035],
      points,
    );
    trail(
      m,
      [
        [0, 0.92, -0.48],
        [0.02, 0.75, -0.56],
        [0.04, 0.55, -0.56],
      ],
      [0.04, 0.03, 0.025],
      coat,
    );
    m.oval(0.04, 0.5, -0.56, 0.045, 0.08, 0.045, points);
    for (const s of [-1, 1]) {
      for (const [z, lead] of [
        [0.2, s < 0 ? 0.1 : -0.03],
        [-0.34, s > 0 ? 0.08 : -0.05],
      ]) {
        const knee = [s * 0.15, 0.5, z + lead * 0.5];
        const hoof = [s * 0.15, 0.25, z + lead];
        trail(m, [[s * 0.14, 0.76, z], knee], [0.09, 0.06], coat);
        trail(m, [knee, hoof], [0.06, 0.05], points);
        m.oval(hoof[0], 0.22, hoof[2] + 0.02, 0.065, 0.04, 0.075, points);
      }
      // Bolsas de carga colgadas a cada lado del lomo.
      m.oval(s * 0.27, 0.86, -0.1, 0.11, 0.15, 0.19, sack);
      m.rod([s * 0.18, 1.04, -0.1], [s * 0.3, 0.98, -0.1], 0.03, 0.03, leather, 6);
    }
    m.oval(0, 1.04, -0.1, 0.2, 0.06, 0.2, leather);
    m.rod([-0.19, 1.13, -0.12], [0.19, 1.13, -0.12], 0.09, 0.09, bedroll, 10);
  };

  sculptures['riding-horse'] = (m, { trail, spike, eyes, dark, leather, metal }) => {
    m.figureScale(1.16);
    const coat = '#93583a';
    const shade = '#7a4630';
    const points = '#2c2427';
    const blaze = '#efe4d2';
    const blanket = '#a1303b';
    const iron = metal('#a7b0b2');
    // Caballo bayo al paso, con la mano izquierda alzada, montura y manta roja.
    m.oval(0, 0.95, -0.24, 0.24, 0.25, 0.34, coat);
    m.oval(0, 0.97, 0.08, 0.24, 0.26, 0.34, coat);
    m.oval(0, 1.0, 0.36, 0.21, 0.24, 0.2, coat);
    trail(
      m,
      [
        [0, 1.05, 0.38],
        [0, 1.36, 0.52],
        [0, 1.58, 0.58],
      ],
      [0.18, 0.14, 0.11],
      coat,
    );
    m.oval(0, 1.61, 0.63, 0.12, 0.13, 0.16, coat);
    m.oval(0, 1.47, 0.84, 0.09, 0.085, 0.17, coat);
    m.oval(0, 1.43, 0.95, 0.075, 0.065, 0.07, points);
    m.oval(0, 1.58, 0.75, 0.035, 0.08, 0.12, blaze);
    eyes(m, 0, 1.64, 0.7, 0.105, 0.03, dark);
    for (const s of [-1, 1]) spike(m, [s * 0.07, 1.71, 0.58], [s * 0.1, 1.85, 0.53], 0.04, shade);
    // Crin y cola negras.
    trail(
      m,
      [
        [0, 1.74, 0.56],
        [0.04, 1.6, 0.47],
        [0.06, 1.44, 0.38],
        [0.06, 1.28, 0.28],
        [0.04, 1.16, 0.16],
      ],
      [0.05, 0.065, 0.068, 0.06, 0.035],
      points,
    );
    trail(
      m,
      [
        [0, 1.08, -0.54],
        [-0.03, 0.96, -0.68],
        [-0.07, 0.74, -0.74],
        [-0.1, 0.5, -0.72],
      ],
      [0.08, 0.075, 0.06, 0.025],
      points,
    );
    // Patas con medias negras; la mano izquierda doblada en el aire.
    for (const s of [-1, 1]) {
      m.oval(s * 0.15, 0.9, -0.36, 0.12, 0.2, 0.18, coat);
      const lifted = s < 0;
      const frontKnee = lifted ? [s * 0.16, 0.66, 0.54] : [s * 0.16, 0.56, 0.38];
      const frontHoof = lifted ? [s * 0.16, 0.46, 0.46] : [s * 0.16, 0.25, 0.4];
      trail(m, [[s * 0.15, 0.9, 0.36], frontKnee], [0.1, 0.07], coat);
      trail(m, [frontKnee, frontHoof], [0.065, 0.055], points);
      m.oval(frontHoof[0], frontHoof[1] - 0.02, frontHoof[2] + (lifted ? -0.02 : 0.03), 0.07, 0.045, 0.08, dark);
      const hock = [s * 0.17, 0.55, -0.5 + (s > 0 ? 0.04 : -0.02)];
      const hoof = [s * 0.16, 0.25, -0.42 + (s > 0 ? 0.1 : -0.04)];
      trail(m, [[s * 0.16, 0.86, -0.36], hock], [0.1, 0.07], coat);
      trail(m, [hock, hoof], [0.065, 0.055], points);
      m.oval(hoof[0], 0.23, hoof[2] + 0.03, 0.07, 0.045, 0.08, dark);
      // Manta, estribo y rienda.
      m.membrane([s * 0.2, 1.2, 0.16], [s * 0.255, 0.9, 0.12], [s * 0.255, 0.92, -0.32], blanket);
      m.membrane([s * 0.2, 1.2, 0.16], [s * 0.255, 0.92, -0.32], [s * 0.2, 1.2, -0.3], blanket);
      m.rod([s * 0.2, 1.18, -0.04], [s * 0.27, 0.86, -0.02], 0.022, 0.02, leather, 6);
      m.oval(s * 0.27, 0.83, -0.02, 0.04, 0.035, 0.05, iron);
      trail(
        m,
        [
          [s * 0.09, 1.42, 0.92],
          [s * 0.17, 1.3, 0.6],
          [s * 0.12, 1.3, 0.22],
        ],
        [0.018, 0.02, 0.018],
        leather,
      );
    }
    m.oval(0, 1.2, -0.06, 0.2, 0.07, 0.22, leather);
    m.oval(0, 1.27, 0.12, 0.08, 0.06, 0.05, leather);
    m.oval(0, 1.29, -0.24, 0.15, 0.08, 0.05, leather);
  };

  sculptures.jackal = (m, { trail, spike, eyes, dark }) => {
    const tan = '#c68e52';
    const saddle = '#4c4440';
    const silver = '#8f8984';
    const cream = '#ead6ad';
    // Cánido delgado y alerta, con la montura oscura en el lomo y orejas enormes.
    m.oval(0, 0.74, -0.06, 0.15, 0.16, 0.34, tan);
    m.oval(0, 0.76, 0.24, 0.15, 0.18, 0.16, tan);
    m.oval(0, 0.68, 0.2, 0.11, 0.12, 0.12, cream);
    m.oval(0, 0.84, -0.08, 0.15, 0.08, 0.3, saddle);
    m.oval(0, 0.86, 0.0, 0.1, 0.05, 0.2, silver);
    trail(
      m,
      [
        [0, 0.8, 0.28],
        [0, 0.96, 0.42],
      ],
      [0.12, 0.1],
      tan,
    );
    m.oval(0, 1.0, 0.46, 0.115, 0.105, 0.115, tan);
    trail(
      m,
      [
        [0, 0.98, 0.54],
        [0, 0.93, 0.72],
      ],
      [0.065, 0.035],
      tan,
    );
    m.oval(0, 0.93, 0.74, 0.03, 0.028, 0.025, dark);
    m.oval(0, 0.93, 0.6, 0.05, 0.04, 0.09, cream);
    eyes(m, 0, 1.04, 0.54, 0.055, 0.022, dark);
    for (const s of [-1, 1]) {
      spike(m, [s * 0.07, 1.07, 0.44], [s * 0.13, 1.3, 0.4], 0.06, saddle);
      const lead = s < 0 ? 0.1 : -0.04;
      leg(
        m,
        trail,
        [
          [s * 0.1, 0.68, 0.24],
          [s * 0.11, 0.45, 0.26 + lead * 0.5],
          [s * 0.11, 0.24, 0.27 + lead],
        ],
        [0.065, 0.045, 0.038],
        tan,
        [0.045, 0.22, 0.03],
      );
      m.oval(s * 0.11, 0.7, -0.3, 0.09, 0.13, 0.13, tan);
      const hind = s > 0 ? 0.08 : -0.04;
      leg(
        m,
        trail,
        [
          [s * 0.11, 0.68, -0.3],
          [s * 0.12, 0.45, -0.42 + hind * 0.3],
          [s * 0.11, 0.24, -0.34 + hind],
        ],
        [0.07, 0.045, 0.038],
        tan,
        [0.045, 0.22, 0.03],
      );
    }
    trail(
      m,
      [
        [0, 0.78, -0.38],
        [0, 0.64, -0.54],
        [0.03, 0.46, -0.6],
      ],
      [0.06, 0.075, 0.05],
      tan,
    );
    m.oval(0.035, 0.42, -0.6, 0.05, 0.06, 0.05, dark);
  };

  sculptures.weasel = (m, { trail, eyes, dark }) => {
    const brown = '#8d5a36';
    const cream = '#eedcb4';
    // Cuerpo largo y flexible que se alza en la mitad delantera para mirar.
    m.oval(0, 0.39, -0.24, 0.14, 0.13, 0.24, brown);
    trail(
      m,
      [
        [0, 0.4, -0.1],
        [0, 0.52, 0.1],
        [0, 0.78, 0.2],
      ],
      [0.135, 0.125, 0.105],
      brown,
    );
    trail(
      m,
      [
        [0, 0.42, 0.0],
        [0, 0.54, 0.17],
        [0, 0.78, 0.26],
      ],
      [0.085, 0.09, 0.08],
      cream,
    );
    m.oval(0, 0.92, 0.28, 0.115, 0.105, 0.13, brown);
    m.oval(0, 0.88, 0.4, 0.065, 0.055, 0.075, cream);
    m.oval(0, 0.89, 0.47, 0.025, 0.022, 0.02, dark);
    eyes(m, 0, 0.95, 0.36, 0.05, 0.02, dark);
    for (const s of [-1, 1]) {
      m.oval(s * 0.075, 1.0, 0.24, 0.04, 0.04, 0.025, brown);
      trail(
        m,
        [
          [s * 0.06, 0.74, 0.28],
          [s * 0.07, 0.62, 0.36],
        ],
        [0.035, 0.03],
        cream,
      );
      m.oval(s * 0.09, 0.32, -0.24, 0.07, 0.1, 0.11, brown);
      m.oval(s * 0.1, 0.22, -0.16, 0.045, 0.03, 0.07, brown);
      m.oval(s * 0.07, 0.23, 0.14, 0.04, 0.03, 0.06, brown);
    }
    trail(
      m,
      [
        [0, 0.38, -0.44],
        [0.1, 0.3, -0.6],
        [0.24, 0.27, -0.68],
      ],
      [0.065, 0.06, 0.05],
      brown,
    );
    m.oval(0.27, 0.27, -0.69, 0.055, 0.05, 0.065, '#2e2523');
  };
})(globalThis);
