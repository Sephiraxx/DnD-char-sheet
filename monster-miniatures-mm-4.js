/* Esculturas del Manual de Monstruos (lote 4): modrones y espantapájaros. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  // Bloque ochavado de cantos romos para los cuerpos geométricos de los modrones.
  function block(m, [x, y, z], [w, h, d], color, turn = 0, pitch = 0) {
    m.offset(x, y, z, 1, turn, pitch);
    m.form(
      0,
      0,
      0,
      [
        [-h, w * 0.82, d * 0.82],
        [-h * 0.72, w, d],
        [h * 0.72, w, d],
        [h, w * 0.82, d * 0.82],
      ],
      color,
      8,
    );
    m.offset(0, 0, 0);
  }

  // Ojo mecánico con aro metálico, esclerótica luminosa y pupila oscura centrada.
  function modronEye(m, [x, y, z], [nx, ny, nz], radius, bezel, sclera, pupil) {
    const back = [x - nx * radius * 0.25, y - ny * radius * 0.25, z - nz * radius * 0.25];
    const rim = [x + nx * radius * 0.22, y + ny * radius * 0.22, z + nz * radius * 0.22];
    m.rod(back, rim, radius * 1.24, radius * 1.16, bezel, 12);
    m.oval(x + nx * radius * 0.18, y + ny * radius * 0.18, z + nz * radius * 0.18, radius, radius, radius, sclera);
    m.oval(
      x + nx * radius * 0.82,
      y + ny * radius * 0.82,
      z + nz * radius * 0.82,
      radius * 0.44,
      radius * 0.44,
      radius * 0.44,
      pupil,
    );
  }

  // Boca enrejada mecánica alineada a una cara horizontal del modrón.
  function grilleMouth(m, [x, y, z], [nx, nz], halfW, halfH, frame, dark) {
    const tx = nz;
    const tz = -nx;
    const a = [x - tx * halfW, y, z - tz * halfW];
    const b = [x + tx * halfW, y, z + tz * halfW];
    m.rod(a, b, halfH, halfH, dark, 6);
    for (const s of [-0.6, 0, 0.6]) {
      const px = x + tx * halfW * s + nx * halfH * 0.45;
      const pz = z + tz * halfW * s + nz * halfH * 0.45;
      m.rod([px, y - halfH * 0.95, pz], [px, y + halfH * 0.95, pz], halfH * 0.34, halfH * 0.34, frame, 5);
    }
  }

  // Brazo mecánico articulado con hombrera, codo y pinza de dos dedos.
  function modronArm(m, trail, shoulder, elbow, hand, r, limbMat, jointMat, clawMat, openClaw = true) {
    trail(m, [shoulder, elbow, hand], [r, r * 0.82, r * 0.86], limbMat);
    m.oval(...shoulder, r * 1.65, r * 1.65, r * 1.65, jointMat);
    m.oval(...elbow, r * 1.28, r * 1.28, r * 1.28, jointMat);
    if (!openClaw) {
      m.oval(...hand, r * 1.3, r * 1.3, r * 1.3, clawMat);
      return;
    }
    const dir = hand.map((v, i) => v - elbow[i]);
    const len = Math.hypot(...dir) || 1;
    const [dx, dy, dz] = dir.map(v => v / len);
    const sideX = dz / (Math.hypot(dx, dz) || 1);
    const sideZ = -dx / (Math.hypot(dx, dz) || 1);
    for (const s of sides) {
      const spread = s * r * 1.1;
      const mid = [
        hand[0] + dx * r * 1.2 + sideX * spread,
        hand[1] + dy * r * 1.2,
        hand[2] + dz * r * 1.2 + sideZ * spread,
      ];
      const tip = [
        hand[0] + dx * r * 2.3 + sideX * spread * 0.45,
        hand[1] + dy * r * 2.3,
        hand[2] + dz * r * 2.3 + sideZ * spread * 0.45,
      ];
      trail(m, [hand, mid, tip], [r * 0.72, r * 0.62, r * 0.36], clawMat);
    }
  }

  // Pierna mecánica con rótula y pie plano apoyado en la peana.
  function modronLeg(m, trail, hip, knee, ankle, r, limbMat, jointMat, footMat, footSize) {
    trail(m, [hip, knee, ankle], [r, r * 0.9, r * 0.82], limbMat);
    m.oval(...knee, r * 1.45, r * 1.35, r * 1.45, jointMat);
    const horiz = Math.hypot(ankle[0], ankle[2]) || 1;
    const fx = ankle[0] ? (ankle[0] / horiz) * 0.04 : 0;
    const fz = ankle[2] ? (ankle[2] / horiz) * 0.05 : 0.06;
    m.oval(ankle[0] + fx, 0.235, ankle[2] + fz, footSize[0], footSize[1], footSize[2], footMat);
  }

  // Ala mecánica rígida con ligero quiebre en Z para mantener volumen en vistas de 45°.
  function modronWing(m, side, root, topTip, midTip, lowTip, sparMat, vaneMat) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const r = mirror(root);
    const t = mirror(topTip);
    const mid = mirror([midTip[0], midTip[1], midTip[2] + 0.08]);
    const low = mirror(lowTip);
    m.membrane(r, t, mid, vaneMat);
    m.membrane(r, mid, low, vaneMat);
    m.rod(r, t, 0.044, 0.024, sparMat, 6);
    m.rod(r, mid, 0.034, 0.018, sparMat, 6);
    m.rod(r, low, 0.032, 0.018, sparMat, 6);
  }

  // Tronco prismático de N caras (tetraedro invertido para tridrono, prisma pentagonal para pentadrono).
  function polyFrustum(m, yBot, yTop, rBot, rTop, nSides, angleOffset, bodyMat, ribMat, capMat) {
    const ring = (y, r) =>
      Array.from({ length: nSides }, (_, i) => {
        const a = (i * 2 * Math.PI) / nSides + angleOffset;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      });
    const bot = ring(yBot, rBot);
    const top = ring(yTop, rTop);
    const botCenter = [0, yBot, 0];
    const topCenter = [0, yTop, 0];
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      m.membrane(bot[i], bot[j], top[j], bodyMat);
      m.membrane(bot[i], top[j], top[i], bodyMat);
      m.membrane(topCenter, top[i], top[j], capMat);
      m.membrane(botCenter, bot[j], bot[i], capMat);
      m.rod(bot[i], top[i], 0.042, 0.046, ribMat, 6);
      m.rod(top[i], top[j], 0.04, 0.04, ribMat, 6);
      m.rod(bot[i], bot[j], 0.034, 0.034, ribMat, 6);
    }
  }

  sculptures.monodrone = (m, { stand, trail, metal, glow }) => {
    const copper = metal('#bc7446', 0.68);
    const brass = metal('#d9b466', 0.72);
    const teal = '#3a7f7e';
    const iron = metal('#45505a', 0.55);
    const eye = glow('#f6e6b4', 0.65);

    stand(m, 0.84, 0, -0.02);

    // Cuerpo esférico de cobre con anillo ecuatorial de bronce y cápsulas laterales turquesas.
    m.oval(0, 1.24, 0, 0.41, 0.41, 0.39, copper);
    m.oval(0, 1.24, 0, 0.44, 0.075, 0.42, brass);
    m.oval(0, 1.63, -0.02, 0.14, 0.075, 0.14, brass);
    m.oval(0, 0.85, -0.02, 0.16, 0.075, 0.16, iron);
    for (const s of sides) {
      m.oval(s * 0.39, 1.24, -0.02, 0.1, 0.16, 0.16, teal);
      modronWing(m, s, [0.16, 1.44, -0.3], [0.84, 1.84, -0.5], [0.8, 1.4, -0.54], [0.46, 1.12, -0.44], brass, teal);

      // Piernas delgadas colgando en vuelo.
      const hip = [s * 0.19, 0.88, -0.02];
      const knee = [s * 0.25, 0.63, -0.14];
      const foot = [s * 0.23, 0.4, -0.22];
      trail(m, [hip, knee, foot], [0.06, 0.056, 0.052], iron);
      m.oval(...knee, 0.082, 0.078, 0.082, brass);
      m.oval(foot[0], foot[1] - 0.02, foot[2] + 0.06, 0.075, 0.048, 0.11, teal);
    }

    // Ojo único gigante al frente y rejilla inferior.
    modronEye(m, [0, 1.29, 0.36], [0, 0.2, 1], 0.2, brass, eye, iron);
    m.oval(0, 1.49, 0.36, 0.17, 0.045, 0.07, brass);
    m.oval(0, 1.0, 0.35, 0.085, 0.05, 0.06, iron);

    // Brazos articulados; el derecho empuña una jabalina.
    const rHand = [0.56, 1.26, 0.3];
    const lHand = [-0.52, 1.1, 0.34];
    modronArm(m, trail, [0.41, 1.25, -0.02], [0.58, 1.14, 0.08], rHand, 0.062, iron, brass, brass, false);
    modronArm(m, trail, [-0.41, 1.25, -0.02], [-0.56, 1.16, 0.08], lHand, 0.062, iron, brass, brass, true);
    m.rod([0.52, 0.56, 0.45], [0.64, 2.02, 0.12], 0.032, 0.03, iron, 6);
    m.rod([0.62, 1.88, 0.15], [0.66, 2.22, 0.08], 0.058, 0.005, brass, 6);
  };

  sculptures.duodrone = (m, { trail, metal, glow }) => {
    const steel = metal('#7d8c98', 0.65);
    const copper = metal('#be774a', 0.65);
    const slate = '#3d6376';
    const iron = metal('#384049', 0.55);
    const eye = glow('#ffd37a', 0.72);

    // Prisma rectangular alto (bloque doble vertical) sobre dos piernas firmes.
    block(m, [0, 1.24, -0.02], [0.34, 0.52, 0.23], steel);
    block(m, [0, 1.24, 0.19], [0.27, 0.45, 0.05], slate);
    block(m, [0, 1.24, -0.23], [0.27, 0.45, 0.05], slate);
    block(m, [0, 1.15, -0.02], [0.36, 0.045, 0.25], copper);
    block(m, [0, 1.74, -0.02], [0.27, 0.04, 0.18], slate);

    for (const s of sides) {
      m.rod([s * 0.32, 0.76, 0.19], [s * 0.32, 1.72, 0.19], 0.024, 0.024, copper, 6);
      m.rod([s * 0.32, 0.76, -0.23], [s * 0.32, 1.72, -0.23], 0.024, 0.024, copper, 6);

      // Dos ojos lado a lado en la mitad superior, inclinados ligeramente arriba para la vista de 55°.
      modronEye(m, [s * 0.135, 1.52, 0.24], [0, 0.22, 1], 0.095, copper, eye, iron);

      // Piernas con zancada estable.
      const z = s > 0 ? -0.08 : 0.08;
      modronLeg(
        m,
        trail,
        [s * 0.2, 0.74, -0.02],
        [s * 0.25, 0.5, z + 0.06],
        [s * 0.27, 0.26, z],
        0.072,
        iron,
        copper,
        slate,
        [0.12, 0.058, 0.155],
      );
    }

    // Boca ancha enrejada bajo los ojos.
    grilleMouth(m, [0, 1.27, 0.255], [0, 1], 0.19, 0.052, copper, iron);

    // Brazos articulados; derecha con lanza corta, izquierda con pinza adelantada.
    const rHand = [0.54, 1.28, 0.28];
    const lHand = [-0.52, 1.04, 0.32];
    modronArm(m, trail, [0.38, 1.38, -0.02], [0.56, 1.18, 0.08], rHand, 0.068, iron, copper, copper, false);
    modronArm(m, trail, [-0.38, 1.38, -0.02], [-0.54, 1.12, 0.08], lHand, 0.068, iron, copper, copper, true);
    m.rod([0.52, 0.42, 0.4], [0.58, 2.02, 0.18], 0.034, 0.032, iron, 6);
    m.rod([0.57, 1.92, 0.19], [0.6, 2.26, 0.14], 0.066, 0.005, copper, 6);
  };

  sculptures.tridrone = (m, { trail, metal, glow }) => {
    const verdigris = '#609e8b';
    const gold = metal('#d4a553', 0.72);
    const bronze = metal('#7a5743', 0.6);
    const iron = metal('#3d4650', 0.55);
    const eye = glow('#ffe59c', 0.74);

    // Pirámide invertida de tres caras (cara plana al frente +z, dos caras atrás).
    polyFrustum(m, 0.74, 1.66, 0.22, 0.47, 3, Math.PI / 3, verdigris, gold, verdigris);
    m.oval(0, 0.72, 0, 0.18, 0.11, 0.18, bronze);
    m.oval(0, 1.7, 0, 0.15, 0.075, 0.15, gold);

    // Tres ojos sobresalientes y tres bocas, uno por cada cara del tetraedro.
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3;
      const nx = Math.sin(a);
      const nz = Math.cos(a);
      modronEye(m, [nx * 0.265, 1.37, nz * 0.265], [nx, 0.26, nz], 0.1, gold, eye, iron);
      grilleMouth(m, [nx * 0.185, 1.07, nz * 0.185], [nx, nz], 0.115, 0.038, gold, iron);
    }

    // Tres patas en trípode (dos delante a ±60°, una atrás a 180°) y tres brazos en los cantos.
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + Math.PI / 3;
      const sx = Math.sin(a);
      const sz = Math.cos(a);
      modronLeg(
        m,
        trail,
        [sx * 0.16, 0.72, sz * 0.16],
        [sx * 0.34, 0.5, sz * 0.34],
        [sx * 0.42, 0.25, sz * 0.42],
        0.065,
        iron,
        gold,
        verdigris,
        [0.1, 0.055, 0.12],
      );

      const shoulder = [sx * 0.43, 1.48, sz * 0.43];
      const elbow = [sx * 0.64, 1.24, sz * 0.64];
      const hand = [sx * 0.56 + sz * 0.14, 1.34, sz * 0.56 - sx * 0.14];
      modronArm(m, trail, shoulder, elbow, hand, 0.062, iron, gold, bronze, i !== 0);
      if (i === 0) {
        // Jabalina alzada en el brazo delantero derecho.
        m.rod([hand[0] - 0.04, 0.56, hand[2] + 0.08], [hand[0] + 0.06, 2.08, hand[2] - 0.06], 0.03, 0.028, iron, 6);
        m.rod([hand[0] + 0.04, 1.94, hand[2] - 0.04], [hand[0] + 0.08, 2.26, hand[2] - 0.09], 0.055, 0.005, gold, 6);
      }
    }
  };

  sculptures.quadrone = (m, { trail, metal, glow }) => {
    const cobalt = '#3a6299';
    const gold = metal('#d4a652', 0.72);
    const copper = metal('#a65f44', 0.62);
    const iron = metal('#3d4652', 0.55);
    const eye = glow('#b9f3ff', 0.75);

    // Cubo exacto de cuatro caras planas azul cobalto con marco dorado en las aristas.
    m.offset(0, 0, -0.02);
    polyFrustum(m, 0.9, 1.56, 0.46, 0.46, 4, Math.PI / 4, cobalt, gold, cobalt);
    m.offset(0, 0, 0);

    for (const s of sides) {
      // Dos ojos brillantes al frente y boca ancha enrejada.
      modronEye(m, [s * 0.14, 1.37, 0.34], [0, 0.22, 1], 0.092, gold, eye, iron);

      // Alas mecánicas grandes en la espalda.
      modronWing(m, s, [0.18, 1.48, -0.32], [1.02, 1.98, -0.46], [0.94, 1.44, -0.52], [0.54, 1.0, -0.42], gold, copper);

      // Piernas firmes.
      const z = s > 0 ? -0.1 : 0.08;
      modronLeg(
        m,
        trail,
        [s * 0.21, 0.88, -0.02],
        [s * 0.27, 0.56, z + 0.08],
        [s * 0.28, 0.26, z],
        0.072,
        iron,
        gold,
        cobalt,
        [0.125, 0.058, 0.16],
      );

      // Par de brazos inferiores con pinzas.
      modronArm(
        m,
        trail,
        [s * 0.36, 1.02, 0.04],
        [s * 0.54, 0.84, 0.16],
        [s * 0.52, 0.78, 0.38],
        0.06,
        iron,
        gold,
        gold,
        true,
      );
    }

    grilleMouth(m, [0, 1.1, 0.34], [0, 1], 0.18, 0.046, gold, iron);

    // Par de brazos superiores: arco corto en la mano derecha y flecha lista en la izquierda.
    const bowHand = [0.64, 1.48, 0.3];
    const arrowHand = [-0.6, 1.52, 0.28];
    modronArm(m, trail, [0.36, 1.48, -0.02], [0.6, 1.54, 0.1], bowHand, 0.062, iron, gold, gold, false);
    modronArm(m, trail, [-0.36, 1.48, -0.02], [-0.58, 1.52, 0.08], arrowHand, 0.062, iron, gold, gold, false);
    trail(
      m,
      [[0.54, 1.12, 0.24], [0.64, 1.28, 0.3], bowHand, [0.64, 1.72, 0.3], [0.54, 1.9, 0.24]],
      [0.026, 0.036, 0.042, 0.036, 0.026],
      gold,
    );
    m.rod([0.54, 1.12, 0.24], [0.54, 1.9, 0.24], 0.014, 0.014, eye, 5);
    m.rod([-0.6, 1.32, 0.22], [-0.62, 1.82, 0.34], 0.024, 0.024, iron, 6);
    m.rod([-0.62, 1.76, 0.33], [-0.64, 1.96, 0.37], 0.046, 0.005, gold, 5);
  };

  sculptures.pentadrone = (m, { trail, metal, glow }) => {
    const bronze = metal('#9c6844', 0.65);
    const gold = metal('#d6aa55', 0.72);
    const teal = '#316f70';
    const iron = metal('#3d444d', 0.55);
    const eye = glow('#ffb85c', 0.78);

    // Cuerpo pentagonal elevado sobre cinco patas radiales (Grande).
    polyFrustum(m, 0.94, 1.48, 0.38, 0.46, 5, Math.PI / 5, bronze, gold, teal);
    m.oval(0, 1.58, 0, 0.2, 0.12, 0.2, gold);
    m.oval(0, 1.69, 0, 0.1, 0.08, 0.1, eye);

    // Cinco ojos sobresalientes y cinco boquillas en las cinco caras planas.
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      const nx = Math.sin(a);
      const nz = Math.cos(a);
      modronEye(m, [nx * 0.42, 1.33, nz * 0.42], [nx, 0.24, nz], 0.09, gold, eye, iron);
      grilleMouth(m, [nx * 0.36, 1.09, nz * 0.36], [nx, nz], 0.11, 0.036, gold, iron);
    }

    // Cinco patas y cinco brazos en los cinco vértices (dos delante simétricos a ±36°).
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 + Math.PI / 5;
      const sx = Math.sin(a);
      const sz = Math.cos(a);
      modronLeg(
        m,
        trail,
        [sx * 0.34, 0.94, sz * 0.34],
        [sx * 0.58, 0.68, sz * 0.58],
        [sx * 0.56, 0.25, sz * 0.56],
        0.068,
        iron,
        gold,
        teal,
        [0.11, 0.055, 0.12],
      );

      const shoulder = [sx * 0.43, 1.38, sz * 0.43];
      const elbow = [sx * 0.66, 1.24, sz * 0.66];
      const hand = [sx * 0.72 + sz * 0.08, 1.42, sz * 0.72 - sx * 0.08];
      modronArm(m, trail, shoulder, elbow, hand, 0.06, iron, gold, gold, true);
    }
  };

  sculptures.scarecrow = (m, { trail, spike, eyes, glow }) => {
    const burlap = '#caa976';
    const coat = '#493c39';
    const straw = '#e3bc52';
    const wood = '#6b4732';
    const dark = '#261f22';
    const fire = glow('#ff8c28', 0.9);

    // Estaca vertical y travesaño de madera sobre los hombros.
    m.rod([0, 0.2, -0.04], [0.02, 1.62, -0.02], 0.045, 0.042, wood, 7);
    m.rod([-0.58, 1.48, -0.04], [0.58, 1.54, -0.02], 0.054, 0.052, wood, 7);

    // Abrigo harapiento relleno de paja, con jirones y parche de arpillera.
    m.form(
      0,
      0.76,
      -0.02,
      [
        [0, 0.31, 0.22],
        [0.24, 0.24, 0.18],
        [0.54, 0.32, 0.21, 0.01, 0.02],
        [0.74, 0.27, 0.18, 0.02, 0.03],
      ],
      coat,
      10,
    );
    m.oval(-0.11, 1.15, 0.16, 0.12, 0.13, 0.05, burlap);
    m.oval(0.02, 1.0, 0.02, 0.26, 0.05, 0.2, wood);

    // Jirones del faldón y matas de paja saliendo por cintura y cuello.
    for (const s of sides) {
      m.membrane([s * 0.24, 0.86, 0.12], [s * 0.35, 0.56, 0.16], [s * 0.06, 0.72, 0.22], coat);
      m.membrane([s * 0.22, 0.86, -0.18], [s * 0.3, 0.55, -0.26], [0, 0.74, -0.24], coat);
      spike(m, [s * 0.14, 0.78, 0.16], [s * 0.22, 0.6, 0.26], 0.065, straw);
      spike(m, [s * 0.12, 1.48, 0.1], [s * 0.24, 1.62, 0.14], 0.07, straw);
    }
    spike(m, [0.02, 1.5, 0.12], [0.02, 1.65, 0.2], 0.08, straw);

    // Piernas de madera/trapos desparejas.
    for (const s of sides) {
      const z = s > 0 ? -0.11 : 0.13;
      const knee = [s * 0.19, 0.55, z + 0.04];
      const foot = [s * 0.22, 0.25, z];
      trail(m, [[s * 0.14, 0.86, -0.02], knee, foot], [0.095, 0.072, 0.058], wood);
      m.oval(knee[0], knee[1] + 0.08, knee[2], 0.105, 0.12, 0.1, coat);
      m.oval(foot[0], 0.23, z + 0.06, 0.095, 0.055, 0.14, wood);
    }

    // Cabeza clara de bolsa de arpillera con ojos de fuego y sonrisa cosida.
    m.oval(0.02, 1.78, 0.09, 0.205, 0.215, 0.195, burlap);
    m.oval(0.02, 1.57, 0.05, 0.13, 0.06, 0.12, straw);
    for (const s of sides) m.oval(0.02 + s * 0.078, 1.79, 0.255, 0.052, 0.05, 0.036, dark);
    eyes(m, 0.02, 1.79, 0.275, 0.078, 0.042, fire);
    m.rod([-0.08, 1.67, 0.255], [0.12, 1.69, 0.255], 0.025, 0.025, dark, 6);
    for (const dx of [-0.06, 0, 0.06]) m.rod([0.02 + dx, 1.64, 0.268], [0.02 + dx, 1.72, 0.268], 0.013, 0.013, dark, 5);

    // Sombrero roto y torcido, echado hacia atrás para despejar la cara.
    m.offset(0.01, 1.97, -0.05, 1, -0.18, -0.28);
    m.form(
      0,
      0,
      0,
      [
        [0, 0.3, 0.25],
        [0.04, 0.28, 0.23],
        [0.06, 0.16, 0.15],
        [0.24, 0.11, 0.11, -0.03, -0.03],
        [0.4, 0.03, 0.03, -0.11, -0.08],
      ],
      coat,
      10,
    );
    m.oval(0, 0.07, 0, 0.175, 0.035, 0.165, straw);
    m.offset(0, 0, 0);

    // Brazos largos desde el travesaño con puños de paja y garras de ramas afiladas.
    for (const s of sides) {
      const shoulder = [s * 0.44, 1.5 + s * 0.02, -0.03];
      const elbow = s > 0 ? [0.6, 1.32, 0.12] : [-0.58, 1.18, 0.08];
      const hand = s > 0 ? [0.56, 1.56, 0.38] : [-0.56, 0.96, 0.32];
      trail(m, [shoulder, elbow, hand], [0.08, 0.072, 0.062], coat);
      m.oval(...hand, 0.075, 0.075, 0.075, straw);
      for (const dx of [-0.048, 0, 0.048])
        spike(
          m,
          [hand[0] + dx, hand[1], hand[2] + 0.04],
          [hand[0] + dx * 1.4, hand[1] - 0.14, hand[2] + 0.24],
          0.032,
          wood,
        );
    }
  };
})(globalThis);
