#!/usr/bin/env node
/*
 * Makes the CrazyGames preview videos as a highlight reel (Dec 2026, owner: "i want a different video", "you can
 * reuse the videos we made for YouTube"): the four scenes of the YouTube ad (tools/ad.js: SLOW-MO, IMPACT SHOT,
 * an Awakening, a pass and a first-time finish), each under its own sky, filmed clean for CrazyGames' rules:
 * the cover picture as the first frame, 15 to 20 seconds, no sound at all, no words on top, no mouse pointer,
 * no fast forward, 1080p landscape 16:9 and portrait 2:3:
 *   reel-landscape-1920x1080.mp4 and reel-portrait-1080x1620.mp4  ->  dist/videos/
 *
 *   npm run build   (once, so docs/index.html is up to date)
 *   npm run reel    (both; or: node tools/reel.js landscape | portrait)
 *     --fresh   forget the plans and the saved frames
 *     --plan    only find the scenes (dist/videos/reel-plans.json)
 *
 * Step 1 tries seeds for each scene without drawing until it ends in your goal with its move shown (three scenes
 * at a time, each try in a fresh page: only the first scene in a page plays out exactly like the plan).
 * Step 2 films each scene one frame at a time. While filming, the game's timers (setTimeout) and CSS animations
 * run on the game's clock, so the GOAL banner, the cut-ins and the Awakening flashback play at their real speed
 * (filming one frame takes a second or more, so on the real clock they would flash past in a frame or two).
 * Filming is slow, so each run stops after VIDEO_MINUTES (default 8) and the next run carries on (frames wait in
 * dist/videos/work-*; they are deleted once the video is saved).
 * The videos are for the submission form only. They are not part of the game and are not committed.
 */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { shootCover, COVERS, PAGE, GL_ARGS } = require('./covers');
const { findFfmpeg } = require('./videos');
const { prepare, openStudio, CLIPS } = require('./ad');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist', 'videos');
const FPS = 30, STEP = 60 / FPS;
const HOLD = 15; // video frames on the cover alone (0.5 s)
const FADE = 12; // video frames to fade from the cover into the first scene
const FLASH = 5; // video frames of a soft white flash on each cut
const MIN_LEN = 15.6, MAX_LEN = 19.4; // seconds: their rule is 15 to 20
const PLAN_W = 640, PLAN_H = 360;
const VIDEOS = {
  landscape: { name: 'reel-landscape-1920x1080', w: 1920, h: 1080, cover: COVERS[0] },
  portrait: { name: 'reel-portrait-1080x1620', w: 1080, h: 1620, cover: COVERS[1] },
};
// the scenes in order: the ad's clip, its sky, when the goal must come (game frames into the scene), seconds shown before and after it.
// The Awakening's flashback slows the match to a tenth for 2.7 s, so that goal comes later than the others
const SCENES = [
  { id: 'slowmo', look: 'sunset', within: [40, 220], pre: 3.0, post: 1.1 },
  { id: 'impact', look: 'day', within: [30, 110], pre: 2.4, post: 1.3 },
  { id: 'awaken', look: 'night', within: [175, 330], pre: 3.3, post: 1.2 },
  { id: 'friends', look: 'sunset', within: [20, 220], pre: 3.2, post: 2.4 },
].map((s) => ({ ...CLIPS.find((c) => c.id === s.id), ...s }));
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const which = Object.keys(VIDEOS).filter((k) => args.includes(k));
const budget = (+process.env.VIDEO_MINUTES || 8) * 60000;
const t0 = Date.now();
const outOfTime = () => Date.now() - t0 > budget;

/** step 1: a seed whose scene ends in your goal, with its move, inside the scene's window */
async function planScene(browser, sc, first) {
  const tried = new Set();
  const order = [...(first ? [first] : []), ...Array.from({ length: 240 }, (_, i) => i + 1)];
  for (const seed of order) {
    if (tried.has(seed)) continue; tried.add(seed);
    const st = await openStudio(browser, PLAN_W, PLAN_H);
    await prepare(st.page, { ...sc, v: seed });
    const r = await st.page.evaluate((lim) => {
      while (SCENE.goalF < 0 && VID.frame - SCENE.start < lim) SCENE.step(false);
      return { goalF: SCENE.goalF, mine: SCENE.mine, move: !!SCENE.ok };
    }, sc.within[1] + 30);
    await st.ctx.close();
    const ok = r.mine && r.move && r.goalF >= sc.within[0] && r.goalF <= sc.within[1];
    if (ok || tried.size % 10 === 0) console.log(`  ${sc.id} seed ${seed}: ${ok ? 'GOAL at frame ' + r.goalF : 'no'} (${tried.size} tried)`);
    if (ok) return { seed, goalF: r.goalF };
    if (outOfTime()) return null;
  }
  throw new Error('no seed gave a goal for the ' + sc.id + ' scene');
}

/** where each scene starts and ends (game frames into the scene), stretched or trimmed to fit 15 to 20 seconds */
function cutsFor(plans) {
  const cuts = SCENES.map((sc) => {
    const g = plans[sc.id].goalF, start = Math.max(0, g - Math.round(sc.pre * 60));
    return { start, end: g + Math.round(sc.post * 60) };
  });
  const len = () => (HOLD + cuts.reduce((n, c) => n + Math.round((c.end - c.start) / STEP), 0)) / FPS;
  const last = cuts[cuts.length - 1];
  if (len() < MIN_LEN) last.end += Math.ceil((MIN_LEN - len()) * 60); // a longer celebration at the end
  for (let i = 0; len() > MAX_LEN && i < 400; i++) { const c = cuts[i % cuts.length]; if (c.end - c.start > 150) c.start += 6; } // a little less run-up in each
  return cuts;
}

/** in the page: from now on setTimeout and CSS animations follow the game's clock (CLOCK.now, in ms) */
async function gameClock(page) {
  await page.evaluate(() => {
    const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ui = rng(99), q = [], realClear = window.clearTimeout.bind(window);
    let id = 1e7;
    const C = window.CLOCK = { now: 0 };
    window.setTimeout = (fn, ms, ...a) => { q.push({ id: ++id, at: C.now + (+ms || 0), fn, a }); return id; };
    window.clearTimeout = (i) => { const k = q.findIndex((t) => t.id === i); if (k >= 0) q.splice(k, 1); else realClear(i); };
    C.advance = (ms) => {
      C.now += ms;
      for (;;) {
        let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= C.now && (k < 0 || q[i].at < q[k].at)) k = i;
        if (k < 0) break;
        const t = q.splice(k, 1)[0], sim = Math.random;
        Math.random = ui; // what the menus do with random numbers must not change the match
        try { if (typeof t.fn === 'function') t.fn(...t.a); } catch (e) {} finally { Math.random = sim; }
      }
    };
    C.anims = () => { for (const a of document.getAnimations()) { if (a._t0 == null) { a._t0 = C.now; a.pause(); } a.currentTime = C.now - a._t0; } };
    C.step = (draw) => { SCENE.step(draw); C.advance(1000 / 60); };
  });
}

/** step 2: film scene i of a video into dir (resuming from frames already there). Returns the number of frames,
    false if the scene played out differently from the plan, or null when out of time */
async function filmScene(browser, v, i, plan, cut, dir) {
  const sc = SCENES[i], total = Math.round((cut.end - cut.start) / STEP);
  const fname = (k) => path.join(dir, String(k).padStart(4, '0') + '.jpg');
  if (fs.existsSync(path.join(dir, 'done.json'))) return total;
  fs.mkdirSync(dir, { recursive: true });
  let have = 0; while (have < total && fs.existsSync(fname(have))) have++;
  const st = await openStudio(browser, v.w, v.h);
  const page = st.page;
  page.on('pageerror', (e) => console.log('  page error: ' + e.message));
  await prepare(page, { ...sc, v: plan.seed });
  await gameClock(page);
  const cover = i === 0 ? 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, 'work-' + v.name, 'cover.png')).toString('base64') : null;
  await page.evaluate(({ look, cover }) => {
    EGO.World.setLook(look);
    const fl = document.createElement('div'); fl.id = 'reel-flash';
    fl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;z-index:2147483646;pointer-events:none';
    document.body.appendChild(fl);
    if (!cover) return;
    const img = document.createElement('img'); img.id = 'reel-cover'; img.src = cover;
    img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:none';
    document.body.appendChild(img); return img.decode();
  }, { look: sc.look, cover });
  console.log(`  ${v.name} ${sc.id}: seed ${plan.seed}, frame ${have + 1} of ${total}`);
  // play (without drawing) up to the frame before the next one to film
  await page.evaluate((n) => { while (VID.frame - SCENE.start < n) CLOCK.step(false); }, cut.start + have * STEP);
  let last = Date.now();
  for (let k = have; k < total; k++) {
    if (outOfTime()) { await st.ctx.close(); console.log(`  saved ${k} of ${total} frames of ${sc.id}. Out of time for this run: run it again to carry on.`); return null; }
    await page.evaluate(({ STEP, k, FADE, FLASH, first }) => {
      for (let s = 0; s < STEP; s++) CLOCK.step(s === STEP - 1);
      CLOCK.anims();
      const cv = document.getElementById('reel-cover'); if (cv) cv.style.opacity = Math.max(0, 1 - (k + 1) / FADE);
      document.getElementById('reel-flash').style.opacity = first ? 0 : Math.max(0, 0.5 * (1 - k / FLASH));
    }, { STEP, k, FADE, FLASH, first: i === 0 });
    await page.screenshot({ path: fname(k), type: 'jpeg', quality: 93 });
    if ((k + 1) % 30 === 0) { const now = Date.now(); console.log(`  ${k + 1}/${total} frames (${((now - last) / 30000).toFixed(2)}s per frame)`); last = now; }
  }
  // the rest of the scene, to check it ended like the plan
  const r = await page.evaluate((end) => { while (SCENE.goalF < 0 && VID.frame - SCENE.start < end) CLOCK.step(false); return { goalF: SCENE.goalF, mine: SCENE.mine, ok: !!SCENE.ok }; }, cut.end);
  await st.ctx.close();
  if (r.goalF !== plan.goalF || !r.mine || !r.ok) {
    console.log(`  the ${sc.id} scene played out differently (goal at ${r.goalF}, not ${plan.goalF}), so it gets a new seed`);
    fs.rmSync(dir, { recursive: true, force: true });
    return false;
  }
  fs.writeFileSync(path.join(dir, 'done.json'), JSON.stringify({ total, seed: plan.seed }));
  return total;
}

async function makeVideo(browser, key, plans, savePlans, ff) {
  const v = VIDEOS[key], base = path.join(OUT, 'work-' + v.name);
  fs.mkdirSync(base, { recursive: true });
  const coverPng = path.join(base, 'cover.png');
  if (!fs.existsSync(coverPng)) { console.log(`  drawing the cover at ${v.w}x${v.h}`); await shootCover(browser, v.cover, coverPng, v.w, v.h); }
  const parts = [];
  for (let i = 0; i < SCENES.length; i++) {
    const sc = SCENES[i], dir = path.join(base, sc.id);
    for (;;) {
      const cut = cutsFor(plans)[i];
      const n = await filmScene(browser, v, i, plans[sc.id], cut, dir);
      if (n === null) return false;
      if (n) { parts.push({ dir, n }); break; }
      // a new seed: the scene changes, so every video's frames of it (and the cuts, which depend on it) go
      const p = await planScene(browser, sc, plans[sc.id].seed + 1);
      if (!p) return false;
      plans[sc.id] = p; savePlans();
      for (const k of Object.keys(VIDEOS)) for (const s of SCENES) fs.rmSync(path.join(OUT, 'work-' + VIDEOS[k].name, s.id), { recursive: true, force: true });
      return makeVideo(browser, key, plans, savePlans, ff);
    }
  }
  // the cover alone, then the scenes, into one silent video
  const coverJpg = path.join(base, 'cover.jpg');
  const total = HOLD + parts.reduce((n, p) => n + p.n, 0);
  const file = path.join(OUT, v.name + (ff.mp4 ? '.mp4' : '.webm'));
  const enc = ff.mp4 ? ['-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    : ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2'];
  // the cover as a JPEG like the other frames (the pipe takes one picture type)
  await new Promise((res, rej) => { const p = spawn(ff.bin, ['-y', '-loglevel', 'error', '-i', coverPng, '-q:v', '1', coverJpg]); p.on('close', (c) => (c ? rej(new Error('ffmpeg could not convert the cover')) : res())); });
  const p = spawn(ff.bin, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0', '-an', ...enc, file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((res) => p.on('close', res));
  const put = async (f) => { if (!p.stdin.write(fs.readFileSync(f))) await new Promise((res) => p.stdin.once('drain', res)); };
  for (let k = 0; k < HOLD; k++) await put(coverJpg);
  for (const part of parts) for (let k = 0; k < part.n; k++) await put(path.join(part.dir, String(k).padStart(4, '0') + '.jpg'));
  p.stdin.end();
  if ((await closed) !== 0) throw new Error('ffmpeg could not make ' + file);
  const mb = fs.statSync(file).size / 1e6, secs = total / FPS;
  console.log(`saved dist/videos/${path.basename(file)} (${secs.toFixed(1)}s, ${mb.toFixed(1)} MB${mb > 50 ? ', OVER their 50 MB limit' : ''}${secs < 15 || secs > 20 ? ', NOT 15 to 20 seconds' : ''})`);
  fs.rmSync(base, { recursive: true, force: true }); // the frames (a few hundred MB, and dist/ may sync to the cloud)
  return true;
}

if (require.main === module) (async () => {
  if (!fs.existsSync(PAGE)) { console.error('Run npm run build first.'); process.exit(1); }
  const ff = findFfmpeg();
  if (!ff) { console.error('No ffmpeg found. Run npx playwright install, or set FFMPEG to an ffmpeg.exe.'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const planFile = path.join(OUT, 'reel-plans.json');
  if (flag('--fresh')) { fs.rmSync(planFile, { force: true }); for (const k of Object.keys(VIDEOS)) fs.rmSync(path.join(OUT, 'work-' + VIDEOS[k].name), { recursive: true, force: true }); }
  const plans = fs.existsSync(planFile) ? JSON.parse(fs.readFileSync(planFile, 'utf8')) : {};
  const savePlans = () => fs.writeFileSync(planFile, JSON.stringify(plans, null, 2));
  const adPlans = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'ad', 'plans.json'), 'utf8')); } catch (e) { return {}; } })();
  const browser = await chromium.launch({ args: GL_ARGS });
  // plan the missing scenes three at a time (this PC is short of memory)
  const todo = SCENES.filter((sc) => !plans[sc.id]);
  for (let i = 0; i < todo.length; i += 3) {
    await Promise.all(todo.slice(i, i + 3).map(async (sc) => {
      console.log(`finding a scene for ${sc.id}`);
      const p = await planScene(browser, sc, adPlans[sc.id] && adPlans[sc.id].seed);
      if (p) { plans[sc.id] = p; savePlans(); }
    }));
  }
  if (SCENES.some((sc) => !plans[sc.id])) { await browser.close(); console.log('Out of time while finding scenes: run it again to carry on.'); process.exit(3); }
  const cuts = cutsFor(plans);
  console.log('scenes: ' + SCENES.map((sc, i) => `${sc.id} seed ${plans[sc.id].seed} (${((cuts[i].end - cuts[i].start) / 60).toFixed(1)}s)`).join(', '));
  if (flag('--plan')) { await browser.close(); return; }
  let all = true;
  for (const k of which.length ? which : Object.keys(VIDEOS)) if (!(await makeVideo(browser, k, plans, savePlans, ff))) { all = false; break; }
  await browser.close();
  if (!all) process.exit(3);
})().catch((e) => { console.error(e.stack.split('\n').slice(0, 3).join('\n')); process.exit(1); });
