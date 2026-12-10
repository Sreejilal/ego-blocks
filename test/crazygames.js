// The CrazyGames build, with a stand-in for their SDK that records every call:
// loading and gameplay start/stop, progress in their Data module (and an old save copied in), their account
// and username, their mute and chat settings, the video ad at the final whistle, rooms, invites,
// joining from their page and instant multiplayer. The normal build must not load any of it.
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require('playwright');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 18792, ROOT = path.join(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'scorz-cg-')), OUT2 = fs.mkdtempSync(path.join(os.tmpdir(), 'scorz-cg2-'));
execFileSync(process.execPath, ['build.js', '--crazygames'], { cwd: ROOT, env: Object.assign({}, process.env, { SCORZ_SERVER: 'ws://localhost:' + PORT + '/ws', SCORZ_CG_OUT: OUT }) });
execFileSync(process.execPath, ['build.js', '--crazygames'], { cwd: ROOT, env: Object.assign({}, process.env, { SCORZ_SERVER: '', SCORZ_CG_OUT: OUT2 }) });
const CG = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'), CG_NOSERVER = fs.readFileSync(path.join(OUT2, 'index.html'), 'utf8');
const PUBLIC = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
// their sign-in token (getUserToken): our own key pair stands in for theirs. The server fetches the public key from a
// tiny local page (CG_JWKS_URL) and checks the token's signature and game id, just as it does with their real keys
const crypto = require('crypto'), http = require('http');
const KEYS = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), JWKS_PORT = PORT + 7, GAME_ID = '20267';
const jwk = Object.assign(KEYS.publicKey.export({ format: 'jwk' }), { kid: 'ingame-auth', alg: 'RS256', use: 'sig' });
const jwksSrv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ keys: [jwk] })); }).listen(JWKS_PORT);
const b64u = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const signToken = (payload) => { const now = Math.floor(Date.now() / 1000); const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'ingame-auth' })), b = b64u(JSON.stringify(Object.assign({ userId: 'cg-user-1', gameId: GAME_ID, username: 'Cool Kid77', profilePictureUrl: '', iat: now, exp: now + 3600 }, payload))); return h + '.' + b + '.' + b64u(crypto.sign('RSA-SHA256', Buffer.from(h + '.' + b), KEYS.privateKey)); };
const TOKEN = signToken({});

// the stand-in SDK: same names as theirs (docs.crazygames.com/sdk), it records what the game calls
const FAKE_SDK = `(() => {
  const P = window.__cgPreset || {};
  const cg = window.__cg = { calls: [], listeners: {}, user: P.user || null, settings: P.settings || { muteAudio: false, disableChat: false }, data: P.data || {}, invite: P.invite || null, instant: !!P.instant, adOn: false };
  const rec = (n) => (...a) => { cg.calls.push(a.length ? n + ':' + JSON.stringify(a[0]) : n); };
  window.CrazyGames = { SDK: {
    environment: 'crazygames',
    init: () => (P.initFail ? Promise.reject({ code: 'other', message: 'Throw SDK Error' }) : new Promise((r) => { if (P.slow) cg.go = r; else setTimeout(r, 60); })), // slow: it starts when the test says so
    game: {
      gameplayStart: rec('gameplayStart'), gameplayStop: rec('gameplayStop'), loadingStart: rec('loadingStart'), loadingStop: rec('loadingStop'), happytime: rec('happytime'),
      get settings() { return cg.settings; },
      addSettingsChangeListener: (f) => { cg.listeners.settings = f; }, addJoinRoomListener: (f) => { cg.listeners.join = f; },
      updateRoom: rec('updateRoom'), leftRoom: rec('leftRoom'), reportGameCompletedPercentage: rec('completed'),
      inviteLink: (p) => { cg.calls.push('inviteLink:' + JSON.stringify(p)); const l = 'https://www.crazygames.com/game/scorz?roomName=' + (p.roomName || p.room); return P.asyncLink ? new Promise((r) => setTimeout(() => r(l), 50)) : l; }, // their docs show it both ways
      get inviteParams() { return cg.invite; }, get isInstantMultiplayer() { return cg.instant; },
      getInviteParam: (k) => (cg.invite && cg.invite[k]) || null,
      setGameContext: (o) => { cg.calls.push('setGameContext:' + JSON.stringify(o)); }, clearGameContext: rec('clearGameContext'),
    },
    user: {
      get isUserAccountAvailable() { return true; },
      getUser: async () => cg.user,
      showAuthPrompt: async () => { cg.user = { username: 'Cool Kid77', profilePictureUrl: 'https://images.crazygames.com/userportal/avatars/1.png' }; return cg.user; },
      addAuthListener: (f) => { cg.listeners.auth = f; },
      systemInfo: { countryCode: 'GB', locale: 'en-GB', device: { type: P.device || 'desktop' } },
      getUserToken: async (o) => { cg.calls.push('getUserToken:' + JSON.stringify(o)); if (!cg.user) { const e = new Error('userNotAuthenticated'); e.code = 'userNotAuthenticated'; throw e; } return P.token || 'not.a.token'; },
    },
    data: { getItem: (k) => (k in cg.data ? cg.data[k] : null), setItem: (k, v) => { cg.data[k] = String(v); }, removeItem: (k) => { cg.calls.push('data.removeItem:' + k); delete cg.data[k]; }, clear: () => { cg.calls.push('data.clear'); cg.data = {}; } },
    ad: {
      requestAd: (type, cb) => { cg.calls.push('ad:' + type); if (cg.adErr) { const code = cg.adErr; setTimeout(() => cb.adError && cb.adError({ code, message: code }), 50); return; } setTimeout(() => { cg.adOn = true; cb.adStarted && cb.adStarted(); setTimeout(() => { cg.adOn = false; cb.adFinished && cb.adFinished(); }, 700); }, 80); },
      hasAdblock: async () => false,
    },
  } };
  // their preview's "Throw SDK Error" switch: every SDK call throws (here even reading a property does)
  if (P.throws) for (const m of ['game', 'user', 'data', 'ad']) window.CrazyGames.SDK[m] = new Proxy({}, { get: () => { throw { code: 'other', message: 'Throw SDK Error' }; } });
})();`;

(async () => {
  const srv = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT), MATCH_SECONDS: '30', CG_JWKS_URL: 'http://localhost:' + JWKS_PORT + '/jwks.json', CG_GAME_ID: GAME_ID }) });
  let out = ''; srv.stdout.on('data', (d) => { out += d; }); srv.stderr.on('data', (d) => { out += d; });
  for (let i = 0; i < 50 && !/SCORZ server/.test(out); i++) await sleep(100);
  // the page here is injected by the test, so Chrome cannot tell it comes from localhost; on CrazyGames both ends are public
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=LocalNetworkAccessChecks'] });
  const logs = [];
  const mk = async (opts, preset, html, local) => {
    const ctx = await browser.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', (e) => logs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await p.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ body: FAKE_SDK, contentType: 'text/javascript' }));
    // served from the test server's address, so the page may talk to it (Chrome blocks public pages from reaching localhost)
    await p.route((u) => u.pathname.startsWith('/cg'), (r) => r.fulfill({ body: html || CG, contentType: 'text/html' }));
    await p.addInitScript(([pre, loc]) => { window.__cgPreset = pre; if (loc) for (const k in loc) localStorage.setItem(k, loc[k]); }, [preset || {}, local || null]);
    await p.goto('http://localhost:' + PORT + '/cg/'); await sleep(2500); return p;
  };
  const calls = (p) => p.evaluate(() => window.__cg.calls.slice());

  check('the CrazyGames page loads their SDK in <head>, the normal page does not', /<head>[\s\S]*sdk\.crazygames\.com\/crazygames-sdk-v3\.js[\s\S]*<\/head>/.test(CG) && !/crazygames-sdk/.test(PUBLIC));
  // an old local save is copied into their Data module once
  const oldSave = JSON.stringify({ emeralds: 4321, xp: 100 });
  const A = await mk({ viewport: { width: 1280, height: 720 } }, { token: TOKEN }, null, { 'scorz.save.v1': oldSave });
  const boot = await A.evaluate(() => ({ on: EGO.Portal.on, em: EGO.Save.data.emeralds, inData: !!window.__cg.data['scorz.save.v1'], fs: !document.getElementById('btn-fs') || document.getElementById('btn-fs').hidden, adv: !!document.querySelector('.on-adv'), online: !document.getElementById('go-online').hidden }));
  const c0 = await calls(A);
  check('their SDK starts first and loading start/stop are reported', boot.on && c0[0] === 'loadingStart' && c0.includes('loadingStop'), c0);
  check('an older save on this device moves into their Data module', boot.em === 4321 && boot.inData, boot);
  check('no fullscreen button and no server address box; PLAY WITH FRIENDS is there', boot.fs && !boot.adv && boot.online, boot);
  // their rules: no typed names (guests too), and their SDK says when to show phone controls (not touch detection)
  const guest = await A.evaluate(() => ({ ro: document.getElementById('on-name').readOnly, touch: EGO.Touch.on }));
  const P = await mk({ viewport: { width: 1280, height: 720 } }, { device: 'mobile' });
  const phone = await P.evaluate(() => EGO.Touch.on); await P.context().close();
  check('a guest cannot type a name either (CrazyGames names only)', guest.ro === true, guest);
  check('their SDK device type picks the controls: desktop has none, mobile gets touch controls', guest.touch === false && phone === true, { desktop: guest.touch, mobile: phone });

  // gameplay start and stop
  await A.click('#go-quick'); await sleep(1500);
  await A.keyboard.press('KeyP'); await sleep(500);
  const paused = await A.evaluate(() => EGO.Game.state);
  await A.keyboard.press('KeyP'); await sleep(500);
  const c1 = await calls(A);
  const gp = c1.filter((c) => /^gameplay/.test(c));
  check('gameplay start when the match starts, stop when paused, start again on resume (P pauses too)', paused === 'paused' && gp.join(',') === 'gameplayStart,gameplayStop,gameplayStart', gp);
  // a win: happytime, the results, and the ad (4 goals before + 2 now: the first SCORE GOALS step is done)
  await A.evaluate(() => { EGO.Save.data.stats.goals = 4; const m = EGO.Game.match; m.score = [2, 0]; m.result = { res: 'win', human: { goals: 2, assists: 0, shots: 3, tackles: 1 } }; EGO.Game.finishMatch(false); });
  await sleep(250);
  const during = await A.evaluate(() => ({ block: !document.getElementById('ad-block').hidden, muted: EGO.Sfx.muted, ad: window.__cg.adOn }));
  await sleep(1200);
  const after = await A.evaluate(() => ({ block: !document.getElementById('ad-block').hidden, muted: EGO.Sfx.muted, saved: JSON.parse(window.__cg.data['scorz.save.v1']).stats.played }));
  const c2 = await calls(A);
  check('the final whistle: gameplay stop, happytime for a win, then a midgame ad', c2.slice(c1.length).filter((c) => /gameplay|happytime|ad:/.test(c)).join(',') === 'gameplayStop,happytime,ad:midgame', c2.slice(c1.length));
  check('during the ad the screen is blocked and the sound is off', during.block && during.muted && during.ad, during);
  check('after the ad: unblocked, sound back on, progress saved in their Data module', !after.block && !after.muted && after.saved === 1, after);
  const ctx = c2.find((c) => /^setGameContext/.test(c));
  check('their bug reports get the game context when a match is played (setGameContext: the mode)', !!ctx && /"mode":"quick"/.test(ctx) && /"online":false/.test(ctx), ctx);
  // a rewarded ad: WATCH AN AD: x2 EMERALDS, shown once the end of match ad is over
  const offer = await A.evaluate(() => { const b = document.getElementById('r-adx2'); return { shown: !!b, text: b && b.textContent, em: EGO.Save.data.emeralds, tot: document.getElementById('r-tot').textContent }; });
  check('after the end of match ad, the results offer WATCH AN AD: x2 EMERALDS', offer.shown && /WATCH AN AD: x2 EMERALDS/.test(offer.text) && /\+\d+ MORE/.test(offer.text), offer);
  await A.click('#r-adx2'); await sleep(250);
  const rDuring = await A.evaluate(() => ({ block: !document.getElementById('ad-block').hidden, muted: EGO.Sfx.muted, em: EGO.Save.data.emeralds }));
  await sleep(1000);
  const rAfter = await A.evaluate(() => ({ block: !document.getElementById('ad-block').hidden, muted: EGO.Sfx.muted, em: EGO.Save.data.emeralds, got: document.getElementById('r-ad').textContent, tot: document.getElementById('r-tot').textContent, btn: !!document.getElementById('r-adx2') }));
  const won = +offer.tot.replace('+', '');
  check('the rewarded ad: blocked and quiet while it plays, no emeralds until it finished', (await calls(A)).includes('ad:rewarded') && rDuring.block && rDuring.muted && rDuring.em === offer.em, rDuring);
  check('when it finished: the emeralds doubled, DOUBLED! shows, sound back on, no second offer', rAfter.em === offer.em + won && /DOUBLED! \+\d+ MORE EMERALDS/.test(rAfter.got) && rAfter.tot === '+' + won * 2 && !rAfter.block && !rAfter.muted && !rAfter.btn, rAfter);
  // no ad to show: no reward, a try later note; their ads off (Basic Launch): the offer never shows again
  const noFill = await A.evaluate(() => new Promise((ok) => { const P = EGO.Portal, UI = EGO.UI; window.__cg.adErr = 'unfilled'; P.rewardAt = -1e9; UI.adOffer = { em: 40, got: false, msg: '', busy: false }; const em = EGO.Save.data.emeralds; UI.watchAd(); setTimeout(() => ok({ em: EGO.Save.data.emeralds - em, txt: document.getElementById('r-ad').textContent }), 400); }));
  check('no ad right now: no emeralds and a TRY AGAIN note (no button left that does nothing)', noFill.em === 0 && /NO AD RIGHT NOW/.test(noFill.txt), noFill);
  const off = await A.evaluate(() => new Promise((ok) => { const P = EGO.Portal, UI = EGO.UI; window.__cg.adErr = 'adsDisabled'; P.rewardAt = -1e9; UI.adOffer = { em: 40, got: false, msg: '', busy: false }; P.midgame(); setTimeout(() => { window.__cg.adErr = null; ok({ noAds: P.noAds, btn: !!document.getElementById('r-adx2'), can: P.canReward() }); P.noAds = false; }, 400); }));
  check('where their ads are off (the end of match ad says adsDisabled), no bonus ad button', off.noAds && !off.btn && !off.can, off);
  const comp = c2.filter((c) => /^completed/.test(c));
  check('game completion is reported: 0% when the game loads, then up when a GOAL step is done (1 of 31 steps: 3%)', c0.includes('completed:0') && comp.join(',') === 'completed:0,completed:3', comp);
  await A.evaluate(() => EGO.Game.toLobby()); await sleep(300);
  check('back on the start screen the game context is cleared', (await calls(A)).includes('clearGameContext'));

  // their account
  const top0 = await A.evaluate(() => { const b = document.getElementById('cg-acct'), r = b.getBoundingClientRect(); return { shown: !b.hidden, text: b.textContent, right: r.right > innerWidth * 0.6, top: r.top < 80 }; });
  check('a guest sees LOG IN at the top right of the start screen (their login only)', top0.shown && top0.text === 'LOG IN' && top0.right && top0.top, top0);
  await A.click('#go-profile'); await sleep(300);
  const acc0 = await A.evaluate(() => document.getElementById('pf-acc').textContent);
  check('the profile offers CrazyGames sign in, not our own accounts', /SIGN IN/.test(acc0) && !/CREATE ACCOUNT/.test(acc0) && !/PASSWORD/.test(acc0), acc0.slice(0, 120));
  await A.click('#cg-in'); await sleep(500);
  const acc1 = await A.evaluate(() => ({ text: document.getElementById('pf-acc').textContent, name: EGO.Save.data.name }));
  check('after signing in, the game uses the CrazyGames username', /CRAZYGAMES ACCOUNT/.test(acc1.text) && /Cool Kid77/.test(acc1.text) && acc1.name === 'COOL KID77', acc1);
  await A.screenshot({ path: __dirname + '/shots/cg1_profile.png' });
  await A.evaluate(() => EGO.UI.show('lobby')); await sleep(200);
  const top1 = await A.evaluate(() => { const b = document.getElementById('cg-acct'), i = b.querySelector('img'); return { text: b.textContent, pic: i && i.getAttribute('src'), inProfile: !!document.querySelector('#pf-acc .cg-pic') }; });
  check('signed in: your CrazyGames picture and name show at the top right and in the profile', /COOL KID77/i.test(top1.text) && /avatars\/1\.png$/.test(top1.pic || '') && top1.inProfile, top1);
  // their mute setting wins over the in-game sound setting
  await A.evaluate(() => { window.__cg.listeners.settings({ muteAudio: true, disableChat: false }); EGO.Save.data.settings.mute = false; EGO.Portal.applyMute(); });
  const mute = await A.evaluate(() => EGO.Sfx.muted);
  await A.evaluate(() => window.__cg.listeners.settings({ muteAudio: false, disableChat: false }));
  check('when their page mutes the game, it stays muted', mute === true);

  // rooms and invites
  await A.evaluate(() => EGO.UI.show('lobby')); await A.click('#go-online'); await sleep(300);
  const nameBox = await A.evaluate(() => ({ v: document.getElementById('on-name').value, ro: document.getElementById('on-name').readOnly }));
  await A.click('#on-create'); await sleep(900);
  for (let i = 0; i < 60; i++) { if (await A.evaluate(() => !!(EGO.Net.room))) break; await sleep(250); } // a slow PC can take a few seconds to connect
  const code = await A.evaluate(() => EGO.Net.room && EGO.Net.room.code);
  const link = await A.evaluate(() => EGO.Net.inviteLink());
  const c3 = await calls(A);
  const upd = c3.filter((c) => c.startsWith('updateRoom:')).map((c) => JSON.parse(c.slice(11)));
  check('online uses the CrazyGames name (and it cannot be changed)', nameBox.v === 'COOL KID77' && nameBox.ro, nameBox);
  check('the room is shared with their page (room id, joinable, invite params)', upd.length && upd[upd.length - 1].roomId === code && upd[upd.length - 1].isJoinable === true && upd[upd.length - 1].inviteParams.roomName === code, upd.slice(-1));
  check('the invite link is their link', link === 'https://www.crazygames.com/game/scorz?roomName=' + code, link);
  check('their invite link is asked for as soon as the room exists, before COPY is pressed (their portal said "Not detected")', c3.some((c) => c === 'inviteLink:' + JSON.stringify({ roomName: code })), c3.filter((c) => /^inviteLink/.test(c)));
  const chat0 = await A.evaluate(() => ({ panel: !document.getElementById('on-chat').hidden, type: !document.querySelector('#on-chat .chat-type').hidden, note: document.querySelector('#on-chat .chat-guest').textContent }));
  check('quick chat only (typed chat needs our accounts, which are off here)', chat0.panel && !chat0.type && /TYPED CHAT IS OFF/.test(chat0.note), chat0);
  await A.evaluate(() => window.__cg.listeners.settings({ muteAudio: false, disableChat: true })); await sleep(200);
  const chat1 = await A.evaluate(() => !document.getElementById('on-chat').hidden);
  check('their disableChat setting hides chat', chat1 === false);
  await A.evaluate(() => window.__cg.listeners.settings({ muteAudio: false, disableChat: false }));
  // signed in: the server is sent their token (getUserToken), checks it, and your name gets a tick in the room
  for (let i = 0; i < 40; i++) { if (await A.evaluate(() => EGO.Net.cgOk === true)) break; await sleep(250); }
  const tok = await A.evaluate(() => ({ ok: EGO.Net.cgOk, tick: !!document.querySelector('#on-t0 .on-p.me .on-v, #on-t1 .on-p.me .on-v'), asked: window.__cg.calls.filter((c) => /^getUserToken/.test(c)) }));
  check('signed in and online: their token is sent to our server, which checks it, and your name gets a tick', tok.ok === true && tok.tick && tok.asked[0] === 'getUserToken:' + JSON.stringify({ signingKeyType: 'IN_GAME_AUTH' }), tok);
  await A.screenshot({ path: __dirname + '/shots/cg2_room.png' });
  // RESET PROGRESS in the profile: press, SURE?, press again. Their Data module: the save removed, everything cleared, the fresh save in
  const rs = await A.evaluate(async () => {
    const d = EGO.Save.data; d.emeralds = 9876; d.styles.push('THUNDER'); d.settings.sens = 1.7; d.codes = ['abc']; EGO.Save.save();
    EGO.UI.show('profile'); window.__cg.calls.length = 0;
    document.getElementById('pf-reset').click(); const sure = document.getElementById('pf-reset').textContent;
    document.getElementById('pf-reset').click();
    const s = EGO.Save.data, raw = JSON.parse(window.__cg.data['scorz.save.v1'] || '{}');
    const out = { sure, calls: window.__cg.calls.filter((c) => /^data\./.test(c)), em: s.emeralds, styles: s.styles, sens: s.settings.sens, codes: s.codes, name: s.name, inData: raw.emeralds, msg: document.getElementById('pf-reset-msg').textContent };
    EGO.UI.show('lobby'); return out;
  });
  check('RESET PROGRESS asks SURE? first, then starts you fresh (settings, name and codes stay)', /SURE/.test(rs.sure) && rs.em === 500 && rs.styles.join(',') === 'ROOKIE' && rs.sens === 1.7 && rs.codes.join(',') === 'abc' && rs.name === 'COOL KID77' && /FRESH START/.test(rs.msg), rs);
  check('on CrazyGames it removes the save from their Data module and clears it (Remove Item, Clear), then saves the fresh start there', rs.calls.includes('data.removeItem:scorz.save.v1') && rs.calls.includes('data.clear') && rs.inData === 500, rs.calls);

  // a friend arrives from their invite (the page opens with invite params) and joins straight away
  const B = await mk({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, { invite: { roomName: code } });
  for (let i = 0; i < 30; i++) { if (await B.evaluate(() => !!(EGO.Net.room)).catch(() => false)) break; await sleep(250); }
  const bIn = await B.evaluate(() => ({ code: EGO.Net.room && EGO.Net.room.code, cur: EGO.UI.cur }));
  check('opened from their invite ({ roomName }, their key): straight into the room', bIn.code === code && bIn.cur === 'online', bIn);
  await B.screenshot({ path: __dirname + '/shots/cg3_room_phone.png' });
  // leaving tells their page; their JOIN button (the join listener) brings you back
  await B.click('#on-leave'); await sleep(400);
  const bLeft = (await calls(B)).includes('leftRoom');
  await B.evaluate((c) => window.__cg.listeners.join({ room: c }), code); await sleep(900);
  const bBack = await B.evaluate(() => EGO.Net.room && EGO.Net.room.code);
  check('leaving the room tells their page, and their JOIN button brings you back (an old { room } link too)', bLeft && bBack === code, { bLeft, bBack });
  await B.context().close();
  // their preview's invite test sends { roomName: '123' }: not a room here, so it says the room is not available (their guideline)
  const F = await mk({ viewport: { width: 1280, height: 720 } }, { invite: { roomName: '123' } });
  for (let i = 0; i < 30; i++) { if (await F.evaluate(() => /NOT AVAILABLE/.test(document.getElementById('on-status').textContent)).catch(() => false)) break; await sleep(250); }
  const fIn = await F.evaluate(() => ({ cur: EGO.UI.cur, room: !!EGO.Net.room, st: document.getElementById('on-status').textContent, gate: !!EGO.Game.gate }));
  check('an invite to a room that is not there: the online screen says THE ROOM FROM YOUR INVITE IS NOT AVAILABLE', fIn.cur === 'online' && !fIn.room && /NOT AVAILABLE/.test(fIn.st) && !fIn.gate, fIn);
  await F.context().close();
  // instant multiplayer: straight into a new room
  const D = await mk({ viewport: { width: 1280, height: 720 } }, { instant: true, asyncLink: true });
  for (let i = 0; i < 30; i++) { if (await D.evaluate(() => !!(EGO.Net.room)).catch(() => false)) break; await sleep(250); }
  const dIn = await D.evaluate(() => ({ room: !!EGO.Net.room, host: EGO.Net.room && EGO.Net.room.host === EGO.Net.id }));
  check('instant multiplayer: you land in your own new room', dIn.room && dIn.host, dIn);
  // their invite link as a promise: COPY INVITE LINK still copies (or shows) the real link, never "[object Promise]"
  await D.click('#on-copy'); await sleep(400);
  const dCopy = await D.evaluate(() => ({ t: document.getElementById('on-wait').textContent, code: EGO.Net.room && EGO.Net.room.code }));
  check('when their invite link comes as a promise, COPY INVITE LINK still gives the real link', !/object/i.test(dCopy.t) && (/COPIED/.test(dCopy.t) || dCopy.t.includes('scorz?roomName=' + dCopy.code)), dCopy);
  await D.context().close();
  // a CrazyGames build without a server hides online play
  const E = await mk({ viewport: { width: 1280, height: 720 } }, {}, CG_NOSERVER);
  const eOnline = await E.evaluate(() => document.getElementById('go-online').hidden);
  check('without a server address, PLAY WITH FRIENDS is hidden', eOnline === true);
  await E.screenshot({ path: __dirname + '/shots/cg4_lobby_noserver.png' });
  // readable at their test sizes with a device pixel ratio of 1
  const sizes = [[907, 510], [1216, 684], [1366, 768], [800, 450]];
  const fit = [];
  for (const [w, h] of sizes) {
    await E.setViewportSize({ width: w, height: h }); await sleep(400);
    fit.push(await E.evaluate(() => ({ w: innerWidth, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, h: innerHeight })));
  }
  check('their sizes (907x510, 1216x684, 1366x768, 800x450): nothing spills off the screen', fit.every((f) => f.sw <= f.w && f.sh <= f.h), fit);
  await E.setViewportSize({ width: 907, height: 510 }); await sleep(300);
  await E.screenshot({ path: __dirname + '/shots/cg5_lobby_907.png' });

  check('no page errors', logs.length === 0, logs.slice(0, 4));
  check('no server errors', !/Error/.test(out), out.split('\n').slice(1, 5));
  // a slow SDK (a weak PC inside their heavy page): the game starts without it, and it still joins in when it is ready
  const S = await mk({ viewport: { width: 1280, height: 720 } }, { slow: true, user: { username: 'SlowPC' } });
  await S.waitForFunction(() => window.EGO && EGO.Game.state === 'lobby', null, { timeout: 120000 }); // the game gave up waiting (8 seconds) and started
  const s0 = await S.evaluate(() => ({ on: EGO.Portal.on, state: EGO.Game.state }));
  await S.evaluate(() => window.__cg.go());
  await S.waitForFunction(() => EGO.Portal.on, null, { timeout: 30000 });
  await S.click('#go-quick'); await sleep(1500);
  const s1 = await S.evaluate(() => ({ on: EGO.Portal.on, state: EGO.Game.state, name: EGO.Save.data.name, ro: document.getElementById('on-name').readOnly })), cs = await calls(S);
  check('a slow SDK: the game does not wait for it, then it joins in late and gameplay start is still reported', s0.on === false && s0.state === 'lobby' && s1.on && s1.state === 'match' && cs.includes('loadingStop') && cs.includes('gameplayStart') && s1.ro, { s0, s1, cs: cs.filter((c) => /^(loading|gameplay)/.test(c)) });
  await S.context().close();
  // their preview's "Throw SDK Error": every SDK call throws, or the SDK never starts. The game still plays
  for (const [name, pre] of [['every SDK call throws', { throws: true }], ['the SDK fails to start', { initFail: true }]]) {
    const n0 = logs.length;
    const T = await mk({ viewport: { width: 1280, height: 720 } }, pre);
    await T.waitForFunction(() => window.EGO && EGO.Game.state === 'lobby', null, { timeout: 120000 });
    await T.click('#go-quick'); await sleep(1500);
    const t1 = await T.evaluate(() => { EGO.Game.stepManual(120); EGO.Game.manual = false; return { state: EGO.Game.state, t: EGO.Game.match && EGO.Game.match.time, save: (() => { try { EGO.Save.save(); return true; } catch (e) { return String(e); } })() }; });
    const errs = logs.slice(n0);
    check('Throw SDK Error (' + name + '): the game starts, a match plays, saving works, no page errors', t1.state === 'match' && t1.save === true && errs.length === 0, { t1, errs: errs.slice(0, 3) });
    await T.context().close();
  }
  await browser.close(); srv.kill(); jwksSrv.close();
  fs.rmSync(OUT, { recursive: true, force: true }); fs.rmSync(OUT2, { recursive: true, force: true });
  console.log(results.join('\n'));
  process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
})().catch((e) => { console.log(results.join('\n')); console.error(e.message.split('\n')[0]); process.exit(1); });
