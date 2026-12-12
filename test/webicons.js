// The website's shortcut icon: the page links it, the game server sends it, Chrome accepts the manifest, portals do not get it.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), PORT = 8793, URL = `http://localhost:${PORT}/`;
const results = []; let bad = 0;
const check = (name, ok, info) => { results.push((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  ' + JSON.stringify(info))); if (!ok) bad++; };
const pngSize = (b) => (b.readUInt32BE(0) === 0x89504e47 ? b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) : 'not a png');
(async () => {
  const srv = spawn(process.execPath, ['server/server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 60; i++) { try { if ((await fetch(URL + 'health')).ok) break; } catch (e) { } await new Promise((r) => setTimeout(r, 500)); }
    const html = await (await fetch(URL)).text(), head = html.slice(0, html.indexOf('<style>'));
    const links = [...head.matchAll(/<link rel="(icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    check('the page links a tab icon, an iPhone icon and the manifest', ['icon', 'apple-touch-icon', 'manifest'].every((r) => links.some((l) => l[0] === r)), links);
    const get = async (f) => { const r = await fetch(URL + f); return { ok: r.ok, type: r.headers.get('content-type'), buf: Buffer.from(await r.arrayBuffer()) }; };
    for (const [, f] of links) { const r = await get(f); check('the server sends ' + f, r.ok && r.buf.length > 300 && r.buf.equals(fs.readFileSync(path.join(ROOT, 'docs', f))), r.type); }
    check('the iPhone icon is 180x180', pngSize((await get('apple-touch-icon.png')).buf) === '180x180');
    const man = JSON.parse((await get('manifest.json')).buf);
    for (const ic of man.icons) { const r = await get(ic.src); check('manifest icon ' + ic.src + ' is ' + ic.sizes, r.ok && pngSize(r.buf) === ic.sizes, pngSize(r.buf)); }
    check('the shortcut is called SCORZ', man.name === 'SCORZ' && man.short_name === 'SCORZ');
    check('other files stay private', (await fetch(URL + 'package.json')).status === 404 && (await fetch(URL + 'constructor')).status === 404);
    browser = await chromium.launch();
    const page = await browser.newPage(), logs = []; page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
    await page.goto(URL, { timeout: 120000 });
    const cdp = await page.context().newCDPSession(page), m = await cdp.send('Page.getAppManifest');
    check('Chrome reads the manifest with no errors', m.url === URL + 'manifest.json' && !m.errors.length, m.errors);
    const inst = await cdp.send('Page.getInstallabilityErrors');
    const errs = inst.installabilityErrors.map((e) => e.errorId);
    check('Chrome can make an app shortcut with the icon', !errs.some((e) => /icon|manifest|name|start-url|display/i.test(e)), errs);
    check('no errors in the console', !logs.length, logs.slice(0, 4));
    const build = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');
    check('only the website page gets the icon links', (build.match(/\+ iconTag/g) || []).length === 1);
  } finally { if (browser) await browser.close(); srv.kill(); }
  console.log(results.join('\n')); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
