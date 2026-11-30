// Content pack 2 (owner, Nov 30 2026: "more content!!!", "all of them"): four new characters with moves nobody else has
// (AUGER's DRILL SHOT, MIRAGE's AFTERIMAGE, PULSE's HEARTBEAT, LATCH's TETHER), the HOT BALL mode, new skins, celebrations
// and emotes, and STORY chapter 5. Rules on the server's copy of the game (fast, no browser).
// node test/content2.js   (run `npm run build` first)
const G = require('../server/headless').load();
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const STEP = 1 / 60;
const run = (m, n) => { for (let i = 0; i < n; i++) m.update(STEP); };

function setup(style) {
  const m = new G.Match('quick', 0.5, { noHuman: true, autopilot: true, size: 4, teamStyle: [style, 'ROOKIE'] });
  for (let i = 0; i < 300 && m.phase !== 'play'; i++) m.update(STEP);
  const p = m.teams[0].find((q) => q.role === 'ST') || m.teams[0].find((q) => !q.isGK);
  for (const q of m.players) { q.vel.set(0, 0, 0); q.setState('free'); q.tackleProof = 0; q.iframes = 0; q.wall = true; if (q !== p) q.pos.set(q.team ? 25 : -25, 0, q.isGK ? (q.team ? 40 : -40) * m.dir(0) : 0); }
  const s = m.dir(0); p.pos.set(0, 0, 10 * s); p.yaw = s > 0 ? 0 : Math.PI;
  m.ball.reset(0, 10.6 * s); m.possess(p, true);
  const foes = m.teams[1].filter((q) => !q.isGK), gk = m.teams[1].find((q) => q.isGK), mates = m.teams[0].filter((q) => q !== p && !q.isGK);
  if (gk) gk.pos.set(0, 0, m.oppGoalZ(0));
  return { m, p, s, foes, gk, mates, idx: (id) => p.abil.findIndex((a) => a.id === id) };
}

// ---- the four characters ----
const NEW = ['AUGER', 'MIRAGE', 'PULSE', 'LATCH'], MOVES = { AUGER: 'drillShot', MIRAGE: 'afterimage', PULSE: 'heartbeat', LATCH: 'tether' };
const bad = NEW.filter((k) => { const s = G.STYLES[k]; return !s || s.story || s.abilities.length !== 3 || s.abilities.some((a) => !G.ABILITIES[a]) || !s.awaken || !s.awaken.move || !G.AWAKEN_STORY[k] || !s.abilities.includes(MOVES[k]); });
const owners = (a) => Object.keys(G.STYLES).filter((k) => G.STYLES[k].abilities.includes(a));
check('four new characters (a striker, a winger, a midfielder, a defender), each with three moves, an Awakening and a flashback', !bad.length && NEW.map((k) => G.STYLES[k].role).join() === 'ST,WING,MID,DEF', { bad, roles: NEW.map((k) => G.STYLES[k] && G.STYLES[k].role) });
check('each has a move nobody else has, and they come from spins and the market like any character', NEW.every((k) => owners(MOVES[k]).join() === k) && NEW.every((k) => G.poolFor('style', ['Rare', 'Epic', 'Legendary', 'Mythic', 'Generational'].indexOf(G.STYLES[k].rarity)).includes(k)), NEW.map((k) => owners(MOVES[k])));

{ // DRILL SHOT: through the defender in the way (aimed dead straight at them, so the test does not depend on luck)
  const shot = (drill) => {
    const { m, p, s, foes, idx } = setup('AUGER');
    const o = foes[0]; o.wall = false; o.pos.set(0, 0, 16 * s); o.fx.block = 3; // standing right in the way, even trying to block
    p.isHuman = true; p.aimV = m.aim.clone().set(0, 0.6, m.oppGoalZ(0)); m.shotError = (q, t) => t;
    const ok = drill ? m.useAbility(p, idx('drillShot')) : m.shootAt(p, p.aimV.clone(), 0.95, {});
    let through = false; for (let i = 0; i < 90; i++) { m.update(STEP); if (m.ball.pos.z * s > 18) through = true; if (m.ball.owner || m.phase !== 'play') break; }
    return { ok, through, owner: m.ball.owner === o ? 'DEFENDER' : m.ball.owner ? m.ball.owner.role : null, phase: m.phase };
  };
  const d = shot(true), n = shot(false);
  check('DRILL SHOT: the shot goes straight through a defender standing in the way (a normal shot at them is stopped)', d.ok === true && d.through && d.owner !== 'DEFENDER' && !n.through, { drill: d, normal: n });
}
{ // AFTERIMAGE
  const { m, p, s, foes, idx } = setup('MIRAGE');
  const o = foes[0]; o.wall = false; o.pos.set(1.5, 0, 12.5 * s); const far = foes[1]; far.wall = false; far.pos.set(-15, 0, -10 * s);
  const x0 = p.pos.x, ok = m.useAbility(p, idx('afterimage')); run(m, 20);
  check('AFTERIMAGE: a dash to the side with the ball, away from the defender, who is fooled for a moment (not ones far away)', ok === true && Math.abs(p.pos.x - x0) > 2.5 && Math.sign(p.pos.x - x0) === -1 && m.ball.owner === p && o.state === 'stun' && far.state === 'free', { ok, moved: +(p.pos.x - x0).toFixed(1), owner: m.ball.owner && m.ball.owner.role, near: o.state, far: far.state });
  const n = setup('MIRAGE'); n.m.ball.release(); n.m.ball.reset(20, 20);
  check('AFTERIMAGE needs the ball', n.m.useAbility(n.p, n.idx('afterimage')) === false);
}
{ // HEARTBEAT
  const { m, p, mates, foes, idx } = setup('PULSE');
  const near = mates[0], far = mates[1] || mates[0]; near.pos.set(p.pos.x + 5, 0, p.pos.z); if (far !== near) far.pos.set(p.pos.x + 25, 0, p.pos.z + 20);
  for (const q of [p, near, far]) { q.stamina = 10; q.exhausted = true; q.abil.forEach((a) => { a.cd = 5; }); }
  foes[0].stamina = 10; p.abil[idx('heartbeat')].cd = 0; // (ready to use)
  const ok = m.useAbility(p, idx('heartbeat'));
  check('HEARTBEAT: you and teammates close by get full stamina and moves 3s closer, not teammates far away or opponents', ok === true && p.stamina === 100 && near.stamina > 99 && !near.exhausted && near.abil.every((a) => (a.id === 'heartbeat' ? a.cd === 5 : Math.abs(a.cd - 2) < 0.05)) && (far === near || far.stamina < 20) && foes[0].stamina < 20, { you: p.stamina, near: [near.stamina, near.abil.map((a) => +a.cd.toFixed(2))], far: far.stamina, foe: foes[0].stamina });
}
{ // TETHER
  const { m, p, s, foes, idx } = setup('LATCH');
  const o = foes[0]; o.wall = false; m.ball.release(); o.pos.set(0, 0, 16 * s); m.ball.reset(0, 16.6 * s); m.possess(o, true);
  const before = [o.mods.speed, p.mods.speed], ok = m.useAbility(p, idx('tether')); run(m, 2);
  const during = [o.mods.speed, p.mods.speed];
  check('TETHER: the opponent with the ball is 40% slower and you are 25% faster for 3s', ok === true && Math.abs(during[0] / before[0] - 0.6) < 0.02 && Math.abs(during[1] / before[1] - 1.25) < 0.02, { before, during });
  run(m, 200); const after = [o.mods.speed, p.mods.speed];
  o.pos.set(0, 0, 30 * s); const n2 = m.useAbility(p, idx('tether'));
  check('...then it wears off, and a carrier too far away cannot be caught', Math.abs(after[0] - before[0]) < 0.02 && n2 === false, { after, n2 });
}
{ // bots play whole matches with the new characters
  let err = null, goals = 0;
  try { for (const k of NEW) { const m = new G.Match('quick', 0.6, { noHuman: true, autopilot: true, size: 4, length: 90, teamStyle: [k, NEW[(NEW.indexOf(k) + 1) % 4]] }); let s = 0; while (!m.result && s++ < 60 * 200) m.update(STEP); goals += m.score[0] + m.score[1]; } } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' | '); }
  check('bots play whole matches with every new character, no error', !err, { err, goals });
}

// ---- HOT BALL ----
{
  const m = new G.Match('hot', 0.5, { noHuman: true, autopilot: true, size: 4 });
  for (let i = 0; i < 400 && m.phase !== 'play'; i++) m.update(STEP);
  const p = m.teams[0].find((q) => q.role === 'ST');
  for (const q of m.players) { q.wall = true; if (q !== p) q.pos.set(q.team ? 25 : -25, 0, q.isGK ? m.oppGoalZ(1 - q.team) : 0); }
  p.pos.set(0, 0, 0); m.ball.reset(0, 0.6); m.possess(p, true);
  run(m, 60); const held1s = m.ball.owner === p;
  run(m, 80); const burned = m.ball.owner !== p && p.pickBlock > 0; // (2.3s in all)
  const gk = m.teams[1].find((q) => q.isGK); gk.pos.set(0, 0, m.oppGoalZ(0) - m.dir(0) * 2); m.ball.release(); m.ball.reset(gk.pos.x, gk.pos.z); m.possess(gk, true);
  run(m, 200); const gkKeeps = m.ball.owner === gk || !m.ball.owner && gk.state !== 'down'; // (a keeper in their box can hold it; they may throw it out by themselves)
  check('HOT BALL: hold the ball over 2.2 seconds and it burns loose (1 second is fine; a keeper in their box is safe)', !!G.MODES.hot && held1s && burned && gkKeeps, { held1s, burned, owner: m.ball.owner && m.ball.owner.role, gkKeeps });
  const srv = require('fs').readFileSync(require('path').join(__dirname, '..', 'server', 'server.js'), 'utf8'), net = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', '11_net.js'), 'utf8');
  check('HOT BALL is in MORE MODES (with the NEW ones), and online with friends too', /hot: \{ icon: 'flame'[^}]*group: 'new'/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', '07_data.js'), 'utf8')) && /MODES_OK = \[[^\]]*'hot'/.test(srv) && /\['hot', 'HOT BALL'\]/.test(net) && /ht: m\.hot/.test(srv));
  let err = null, burns = 0, goals = 0;
  try { const mm = new G.Match('hot', 0.6, { noHuman: true, autopilot: true, size: 4, length: 120 }); const B = mm.burnLoose.bind(mm); mm.burnLoose = (o) => { burns++; B(o); }; let s = 0; while (!mm.result && s++ < 60 * 300) mm.update(STEP); goals = mm.score[0] + mm.score[1]; } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' | '); }
  check('bots play a whole HOT BALL match, no error', !err, { err, burns, goals });
}

// ---- STORY chapter 5: THE WORLD TOUR, and NIMBUS ----
{
  const ch = G.STORY[4], ev = ch && ch.events;
  check('STORY chapter 5, THE WORLD TOUR: 4 events (HOT BALL on the beach, MOON BALL on a mountain, a clean sheet at the castle, the final), NIMBUS joins at the end', ch && ch.name === 'THE WORLD TOUR' && ev.length === 4 && ev.map((e) => e.mode).join() === 'hot,moon,quick,quick' && ev[3].reward.style === 'NIMBUS' && G.STYLES.NIMBUS.story && ev.every((e) => e.intro && e.outro && e.place), ch && ev.map((e) => e.id + ':' + e.mode));
  const { m, p, s, foes, mates } = setup('NIMBUS');
  const mate = mates[0], o = foes[0]; o.wall = false;
  mate.pos.set(0, 0, 26 * s); o.pos.set(0, 0, 18 * s); // a defender right in the line of the pass
  p.isHuman = true; m.human = p; m.pickPassTarget = () => mate; // (you point the pass at that teammate)
  const ok = m.useAbility(p, p.abil.findIndex((a) => a.id === 'stormPass'));
  const burst = mate.fx.burst > 0;
  for (let i = 0; i < 90 && !m.ball.owner; i++) { mate.mx = mate.mz = 0; m.update(STEP); }
  check('NIMBUS\'s THUNDER PASS flies through the defender in the way to the teammate, who bursts away', ok === true && m.ball.owner === mate && burst, { ok, owner: m.ball.owner === o ? 'DEFENDER' : m.ball.owner && m.ball.owner.role, burst });
}

// ---- skins, celebrations, emotes ----
{
  const NEWS = ['POMPADOUR', 'SPACE_BUNS', 'MULLET', 'CORAL', 'NAVY', 'ROSE_GOLD', 'COBALT_BOOTS', 'COPPER_BOOTS', 'AURORA_BOOTS', 'COPPER_GLOVES', 'CANDY_GLOVES', 'EMBER_BAND', 'FROST_MASK', 'BRONZE_CHAIN', 'HEART_SHADES', 'TIDE_KIT', 'ARGYLE_KIT', 'LAVA_BALL', 'MINT_BALL', 'CARTWHEEL', 'MOONWALK', 'KARATE', 'LASSO'];
  const src = (f) => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', f), 'utf8');
  const missing = NEWS.filter((k) => { const s = G.SKINS[k]; return !s || s.base || s.pass || s.obj || !G.SKIN_SLOTS.some((x) => x.id === s.slot); });
  const shapes = ['pomp', 'spacebuns', 'mullet'].filter((k) => !src('05_player.js').includes('\n  ' + k + ': [['));
  const pats = ['waves', 'diamonds'].filter((k) => !src('02_textures.js').includes("case '" + k + "':"));
  check('23 new skins from Skin Spins: 3 hairstyles, hair colours, boots, gloves, extras, 2 kits with new patterns, 2 balls, 4 celebrations', !missing.length && !shapes.length && !pats.length, { missing, shapes, pats });
  const m = new G.Match('quick', 0.5, { noHuman: true, autopilot: true, size: 3 }), p = m.teams[0].find((q) => !q.isGK);
  const pose = (state, id) => {
    if (state === 'celebrate') p.look.celeb = id; else p.emote = id;
    p.setState(state, 3); let zmax = 0;
    for (let i = 0; i < 40; i++) { p.stateT += 1 / 60; p.animate(1 / 60); zmax = Math.max(zmax, Math.abs(p.P.body.rotation.z)); }
    const P = p.P; return { k: [P.armL.rotation.x, P.armR.rotation.x, P.armR.rotation.z, P.armL.rotation.z, P.body.rotation.x, P.headP.rotation.x, P.legL.rotation.x, P.legR.rotation.x].map((v) => +v.toFixed(2)).join(','), zmax };
  };
  const P = {}; for (const id of ['cartwheel', 'moonwalk', 'karate', 'lasso', 'jump', 'plane']) P[id] = pose('celebrate', id);
  for (const id of ['think', 'facepalm', 'thumbs', 'wave']) P[id] = pose('emote', id);
  const ks = Object.values(P).map((v) => v.k);
  check('the 4 new celebrations and 3 new emotes each move in their own way (the cartwheel turns right over)', new Set(ks).size === ks.length && P.cartwheel.zmax > 2, Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.k + ' z' + v.zmax.toFixed(1)])));
  const em = G.EMOTES.map((e) => e.id);
  check('12 emotes now: THINK, FACEPALM and THUMBS UP join, picked with 0, - and = on a keyboard', em.length === 12 && ['think', 'facepalm', 'thumbs'].every((k) => em.includes(k)) && src('07_data.js').includes("['Minus', 'NumpadSubtract']"), em);
}

console.log(results.join('\n'));
process.exit(results.some((x) => x.startsWith('FAIL')) ? 1 : 0);
