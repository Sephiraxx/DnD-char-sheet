/* Pixel class abilities, batch 75: sorcerer, warlock and wizard subclass abilities.
   Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { CELL, R30, PAL, icon, show, ring, line, speck, motes, fadeIn, fadeOut, burst, mark, crown, pillars } = A;
  const { GOLD, SUN, LIFE, ARCANE, PSY, STORM, TRICK, SHADOW, GRAVE, ORDER, DUSK, FEY, NECRO, DREAD } = PAL;
  const DRAKE = ['#2a1406', '#8a3a10', '#d86a1c', '#ffb44a', '#ffe8b0', '#ffffff'];
  const DEEP = ['#06182a', '#0e3e62', '#1f7aa6', '#5cc4e0', '#c4f2fa', '#ffffff'];

  Object.assign(A.ICONS, {
    // Repeated from batches 71 to 74 so this batch depends only on the kit in 70.
    wing: ['4........', '54.......', '554......', '5554.....', '55554....', '555554...', '4555554..', '.4444444.'],
    ghost: ['..44444..', '.4555554.', '455155514', '455555554', '455555554', '455555554', '45.454.54', '4..4.4..4'],
    flower: ['...444...', '..45554..', '.4454544.', '455535554', '.4454544.', '..45554..', '...444...', '....4....'],
    brain: ['..44444..', '.4535354.', '453535354', '455353554', '453535354', '.4555554.', '..4...4..'],
    portal: ['..44444..', '.4.....4.', '4..333..4', '4.31113.4', '4.31113.4', '4..333..4', '.4.....4.', '..44444..'],
    gem: ['..44444..', '.4553554.', '455353554', '.4555554.', '..45554..', '...454...', '....4....'],
    wind: ['.444444..', '4.....54.', '.....454.', '44445544.', '.........', '.4444444.', '4......54', '.444445..'],
    dragon: ['4........', '54.......', '5544444..', '.45555544', '.45515554', '.45555554', '..45554..', '...444...'],
    die: ['...444...', '..45554..', '.4535354.', '455535554', '.4535354.', '..45554..', '...444...'],
    hound: ['44.......', '454....44', '.45444454', '.4555555.', '..455554.', '..45..54.', '..4...4..'],
    tentacle: ['....44.', '...4554', '..454.4', '.454...', '.454...', '..4554.', '...4554', '....444'],
    hexsign: ['4.......4', '.4.444.4.', '..45554..', '.4553554.', '..45554..', '.4.444.4.', '4.......4'],
    lamp: ['......44.', '.....4..4', '.444444.4', '455555554', '.4555554.', '..44444..', '.4444444.'],
    gear: ['..4.4.4..', '.4454544.', '445555544', '.4551554.', '445555544', '.4454544.', '..4.4.4..'],
    clock: ['..44444..', '.4555554.', '455545554', '455545554', '455544554', '455555554', '.4555554.', '..44444..'],
  });

  function ghostAt(x, y, t, pal, alpha, scale = 3) {
    if (alpha <= 0) return;
    show(icon('figure', pal, scale), x, y, Math.min(alpha, Math.floor(t / 80) % 3 === 0 ? 0.5 : 0.75));
  }
  function wings(T, t, pal, a) {
    const open = k.ease(fadeIn(t + 100, 300));
    for (const d of [-1, 1]) show(icon('wing', pal, 3), T.x + d * (8 + 10 * open), T.y - 10, a);
  }
  // Rings falling inward (gravity, implosion).
  function inward(x, y, t, r, pal, alpha, n = 3) {
    if (t < 0 || alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const q = (t / 500 + i / n) % 1;
      ring(x, y, Math.max(4, r * (1 - q)), pal, alpha * (q < 0.8 ? 1 : 0.5), 2, true);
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
  function beside(F, t, name, pal, alpha, dx = CELL, scale = 2) {
    if (t < -120 || alpha <= 0) return;
    const drop = (1 - k.ease(fadeIn(t + 120, 240))) * 18;
    ring(F.x + dx, F.y, 8, pal, alpha * 0.75, 2, true);
    show(icon(name, pal, scale), F.x + dx, F.y - 10 - drop, alpha);
  }
  function gears(T, t, pal, a) {
    for (const d of [-1, 1]) show(icon('gear', pal, 1), T.x + d * 14, T.y - 18 + Math.sin(t / 150 + d) * 3, a);
  }

  // ================================================================ sorcerer
  // Dragon Wings: draconic wings unfold from the sorcerer's back.
  FX.register('cf-dragon-wings', crown({ pal: DRAKE, hold: 1300, wrap: (s, T, F, t, a) => wings(T, t, DRAKE, a) }));
  // Draconic Presence: a dragon's head roars and an orange wave of awe or fear rolls out.
  FX.register('cf-draconic-presence', burst({ pal: DRAKE, icon: 'dragon', rays: 10, flash: '#ffd090' }));
  // Strength of the Grave: a skull cracks and the sorcerer stays on their feet.
  FX.register('cf-strength-of-the-grave', crown({ pal: SHADOW, icon: 'skull', kind: 'blast', stop: 90 }));
  // Hound of Ill Omen: a shadow hound bounds up beside the target.
  FX.register(
    'cf-hound-of-ill-omen',
    mark({
      pal: SHADOW,
      icon: 'hound',
      scale: 3,
      kind: 'soft',
      power: 0,
      extra: (s, T, t, F) => beside(F, t, 'hound', SHADOW, fadeOut(t, 800), -CELL),
    }),
  );
  // Umbral Form: the sorcerer turns to living shadow.
  FX.register(
    'cf-umbral-form',
    crown({
      pal: SHADOW,
      icon: 'hood',
      hold: 1300,
      motes: 0,
      wrap: (s, T, F, t, a) => ghostAt(F.x, F.y - 14, t, SHADOW, a),
    }),
  );
  // Wind Soul: a gust overhead and dashed wind rings around the sorcerer.
  FX.register(
    'cf-wind-soul',
    burst({
      pal: STORM,
      icon: 'wind',
      kind: 'soft',
      stop: 50,
      dashed: true,
      waves: [
        [0, 2],
        [200, 2],
      ],
    }),
  );
  // Warping Implosion: the sorcerer vanishes and space collapses inward where they stood.
  FX.register(
    'cf-warping-implosion',
    burst({
      pal: NECRO,
      icon: 'portal',
      flash: '#2a1040',
      extra: (s, F, t) => inward(F.x, F.y, t, R30 * 0.5, NECRO, fadeOut(t, 900)),
    }),
  );
  // Revelation in Flesh: an eye opens and tentacles flex around the sorcerer.
  FX.register(
    'cf-revelation-in-flesh',
    crown({
      pal: PSY,
      icon: 'eye',
      wrap: (s, T, F, t, a) => [-1, 1].forEach(d => show(icon('tentacle', PSY, 2), T.x + d * 14, T.y - 2, a)),
    }),
  );
  // Tides of Chaos: a tumbling die of chaos over the sorcerer.
  FX.register('cf-tides-of-chaos', crown({ pal: TRICK, icon: 'die', scale: 3, motes: 10 }));
  // Bend Luck: a purple die drops on the creature whose roll bends.
  FX.register('cf-bend-luck', mark({ pal: TRICK, icon: 'die', kind: 'soft', power: 0, shards: false }));
  // Favored by the Gods: a holy glow and a golden die.
  FX.register(
    'cf-favored-by-the-gods',
    crown({ pal: SUN, icon: 'die', scale: 3, wrap: (s, T, F, t, a) => pillars(T, F, t, SUN, a, 6, 18) }),
  );
  // Unearthly Recovery: radiance floods back into the sorcerer.
  FX.register('cf-unearthly-recovery', crown({ pal: SUN, icon: 'plus', scale: 3, motes: 12 }));
  // Empowered Healing: sparkles of power around the healed ally.
  FX.register(
    'cf-empowered-healing',
    crown({ pal: LIFE, icon: 'plus', motes: 14, wrap: (s, T, F, t, a) => pillars(T, F, t, TRICK, a, 6, 16) }),
  );
  // Otherworldly Wings: radiant wings spread.
  FX.register('cf-otherworldly-wings', crown({ pal: SUN, hold: 1300, wrap: (s, T, F, t, a) => wings(T, t, SUN, a) }));
  // Restore Balance: a brass gear clicks into place over the creature.
  FX.register('cf-restore-balance', crown({ pal: ORDER, icon: 'gear', scale: 3 }));
  // Trance of Order: gears turn around the sorcerer in perfect order.
  FX.register(
    'cf-trance-of-order',
    crown({ pal: ORDER, icon: 'gear', scale: 3, hold: 1300, wrap: (s, T, F, t, a) => gears(T, t, ORDER, a) }),
  );
  // Clockwork Cavalcade: a wave of gears and order 30 ft out.
  FX.register(
    'cf-clockwork-cavalcade',
    burst({
      pal: ORDER,
      icon: 'gear',
      rays: 10,
      waves: [
        [0, 3],
        [160, 2],
      ],
    }),
  );
  // Bastion of Law: a shield of brass wards around the ally.
  FX.register(
    'cf-bastion-of-law',
    crown({ pal: ORDER, icon: 'shield', wrap: (s, T, F, t, a) => gears(T, t, ORDER, a) }),
  );
  // Lunar Boons: a crescent moon over the sorcerer.
  FX.register('cf-lunar-boons', crown({ pal: DUSK, icon: 'moon', scale: 3 }));
  // Lunar Embodiment: the moon rises and moonlight stands up around the sorcerer.
  FX.register(
    'cf-lunar-embodiment',
    crown({ pal: DUSK, icon: 'moon', scale: 3, hold: 1300, wrap: (s, T, F, t, a) => pillars(T, F, t, DUSK, a, 8, 26) }),
  );

  // ================================================================ warlock
  // Fey Presence: a fey flower overhead and a dashed charm-wave 10 ft.
  FX.register('cf-fey-presence', burst({ pal: FEY, icon: 'flower', kind: 'soft', stop: 50, radius: 2, dashed: true }));
  // Misty Escape: the warlock dissolves into mist and reappears unseen.
  FX.register(
    'cf-misty-escape',
    crown({
      pal: FEY,
      motes: 0,
      hold: 1200,
      wrap(s, T, F, t, a) {
        if (t < 0) return;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * k.tau,
            r = 6 + k.ease(k.clamp(t / 500)) * 14;
          k.disc(F.x + Math.cos(ang) * r, F.y - 6 + Math.sin(ang) * r * 0.5, 4 * a, FEY[3]);
        }
        if (t > 400) ghostAt(F.x + 2 * CELL, F.y - 14, t, FEY, a * 0.5);
      },
    }),
  );
  // Dark Delirium: a dusk moon over the target and ripples of illusion.
  FX.register(
    'cf-dark-delirium',
    mark({
      pal: DUSK,
      icon: 'moon',
      kind: 'soft',
      power: 0,
      shards: false,
      hold: 1200,
      extra(s, T, t) {
        for (let i = 0; i < 3; i++) {
          const q = ((t / 600 + i / 3) % 1) * fadeOut(t, 900);
          if (q > 0) ring(T.x, T.y - 10, 6 + q * 18, DUSK, 1 - q, 1);
        }
      },
    }),
  );
  // Entropic Ward: a violet ward turns the blow aside.
  FX.register('cf-entropic-ward', crown({ pal: NECRO, icon: 'shield', kind: 'hit', stop: 70 }));
  // Healing Light: a warm plus of celestial light over the ally.
  FX.register(
    'cf-healing-light',
    crown({ pal: SUN, icon: 'plus', motes: 10, wrap: (s, T, F, t, a) => pillars(T, F, t, SUN, a, 6, 16) }),
  );
  // Searing Vengeance: the warlock rises in a blast of radiance.
  FX.register('cf-searing-vengeance', burst({ pal: SUN, icon: 'holy', rays: 12, radius: 6, flash: '#fff4c0' }));
  // Tentacle of the Deeps: a spectral tentacle rises and lashes the enemy.
  FX.register('cf-tentacle-of-the-deeps', mark({ pal: DEEP, icon: 'tentacle', scale: 3, stop: 110 }));
  // Fathomless Plunge: a splash ring and the warlock dives away.
  FX.register(
    'cf-fathomless-plunge',
    crown({
      pal: DEEP,
      kind: 'blast',
      stop: 70,
      hold: 1200,
      wrap(s, T, F, t, a) {
        if (t < 0) return;
        ring(F.x, F.y, 8 + k.ease(k.clamp(t / 500)) * 20, DEEP, a, 3);
        motes(F.x, F.y - 4, t, DEEP, 5, 12, 14, 26, 500);
        if (t > 450) ghostAt(F.x + 2 * CELL, F.y - 14, t, DEEP, a * 0.5);
      },
    }),
  );
  // Form of Dread: a skull mask and grey dread licking around the warlock.
  FX.register(
    'cf-form-of-dread',
    crown({
      pal: GRAVE,
      icon: 'skull',
      scale: 3,
      kind: 'blast',
      stop: 80,
      hold: 1300,
      wrap: (s, T, F, t, a) => flames(F, t, GRAVE, a, 9, 22),
    }),
  );
  // Spirit Projection: the warlock's spirit rises out of the body.
  FX.register(
    'cf-spirit-projection',
    crown({
      pal: GRAVE,
      hold: 1400,
      wrap: (s, T, F, t, a) => ghostAt(F.x, F.y - 20 - 10 * k.ease(fadeIn(t, 500)), t, GRAVE, a, 4),
    }),
  );
  // Defy Death: green life surges back into the warlock.
  FX.register(
    'cf-defy-death',
    crown({ pal: LIFE, icon: 'skull', motes: 12, wrap: (s, T, F, t, a) => pillars(T, F, t, LIFE, a, 6, 20) }),
  );
  // Indestructible Life: a big plus and the wounds knit.
  FX.register('cf-indestructible-life', crown({ pal: LIFE, icon: 'plus', scale: 3, motes: 12 }));
  // Dark One's Own Luck: a crimson die tumbles over the warlock.
  FX.register('cf-dark-ones-own-luck', crown({ pal: DREAD, icon: 'die', scale: 3 }));
  // Hurl Through Hell: the enemy drops into a pit of hellfire and vanishes.
  FX.register(
    'cf-hurl-through-hell',
    mark({
      pal: DREAD,
      icon: 'spikes',
      sigil: true,
      stop: 140,
      starSize: 34,
      hold: 1200,
      extra: (s, T, t, F) => flames(F, t, DREAD, fadeOut(t, 900), 9, 30),
    }),
  );
  // Accursed Specter: a vengeful specter rises beside the warlock.
  FX.register(
    'cf-accursed-specter',
    crown({ pal: NECRO, hold: 1300, wrap: (s, T, F, t, a) => beside(F, t, 'ghost', NECRO, a, CELL, 3) }),
  );
  // Hexblade's Curse: a violet hex sign brands the enemy.
  FX.register(
    'cf-hexblades-curse',
    mark({ pal: NECRO, icon: 'hexsign', scale: 3, kind: 'soft', power: 0, shards: false, sigil: true, hold: 1200 }),
  );
  // Bottled Respite: the warlock shrinks into the genie's lamp.
  FX.register(
    'cf-bottled-respite',
    crown({
      pal: GOLD,
      icon: 'lamp',
      scale: 3,
      hold: 1200,
      wrap(s, T, F, t, a) {
        const q = k.clamp(t / 600);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * k.tau + t / 200;
          speck(T.x + Math.cos(ang) * 16 * (1 - q), T.y - 28 + Math.sin(ang) * 8 * (1 - q) + 6 * q, GOLD, 2, 5);
        }
      },
    }),
  );
  // Elemental Gift: elemental wind lifts the warlock into flight.
  FX.register(
    'cf-elemental-gift',
    crown({
      pal: STORM,
      icon: 'lamp',
      wrap: (s, T, F, t, a) => [-1, 1].forEach(d => show(icon('wind', STORM, 1), T.x + d * 14, F.y - 4, a)),
    }),
  );
  // Limited Wish: the lamp glows and a burst of granted wishes sparkles.
  FX.register(
    'cf-limited-wish',
    crown({ pal: GOLD, icon: 'lamp', scale: 3, kind: 'blast', stop: 80, motes: 16, starSize: 30 }),
  );

  // ================================================================ wizard
  // Arcane Ward: a blue ward shimmers into a dome around the wizard.
  FX.register(
    'cf-arcane-ward',
    crown({ pal: ARCANE, icon: 'shield', wrap: (s, T, F, t, a) => ring(F.x, F.y - 10, 14, ARCANE, a, 2, true) }),
  );
  // Overchannel: arcane fire crackles up the wizard as they push the spell to its limit.
  FX.register(
    'cf-overchannel',
    crown({
      pal: ARCANE,
      icon: 'star',
      scale: 3,
      kind: 'blast',
      stop: 90,
      wrap: (s, T, F, t, a) => flames(F, t, ARCANE, a, 9, 24),
    }),
  );
  // Power Surge: a surge of force bursts on the enemy.
  FX.register('cf-power-surge', mark({ pal: ARCANE, icon: 'bolt', stop: 110 }));
  // Chronal Shift: a clock flips over the wizard and the roll rewinds.
  FX.register(
    'cf-chronal-shift',
    crown({
      pal: ARCANE,
      icon: 'clock',
      scale: 3,
      wrap: (s, T, F, t, a) => ring(T.x, T.y - 30, 16, ARCANE, a, 1, true),
    }),
  );
  // Momentary Stasis: the enemy freezes inside a clock sigil.
  FX.register(
    'cf-momentary-stasis',
    mark({ pal: ARCANE, icon: 'clock', kind: 'soft', power: 0, sigil: true, hold: 1200 }),
  );
  // Arcane Abeyance: a spell is folded into a glowing bead beside the wizard.
  FX.register(
    'cf-arcane-abeyance',
    crown({ pal: ARCANE, icon: 'clock', wrap: (s, T, F, t, a) => beside(F, t, 'gem', ARCANE, a) }),
  );
  // Bladesong: an elven blade overhead and quick blue streaks of the dance.
  FX.register(
    'cf-bladesong',
    crown({
      pal: ARCANE,
      icon: 'sword',
      hold: 1300,
      wrap(s, T, F, t, a) {
        for (let i = 0; i < 4; i++) {
          const ang = t / 160 + (i * k.tau) / 4;
          speck(F.x + Math.cos(ang) * 12, F.y - 10 + Math.sin(ang) * 5, ARCANE, 2, 5);
        }
      },
    }),
  );
  // Benign Transposition: the wizard and an ally swap places in a blue flicker.
  FX.register(
    'cf-benign-transposition',
    crown({
      pal: ARCANE,
      hold: 1100,
      wrap(s, T, F, t, a) {
        const q = k.ease(k.clamp(t / 400));
        ghostAt(F.x + 2 * CELL * (1 - q), F.y - 14, t, ARCANE, a);
        ghostAt(F.x + 2 * CELL * q, F.y - 14, t + 40, SHADOW, a);
      },
    }),
  );
  // The Third Eye: a great third eye opens over the wizard.
  FX.register('cf-the-third-eye', crown({ pal: ARCANE, icon: 'eye', scale: 3 }));
  // Portent: a dusk-violet d20 of fate over the wizard.
  FX.register('cf-portent', crown({ pal: DUSK, icon: 'die', scale: 3, motes: 10 }));
  // Illusory Self: an illusory double takes the hit and pops.
  FX.register(
    'cf-illusory-self',
    crown({ pal: TRICK, kind: 'hit', stop: 70, wrap: (s, T, F, t, a) => ghostAt(F.x - 10, F.y - 14, t, TRICK, a) }),
  );
  // Master Transmuter: a gem transmutes over the wizard with golden sparkles.
  FX.register('cf-master-transmuter', crown({ pal: GOLD, icon: 'gem', scale: 3, motes: 14 }));
  // Violent Attraction: gravity rings pull hard on the creature.
  FX.register(
    'cf-violent-attraction',
    mark({
      pal: DUSK,
      icon: 'portal',
      stop: 110,
      extra: (s, T, t, F) => inward(F.x, F.y, t, 22, DUSK, fadeOut(t, 800)),
    }),
  );
  // Event Horizon: a black well around the wizard drags everything inward.
  FX.register(
    'cf-event-horizon',
    burst({
      pal: NECRO,
      icon: 'portal',
      kind: 'soft',
      stop: 60,
      waves: [[0, 3]],
      extra: (s, F, t) => inward(F.x, F.y, t, R30, NECRO, fadeOut(t, 1000)),
    }),
  );
  // Awakened Spellbook: the spellbook flies open overhead.
  FX.register('cf-awakened-spellbook', crown({ pal: ARCANE, icon: 'book', scale: 3, motes: 10 }));
  // One with the Word: the book takes the damage in a flash of pages.
  FX.register('cf-one-with-the-word', crown({ pal: ARCANE, icon: 'book', kind: 'hit', stop: 80 }));
  // Manifest Mind: a spectral mind floats up a square away.
  FX.register(
    'cf-manifest-mind',
    crown({ pal: ARCANE, hold: 1300, wrap: (s, T, F, t, a) => beside(F, t, 'brain', ARCANE, a, CELL, 2) }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
