// Short class-card beat, recorded entirely from the character creator.
const L = require('./lib.js');
module.exports = async (browser, base, out) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    serviceWorkers: 'block',
    recordVideo: { dir: out, size: { width: 1280, height: 720 } },
  });
  const page = await ctx.newPage(),
    t0 = Date.now();
  await page.addInitScript(() => localStorage.setItem('dnd-entered-v1', '1'));
  await page.goto(base + 'app.html');
  await page.locator('#home-characters [data-action=party-create]').click();
  await page.locator('[data-cr=class][data-id=wizard]').waitFor();
  await L.ready(page);
  await page.evaluate(() => (document.querySelector('.creator-body').scrollTop = 260));
  await page.waitForTimeout(250);
  const start = Date.now();
  await page.waitForTimeout(1000);
  await L.glide(page, '[data-cr=filter][data-v=magic]');
  await page.waitForTimeout(900);
  await L.glide(page, '[data-cr=class][data-id=wizard]');
  await page.waitForTimeout(1500);
  const end = Date.now(),
    video = page.video();
  await ctx.close();
  return { file: await video.path(), from: (start - t0) / 1000, to: (end - t0) / 1000 };
};
