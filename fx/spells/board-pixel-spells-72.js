/* Pixel class abilities, batch 72: barbarian, bard and druid subclass abilities.
   Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { CELL, PAL, icon, show, ring, line, speck, fadeIn, fadeOut, burst, mark, crown, pillars } = A;
  const { GOLD, SUN, LIFE, ARCANE, PSY, NATURE, TRICK, SHADOW, DUSK, PEACE, FEY, CROWN, GLORY, DREAD } = PAL;
  const RAGE = ['#2a0606', '#7a1010', '#c8241c', '#ff6a3a', '#ffc8a0', '#ffffff'];
  const STARS = ['#0e1230', '#2a3a8a', '#5a78d8', '#a8c8ff', '#eef4ff', '#ffffff'];
  const BEAST = ['#2a1a0e', '#6a4424', '#a8763e', '#dcb070', '#f6e2bc', '#ffffff'];

  Object.assign(A.ICONS, {
    // Also in batch 71; repeated so this batch depends only on the kit in 70.
    paw: ['.44...44.', '4554.4554', '.44...44.', '...444...', '..45554..', '.4555554.', '.4555554.', '..44444..'],
    arrow: ['.......45', '......45.', '.....45..', '4...45...', '.4.45....', '..45.....', '.454.....', '4.4......'],
    horn: [
      '.........44',
      '.......4454',
      '....444555.',
      '..44555554.',
      '.4555554...',
      '45554......',
      '4554.......',
      '.44........',
    ],
    fang: ['4.......4', '45.....54', '455...554', '.455.554.', '.4555554.', '..45554..', '...454...', '....4....'],
    candle: ['...4...', '..454..', '..454..', '...4...', '.44444.', '.42224.', '.42224.', '.42224.', '4444444'],
    ghost: ['..44444..', '.4555554.', '455155514', '455555554', '455555554', '455555554', '45.454.54', '4..4.4..4'],
    note: ['....4444', '....4334', '....43.4', '....43..', '....43..', '.44443..', '43334...', '.444....'],
    mask: ['.4444444.', '455555554', '451155114', '455555554', '.4555554.', '..45254..', '...444...'],
    gem: ['..44444..', '.4553554.', '455353554', '.4555554.', '..45554..', '...454...', '....4....'],
    speech: ['.44444444.', '4555555554', '4515151514', '4555555554', '.44445444.', '....454...', '....44....'],
    flame: ['....4....', '...454...', '..4554...', '..45554..', '.455354..', '.4533354.', '.4533354.', '..44444..'],
    flower: ['...444...', '..45554..', '.4454544.', '455535554', '.4454544.', '..45554..', '...444...', '....4....'],
    totem: ['44.....44', '454444454', '.4555554.', '451555154', '455525554', '.4552554.', '..44444..'],
    chalice: ['455555554', '455555554', '.4555554.', '..45554..', '...454...', '...454...', '..44444..'],
    dragon: ['4........', '54.......', '5544444..', '.45555544', '.45515554', '.45555554', '..45554..', '...444...'],
  });

  // Music notes drifting up and outward from a point.
  function notes(F, t, pal, alpha, n = 5, spread = 16) {
    if (t < 0 || alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const q = (t / 900 + i / n) % 1,
        side = i % 2 ? 1 : -1;
      show(icon('note', pal, 1), F.x + side * (6 + q * spread), F.y - 12 - q * 26, Math.min(alpha, q < 0.8 ? 1 : 0.5));
    }
  }
  // Flame tongues licking up around a figure.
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
  // A small companion symbol arriving a square to the side.
  function beside(F, t, name, pal, alpha, dx = CELL, scale = 2) {
    if (t < -120 || alpha <= 0) return;
    const drop = (1 - k.ease(fadeIn(t + 120, 240))) * 18;
    ring(F.x + dx, F.y, 8, pal, alpha * 0.75, 2, true);
    show(icon(name, pal, scale), F.x + dx, F.y - 10 - drop, alpha);
  }

  // ================================================================ barbarian
  // Frenzy: the rage boils over: red jags whip up around the barbarian and the screen jolts.
  FX.register(
    'cf-frenzy',
    crown({
      pal: RAGE,
      icon: 'spikes',
      kind: 'blast',
      stop: 90,
      wrap: (s, T, F, t, a) => flames(F, t, RAGE, a, 9, 24),
    }),
  );
  // Zealous Presence: a war horn blares, golden waves roll out with battle cries.
  FX.register(
    'cf-zealous-presence',
    burst({
      pal: GOLD,
      icon: 'horn',
      rays: 8,
      dashed: true,
      waves: [
        [0, 3],
        [140, 2],
        [280, 2],
      ],
    }),
  );
  // Fanatical Focus: a divine eye flares over the barbarian as they shrug off a spell.
  FX.register(
    'cf-fanatical-focus',
    crown({ pal: GOLD, icon: 'holy', wrap: (s, T, F, t, a) => pillars(T, F, t, GOLD, a, 6, 20) }),
  );
  // Infectious Fury: a bestial fang mark lands on the enemy in a pink psychic burst.
  FX.register('cf-infectious-fury', mark({ pal: PSY, icon: 'fang', stop: 110 }));
  // Call the Hunt: a pawprint howl ripples out and marks the hunters.
  FX.register('cf-call-the-hunt', burst({ pal: BEAST, icon: 'paw', kind: 'soft', stop: 60, dashed: true }));
  // Magic Awareness: a purple eye opens and a dashed sense-wave sweeps 60 ft.
  FX.register(
    'cf-magic-awareness',
    burst({
      pal: TRICK,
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
  // Bolstering Magic: wild sparks wrap the ally and a star of chaos glows overhead.
  FX.register(
    'cf-bolstering-magic',
    crown({
      pal: TRICK,
      icon: 'star',
      motes: 12,
      wrap(s, T, F, t, a) {
        if (a <= 0) return;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * k.tau + t / 200;
          speck(F.x + Math.cos(ang) * 12, F.y - 10 + Math.sin(ang * 2) * 8, i % 2 ? TRICK : PSY, 2, 4);
        }
      },
    }),
  );

  // ================================================================ bard
  // Spirit Session: a candle flickers and pale spirit motes gather round the bard.
  FX.register('cf-spirit-session', crown({ pal: DUSK, icon: 'candle', scale: 3, hold: 1300, motes: 12 }));
  // Tales from Beyond: a ghost rises out of the bard's tale.
  FX.register(
    'cf-tales-from-beyond',
    crown({ pal: DUSK, icon: 'ghost', wrap: (s, T, F, t, a) => notes(F, t, DUSK, a, 3) }),
  );
  // Mantle of Inspiration: golden notes swirl out and gild the allies around.
  FX.register(
    'cf-mantle-of-inspiration',
    burst({
      pal: GLORY,
      icon: 'note',
      kind: 'soft',
      stop: 60,
      rays: 6,
      extra: (s, F, t) => notes(F, t, GLORY, fadeOut(t, 800), 7, 30),
    }),
  );
  // Enthralling Performance: a ring of pink notes holds the room enthralled.
  FX.register(
    'cf-enthralling-performance',
    burst({
      pal: PSY,
      icon: 'note',
      kind: 'soft',
      stop: 50,
      dashed: true,
      extra: (s, F, t) => notes(F, t, PSY, fadeOut(t, 800), 6, 24),
    }),
  );
  // Mantle of Majesty: a golden crown settles over the bard and light stands up around them.
  FX.register(
    'cf-mantle-of-majesty',
    crown({ pal: CROWN, icon: 'crown', hold: 1300, wrap: (s, T, F, t, a) => pillars(T, F, t, CROWN, a, 8, 26) }),
  );
  // Unbreakable Majesty: a crowned shield flashes on the bard.
  FX.register('cf-unbreakable-majesty', crown({ pal: CROWN, icon: 'shield', kind: 'hit', stop: 80, starSize: 28 }));
  // Psychic Blades: pink blades of thought slash into the enemy.
  FX.register(
    'cf-psychic-blades',
    mark({
      pal: PSY,
      icon: 'sword',
      stop: 110,
      extra(s, T, t) {
        const a = fadeOut(t, 260, 200);
        if (a > 0)
          for (const d of [-1, 1])
            line({ x: T.x - 14, y: T.y - 12 * d }, { x: T.x + 14, y: T.y + 12 * d }, PSY, 2, 5, 0, k.clamp(t / 120));
      },
    }),
  );
  // Words of Terror: a skull of fear ripples over the listener.
  FX.register(
    'cf-words-of-terror',
    mark({
      pal: DREAD,
      icon: 'skull',
      kind: 'soft',
      power: 0,
      shards: false,
      hold: 1200,
      extra(s, T, t) {
        for (let i = 0; i < 3; i++) {
          const q = ((t / 600 + i / 3) % 1) * fadeOut(t, 900);
          if (q > 0) ring(T.x, T.y - 10, 6 + q * 18, DREAD, 1 - q, 1);
        }
      },
    }),
  );
  // Mantle of Whispers: a mask of shadow slides over the bard as they steal a shadow.
  FX.register('cf-mantle-of-whispers', crown({ pal: SHADOW, icon: 'mask', motes: 10, hold: 1300 }));
  // Shadow Lore: a whisper runs to the target and a shadow eye opens over it.
  FX.register(
    'cf-shadow-lore',
    mark({
      pal: SHADOW,
      icon: 'eye',
      kind: 'soft',
      power: 0,
      shards: false,
      travel: 320,
      hold: 1200,
      link: (s, hand, T, q) => line({ x: hand.x, y: hand.y - 6 }, { x: T.x, y: T.y - 10 }, SHADOW, 1, 4, 0, q, 3),
    }),
  );
  // Performance of Creation: a song spins a glittering gem into being beside the bard.
  FX.register(
    'cf-performance-of-creation',
    crown({ pal: GOLD, icon: 'note', wrap: (s, T, F, t, a) => beside(F, t, 'gem', ARCANE, a) }),
  );
  // Animating Performance: an object leaps to life a square away, dancing to the music.
  FX.register(
    'cf-animating-performance',
    crown({
      pal: GOLD,
      icon: 'note',
      hold: 1300,
      wrap(s, T, F, t, a) {
        beside(F, t, 'gem', GOLD, a, CELL, 3);
        notes({ x: F.x + CELL, y: F.y }, t, GOLD, a, 3, 10);
      },
    }),
  );
  // Universal Speech: a speech bubble overhead and soft waves of understanding.
  FX.register(
    'cf-universal-speech',
    burst({
      pal: PEACE,
      icon: 'speech',
      kind: 'soft',
      stop: 50,
      radius: 12,
      dashed: true,
      star: false,
      waves: [[0, 2]],
    }),
  );
  // Infectious Inspiration: a golden note leaps onto the ally.
  FX.register(
    'cf-infectious-inspiration',
    crown({ pal: GLORY, icon: 'note', scale: 3, wrap: (s, T, F, t, a) => notes(F, t, GLORY, a, 4) }),
  );
  // Cutting Words: a sharp speech bubble cuts into the enemy's roll.
  FX.register('cf-cutting-words', mark({ pal: PSY, icon: 'speech', kind: 'hit', stop: 80, power: 0.04 }));
  // Peerless Skill: a bright star of talent over the bard.
  FX.register('cf-peerless-skill', crown({ pal: GOLD, icon: 'star', scale: 3, motes: 10 }));

  // ================================================================ druid
  // Natural Recovery: a large leaf turns over the druid, green light rising.
  FX.register(
    'cf-natural-recovery',
    crown({
      pal: NATURE,
      icon: 'leaf',
      scale: 3,
      motes: 10,
      wrap: (s, T, F, t, a) => pillars(T, F, t, LIFE, a, 6, 14),
    }),
  );
  // Elemental Wild Shape: flame, frost and stone swirl together into the druid's new form.
  FX.register(
    'cf-elemental-wild-shape',
    crown({
      pal: SUN,
      icon: 'flame',
      scale: 3,
      hold: 1300,
      wrap(s, T, F, t, a) {
        if (a <= 0) return;
        for (let i = 0; i < 12; i++) {
          const q = (t / 800 + i / 12) % 1,
            ang = q * 9 + i,
            pal = [SUN, STARS, BEAST][i % 3];
          speck(F.x + Math.cos(ang) * (12 - q * 4), F.y + Math.sin(ang) * 4 - q * 30, pal, 2, 4);
        }
      },
    }),
  );
  // Balm of the Summer Court: a summer flower opens over the ally and warm motes fall.
  FX.register('cf-balm-of-the-summer-court', crown({ pal: FEY, icon: 'flower', scale: 3, motes: 10 }));
  // Hidden Paths: the druid steps through a fey door and a twin appears two squares on.
  FX.register(
    'cf-hidden-paths',
    crown({
      pal: FEY,
      icon: 'leaf',
      hold: 1200,
      wrap(s, T, F, t, a) {
        if (t < 0) return;
        const x = F.x + 2 * CELL;
        ring(x, F.y, 10, FEY, a, 2, true);
        show(icon('figure', FEY, 3), x, F.y - 14, Math.min(a, Math.floor(t / 80) % 3 ? 0.75 : 0.5));
        for (let i = 0; i < 6; i++)
          speck(k.mix(F.x, x, i / 5), F.y - 2 - Math.sin((i / 5) * Math.PI) * 8, FEY, 2, i % 2 ? 3 : 4);
      },
    }),
  );
  // Spirit Totem: a spectral bear head rises and a brown aura of strength spreads.
  FX.register('cf-spirit-totem', burst({ pal: BEAST, icon: 'totem', kind: 'soft', stop: 60, waves: [[0, 3]] }));
  // Faithful Summons: a heart overhead as protective spirits answer around the druid.
  FX.register('cf-faithful-summons', burst({ pal: NATURE, icon: 'paw', kind: 'soft', stop: 50, radius: 3, motes: 14 }));
  // Cosmic Omen: a blue star flares over the creature whose roll it bends.
  FX.register('cf-cosmic-omen', crown({ pal: STARS, icon: 'star', scale: 3, motes: 9 }));
  // Starry Form, Archer: a constellation arrow of light flies to the enemy.
  FX.register(
    'cf-starry-archer',
    mark({
      pal: STARS,
      icon: 'arrow',
      travel: 260,
      link(s, hand, T, q) {
        const p = { x: k.mix(hand.x, T.x, q), y: k.mix(hand.y, T.y, q) };
        line(hand, p, STARS, 1, 4, 0, 1, 3);
        speck(p.x, p.y, STARS, 3, 5);
      },
    }),
  );
  // Starry Form, Chalice: a starry chalice pours healing light on the ally.
  FX.register(
    'cf-starry-chalice',
    crown({ pal: STARS, icon: 'chalice', motes: 12, wrap: (s, T, F, t, a) => pillars(T, F, t, STARS, a, 6, 18) }),
  );
  // Starry Form, Dragon: a dragon constellation coils overhead.
  FX.register(
    'cf-starry-dragon',
    crown({
      pal: STARS,
      icon: 'dragon',
      scale: 3,
      hold: 1300,
      wrap(s, T, F, t, a) {
        if (a <= 0) return;
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * k.tau + t / 500;
          speck(T.x + Math.cos(ang) * 18, T.y - 22 + Math.sin(ang) * 8, STARS, 2, 5);
        }
      },
    }),
  );
  // Cauterizing Flames: a spectral flame flares on the creature, sealing or searing.
  FX.register(
    'cf-cauterizing-flames',
    mark({
      pal: SUN,
      icon: 'flame',
      kind: 'soft',
      power: 0,
      extra: (s, T, t, F) => flames(F, t, SUN, fadeOut(t, 700), 7, 18),
    }),
  );
  // Blazing Revival: the druid rises from fire, flames standing up all around.
  FX.register(
    'cf-blazing-revival',
    crown({
      pal: SUN,
      icon: 'flame',
      scale: 3,
      kind: 'blast',
      stop: 90,
      hold: 1300,
      wrap: (s, T, F, t, a) => flames(F, t, SUN, a, 9, 28),
    }),
  );
  // Summon Wildfire Spirit: a burst of flame around the druid, and the spirit flickers up a square away.
  FX.register(
    'cf-summon-wildfire-spirit',
    burst({
      pal: SUN,
      icon: 'flame',
      radius: 2,
      flash: '#ffe0a0',
      extra: (s, F, t) => beside(F, t, 'flame', SUN, fadeOut(t, 1000), CELL, 3),
    }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
