/* Esculturas de PNJ aliados para la sesión de piratas (lote 3): Dama Isolde y Capitana Mira. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  // Botas y piernas erguidas con paso firme sobre la peana.
  function boots(m, trail, legs, bootColor, { stance, forward, back, thighR = 0.105, bootR = 0.088, cuff = true }) {
    for (const s of sides) {
      const z = s < 0 ? forward : back;
      const hip = [s * (stance * 0.72), 1.0, -0.02];
      const knee = [s * stance, 0.61, z + (s < 0 ? 0.06 : 0.02)];
      const ankle = [s * (stance + 0.02), 0.27, z];
      trail(m, [hip, knee], [thighR, thighR * 0.86], legs);
      trail(m, [knee, ankle], [bootR, bootR * 0.84], bootColor);
      if (cuff) m.oval(knee[0], knee[1] - 0.02, knee[2], bootR * 1.08, 0.075, bootR * 1.08, bootColor);
      m.oval(ankle[0], 0.235, z + 0.065, bootR * 1.08, 0.068, 0.15, bootColor);
    }
  }

  // Rostro estilizado despejado hacia arriba para leerse desde la cámara a 55°.
  function headBase(m, y, z, skin, hair) {
    m.rod([0, y - 0.21, z - 0.02], [0, y - 0.06, z], 0.08, 0.075, skin);
    m.oval(0, y, z + 0.015, 0.145, 0.175, 0.15, skin);
    m.oval(0, y - 0.02, z + 0.155, 0.036, 0.045, 0.042, skin);
    // Casquete de pelo retrasado en -z para no tapar la frente desde arriba, cubriendo la nuca atrás.
    m.oval(0, y + 0.085, z - 0.045, 0.156, 0.12, 0.145, hair);
    m.oval(0, y - 0.015, z - 0.06, 0.146, 0.115, 0.105, hair);
    for (const s of sides) m.oval(s * 0.135, y + 0.005, z - 0.03, 0.055, 0.115, 0.095, hair);
  }

  sculptures['npc-elena'] = (m, { trail, metal }) => {
    const cloakBlue = '#365b8a';
    const cream = '#e6dac0';
    const leather = '#6b4530';
    const skin = '#d6a488';
    const hair = '#4a3127';
    const brass = metal('#d4ad5a');

    // Túnica larga color crema abierta al paso, con botas asomando abajo sin atravesar la falda.
    boots(m, trail, leather, leather, {
      stance: 0.14,
      forward: 0.01,
      back: -0.04,
      thighR: 0.065,
      bootR: 0.065,
      cuff: false,
    });
    m.form(
      0,
      0.38,
      0.02,
      [
        [0, 0.265, 0.23],
        [0.32, 0.235, 0.21],
        [0.64, 0.195, 0.165, 0, 0.01],
        [0.92, 0.245, 0.165, 0, 0.02],
        [1.14, 0.245, 0.155, 0, 0.02],
        [1.24, 0.16, 0.115, 0, 0.01],
      ],
      cream,
      10,
    );

    // Capa de viaje azul amplia atrás y cayendo sobre los hombros.
    m.form(
      0,
      0.34,
      -0.14,
      [
        [0, 0.37, 0.15, 0, -0.08],
        [0.44, 0.34, 0.17, 0, -0.04],
        [0.96, 0.31, 0.17, 0, 0.04],
        [1.2, 0.295, 0.16, 0, 0.08],
        [1.29, 0.21, 0.13, 0, 0.1],
      ],
      cloakBlue,
      10,
    );
    for (const s of sides) {
      m.membrane([s * 0.26, 1.56, -0.02], [s * 0.42, 0.42, -0.2], [0, 0.36, -0.34], cloakBlue);
      // Solapas frontales limpias de la capa azul.
      m.rod([s * 0.14, 1.58, 0.08], [s * 0.165, 1.02, 0.165], 0.068, 0.062, cloakBlue, 7);
    }
    // Cuello/esclavina crema alto y nítido sobre el pecho y hombros, con broche dorado.
    m.form(
      0,
      1.56,
      0.01,
      [
        [0, 0.255, 0.185],
        [0.075, 0.22, 0.16],
        [0.13, 0.155, 0.125],
      ],
      cream,
      10,
    );
    m.oval(0, 1.55, 0.19, 0.044, 0.038, 0.024, brass);

    // Cinturón ceñido y empuñadura discreta de espada a la cadera izquierda.
    m.form(
      0,
      1.01,
      0.02,
      [
        [0, 0.21, 0.168],
        [0.075, 0.205, 0.163],
      ],
      leather,
      10,
    );
    m.oval(0, 1.05, 0.188, 0.042, 0.034, 0.02, brass);
    // Vaina discreta hacia atrás y cruz/pomo dorados adelante en el costado izquierdo (-x).
    m.rod([-0.25, 1.01, 0.11], [-0.31, 0.58, -0.26], 0.034, 0.02, leather, 6);
    m.rod([-0.25, 1.01, 0.11], [-0.24, 1.14, 0.24], 0.028, 0.032, brass, 6);
    m.rod([-0.31, 1.02, 0.17], [-0.19, 1.07, 0.15], 0.022, 0.022, brass, 6);
    m.oval(-0.24, 1.16, 0.255, 0.036, 0.036, 0.036, brass);

    // Morral cruzado con tubos de pergamino en la cadera derecha (+x), bien visible de frente y costado.
    m.rod([-0.14, 1.62, 0.09], [0.27, 1.04, 0.11], 0.036, 0.036, leather, 6);
    m.rod([-0.14, 1.62, 0.09], [0.27, 1.04, -0.14], 0.034, 0.034, leather, 6);
    m.oval(0.31, 0.94, 0.03, 0.095, 0.135, 0.125, leather);
    m.oval(0.32, 0.99, 0.04, 0.088, 0.055, 0.115, leather);
    m.oval(0.39, 0.98, 0.04, 0.022, 0.028, 0.028, brass);
    for (const [dx, dz, dy, zTip] of [
      [0.02, -0.04, 0.0, -0.18],
      [0.05, 0.05, 0.05, -0.09],
    ]) {
      const base = [0.31 + dx, 1.03 + dy, 0.03 + dz];
      const tip = [0.42 + dx, 1.28 + dy, zTip];
      m.rod(base, tip, 0.042, 0.042, cream, 7);
      m.oval(...tip, 0.044, 0.044, 0.044, brass);
    }

    // Cabeza erguida con rodete trenzado atrás.
    headBase(m, 1.84, 0.03, skin, hair);
    m.oval(0, 1.86, -0.15, 0.105, 0.105, 0.095, hair);
    m.oval(0, 1.9, -0.12, 0.09, 0.04, 0.08, brass);

    // Brazos en postura serena y elegante (mangas azules, manos visibles sin tapar el morral).
    const lShoulder = [-0.26, 1.53, 0.01];
    const lElbow = [-0.34, 1.26, 0.05];
    const lHand = [-0.24, 1.13, 0.23];
    trail(m, [lShoulder, lElbow, lHand], [0.09, 0.072, 0.06], cloakBlue);
    m.oval(...lShoulder, 0.105, 0.095, 0.105, cloakBlue);
    m.oval(...lHand, 0.062, 0.068, 0.062, skin);

    const rShoulder = [0.26, 1.53, 0.01];
    const rElbow = [0.34, 1.27, 0.08];
    const rHand = [0.23, 1.18, 0.27];
    trail(m, [rShoulder, rElbow, rHand], [0.09, 0.072, 0.06], cloakBlue);
    m.oval(...rShoulder, 0.105, 0.095, 0.105, cloakBlue);
    m.oval(...rHand, 0.062, 0.068, 0.062, skin);
  };

  sculptures['npc-mira'] = (m, { trail, metal }) => {
    const vest = '#78492e';
    const shirt = '#568582';
    const pants = '#3b434e';
    const skin = '#ba8364';
    const hair = '#2d2223';
    const brass = { ...metal('#edd074', 0.68, 0.22), emission: 0.28 };

    // Postura práctica bien plantada, con botas robustas de caña doblada.
    boots(m, trail, pants, vest, { stance: 0.2, forward: 0.1, back: -0.09, thighR: 0.115, bootR: 0.102 });
    for (const s of sides) {
      const z = s < 0 ? 0.1 : -0.09;
      m.oval(s * 0.2, 0.62, z + (s < 0 ? 0.06 : 0.02), 0.122, 0.068, 0.122, vest);
    }

    // Cadera y camisa práctica de río (sin capas ni bufanda roja).
    m.oval(0, 1.0, -0.01, 0.245, 0.16, 0.18, pants);
    m.form(
      0,
      1.01,
      0.01,
      [
        [0, 0.23, 0.168],
        [0.2, 0.235, 0.18],
        [0.46, 0.28, 0.198],
        [0.6, 0.255, 0.178],
        [0.68, 0.165, 0.135],
      ],
      shirt,
      10,
    );

    // Chaleco grueso de cuero con espalda continua y paneles frontales bien separados de la camisa.
    m.form(
      0,
      1.04,
      -0.035,
      [
        [0, 0.24, 0.165],
        [0.2, 0.25, 0.175],
        [0.42, 0.295, 0.19],
        [0.54, 0.245, 0.155],
      ],
      vest,
      10,
    );
    for (const s of sides) {
      m.oval(s * 0.155, 1.31, 0.085, 0.125, 0.25, 0.115, vest);
      m.oval(s * 0.25, 1.52, 0.005, 0.11, 0.09, 0.115, vest);
    }

    // Cinturón grueso y catalejo de latón en el cinto delantero derecho (+x) recortado sobre el pantalón oscuro.
    m.form(
      0,
      1.0,
      0.01,
      [
        [0, 0.255, 0.19],
        [0.08, 0.25, 0.185],
      ],
      vest,
      10,
    );
    m.oval(0, 1.04, 0.208, 0.052, 0.042, 0.024, brass);
    m.rod([0.24, 1.01, 0.15], [0.27, 0.72, 0.29], 0.062, 0.052, brass, 8);
    m.rod([0.258, 0.84, 0.23], [0.282, 0.65, 0.32], 0.048, 0.042, brass, 8);
    m.oval(0.24, 1.01, 0.15, 0.058, 0.05, 0.058, vest);
    // Bolsa marinera chica del otro lado (-x) para equilibrar el cinturón.
    m.oval(-0.26, 0.96, 0.05, 0.068, 0.09, 0.08, vest);

    // Cabeza firme con cuello de camisa visible atrás y pelo recogido en cola baja.
    headBase(m, 1.84, 0.025, skin, hair);
    m.oval(0, 1.84, -0.155, 0.065, 0.055, 0.055, vest);
    trail(
      m,
      [
        [0, 1.82, -0.18],
        [0, 1.66, -0.25],
        [0, 1.48, -0.26],
      ],
      [0.078, 0.07, 0.034],
      hair,
    );

    // Mangas arremangadas y antebrazos descubiertos; una mano en la cintura y la otra abierta/relajada.
    const lShoulder = [-0.29, 1.51, 0.01];
    const lElbow = [-0.43, 1.25, -0.02];
    const lHand = [-0.29, 1.08, 0.13];
    m.rod(lShoulder, [-0.36, 1.38, -0.005], 0.092, 0.082, shirt, 8);
    trail(m, [[-0.36, 1.38, -0.005], lElbow, lHand], [0.076, 0.07, 0.062], skin);
    m.oval(...lHand, 0.068, 0.072, 0.068, skin);

    const rShoulder = [0.29, 1.51, 0.01];
    const rElbow = [0.43, 1.24, 0.04];
    const rHand = [0.42, 1.04, 0.24];
    m.rod(rShoulder, [0.36, 1.38, 0.025], 0.092, 0.082, shirt, 8);
    trail(m, [[0.36, 1.38, 0.025], rElbow, rHand], [0.076, 0.07, 0.062], skin);
    m.oval(...rHand, 0.068, 0.072, 0.068, skin);
  };
})(globalThis);
