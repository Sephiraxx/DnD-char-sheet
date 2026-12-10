/* Esculturas del Manual de Monstruos: plantas y hongos (lote 5). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  // Seta parásita con pie corto, láminas y sombrero acampanado.
  function capMushroom(m, [x, y, z], height, radius, tiltX, tiltZ, stalk, gills, cap) {
    const top = [x + tiltX, y + height, z + tiltZ];
    m.rod([x, y, z], top, radius * 0.36, radius * 0.28, stalk, 8);
    m.oval(top[0], top[1] - radius * 0.04, top[2], radius * 0.9, radius * 0.14, radius * 0.9, gills);
    m.form(
      top[0],
      top[1] - radius * 0.05,
      top[2],
      [
        [0, radius * 0.96, radius * 0.96],
        [radius * 0.2, radius, radius],
        [radius * 0.48, radius * 0.72, radius * 0.72],
        [radius * 0.68, radius * 0.28, radius * 0.28],
        [radius * 0.74, radius * 0.06, radius * 0.06],
      ],
      cap,
      10,
    );
  }

  sculptures['gas-spore'] = (m, { stand, trail, glow }) => {
    const body = '#6f775c';
    const blight = '#99a078';
    const rot = '#332b2f';
    const tendril = '#535844';
    const spore = glow('#cdd66e', 0.48);

    stand(m, 0.84, 0, -0.02);

    // Globo hinchado y enfermizo con cúpula pálida y base oscura.
    m.oval(0, 1.15, 0, 0.48, 0.46, 0.44, body);
    m.oval(0, 1.33, -0.02, 0.39, 0.32, 0.37, blight);
    m.oval(0, 0.89, 0, 0.36, 0.24, 0.34, tendril);

    // Falso ojo central hundido y grieta de boca falsa, sin iris ni dientes.
    m.oval(0, 1.27, 0.37, 0.21, 0.18, 0.09, blight);
    m.oval(0, 1.27, 0.43, 0.14, 0.125, 0.05, rot);
    m.oval(0, 1.27, 0.452, 0.055, 0.05, 0.025, tendril);

    m.oval(0, 0.94, 0.36, 0.22, 0.09, 0.07, rot);
    for (const [x, y, r] of [
      [-0.11, 1.0, 0.055],
      [0.1, 0.99, 0.055],
      [0, 0.87, 0.07],
    ]) {
      m.oval(x, y, 0.4, r, r * 0.65, r * 0.6, blight);
    }

    // Pústulas y ampollas de esporas repartidas por toda la esfera.
    for (const [x, y, z, r, bright] of [
      [-0.34, 1.38, 0.18, 0.12, true],
      [0.36, 1.32, 0.16, 0.11, false],
      [-0.16, 1.54, -0.14, 0.13, false],
      [0.2, 1.52, -0.18, 0.11, true],
      [-0.38, 1.06, -0.22, 0.12, false],
      [0.32, 1.04, -0.28, 0.11, true],
      [0.02, 1.36, -0.39, 0.12, false],
      [-0.08, 1.6, 0.12, 0.1, true],
    ]) {
      m.oval(x, y, z, r, r * 0.85, r, blight);
      if (bright) m.oval(x * 1.05, y + 0.03, z * 1.05, r * 0.58, r * 0.5, r * 0.58, spore);
    }

    // Ocho zarcillos marchitos repartidos alrededor de la cúpula, dejando despejado el falso ojo frontal.
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      const front = cz > 0.5 ? 0.12 : 0;
      const root = [cx * 0.31, 1.5 + front * 0.5, cz * 0.27];
      const arch = [cx * (0.56 + (i % 2) * 0.06), 1.72 + front + (i % 3) * 0.05, cz * 0.44];
      const tip = [cx * (0.72 + (i % 2) * 0.06), 1.48 + front + ((i + 1) % 3) * 0.07, cz * 0.58];
      trail(m, [root, arch, tip], [0.068, 0.052, 0.038], tendril);
      m.oval(...tip, 0.072, 0.082, 0.072, i % 2 ? spore : blight);
    }

    // Raicillas colgantes bajo el cuerpo.
    for (const [x, z, drop] of [
      [-0.18, 0.14, 0.54],
      [0.2, 0.1, 0.58],
      [-0.04, -0.2, 0.52],
    ]) {
      trail(
        m,
        [
          [x, 0.78, z],
          [x * 1.25, 0.66, z * 1.25],
          [x * 1.1, drop, z * 1.15],
        ],
        [0.052, 0.038, 0.02],
        tendril,
      );
    }
  };

  sculptures['twig-blight'] = (m, { trail, spike, eyes, glow }) => {
    const bark = '#78563f';
    const wood = '#b89468';
    const hollow = '#2a201e';
    const thorn = '#924030';
    const eye = glow('#e0683c', 0.55);

    // Tronco delgado y retorcido, inclinado hacia adelante al acecho.
    m.form(
      0,
      0.72,
      -0.08,
      [
        [0, 0.14, 0.12],
        [0.24, 0.16, 0.13, 0, 0.04],
        [0.48, 0.2, 0.15, 0, 0.1],
        [0.64, 0.15, 0.12, 0, 0.14],
      ],
      bark,
      8,
    );
    for (const [x0, z0, x1, z1] of [
      [-0.1, 0.06, -0.06, 0.2],
      [0.11, 0.06, 0.07, 0.2],
      [0, -0.1, 0.02, 0.0],
    ]) {
      m.rod([x0, 0.76, z0], [x1, 1.32, z1], 0.048, 0.036, wood, 6);
    }

    // Cabeza de ramas secas más alta y despejada con ojos encendidos y cornamenta espinosa.
    m.oval(0, 1.5, 0.2, 0.19, 0.18, 0.19, bark);
    m.oval(0, 1.38, 0.27, 0.13, 0.065, 0.13, wood);
    m.oval(0, 1.42, 0.34, 0.11, 0.05, 0.05, hollow);
    eyes(m, 0, 1.53, 0.37, 0.08, 0.044, eye);

    // Espinas y ramas secas sin hojas brotando de espalda, hombros y cabeza.
    for (const [a, b, r, mat] of [
      [[-0.09, 1.6, 0.14], [-0.32, 2.0, 0.0], 0.076, wood],
      [[0.1, 1.6, 0.14], [0.34, 2.02, -0.02], 0.076, wood],
      [[0, 1.58, 0.08], [0.02, 1.98, -0.2], 0.078, bark],
      [[-0.14, 1.34, -0.04], [-0.42, 1.78, -0.26], 0.078, thorn],
      [[0.16, 1.32, -0.04], [0.44, 1.76, -0.28], 0.078, thorn],
      [[0, 1.12, -0.08], [-0.04, 1.44, -0.44], 0.072, wood],
    ]) {
      spike(m, a, b, r, mat);
    }

    for (const s of sides) {
      // Piernas nudosas con raíces como garras.
      const z = s < 0 ? 0.15 : -0.11;
      const knee = [s * 0.21, 0.5, z + 0.08];
      const ankle = [s * 0.24, 0.24, z];
      trail(m, [[s * 0.12, 0.78, -0.06], knee, ankle], [0.1, 0.08, 0.068], bark);
      for (const toe of [-1, 0, 1]) {
        spike(m, ankle, [ankle[0] + toe * 0.12, 0.2, ankle[2] + 0.16 - Math.abs(toe) * 0.04], 0.055, wood);
      }

      // Brazos largos y abiertos con garras de ramitas afiladas.
      const shoulder = [s * 0.24, 1.28, 0.05];
      const elbow = s < 0 ? [-0.5, 1.04, 0.14] : [0.52, 1.36, 0.12];
      const hand = s < 0 ? [-0.6, 0.96, 0.38] : [0.62, 1.44, 0.36];
      trail(m, [shoulder, elbow, hand], [0.09, 0.072, 0.062], bark);
      spike(m, elbow, [elbow[0] + s * 0.16, elbow[1] + 0.22, elbow[2] - 0.12], 0.06, thorn);
      for (const f of [-1, 0, 1]) {
        spike(
          m,
          hand,
          [hand[0] + s * 0.12 + f * 0.05, hand[1] - 0.04 + f * 0.08, hand[2] + 0.2 - Math.abs(f) * 0.04],
          0.05,
          f === 0 ? thorn : wood,
        );
      }
    }
  };

  sculptures['vine-blight'] = (m, { trail, spike, eyes, glow }) => {
    const vine = '#3e5c34';
    const coil = '#6a8e47';
    const wood = '#5c4330';
    const hollow = '#22261e';
    const eye = glow('#cfe663', 0.65);

    // Núcleo leñoso envuelto en gruesas espirales de enredaderas.
    m.form(
      0,
      0.86,
      -0.02,
      [
        [0, 0.2, 0.16],
        [0.24, 0.22, 0.18],
        [0.54, 0.3, 0.22],
        [0.72, 0.24, 0.18],
      ],
      wood,
      10,
    );
    for (const [y, r, mat] of [
      [0.94, 0.24, vine],
      [1.14, 0.27, coil],
      [1.36, 0.32, vine],
      [1.5, 0.28, coil],
    ]) {
      m.oval(0, y, 0.0, r, 0.1, r * 0.78, mat);
    }

    // Capucha tejida de lianas sobre rostro hueco con ojos verdosos.
    m.oval(0, 1.72, 0.05, 0.22, 0.23, 0.22, vine);
    m.oval(0, 1.84, -0.02, 0.2, 0.13, 0.2, coil);
    m.oval(0, 1.7, 0.21, 0.14, 0.14, 0.07, hollow);
    eyes(m, 0, 1.73, 0.27, 0.065, 0.038, eye);

    // Zarcillos gruesos que cruzan la espalda y caen como cola de raíces.
    trail(
      m,
      [
        [-0.24, 1.56, -0.12],
        [0, 1.38, -0.24],
        [0.26, 1.18, -0.18],
        [0.14, 0.88, -0.24],
      ],
      [0.085, 0.08, 0.07, 0.055],
      coil,
    );

    for (const s of sides) {
      // Piernas de enredaderas entrelazadas y pies enraizados.
      const z = s < 0 ? 0.15 : -0.11;
      const knee = [s * 0.22, 0.56, z + 0.06];
      const foot = [s * 0.26, 0.25, z];
      trail(m, [[s * 0.14, 0.9, -0.02], knee, foot], [0.14, 0.115, 0.095], vine);
      m.oval(...knee, 0.12, 0.11, 0.12, coil);
      m.oval(foot[0], 0.24, z + 0.08, 0.13, 0.075, 0.16, wood);

      // Brazos anchos y látigos de enredadera que cuelgan hasta cerca del suelo.
      const shoulder = [s * 0.32, 1.48, 0.0];
      const elbow = [s * 0.48, s > 0 ? 1.32 : 1.18, 0.12];
      const hand = s > 0 ? [0.54, 1.44, 0.36] : [-0.52, 1.08, 0.34];
      trail(m, [shoulder, elbow, hand], [0.125, 0.095, 0.08], vine);
      m.oval(...shoulder, 0.16, 0.14, 0.15, coil);
      m.oval(...hand, 0.09, 0.09, 0.09, wood);

      // Látigo rastrero desde cada muñeca.
      const whip =
        s > 0
          ? [hand, [0.68, 1.14, 0.52], [0.76, 0.72, 0.56], [0.64, 0.36, 0.66]]
          : [hand, [-0.66, 0.82, 0.48], [-0.74, 0.48, 0.36], [-0.58, 0.28, 0.54]];
      trail(m, whip, [0.068, 0.06, 0.048, 0.032], coil);
      m.oval(...whip[1], 0.065, 0.055, 0.065, eye);
      spike(m, [s * 0.18, 1.84, -0.08], [s * 0.36, 2.02 + s * 0.06, -0.24], 0.07, coil);
    }
  };

  sculptures['needle-blight'] = (m, { trail, spike, eyes, glow }) => {
    const bark = '#635044';
    const spruce = '#365b45';
    const pine = '#668f5d';
    const needle = '#c4b47e';
    const hollow = '#252120';
    const eye = glow('#e8d46b', 0.65);

    // Cuerpo enjuto y encorvado de pino reseco.
    m.form(
      0,
      0.9,
      -0.06,
      [
        [0, 0.18, 0.14],
        [0.24, 0.19, 0.16, 0, 0.04],
        [0.52, 0.26, 0.19, 0, 0.12],
        [0.7, 0.2, 0.16, 0, 0.16],
      ],
      bark,
      10,
    );
    m.oval(0, 1.38, 0.14, 0.22, 0.22, 0.16, spruce);
    m.oval(0, 1.54, -0.02, 0.24, 0.18, 0.2, pine);

    // Cabeza angulosa echada hacia adelante, con hendidura oscura y ojos brillantes.
    m.oval(0, 1.72, 0.2, 0.16, 0.17, 0.18, bark);
    m.oval(0, 1.68, 0.33, 0.11, 0.09, 0.06, hollow);
    eyes(m, 0, 1.74, 0.37, 0.068, 0.036, eye);

    // Abanico de agujas largas en cabeza, espalda y hombros (silueta de puercoespín vegetal).
    for (const [base, tip, r, mat] of [
      [[0, 1.82, 0.14], [0, 2.26, -0.04], 0.072, needle],
      [[-0.08, 1.8, 0.12], [-0.26, 2.2, -0.06], 0.065, pine],
      [[0.08, 1.8, 0.12], [0.26, 2.2, -0.06], 0.065, pine],
      [[-0.12, 1.62, -0.08], [-0.34, 2.02, -0.34], 0.075, needle],
      [[0.12, 1.62, -0.08], [0.34, 2.02, -0.34], 0.075, needle],
      [[0, 1.46, -0.14], [0, 1.82, -0.5], 0.08, spruce],
      [[-0.14, 1.24, -0.12], [-0.36, 1.48, -0.46], 0.07, pine],
      [[0.14, 1.24, -0.12], [0.36, 1.48, -0.46], 0.07, pine],
      [[0, 1.06, -0.14], [0, 1.22, -0.48], 0.065, needle],
    ]) {
      spike(m, base, tip, r, mat);
    }

    for (const s of sides) {
      const z = s < 0 ? 0.15 : -0.11;
      const knee = [s * 0.18, 0.56, z + 0.06];
      const foot = [s * 0.22, 0.24, z];
      trail(m, [[s * 0.12, 0.92, -0.04], knee, foot], [0.115, 0.09, 0.075], bark);
      for (const toe of [-1, 1]) {
        spike(m, foot, [foot[0] + toe * 0.08, 0.21, foot[2] + 0.15], 0.045, needle);
      }

      // Brazos alzados cargados de dardos de pino en los antebrazos.
      const shoulder = [s * 0.28, 1.5, 0.04];
      const elbow = [s * 0.44, 1.26, 0.16];
      const hand = [s * 0.48, s > 0 ? 1.4 : 1.24, 0.4];
      trail(m, [shoulder, elbow, hand], [0.1, 0.08, 0.07], bark);
      m.oval(...shoulder, 0.13, 0.11, 0.12, pine);
      for (const [t, dy, dz] of [
        [0.45, 0.18, 0.16],
        [0.75, 0.12, 0.22],
        [0.95, -0.02, 0.26],
      ]) {
        const root = mix(elbow, hand, t);
        spike(m, root, [root[0] + s * 0.12, root[1] + dy, root[2] + dz], 0.052, needle);
      }
    }
  };

  sculptures['myconid-sprout'] = (m, { trail, glow }) => {
    const stalk = '#ded3be';
    const cap = '#5c69ab';
    const spots = '#a7c6dc';
    const gills = '#3b344d';
    const spore = glow('#8ce8d0', 0.72);

    // Tallo macizo y cuello esponjoso bajo el sombrero.
    m.form(
      0,
      0.62,
      -0.02,
      [
        [0, 0.22, 0.18],
        [0.24, 0.23, 0.2],
        [0.5, 0.26, 0.22],
        [0.74, 0.21, 0.19],
      ],
      stalk,
      10,
    );
    m.oval(0, 1.24, 0.04, 0.25, 0.075, 0.22, spots);

    // Rostro despejado y adelantado bajo el sombrero para que se vea desde arriba.
    m.oval(0, 1.42, 0.14, 0.22, 0.21, 0.21, stalk);
    for (const s of sides) {
      m.oval(s * 0.095, 1.43, 0.32, 0.06, 0.065, 0.036, gills);
      m.oval(s * 0.095, 1.43, 0.348, 0.028, 0.03, 0.016, spore);

      // Piernas de hongo firmes y pies anchos.
      const z = s < 0 ? 0.14 : -0.11;
      const foot = [s * 0.21, 0.25, z];
      trail(m, [[s * 0.13, 0.7, -0.02], [s * 0.19, 0.44, z + 0.02], foot], [0.135, 0.11, 0.095], stalk);
      m.oval(foot[0], 0.23, z + 0.06, 0.135, 0.07, 0.15, gills);

      // Brazos: izquierdo equilibrando, derecho alzado liberando esporas de comunicación.
      const shoulder = [s * 0.24, 1.16, 0.0];
      const elbow = s > 0 ? [0.42, 1.06, 0.14] : [-0.4, 0.94, 0.06];
      const hand = s > 0 ? [0.46, 1.26, 0.36] : [-0.44, 0.74, 0.2];
      trail(m, [shoulder, elbow, hand], [0.13, 0.095, 0.08], stalk);
      m.oval(...hand, 0.095, 0.09, 0.095, stalk);
    }

    // Sombrero acampanado índigo echado hacia atrás para dejar ver la cara desde 55°.
    m.oval(0, 1.62, -0.12, 0.46, 0.1, 0.38, gills);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      m.rod(
        [0.16 * Math.cos(a), 1.57, -0.12 + 0.14 * Math.sin(a)],
        [0.42 * Math.cos(a), 1.6, -0.12 + 0.35 * Math.sin(a)],
        0.02,
        0.02,
        stalk,
        5,
      );
    }
    m.form(
      0,
      1.61,
      -0.13,
      [
        [0, 0.48, 0.39],
        [0.09, 0.5, 0.41],
        [0.24, 0.4, 0.34, 0, -0.04],
        [0.39, 0.24, 0.21, 0, -0.07],
        [0.48, 0.08, 0.08, 0, -0.09],
      ],
      cap,
      14,
      true,
    );
    for (const [x, y, z, r] of [
      [-0.24, 1.88, -0.02, 0.095],
      [0.24, 1.86, -0.06, 0.085],
      [-0.04, 2.02, -0.18, 0.09],
      [0.14, 1.94, -0.34, 0.08],
      [-0.26, 1.82, -0.36, 0.085],
      [0.02, 1.76, -0.48, 0.075],
    ]) {
      m.oval(x, y, z, r, r * 0.55, r, spots);
    }

    // Pequeñas setas de repisa en el hombro izquierdo y nube de esporas en la mano derecha.
    capMushroom(m, [-0.24, 1.18, -0.14], 0.14, 0.16, -0.06, -0.04, stalk, gills, cap);
    for (const [x, y, z, r] of [
      [0.54, 1.44, 0.4, 0.078],
      [0.66, 1.56, 0.32, 0.056],
      [0.48, 1.6, 0.46, 0.045],
    ]) {
      m.oval(x, y, z, r, r, r, spore);
    }
  };

  sculptures['quaggoth-spore-servant'] = (m, { trail, spike, eyes, glow }) => {
    const fur = '#b9bec6';
    const shade = '#7d838e';
    const claw = '#332e38';
    const cap = '#8a4378';
    const gills = '#d49ec2';
    const spore = glow('#9be8ad', 0.68);

    // Torso ancho y encorvado de bruto subterráneo cubierto de pelaje claro.
    m.oval(0, 0.9, -0.1, 0.34, 0.28, 0.28, shade);
    m.form(
      0,
      0.86,
      -0.12,
      [
        [0, 0.3, 0.24],
        [0.24, 0.35, 0.28, 0, 0.05],
        [0.5, 0.44, 0.32, 0, 0.15],
        [0.68, 0.36, 0.27, 0, 0.22],
      ],
      fur,
      10,
    );
    m.oval(0, 1.24, 0.14, 0.28, 0.24, 0.18, shade);

    // Cabeza simiesca hundida entre los hombros, mandíbula caída y ojos de esporas bien visibles.
    m.oval(0, 1.6, 0.25, 0.21, 0.2, 0.2, fur);
    m.oval(0, 1.48, 0.36, 0.17, 0.1, 0.13, shade);
    m.oval(0, 1.49, 0.43, 0.12, 0.05, 0.055, claw);
    eyes(m, 0, 1.63, 0.43, 0.092, 0.054, claw);
    eyes(m, 0, 1.63, 0.462, 0.092, 0.032, spore);

    for (const s of sides) {
      // Piernas cortas, arqueadas y patas anchas con garras.
      const z = s < 0 ? 0.16 : -0.14;
      const knee = [s * 0.3, 0.56, z + 0.08];
      const foot = [s * 0.34, 0.26, z];
      trail(m, [[s * 0.2, 0.9, -0.08], knee, foot], [0.17, 0.14, 0.12], shade);
      m.oval(foot[0], 0.24, z + 0.09, 0.15, 0.08, 0.18, fur);
      for (const dx of [-0.07, 0, 0.07]) {
        spike(m, [foot[0] + dx, 0.25, z + 0.22], [foot[0] + dx, 0.2, z + 0.33], 0.032, claw);
      }

      // Brazos pesados de simio hasta casi el suelo con zarpas negras.
      const shoulder = [s * 0.42, 1.46, 0.08];
      const elbow = [s * 0.56, s > 0 ? 1.18 : 1.04, 0.12];
      const hand = s > 0 ? [0.54, 0.98, 0.44] : [-0.56, 0.72, 0.38];
      trail(m, [shoulder, elbow, hand], [0.17, 0.13, 0.12], fur);
      m.oval(...shoulder, 0.21, 0.19, 0.2, fur);
      m.oval(...hand, 0.13, 0.12, 0.13, shade);
      for (const dx of [-0.06, 0, 0.06]) {
        spike(
          m,
          [hand[0] + dx, hand[1] - 0.04, hand[2] + 0.08],
          [hand[0] + dx * 1.2, hand[1] - 0.18, hand[2] + 0.2],
          0.036,
          claw,
        );
      }
    }

    // Mechones de pelo blanco en el lomo.
    for (const [x, y, z] of [
      [-0.18, 1.54, -0.18],
      [0.2, 1.5, -0.16],
      [0, 1.34, -0.26],
    ]) {
      spike(m, [x, y, z], [x * 1.3, y + 0.18, z - 0.18], 0.09, fur);
    }

    // Infección fúngica: setas magenta brotando del hombro, la espalda y la cabeza.
    capMushroom(m, [-0.36, 1.6, 0.02], 0.22, 0.24, -0.06, 0.02, gills, gills, cap);
    capMushroom(m, [-0.14, 1.62, -0.16], 0.26, 0.2, -0.02, -0.06, gills, gills, cap);
    capMushroom(m, [0.14, 1.72, 0.18], 0.14, 0.14, 0.06, 0.04, gills, gills, cap);

    // Pústulas bioluminiscentes de esporas en hombro y espalda.
    for (const [x, y, z, r] of [
      [-0.22, 1.5, 0.2, 0.055],
      [0.28, 1.48, -0.18, 0.068],
      [-0.24, 1.28, -0.28, 0.062],
      [0.12, 1.18, -0.32, 0.052],
    ]) {
      m.oval(x, y, z, r, r * 0.85, r, spore);
    }
  };
})(globalThis);
