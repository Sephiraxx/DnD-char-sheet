/* Esculturas del Manual de Monstruos (lote 3): slaads. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  function claws(m, { spike }, [x, y, z], spread, length, radius, color, lift = -0.06) {
    for (const [i, dx] of [-spread, 0, spread].entries()) {
      const start = [x + dx, y - 0.01, z + 0.04];
      const tip = [x + dx * 1.35, y + lift + (i === 1 ? 0.01 : 0), z + length];
      spike(m, start, tip, radius, color);
    }
  }

  function sword(m, handle, tip, bladeColor, guardColor, glowColor) {
    const base = mix(handle, tip, 0.2);
    const dir = tip.map((v, i) => v - base[i]);
    const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    // Vector perpendicular en el plano x-z para dar ancho plano a la hoja.
    let px = -(dir[2] / len);
    let pz = dir[0] / len;
    const plen = Math.hypot(px, pz) || 1;
    px /= plen;
    pz /= plen;

    m.rod(handle, base, 0.04, 0.036, guardColor, 7);
    m.oval(...handle, 0.055, 0.055, 0.055, glowColor || guardColor);
    m.rod(
      [base[0] - px * 0.16, base[1] - 0.02, base[2] - pz * 0.16],
      [base[0] + px * 0.16, base[1] + 0.02, base[2] + pz * 0.16],
      0.036,
      0.036,
      guardColor,
      7,
    );

    const mid = mix(base, tip, 0.8);
    const spineA = [base[0], base[1], base[2] + 0.026];
    const spineB = [base[0], base[1], base[2] - 0.026];
    const midA = [mid[0], mid[1], mid[2] + 0.02];
    const midB = [mid[0], mid[1], mid[2] - 0.02];
    const wBase = 0.075;
    const wMid = 0.065;
    for (const s of sides) {
      const eBase = [base[0] + s * px * wBase, base[1], base[2] + s * pz * wBase];
      const eMid = [mid[0] + s * px * wMid, mid[1], mid[2] + s * pz * wMid];
      m.membrane(spineA, eBase, eMid, bladeColor);
      m.membrane(spineA, eMid, midA, bladeColor);
      m.membrane(spineB, eMid, eBase, bladeColor);
      m.membrane(spineB, midB, eMid, bladeColor);
      m.membrane(midA, eMid, tip, bladeColor);
      m.membrane(midB, tip, eMid, bladeColor);
    }
    m.rod(base, tip, 0.03, 0.018, bladeColor, 6);
  }

  sculptures['slaad-tadpole'] = (m, { trail, spike, glow }) => {
    const skin = '#5b7056';
    const belly = '#a3b37a';
    const mouth = '#2b1c24';
    const bone = '#e6d5ab';
    const eye = glow('#ffb948', 0.72);

    // Cuerpo bulboso de renacuajo alzado hacia adelante sobre la cola apoyada.
    m.oval(0, 0.52, -0.06, 0.22, 0.2, 0.24, skin);
    m.oval(0, 0.65, 0.18, 0.29, 0.24, 0.29, skin);
    m.oval(0, 0.51, 0.19, 0.24, 0.14, 0.23, belly);

    // Boca ancha bien separada de la peana y colmillos afilados.
    m.oval(0, 0.58, 0.39, 0.23, 0.085, 0.14, mouth);
    m.oval(0, 0.49, 0.36, 0.21, 0.055, 0.14, belly);
    m.oval(0, 0.68, 0.35, 0.23, 0.08, 0.14, skin);
    for (const s of sides) {
      spike(m, [s * 0.14, 0.62, 0.48], [s * 0.15, 0.51, 0.5], 0.033, bone);
      spike(m, [s * 0.06, 0.61, 0.51], [s * 0.06, 0.52, 0.53], 0.028, bone);

      // Ojos saltones de batracio con pupila vertical.
      m.oval(s * 0.17, 0.84, 0.23, 0.1, 0.1, 0.1, skin);
      m.oval(s * 0.18, 0.85, 0.32, 0.068, 0.062, 0.045, eye);
      m.oval(s * 0.19, 0.85, 0.36, 0.02, 0.045, 0.018, mouth);

      // Brazos cortos y garras delanteras.
      const elbow = [s * 0.33, 0.43, 0.18];
      const hand = [s * 0.33, 0.3, 0.34];
      trail(m, [[s * 0.22, 0.52, 0.14], elbow, hand], [0.075, 0.055, 0.048], skin);
      claws(m, { spike }, hand, 0.04, 0.11, 0.023, bone, -0.02);
    }

    // Cola larga y ondulada en S con cresta membranosa alta.
    const tail = [
      [0, 0.46, -0.2],
      [-0.2, 0.36, -0.46],
      [-0.5, 0.32, -0.54],
      [-0.72, 0.37, -0.32],
      [-0.68, 0.48, -0.06],
    ];
    trail(m, tail, [0.16, 0.115, 0.08, 0.048, 0.012], skin);
    const finTips = [
      [0, 0.74, -0.2],
      [-0.23, 0.62, -0.49],
      [-0.56, 0.55, -0.58],
      [-0.82, 0.56, -0.32],
      [-0.74, 0.58, -0.02],
    ];
    for (let i = 1; i < tail.length; i++) {
      m.membrane(tail[i - 1], finTips[i - 1], finTips[i], belly);
      m.membrane(tail[i - 1], finTips[i], tail[i], belly);
      m.rod(finTips[i - 1], finTips[i], 0.018, 0.014, skin, 5);
    }
  };

  function bipedSlaad(m, kit, cfg) {
    const { trail, spike, metal, glow } = kit;
    const {
      hide,
      ridge,
      belly,
      bone,
      maw,
      eyeColor,
      hipY = 0.84,
      torsoY = 1.18,
      torsoW = 0.44,
      torsoH = 0.34,
      torsoD = 0.32,
      headY = 1.46,
      headZ = 0.24,
      headW = 0.34,
      headH = 0.22,
      headD = 0.27,
      legSpread = 0.36,
      shoulderX = 0.44,
      shoulderY = 1.24,
      rightHand = [0.68, 1.04, 0.44],
      leftHand = [-0.66, 0.84, 0.42],
      variant,
    } = cfg;

    const eye = glow(eyeColor, 0.76);

    // Capa trasera del slaad de la muerte (debajo de hombros y brazos).
    if (variant === 'death') {
      const collar = [0, torsoY + 0.36, -0.18];
      const cloak = cfg.cloak || '#463348';
      for (const s of sides) {
        const sh = [s * (shoulderX - 0.04), shoulderY + 0.06, -0.12];
        const mid = [s * 0.54, 0.92, -0.44];
        const hemOuter = [s * 0.68, 0.3, -0.62];
        const hemInner = [s * 0.18, 0.24, -0.58];
        m.membrane(collar, sh, mid, ridge);
        m.membrane(sh, hemOuter, mid, ridge);
        m.membrane(collar, mid, hemInner, cloak);
        m.membrane(mid, hemOuter, hemInner, cloak);
        m.rod(sh, hemOuter, 0.048, 0.028, cloak, 6);
      }
      m.membrane(collar, [0.18, 0.24, -0.58], [-0.18, 0.24, -0.58], cloak);
    }

    // Pelvis y vientre ancho de batracio.
    m.oval(0, hipY, -0.06, torsoW * 0.88, torsoH * 1.05, torsoD * 0.94, hide);
    m.oval(0, hipY - 0.02, 0.13, torsoW * 0.68, torsoH * 0.84, torsoD * 0.68, belly);

    // Torso y pecho.
    m.oval(0, torsoY, 0.02, torsoW, torsoH, torsoD, hide);
    m.oval(0, torsoY - 0.04, torsoD * 0.56, torsoW * 0.72, torsoH * 0.74, torsoD * 0.5, belly);

    // Cabeza ancha de sapo con mandíbula partida y ojos en arcos superciliares.
    m.oval(0, headY, headZ, headW, headH, headD, hide);
    m.oval(0, headY + headH * 0.38, headZ - 0.03, headW * 0.82, headH * 0.42, headD * 0.78, ridge);
    m.oval(0, headY - headH * 0.38, headZ + headD * 0.52, headW * 0.86, headH * 0.34, headD * 0.64, maw);
    m.oval(0, headY - headH * 0.55, headZ + headD * 0.46, headW * 0.84, headH * 0.28, headD * 0.6, belly);

    for (const s of sides) {
      // Colmillos en la comisura y frente de las fauces.
      spike(
        m,
        [s * headW * 0.45, headY - headH * 0.16, headZ + headD * 0.98],
        [s * headW * 0.47, headY - headH * 0.5, headZ + headD * 1.02],
        0.032,
        bone,
      );
      spike(
        m,
        [s * headW * 0.2, headY - headH * 0.18, headZ + headD * 1.06],
        [s * headW * 0.2, headY - headH * 0.44, headZ + headD * 1.09],
        0.025,
        bone,
      );

      // Arcos oculares abultados con pupila vertical.
      const brow = [s * headW * 0.58, headY + headH * 0.58, headZ + headD * 0.18];
      m.oval(...brow, headW * 0.36, headH * 0.46, headD * 0.42, hide);
      m.oval(brow[0] * 1.06, brow[1] + 0.01, brow[2] + headD * 0.34, headW * 0.22, headH * 0.28, headD * 0.16, eye);
      m.oval(brow[0] * 1.08, brow[1] + 0.01, brow[2] + headD * 0.47, 0.022, headH * 0.22, 0.018, maw);

      // Piernas musculosas con tres garras por pie.
      const zStep = s < 0 ? 0.16 : -0.14;
      const knee = [s * (legSpread + 0.1), 0.54, zStep + 0.16];
      const foot = [s * (legSpread + 0.14), 0.25, zStep];
      trail(m, [[s * (legSpread * 0.55), hipY - 0.04, -0.08], knee, foot], [0.19, 0.145, 0.105], hide);
      m.oval(...knee, 0.14, 0.13, 0.14, ridge);
      m.oval(foot[0], 0.24, foot[2] + 0.09, 0.145, 0.068, 0.18, ridge);
      claws(m, { spike }, [foot[0], 0.24, foot[2] + 0.21], 0.075, 0.17, 0.04, bone, -0.03);

      // Brazos y hombros.
      const shoulder = [s * shoulderX, shoulderY, -0.02];
      const hand = s > 0 ? rightHand : leftHand;
      const elbow = [
        s * (shoulderX + 0.22),
        (shoulderY + hand[1]) * 0.5 - (s < 0 ? 0.08 : 0.02),
        (hand[2] - 0.08) * 0.45,
      ];
      trail(m, [shoulder, elbow, hand], [0.145, 0.11, 0.09], hide);
      m.oval(...shoulder, 0.175, 0.155, 0.165, ridge);
      m.oval(...hand, 0.108, 0.095, 0.108, hide);
      claws(m, { spike }, hand, 0.065, 0.2, 0.036, bone, -0.05);

      // Rasgos distintivos por especie de slaad.
      if (variant === 'red') {
        // Espinas dorsales gruesas y crestas en los hombros.
        spike(m, [s * 0.22, torsoY + 0.24, -0.16], [s * 0.36, torsoY + 0.56, -0.34], 0.08, ridge);
        spike(m, [s * 0.34, headY + 0.06, headZ - 0.08], [s * 0.52, headY + 0.26, headZ - 0.22], 0.065, bone);
      } else if (variant === 'blue') {
        // Cuernos temporales curvados y hojas óseas largas saliendo de cada muñeca/antebrazo.
        trail(
          m,
          [
            [s * (headW * 0.72), headY + 0.08, headZ - 0.06],
            [s * (headW * 1.15), headY + 0.18, headZ - 0.2],
            [s * (headW * 1.28), headY + 0.34, headZ - 0.26],
          ],
          [0.065, 0.045, 0.008],
          bone,
        );
        const bladeBase = mix(elbow, hand, 0.72);
        const bladeTip = [hand[0] + s * 0.14, hand[1] + (s > 0 ? 0.12 : -0.04), hand[2] + 0.52];
        const bladeOuter = [hand[0] + s * 0.22, hand[1] + (s > 0 ? 0.06 : -0.08), hand[2] + 0.22];
        m.rod(bladeBase, bladeTip, 0.055, 0.008, bone, 6);
        m.membrane(bladeBase, bladeOuter, bladeTip, bone);
      } else if (variant === 'green') {
        // Cresta cefálica en abanico.
        spike(m, [s * 0.16, headY + 0.18, headZ - 0.05], [s * 0.28, headY + 0.44, headZ - 0.22], 0.06, ridge);
      } else if (variant === 'gray') {
        // Cuernos bajos y estrechos hacia atrás.
        spike(m, [s * 0.22, headY + 0.12, headZ - 0.06], [s * 0.32, headY + 0.28, headZ - 0.26], 0.052, ridge);
      } else if (variant === 'death') {
        // Hombreras puntiagudas y cuernos carmesíes.
        spike(
          m,
          [s * shoulderX, shoulderY + 0.08, -0.02],
          [s * (shoulderX + 0.24), shoulderY + 0.34, -0.14],
          0.078,
          ridge,
        );
        spike(m, [s * 0.2, headY + 0.14, headZ - 0.05], [s * 0.34, headY + 0.42, headZ - 0.22], 0.06, ridge);
      }
    }

    // Espinas / crestas centrales de la espalda y rasgos únicos.
    if (variant === 'red') {
      for (const [y, z, dy, r] of [
        [torsoY + 0.32, -0.14, 0.34, 0.095],
        [torsoY + 0.14, -0.28, 0.3, 0.088],
        [hipY + 0.14, -0.32, 0.26, 0.075],
      ])
        spike(m, [0, y, z], [0, y + dy, z - 0.18], r, bone);
    }

    if (variant === 'green') {
      // Cresta dorsal y cetro nudoso con gema de caos en la mano derecha.
      spike(m, [0, headY + 0.2, headZ - 0.08], [0, headY + 0.48, headZ - 0.28], 0.075, belly);
      const staffFoot = [rightHand[0] - 0.06, 0.2, rightHand[2] + 0.06];
      const staffTop = [rightHand[0] + 0.08, 2.24, rightHand[2] - 0.02];
      trail(
        m,
        [staffFoot, mix(staffFoot, staffTop, 0.52), [rightHand[0] + 0.02, 1.85, rightHand[2] + 0.06], staffTop],
        [0.048, 0.045, 0.052, 0.068],
        cfg.staff,
      );
      m.oval(staffTop[0], staffTop[1] + 0.13, staffTop[2], 0.125, 0.135, 0.125, eye);
      // Esfera de energía caótica en la mano izquierda alzada.
      m.oval(leftHand[0], leftHand[1] + 0.16, leftHand[2] + 0.1, 0.13, 0.13, 0.13, eye);
    }

    if (variant === 'gray') {
      // Cresta dorsal estrecha y espadón en alto al costado derecho.
      spike(m, [0, headY + 0.18, headZ - 0.06], [0, headY + 0.44, headZ - 0.26], 0.06, ridge);
      const bladeColor = metal(cfg.steel);
      sword(
        m,
        [rightHand[0] + 0.02, rightHand[1] - 0.14, rightHand[2] - 0.02],
        [rightHand[0] + 0.22, 2.52, rightHand[2] - 0.02],
        bladeColor,
        ridge,
        eye,
      );
    }

    if (variant === 'death') {
      // Cresta escarlata central y espadón rúnico alzado.
      spike(m, [0, headY + 0.2, headZ - 0.04], [0, headY + 0.5, headZ - 0.26], 0.075, ridge);
      const bladeColor = metal(cfg.steel);
      sword(
        m,
        [rightHand[0] + 0.02, rightHand[1] - 0.14, rightHand[2] - 0.02],
        [rightHand[0] + 0.22, 2.62, rightHand[2] - 0.02],
        bladeColor,
        ridge,
        eye,
      );
    }
  }

  sculptures['red-slaad'] = (m, kit) =>
    bipedSlaad(m, kit, {
      variant: 'red',
      hide: '#b83d35',
      ridge: '#782524',
      belly: '#d99573',
      bone: '#e8d5b0',
      maw: '#2b181e',
      eyeColor: '#ffcf52',
      hipY: 0.84,
      torsoY: 1.18,
      torsoW: 0.54,
      torsoH: 0.36,
      torsoD: 0.37,
      headY: 1.38,
      headZ: 0.32,
      headW: 0.43,
      headH: 0.24,
      headD: 0.31,
      legSpread: 0.42,
      shoulderX: 0.52,
      shoulderY: 1.2,
      rightHand: [0.8, 1.04, 0.56],
      leftHand: [-0.74, 0.72, 0.48],
    });

  sculptures['blue-slaad'] = (m, kit) =>
    bipedSlaad(m, kit, {
      variant: 'blue',
      hide: '#386ea8',
      ridge: '#23426b',
      belly: '#8fb8cf',
      bone: '#e3dbc0',
      maw: '#211c2e',
      eyeColor: '#ff9642',
      hipY: 0.86,
      torsoY: 1.24,
      torsoW: 0.49,
      torsoH: 0.38,
      torsoD: 0.33,
      headY: 1.56,
      headZ: 0.22,
      headW: 0.38,
      headH: 0.23,
      headD: 0.29,
      legSpread: 0.39,
      shoulderX: 0.49,
      shoulderY: 1.32,
      rightHand: [0.74, 1.14, 0.52],
      leftHand: [-0.72, 0.96, 0.48],
    });

  sculptures['green-slaad'] = (m, kit) =>
    bipedSlaad(m, kit, {
      variant: 'green',
      hide: '#43854c',
      ridge: '#285234',
      belly: '#a6c46e',
      bone: '#e2d2aa',
      maw: '#251e28',
      staff: '#5c3c2c',
      eyeColor: '#b4ff4a',
      hipY: 0.88,
      torsoY: 1.26,
      torsoW: 0.42,
      torsoH: 0.37,
      torsoD: 0.3,
      headY: 1.62,
      headZ: 0.19,
      headW: 0.34,
      headH: 0.22,
      headD: 0.27,
      legSpread: 0.35,
      shoulderX: 0.44,
      shoulderY: 1.35,
      rightHand: [0.64, 1.22, 0.44],
      leftHand: [-0.62, 1.36, 0.52],
    });

  sculptures['gray-slaad'] = (m, kit) =>
    bipedSlaad(m, kit, {
      variant: 'gray',
      hide: '#727984',
      ridge: '#3d424d',
      belly: '#b2b9c2',
      bone: '#dcd0b2',
      maw: '#262833',
      steel: '#c2ced4',
      eyeColor: '#67e6ff',
      hipY: 0.88,
      torsoY: 1.25,
      torsoW: 0.37,
      torsoH: 0.35,
      torsoD: 0.26,
      headY: 1.62,
      headZ: 0.17,
      headW: 0.31,
      headH: 0.2,
      headD: 0.25,
      legSpread: 0.31,
      shoulderX: 0.39,
      shoulderY: 1.34,
      rightHand: [0.58, 1.18, 0.42],
      leftHand: [-0.54, 0.96, 0.36],
    });

  sculptures['death-slaad'] = (m, kit) =>
    bipedSlaad(m, kit, {
      variant: 'death',
      hide: '#2b2833',
      ridge: '#a62b38',
      belly: '#4b3349',
      cloak: '#4b3349',
      bone: '#d9cab0',
      maw: '#2b2833',
      steel: '#b8c0c8',
      eyeColor: '#ff4d3b',
      hipY: 0.88,
      torsoY: 1.28,
      torsoW: 0.39,
      torsoH: 0.36,
      torsoD: 0.27,
      headY: 1.66,
      headZ: 0.16,
      headW: 0.32,
      headH: 0.21,
      headD: 0.25,
      legSpread: 0.32,
      shoulderX: 0.42,
      shoulderY: 1.38,
      rightHand: [0.6, 1.24, 0.4],
      leftHand: [-0.56, 1.02, 0.42],
    });
})(globalThis);
