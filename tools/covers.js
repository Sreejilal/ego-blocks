#!/usr/bin/env node
/*
 * Makes the three CrazyGames cover images, drawn by the game's own 3D engine.
 *
 * Dec 2026 redo (CrazyGames asked for better covers; their guide: "don't just take a screenshot of the game", the main
 * character as the main visual, the name of the game in a big stylish font, "keep it simple"). Key art in layers:
 *   1. the stadium at sunset, softly blurred behind
 *   2. comic speed lines and a glow in the hero's colour
 *   3. the hero (ZENITH, the Generational character) in mid-strike with glowing eyes and a rim light in its colour
 *   4. the ball flying out at you with a streak of light
 *   5. the SCORZ title, big and tilted
 * Only the title as text (their rules: no other words, no icons or logos, no borders):
 *   landscape 1920x1080, portrait 800x1200, square 800x800  ->  dist/covers/
 *
 *   npm run build      (once, so docs/index.html is up to date)
 *   npm run covers     (COVER_LAYERS=1 also saves the separate layers in dist/covers/layers/)
 *
 * The images are for the submission form only. They are not part of the game and are not committed.
 * tools/videos.js uses shootCover() for the first frame of the preview videos.
 */
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'docs', 'index.html');
const OUT = path.join(ROOT, 'dist', 'covers');
const GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// the hero on the covers
const HERO = {
  style: 'ZENITH', club: 'NIGHTFALL',
  look: { hair: 'WOLF_CUT', color: 'JET', face: 'FACE_GRIN', acc: 'NO_ACC', gloves: 'NO_GLOVES', boots: 'GALAXY_BOOTS', kit: 'LIGHTNING', ball: 'CLASSIC_BALL' },
  yaw: 1.2, // turned three quarters away to the right, so the kick reads side-on (his right leg is on the camera side)
  // mid-strike, in the start screen's pose terms (Showcase.applyPose): the right leg swung through, arms out for balance
  pose: { by: 0.7, bx: -0.24, bz: -0.06, lL: 0.34, lLz: 0.06, lR: -1.5, lRz: -0.05, aL: -0.8, aLz: 1.35, aR: 1.0, aRz: -0.6, hx: 0.16, hy: 0 },
  ball: [1.3, -0.25, 1.0], // forward, side (minus = his right), height: just off the boot
  heroPx: [2000, 1867], // wide enough for the ball out in front // the hero layer is drawn this big, then shrunk onto each cover (smooth edges)
  bgPx: [2400, 1350],
};
const REST = { by: 0.72, bx: 0.02, bz: 0, aL: 0, aLz: 0.12, aR: 0, aRz: -0.12, lL: 0, lLz: 0.04, lR: 0, lRz: -0.06, hx: 0.04, hy: 0 }; // POSE_REST
// the old cover player, still used by tools/videos.js for the match it films
const LOOK = { style: 'THUNDER', look: { hair: 'MOHAWK' }, club: 'EMBER' };

// each cover's layout, in % of its width (x, title size) and height (y, hero height)
const COVERS = [
  { name: 'cover-landscape-1920x1080.png', w: 1920, h: 1080, bgPos: '50% 45%', hero: { cx: 61, bottom: 104, h: 108 }, title: { x: 4.5, y: 30, size: 16, rot: -6 }, burst: [65, 40] },
  { name: 'cover-portrait-800x1200.png', w: 800, h: 1200, bgPos: '55% 45%', hero: { cx: 41, bottom: 101, h: 71 }, title: { x: 50, y: 7, size: 26, rot: -6, center: true }, burst: [45, 58] },
  { name: 'cover-square-800x800.png', w: 800, h: 800, bgPos: '50% 45%', hero: { cx: 47, bottom: 106, h: 96 }, title: { x: 4, y: 5, size: 20, rot: -6 }, burst: [52, 50] },
];

/** draws the layers in the page (the game's loop is stopped first): the blurred-to-be stadium, the hero alone and the
    ball alone on clear backgrounds, and where the ball and the kicking foot are on the hero layer */
async function renderLayers(p) {
  return p.evaluate(({ H, REST }) => {
    const G = EGO.Game, W = EGO.World, S = EGO.Showcase, d = EGO.Save.data;
    G.manual = true; // the game's own loop stops: nothing moves while we draw
    d.style = H.style; d.club = H.club; d.flow = null; Object.assign(d.look, H.look); d.settings.quality = 'high';
    G.applyQuality(); W.setLook('sunset');
    S.ensure();
    const pl = S.p, P = pl.P;
    S.applyPose(Object.assign({}, REST, H.pose), H.yaw);
    P.eyes.visible = true; P.root.visible = true; S.group.visible = true; // glowing eyes in its own colour
    const sy = Math.sin(H.yaw), cy = Math.cos(H.yaw), [fw, sd, bh] = H.ball;
    S.ball.scale.setScalar(0.85); S.ball.position.set(sy * fw + cy * sd, bh, cy * fw - sy * sd); S.ball.rotation.set(0.25, 0.5, 0);
    EGO.FX.clear(); // no sparkles from the start screen floating in the picture
    W.scene.updateMatrixWorld(true);
    // covers may show only the title: no words from the advertising boards, banners or posters
    W.scene.traverse((o) => { if (o.material && o.material.map && o.material.map === W.T.ads) o.visible = false; });
    if (W.extras) for (const k of ['banners', 'posters', 'flags', 'flashes']) if (W.extras[k]) W.extras[k].visible = false;

    const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    const src = W.renderer;
    R.outputEncoding = src.outputEncoding; R.toneMapping = src.toneMapping; R.toneMappingExposure = src.toneMappingExposure;
    R.physicallyCorrectLights = src.physicallyCorrectLights; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(1);
    const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
    /** one picture: only = the objects to keep (on a clear background), hide = objects to leave out */
    const shot = (w, h, cam, { only, hide } = {}) => {
      R.setSize(w, h, false);
      const off = [];
      const keep = new Set(); if (only) for (const o of only) o.traverse((c) => keep.add(c));
      const drop = new Set(); if (hide) for (const o of hide) o.traverse((c) => drop.add(c));
      W.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible && ((only && !keep.has(o)) || drop.has(o))) { o.visible = false; off.push(o); } });
      const bg = W.scene.background; if (only) W.scene.background = null;
      R.setClearColor(0x000000, 0);
      R.render(W.scene, cam);
      const url = R.domElement.toDataURL('image/png');
      for (const o of off) o.visible = true;
      W.scene.background = bg;
      return url;
    };
    // 1. the stadium: low, looking up past the halfway line at the far stand and the sky
    const [bw, bhh] = H.bgPx;
    const camB = new THREE.PerspectiveCamera(50, bw / bhh, 0.3, 900);
    camB.position.set(-2, 1.2, -4); camB.lookAt(3, 5.5, 40); camB.updateMatrixWorld();
    const bgUrl = shot(bw, bhh, camB, { hide: [P.root, pl.blob, S.group] });
    // 2. the hero, lit like key art: a strong rim light in its colour from behind, a cool one from the other side, a soft key in front
    const [hw, hh] = H.heroPx;
    const camH = new THREE.PerspectiveCamera(30, hw / hh, 0.1, 100);
    camH.position.set(0.15, 0.62, 5.6); camH.lookAt(0.1, 1.12, 0); camH.updateMatrixWorld();
    const lights = [[pl.aura, 2.6, [-3, 4, -5]], ['#7cc8ff', 1.3, [4, 3, -4]], ['#fff1dc', 0.7, [2, 3, 6]]].map(([c, i, at]) => {
      const L = new THREE.DirectionalLight(lin(c), i); L.position.set(at[0], at[1], at[2]); L.target.position.set(0, 1, 0);
      W.scene.add(L, L.target); L.target.updateMatrixWorld(); return L;
    });
    const heroUrl = shot(hw, hh, camH, { only: [P.root] });
    const ballUrl = shot(hw, hh, camH, { only: [S.ball] });
    for (const L of lights) W.scene.remove(L, L.target);
    // where things land on the hero layer (0 to 1 across and down)
    const on = (v) => { const q = v.clone().project(camH); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
    const ballW = new THREE.Vector3(); S.ball.getWorldPosition(ballW);
    const foot = P.legR.localToWorld(new THREE.Vector3(0, -0.62, 0.05));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camH.quaternion).multiplyScalar(0.3);
    const b0 = on(ballW), b1 = on(ballW.clone().add(up));
    return { bg: bgUrl, hero: heroUrl, ball: ballUrl, hw, hh, aura: pl.aura, ballXY: b0, foot: on(foot), ballR: Math.abs(b0[1] - b1[1]) };
  }, { H: HERO, REST });
}

/** puts the layers together into cover c, w x h pixels, over the whole page */
async function composite(p, L, c, w, h) {
  await p.setViewportSize({ width: w, height: h });
  await p.evaluate(({ L, c, w, h }) => {
    const old = document.getElementById('cover-art'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'cover-art';
    const u = w / 100, v = h / 100, m = Math.min(w, h) / 100;
    const hex = L.aura.replace('#', ''), A = [0, 2, 4].map((i) => parseInt(hex.substr(i, 2), 16)).join(','); // the hero's colour as r,g,b
    const hh = c.hero.h * v, hw = hh * L.hw / L.hh, hx = c.hero.cx * u - hw / 2, hy = c.hero.bottom * v - hh;
    // the streak behind the ball: from the ball back towards the boot that struck it
    const fx = hx + L.foot[0] * hw, fy = hy + L.foot[1] * hh, bx = hx + L.ballXY[0] * hw, by = hy + L.ballXY[1] * hh;
    const br = L.ballR * hh, len = Math.hypot(bx - fx, by - fy) * 1.6 + br * 2, ang = Math.atan2(by - fy, bx - fx);
    const t = c.title, ts = t.size * u, k = ts / 42; // k: one step of the title's block shadow
    const fam = getComputedStyle(document.querySelector('#scr-lobby .title .t1') || document.querySelector('#scr-lobby .title')).fontFamily;
    const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => `${a * k * 1.2}px ${b * k * 1.2}px 0 #0b1030`);
    const deep = (col) => [1, 2, 3].map((i) => `${i * k}px ${i * k}px 0 ${col}`).concat([`${4.2 * k}px ${4.2 * k}px 0 #0b1030`, `${5 * k}px ${5 * k}px 0 #0b1030`]);
    const glow = `0 0 ${ts * 0.18}px rgba(${A},.55)`;
    const [gx, gy] = c.burst;
    el.innerHTML = `<style>
      #cover-art { position: fixed; left: 0; top: 0; width: ${w}px; height: ${h}px; overflow: hidden; z-index: 2147483647; background: #120c28; }
      #cover-art > * { position: absolute; }
      #cover-art .ca-bg { inset: -${3 * m}px; background-size: cover; filter: blur(${0.55 * m}px) saturate(1.3) brightness(.92) contrast(1.06); }
      #cover-art .ca-tint { inset: 0; background: radial-gradient(circle at ${gx}% ${gy}%, rgba(${A},.6) 0%, rgba(${A},.22) 30%, rgba(${A},0) 62%), linear-gradient(to bottom, rgba(14,8,36,0) 50%, rgba(14,8,36,.6) 100%); mix-blend-mode: screen; }
      #cover-art .ca-shade { inset: 0; background: linear-gradient(to bottom, rgba(14,8,36,0) 55%, rgba(14,8,36,.55) 100%); }
      #cover-art .ca-burst { inset: 0; background: repeating-conic-gradient(from 3deg at ${gx}% ${gy}%, rgba(255,255,255,.26) 0deg 1.4deg, rgba(255,255,255,0) 1.4deg 6.5deg);
        -webkit-mask-image: radial-gradient(circle at ${gx}% ${gy}%, transparent 0 ${11 * m}px, #000 ${30 * m}px, #000 ${70 * m}px, transparent ${95 * m}px); mix-blend-mode: screen; }
      #cover-art .ca-hero { filter: drop-shadow(0 0 ${0.35 * m}px rgba(${A},.95)) drop-shadow(0 0 ${2.2 * m}px rgba(${A},.55)); }
      #cover-art .ca-streak { transform-origin: 100% 50%; background: linear-gradient(to right, rgba(${A},0) 0%, rgba(${A},.35) 45%, rgba(255,240,255,.75) 100%);
        clip-path: polygon(0 47%, 100% 8%, 100% 92%, 0 53%); filter: blur(${0.5 * m}px); }
      #cover-art .ca-ball { filter: drop-shadow(0 0 ${0.5 * m}px #fff) drop-shadow(0 0 ${1.6 * m}px rgba(${A},.9)); }
      #cover-art .ca-title { font-family: ${fam}; font-size: ${ts}px; line-height: 1; white-space: nowrap; transform-origin: 0 50%;
        ${t.center ? `left: 0; width: ${w}px; text-align: center; transform-origin: 50% 50%;` : `left: ${t.x * u}px;`} top: ${t.y * v}px; transform: rotate(${t.rot}deg); }
      #cover-art .ca-title .t1 { color: #fff8ec; text-shadow: ${ring.concat(deep('#2147b8'), [glow]).join(', ')}; }
      #cover-art .ca-title .t2 { color: #4a92ff; text-shadow: ${ring.concat(deep('#1a2f80'), [glow]).join(', ')}; }
      #cover-art .ca-sub { font-family: ${fam}; font-size: ${(t.sub || 0) * u}px; line-height: 1; color: #ffcb3d; white-space: nowrap; left: 0; width: ${w}px; text-align: center;
        top: ${t.y * v + ts * 1.18}px; transform: rotate(${t.rot}deg); text-shadow: ${[1, 2, 3].map((i) => `${i * k * 0.6}px ${i * k * 0.6}px 0 #7a3b00`).concat([`${2.6 * k}px ${2.6 * k}px 0 #0b1030`, glow]).join(', ')}; }
      #cover-art .ca-vig { inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(5,3,20,0) 58%, rgba(5,3,20,.5) 100%); }
    </style>
      <div class="ca-bg" style="background-image: url(${L.bg}); background-position: ${c.bgPos}"></div>
      <div class="ca-shade"></div>
      <div class="ca-tint"></div>
      <div class="ca-burst"></div>
      <img class="ca-hero" src="${L.hero}" style="left: ${hx}px; top: ${hy}px; width: ${hw}px; height: ${hh}px">
      <div class="ca-streak" style="left: ${bx - len}px; top: ${by - br}px; width: ${len}px; height: ${br * 2}px; transform: rotate(${ang}rad)"></div>
      <img class="ca-ball" src="${L.ball}" style="left: ${hx}px; top: ${hy}px; width: ${hw}px; height: ${hh}px">
      <div class="ca-vig"></div>
      <div class="ca-title"><span class="t1">SCOR</span><span class="t2">Z</span></div>${c.sub ? `<div class="ca-sub">${c.sub}</div>` : ''}`;
    document.body.appendChild(el);
  }, { L, c, w, h });
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll('#cover-art img')].map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = r; })))]));
  await p.waitForTimeout(400);
}

async function openPage(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto(pathToFileURL(PAGE).href);
  await p.waitForFunction(() => window.EGO && EGO.Game.state === 'lobby', null, { timeout: 120000 });
  await p.waitForTimeout(1500); // the start screen settles (crowd, lights)
  return { ctx, p };
}

/** one cover picture c (from COVERS), drawn at w x h (default: its own size), saved to file */
async function shootCover(browser, c, file, w = c.w, h = c.h) {
  const { ctx, p } = await openPage(browser, w, h);
  const L = await renderLayers(p);
  await composite(p, L, c, w, h);
  await p.screenshot({ path: file });
  await ctx.close();
}

module.exports = { shootCover, COVERS, LOOK, HERO, PAGE, GL_ARGS };

if (require.main === module) {
  (async () => {
    if (!fs.existsSync(PAGE)) { console.error('Run npm run build first.'); process.exit(1); }
    fs.mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch({ args: GL_ARGS });
    const { ctx, p } = await openPage(browser, 1920, 1080);
    const L = await renderLayers(p); // drawn once, put together three ways
    if (process.env.COVER_LAYERS) {
      const dir = path.join(OUT, 'layers'); fs.mkdirSync(dir, { recursive: true });
      for (const k of ['bg', 'hero', 'ball']) fs.writeFileSync(path.join(dir, k + '.png'), Buffer.from(L[k].split(',')[1], 'base64'));
    }
    for (const c of COVERS) {
      await composite(p, L, c, c.w, c.h);
      await p.screenshot({ path: path.join(OUT, c.name) });
      console.log('saved dist/covers/' + c.name);
    }
    await ctx.close(); await browser.close();
  })().catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1); });
}
