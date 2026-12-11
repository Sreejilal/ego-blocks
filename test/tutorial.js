// The tutorial (Nov 2026, CrazyGames onboarding): a brand-new player lands straight in it behind CLICK TO PLAY. Only the
// core in 7 steps (move, get the ball, pass, pass and switch, win it back, score, done; Dec 2026: just you and a teammate
// at first, your pass makes you the one who gets it, then a defender comes on with the ball) with pictures of the keys that light up while held (Z Q S D on a
// French keyboard), SKIP (the button, ENTER or the pause menu) goes straight into a quick match. Also NEW? PLAY THE
// TUTORIAL on the start screen and on How to Play. The end gives a first-time bonus and a button into a quick match.
// Played here with real keys and mouse buttons. The box fits on phones and the button to press glows.
const { chromium } = require('playwright');
const path = require('path');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const URL = require('url').pathToFileURL(path.join(__dirname, '..', 'docs', 'index.html')).href;

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const logs = [];
  const mk = async (opts, init, state = 'lobby') => {
    const p = await (await browser.newContext(opts)).newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', (e) => logs.push(e.message));
    if (init) await p.addInitScript(init);
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await p.goto(URL, { timeout: 120000 }); await p.waitForFunction((s) => window.EGO && EGO.Game.state === s, state, { timeout: 120000 });
    await p.evaluate(() => { EGO.Game.introTest = false; }); // no match intro here (test/intro.js has it)
    return p;
  };

  // a brand-new player (a real browser, not a test robot) lands on the pitch, behind CLICK TO PLAY
  {
    const N = await mk({ viewport: { width: 1280, height: 720 } }, () => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }), 'match');
    const r = await N.evaluate(() => ({ size: EGO.Game.match.size, ramp: EGO.ROOKIE_RAMP.map((x) => x[0]).join(''), t0: EGO.Game.match.phaseT, keys: document.querySelectorAll('#tg-keys .kc').length, frozen: (EGO.Game.stepManual(30), EGO.Game.match.phase === 'kickoff' && EGO.Game.match.phaseT), mode: EGO.Game.match.mode, gate: !document.getElementById('tut-gate').hidden, go: document.getElementById('tg-go').textContent, onboarded: EGO.Save.data.onboarded, cam: EGO.Save.data.settings.cam }));
    await N.screenshot({ path: __dirname + '/shots/tut0_gate.png', timeout: 120000 });
    check('a brand-new player lands straight in a real match that waits at kickoff, behind a big CLICK TO PLAY with the keys pictured', r.mode === 'quick' && r.size === 2 && r.ramp === '22334' && r.frozen === r.t0 && r.keys === 4 && r.gate && r.go === 'CLICK TO PLAY' && r.onboarded, r);
    check('and sees their own player (third person)', r.cam === 'third', r.cam);
    await N.mouse.click(640, 360);
    const g = await N.evaluate(() => document.getElementById('tut-gate').hidden);
    const go = await N.evaluate(() => { const G = EGO.Game, m = G.match, t = m.phaseT; G.stepManual(20); const b = EGO.BallCue; return { runs: m.phaseT > t, gate: G.gate, help: b.help(), ghost: !!b.ghost && b.ghost.visible, big: m.ball.mesh.scale.x }; });
    check('one click and you are playing, with the ball marked for a new player', g && go.runs && !go.gate && go.help && go.ghost && go.big > 1.2, go);
    await N.reload(); await N.waitForFunction(() => window.EGO && EGO.Game.state === 'lobby', null, { timeout: 120000 });
    check('only the first time: the next visit opens the start screen', await N.evaluate(() => EGO.Game.state === 'lobby' && !document.getElementById('go-tut').hidden));
    await N.context().close();
  }

  const A = await mk({ viewport: { width: 1280, height: 720 } });
  check('a new player sees NEW? PLAY THE TUTORIAL', await A.evaluate(() => !document.getElementById('go-tut').hidden));
  await A.evaluate(() => { EGO.Save.data.settings.cutins = false; });
  await A.click('#go-tut');
  const s1 = await A.evaluate(() => { EGO.Game.stepManual(3, true); return { mode: EGO.Game.match.mode, box: !document.getElementById('tutbox').hidden, n: document.getElementById('tut-n').textContent, title: document.getElementById('tut-title').textContent, text: document.getElementById('tut-text').textContent, mark: EGO.TutHud.mark && EGO.TutHud.mark.visible, clock: document.getElementById('clock').textContent, keys: [...document.querySelectorAll('#tut-keys .kc')].map((k) => k.textContent).join(''), skip: !document.getElementById('tut-skip').hidden }; });
  check('step 1 of 7: MOVE, a short line, pictures of W A S D and a gold square', s1.mode === 'tutorial' && s1.box && /STEP 1 OF 7/.test(s1.n) && s1.title === 'MOVE' && s1.text === 'RUN TO THE GOLD SQUARE' && s1.keys === 'WASD' && s1.mark && s1.clock === '1/7', s1);
  check('there is a SKIP button', s1.skip, s1);
  const lit = await A.evaluate(() => { EGO.Input.down.add('KeyW'); EGO.Game.stepManual(1, true); const on = document.querySelector('#tut-keys .kc[data-code="KeyW"]').classList.contains('on'); EGO.Input.down.delete('KeyW'); EGO.Game.stepManual(1, true); return { on, off: !document.querySelector('#tut-keys .kc[data-code="KeyW"]').classList.contains('on') }; });
  check('the W key lights up while you hold it', lit.on && lit.off, lit);
  await A.screenshot({ path: __dirname + '/shots/tut1_move.png', timeout: 120000 });
  // play it through with real inputs
  const run = await A.evaluate(() => {
    const m = EGO.Game.match, h0 = m.human, d = m.teams[1][0], T = m.tut, I = EGO.Input, C = EGO.Cam;
    const face = (x, z) => { const h = m.human; C.yaw = Math.atan2(x - h.pos.x, z - h.pos.z); C.snapYaw = null; }; // (m.human changes when you switch)
    const until = (fn, max = 300) => { const s = T.step; for (let i = 0; i < max && T.step === s && m.phase !== 'end'; i++) fn(i); return T.step !== s; };
    const title = () => (EGO.Game.stepManual(1, true), document.getElementById('tut-title').textContent);
    const ok = {}, pics = {}, seen = {};
    seen.start = { away: d.tutAway === true, hidden: !d.P.root.visible && !d.blob.visible, onPitch: m.players.filter((p) => p.P.root.visible).length };
    ok.move = until(() => { face(T.mark.x, T.mark.z); I.down.add('KeyW'); EGO.Game.stepManual(4, false); }); I.down.delete('KeyW');
    ok.ball = until(() => { face(m.ball.pos.x, m.ball.pos.z); I.down.add('KeyW'); EGO.Game.stepManual(3, false); }); I.down.delete('KeyW');
    EGO.Game.stepManual(1, true); pics.pass = document.querySelector('#tut-keys .mouse.r') ? 'right mouse' : document.getElementById('tut-keys').innerHTML;
    const pass = () => until(() => { I.edges.add('Mouse2'); I.mouseR = true; EGO.Game.stepManual(1, false); I.mouseR = false; I.up.add('Mouse2'); EGO.Game.stepManual(6, false); }, 60);
    ok.pass = pass();
    seen.pass = { you: m.human !== h0 && m.human.team === 0, ball: m.ball.owner === m.human, title: title() };
    pics.switch = document.querySelector('#tut-keys .mouse.r') ? 'right mouse' : document.getElementById('tut-keys').innerHTML;
    let back = null;
    ok.switch = until(() => { if (!back) { I.edges.add('Mouse2'); I.mouseR = true; EGO.Game.stepManual(1, false); I.mouseR = false; I.up.add('Mouse2'); } EGO.Game.stepManual(6, false); if (!back && m.human === h0 && m.ball.owner === h0) back = { you: true, ball: true, at: T.t }; }, 80);
    seen.back = Object.assign({ you: false, ball: false }, back, { title: title() });
    seen.tackle = { shown: d.P.root.visible && !d.tutAway, his: m.ball.owner === d, keys: [...document.querySelectorAll('#tut-keys .kc')].map((k) => k.textContent).join('') };
    let tackles = 0;
    ok.tackle = until(() => {
      const h = m.human, b = m.ball, tgt = b.owner ? b.owner.pos : b.pos;
      face(tgt.x, tgt.z); I.down.add('KeyW');
      if (b.owner === d && Math.hypot(d.pos.x - h.pos.x, d.pos.z - h.pos.z) < 2.4 && h.tackleCd <= 0) { I.edges.add('KeyF'); tackles++; }
      EGO.Game.stepManual(2, false);
    }, 900); I.down.delete('KeyW');
    seen.won = { tackles, title: title() };
    // a lost ball comes back: your teammate takes it in the SCORE! step, and a moment later it is yours again
    const mate = m.teams[0].find((p) => p !== m.human);
    m.possess(mate, true); EGO.Game.stepManual(70, false);
    seen.lost = { back: m.ball.owner === m.human, note: [...document.querySelectorAll('.toast, #toasts *')].some((e) => /COMES BACK TO YOU/.test(e.textContent)) };
    EGO.Game.stepManual(1, true); pics.shoot = document.querySelector('#tut-keys .mouse.l') ? 'left mouse' : document.getElementById('tut-keys').innerHTML;
    ok.shoot = until(() => { face(0, m.oppGoalZ(0)); I.edges.add('Mouse0'); I.mouseL = true; EGO.Game.stepManual(24, false); I.mouseL = false; I.up.add('Mouse0'); EGO.Game.stepManual(90, false); }, 14);
    const last = { title: title() };
    for (let i = 0; i < 100 && EGO.Game.state === 'match'; i++) EGO.Game.stepManual(10, false);
    return { ok, pics, seen, last, state: EGO.Game.state, step: T.step };
  });
  check('every step can be done with real keys and mouse buttons (a missed shot comes back to you)', Object.values(run.ok).every(Boolean), run.ok);
  check('at the start only you and your teammate are on the pitch (the defender is hidden and off the map)', run.seen.start.away && run.seen.start.hidden && run.seen.start.onPitch === 2, run.seen.start);
  check('your pass makes you the teammate who got it: NOW YOU ARE HIM', run.seen.pass.you && run.seen.pass.ball && run.seen.pass.title === 'NOW YOU ARE HIM', run.seen.pass);
  check('passing it back makes you your first player again, then WIN IT BACK', run.seen.back.you && run.seen.back.ball && run.seen.back.title === 'WIN IT BACK', run.seen.back);
  check('WIN IT BACK: the defender comes on with the ball, the F key is pictured, and a slide tackle wins it', run.seen.tackle.shown && run.seen.tackle.his && run.seen.tackle.keys === 'F' && run.seen.won.tackles >= 1 && run.seen.won.title === 'SCORE!', { t: run.seen.tackle, w: run.seen.won });
  check('a ball someone else takes comes back to you (THE BALL COMES BACK TO YOU)', run.seen.lost.back, run.seen.lost);
  check('PASS shows the right mouse button, SCORE the left one', run.pics.pass === 'right mouse' && run.pics.switch === 'right mouse' && run.pics.shoot === 'left mouse', run.pics);
  check('the last step says YOU ARE READY', run.last.title === 'YOU ARE READY', run.last);
  const end = await A.evaluate(() => ({ state: EGO.Game.state, title: document.getElementById('r-title').textContent, earn: document.getElementById('r-earn').textContent, again: document.getElementById('r-again').textContent, em: EGO.Save.data.emeralds, done: EGO.Save.data.tutorial, played: EGO.Save.data.stats.played }));
  check('the end: TUTORIAL DONE, +100 first time, it does not count as a match', end.state === 'results' && end.title === 'TUTORIAL DONE' && /\+100/.test(end.earn) && end.em === 600 && end.done && end.played === 0, end);
  await A.screenshot({ path: __dirname + '/shots/tut2_done.png', timeout: 120000 });
  const next = await A.evaluate(() => { document.getElementById('r-again').click(); const r = { mode: EGO.Game.match.mode, again: document.getElementById('r-again').textContent }; EGO.Game.toLobby(); return Object.assign(r, { btn: !document.getElementById('go-tut').hidden }); });
  check('PLAY A QUICK MATCH starts one; the start screen button goes away', next.mode === 'quick' && !next.btn, next);
  const again = await A.evaluate(() => { EGO.UI.show('howto'); document.getElementById('howto-tut').click(); EGO.Game.stepManual(2, true); const r = { mode: EGO.Game.match.mode }; EGO.Game.forfeit(); return Object.assign(r, { state: EGO.Game.state, em: EGO.Save.data.emeralds }); });
  check('How to Play has PLAY THE TUTORIAL; quitting goes back with no bonus', again.mode === 'tutorial' && again.state === 'lobby' && again.em === 600, again);
  // SKIP: the button, ENTER, the pause menu: straight into a real match
  const skip = await A.evaluate(() => {
    const G = EGO.Game, out = {};
    G.startMatch('tutorial'); G.stepManual(2); document.getElementById('tut-skip').click(); out.button = G.match.mode;
    G.startMatch('tutorial'); G.stepManual(2); EGO.Input.edges.add('Enter'); G.stepManual(1); out.enter = G.match.mode;
    G.startMatch('tutorial'); G.stepManual(2); G.pause(); out.label = document.getElementById('p-forfeit').textContent; document.getElementById('p-forfeit').click(); out.pause = G.match.mode; out.state = G.state;
    out.em = EGO.Save.data.emeralds;
    G.toLobby();
    return out;
  });
  check('SKIP, ENTER and the pause menu (SKIP TUTORIAL) all go straight into a quick match, no bonus', skip.button === 'quick' && skip.enter === 'quick' && skip.label === 'SKIP TUTORIAL' && skip.pause === 'quick' && skip.state === 'match' && skip.em === 600, skip);
  await A.context().close();

  // a French keyboard: the pictures say Z Q S D
  {
    const F = await mk({ viewport: { width: 1280, height: 720 } }, () => { Object.defineProperty(Navigator.prototype, 'keyboard', { get: () => ({ getLayoutMap: () => Promise.resolve(new Map([['KeyW', 'z'], ['KeyA', 'q'], ['KeyS', 's'], ['KeyD', 'd'], ['KeyQ', 'a']])) }) }); });
    const k = await F.evaluate(() => { EGO.Game.startMatch('tutorial'); EGO.Game.stepManual(3, true); return [...document.querySelectorAll('#tut-keys .kc')].map((e) => e.textContent).join(''); });
    check('a French (AZERTY) keyboard sees Z Q S D', k === 'ZQSD', k);
    const fr = await F.evaluate(() => { EGO.Game.toLobby(); const howto = [...document.querySelectorAll('#scr-howto [data-kc]')].slice(0, 4).map((e) => e.textContent).join(''); EGO.Game.startMatch('quick'); EGO.Game.stepManual(2, true); const slot = document.querySelector('#slot0 .key').textContent; EGO.Game.toLobby(); return { howto, slot }; });
    check('French keyboard: How to Play says Z Q S D and the first power key says A', fr.howto === 'ZQSD' && fr.slot === 'A', fr);
    await F.context().close();
  }

  // phones
  for (const [w, h, tag] of [[390, 844, 'up'], [844, 390, 'side']]) {
    const P = await mk({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await P.evaluate(() => { EGO.Save.data.settings.autoFs = false; });
    await P.tap('#go-tut');
    const lay = await P.evaluate(() => {
      EGO.Game.stepManual(3, true);
      const r = (el) => { const q = el.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top), b: Math.round(q.bottom) }; };
      const box = r(document.getElementById('tutbox'));
      const others = ['#minimap', '.scorebar', '#touch [data-act="pause"]', '#touch [data-act="cam"]', '#touch [data-act="emote"]', '#touch [data-act="shoot"]', '#t-stick .base', '#fkpanel'].map((s) => document.querySelector(s)).filter((e) => e && e.offsetParent && getComputedStyle(e).display !== 'none' && !e.hidden).map((e) => [e.id || e.className || e.dataset.act, r(e)]);
      const hits = others.filter(([, q]) => !(box.r <= q.l || q.r <= box.l || box.b <= q.t || q.b <= box.t)).map(([n]) => n);
      // the PASS step: the PASS button glows
      const m = EGO.Game.match; m.tutStep(2); EGO.Game.stepManual(2, true);
      const glow = document.querySelector('#touch [data-act="pass"]').classList.contains('tut-glow');
      m.tutStep(0); EGO.Game.stepManual(2, true);
      return { box, vw: innerWidth, vh: innerHeight, hits, text: document.getElementById('tut-text').textContent, wide: document.documentElement.scrollWidth <= innerWidth, glow };
    });
    check('phone ' + tag + ': the box fits, covers nothing, uses phone words, and the button to press glows', lay.box.l >= 0 && lay.box.r <= lay.vw && !lay.hits.length && /LEFT THUMB/.test(lay.text) && lay.wide && lay.glow, lay);
    await P.screenshot({ path: __dirname + '/shots/tut3_phone_' + tag + '.png', timeout: 120000 });
    await P.context().close();
  }
  check('no page errors', logs.length === 0, logs.slice(0, 4));
  await browser.close();
  console.log(results.join('\n'));
  process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
})().catch((e) => { console.log(results.join('\n')); console.error(e.message.split('\n')[0]); process.exit(1); });
