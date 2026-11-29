// Owner's list, Nov 28 2026: PLAYER RANKS (characters earn XP by playing and RANK UP), TIREDNESS with AUTO SUBS (so subs
// matter), RANKED TEAM and RANKED SOLO, signing out really leaves your account (and SWITCH ACCOUNT), better cards, VIEW
// PLAYER, the TEAM VIEW in 3D, a clothes-only LOCKER ROOM, dearer MARKET prices. Rules headless first, then the screens.
// node test/club2.js   (run `npm run build` first)
const G = require('../server/headless').load();
const { open } = require('./harness');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const STEP = 1 / 60, away = G.CLUB_IDS.find((c) => c !== 'ROVERS');
const toPlay = (m) => { for (let i = 0; i < 400 && m.phase !== 'play'; i++) m.update(STEP); return m.phase === 'play'; };

process.on('unhandledRejection', (e) => { console.log(results.join('\n')); console.log('CRASH', e.message.split('\n')[0]); process.exit(1); });
(async () => {
  // ---- PLAYER RANKS ----
  const d = G.Save.defaults(); d.styles.push('ZENITH', 'BASTION'); d.squad = { WING: 'ZENITH', DEF: 'BASTION', bench: [] };
  const o0 = G.teamOvr(d);
  const got = G.Grow.award(d, { ROOKIE: 240, ZENITH: 240, BASTION: 60, PHANTOM: 240 }, 240, 'win', { ZENITH: 2 });
  const xp = Object.fromEntries(got.map((g) => [g.id, g.xp]));
  check('after a match every character of yours that played gets XP for its share of the match (a win and goals add more; not characters you do not have)', xp.ROOKIE === 80 && xp.ZENITH === 100 && xp.BASTION === 20 && !xp.PHANTOM, xp);
  check('a full bar (120 XP for rank 2) is needed to rank up', !G.Grow.ready(d, 'ROOKIE') && !G.Grow.up(d, 'ROOKIE'));
  G.Grow.add(d, 'ZENITH', 30);
  const up = G.Grow.up(d, 'ZENITH');
  check('RANK UP: rank 2, the XP over the bar is kept, +1 rating, the team OVR goes up', up && G.Grow.lv(d, 'ZENITH') === 2 && d.growth.ZENITH.xp === 10 && G.ovrLv(d, 'ZENITH', 'WING') === G.ovrOf('ZENITH', 'WING') + 1 && G.teamOvr(d) >= o0, { g: d.growth.ZENITH, ovr: G.teamOvr(d), o0 });
  const st1 = G.cardStats('ZENITH', 1), st5 = G.cardStats('WARDEN', 5);
  check('cards have four numbers from the role (a defender defends, a winger is quick) and a rank adds to them', st1.length === 4 && st1[0] > st1[3] && st5[3] > st5[1] && G.cardStats('WARDEN', 5)[3] === Math.min(99, G.cardStats('WARDEN', 1)[3] + 4), { st1, st5 });
  const mg = new G.Match('quick', 0.4, { size: 4, home: 'ROVERS', away, role: 'ST', squad: { MID: 'ZENITH', bench: [] }, growth: { ROOKIE: { lv: 5, xp: 0 }, ZENITH: { lv: 3, xp: 0 } }, length: 120 });
  const zen = mg.players.find((p) => p.styleId === 'ZENITH');
  check('in a match a ranked-up character is a little quicker and shoots harder (yours only)', Math.abs(mg.human.speedMul - 1.02) < 1e-6 && Math.abs(mg.human.shotMul - 1.032) < 1e-6 && Math.abs(zen.shotMul - 1.016) < 1e-6 && mg.teams[1].every((p) => p.shotMul === 1), { me: [mg.human.speedMul, mg.human.shotMul], zen: zen.shotMul });

  // ---- TIREDNESS and AUTO SUBS ----
  const m = new G.Match('quick', 0.4, { size: 4, home: 'ROVERS', away, role: 'ST', squad: { MID: 'ZENITH', DEF: 'BASTION', bench: ['THUNDER', 'PHANTOM'] }, length: 240 });
  check('your MY CLUB matches wear bots down (both teams), never you (your captain) or a keeper', m.fatigue && m.human.cap && !m.human.tires && m.players.filter((p) => !p.isGK && !p.cap).every((p) => p.tires) && m.players.filter((p) => p.isGK).every((p) => !p.tires), m.players.map((p) => p.role + ':' + p.tires));
  toPlay(m);
  for (let i = 0; i < 60 * 50; i++) m.update(STEP);
  const bots = m.players.filter((p) => p.tires && !p.isHuman);
  check('50 seconds in: every outfield bot is a bit tired, you are not', bots.every((p) => p.energy < 0.92 && p.energy > 0.3) && m.human.energy === 1, bots.map((p) => p.energy.toFixed(2)));
  check('your characters\' time on the pitch is counted (for their XP)', m.played.ROOKIE > 25 && m.played.ZENITH === m.played.ROOKIE && !m.played.THUNDER, m.played);
  const tb = m.teams[0].find((p) => p.styleId === 'ZENITH');
  tb.energy = 1; tb.computeMods(); const fresh = tb.mods.speed; tb.energy = 0.05; tb.computeMods(); const tired = tb.mods.speed;
  check('a tired player is slower (about 13% when empty)', tired < fresh * 0.9 && tired > fresh * 0.8, { fresh, tired });
  for (const p of m.teams[0]) if (p.tires) p.energy = 0.3;
  m.clock = m.len * 0.5; m.subDueT = 0;
  for (let i = 0; i < 60 * 30 && m.subsLeft === 3; i++) m.update(STEP); // within 12s of play (or at the next stop)
  const on = m.teams[0].map((p) => p.styleId);
  check('AUTO SUBS: around half time the most tired bot comes off for a fresh one from the bench (same spot, full energy)', m.subsLeft === 2 && (on.includes('THUNDER') || on.includes('PHANTOM')) && m.teams[0].filter((p) => p.styleId === 'THUNDER' || p.styleId === 'PHANTOM').every((p) => p.energy > 0.9 && p.mine), { on, left: m.subsLeft, bench: m.bench });
  const solo = new G.Match('rankedsolo', 0.4, { size: 3, home: 'ROVERS', away, role: 'ST', squad: null, length: 120 });
  check('no MY CLUB team (RANKED SOLO, online): nobody tires', !solo.fatigue && solo.players.every((p) => !p.tires));
  const off = new G.Match('quick', 0.4, { size: 4, home: 'ROVERS', away, role: 'ST', squad: { MID: 'ZENITH', bench: ['THUNDER'] }, autoSubs: false, length: 240 }); toPlay(off);
  for (const p of off.teams[0]) if (p.tires) p.energy = 0.3;
  off.clock = off.len * 0.5; for (let i = 0; i < 60 * 30; i++) off.update(STEP);
  check('AUTO SUBS off: nobody comes off by themselves', off.subsLeft === 3 && !off.teams[0].some((p) => p.styleId === 'THUNDER'));

  // ---- RANKED TEAM and RANKED SOLO, the MARKET ----
  check('RANKED has two modes with one rank: TEAM and SOLO (they grow to 5v5 the same way)', G.MODES.ranked.ranked && G.MODES.rankedsolo.ranked && G.MODES.rankedsolo.solo && G.MODES.ranked.name === 'RANKED TEAM' && G.MODES.rankedsolo.name === 'RANKED SOLO');
  check('MARKET prices are dearer now (owner: "a bit of a bargain")', G.MKT_PRICE.Rare >= 900 && G.MKT_PRICE.Generational >= 12000, G.MKT_PRICE);

  // ---- on screen ----
  const { browser, page, logs } = await open({ wait: 1500 });
  page.setDefaultTimeout(60000);
  await page.evaluate(() => { const d = EGO.Save.data; d.emeralds = 4321; for (const k of ['ZENITH', 'BASTION', 'THUNDER', 'MAESTRO']) if (!d.styles.includes(k)) d.styles.push(k); d.squad = { WING: 'ZENITH', DEF: 'BASTION', MID: 'MAESTRO', bench: ['THUNDER'] }; d.skins.push('MOHAWK', 'RED_BAND'); d.flows = Object.keys(EGO.FLOWS).slice(0, 3); EGO.Save.save(); EGO.UI.show('lobby'); EGO.UI.renderLobby(); });
  // RANKED: the two modes
  await page.evaluate(() => document.getElementById('go-ranked').click());
  const rk = await page.evaluate(() => ({ open: !document.getElementById('rk-pick').hidden, modes: [...document.querySelectorAll('#rk-modes [data-rk]')].map((b) => b.dataset.rk), faces: document.querySelectorAll('#rk-modes canvas').length }));
  check('RANKED asks which: RANKED TEAM (your club, their faces) or RANKED SOLO', rk.open && rk.modes.join() === 'ranked,rankedsolo' && rk.faces >= 6, rk);
  await page.screenshot({ path: __dirname + '/shots/club2_ranked.png', timeout: 120000 }).catch(() => {});
  await page.click('#rk-modes [data-rk="rankedsolo"]');
  const so = await page.evaluate(() => { const m = EGO.Game.match; const r = { mode: m.mode, mine: m.teams[0].filter((p) => p.mine).map((p) => p.styleId), looks: m.squadLooks, bench: m.bench.length, tires: m.fatigue }; EGO.Game.toLobby(); return r; });
  check('RANKED SOLO: random teammates, not your club (no bench), and nobody tires', so.mode === 'rankedsolo' && so.mine.join() === 'ROOKIE' && !so.looks && !so.bench && !so.tires, so);
  const tm = await page.evaluate(() => {
    const G = EGO.Game, d = EGO.Save.data; d.rp = 0; G.startMatch('ranked'); G.manual = true; G.stepManual(240, false);
    const m = G.match, r0 = { mode: m.mode, tires: m.fatigue, mine: m.teams[0].map((p) => p.styleId) };
    const g0 = JSON.stringify(d.growth || {});
    m.played = { ROOKIE: m.len, BASTION: m.len * 0.6 }; // (as if the whole match was played)
    m.score[0] = 2; m.score[1] = 0; m.result = { res: 'win', human: { goals: 1, assists: 0, shots: 2, tackles: 0 } }; G.finishMatch(false);
    return Object.assign(r0, { g0, g: d.growth, line: document.getElementById('r-xp').textContent });
  });
  check('RANKED TEAM: your club plays (and tires); after the win your characters get PLAYER XP, shown on the results', tm.mode === 'ranked' && tm.tires && tm.mine.includes('BASTION') && tm.g.ROOKIE && tm.g.ROOKIE.xp === 80 && tm.g.BASTION && tm.g.BASTION.xp === 48 && /BASTION \+48 PLAYER XP/.test(tm.line), tm);
  await page.evaluate(() => { EGO.Game.toLobby(); EGO.Game.manual = false; });
  // MY CLUB: better cards, RANK UP, VIEW PLAYER, the TEAM VIEW
  await page.evaluate(() => { const d = EGO.Save.data; d.growth = { ROOKIE: { xp: 130, lv: 1 }, ZENITH: { xp: 40, lv: 2 } }; EGO.Save.save(); document.getElementById('go-team').click(); });
  const c0 = await page.evaluate(() => ({ stats: document.querySelectorAll('#tm-roster .fc-card .pc-stats').length, roster: document.querySelectorAll('#tm-roster .fc-card').length, lv: document.querySelector('#tm-pitch .fc-card[data-slot="WING"] .pc-lv').textContent, foil: document.querySelector('#tm-pitch .fc-card[data-slot="WING"]').className, up: !!document.getElementById('cl-up'), filler: !!document.querySelector('#tm-pitch .fc-card.r-none') }));
  check('cards: four numbers on YOUR PLAYERS, the rank on every card, a foil in its rarity (grey for a ROOKIE filler), RANK UP on the captain when ready', c0.stats === c0.roster && c0.roster >= 4 && c0.lv === 'LV 2' && /r-Generational/.test(c0.foil) && c0.up && c0.filler, c0);
  await page.screenshot({ path: __dirname + '/shots/club2_squad.png', timeout: 120000 }).catch(() => {});
  await page.click('#cl-up');
  const u1 = await page.evaluate(() => ({ lv: EGO.Grow.lv(EGO.Save.data, 'ROOKIE'), xp: EGO.Save.data.growth.ROOKIE.xp, up: !!document.getElementById('cl-up'), ovr: document.querySelector('#cl-capinfo .cp-ovr').textContent }));
  check('RANK UP on the captain: rank 2, +1 rating, the button goes away', u1.lv === 2 && u1.xp === 10 && !u1.up && +u1.ovr === 73, u1);
  await page.click('#tm-pitch .fc-card[data-slot="WING"]');
  await page.click('#tm-sel [data-pv="ZENITH"]');
  const p0 = await page.evaluate(() => ({ open: !document.getElementById('pv').hidden, card: !!document.querySelector('#pv-card .fc-card.lg .pc-stats'), moves: document.querySelectorAll('#pv .pv-moves > div').length, up: document.getElementById('pv-up').disabled, flows: document.querySelectorAll('#pv [data-flow]').length }));
  check('VIEW PLAYER: the big card with its numbers, the rank bar (RANK UP greyed until the bar is full), moves, number and Flow', p0.open && p0.card && p0.moves === 3 && p0.up && p0.flows >= 2, p0);
  await page.screenshot({ path: __dirname + '/shots/club2_player.png', timeout: 120000 }).catch(() => {});
  const fl = await page.evaluate(() => document.querySelector('#pv [data-flow]:not([data-flow=""])').dataset.flow);
  await page.click(`#pv [data-flow="${fl}"]`);
  const p1 = await page.evaluate(() => (EGO.Save.data.squadLook.ZENITH || {}).flow);
  check('give them a Flow on VIEW PLAYER (only Flows you own)', p1 === fl, { p1, fl });
  await page.click('#pv-clothes');
  const r0 = await page.evaluate(() => ({ tab: EGO.TeamUI.tab, who: EGO.TeamUI.who, pv: document.getElementById('pv').hidden, slots: [...document.querySelectorAll('#lr-slots [data-lslot]')].map((b) => b.dataset.lslot), stage: EGO.Showcase.p && EGO.Showcase.p.styleId }));
  check('CUSTOMISE goes to the LOCKER ROOM: clothes only (hair, colour, face, boots, gloves, extra, kit), on that player', r0.tab === 'room' && r0.who === 'ZENITH' && r0.pv && r0.slots.join() === 'hair,color,face,boots,gloves,acc,kit' && r0.stage === 'ZENITH', r0);
  await page.click('#lr-slots [data-lslot="acc"]');
  const accs = await page.evaluate(() => { const l = [...document.querySelectorAll('#lr-grid [data-wear]')].map((b) => b.dataset.wear); return { l, owned: l.every((k) => EGO.SKINS[k].base || EGO.Save.data.skins.includes(k)), all: Object.keys(EGO.SKINS).filter((k) => EGO.SKINS[k].slot === 'acc').length }; });
  await page.click('#lr-grid [data-wear="RED_BAND"]');
  const r1 = await page.evaluate(() => ({ acc: EGO.Save.data.squadLook.ZENITH.acc, worn: document.querySelector('#lr-grid [aria-pressed="true"]').dataset.wear }));
  check('the same collection for everyone: only skins you own, and tapping one puts it on them', accs.l.includes('RED_BAND') && accs.owned && accs.l.length < accs.all && r1.acc === 'RED_BAND' && r1.worn === 'RED_BAND', { n: accs.l.length, all: accs.all, r1 });
  await page.evaluate(() => { EGO.TeamUI.who = 'CAPTAIN'; EGO.TeamUI.slot = 'hair'; EGO.TeamUI.renderRoom(); });
  await page.click('#lr-grid [data-wear="MOHAWK"]');
  const r2 = await page.evaluate(() => EGO.Save.data.look.hair);
  check('the captain dresses from the same collection (your own look)', r2 === 'MOHAWK', r2);
  await page.screenshot({ path: __dirname + '/shots/club2_room.png', timeout: 120000 }).catch(() => {});
  await page.evaluate(() => EGO.TeamUI.setTab('squad'));
  await page.click('#sq-view');
  const v0 = await page.evaluate(() => ({ tv: !document.getElementById('tv').hidden, team: !document.getElementById('scr-team').hidden, n: EGO.Showcase.team && EGO.Showcase.team.list.length, tags: document.querySelectorAll('#tv-tags .tv-tag').length, cap: EGO.Showcase.team && EGO.Showcase.team.list[0].s.captain }));
  await page.waitForTimeout(600);
  await page.screenshot({ path: __dirname + '/shots/club2_teamview.png', timeout: 120000 }).catch(() => {});
  const v1 = await page.evaluate(() => { EGO.Showcase.update(1 / 60); const t = document.querySelector('#tv-tags .tv-tag'); return { left: t.style.left, top: t.style.top }; });
  check('VIEW TEAM: your five starters in 3D (the captain at the front) with name plates over their heads', v0.tv && !v0.team && v0.n === 5 && v0.tags === 5 && v0.cap && /%/.test(v1.left) && /%/.test(v1.top), Object.assign(v0, v1));
  await page.click('#tv-close');
  const v2 = await page.evaluate(() => ({ tv: !document.getElementById('tv').hidden, team: !document.getElementById('scr-team').hidden, gone: !EGO.Showcase.team, stage: EGO.Showcase.stageId }));
  check('EXIT goes back to MY CLUB', !v2.tv && v2.team && v2.gone && v2.stage === 'cl-fit-squad', v2);
  await page.click('#sq-auto');
  const a0 = await page.evaluate(() => ({ auto: EGO.Save.data.autoSubs, txt: document.getElementById('sq-auto').textContent }));
  check('AUTO SUBS can be switched off (and on) next to the bench', a0.auto === false && /OFF/.test(a0.txt), a0);
  await page.click('#sq-auto');
  // tiredness on the SUBS screen
  const sb = await page.evaluate(() => { const G = EGO.Game; G.startMatch('quick', { noIntro: true }); G.manual = true; G.stepManual(240, false); const m = G.match; for (const p of m.teams[0]) if (p.tires) p.energy = 0.25; G.pause(); EGO.TeamUI.openSubs(); return { bars: document.querySelectorAll('#subs-on .pc-en').length, low: document.querySelectorAll('#subs-on .pc-en.low').length, fresh: document.querySelectorAll('#subs-bench .pc-en').length, n: document.querySelectorAll('#subs-on .fc-card').length }; });
  check('SUBS shows how tired each of your players is (and the bench is fresh)', sb.bars === sb.n && sb.n >= 2 && sb.low === sb.n && sb.fresh >= 1, sb);
  await page.screenshot({ path: __dirname + '/shots/club2_subs.png', timeout: 120000 }).catch(() => {});
  await page.evaluate(() => { document.getElementById('subs').hidden = true; EGO.Game.toLobby(); });
  // the CAPTAIN (owner, Nov 29 2026: "change everyone in my team, and choose your captain")
  await page.evaluate(() => { const d = EGO.Save.data; d.style = 'ROOKIE'; d.pos = 'ST'; d.posFor = 'ROOKIE'; d.squad = { WING: 'ZENITH', DEF: 'BASTION', MID: 'MAESTRO', bench: ['THUNDER'] }; EGO.Save.save(); EGO.UI.show('team'); EGO.TeamUI.setTab('squad'); });
  await page.click('#tm-pitch .fc-card[data-slot="ST"]');
  const k0 = await page.evaluate(() => ({ sel: document.getElementById('tm-sel').textContent, dim: document.querySelectorAll('#tm-roster .fc-card.dim').length, drag: document.querySelector('#tm-pitch .fc-card.me').dataset.drag }));
  check('the captain\'s spot is not locked: tap it and every player can be picked to be the new captain', /CAPTAIN/.test(k0.sel) && !/YOUR SPOT/.test(k0.sel) && k0.dim === 0 && k0.drag === 'ROOKIE', k0);
  await page.click('#tm-roster [data-pick="MAESTRO"]');
  const k1 = await page.evaluate(() => { const d = EGO.Save.data; return { style: d.style, mid: d.squad.MID, st: d.squad.ST || null, me: EGO.TeamUI && document.querySelector('#tm-pitch .fc-card.me').dataset.slot, name: document.querySelector('#cl-capinfo .cl-capname').textContent, model: EGO.Showcase.p && EGO.Showcase.p.styleId }; });
  check('tap a player: they are the captain now (you play as them), and the old captain takes the spot they left', k1.style === 'MAESTRO' && k1.mid === 'ROOKIE' && !k1.st && k1.me === 'ST' && k1.name === 'MAESTRO' && k1.model === 'MAESTRO', k1);
  const dragTo = async (from, to) => {
    const a = await page.locator(from).boundingBox(), b = await page.locator(to).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + a.width / 2 + (b.x + b.width / 2 - a.x - a.width / 2) * i / 8, a.y + a.height / 2 + (b.y + b.height / 2 - a.y - a.height / 2) * i / 8);
    await page.mouse.up();
  };
  await dragTo('#tm-pitch .fc-card.me', '#tm-pitch .fc-card[data-slot="DEF"]');
  const k2 = await page.evaluate(() => { const d = EGO.Save.data; return { pos: d.pos, slot: document.querySelector('#tm-pitch .fc-card.me').dataset.slot, st: d.squad.ST, def: d.squad.DEF || null }; });
  check('drag the captain onto another spot: the captain plays there, the player there swaps into the captain\'s old spot', k2.pos === 'DEF' && k2.slot === 'DEF' && k2.st === 'BASTION' && !k2.def, k2);
  await page.evaluate(() => EGO.TeamUI.openPlayer('ZENITH'));
  await page.click('#pv-cap');
  const k3 = await page.evaluate(() => { const d = EGO.Save.data; return { style: d.style, pos: d.pos, wing: d.squad.WING || null, def: d.squad.DEF, pv: document.getElementById('pv-info').textContent.slice(0, 40) }; });
  check('VIEW PLAYER has MAKE CAPTAIN: only the armband moves (they keep their spot, the old captain keeps theirs)', k3.style === 'ZENITH' && k3.def === 'MAESTRO' && !k3.wing && k3.pos === 'LW' && /CAPTAIN/.test(k3.pv), k3);
  await page.evaluate(() => { document.getElementById('pv').hidden = true; });
  const k4 = await page.evaluate(() => { const G = EGO.Game; G.startMatch('quick', { noIntro: true }); G.manual = true; G.stepManual(2, false); const m = G.match, r = { me: m.human.styleId, role: m.human.role, mates: m.teams[0].map((p) => p.styleId) }; G.toLobby(); G.manual = false; return r; });
  check('in a match you play as your new captain at the captain\'s spot (a winger: on the wing), the old captain in the team', k4.me === 'ZENITH' && k4.role === 'LW' && k4.mates.includes('MAESTRO'), k4);
  await page.evaluate(() => { EGO.UI.show('team'); EGO.TeamUI.setTab('squad'); });
  await page.waitForTimeout(400); await page.screenshot({ path: __dirname + '/shots/club2_captain.png', timeout: 120000 }).catch(() => {});
  await page.evaluate(() => EGO.UI.show('lobby'));
  // ACCOUNT: a new account takes the guest progress, so signing out is a fresh guest; an old account keeps the guest aside
  const ac = await page.evaluate(async () => {
    const A = EGO.Account, d0 = EGO.Save.data; let server = null;
    A.api = async (path, body) => { if (path === 'register' || path === 'login') return { user: body.user, token: 'tok' }; if (path === 'me') return server ? { save: server } : {}; return {}; };
    const r = { chip0: document.getElementById('acct-chip').textContent, chipShown: !document.getElementById('acct-chip').hidden };
    EGO.Save.data.emeralds = 4321; EGO.Save.save();
    await A.signIn('tester', 'pw', true); r.inEm = EGO.Save.data.emeralds; r.chip1 = document.getElementById('acct-chip').textContent;
    A.signOut(); r.outEm = EGO.Save.data.emeralds; r.def = EGO.Save.defaults().emeralds;
    EGO.Save.data.emeralds = 50; EGO.Save.save();
    server = Object.assign(EGO.Save.defaults(), { emeralds: 777 });
    await A.signIn('other', 'pw', false); r.oldEm = EGO.Save.data.emeralds;
    A.signOut(); r.backEm = EGO.Save.data.emeralds; r.known = A.known();
    return r;
  });
  check('the start screen has an ACCOUNT button (GUEST · SIGN IN, then your name)', ac.chipShown && /GUEST/.test(ac.chip0) && /tester/.test(ac.chip1), ac);
  check('a new account takes your progress, and SIGN OUT leaves it: a fresh guest, not a copy of your account (owner: "it still keeps my account")', ac.inEm === 4321 && ac.outEm === ac.def, ac);
  check('signing in to an account with its own progress keeps the guest progress aside: it comes back when you sign out; the names are remembered', ac.oldEm === 777 && ac.backEm === 50 && ac.known.join() === 'other,tester', ac);
  await page.evaluate(() => EGO.Account.openPop());
  const ap = await page.evaluate(() => ({ open: !document.getElementById('acct-pop').hidden, known: document.querySelectorAll('#ap-body [data-known]').length, inputs: !!document.getElementById('ap-user') }));
  check('the ACCOUNT pop-up: sign in or create, with the names used on this device before', ap.open && ap.known === 2 && ap.inputs, ap);
  await page.evaluate(() => { document.getElementById('acct-pop').hidden = true; });
  // phones
  for (const [w, h] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h });
    const fit = await page.evaluate(() => {
      const r = {}, ok = () => document.documentElement.scrollWidth <= innerWidth + 1;
      EGO.UI.show('team'); for (const t of ['squad', 'room', 'market']) { EGO.TeamUI.setTab(t); r[t] = ok() && document.getElementById('scr-team').scrollWidth <= innerWidth + 1; }
      EGO.TeamUI.setTab('squad'); EGO.TeamUI.openPlayer('CAPTAIN'); r.pv = ok() && document.querySelector('.pv-box').scrollWidth <= innerWidth + 1; document.getElementById('pv').hidden = true;
      EGO.TeamUI.openTeam(); r.tv = ok(); EGO.TeamUI.closeTeam(); EGO.UI.show('lobby'); EGO.RankUI.openPick(); r.rk = ok() && document.querySelector('.rk-box').scrollWidth <= innerWidth + 1; document.getElementById('rk-pick').hidden = true;
      return r;
    });
    check(w + 'x' + h + ': MY CLUB, VIEW PLAYER, the TEAM VIEW and the RANKED picker fit the screen', Object.values(fit).every(Boolean), fit);
    await page.evaluate(() => { EGO.UI.show('team'); EGO.TeamUI.setTab('squad'); });
    await page.waitForTimeout(400); await page.screenshot({ path: __dirname + '/shots/club2_squad_' + w + 'x' + h + '.png', timeout: 120000 }).catch(() => {});
  }
  check('no errors on the page', !logs.some((l) => l.startsWith('PAGEERROR')), logs.filter((l) => l.startsWith('PAGEERROR')).slice(0, 5));
  await browser.close();
  console.log(results.join('\n'));
  process.exit(results.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
