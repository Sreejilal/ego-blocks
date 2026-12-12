// The website's icon (npm run webicons): what you see on a home screen, desktop or bookmark shortcut and on the browser tab.
// Our own blocky ball on SCORZ blue with the SCORZ title, drawn on a canvas like the app's icon (tools/appicons.js).
// Writes into docs/: icon-512.png and icon-192.png (rounded), icon-maskable-512.png (Android cuts its own shape out of it),
// apple-touch-icon.png (iPhone) and favicon.ico (16, 32 and 48). docs/manifest.json and build.js (iconTag) point at them.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), DOCS = path.join(ROOT, 'docs');
const FONT = path.join(ROOT, 'node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const out = await page.evaluate(async (font) => {
    const face = new FontFace('Jersey 10', `url(data:font/woff2;base64,${font})`); await face.load(); document.fonts.add(face);
    const mk = (s) => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
    const S = 1024;
    // the ball: a circle on a 14 x 14 grid of blocks, the same one as the app's icon
    const ball = (ctx, cx, cy, r) => {
      const N = 14, s = (r * 2) / N, dark = ['5,2', '6,2', '7,2', '8,2', '6,3', '7,3', '2,6', '2,7', '3,6', '3,7', '2,8', '10,6', '11,6', '10,7', '11,7', '11,8', '6,6', '7,6', '6,7', '7,7', '5,7', '8,7', '6,8', '7,8', '5,11', '6,11', '7,11', '8,11', '6,10', '7,10'];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x + 0.5 - N / 2, dy = y + 0.5 - N / 2, d = Math.hypot(dx, dy);
        if (d > N / 2) continue;
        const edge = d > N / 2 - 1.3, low = dy > 2.5 && dx > -5;
        ctx.fillStyle = dark.includes(x + ',' + y) ? '#141a2e' : edge ? (low ? '#b9c2d6' : '#dfe5f2') : low && d > 4 ? '#d3daea' : '#ffffff';
        ctx.fillRect(Math.round(cx - r + x * s), Math.round(cy - r + y * s), Math.ceil(s), Math.ceil(s));
      }
    };
    const bg = (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#3d7dff'); g.addColorStop(1, '#16308f'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#2f9e4f'; ctx.fillRect(0, S * 0.8, S, S * 0.2); ctx.fillStyle = '#3bb85f'; ctx.fillRect(0, S * 0.8, S, S * 0.035); };
    // the title like on the start screen and the covers: SCOR cream, Z blue, a dark outline and a block shadow
    const title = (ctx, cx, cy, width) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-6 * Math.PI / 180); ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'miter'; ctx.miterLimit = 3;
      ctx.font = "100px 'Jersey 10'"; const px = 100 * width / ctx.measureText('SCORZ').width; ctx.font = `${px}px 'Jersey 10'`;
      const w1 = ctx.measureText('SCOR').width, x0 = -width / 2, m = ctx.measureText('SCORZ'), y0 = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, k = px / 42;
      const both = (f) => { f('SCOR', x0, 0); f('Z', x0 + w1, 1); };
      ctx.strokeStyle = '#0a1030'; ctx.lineWidth = k * 5;
      for (let i = 4; i >= 0; i--) both((t, x) => ctx.strokeText(t, x + i * k * 0.5, y0 + i * k));
      for (let i = 4; i >= 1; i--) both((t, x, z) => { ctx.fillStyle = z ? '#1a2f80' : '#2147b8'; ctx.fillText(t, x + i * k * 0.5, y0 + i * k); });
      ctx.lineWidth = k * 2.4; both((t, x) => ctx.strokeText(t, x, y0));
      both((t, x, z) => { ctx.fillStyle = z ? '#4a92ff' : '#fff8ec'; ctx.fillText(t, x, y0); });
      ctx.restore();
    };
    const art = (draw) => { const c = mk(S), x = c.getContext('2d'); bg(x); draw(x); return c; };
    const logo = art((x) => { ball(x, 512, 400, 340); title(x, 512, 745, 900); });
    const mask = art((x) => { ball(x, 512, 420, 255); title(x, 512, 665, 660); }); // inside the middle circle Android always keeps
    const tiny = art((x) => ball(x, 512, 490, 440)); // a browser tab is too small to read a word on
    const size = (src, s, round) => {
      let c = src; while (c.width / 2 >= s) { const h = mk(c.width / 2), hx = h.getContext('2d'); hx.imageSmoothingQuality = 'high'; hx.drawImage(c, 0, 0, h.width, h.width); c = h; }
      const o = mk(s), x = o.getContext('2d'); x.imageSmoothingQuality = 'high';
      if (round) { x.beginPath(); x.roundRect(0, 0, s, s, s * round); x.clip(); }
      x.drawImage(c, 0, 0, s, s); return o.toDataURL('image/png').split(',')[1];
    };
    return { files: { 'icon-512.png': size(logo, 512, 0.2), 'icon-192.png': size(logo, 192, 0.2), 'icon-maskable-512.png': size(mask, 512), 'apple-touch-icon.png': size(logo, 180) }, ico: [[16, size(tiny, 16, 0.15)], [32, size(tiny, 32, 0.15)], [48, size(logo, 48, 0.15)]] };
  }, fs.readFileSync(FONT).toString('base64'));
  await browser.close();
  for (const [name, b64] of Object.entries(out.files)) fs.writeFileSync(path.join(DOCS, name), Buffer.from(b64, 'base64'));
  // an .ico file: a small header, one 16 byte entry per picture, then the pictures (PNG inside)
  const pics = out.ico.map(([s, b]) => [s, Buffer.from(b, 'base64')]), head = Buffer.alloc(6 + 16 * pics.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(pics.length, 4);
  let at = head.length;
  pics.forEach(([s, b], i) => { const o = 6 + i * 16; head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(at, o + 12); at += b.length; });
  fs.writeFileSync(path.join(DOCS, 'favicon.ico'), Buffer.concat([head, ...pics.map((p) => p[1])]));
  console.log('made the website icons in docs/: ' + [...Object.keys(out.files), 'favicon.ico'].join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
