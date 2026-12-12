#!/usr/bin/env node
/*
 * Build script: joins src/ into one playable HTML file.
 *
 *   node build.js              -> docs/index.html  (the public game: open it, or host it anywhere)
 *   node build.js --artifact   -> also dist/ego-blocks.html (body-only version for a claude.ai artifact)
 *   node build.js --crazygames -> also dist/crazygames/index.html (with the CrazyGames SDK, for their portal)
 *
 * The online server address baked into the builds (needed on CrazyGames and on GitHub Pages, which cannot run the
 * server themselves) is the one on Render, ego-blocks.onrender.com. SCORZ_SERVER=wss://other-server/ws changes it,
 * SCORZ_SERVER= (empty) leaves it out. A page the server sends itself (localhost, Render) always uses that server.
 *
 * docs/index.html is fully self-contained when `npm install` has been run:
 * Three.js and the three pixel fonts are inlined, so it works offline, on
 * itch.io as a single file, on GitHub Pages (folder /docs) and on game portals.
 * Without node_modules it falls back to the Three.js CDN and Google Fonts.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONTS = [
  // [css family, @fontsource package, file, weight]
  ['Jersey 10', 'jersey-10', 'jersey-10-latin-400-normal.woff2', 400],
  ['Jersey 15', 'jersey-15', 'jersey-15-latin-400-normal.woff2', 400],
  ['Silkscreen', 'silkscreen', 'silkscreen-latin-400-normal.woff2', 400],
  ['Silkscreen', 'silkscreen', 'silkscreen-latin-700-normal.woff2', 700],
];

// ---- 1. read sources -------------------------------------------------------
const head = fs.readFileSync(path.join(SRC, '00_head.html'), 'utf8');
const modules = fs.readdirSync(SRC).filter((f) => /^\d\d_.*\.js$/.test(f)).sort();
const js = modules.map((f) => `/* ---- ${f} ---- */\n` + fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');

// every module shares one scope inside this wrapper, in file-name order
const guard = "if (typeof THREE === 'undefined') { var bt = document.getElementById('boot'); if (bt) bt.textContent = 'COULD NOT LOAD THE 3D ENGINE. CHECK YOUR CONNECTION AND RELOAD.'; return; }";
const DEFAULT_SERVER = 'wss://ego-blocks.onrender.com/ws'; // the free Render server (render.yaml)
const SERVER = String(process.env.SCORZ_SERVER != null ? process.env.SCORZ_SERVER : DEFAULT_SERVER).trim();
if (SERVER && !/^wss?:\/\/[^\s'"<>]+$/.test(SERVER)) { console.error('SCORZ_SERVER must look like wss://your-server/ws'); process.exit(1); }
const gameFor = (cfg) => "(function () {\n'use strict';\n" + guard + '\nconst BUILD = ' + JSON.stringify(cfg) + ';\n' + js + '\n})();\n';
const game = gameFor({ portal: null, server: SERVER });

// ---- 2. syntax check without running anything ------------------------------
try { new vm.Script(game, { filename: 'game.js' }); }
catch (e) { console.error('SYNTAX ERROR in the game code:\n' + e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); }

// ---- 3. split 00_head.html into its <head> part and its <body> part --------
const titleM = head.match(/<title>[\s\S]*?<\/title>/);
const styleM = head.match(/<style>[\s\S]*?<\/style>/);
if (!titleM || !styleM) { console.error('src/00_head.html needs a <title> and a <style> block'); process.exit(1); }
const fontLinks = head.split('\n').filter((l) => /fonts\.(googleapis|gstatic)\.com/.test(l)).join('\n');
const bodyPart = head.slice(styleM.index + styleM[0].length).trim();

// ---- 4. optional inlining of Three.js and fonts ----------------------------
const safeScript = (code) => code.replace(/<\/script/gi, '<\\/script');
const threeFile = path.join(ROOT, 'node_modules', 'three', 'build', 'three.min.js');
let threeTag, fontTag, inlined = [];
if (fs.existsSync(threeFile)) { threeTag = '<script>\n' + safeScript(fs.readFileSync(threeFile, 'utf8')) + '\n</script>'; inlined.push('three.js'); }
else threeTag = `<script src="${THREE_CDN}"></script>`;
const fontFiles = FONTS.map(([fam, pkg, file, w]) => ({ fam, w, p: path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file) }));
if (fontFiles.every((f) => fs.existsSync(f.p))) {
  fontTag = '<style>\n' + fontFiles.map((f) => `@font-face{font-family:'${f.fam}';font-style:normal;font-weight:${f.w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(f.p).toString('base64')}) format('woff2');}`).join('\n') + '\n</style>';
  inlined.push('fonts');
} else fontTag = fontLinks;

// ---- 5. the public page ----------------------------------------------------
const pageFor = (code, extraHead) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#090b16">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="description" content="SCORZ: voxel football in your browser, 1v1 up to 5v5. Pick a style, find your Flow, climb from Wood to Obsidian.">
${titleM[0]}${extraHead}
${fontTag}
${styleM[0]}
</head>
<body>
${bodyPart}
${threeTag}
<script>
${safeScript(code)}</script>
</body>
</html>
`;
// visitor counting with Cloudflare Web Analytics (free, no cookies): the site token from the owner's Cloudflare account,
// in analytics.json ({ "cloudflare": "token" }) or SCORZ_CF_TOKEN. Website only: never the CrazyGames page (their rules),
// and only on a real https site (not localhost, not a file, so tests stay offline)
let CF_TOKEN = String(process.env.SCORZ_CF_TOKEN || '').trim();
try { if (!CF_TOKEN) CF_TOKEN = String(JSON.parse(fs.readFileSync(path.join(ROOT, 'analytics.json'), 'utf8')).cloudflare || '').trim(); } catch (e) {}
if (CF_TOKEN && !/^[a-f0-9]{20,64}$/i.test(CF_TOKEN)) { console.error('The Cloudflare token should be the long code of letters and numbers from the Web Analytics snippet'); process.exit(1); }
const cfTag = CF_TOKEN ? "\n<script>if (location.protocol === 'https:' && !navigator.webdriver) { var s = document.createElement('script'); s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.setAttribute('data-cf-beacon', JSON.stringify({ token: '" + CF_TOKEN + "' })); document.head.appendChild(s); }</script>" : '';
// Google and link previews (website only, Nov 2026: the owner set up Google Search Console). A title and description
// that say what the game is, the main address as the canonical one (the same page is also on GitHub Pages and itch.io),
// a preview picture for WhatsApp / Discord / YouTube links (docs/share.jpg) and VideoGame data for Google.
// robots.txt, sitemap.xml and Google's verification file (google84fef4218683ea75.html, never delete it) sit next to it in docs/.
const SITE = 'https://scorz.onrender.com/';
const SITE_TITLE = 'SCORZ: Free Blocky Football Game, Play in Your Browser';
const SITE_DESC = 'Free blocky 3D football game in your browser. 29 styles with powers, Awakenings, slow-mo, curve shots and online matches with friends. No download.';
const seoTag = `
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SCORZ">
<meta property="og:title" content="${SITE_TITLE}">
<meta property="og:description" content="${SITE_DESC}">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: 'SCORZ', url: SITE, description: SITE_DESC, image: SITE + 'share.jpg', genre: ['Sports', 'Football'], gamePlatform: ['Web browser', 'Android'], applicationCategory: 'Game', operatingSystem: 'Any', playMode: ['SinglePlayer', 'MultiPlayer'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } })}</script>`;
// the icon on shortcuts, home screens and the browser tab (website only: npm run webicons makes the pictures in docs/).
// Without it phones and computers draw a plain S. Plain file names, so it also works on GitHub Pages
const iconTag = `
<meta name="application-name" content="SCORZ">
<meta name="apple-mobile-web-app-title" content="SCORZ">
<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="manifest.json">`;
const page = pageFor(game, cfTag + seoTag + iconTag).replace(titleM[0], `<title>${SITE_TITLE}</title>`).replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${SITE_DESC}">`);
fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
// a test build into a temp folder (SCORZ_CG_OUT) leaves the public page alone, so its test server address never ends up on the website
if (!process.env.SCORZ_CG_OUT) fs.writeFileSync(path.join(ROOT, 'docs', 'index.html'), page);
if (!process.env.SCORZ_CG_OUT) console.log(CF_TOKEN ? 'visitor counting: Cloudflare Web Analytics is ON' : 'visitor counting: off (no Cloudflare token yet)');
if (!process.env.SCORZ_CG_OUT) console.log('built docs/index.html', (page.length / 1024).toFixed(0) + ' KB,', modules.length, 'modules,', inlined.length ? 'inlined: ' + inlined.join(' + ') : 'using CDN (run npm install to inline)');

// ---- 5b. the phone app (node build.js --app): the same page for the Android app in app/ (Capacitor). portal 'app' means
// no fullscreen button or phone tip (the app is always full screen) and no visitor counting. version: the cloud build's number
// (SCORZ_VERSION_CODE), so the app can tell when a newer build is on the Releases page (UI.appUpdate)
if (process.argv.includes('--app')) {
  const out = path.join(ROOT, 'app', 'www');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), pageFor(gameFor({ portal: 'app', server: SERVER, version: Number(process.env.SCORZ_VERSION_CODE) || 0 }), ''));
  console.log('built app/www/index.html');
}

// ---- 6. the CrazyGames page: their SDK in <head>, nothing else changes ------
if (process.argv.includes('--crazygames')) {
  const cg = pageFor(gameFor({ portal: 'crazygames', server: SERVER }), '\n<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>');
  const outDir = process.env.SCORZ_CG_OUT || path.join(ROOT, 'dist', 'crazygames'); // tests build into a temp folder
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), cg);
  console.log('built ' + path.relative(ROOT, path.join(outDir, 'index.html')), (cg.length / 1024).toFixed(0) + ' KB,', SERVER ? 'online server ' + SERVER : 'no online server (PLAY WITH FRIENDS is hidden; set SCORZ_SERVER)');
}

// ---- 7. claude.ai artifact version (body only; the host adds the skeleton) --
if (process.argv.includes('--artifact')) {
  const out = head + `\n<script src="${THREE_CDN}"></script>\n<script>\n${safeScript(game)}</script>\n`;
  fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'dist', 'ego-blocks.html'), out);
  console.log('built dist/ego-blocks.html', (out.length / 1024).toFixed(0) + ' KB');
}
