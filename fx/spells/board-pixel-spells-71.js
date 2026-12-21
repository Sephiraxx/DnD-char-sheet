/* Pixel class abilities, batch 71: core class abilities every member of a class gets (Second Wind,
   Action Surge, Lay on Hands, Divine Smite, Wild Shape, Flurry of Blows, Cunning Action…).
   Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { C, CELL, PAL, icon, show, ring, line, speck, motes, fadeIn, fadeOut, burst, mark, crown, pillars, zigzag } =
    A;
  const { GOLD, SUN, LIFE, ARCANE, NATURE, WAR, DEATH, PEACE, SILVER, SHADOW, GRAVE } = PAL;
  const MONK = ['#18243a', '#2f5f8a', '#56a0c8', '#9fdcf0', '#e2f8ff', '#ffffff'];
  const ROGUE = ['#14161c', '#3a3f4c', '#6a7284', '#a6aebe', '#dde2ea', '#ffffff'];
  const INVENT = ['#2a1e10', '#7a5222', '#c8862e', '#f0c060', '#fff0c0', '#ffffff'];

  Object.assign(A.ICONS, {
    hand: [
      '..4.4.4..',
      '..4.4.4.4',
      '..4.4.4.4',
      '.44444444',
      '.4555554.',
      '44555554.',
      '.4555554.',
      '..45554..',
      '..44444..',
    ],
    paw: ['.44...44.', '4554.4554', '.44...44.', '...444...', '..45554..', '.4555554.', '.4555554.', '..44444..'],
    bulb: ['..444..', '.45554.', '4555554', '4555554', '.45554.', '..454..', '..222..', '..222..'],
    mushroom: ['..44444..', '.4553554.', '455555554', '444444444', '...454...', '...454...', '..44444..'],
    cannon: ['.......44', '.....4454', '...44555.', '.4455554.', '4555554..', '.44.44...', '4224224..', '.44..44..'],
    fist: ['.3.3.3.3.', '353535353', '333333333', '334444433', '.3333333.', '..33333..'],
    arrow: ['.......45', '......45.', '.....45..', '4...45...', '.4.45....', '..45.....', '.454.....', '4.4......'],
    wind: ['.444444..', '4.....54.', '.....454.', '44445544.', '.........', '.4444444.', '4......54', '.444445..'],
    boot: ['..4444.', '..4554.', '..4554.', '..4554.', '.45554.', '4555554', '4444444'],
  });

  // Speed lines sweeping past a figure.
  function streaks(F, t, pal, alpha, n = 5, dir = 1) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const y = F.y - 4 - i * 6,
        x = F.x + dir * (((t / 3 + i * 17) % 44) - 22);
      line({ x: x - dir * 10, y }, { x, y }, pal, 1, i % 2 ? 3 : 5);
    }
  }
  // Wind curling up around a figure.
  function swirl(F, t, pal, alpha, rise = 28) {
    if (alpha <= 0) return;
    for (let i = 0; i < 12; i++) {
      const q = (t / 900 + i / 12) % 1,
        a = q * 9 + i;
      speck(F.x + Math.cos(a) * (12 - q * 4), F.y + Math.sin(a) * 4 - q * rise, pal, q < 0.6 ? 2 : 1, i % 3 ? 4 : 5);
    }
  }
  // A faint copy of the figure stepping aside (afterimage).
  function ghost(F, t, pal, alpha, dx) {
    if (alpha <= 0) return;
    const flicker = Math.floor(t / 70) % 3 === 0 ? 0.25 : 0.5;
    show(icon('figure', pal, 3), F.x + dx, F.y - 14, Math.min(alpha, flicker));
  }

  // ================================================================ fighter
  // Second Wind: a green gust spirals up the fighter, a plus sign of breath restored overhead.
  FX.register(
    'cf-second-wind',
    crown({ pal: LIFE, icon: 'wind', motes: 9, wrap: (s, T, F, t, a) => swirl(F, t, LIFE, a) }),
  );

  // Action Surge: a crack of red lightning overhead, a double shockwave and speed lines: go again.
  FX.register(
    'cf-action-surge',
    crown({
      pal: WAR,
      icon: 'bolt',
      scale: 3,
      kind: 'blast',
      stop: 90,
      hold: 1000,
      wrap(s, T, F, t, a) {
        if (t < 0) return;
        for (const lag of [0, 160]) {
          const q = (t - lag) / 360;
          if (q > 0 && q < 1) ring(F.x, F.y, 10 + q * 26, WAR, 1 - q, 2);
        }
        streaks(F, t, WAR, a);
      },
    }),
  );

  // Indomitable: a silver shield slams down over the fighter and pillars of will stand around them.
  FX.register(
    'cf-indomitable',
    crown({ pal: SILVER, icon: 'shield', wrap: (s, T, F, t, a) => pillars(T, F, t, SILVER, a, 8, 26) }),
  );

  // ================================================================ paladin
  // Lay on Hands: a golden hand glows over the ally and warm light rises off them.
  FX.register(
    'cf-lay-on-hands',
    crown({ pal: GOLD, icon: 'hand', motes: 10, wrap: (s, T, F, t, a) => pillars(T, F, t, GOLD, a, 6, 18) }),
  );

  // Divine Sense: a golden eye opens over the paladin and a dashed sense-wave sweeps 60 ft.
  FX.register(
    'cf-divine-sense',
    burst({
      pal: GOLD,
      icon: 'eye',
      kind: 'soft',
      stop: 50,
      radius: 12,
      dashed: true,
      star: false,
      waves: [
        [0, 2],
        [260, 1],
      ],
    }),
  );

  // Cleansing Touch: a white hand over the ally; dark motes of the curse lift away and break up.
  FX.register(
    'cf-cleansing-touch',
    crown({
      pal: PEACE,
      icon: 'hand',
      wrap(s, T, F, t) {
        if (t < 0) return;
        for (let i = 0; i < 7; i++) {
          const q = k.clamp((t - i * 60) / 700);
          if (q > 0 && q < 1) speck(T.x + Math.cos(i * 2.4) * (6 + q * 16), T.y - q * 22, SHADOW, q < 0.5 ? 2 : 1, 3);
        }
      },
    }),
  );

  // Divine Smite: a column of radiant light crashes onto the struck creature.
  FX.register(
    'cf-divine-smite',
    mark({
      pal: SUN,
      travel: 160,
      stop: 160,
      power: 0.1,
      starSize: 36,
      hold: 1000,
      extra(s, T, t, F) {
        const a = fadeOut(t, 260, 300);
        if (a <= 0) return;
        const w = 10 * a;
        for (let y = F.y - 60; y <= F.y; y += 2) {
          k.dot(T.x, y, SUN[0], Math.round(w) + 2);
          k.dot(T.x, y, y % 4 ? SUN[4] : SUN[5], Math.max(1, Math.round(w)));
        }
        ring(F.x, F.y, 10 + 14 * k.ease(fadeIn(t, 200)), SUN, a, 3);
      },
    }),
  );

  // ================================================================ druid
  // Wild Shape: a whirl of leaves wraps the druid and a beast's paw print takes their place.
  FX.register(
    'cf-wild-shape',
    crown({ pal: NATURE, icon: 'paw', scale: 3, hold: 1300, wrap: (s, T, F, t, a) => swirl(F, t, NATURE, a, 34) }),
  );

  // Fungal Infestation: a mushroom sprouts on the fallen creature in a ring of spores.
  FX.register(
    'cf-fungal-infestation',
    mark({
      pal: DEATH,
      icon: 'mushroom',
      sigil: true,
      kind: 'soft',
      power: 0,
      hold: 1200,
      extra: (s, T, t, F) => motes(F.x, F.y - 4, t, DEATH, 31, 10, 14, 22, 700),
    }),
  );

  // ================================================================ wizard / artificer
  // Arcane Recovery: spell-slot gems circle the wizard and slot back into the book.
  FX.register(
    'cf-arcane-recovery',
    crown({
      pal: ARCANE,
      icon: 'book',
      hold: 1300,
      wrap(s, T, F, t, a) {
        if (t < 0 || a <= 0) return;
        const r = 14 * (1 - k.ease(k.clamp((t - 400) / 600)));
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * k.tau + t / 300;
          speck(T.x + Math.cos(ang) * r, T.y - 28 + Math.sin(ang) * r * 0.5, ARCANE, 3, i % 2 ? 4 : 5);
        }
      },
    }),
  );

  // Flash of Genius: a light bulb pops over the ally with a bright star.
  FX.register('cf-flash-of-genius', crown({ pal: INVENT, icon: 'bulb', scale: 3, starSize: 28, hold: 900 }));

  // Eldritch Cannon: a small cannon thumps down a square beside the artificer in a puff of smoke.
  FX.register(
    'cf-eldritch-cannon',
    crown({
      pal: INVENT,
      kind: 'blast',
      stop: 70,
      hold: 1400,
      wrap(s, T, F, t, a) {
        if (t < -100) return;
        const x = F.x + CELL,
          drop = (1 - k.ease(fadeIn(t + 100, 220))) * 24;
        ring(x, F.y, 9, INVENT, a, 2, true);
        show(icon('cannon', INVENT, 2), x, F.y - 8 - drop, a);
        if (t > 0) motes(x, F.y - 2, t, GRAVE, 9, 8, 12, 14, 500);
      },
    }),
  );

  // ================================================================ monk
  // Flurry of Blows: two fists land in quick succession on the target.
  const flurry = mark({
    pal: MONK,
    icon: 'fist',
    travel: 160,
    stop: 70,
    power: 0.05,
    hold: 900,
    extra(s, T, t) {
      const second = s.hits[1];
      if (!second || s.c.t < second.at) return;
      const e = s.real(second);
      k.drawHit(k.hitStyle('cf71:flurry2', MONK, { S: 24, spikes: 4, jag: 0.3 }), { x: T.x + 6, y: T.y - 4 }, e);
      show(icon('fist', MONK, 2), T.x + 12, T.y - 18, fadeOut(e, 300));
    },
  });
  flurry.beats = event => [
    { at: C + 160, stop: 70, target: event.targets?.[0] ?? null, kind: 'hit', power: 0.05 },
    { at: C + 360, stop: 70, target: event.targets?.[0] ?? null, kind: 'hit', power: 0.05 },
  ];
  FX.register('cf-flurry-of-blows', flurry);

  // Martial Arts: a quick bonus punch.
  FX.register(
    'cf-martial-arts',
    mark({ pal: MONK, icon: 'fist', travel: 140, stop: 60, power: 0.05, starSize: 22, hold: 700 }),
  );

  // Patient Defense: blue afterimages slide off to either side of the monk.
  FX.register(
    'cf-patient-defense',
    crown({
      pal: MONK,
      icon: 'shield',
      hold: 1200,
      wrap(s, T, F, t, a) {
        ghost(F, t, MONK, a, -8 - 6 * k.ease(fadeIn(t, 300)));
        ghost(F, t + 35, MONK, a, 8 + 6 * k.ease(fadeIn(t, 300)));
      },
    }),
  );

  // Step of the Wind: wind under the monk's feet and long speed streaks.
  FX.register(
    'cf-step-of-the-wind',
    crown({
      pal: MONK,
      icon: 'wind',
      wrap(s, T, F, t, a) {
        swirl(F, t, MONK, a, 16);
        streaks(F, t, MONK, a, 6);
      },
    }),
  );

  // Deflect Missiles: an arrow streaks in, a silver flash at the hand, and it spins away.
  FX.register(
    'cf-deflect-missiles',
    crown({
      pal: SILVER,
      kind: 'hit',
      stop: 80,
      hold: 900,
      wrap(s, T, F, t) {
        const hand = s.pose.hand ? k.P(s.pose.hand) : T;
        if (t < 0) {
          const q = k.clamp((t + 200) / 200);
          show(icon('arrow', SILVER, 2), hand.x + 40 * (1 - q), hand.y - 24 * (1 - q), 1);
        } else if (t < 500) show(icon('arrow', SILVER, 2), hand.x - t * 0.08, hand.y - 10 - t * 0.06, fadeOut(t, 250));
      },
    }),
  );

  // ================================================================ rogue
  // Cunning Action, Dash: boots overhead and long grey speed streaks.
  FX.register(
    'cf-cunning-dash',
    crown({ pal: ROGUE, icon: 'boot', motes: 0, wrap: (s, T, F, t, a) => streaks(F, t, ROGUE, a, 6) }),
  );

  // Cunning Action, Disengage: a puff of smoke, the rogue slips out of it.
  FX.register(
    'cf-cunning-disengage',
    crown({
      pal: ROGUE,
      motes: 0,
      hold: 900,
      wrap(s, T, F, t, a) {
        if (t < 0) return;
        for (let i = 0; i < 9; i++) {
          const ang = (i / 9) * k.tau,
            r = 6 + k.ease(k.clamp(t / 500)) * 14;
          k.disc(F.x + Math.cos(ang) * r, F.y - 6 + Math.sin(ang) * r * 0.5, 4 * a, ROGUE[2]);
          k.disc(F.x + Math.cos(ang) * r, F.y - 7 + Math.sin(ang) * r * 0.5, 2.5 * a, ROGUE[4]);
        }
      },
    }),
  );

  // Cunning Action, Hide: a grey hood of shadow falls over the rogue.
  FX.register(
    'cf-cunning-hide',
    crown({
      pal: ROGUE,
      motes: 0,
      hold: 1200,
      wrap(s, T, F, t, a) {
        if (t > 0) show(icon('hood', SHADOW, 2), T.x, T.y - 2, Math.min(a, 0.75));
        swirl(F, t, SHADOW, a, 20);
      },
    }),
  );

  // Uncanny Dodge: the rogue blurs aside as a hit glances off.
  FX.register(
    'cf-uncanny-dodge',
    crown({
      pal: ROGUE,
      kind: 'hit',
      stop: 70,
      hold: 900,
      wrap: (s, T, F, t, a) => ghost(F, t, ROGUE, a, -10 * k.ease(fadeIn(t, 160))),
    }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
