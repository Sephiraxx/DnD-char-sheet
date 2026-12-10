/* Esculturas del SRD: mantoscuro (lote 12). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  sculptures.cloaker = (m, { stand, trail, spike, eyes, glow, bone }) => {
    const hide = '#2a2430';
    const ridge = '#3f3346';
    const under = '#b9ad9c';
    const eye = glow('#e2483d', 0.88);

    // Flota sobre una peana transparente con el manto desplegado como una capa.
    stand(m, 0.72, 0, -0.02);

    // Cuerpo central de manta: dorso violáceo oscuro y vientre pálido acanalado debajo.
    m.oval(0, 0.84, -0.04, 0.34, 0.14, 0.44, under);
    m.oval(0, 1.0, 0.18, 0.22, 0.14, 0.2, under);
    for (const z of [-0.22, -0.04, 0.12]) {
      m.oval(0, 0.79, z, 0.26, 0.045, 0.055, ridge);
    }
    m.oval(0, 0.99, -0.04, 0.36, 0.22, 0.49, hide);
    m.oval(0, 1.15, 0.0, 0.25, 0.17, 0.4, ridge);

    // Capucha alta al frente-arriba con cuello en pico y ojos rojos bien despejados.
    m.oval(0, 1.31, 0.22, 0.22, 0.19, 0.22, hide);
    m.oval(0, 1.42, 0.12, 0.18, 0.14, 0.2, ridge);
    m.oval(0, 1.46, -0.02, 0.13, 0.11, 0.16, ridge);
    eyes(m, 0, 1.36, 0.4, 0.1, 0.048, eye);

    for (const s of sides) {
      // Solapas lisas de la capucha que bajan desde la cima hacia los hombros.
      const hoodPeak = [0, 1.5, 0.04];
      const lapel = [s * 0.24, 1.36, 0.22];
      const shoulder = [s * 0.24, 1.18, 0.18];
      const backNeck = [s * 0.18, 1.28, -0.18];
      m.membrane(hoodPeak, lapel, shoulder, ridge);
      m.membrane(hoodPeak, shoulder, backNeck, ridge);
      m.rod(lapel, shoulder, 0.048, 0.055, ridge, 7);

      // Alas de manta abiertas como una capa amplia y festoneada, con puntas agudas.
      const elbow = [s * 0.68, 1.24, 0.3];
      const tip = [s * 1.16, 1.18, 0.22];
      const outer = [s * 1.02, 0.94, -0.18];
      const lobe = [s * 0.72, 0.78, -0.46];
      const hem = [s * 0.34, 0.72, -0.58];
      const spineRear = [0, 0.82, -0.5];
      const arch = [s * 0.56, 1.16, -0.04];
      const backRoot = [s * 0.18, 0.9, -0.42];

      const topEdge = [shoulder, elbow, tip, outer, lobe, hem, spineRear];
      for (let i = 1; i < topEdge.length; i++) {
        m.membrane(arch, topEdge[i - 1], topEdge[i], i < 3 ? ridge : hide);
      }
      m.membrane(shoulder, arch, backRoot, hide);
      m.membrane(backRoot, arch, hem, hide);
      m.membrane(backRoot, hem, spineRear, hide);

      // Nervaduras del dorso de la capa y borde delantero armado.
      m.rod(shoulder, elbow, 0.08, 0.06, ridge, 7);
      m.rod(elbow, tip, 0.06, 0.025, ridge, 7);
      m.rod(arch, outer, 0.038, 0.016, ridge, 6);
      m.rod(arch, lobe, 0.036, 0.016, hide, 6);

      // Envés pálido acanalado asomando por los bordes curvos y bajo las alas.
      const uRoot = [s * 0.18, 0.82, 0.12];
      const uBack = [s * 0.14, 0.78, -0.34];
      const uMid = [s * 0.48, 0.92, -0.04];
      const uRim = [
        [s * 0.25, 1.11, 0.23],
        [s * 0.7, 1.18, 0.35],
        [s * 1.2, 1.14, 0.25],
        [s * 1.06, 0.9, -0.19],
        [s * 0.75, 0.74, -0.49],
        [s * 0.36, 0.68, -0.61],
        [0, 0.76, -0.52],
      ];
      for (let i = 1; i < uRim.length; i++) {
        m.membrane(uMid, uRim[i - 1], uRim[i], under);
      }
      m.membrane(uRoot, uRim[0], uMid, under);
      m.membrane(uRoot, uMid, uBack, under);
      m.membrane(uBack, uMid, uRim.at(-1), under);

      for (const target of [uRim[1], uRim[2], uRim[3], uRim[4]]) {
        m.rod(uRoot, mix(uRoot, target, 0.94), 0.034, 0.018, under, 6);
      }

      // Hilera de espolones óseos en el borde delantero y lateral de cada ala.
      for (const [a, b, t, outX, outY, outZ] of [
        [shoulder, elbow, 0.62, 0.06, 0.03, 0.13],
        [elbow, tip, 0.48, 0.1, 0.03, 0.11],
        [elbow, tip, 0.9, 0.13, 0.02, 0.04],
        [tip, outer, 0.55, 0.13, -0.02, -0.06],
      ]) {
        const base = mix(a, b, t);
        spike(m, base, [base[0] + s * outX, base[1] + outY, base[2] + outZ], 0.038, bone);
      }
    }

    // Cola larga y curva como un látigo detrás del cuerpo.
    trail(
      m,
      [
        [0, 0.88, -0.42],
        [-0.12, 0.78, -0.7],
        [-0.34, 0.7, -0.94],
        [-0.62, 0.7, -1.04],
        [-0.86, 0.78, -0.92],
        [-0.96, 0.94, -0.68],
        [-0.88, 1.1, -0.44],
        [-0.74, 1.18, -0.3],
      ],
      [0.09, 0.068, 0.054, 0.044, 0.036, 0.028, 0.02, 0.008],
      hide,
    );
    trail(
      m,
      [
        [0, 0.94, -0.38],
        [-0.12, 0.83, -0.68],
        [-0.34, 0.74, -0.92],
      ],
      [0.055, 0.042, 0.028],
      ridge,
    );
  };
})(globalThis);
