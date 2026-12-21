/* Pixel class abilities, batch 73: remaining cleric and paladin abilities, and the fighter subclasses
   (Battle Master maneuvers, Rune Knight runes, Echo Knight, Psi Warrior…). Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { CELL, PAL, icon, show, ring, line, speck, fadeIn, fadeOut, burst, mark, crown, pillars, zigzag } = A;
  const {
    GOLD,
    SUN,
    ARCANE,
    PSY,
    STORM,
    SHADOW,
    WAR,
    GRAVE,
    ORDER,
    PEACE,
    DUSK,
    SILVER,
    FEY,
    DREAD,
    CROWN,
    GLORY,
    VENGE,
  } = PAL;
  const BEAST = ['#2a1a0e', '#6a4424', '#a8763e', '#dcb070', '#f6e2bc', '#ffffff'];
  const FROST = ['#10243a', '#2a5a8a', '#5aa6d8', '#a8e4ff', '#e8faff', '#ffffff'];

  Object.assign(A.ICONS, {
    // Also in batch 71; repeated so this batch depends only on the kit in 70.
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
    boot: ['..4444.', '..4554.', '..4554.', '..4554.', '.45554.', '4555554', '4444444'],
    fist: ['.3.3.3.3.', '353535353', '333333333', '334444433', '.3333333.', '..33333..'],
    arrow: ['.......45', '......45.', '.....45..', '4...45...', '.4.45....', '..45.....', '.454.....', '4.4......'],
    wing: ['4........', '54.......', '554......', '5554.....', '55554....', '555554...', '4555554..', '.4444444.'],
    flag: ['4444444.', '4555554.', '4553554.', '4555554.', '4444444.', '4.......', '4.......', '4.......'],
    brain: ['..44444..', '.4535354.', '453535354', '455353554', '453535354', '.4555554.', '..4...4..'],
    rune: ['.3333333.', '3.......3', '3..353..3', '3.3.5.3.3', '3..353..3', '3...5...3', '3.......3', '.3333333.'],
    link: ['.444..444.', '4...44...4', '4..4..4..4', '4...44...4', '.444..444.'],
  });

  // A faint copy of a figure (echo, decoy, afterimage).
  function ghost(F, t, pal, alpha, dx, dy = 0) {
    if (alpha <= 0) return;
    const flicker = Math.floor(t / 80) % 3 === 0 ? 0.5 : 0.75;
    show(icon('figure', pal, 3), F.x + dx, F.y - 14 + dy, Math.min(alpha, flicker));
  }
  function streaks(F, t, pal, alpha, n = 5) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const y = F.y - 4 - i * 6,
        x = F.x + (((t / 3 + i * 17) % 44) - 22);
      line({ x: x - 10, y }, { x, y }, pal, 1, i % 2 ? 3 : 5);
    }
  }
  function flames(F, t, pal, alpha, n = 7, h = 18) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * k.tau,
        x = F.x + Math.cos(a) * 10,
        y = F.y + Math.sin(a) * 4;
      if (Math.sin(a) < -0.3) continue;
      const len = h * (0.5 + 0.5 * Math.abs(Math.sin(t / 110 + i * 1.7))) * alpha;
      line({ x, y }, { x: x + Math.sin(t / 90 + i) * 2, y: y - len }, pal, 2, i % 2 ? 3 : 4);
    }
  }
  // A rune glyph that spins in on the figure's chest.
  const rune = (pal, extra = {}) => crown({ pal, icon: 'rune', scale: 3, motes: 9, ...extra });

  // ================================================================ cleric
  // Visions of the Past: a far-seeing eye over the cleric, ghostly echoes drifting around.
  FX.register(
    'cf-visions-of-the-past',
    crown({
      pal: ARCANE,
      icon: 'eye',
      hold: 1400,
      wrap: (s, T, F, t, a) => [-1, 1].forEach(d => ghost(F, t, ARCANE, a * 0.75, d * CELL)),
    }),
  );
  // Warding Flare: a flash of holy light dazzles the attacker.
  FX.register('cf-warding-flare', mark({ pal: SUN, icon: 'holy', kind: 'soft', power: 0, travel: 120, starSize: 34 }));
  // Wrath of the Storm: thunder answers the attacker with a bolt from the cleric.
  FX.register(
    'cf-wrath-of-the-storm',
    mark({
      pal: STORM,
      icon: 'bolt',
      travel: 180,
      stop: 120,
      link: (s, hand, T, q, t) => zigzag(hand, { x: k.mix(hand.x, T.x, q), y: k.mix(hand.y, T.y, q) }, STORM, 3, t),
    }),
  );
  // War Priest: a sword flashes overhead for the bonus attack.
  FX.register('cf-war-priest', crown({ pal: WAR, icon: 'sword', kind: 'hit', stop: 70 }));
  // Eyes of the Grave: a grey eye opens and a dashed wave seeks the undead 60 ft out.
  FX.register(
    'cf-eyes-of-the-grave',
    burst({
      pal: GRAVE,
      icon: 'eye',
      kind: 'soft',
      stop: 50,
      radius: 12,
      dashed: true,
      star: false,
      waves: [
        [0, 2],
        [240, 1],
      ],
    }),
  );
  // Sentinel at Death's Door: a grey shield turns the killing blow aside from the ally.
  FX.register(
    'cf-sentinel-at-deaths-door',
    crown({
      pal: GRAVE,
      icon: 'shield',
      kind: 'hit',
      stop: 90,
      wrap: (s, T, F, t, a) => pillars(T, F, t, GRAVE, a, 6, 18),
    }),
  );
  // Embodiment of the Law: golden scales over the cleric, order made flesh.
  FX.register('cf-embodiment-of-the-law', crown({ pal: ORDER, icon: 'scales', scale: 3 }));
  // Emboldening Bond: chain links of light join the allies around the cleric.
  FX.register(
    'cf-emboldening-bond',
    burst({ pal: PEACE, icon: 'link', kind: 'soft', stop: 50, radius: 3, waves: [[0, 2]] }),
  );
  // Steps of Night: dusk wings unfold and the cleric rises into the dark.
  FX.register(
    'cf-steps-of-night',
    crown({
      pal: DUSK,
      icon: 'moon',
      wrap: (s, T, F, t, a) => [-1, 1].forEach(d => show(icon('wing', DUSK, 2), T.x + d * 12, T.y - 6, a)),
    }),
  );

  // ================================================================ paladin
  // Holy Nimbus: a blazing nimbus of radiance flares 30 ft around the paladin.
  FX.register(
    'cf-holy-nimbus',
    burst({
      pal: SUN,
      icon: 'holy',
      rays: 12,
      flash: '#fff4c0',
      waves: [
        [0, 3],
        [160, 2],
      ],
    }),
  );
  // Undying Sentinel: green life floods back up the paladin as they refuse to fall.
  FX.register(
    'cf-undying-sentinel',
    crown({ pal: FEY, icon: 'leaf', scale: 3, motes: 12, wrap: (s, T, F, t, a) => pillars(T, F, t, FEY, a, 8, 22) }),
  );
  // Elder Champion: an ancient laurel crown and green-gold pillars of the old ways.
  FX.register(
    'cf-elder-champion',
    crown({
      pal: FEY,
      icon: 'laurel',
      scale: 3,
      kind: 'blast',
      stop: 80,
      hold: 1300,
      wrap: (s, T, F, t, a) => pillars(T, F, t, FEY, a, 10, 30),
    }),
  );
  // Dread Lord: a skull of shadow and a black aura spreading 30 ft.
  FX.register('cf-dread-lord', burst({ pal: DREAD, icon: 'skull', rays: 10, flash: '#1a0206' }));
  // Exalted Champion: the crown again, now with a royal burst.
  FX.register(
    'cf-exalted-champion',
    burst({
      pal: CROWN,
      icon: 'crown',
      rays: 12,
      flash: '#fff0b0',
      waves: [
        [0, 3],
        [150, 2],
      ],
    }),
  );
  // Glorious Defense: a gold-and-blue shield flashes in front of the ally.
  FX.register('cf-glorious-defense', crown({ pal: GLORY, icon: 'shield', kind: 'hit', stop: 80, starSize: 28 }));
  // Living Legend: a great laurel and a column of glory around the paladin.
  FX.register(
    'cf-living-legend',
    crown({
      pal: GLORY,
      icon: 'laurel',
      scale: 3,
      hold: 1300,
      wrap: (s, T, F, t, a) => pillars(T, F, t, GLORY, a, 10, 30),
    }),
  );
  // Mortal Bulwark: the watcher's eye opens and silver light stands guard.
  FX.register(
    'cf-mortal-bulwark',
    crown({ pal: SILVER, icon: 'eye', scale: 3, wrap: (s, T, F, t, a) => pillars(T, F, t, SILVER, a, 8, 24) }),
  );
  // Avenging Angel: crimson wings unfold from the paladin's back.
  FX.register(
    'cf-avenging-angel',
    crown({
      pal: VENGE,
      kind: 'blast',
      stop: 90,
      hold: 1400,
      wrap(s, T, F, t, a) {
        const open = k.ease(fadeIn(t + 100, 300));
        for (const d of [-1, 1]) show(icon('wing', VENGE, 3), T.x + d * (8 + 10 * open), T.y - 10, a);
      },
    }),
  );
  // Invincible Conqueror: an iron crown of spikes and dark flames around the paladin.
  FX.register(
    'cf-invincible-conqueror',
    crown({
      pal: DREAD,
      icon: 'spikes',
      scale: 3,
      kind: 'blast',
      stop: 90,
      hold: 1300,
      wrap: (s, T, F, t, a) => flames(F, t, DREAD, a, 9, 26),
    }),
  );

  // ================================================================ fighter: Battle Master
  // Commander's Strike: a red banner over the ally, who strikes on command.
  FX.register('cf-commanders-strike', crown({ pal: WAR, icon: 'flag', kind: 'hit', stop: 60 }));
  // Evasive Footwork: boots overhead and quick sidesteps.
  FX.register(
    'cf-evasive-footwork',
    crown({ pal: WAR, icon: 'boot', motes: 0, wrap: (s, T, F, t, a) => streaks(F, t, WAR, a) }),
  );
  // Parry: a shield flash on the fighter as the blow is turned.
  FX.register('cf-parry', crown({ pal: SILVER, icon: 'shield', kind: 'hit', stop: 70 }));
  // Precision Attack: a crosshair closes on the fighter's aim.
  FX.register(
    'cf-precision-attack',
    crown({
      pal: WAR,
      icon: 'target',
      wrap: (s, T, F, t, a) => ring(T.x, T.y - 4, 12 + (1 - k.ease(fadeIn(t + 200, 360))) * 20, WAR, a, 2),
    }),
  );
  // Rally: the banner is raised over the ally and they get their second wind.
  FX.register(
    'cf-rally',
    crown({ pal: GOLD, icon: 'flag', motes: 10, wrap: (s, T, F, t, a) => pillars(T, F, t, GOLD, a, 6, 18) }),
  );
  // Ambush: a hood of shadow falls over the fighter before they strike first.
  FX.register('cf-ambush', crown({ pal: SHADOW, icon: 'hood', motes: 0 }));
  // Bait and Switch: the fighter and a twin trade places.
  FX.register(
    'cf-bait-and-switch',
    crown({
      pal: WAR,
      hold: 1100,
      wrap(s, T, F, t, a) {
        const q = k.ease(k.clamp(t / 400));
        ghost(F, t, WAR, a, CELL * (1 - q));
        ghost(F, t + 40, SILVER, a, CELL * q);
      },
    }),
  );
  // Commanding Presence: a crown of authority overhead.
  FX.register('cf-commanding-presence', crown({ pal: CROWN, icon: 'crown' }));
  // Grappling Strike: a gauntleted hand closes on the enemy.
  FX.register('cf-grappling-strike', mark({ pal: WAR, icon: 'hand', stop: 100 }));
  // Tactical Assessment: an eye over the fighter as they read the field.
  FX.register('cf-tactical-assessment', crown({ pal: SILVER, icon: 'eye' }));

  // ================================================================ fighter: other subclasses
  // Fighting Spirit: a sword overhead and red pillars of resolve.
  FX.register(
    'cf-fighting-spirit',
    crown({ pal: WAR, icon: 'sword', wrap: (s, T, F, t, a) => pillars(T, F, t, WAR, a, 8, 24) }),
  );
  // Strength before Death: a skull cracks over the samurai as they take one more turn.
  FX.register('cf-strength-before-death', crown({ pal: WAR, icon: 'skull', kind: 'blast', stop: 110 }));
  // Guarded Mind: a pink brain shielded in a ring of will.
  FX.register(
    'cf-guarded-mind',
    crown({ pal: PSY, icon: 'brain', wrap: (s, T, F, t, a) => ring(T.x, T.y - 26, 14, PSY, a, 2) }),
  );
  // Psionic Energy: a psionic die flares over the warrior.
  FX.register('cf-psionic-energy', crown({ pal: PSY, icon: 'brain', motes: 10 }));
  // Recover a Psionic Die: psionic motes stream back into the warrior.
  FX.register(
    'cf-psionic-recovery',
    crown({
      pal: PSY,
      icon: 'brain',
      wrap(s, T, F, t, a) {
        if (a <= 0) return;
        for (let i = 0; i < 8; i++) {
          const q = (t / 600 + i / 8) % 1,
            ang = (i / 8) * k.tau;
          speck(T.x + Math.cos(ang) * 20 * (1 - q), T.y - 26 + Math.sin(ang) * 10 * (1 - q), PSY, 2, 5);
        }
      },
    }),
  );
  // Telekinetic Adept: the warrior leaps on a psychic push.
  FX.register(
    'cf-telekinetic-adept',
    crown({ pal: PSY, icon: 'brain', wrap: (s, T, F, t, a) => streaks(F, t, PSY, a, 6) }),
  );
  // Bulwark of Force: a pink dome of force covers the allies around.
  FX.register(
    'cf-bulwark-of-force',
    burst({ pal: PSY, icon: 'shield', kind: 'soft', stop: 50, dashed: true, waves: [[0, 3]] }),
  );
  // Arcane Shot: an enchanted arrow streaks to the enemy and bursts.
  FX.register(
    'cf-arcane-shot',
    mark({
      pal: ARCANE,
      icon: 'arrow',
      travel: 240,
      link(s, hand, T, q) {
        const p = { x: k.mix(hand.x, T.x, q), y: k.mix(hand.y, T.y, q) };
        line(hand, p, ARCANE, 1, 4, Math.max(0, 1 - 0.35 / Math.max(q, 0.35)), 1);
        speck(p.x, p.y, ARCANE, 3, 5);
      },
    }),
  );
  // Warding Maneuver: the cavalier's shield swings in front of the ally.
  FX.register('cf-warding-maneuver', crown({ pal: SILVER, icon: 'shield', kind: 'hit', stop: 70 }));
  // Unwavering Mark: a red crosshair brands the enemy.
  FX.register('cf-unwavering-mark', mark({ pal: VENGE, icon: 'target', kind: 'soft', power: 0, shards: false }));
  // Unleash Incarnation: the echo appears at the enemy's side and strikes.
  FX.register(
    'cf-unleash-incarnation',
    mark({ pal: SHADOW, extra: (s, T, t, F) => ghost(F, t, SILVER, fadeOut(t, 700), -12) }),
  );
  // Shadow Martyr: the echo steps in front of the ally and takes the hit.
  FX.register(
    'cf-shadow-martyr',
    crown({ pal: SILVER, kind: 'hit', stop: 80, wrap: (s, T, F, t, a) => ghost(F, t, SILVER, a, -10) }),
  );
  // Reclaim Potential: the shattered echo's shards flow back into the knight.
  FX.register(
    'cf-reclaim-potential',
    crown({
      pal: SILVER,
      motes: 0,
      wrap(s, T, F, t, a) {
        if (a <= 0) return;
        for (let i = 0; i < 8; i++) {
          const q = (t / 700 + i / 8) % 1,
            ang = (i / 8) * k.tau;
          speck(F.x + Math.cos(ang) * 22 * (1 - q), F.y - 8 + Math.sin(ang) * 9 * (1 - q), SILVER, 2, 5);
        }
      },
    }),
  );
  // Giant's Might: a giant's fist overhead and a wide ring as the knight grows.
  FX.register(
    'cf-giants-might',
    crown({
      pal: BEAST,
      icon: 'fist',
      scale: 3,
      kind: 'blast',
      stop: 90,
      wrap: (s, T, F, t, a) => ring(F.x, F.y, 10 + 10 * k.ease(fadeIn(t, 300)), BEAST, a, 3),
    }),
  );
  // Runic Shield: a rune flares on the ally and turns the attack.
  FX.register('cf-runic-shield', rune(STORM, { kind: 'hit', stop: 70 }));
  // The runes: one glyph, the colour of its giant.
  FX.register('cf-rune-cloud', rune(PEACE));
  FX.register(
    'cf-rune-fire',
    mark({
      pal: SUN,
      icon: 'rune',
      scale: 2,
      sigil: true,
      extra: (s, T, t, F) => flames(F, t, SUN, fadeOut(t, 700), 7, 20),
    }),
  );
  FX.register('cf-rune-frost', rune(FROST));
  FX.register('cf-rune-stone', mark({ pal: GRAVE, icon: 'rune', scale: 2, kind: 'soft', power: 0, sigil: true }));
  FX.register('cf-rune-hill', rune(BEAST));
  FX.register(
    'cf-rune-storm',
    rune(STORM, { wrap: (s, T, F, t, a) => t > 0 && t < 300 && zigzag({ x: T.x, y: T.y - 40 }, F, STORM, 5, t) }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
