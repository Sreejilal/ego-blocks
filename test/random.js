// Random matches: RANDOM MATCH puts you in an open public room with other players (no host, no code needed). Alone you
// WAIT for a real player (owner, Dec 2026), and can play bots meanwhile (PLAYER FOUND pops up); once two are in, the server
// starts the match by itself after a short countdown (bots fill the rest), a player who arrives mid-match takes a bot's place
// at once, the next match starts by itself after the results (in another mode), friends' rooms (CREATE A ROOM) are never
// matched, and the start of an online match has the camera flight (no position picker: the server picks).
// One real game window plus pretend players straight on the WebSocket. Starts its own server.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const WebSocket = require('ws');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 18797, URL = 'http://localhost:' + PORT + '/';
/** a pretend player: remembers every message */
function bot(name) {
  const ws = new WebSocket('ws://localhost:' + PORT + '/ws'), got = [];
  const b = { ws, got, send: (m) => ws.send(JSON.stringify(m)), last: (t) => got.filter((m) => m.t === t).pop(), all: (t) => got.filter((m) => m.t === t) };
  ws.on('message', (raw) => { try { got.push(JSON.parse(raw)); } catch (e) {} });
  b.ready = new Promise((ok) => ws.on('open', () => { b.send({ t: 'hello', name }); ok(); }));
  return b;
}
const until = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(200); } return false; };
(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT), PUB_WAIT_MS: '5000', PUB_NEXT_MS: '4000', PUB_MODES: 'quick,turbo', MATCH_SECONDS: '12', GOLDEN_SECONDS: '1' }) });
  let out = ''; srv.stdout.on('data', (d) => { out += d; }); srv.stderr.on('data', (d) => { out += d; });
  for (let i = 0; i < 50 && !/SCORZ server/.test(out); i++) await sleep(100);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const logs = [];
  try {
    // a friends' room first: random players must never land in it
    const F = bot('friendhost'); await F.ready; F.send({ t: 'create' });
    await until(() => F.last('room'));
    const friendCode = F.last('room').code;
    check('a friends room is not public', F.last('room').pub === false, F.last('room'));

    const A = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    A.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); }); A.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
    await A.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await A.goto(URL); await sleep(2500);
    await A.evaluate(() => {
      EGO.Game.toLobby(); EGO.Game.introTest = true;
      const UI = EGO.UI, show = UI.showIntro.bind(UI); window.__intro = []; // what the screen showed the moment the intro opened
      UI.showIntro = (m, online) => { show(m, online); window.__intro.push({ online, shown: !document.getElementById('intro').hidden, picker: !document.querySelector('#intro .in-pick').hidden, mode: document.getElementById('in-mode').textContent, cls: document.body.classList.contains('intro'), fly: EGO.Net.intro && EGO.Net.intro.fly }); };
    });
    const btn = await A.evaluate(() => ({ lobby: document.getElementById('go-online').textContent, first: document.querySelector('#on-start .btn.blue') && document.querySelector('#on-start .btn.blue').id }));
    check('the start screen says PLAY ONLINE, and RANDOM MATCH is the main online button', /PLAY ONLINE/.test(btn.lobby) && btn.first === 'on-random', btn);
    await A.click('#go-online'); await sleep(300);
    await A.click('#on-random');
    await until(() => A.evaluate(() => !!(EGO.Net.room))); await sleep(300);
    const r0 = await A.evaluate(() => ({ pub: EGO.Net.room.pub, code: EGO.Net.room.code, host: EGO.Net.room.host, pubShown: !document.getElementById('on-pub').hidden, t: document.getElementById('on-pub-t').textContent, hostCtl: !document.getElementById('on-host').hidden }));
    check('RANDOM MATCH opens a public room that waits for another player, with the next mode, and nobody gets the host buttons', r0.pub && r0.code !== friendCode && !r0.host && r0.pubShown && /^WAITING FOR ANOTHER PLAYER\.+ 0:0\d · NEXT: (QUICK|TURBO)/.test(r0.t) && !r0.hostCtl, r0);
    await A.screenshot({ path: __dirname + '/shots/random1_wait.png', timeout: 120000 }).catch(() => {});
    await sleep(6500); // longer than the countdown: alone, nothing starts
    const r1 = await A.evaluate(() => ({ state: EGO.Game.state, need: EGO.Net.room.need, startIn: EGO.Net.room.startIn, t: document.getElementById('on-pub-t').textContent, bots: !document.getElementById('on-pubbots').hidden }));
    check('alone, the match never starts by itself: it keeps waiting (with a PLAY BOTS WHILE YOU WAIT button)', r1.state !== 'online' && r1.need === 1 && r1.startIn == null && /^WAITING FOR ANOTHER PLAYER/.test(r1.t) && r1.bots, r1);
    await A.click('#on-pubbots'); await sleep(500);
    const r2 = await A.evaluate(() => ({ state: EGO.Game.state, room: !!EGO.Net.room, mode: EGO.Game.match && EGO.Game.match.mode }));
    check('PLAY BOTS WHILE YOU WAIT starts a bot match and keeps you in the random room', (r2.state === 'match' || r2.state === 'paused') && r2.room, r2);

    await A.evaluate(() => { window.__intro = []; }); // only the online match's intro counts below
    const B = bot('bob'); await B.ready; B.send({ t: 'random' });
    await until(() => B.last('room'));
    check('a second random player lands in the same room (not the friends room) and the countdown starts', B.last('room').code === r0.code && B.last('room').players.length === 2 && B.last('room').need === 0 && B.last('room').startIn > 0, B.last('room') && { code: B.last('room').code, n: B.last('room').players.length, need: B.last('room').need, startIn: B.last('room').startIn });
    const pop = await until(() => A.evaluate(() => !document.getElementById('invite-pop').hidden && /PLAYER FOUND/.test(document.getElementById('ip-kind').textContent)), 5000);
    check('playing bots meanwhile, PLAYER FOUND pops up with the name', pop, await A.evaluate(() => document.getElementById('ip-kind').textContent + ' / ' + document.getElementById('ip-text').textContent));
    const seen = await until(() => A.evaluate(() => EGO.Net.room.players.length === 2 && /STARTS IN \d · 2 PLAYERS/.test(document.getElementById('on-pub-t').textContent)), 5000);
    check('the room screen shows the new player and the countdown', seen, await A.evaluate(() => document.getElementById('on-pub-t').textContent));

    // nobody presses start: the server starts it
    const started = await until(() => A.evaluate(() => EGO.Game.state === 'online' && !!EGO.Net.nm), 30000);
    const st = await A.evaluate(() => ({ state: EGO.Game.state, names: EGO.Net.nm ? EGO.Net.nm.players.map((p) => p.name) : [], intro: window.__intro }));
    check('the match starts by itself, with both players and bots in the empty spots', started && st.names.includes('BOB') && st.names.length === 6 && !!B.last('start'), st.names);
    const I0 = st.intro[0] || {};
    const chatBtn = await A.evaluate(() => !document.getElementById('hud-chat').hidden);
    check('online on a computer, a CHAT button shows where the chat is', chatBtn, chatBtn);
    check('it opens with the camera flight and the team names, with no position picker online', st.intro.length === 1 && I0.online && I0.shown && I0.cls && !I0.picker && /^ONLINE · /.test(I0.mode) && I0.fly > 1.5, st.intro);
    const flown = await until(() => A.evaluate(() => !EGO.Net.intro && document.getElementById('intro').hidden && !document.body.classList.contains('intro')), 20000);
    check('the flight ends by itself and the match screen comes back', flown, await A.evaluate(() => ({ intro: !!EGO.Net.intro, phase: EGO.Net.nm && EGO.Net.nm.phase })));
    await sleep(1500);
    await A.screenshot({ path: __dirname + '/shots/random2_match.png', timeout: 120000 }).catch(() => {});

    // someone arrives mid-match: straight in, in a bot's place
    const C = bot('cara'); await C.ready; C.send({ t: 'random' });
    await until(() => C.last('start'));
    const cs = C.last('start');
    check('a player who arrives mid-match takes a bot\'s place at once', !!cs && cs.live === true && cs.roster.some((p) => p.name === 'CARA'), cs && { live: cs.live, names: cs.roster.map((p) => p.name) });
    check('the friends room is still just the friends', F.last('room').players.length === 1, F.last('room').players.map((p) => p.name));

    // the final whistle, the results, then the next match starts by itself
    const ended = await until(() => B.last('end'), 40000);
    check('the match ends', ended);
    const again = await until(() => B.all('start').length >= 2, 15000);
    check('the next match starts by itself after the results', again, B.all('start').length);
    const modes = B.all('start').map((m) => m.mode);
    check('and it is a different mode', modes.length >= 2 && modes[0] !== modes[1], modes);
    check('no errors in the game', logs.length === 0, logs.slice(0, 5));
    check('no server errors', !/Error|TypeError|ReferenceError/.test(out), out.split('\n').filter((l) => /Error/.test(l)).slice(0, 3));
    for (const b of [F, B, C]) b.ws.close();
  } catch (e) { check('ran to the end', false, e.message.slice(0, 300)); }
  // server only, rooms of 2: someone who finds every random room full waits alone, and moves into a match with people
  // as soon as one has a free place (pubMerge)
  const srv2 = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT + 1), PUB_MAX: '2', PUB_WAIT_MS: '1500', PUB_NEXT_MS: '4000', PUB_MODES: 'quick', MATCH_SECONDS: '30', GOLDEN_SECONDS: '1' }) });
  let out2 = ''; srv2.stdout.on('data', (d) => { out2 += d; }); srv2.stderr.on('data', (d) => { out2 += d; });
  for (let i = 0; i < 50 && !/SCORZ server/.test(out2); i++) await sleep(100);
  try {
    const P = (n) => { const ws = new WebSocket('ws://localhost:' + (PORT + 1) + '/ws'), got = []; const b = { ws, got, send: (m) => ws.send(JSON.stringify(m)), last: (t) => got.filter((m) => m.t === t).pop() }; ws.on('message', (raw) => { try { got.push(JSON.parse(raw)); } catch (e) {} }); b.ready = new Promise((ok) => ws.on('open', () => { b.send({ t: 'hello', name: n }); ok(); })); return b; };
    const P1 = P('pia'), P2 = P('pat'), P3 = P('pip'); await Promise.all([P1.ready, P2.ready, P3.ready]);
    P1.send({ t: 'random' }); await until(() => P1.last('room'));
    P2.send({ t: 'random' }); await until(() => P1.last('start') && P2.last('start'), 10000);
    check('two random players get a match', !!P1.last('start') && !!P2.last('start'));
    P3.send({ t: 'random' }); await until(() => P3.last('room')); await sleep(3000);
    const w = P3.last('room');
    check('a third who finds the room full waits alone in a new room (no match)', w && w.code !== P1.last('room').code && w.need === 1 && !P3.last('start'), w && { code: w.code, need: w.need, started: !!P3.last('start') });
    P2.send({ t: 'leave' });
    const moved = await until(() => P3.last('start'), 6000);
    check('a place frees up in the match with people: the one waiting alone jumps in', moved && P3.last('start').live === true && P3.last('room').code === P1.last('room').code, P3.last('start') && { live: P3.last('start').live });
    check('no server errors (rooms of 2)', !/Error|TypeError|ReferenceError/.test(out2), out2.split('\n').filter((l) => /Error/.test(l)).slice(0, 3));
    for (const b of [P1, P2, P3]) b.ws.close();
  } catch (e) { check('ran to the end (rooms of 2)', false, e.message.slice(0, 300)); }
  srv2.kill();
  console.log(results.join('\n'));
  await browser.close(); srv.kill();
  process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})();
