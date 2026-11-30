// node tools/showcase/record-all.js [creator|minis|table|spells|light]
// Cloud is in memory; the captured pixels are exclusively the current browser UI.
const { chromium } = require('playwright');
const L = require('./lib.js');
const fs = require('fs');
const path = require('path');
(async () => {
  const out = path.join(L.ROOT, '.tmp-test/showcase/segments');
  fs.mkdirSync(out, { recursive: true });
  const manifest = path.join(out, 'segments.json');
  const res = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : {};
  const server = await L.serve(),
    browser = await chromium.launch();
  const errors = [];
  const context = browser.newContext.bind(browser);
  browser.newContext = async options => {
    const ctx = await context(options);
    ctx.on('page', page => {
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('response', r => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
      });
    });
    return ctx;
  };
  try {
    for (const name of process.argv.length > 2
      ? process.argv.slice(2)
      : ['creator', 'minis', 'table', 'spells', 'light']) {
      res[name] = await require('./seg-' + name + '.js')(browser, `http://127.0.0.1:${server.address().port}/`, out);
      if (errors.length) throw Error(errors.join('\n'));
      fs.writeFileSync(manifest, JSON.stringify(res, null, 2));
      console.log(name, res[name]);
    }
    fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify({ errors }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
