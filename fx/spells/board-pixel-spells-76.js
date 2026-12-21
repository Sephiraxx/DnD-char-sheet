/* Pixel class abilities, batch 76: feats used from the sheet (Inspiring Leader).
   Drawn with the ability kit from batch 70. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  const A = FX?.abilityKit;
  if (!A) return;
  const k = FX.kit;
  const { R30, PAL, icon, show, burst, fadeOut } = A;
  const { GLORY, LIFE } = PAL;

  Object.assign(A.ICONS, {
    // Also in batch 72; repeated so this batch depends only on the kit in 70.
    speech: ['.44444444.', '4555555554', '4515151514', '4555555554', '.44445444.', '....454...', '....44....'],
  });

  // Inspiring Leader: a speech bubble raised over the speaker, golden waves rolling out 30 ft, and a small
  // shield of resolve rising over everyone the speech reaches.
  FX.register(
    'cf-inspiring-leader',
    burst({
      pal: GLORY,
      icon: 'speech',
      kind: 'soft',
      stop: 60,
      rays: 8,
      hold: 1400,
      waves: [
        [0, 3],
        [180, 2],
        [360, 1],
      ],
      extra(s, F, t) {
        if (t < 120) return;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * k.tau + 0.5,
            r = (0.35 + k.hash(i, 17, 1) * 0.5) * R30,
            q = k.clamp((t - 120 - i * 60) / 760);
          if (q <= 0 || q >= 1) continue;
          show(
            icon('shield', i % 2 ? GLORY : LIFE, 1),
            F.x + Math.cos(a) * r,
            F.y + Math.sin(a) * r * 0.5 - q * 22,
            fadeOut(q * 1000, 700, 300),
          );
        }
      },
    }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
