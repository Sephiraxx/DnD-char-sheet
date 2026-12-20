/* Pixel class abilities, batch 74: monk, ranger, rogue and artificer subclass abilities.
   Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { CELL, PAL, icon, show, ring, line, speck, fadeIn, fadeOut, burst, mark, crown, pillars, zigzag } = A;
  const { GOLD, SUN, LIFE, ARCANE, PSY, NATURE, SHADOW, DEATH, GRAVE, SILVER, DUSK, NECRO } = PAL;
  const MONK = ['#18243a', '#2f5f8a', '#56a0c8', '#9fdcf0', '#e2f8ff', '#ffffff'];
  const ROGUE = ['#14161c', '#3a3f4c', '#6a7284', '#a6aebe', '#dde2ea', '#ffffff'];
  const INVENT = ['#2a1e10', '#7a5222', '#c8862e', '#f0c060', '#fff0c0', '#ffffff'];
  const DRAKE = ['#2a1406', '#8a3a10', '#d86a1c', '#ffb44a', '#ffe8b0', '#ffffff'];

  Object.assign(A.ICONS, {
    // Repeated from batches 71 to 73 so this batch depends only on the kit in 70.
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
    fist: ['.3.3.3.3.', '353535353', '333333333', '334444433', '.3333333.', '..33333..'],
    wing: ['4........', '54.......', '554......', '5554.....', '55554....', '555554...', '4555554..', '.4444444.'],
    brain: ['..44444..', '.4535354.', '453535354', '455353554', '453535354', '.4555554.', '..4...4..'],
    ghost: ['..44444..', '.4555554.', '455155514', '455555554', '455555554', '455555554', '45.454.54', '4..4.4..4'],
    mask: ['.4444444.', '455555554', '451155114', '455555554', '.4555554.', '..45254..', '...444...'],
    dragon: ['4........', '54.......', '5544444..', '.45555544', '.45515554', '.45555554', '..45554..', '...444...'],
    gem: ['..44444..', '.4553554.', '455353554', '.4555554.', '..45554..', '...454...', '....4....'],
    potion: [
      '...444...',
      '...454...',
      '...454...',
      '..44544..',
      '.4333334.',
      '433533334',
      '433333334',
      '.4333334.',
      '..44444..',
    ],
    helm: ['..44444..', '.4555554.', '455555554', '451111154', '455555554', '455545554', '.45...54.'],
    portal: ['..44444..', '.4.....4.', '4..333..4', '4.31113.4', '4.31113.4', '4..333..4', '.4.....4.', '..44444..'],
  });

  function ghostAt(x, y, t, pal, alpha, scale = 3) {
    if (alpha <= 0) return;
    show(icon('figure', pal, scale), x, y, Math.min(alpha, Math.floor(t / 80) % 3 === 0 ? 0.5 : 0.75));
  }
  function streaks(F, t, pal, alpha, n = 5) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const y = F.y - 4 - i * 6,
        x = F.x + (((t / 3 + i * 17) % 44) - 22);
      line({ x: x - 10, y }, { x, y }, pal, 1, i % 2 ? 3 : 5);
    }
  }
  function swarm(F, t, pal, alpha, r = 14, n = 14) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * k.tau + t / (180 + (i % 3) * 40),
        rr = r * (0.6 + 0.4 * Math.sin(t / 150 + i));
      speck(F.x + Math.cos(ang) * rr, F.y - 10 + Math.sin(ang) * rr * 0.5, pal, 1, i % 2 ? 3 : 4);
    }
  }
  // Breath: a fan of flame lines from the hand to the target.
  function breath(hand, T, q, pal) {
    for (const off of [-8, 0, 8]) {
      const end = { x: k.mix(hand.x, T.x + off * 0.4, q), y: k.mix(hand.y, T.y + off, q) };
      line(hand, end, pal, off ? 2 : 3, off ? 3 : 4);
    }
  }

  // ================================================================ artificer
  // Experimental Elixir: a bubbling potion pops out of the artificer's satchel.
  FX.register('cf-experimental-elixir', crown({ pal: INVENT, icon: 'potion', scale: 3, motes: 12 }));
  // Armor Model: the arcane armor's helm locks into place with a crackle.
  FX.register(
    'cf-armor-model',
    crown({ pal: ARCANE, icon: 'helm', scale: 3, wrap: (s, T, F, t, a) => pillars(T, F, t, ARCANE, a, 8, 24) }),
  );
  // Perfected Armor: lightning leaps from the armor and grabs the enemy.
  FX.register(
    'cf-perfected-armor',
    mark({
      pal: ARCANE,
      icon: 'bolt',
      travel: 200,
      link: (s, hand, T, q, t) => zigzag(hand, { x: k.mix(hand.x, T.x, q), y: k.mix(hand.y, T.y, q) }, ARCANE, 4, t),
    }),
  );
  // Arcane Jolt: a force star bursts from the steel defender's strike.
  FX.register('cf-arcane-jolt', mark({ pal: ARCANE, icon: 'star', stop: 110 }));

  // ================================================================ rogue
  // Master Duelist: a silver blade flashes over the duelist as they reroll the miss.
  FX.register('cf-master-duelist', crown({ pal: SILVER, icon: 'sword', kind: 'hit', stop: 60 }));
  // Unerring Eye: a sharp eye and a dashed sweep 30 ft for illusions.
  FX.register(
    'cf-unerring-eye',
    burst({ pal: SILVER, icon: 'eye', kind: 'soft', stop: 50, dashed: true, star: false, waves: [[0, 2]] }),
  );
  // Wails from the Grave: a wailing ghost leaps from the struck foe to a second one.
  FX.register('cf-wails-from-the-grave', mark({ pal: GRAVE, icon: 'ghost', stop: 100 }));
  // Ghost Walk: the phantom goes spectral, a pale ghost overhead.
  FX.register(
    'cf-ghost-walk',
    crown({
      pal: GRAVE,
      icon: 'ghost',
      scale: 3,
      hold: 1300,
      wrap: (s, T, F, t, a) => ghostAt(F.x, F.y - 14, t, GRAVE, a * 0.75),
    }),
  );
  // Tokens of the Departed: a soul trinket glows and a wisp drifts up.
  FX.register('cf-tokens-of-the-departed', crown({ pal: DUSK, icon: 'gem', motes: 10 }));
  // Soulknife Psionic Energy: a psychic blade of thought over the rogue.
  FX.register(
    'cf-soulknife-energy',
    crown({
      pal: PSY,
      icon: 'brain',
      motes: 10,
      wrap: (s, T, F, t, a) => show(icon('sword', PSY, 2), T.x + 14, T.y - 10, a),
    }),
  );
  // Soulknife, recover a die: psychic motes stream back in.
  FX.register(
    'cf-soulknife-recovery',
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
  // Psychic Veil: a pink mask, and the rogue fades out behind it.
  FX.register(
    'cf-psychic-veil',
    crown({ pal: PSY, icon: 'mask', hold: 1300, wrap: (s, T, F, t, a) => ghostAt(F.x, F.y - 14, t, PSY, a * 0.5) }),
  );
  // Rend Mind: psychic blades tear into the enemy's mind.
  FX.register('cf-rend-mind', mark({ pal: PSY, icon: 'brain', stop: 120, starSize: 32 }));
  // Soul Blades: twin psychic blades over the rogue for the seeking strike.
  FX.register(
    'cf-soul-blades',
    crown({ pal: PSY, icon: 'sword', wrap: (s, T, F, t, a) => show(icon('sword', PSY, 2), T.x + 10, T.y - 22, a) }),
  );
  // Spell Thief: a glowing spell is pulled out of the enemy into the rogue's hand.
  FX.register(
    'cf-spell-thief',
    mark({
      pal: ARCANE,
      icon: 'star',
      kind: 'soft',
      power: 0,
      travel: 200,
      hold: 1100,
      extra(s, T, t) {
        const hand = s.pose.hand && k.P(s.pose.hand);
        if (!hand || t > 600) return;
        const q = k.ease(k.clamp(t / 500)),
          p = { x: k.mix(T.x, hand.x, q), y: k.mix(T.y, hand.y, q) };
        line(T, p, ARCANE, 1, 4, 0, 1, 3);
        speck(p.x, p.y, ARCANE, 3, 5);
      },
    }),
  );

  // ================================================================ monk
  // Wholeness of Body: a green plus and rising life around the monk.
  FX.register(
    'cf-wholeness-of-body',
    crown({ pal: LIFE, icon: 'plus', scale: 3, motes: 12, wrap: (s, T, F, t, a) => pillars(T, F, t, LIFE, a, 6, 20) }),
  );
  // Quivering Palm: an open palm on the enemy and vibration rings shuddering through it.
  FX.register(
    'cf-quivering-palm',
    mark({
      pal: DEATH,
      icon: 'hand',
      stop: 140,
      extra(s, T, t) {
        for (let i = 0; i < 3; i++) {
          const q = ((t / 300 + i / 3) % 1) * fadeOut(t, 800);
          if (q > 0) ring(T.x, T.y, 6 + q * 14, DEATH, 1 - q, 1);
        }
      },
    }),
  );
  // Mastery of Death: a skull cracks and the monk stays standing.
  FX.register('cf-mastery-of-death', crown({ pal: GRAVE, icon: 'skull', kind: 'blast', stop: 90 }));
  // Touch of the Long Death: a necrotic skull blooms on the touched creature.
  FX.register('cf-touch-of-the-long-death', mark({ pal: DEATH, icon: 'skull', stop: 140, starSize: 34 }));
  // Searing Sunburst: an orb of sunlight flies and bursts over the enemies.
  FX.register(
    'cf-searing-sunburst',
    mark({
      pal: SUN,
      icon: 'holy',
      sigil: true,
      kind: 'blast',
      travel: 300,
      stop: 120,
      starSize: 40,
      link(s, hand, T, q) {
        const p = { x: k.mix(hand.x, T.x, q), y: k.mix(hand.y, T.y, q) - Math.sin(q * Math.PI) * 14 };
        k.disc(p.x, p.y, 5, SUN[0]);
        k.disc(p.x, p.y, 4, SUN[3]);
        k.disc(p.x, p.y, 2, SUN[5]);
      },
    }),
  );
  // Sun Shield: a shield of sunlight and a ring of flame around the monk.
  FX.register(
    'cf-sun-shield',
    crown({ pal: SUN, icon: 'shield', scale: 3, hold: 1300, wrap: (s, T, F, t, a) => ring(F.x, F.y, 16, SUN, a, 3) }),
  );
  // Hand of Healing: a green hand over the ally.
  FX.register('cf-hand-of-healing', crown({ pal: LIFE, icon: 'hand', motes: 10 }));
  // Hand of Harm: a violet hand slaps necrotic harm into the enemy.
  FX.register('cf-hand-of-harm', mark({ pal: NECRO, icon: 'hand', stop: 110 }));
  // Hand of Ultimate Mercy: a great hand of light raises the fallen ally.
  FX.register(
    'cf-hand-of-ultimate-mercy',
    crown({
      pal: LIFE,
      icon: 'hand',
      scale: 3,
      hold: 1400,
      wrap: (s, T, F, t, a) => pillars(T, F, t, LIFE, a, 10, 32),
    }),
  );
  // Breath of the Dragon: a fan of dragon breath sweeps from the monk to the enemy.
  FX.register(
    'cf-breath-of-the-dragon',
    mark({ pal: DRAKE, icon: 'dragon', travel: 260, link: (s, hand, T, q) => breath(hand, T, q, DRAKE) }),
  );
  // Wings Unfurled: draconic wings spread from the monk's back.
  FX.register(
    'cf-wings-unfurled',
    crown({
      pal: DRAKE,
      hold: 1200,
      wrap(s, T, F, t, a) {
        const open = k.ease(fadeIn(t + 100, 300));
        for (const d of [-1, 1]) show(icon('wing', DRAKE, 3), T.x + d * (8 + 10 * open), T.y - 10, a);
      },
    }),
  );
  // Aspect of the Wyrm: a dragon's head overhead and a frightening aura.
  FX.register(
    'cf-aspect-of-the-wyrm',
    burst({ pal: DRAKE, icon: 'dragon', kind: 'soft', stop: 60, radius: 2, rays: 8 }),
  );
  // Arms of the Astral Self: spectral blue fists swing out around the monk.
  FX.register(
    'cf-arms-of-the-astral-self',
    crown({
      pal: MONK,
      icon: 'fist',
      scale: 3,
      wrap(s, T, F, t, a) {
        for (const d of [-1, 1]) show(icon('fist', MONK, 2), T.x + d * (14 + 4 * Math.sin(t / 120)), T.y - 6, a * 0.75);
      },
    }),
  );
  // Awakened Astral Self: a towering astral figure stands over the monk.
  FX.register(
    'cf-awakened-astral-self',
    crown({
      pal: MONK,
      hold: 1400,
      kind: 'blast',
      stop: 80,
      wrap: (s, T, F, t, a) => (ghostAt(F.x, F.y - 26, t, MONK, a, 5), pillars(T, F, t, MONK, a, 8, 26)),
    }),
  );
  // Sharpen the Blade: a silver blade glints and sparks run down its edge.
  FX.register('cf-sharpen-the-blade', crown({ pal: SILVER, icon: 'sword', scale: 3, motes: 10 }));
  // Way of Shadow, Cloak of Shadows: the monk fades into a hood of shadow.
  FX.register(
    'cf-monk-cloak-of-shadows',
    crown({
      pal: SHADOW,
      icon: 'hood',
      hold: 1300,
      motes: 0,
      wrap: (s, T, F, t, a) => ghostAt(F.x, F.y - 14, t, SHADOW, a * 0.5),
    }),
  );
  // Drunkard's Luck: a bottle wobbles over the monk and the bad luck spills away.
  FX.register(
    'cf-drunkards-luck',
    crown({
      pal: GOLD,
      motes: 8,
      wrap(s, T, F, t, a) {
        const wobble = Math.sin(t / 90) * 4;
        show(icon('potion', INVENT, 2), T.x + wobble, T.y - 28, a);
      },
    }),
  );

  // ================================================================ ranger
  // Hunter's Sense: an eye opens over the hunted creature, reading its weaknesses.
  FX.register(
    'cf-hunters-sense',
    mark({
      pal: NATURE,
      icon: 'eye',
      kind: 'soft',
      power: 0,
      shards: false,
      travel: 280,
      link: (s, hand, T, q) => line(hand, T, NATURE, 1, 4, 0, q, 3),
    }),
  );
  // Magic-User's Nemesis: a crosshair snaps over the spellcaster and breaks its spell.
  FX.register('cf-magic-users-nemesis', mark({ pal: ARCANE, icon: 'target', stop: 110 }));
  // Detect Portal: a portal ring overhead and a dashed sense-wave a mile out.
  FX.register(
    'cf-detect-portal',
    burst({
      pal: DUSK,
      icon: 'portal',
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
  // Writhing Tide: the swarm lifts the ranger off the ground.
  FX.register(
    'cf-writhing-tide',
    crown({
      pal: NATURE,
      motes: 0,
      hold: 1300,
      wrap: (s, T, F, t, a) => (swarm(F, t, NATURE, a, 16), streaks(F, t, NATURE, a, 3)),
    }),
  );
  // Swarming Dispersal: the ranger bursts into the swarm and reforms nearby.
  FX.register(
    'cf-swarming-dispersal',
    crown({
      pal: NATURE,
      motes: 0,
      hold: 1200,
      wrap(s, T, F, t, a) {
        const q = k.ease(k.clamp(t / 500));
        swarm({ x: F.x + q * 2 * CELL, y: F.y }, t, NATURE, a, 14 - q * 6);
        if (q > 0.6) ghostAt(F.x + 2 * CELL, F.y - 14, t, NATURE, a);
      },
    }),
  );
  // Drake's Breath: the drake's breath fans out toward the enemy.
  FX.register(
    'cf-drakes-breath',
    mark({ pal: DRAKE, icon: 'dragon', travel: 280, link: (s, hand, T, q) => breath(hand, T, q, DRAKE) }),
  );
  // Perfected Bond: the drake's head and a shield of scales around the ranger.
  FX.register(
    'cf-perfected-bond',
    crown({
      pal: DRAKE,
      icon: 'dragon',
      kind: 'hit',
      stop: 70,
      wrap: (s, T, F, t, a) => ring(F.x, F.y, 14, DRAKE, a, 3, true),
    }),
  );
  // Drake Companion: the drake lands a square beside the ranger.
  FX.register(
    'cf-drake-companion',
    crown({
      pal: DRAKE,
      hold: 1400,
      wrap(s, T, F, t, a) {
        if (t < -120) return;
        const drop = (1 - k.ease(fadeIn(t + 120, 260))) * 24;
        ring(F.x + CELL, F.y, 9, DRAKE, a * 0.75, 2, true);
        show(icon('dragon', DRAKE, 3), F.x + CELL, F.y - 12 - drop, a);
      },
    }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
