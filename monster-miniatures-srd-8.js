/* Esculturas de las bestias marinas del SRD: cangrejo y pulpo gigantes, caballito de mar, tiburón, orca,
   plesiosaurio y pirañas. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const lerp = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);

  // Redondea los cambios de dirección en los brazos y las colas.
  function roundedTrail(m, points, radii, color) {
    const profile = points.map((point, i) => [...point, radii[i]]);
    const curve = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1];
      const b = profile[i];
      curve.push(lerp(a, b, 0.25), lerp(a, b, 0.75));
    }
    curve.push(profile.at(-1));
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay, az, ar] = curve[i - 1];
      const [bx, by, bz, br] = curve[i];
      m.rod([ax, ay, az], [bx, by, bz], ar, br, color);
    }
    return curve;
  }

  // Aleta triangular con la punta de otro color (las puntas negras del tiburón de arrecife).
  function tippedFin(m, a, b, apex, color, tip, share = 0.62) {
    const qa = lerp(a, apex, share);
    const qb = lerp(b, apex, share);
    m.membrane(a, b, qb, color);
    m.membrane(a, qb, qa, color);
    m.membrane(qa, qb, apex, tip);
  }

  // Una piraña de lomo plomizo y vientre rojo, mirando hacia +z antes de girarla.
  // Solo gira de a cuartos de vuelta, así los óvalos conservan sus ejes.
  function quipper(m, { spike, dark }, [cx, cy, cz], quarter, size) {
    const turn = (((quarter % 4) + 4) % 4) * (Math.PI / 2);
    const c = Math.round(Math.cos(turn));
    const s = Math.round(Math.sin(turn));
    const at = ([x, y, z]) => [cx + (x * c + z * s) * size, cy + y * size, cz + (z * c - x * s) * size];
    const oval = ([x, y, z], w, h, d, color) => {
      const [px, py, pz] = at([x, y, z]);
      const [rw, rd] = s ? [d, w] : [w, d];
      m.oval(px, py, pz, rw * size, h * size, rd * size, color);
    };
    const back = '#687a85';
    const flank = '#a9b7b4';
    const belly = '#d4462f';
    const fin = '#8e3a35';
    oval([0, 0.02, -0.01], 0.1, 0.19, 0.25, flank);
    oval([0, 0.09, -0.04], 0.085, 0.12, 0.21, back);
    oval([0, -0.045, 0.05], 0.108, 0.13, 0.2, belly);
    // Mandíbula inferior adelantada, con la fila de dientes a la vista.
    oval([0, -0.06, 0.2], 0.08, 0.075, 0.09, belly);
    oval([0, 0.03, 0.19], 0.078, 0.085, 0.08, back);
    for (const x of [-0.04, 0, 0.04]) spike(m, at([x, -0.025, 0.255]), at([x, 0.035, 0.27]), 0.018 * size, '#f4ecd2');
    for (const side of sides) {
      oval([side * 0.066, 0.06, 0.15], 0.034, 0.036, 0.034, { color: '#f0452c', emission: 0.5 });
      oval([side * 0.084, 0.062, 0.155], 0.016, 0.018, 0.016, dark);
      m.membrane(at([side * 0.09, -0.04, 0.06]), at([side * 0.1, -0.08, -0.04]), at([side * 0.2, -0.12, -0.08]), fin);
    }
    // Cola ahorquillada y aleta dorsal.
    m.membrane(at([0, 0.02, -0.2]), at([0, 0.22, -0.45]), at([0, 0.03, -0.34]), belly);
    m.membrane(at([0, 0.02, -0.2]), at([0, 0.03, -0.34]), at([0, -0.18, -0.44]), fin);
    m.membrane(at([0, 0.17, 0.02]), at([0, 0.28, -0.14]), at([0, 0.15, -0.17]), back);
    m.membrane(at([0, -0.15, -0.06]), at([0, -0.23, -0.16]), at([0, -0.11, -0.19]), fin);
  }

  sculptures['giant-crab'] = (m, { trail, spike, dark }) => {
    const shell = '#66774f';
    const ridge = '#8a9a62';
    const claw = '#3f7fb4';
    const tip = '#df5a3a';
    const cream = '#dccc9c';
    // Caparazón ancho y chato con una espina larga a cada lado, como el cangrejo azul.
    m.oval(0, 0.44, -0.06, 0.48, 0.14, 0.33, cream);
    m.oval(0, 0.53, -0.08, 0.56, 0.15, 0.36, shell);
    m.oval(0, 0.62, -0.12, 0.38, 0.08, 0.24, ridge);
    for (const side of sides) {
      spike(m, [side * 0.46, 0.54, 0.02], [side * 0.86, 0.58, 0.1], 0.075, shell);
      for (const x of [0.16, 0.3]) spike(m, [side * x, 0.56, 0.22], [side * (x + 0.04), 0.58, 0.33], 0.04, ridge);
      // Tres patas caminadoras y una pata trasera en forma de remo.
      for (const [z, spread] of [
        [0.08, 0.86],
        [-0.08, 0.92],
        [-0.24, 0.86],
      ]) {
        const knee = [side * spread * 0.8, 0.62, z - 0.08];
        trail(m, [[side * 0.4, 0.48, z], knee, [side * spread, 0.2, z - 0.16]], [0.06, 0.05, 0.016], claw);
      }
      const paddle = [side * 0.58, 0.42, -0.5];
      trail(m, [[side * 0.32, 0.46, -0.3], [side * 0.52, 0.52, -0.42], paddle], [0.06, 0.05, 0.04], claw);
      m.oval(...paddle, 0.11, 0.035, 0.13, cream);
      // Ojos en pedúnculos.
      const eye = [side * 0.13, 0.74, 0.25];
      m.rod([side * 0.1, 0.56, 0.22], eye, 0.035, 0.032, ridge, 6);
      m.oval(...eye, 0.05, 0.055, 0.05, dark);
      // Pinzas alzadas en amenaza: brazo azul, tenaza grande y puntas rojas.
      const elbow = [side * 0.78, 0.64, 0.32];
      const wrist = [side * 0.7, 0.8, 0.56];
      trail(m, [[side * 0.32, 0.5, 0.2], elbow, wrist], [0.085, 0.08, 0.09], claw);
      m.oval(side * 0.68, 0.88, 0.62, 0.16, 0.17, 0.2, claw);
      trail(
        m,
        [
          [side * 0.72, 0.98, 0.72],
          [side * 0.74, 1.12, 0.88],
          [side * 0.64, 1.18, 1.0],
        ],
        [0.1, 0.07, 0.015],
        claw,
      );
      trail(
        m,
        [
          [side * 0.58, 0.86, 0.76],
          [side * 0.5, 0.9, 0.92],
          [side * 0.54, 0.98, 1.0],
        ],
        [0.075, 0.055, 0.012],
        cream,
      );
      spike(m, [side * 0.7, 1.12, 0.9], [side * 0.62, 1.18, 1.04], 0.065, tip);
      spike(m, [side * 0.5, 0.9, 0.9], [side * 0.55, 0.98, 1.03], 0.055, tip);
    }
  };

  sculptures['giant-octopus'] = (m, { glow, dark }) => {
    const skin = '#a6473a';
    const light = '#cd7155';
    const suckers = '#f1cfa0';
    // Manto alto hacia atrás y cabeza baja con los ojos dorados a los lados.
    m.oval(0, 0.48, 0, 0.5, 0.26, 0.48, skin);
    m.oval(0, 0.82, -0.08, 0.42, 0.3, 0.4, skin);
    m.oval(0, 1.24, -0.34, 0.4, 0.5, 0.4, skin);
    m.oval(0.03, 1.42, -0.38, 0.3, 0.3, 0.3, light);
    for (const side of sides) {
      m.oval(side * 0.3, 0.9, 0.2, 0.16, 0.14, 0.14, light);
      m.oval(side * 0.36, 0.91, 0.27, 0.085, 0.07, 0.07, glow('#f2c04f', 0.45));
      m.oval(side * 0.385, 0.91, 0.315, 0.06, 0.02, 0.03, dark);
    }
    // Seis brazos enroscados sobre la peana.
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * (0.62 + i * 0.3);
      const reach = [1.12, 1.24, 1.05, 1.18, 1.26, 1.1][i];
      const lift = [0.34, 0.5, 0.28, 0.44, 0.52, 0.32][i];
      const point = (r, y, bend) => [r * Math.sin(angle + bend), y, r * Math.cos(angle + bend)];
      const arm = roundedTrail(
        m,
        [
          point(0.34, 0.44, -0.08),
          point(0.7, 0.3, -0.12),
          point(reach * 0.92, 0.27, -0.02),
          point(reach, lift, 0.18),
          point(reach * 0.84, lift + 0.12, 0.38),
          point(reach * 0.7, lift - 0.02, 0.44),
        ],
        [0.16, 0.13, 0.1, 0.075, 0.05, 0.01],
        i % 2 ? skin : light,
      );
      for (const [x, y, z, r] of arm.slice(2, 8))
        m.oval(
          x - Math.sin(angle) * r * 0.7,
          y + r * 0.5,
          z - Math.cos(angle) * r * 0.7,
          r * 0.42,
          r * 0.36,
          r * 0.42,
          suckers,
        );
    }
    // Los dos brazos delanteros se alzan sobre la cabeza y se curvan hacia la presa.
    for (const side of sides) {
      const arm = roundedTrail(
        m,
        [
          [side * 0.26, 0.5, 0.34],
          [side * 0.56, 0.7, 0.6],
          [side * 0.8, 1.16, 0.56],
          [side * 0.86, 1.62, 0.36],
          [side * 1.04, 1.9, 0.42],
          [side * 1.2, 1.82, 0.56],
          [side * 1.16, 1.64, 0.6],
        ],
        [0.15, 0.13, 0.11, 0.085, 0.065, 0.045, 0.01],
        side > 0 ? light : skin,
      );
      for (const [x, y, z, r] of arm.slice(4, 15))
        m.oval(x - side * r * 0.55, y - r * 0.1, z + r * 0.55, r * 0.45, r * 0.42, r * 0.38, suckers);
    }
  };

  sculptures['sea-horse'] = (m, { trail, spike, dark }) => {
    const gold = '#eab246';
    const pale = '#f4d27c';
    const fin = '#77c7bf';
    const coral = '#d8627a';
    // Rama de coral que sale de la peana; la cola se enrosca en ella.
    trail(
      m,
      [
        [0.02, 0.19, -0.16],
        [0.05, 0.5, -0.14],
        [-0.02, 0.86, -0.2],
      ],
      [0.07, 0.055, 0.035],
      coral,
    );
    trail(
      m,
      [
        [0.04, 0.42, -0.15],
        [0.2, 0.62, -0.2],
        [0.24, 0.78, -0.16],
      ],
      [0.045, 0.035, 0.02],
      coral,
    );
    m.oval(-0.02, 0.88, -0.2, 0.05, 0.05, 0.05, coral);
    m.oval(0.24, 0.8, -0.16, 0.04, 0.04, 0.04, coral);
    roundedTrail(
      m,
      [
        [0, 0.86, -0.04],
        [0, 0.62, -0.1],
        [0, 0.44, -0.04],
        [0, 0.4, 0.1],
        [0, 0.5, 0.16],
        [0, 0.57, 0.08],
      ],
      [0.12, 0.085, 0.065, 0.055, 0.045, 0.03],
      gold,
    );
    // Vientre abultado hacia adelante, pecho y cuello curvado.
    m.oval(0, 1.02, 0.05, 0.16, 0.25, 0.17, gold);
    m.oval(0, 0.98, 0.13, 0.12, 0.2, 0.1, pale);
    m.oval(0, 1.28, 0.0, 0.14, 0.17, 0.14, gold);
    m.oval(0, 1.5, 0.05, 0.13, 0.13, 0.14, gold);
    for (const y of [0.84, 0.98, 1.12]) m.oval(0, y, 0.17 + (y === 0.98 ? 0.03 : 0), 0.1, 0.025, 0.06, pale);
    // Hocico largo de tubo y corona de púas.
    m.rod([0, 1.48, 0.14], [0, 1.4, 0.42], 0.065, 0.045, gold, 8);
    m.oval(0, 1.4, 0.43, 0.05, 0.045, 0.035, pale);
    spike(m, [0, 1.58, -0.02], [-0.02, 1.76, -0.08], 0.06, gold);
    spike(m, [0, 1.38, -0.12], [0, 1.44, -0.24], 0.045, gold);
    spike(m, [0, 1.2, -0.13], [0, 1.24, -0.24], 0.04, gold);
    for (const side of sides) {
      m.oval(side * 0.1, 1.53, 0.12, 0.04, 0.042, 0.04, dark);
      m.membrane([side * 0.1, 1.36, 0.0], [side * 0.1, 1.28, -0.02], [side * 0.18, 1.3, -0.08], fin);
    }
    // Aleta dorsal translúcida en el lomo.
    m.membrane([0, 1.14, -0.15], [0, 0.88, -0.16], [0, 1.0, -0.36], fin);
    m.membrane([0, 1.14, -0.15], [0, 1.0, -0.36], [0, 1.12, -0.32], fin);
  };

  sculptures['reef-shark'] = (m, { stand, trail, spike, bone, dark }) => {
    const grey = '#7c8994';
    const back = '#5b6874';
    const belly = '#e2dccd';
    const tip = '#25272e';
    const mouth = '#7b3a46';
    stand(m, 0.62, 0, -0.04);
    // Cuerpo fusiforme nadando, apenas curvado; el hocico apunta hacia +z.
    m.oval(0, 0.8, -0.02, 0.21, 0.21, 0.52, grey);
    m.oval(0, 0.88, -0.06, 0.15, 0.13, 0.42, back);
    m.oval(0, 0.71, 0.04, 0.17, 0.12, 0.44, belly);
    m.oval(0, 0.8, 0.42, 0.18, 0.16, 0.27, grey);
    m.oval(0, 0.82, 0.6, 0.11, 0.09, 0.14, grey);
    m.oval(0, 0.7, 0.44, 0.14, 0.06, 0.2, mouth);
    m.oval(0, 0.66, 0.42, 0.13, 0.045, 0.18, belly);
    for (const side of sides) {
      for (const z of [0.5, 0.56]) spike(m, [side * 0.07, 0.69, z], [side * 0.07, 0.74, z + 0.02], 0.022, bone);
      m.oval(side * 0.13, 0.84, 0.54, 0.035, 0.035, 0.035, dark);
      for (const z of [0.2, 0.26, 0.32])
        m.rod([side * 0.2, 0.86, z], [side * 0.2, 0.74, z + 0.02], 0.014, 0.014, back, 6);
      // Aletas pectorales largas con la punta negra.
      tippedFin(m, [side * 0.16, 0.72, 0.26], [side * 0.17, 0.73, 0.04], [side * 0.62, 0.52, -0.1], grey, tip);
    }
    // Cola curvada hacia un costado y aleta caudal en media luna.
    trail(
      m,
      [
        [0, 0.8, -0.42],
        [0.06, 0.81, -0.72],
        [0.15, 0.82, -0.98],
      ],
      [0.15, 0.085, 0.04],
      grey,
    );
    tippedFin(m, [0.13, 0.84, -0.92], [0.16, 0.82, -1.02], [0.24, 1.2, -1.2], back, tip, 0.55);
    tippedFin(m, [0.13, 0.8, -0.92], [0.16, 0.82, -1.02], [0.21, 0.52, -1.12], grey, tip, 0.5);
    m.rod([0.15, 0.84, -0.97], [0.24, 1.2, -1.2], 0.035, 0.008, tip, 6);
    m.rod([0.15, 0.8, -0.97], [0.21, 0.52, -1.12], 0.03, 0.008, tip, 6);
    // Dorsal alta, punta negra, y una segunda dorsal chica.
    tippedFin(m, [0, 0.98, 0.18], [0, 0.97, -0.2], [0, 1.34, -0.2], back, tip);
    m.rod([0, 0.98, 0.16], [0, 1.3, -0.18], 0.035, 0.01, back, 6);
    m.membrane([0.03, 0.85, -0.6], [0.06, 0.84, -0.76], [0.07, 0.98, -0.78], back);
    tippedFin(m, [0.02, 0.66, -0.46], [0.05, 0.68, -0.62], [0.06, 0.52, -0.66], grey, tip, 0.5);
  };

  sculptures['killer-whale'] = (m, { stand, trail, spike, bone }) => {
    const black = '#353a48';
    const white = '#eceee8';
    const saddle = '#8f98a4';
    const mouth = '#b25f6b';
    stand(m, 0.64, 0, 0);
    // Cuerpo macizo, cabeza redonda; vientre y barbilla blancos.
    m.oval(0, 0.92, -0.04, 0.36, 0.34, 0.8, black);
    m.oval(0, 0.79, 0.14, 0.29, 0.21, 0.64, white);
    m.oval(0, 0.94, 0.66, 0.3, 0.28, 0.34, black);
    m.oval(0, 0.92, 0.88, 0.2, 0.18, 0.18, black);
    m.oval(0, 0.79, 0.78, 0.23, 0.12, 0.25, white);
    // Boca entreabierta con dientes cónicos.
    m.oval(0, 0.84, 0.92, 0.16, 0.035, 0.12, mouth);
    for (const side of sides) {
      for (const z of [0.86, 0.94, 1.0])
        spike(m, [side * (0.13 - (z - 0.86) * 0.5), 0.84, z], [side * (0.13 - (z - 0.86) * 0.5), 0.89, z], 0.02, bone);
      // Mancha blanca sobre el ojo, bien grande para que se lea de lejos.
      m.oval(side * 0.24, 1.03, 0.62, 0.08, 0.075, 0.15, white);
      // Mancha blanca del flanco que sube hacia la cola.
      m.oval(side * 0.24, 0.84, -0.5, 0.12, 0.13, 0.2, white);
      // Aletas pectorales anchas, en forma de paleta.
      m.offset(side * 0.4, 0.7, 0.32, side, -0.45);
      m.oval(0.14, 0, -0.04, 0.24, 0.05, 0.15, black);
      m.offset(0, 0, 0);
    }
    // Montura gris detrás de la dorsal.
    m.oval(0, 1.2, -0.26, 0.2, 0.09, 0.24, saddle);
    // Dorsal alta y recta, la firma del macho.
    m.membrane([0, 1.22, 0.14], [0, 1.2, -0.3], [0, 2.02, -0.22], black);
    m.membrane([0.02, 1.22, 0.14], [0.02, 1.2, -0.3], [0.02, 2.02, -0.22], black);
    m.rod([0, 1.22, 0.12], [0, 2.0, -0.21], 0.05, 0.012, black, 7);
    // Pedúnculo que sube y aletas caudales horizontales.
    trail(
      m,
      [
        [0, 0.96, -0.72],
        [0, 1.06, -1.08],
        [0, 1.22, -1.36],
      ],
      [0.27, 0.15, 0.07],
      black,
    );
    for (const side of sides) {
      m.membrane([0, 1.22, -1.32], [side * 0.5, 1.26, -1.62], [0, 1.24, -1.5], black);
      m.membrane([0, 1.22, -1.32], [side * 0.18, 1.22, -1.3], [side * 0.5, 1.26, -1.62], black);
    }
  };

  sculptures.plesiosaurus = (m, { trail, spike, eyes, bone, dark }) => {
    const skin = '#5c8a78';
    const back = '#3f675b';
    const belly = '#d4c597';
    // Cuerpo ancho y chato apoyado en la peana.
    m.oval(0, 0.5, -0.12, 0.42, 0.24, 0.6, skin);
    m.oval(0, 0.4, -0.08, 0.36, 0.15, 0.52, belly);
    // Cuatro aletas en remo, barridas hacia atrás.
    for (const side of sides) {
      for (const [z, reach, drop] of [
        [0.26, 0.74, 0.3],
        [-0.42, 0.6, 0.26],
      ]) {
        m.offset(side * 0.3, 0.44, z, side, drop);
        m.oval(reach * 0.5, 0, -0.04, reach * 0.52, 0.05, 0.15, back);
        m.oval(reach * 0.42, 0.025, 0, reach * 0.4, 0.04, 0.1, skin);
        m.offset(0, 0, 0);
      }
    }
    // Cola corta.
    trail(
      m,
      [
        [0, 0.5, -0.68],
        [0.06, 0.42, -0.98],
        [0.14, 0.34, -1.2],
      ],
      [0.19, 0.1, 0.02],
      skin,
    );
    // Cuello larguísimo en S y cabeza chica con dientes.
    roundedTrail(
      m,
      [
        [0, 0.6, 0.38],
        [0, 0.88, 0.66],
        [0, 1.32, 0.7],
        [0, 1.68, 0.54],
        [0, 1.86, 0.64],
      ],
      [0.2, 0.14, 0.11, 0.095, 0.09],
      skin,
    );
    m.oval(0, 1.9, 0.76, 0.12, 0.1, 0.17, skin);
    m.oval(0, 1.84, 0.86, 0.08, 0.04, 0.14, belly);
    m.oval(0, 1.93, 0.92, 0.075, 0.055, 0.1, skin);
    for (const side of sides) {
      for (const z of [0.84, 0.92]) spike(m, [side * 0.06, 1.87, z], [side * 0.07, 1.8, z + 0.02], 0.018, bone);
      m.oval(side * 0.09, 1.96, 0.78, 0.03, 0.03, 0.03, dark);
    }
    eyes(m, 0, 1.97, 0.8, 0.09, 0.022, '#f0bd62');
  };

  sculptures.quipper = (m, kit) => {
    kit.stand(m, 0.62, 0, -0.04);
    quipper(m, kit, [0, 0.82, 0], 0, 1.55);
  };

  sculptures['swarm-of-quippers'] = (m, kit) => {
    const water = '#3c8ea0';
    const foam = '#a9dfe2';
    // Agua revuelta en la peana: el cardumen la agita al girar.
    m.oval(0, 0.215, 0, 0.62, 0.035, 0.62, water);
    for (const [x, z, r] of [
      [-0.4, 0.22, 0.07],
      [0.36, -0.3, 0.06],
      [0.1, 0.44, 0.05],
      [-0.16, -0.42, 0.06],
    ])
      m.oval(x, 0.25, z, r, 0.03, r * 1.3, foam);
    // Siete pirañas en círculo a distintas alturas, cada una sobre su varilla.
    for (const [x, y, z, quarter] of [
      [0, 0.5, 0.36, 1],
      [0.36, 0.72, 0.06, 2],
      [0.12, 0.98, -0.34, 3],
      [-0.34, 0.64, -0.16, 0],
      [-0.2, 1.12, 0.22, 1],
      [0.3, 1.3, 0.3, 2],
      [-0.06, 1.48, -0.06, 0],
    ]) {
      kit.stand(m, y - 0.08, x, z);
      quipper(m, kit, [x, y, z], quarter, 0.78);
    }
  };
})(globalThis);
