// node tools/neighbour-evidence.js: guarda los seis empalmes con el pintor real del tablero.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const ROOT = path.join(__dirname, '..');

async function render(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
  await page.route('**/neighbour-evidence.html', route =>
    route.fulfill({
      contentType: 'text/html',
      body: '<meta charset="utf-8"><script src="board-core.js"></script><script src="board-art.js"></script><script src="board-props.js"></script><script src="board-gen.js"></script><style>body{margin:0;background:#11191c}canvas{display:block}</style><canvas id="evidence"></canvas>',
    }),
  );
  await page.goto(base + 'neighbour-evidence.html');
  await page.evaluate(() => {
    const pairs = [
      ['castle', 'trail', 's'],
      ['castle', 'woods', 's'],
      ['village', 'river', 'e'],
      ['river', 'swamp', 's'],
      ['cave', 'cave', 'e'],
      ['dungeon', 'dungeon', 'e'],
    ];
    const tile = 16,
      panelW = 1010,
      panelH = 800,
      margin = 30;
    const canvas = document.querySelector('canvas');
    canvas.width = panelW * 3;
    canvas.height = panelH * 2;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#11191c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pairs.forEach(([type, next, side], index) => {
      const a = BoardGen.generate(type, { seed: 42, cols: 30, rows: 20 }),
        shared = BoardCore.OPPOSITE[side];
      // Abertura de prueba del DM, con el suelo propio de cada tipo.
      if (['cave', 'dungeon'].includes(type))
        a.terrain = BoardCore.paint(
          a,
          a.terrain,
          BoardCore.rect(a.cols - 3, 9, a.cols - 1, 11),
          type === 'cave' ? 'a' : 'f',
        );
      const sourceTerrain = a.terrain;
      const b = BoardGen.generate(next, {
        seed: 87,
        cols: 30,
        rows: 20,
        seam: { side: shared, band: BoardCore.edgeBand(a, a.terrain, side) },
      });
      if (a.terrain !== sourceTerrain) throw Error('El empalme cambió el mapa original.');
      const x = (index % 3) * panelW + margin,
        y = Math.floor(index / 3) * panelH + 68;
      ctx.fillStyle = '#f2d5a0';
      ctx.font = '20px monospace';
      ctx.fillText(`${type} → ${next} · ${side === 's' ? 'sur / norte' : 'este / oeste'}`, x, y - 30);
      const paint = (m, xx, yy) => {
        ctx.save();
        ctx.translate(xx, yy);
        ctx.imageSmoothingEnabled = false;
        BoardArt.paintPixel(ctx, m, m.terrain, tile);
        BoardProps.paint(ctx, m.props, tile, true);
        ctx.restore();
      };
      paint(a, x, y);
      const bx = side === 'e' ? x + a.cols * tile : x,
        by = side === 's' ? y + a.rows * tile : y;
      paint(b, bx, by);
      // La línea sólo asoma fuera de los mapas: ningún trazo tapa el empalme.
      ctx.strokeStyle = '#ffd581';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (side === 's') {
        const yy = by;
        ctx.moveTo(x - 14, yy);
        ctx.lineTo(x, yy);
        ctx.moveTo(x + a.cols * tile, yy);
        ctx.lineTo(x + a.cols * tile + 14, yy);
      } else {
        const xx = bx;
        ctx.moveTo(xx, y - 14);
        ctx.lineTo(xx, y);
        ctx.moveTo(xx, y + a.rows * tile);
        ctx.lineTo(xx, y + a.rows * tile + 14);
      }
      ctx.stroke();
    });
  });
  const out = path.join(ROOT, '.tmp-test/neighbours');
  fs.mkdirSync(out, { recursive: true });
  await page.locator('canvas').screenshot({ path: path.join(out, 'seams.png') });
  await page.close();
}

async function main() {
  const server = http.createServer((req, res) => {
    const file = path.resolve(ROOT, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader('content-type', file.endsWith('.js') ? 'application/javascript' : 'text/html');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = await require('playwright').chromium.launch({ headless: true });
  try {
    await render(browser, `http://127.0.0.1:${server.address().port}/`);
    console.log('.tmp-test/neighbours/seams.png');
  } finally {
    await browser.close();
    server.close();
  }
}
module.exports = render;
if (require.main === module)
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
