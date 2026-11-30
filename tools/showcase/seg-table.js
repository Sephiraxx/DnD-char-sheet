// Live DM roster followed by its generated, furnished pixel tavern.
const L = require('./lib.js');
module.exports = async (browser, base, out) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    serviceWorkers: 'block',
    recordVideo: { dir: out, size: { width: 1280, height: 720 } },
  });
  const p = L.party(),
    board = L.boardData('tavern', 3, 'small', [
      { id: 't1', kind: 'pc', character_id: 'c1', name: 'Lyra', x: 9, y: 7 },
      { id: 't2', kind: 'pc', character_id: 'c2', name: 'Bram', x: 9, y: 8 },
      { id: 't3', kind: 'pc', character_id: 'c3', name: 'Sera', x: 7, y: 8 },
      { id: 't4', kind: 'pc', character_id: 'c4', name: 'Nim', x: 6, y: 7 },
    ]);
  await ctx.exposeFunction('recParty', () => p);
  await L.exposeBoard(ctx, board);
  const page = await ctx.newPage(),
    t0 = Date.now();
  await L.stubCloud(page, 'dm');
  await page.goto(base + 'dm.html#camp');
  await page.getByText('GRIS42').first().waitFor();
  await L.ready(page);
  // Preload the actual board through the same button the DM uses. No loading frames are retained.
  await page.locator('[data-action=board-open]').click();
  await L.ready(page, true);
  await L.camera(page, [2, 0, 18, 11], { left: 15, top: 10, width: 840, height: 530 });
  await page.locator('[data-action=bd-close]').click();
  await page.locator('.party-grid').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const start = Date.now();
  await page.waitForTimeout(1100);
  const sera = p.characters.find(c => c.id === 'c3');
  sera.data = { ...sera.data, hp: 15 };
  await page.evaluate(row => window.recChanged('characters', { eventType: 'UPDATE', new: row }), sera);
  await page.waitForTimeout(1000);
  // Scroll back to the real board button, then move two party minis through the room.
  await page.locator('[data-action=board-open]').click();
  await page.waitForTimeout(600);
  await L.camera(page, [2, 0, 18, 11], { left: 15, top: 10, width: 840, height: 530 });
  await page.waitForTimeout(300);
  await L.drag(page, [9.5, 7.5], [9.5, 6.5]);
  await page.waitForFunction(() => Board._state().tokens.find(t => t.id === 't1').y === 6);
  await L.drag(page, [6.5, 7.5], [7.5, 7.5]);
  await page.waitForFunction(() => Board._state().tokens.find(t => t.id === 't4').x === 7);
  await page.waitForTimeout(1000);
  const end = Date.now(),
    video = page.video();
  await ctx.close();
  return { file: await video.path(), from: (start - t0) / 1000, to: (end - t0) / 1000 };
};
