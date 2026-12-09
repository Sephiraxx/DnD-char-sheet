/* Esculturas de monstruosidades del SRD, tanda 4. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));

  // Suaviza un recorrido de cuerpo largo: cada tramo se parte en cuartos.
  function smoothPath(points, radii) {
    const profile = points.map((point, i) => [...point, radii[i]]);
    const curve = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1];
      const b = profile[i];
      curve.push(
        a.map((n, k) => n * 0.75 + b[k] * 0.25),
        a.map((n, k) => n * 0.25 + b[k] * 0.75),
      );
    }
    curve.push(profile.at(-1));
    return curve;
  }
  function body(m, curve, color) {
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay, az, ar] = curve[i - 1];
      const [bx, by, bz, br] = curve[i];
      m.rod([ax, ay, az], [bx, by, bz], ar, br, color, 10);
      m.oval(bx, by, bz, br, br, br, color);
    }
  }

  sculptures.ankheg = (m, { trail, spike, glow }) => {
    const chitin = '#7a5233';
    const plate = '#a9773e';
    const belly = '#cfae72';
    const jaw = '#3b2a22';
    const acid = glow('#a4e04a', 0.6);

    // Abdomen segmentado y bajo, tórax y cabeza achatada hacia adelante.
    m.oval(0, 0.56, -0.42, 0.37, 0.27, 0.5, chitin);
    m.oval(0, 0.47, -0.38, 0.31, 0.14, 0.42, belly);
    m.oval(0, 0.64, 0.08, 0.31, 0.25, 0.3, chitin);
    m.oval(0, 0.5, 0.1, 0.25, 0.13, 0.25, belly);
    for (const [z, y, w, d] of [
      [0.1, 0.83, 0.28, 0.2],
      [-0.16, 0.79, 0.33, 0.17],
      [-0.38, 0.79, 0.35, 0.17],
      [-0.6, 0.73, 0.31, 0.16],
      [-0.8, 0.62, 0.22, 0.13],
    ]) {
      m.oval(0, y, z, w, 0.09, d, plate);
    }
    m.oval(0, 0.62, 0.48, 0.29, 0.21, 0.26, plate);
    m.oval(0, 0.52, 0.56, 0.23, 0.11, 0.22, chitin);
    for (const s of [-1, 1]) m.oval(s * 0.2, 0.72, 0.58, 0.08, 0.08, 0.07, jaw);

    // Mandíbulas en tenaza y baba ácida entre ellas.
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.14, 0.53, 0.62],
          [s * 0.28, 0.5, 0.82],
          [s * 0.22, 0.47, 1.0],
          [s * 0.06, 0.46, 1.06],
        ],
        [0.075, 0.062, 0.042, 0.008],
        jaw,
      );
      trail(
        m,
        [
          [s * 0.09, 0.75, 0.56],
          [s * 0.2, 0.98, 0.72],
          [s * 0.34, 1.08, 0.66],
        ],
        [0.036, 0.03, 0.006],
        jaw,
      );
    }
    m.oval(0, 0.47, 0.78, 0.11, 0.06, 0.12, acid);
    m.oval(0, 0.36, 0.82, 0.05, 0.08, 0.05, acid);
    m.oval(0, 0.215, 0.84, 0.11, 0.025, 0.09, acid);

    // Seis patas de insecto, bajas y abiertas: las de adelante hacia adelante, las de atrás hacia atrás.
    for (const s of [-1, 1]) {
      for (const [z, reach, stride] of [
        [0.24, 0.5, 0.34],
        [0.02, 0.56, 0.02],
        [-0.26, 0.52, -0.36],
      ]) {
        const hip = [s * 0.24, 0.56, z];
        const knee = [s * reach, 0.68, z + stride * 0.55];
        const foot = [s * (reach + 0.1), 0.21, z + stride];
        trail(m, [hip, knee], [0.095, 0.08], chitin);
        m.oval(...knee, 0.085, 0.085, 0.085, plate);
        trail(m, [knee, foot], [0.075, 0.035], jaw);
      }
    }
    spike(m, [0, 0.6, -0.84], [0, 0.48, -1.04], 0.1, chitin);
  };

  sculptures.behir = (m, { trail, spike, eyes, glow }) => {
    const scales = '#3f66a8';
    const ridge = '#26406f';
    const belly = '#cbbf92';
    const horn = '#2b2932';
    const spark = glow('#cdf2ff', 0.88);
    const eye = glow('#ffd34a', 0.9);

    // Cuerpo de serpiente enroscado sobre la peana, con el cuello alzado.
    const curve = smoothPath(
      [
        [0, 1.46, 0.4],
        [0, 1.12, 0.3],
        [0.06, 0.7, 0.2],
        [0.24, 0.44, 0.04],
        [0.52, 0.4, -0.12],
        [0.62, 0.4, -0.45],
        [0.38, 0.4, -0.72],
        [-0.02, 0.4, -0.64],
        [-0.36, 0.4, -0.38],
        [-0.62, 0.38, -0.12],
        [-0.68, 0.34, 0.24],
        [-0.48, 0.29, 0.52],
        [-0.2, 0.25, 0.6],
      ],
      [0.16, 0.18, 0.19, 0.2, 0.2, 0.2, 0.19, 0.18, 0.17, 0.15, 0.12, 0.08, 0.02],
    );
    body(m, curve, scales);
    for (let i = 2; i < curve.length - 3; i++) {
      const [x, y, z, r] = curve[i];
      const [nx, , nz] = curve[i + 1];
      const angle = Math.atan2(nx - x, nz - z);
      const dx = Math.sin(angle) * r * 0.7;
      const dz = Math.cos(angle) * r * 0.7;
      spike(m, [x, y + r * 0.8, z], [x - dx, y + r + 0.1, z - dz], r * 0.38, ridge);
    }
    for (const i of [1, 3, 5]) {
      const [x, y, z, r] = curve[i];
      m.oval(x, y, z + r * 0.62, r * 0.68, r * 0.84, r * 0.45, belly);
    }

    // Doce patas en seis pares a lo largo del tramo bajo, con codo alto y garras.
    for (const i of [8, 11, 14, 17, 20, 22]) {
      const [x, y, z, r] = curve[i];
      const [nx, , nz] = curve[i + 1];
      const length = Math.hypot(nx - x, nz - z) || 1;
      const [fx, fz] = [(nx - x) / length, (nz - z) / length];
      const [px, pz] = [fz, -fx];
      for (const s of [-1, 1]) {
        const out = (d, along = 0) => [x + s * px * d + fx * along, z + s * pz * d + fz * along];
        const [hx, hz] = out(r * 0.75);
        const [kx, kz] = out(r + 0.14, -0.03);
        const [ax, az] = out(r + 0.24, 0.06);
        trail(
          m,
          [
            [hx, y, hz],
            [kx, 0.46, kz],
            [ax, 0.23, az],
          ],
          [0.08, 0.065, 0.055],
          scales,
        );
        m.oval(ax, 0.215, az, 0.07, 0.035, 0.07, horn);
        spike(m, [ax, 0.22, az], [ax + fx * 0.1, 0.2, az + fz * 0.1], 0.03, horn);
      }
    }

    // Cabeza de cocodrilo con cuernos hacia atrás y un rayo entre las fauces.
    m.oval(0, 1.56, 0.48, 0.23, 0.19, 0.24, scales);
    m.oval(0, 1.55, 0.78, 0.16, 0.1, 0.26, scales);
    m.oval(0, 1.36, 0.72, 0.13, 0.06, 0.24, belly);
    m.oval(0, 1.45, 0.76, 0.11, 0.06, 0.2, spark);
    eyes(m, 0, 1.68, 0.6, 0.14, 0.05, eye);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.13, 1.7, 0.44],
          [s * 0.23, 1.86, 0.26],
          [s * 0.2, 1.96, 0.02],
          [s * 0.12, 1.94, -0.12],
        ],
        [0.07, 0.05, 0.032, 0.006],
        horn,
      );
      spike(m, [s * 0.19, 1.57, 0.36], [s * 0.36, 1.6, 0.22], 0.05, ridge);
    }
    trail(
      m,
      [
        [0, 1.45, 0.95],
        [0.1, 1.38, 1.1],
        [-0.05, 1.28, 1.2],
        [0.07, 1.18, 1.34],
      ],
      [0.06, 0.055, 0.045, 0.01],
      spark,
    );
  };

  sculptures.bulette = (m, { trail, spike, eyes, glow, bone }) => {
    const armor = '#4c6a6b';
    const plate = '#779591';
    const fin = '#36494d';
    const belly = '#b69c78';
    const mouth = glow('#8e2f38', 0.25);

    // Lomo jorobado y acorazado que se lanza hacia adelante.
    m.oval(0, 0.78, -0.22, 0.4, 0.34, 0.58, armor);
    m.oval(0, 0.92, 0.16, 0.44, 0.4, 0.4, armor);
    m.oval(0, 0.55, -0.05, 0.34, 0.2, 0.55, belly);
    for (const [z, y, w, d] of [
      [0.26, 1.27, 0.34, 0.2],
      [0.04, 1.26, 0.37, 0.2],
      [-0.2, 1.12, 0.36, 0.2],
      [-0.44, 1.0, 0.31, 0.18],
      [-0.66, 0.86, 0.22, 0.14],
    ]) {
      m.oval(0, y, z, w, 0.1, d, plate);
    }
    // Aleta dorsal de tiburón.
    m.membrane([0, 1.3, 0.3], [0, 1.82, -0.16], [0, 1.22, -0.3], fin);
    m.membrane([0, 1.22, -0.3], [0, 1.82, -0.16], [0, 1.6, -0.3], fin);
    m.rod([0, 1.3, 0.3], [0, 1.82, -0.16], 0.07, 0.02, fin, 7);
    m.rod([0, 1.22, -0.3], [0, 1.82, -0.16], 0.05, 0.02, fin, 7);

    // Cabeza en cuña con las fauces abiertas.
    m.oval(0, 0.92, 0.52, 0.34, 0.22, 0.28, armor);
    m.oval(0, 0.9, 0.74, 0.25, 0.14, 0.2, plate);
    spike(m, [0, 0.92, 0.78], [0, 0.86, 1.04], 0.12, plate);
    m.oval(0, 0.68, 0.74, 0.23, 0.1, 0.23, mouth);
    m.oval(0, 0.52, 0.68, 0.27, 0.1, 0.27, belly);
    eyes(m, 0, 1.04, 0.66, 0.2, 0.04, glow('#f3c349', 0.7));
    for (const s of [-1, 1]) {
      for (const [x, z] of [
        [0.08, 0.9],
        [0.17, 0.83],
        [0.23, 0.71],
      ]) {
        spike(m, [s * x, 0.8, z], [s * x, 0.66, z + 0.02], 0.035, bone);
        spike(m, [s * x * 0.95, 0.58, z - 0.04], [s * x * 0.95, 0.7, z - 0.02], 0.03, bone);
      }
    }

    // Patas cortas y macizas con garras de excavar.
    for (const s of [-1, 1]) {
      const fore = [
        [s * 0.36, 0.8, 0.3],
        [s * 0.56, 0.5, 0.44],
        [s * 0.5, 0.24, 0.62],
      ];
      const hind = [
        [s * 0.34, 0.72, -0.48],
        [s * 0.5, 0.46, -0.62],
        [s * 0.44, 0.24, -0.5],
      ];
      for (const leg of [fore, hind]) {
        trail(m, leg, [0.17, 0.13, 0.1], armor);
        m.oval(...leg[1], 0.14, 0.12, 0.14, plate);
        const paw = leg[2];
        m.oval(paw[0], 0.23, paw[2] + 0.03, 0.12, 0.06, 0.13, fin);
        for (const dx of [-0.06, 0, 0.06])
          spike(m, [paw[0] + dx, 0.24, paw[2] + 0.12], [paw[0] + dx, 0.2, paw[2] + 0.24], 0.034, bone);
      }
    }
    trail(
      m,
      [
        [0, 0.72, -0.72],
        [0.08, 0.55, -0.98],
        [0.2, 0.36, -1.1],
      ],
      [0.16, 0.09, 0.02],
      armor,
    );
  };

  sculptures.cockatrice = (m, { trail, spike, eyes, dark }) => {
    const feathers = '#dccb98';
    const shade = '#b29a62';
    const wing = '#6f8148';
    const rib = '#45542f';
    const comb = { color: '#d63a2b', emission: 0.35 };
    const beak = '#e6a93b';

    // Cuerpo redondo de gallo, pecho alzado.
    m.oval(0, 0.74, -0.04, 0.23, 0.22, 0.29, feathers);
    m.oval(0, 0.82, 0.14, 0.2, 0.2, 0.18, feathers);
    m.oval(0, 0.62, -0.02, 0.18, 0.1, 0.22, shade);
    trail(
      m,
      [
        [0, 0.88, 0.16],
        [0, 1.06, 0.24],
        [0, 1.18, 0.28],
      ],
      [0.13, 0.1, 0.1],
      feathers,
    );
    m.oval(0, 1.22, 0.31, 0.12, 0.12, 0.13, feathers);
    spike(m, [0, 1.2, 0.4], [0, 1.15, 0.56], 0.06, beak);
    eyes(m, 0, 1.25, 0.37, 0.085, 0.03, dark);
    for (const [y, z, r] of [
      [1.36, 0.36, 0.06],
      [1.38, 0.28, 0.065],
      [1.34, 0.2, 0.05],
    ])
      m.oval(0, y, z, 0.035, r, r * 0.8, comb);
    m.oval(0, 1.09, 0.42, 0.04, 0.07, 0.04, comb);

    // Alas de murciélago abiertas.
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.15, 0.95, -0.02];
      const wrist = [s * 0.42, 1.38, -0.1];
      const tips = [
        [s * 0.78, 1.5, -0.2],
        [s * 0.8, 1.1, -0.3],
        [s * 0.52, 0.84, -0.26],
      ];
      m.membrane(shoulder, wrist, tips[0], wing);
      m.membrane(shoulder, tips[0], tips[1], wing);
      m.membrane(shoulder, tips[1], tips[2], wing);
      m.rod(shoulder, wrist, 0.058, 0.04, rib, 7);
      for (const tip of tips) m.rod(wrist, tip, 0.028, 0.008, rib, 6);
    }

    // Patas de ave y cola de reptil.
    for (const s of [-1, 1]) {
      const foot = [s * 0.11, 0.22, 0.04 + s * 0.04];
      trail(m, [[s * 0.1, 0.6, 0.0], [s * 0.12, 0.38, -0.02], foot], [0.07, 0.05, 0.045], beak);
      for (const dx of [-0.05, 0, 0.05])
        spike(m, [foot[0], 0.21, foot[2]], [foot[0] + dx * 1.6, 0.2, foot[2] + 0.13], 0.025, beak);
    }
    trail(
      m,
      [
        [0, 0.72, -0.3],
        [0.06, 0.6, -0.5],
        [0.22, 0.42, -0.64],
        [0.42, 0.32, -0.6],
        [0.54, 0.34, -0.44],
      ],
      [0.11, 0.085, 0.065, 0.045, 0.01],
      wing,
    );
  };

  sculptures.darkmantle = (m, { stand, trail }) => {
    const rock = '#4d4752';
    const ridge = '#6b6470';
    const web = '#6c3f74';
    const under = { color: '#b06ac8', emission: 0.3 };

    // Cono de estalactita que cae desplegando el manto de tentáculos.
    stand(m, 0.84, 0, 0);
    m.form(
      0,
      0.88,
      0,
      [
        [0, 0.3, 0.3],
        [0.14, 0.3, 0.3],
        [0.36, 0.22, 0.22],
        [0.6, 0.12, 0.12],
        [0.86, 0.02, 0.02],
      ],
      rock,
      10,
    );
    for (const [y, r] of [
      [1.06, 0.29],
      [1.26, 0.2],
    ])
      m.oval(0, y, 0, r, 0.05, r, ridge);
    m.oval(0, 0.88, 0, 0.25, 0.06, 0.25, under);

    // Ocho tentáculos: la membrana une solo el primer tramo y las puntas cuelgan libres.
    const roots = [];
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) * Math.PI) / 4;
      const point = (r, y) => [r * Math.sin(angle), y, r * Math.cos(angle)];
      const path = [point(0.24, 0.92), point(0.44, 0.82), point(0.56, 0.62), point(0.5, 0.42), point(0.4, 0.36)];
      trail(m, path, [0.07, 0.06, 0.05, 0.035, 0.008], i % 2 ? rock : ridge);
      roots.push(path);
    }
    for (let i = 0; i < 8; i++) {
      const a = roots[i];
      const b = roots[(i + 1) % 8];
      m.membrane(a[0], a[1], b[1], web);
      m.membrane(a[0], b[1], b[0], web);
    }
  };

  sculptures['death-dog'] = (m, { trail, spike, eyes, glow, bone }) => {
    const fur = '#7a6046';
    const mange = '#4d3d33';
    const muzzle = '#352b28';
    const ear = '#a9776a';
    const eye = glow('#ef4528', 0.75);

    // Perro flaco de lomo hundido y pelaje sarnoso.
    m.oval(0, 0.68, -0.2, 0.19, 0.17, 0.3, fur);
    m.oval(0, 0.76, 0.14, 0.23, 0.22, 0.24, fur);
    m.oval(0.17, 0.74, -0.08, 0.08, 0.1, 0.14, mange);
    m.oval(-0.15, 0.68, -0.28, 0.07, 0.08, 0.11, mange);

    // Dos cuellos que se abren en V hacia dos cabezas gruñendo.
    for (const s of [-1, 1]) {
      const head = [s * 0.2, 1.02, 0.5];
      trail(m, [[s * 0.06, 0.82, 0.24], [s * 0.15, 0.96, 0.38], head], [0.12, 0.1, 0.1], fur);
      m.oval(...head, 0.14, 0.13, 0.15, fur);
      m.oval(s * 0.23, 0.98, 0.69, 0.085, 0.07, 0.13, muzzle);
      m.oval(s * 0.23, 0.89, 0.64, 0.075, 0.035, 0.11, muzzle);
      m.oval(s * 0.23, 0.94, 0.64, 0.055, 0.028, 0.08, glow('#a9363a', 0.2));
      spike(m, [s * 0.2, 0.96, 0.74], [s * 0.2, 0.91, 0.75], 0.016, bone);
      eyes(m, s * 0.21, 1.07, 0.6, 0.055, 0.028, eye);
      for (const e of [-1, 1]) {
        spike(m, [s * 0.2 + e * 0.07, 1.1, 0.46], [s * 0.2 + e * 0.11, 1.26, 0.38], 0.045, ear);
      }
    }

    // Patas largas y huesudas, cola caída.
    for (const s of [-1, 1]) {
      const front = s < 0 ? 0.08 : -0.02;
      const fore = [
        [s * 0.17, 0.7, 0.2],
        [s * 0.19, 0.44, 0.24 + front * 0.5],
        [s * 0.18, 0.23, 0.24 + front],
      ];
      const hind = [
        [s * 0.15, 0.68, -0.34],
        [s * 0.18, 0.44, -0.46],
        [s * 0.17, 0.23, -0.36],
      ];
      for (const leg of [fore, hind]) {
        trail(m, leg, [0.085, 0.06, 0.055], fur);
        m.oval(leg[2][0], 0.215, leg[2][2] + 0.04, 0.06, 0.04, 0.08, muzzle);
      }
    }
    trail(
      m,
      [
        [0, 0.74, -0.46],
        [0.04, 0.6, -0.62],
        [0.08, 0.44, -0.7],
      ],
      [0.055, 0.04, 0.012],
      mange,
    );
  };

  sculptures.gorgon = (m, { trail, spike, metal, glow }) => {
    const iron = metal('#5c6971', 0.7, 0.34);
    const scale = metal('#76848b', 0.72, 0.3);
    const hide = '#33373d';
    const horn = metal('#c8b27a', 0.6, 0.32);
    const breath = { color: '#8ee06c', emission: 0.55 };

    // Toro de hierro de cruz alta, con la cabeza baja en carga.
    m.rod([0, 1.1, -0.6], [0, 1.2, 0.22], 0.3, 0.37, iron, 12);
    m.oval(0, 1.1, -0.56, 0.3, 0.3, 0.2, iron);
    m.oval(0, 1.24, 0.2, 0.38, 0.4, 0.26, iron);
    m.oval(0, 0.92, -0.12, 0.24, 0.14, 0.4, hide);
    // Placas de hierro superpuestas: joroba sobre la cruz y escamas en los flancos.
    m.oval(0, 1.56, 0.12, 0.26, 0.1, 0.22, scale);
    for (const s of [-1, 1]) {
      for (const [z, y] of [
        [0.16, 1.3],
        [-0.12, 1.24],
        [-0.4, 1.18],
      ]) {
        m.oval(s * 0.3, y, z, 0.06, 0.16, 0.15, scale);
      }
    }

    // Cabeza grande y baja, frontal de placa y cuernos hacia adelante.
    trail(
      m,
      [
        [0, 1.22, 0.38],
        [0, 1.06, 0.6],
      ],
      [0.27, 0.22],
      iron,
    );
    m.oval(0, 0.98, 0.72, 0.22, 0.24, 0.22, iron);
    m.oval(0, 1.1, 0.8, 0.18, 0.1, 0.14, scale);
    m.oval(0, 0.8, 0.88, 0.16, 0.12, 0.12, hide);
    for (const s of [-1, 1]) {
      m.oval(s * 0.15, 1.02, 0.88, 0.04, 0.035, 0.025, glow('#d8ff8a', 0.8));
      trail(
        m,
        [
          [s * 0.16, 1.14, 0.7],
          [s * 0.42, 1.18, 0.72],
          [s * 0.52, 1.32, 0.86],
          [s * 0.46, 1.44, 1.0],
        ],
        [0.085, 0.065, 0.045, 0.008],
        horn,
      );
      spike(m, [s * 0.2, 1.2, 0.6], [s * 0.32, 1.26, 0.5], 0.055, hide);
    }
    // Aliento petrificante: un chorro verde que se abre desde los ollares.
    for (const [x, y, z, r] of [
      [0, 0.76, 1.02, 0.09],
      [0.02, 0.68, 1.14, 0.12],
      [-0.02, 0.6, 1.27, 0.15],
    ])
      m.oval(x, y, z, r, r * 0.7, r * 0.9, breath);

    // Cuatro patas largas con cascos; una mano escarba el suelo.
    for (const [hip, knee, hoof] of [
      [
        [-0.26, 1.06, 0.28],
        [-0.3, 0.6, 0.34],
        [-0.3, 0.24, 0.34],
      ],
      [
        [0.26, 1.06, 0.28],
        [0.3, 0.7, 0.5],
        [0.3, 0.44, 0.5],
      ],
      [
        [-0.24, 1.02, -0.5],
        [-0.28, 0.6, -0.58],
        [-0.28, 0.24, -0.5],
      ],
      [
        [0.24, 1.02, -0.5],
        [0.28, 0.6, -0.64],
        [0.28, 0.24, -0.58],
      ],
    ]) {
      trail(m, [hip, knee, hoof], [0.16, 0.105, 0.09], iron);
      m.oval(...knee, 0.11, 0.105, 0.115, scale);
      m.oval(hoof[0], hoof[1], hoof[2] + 0.02, 0.1, 0.065, 0.115, hide);
    }
    trail(
      m,
      [
        [0, 1.22, -0.66],
        [0.05, 0.98, -0.8],
        [0.1, 0.64, -0.84],
      ],
      [0.055, 0.04, 0.032],
      iron,
    );
    m.oval(0.1, 0.58, -0.84, 0.065, 0.1, 0.065, hide);
  };
})(globalThis);
