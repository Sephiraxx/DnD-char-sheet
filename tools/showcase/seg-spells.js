// Real board receive path: another player's fireball, Misty Step and lasting Fog Cloud.
// Only cloud transport is simulated; all effects, movement and terrain use the app renderers.
const L = require('./lib.js');
module.exports = async (browser, base, out) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    serviceWorkers: 'block',
    recordVideo: { dir: out, size: { width: 1280, height: 720 } },
  });
  const board = L.boardData('cave', 5, 'small', [
    { id: 't1', kind: 'pc', character_id: 'c1', name: 'Lyra', x: 4, y: 4 },
    { id: 't2', kind: 'pc', character_id: 'c2', name: 'Bram', x: 5, y: 6 },
    { id: 't3', kind: 'pc', character_id: 'c3', name: 'Sera', x: 3, y: 6 },
    { id: 't4', kind: 'pc', character_id: 'c4', name: 'Nim', x: 4, y: 8 },
    { id: 'm1', kind: 'monster', combatant_id: 'k2', name: 'Ogro', x: 10, y: 5, size: 2 },
    { id: 'm2', kind: 'monster', name: 'Goblin 1', x: 8, y: 2, stage: 'placed' },
    { id: 'm3', kind: 'monster', name: 'Goblin 2', x: 12, y: 3, stage: 'placed' },
    { id: 'm4', kind: 'monster', name: 'Goblin 3', x: 13, y: 6, stage: 'placed' },
  ]);
  await ctx.exposeFunction('recParty', () => L.party());
  await L.exposeBoard(ctx, board);
  const page = await ctx.newPage(),
    t0 = Date.now();
  await L.stubCloud(page, 'dm');
  await page.goto(base + 'board.html#camp');
  await L.ready(page, true);
  await L.camera(page, [2, 1, 15, 10.5], { left: 25, top: 15, width: 1090, height: 550 });
  // Warm any bitmap resources the app itself requests, outside the retained interval.
  await page.evaluate(() =>
    ['fireball', 'misty-step', 'fog-cloud'].forEach(id => BoardInk.prepare(id, BoardSpells.kindFor(id))),
  );
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  const cast = async raw => page.evaluate(cast => window.boardMessage({ t: 'spell-fx', map: 'map', cast }), raw);
  const start = Date.now();
  await page.waitForTimeout(700);
  await cast({
    id: 'fireball',
    name: 'Bola de fuego',
    castId: 'showcase-fire',
    caster: 't1',
    point: { x: 10.5, y: 4.5 },
    area: { kind: 'circle', feet: 20, x: 10.5, y: 4.5, origin: { x: 4.5, y: 4.5 } },
    targets: ['m1', 'm2', 'm3'],
    element: 'fire',
    level: 3,
  });
  await page.waitForFunction(() => Board._state().spellCasts.some(e => e.id === 'fireball'));
  await page.waitForTimeout(2300);
  await page.evaluate(() =>
    window.boardMessage({
      t: 'spell-resolution',
      action: 'teleport-request',
      map: 'map',
      castId: 'showcase-step',
      placement: {
        map: 'map',
        campaign: 'camp',
        caster: 't1',
        casterBase: { x: 4.5, y: 4.5 },
        teleport: { x: 7, y: 4 },
        spellId: 'misty-step',
      },
    }),
  );
  await page.waitForFunction(() => Board._state().tokens.find(t => t.id === 't1').x === 7);
  await page.waitForTimeout(900);
  await cast({
    id: 'fog-cloud',
    name: 'Nube de niebla',
    castId: 'showcase-fog',
    caster: 't1',
    point: { x: 11, y: 6 },
    area: { kind: 'circle', feet: 20, x: 11, y: 6, origin: { x: 7.5, y: 4.5 } },
    targets: [],
    concentration: true,
    rounds: 100,
    level: 1,
  });
  await page.waitForTimeout(2600);
  await page.waitForFunction(() =>
    Board._state().spellCasts.some(e => e.id === 'fog-cloud' && e.until > performance.now()),
  );
  const end = Date.now(),
    video = page.video();
  await ctx.close();
  return { file: await video.path(), from: (start - t0) / 1000, to: (end - t0) / 1000 };
};
