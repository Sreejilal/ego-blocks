// Content pack 3 (owner, Dec 2026: "add more content"): four new characters with moves nobody else has (CASCADE's SKYFALL,
// FLICKER's BLINK, RELAY's SWAP, CHRONO's REWIND), the POWER BALL mode, 18 skins with 3 new celebrations, and 2 Flows.
// Rules on the server's copy of the game (fast, no browser).
// node test/content3.js   (run `npm run build` first)
const fs = require('fs'), path = require('path');
const G = require('../server/headless').load();
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
const STEP = 1 / 60;
const run = (m, n) => { for (let i = 0; i < n; i++) m.update(STEP); };
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function setup(style) {
  const m = new G.Match('quick', 0.5, { noHuman: true, autopilot: true, size: 4, teamStyle: [style, 'ROOKIE'] });
  for (let i = 0; i < 300 && m.phase !== 'play'; i++) m.update(STEP);
  const p = m.teams[0].find((q) => q.styleId === style && !q.isGK) || m.teams[0].find((q) => !q.isGK);
  for (const q of m.players) { q.vel.set(0, 0, 0); q.setState('free'); q.tackleProof = 0; q.iframes = 0; q.wall = true; if (q !== p) q.pos.set(q.team ? 25 : -25, 0, q.isGK ? (q.team ? 40 : -40) * m.dir(0) : 0); }
  const s = m.dir(0); p.pos.set(0, 0, 10 * s); p.yaw = s > 0 ? 0 : Math.PI;
  m.ball.reset(0, 10.6 * s); m.possess(p, true);
  const foes = m.teams[1].filter((q) => !q.isGK), gk = m.teams[1].find((q) => q.isGK), mates = m.teams[0].filter((q) => q !== p && !q.isGK);
  return { m, p, s, foes, gk, mates, idx: (id) => p.abil.findIndex((a) => a.id === id) };
}

// ---- the four characters ----
const NEW = ['CASCADE', 'FLICKER', 'RELAY', 'CHRONO'], MOVES = { CASCADE: 'skyfall', FLICKER: 'blink', RELAY: 'swap', CHRONO: 'rewind' };
const bad = NEW.filter((k) => { const s = G.STYLES[k]; return !s || s.story || s.abilities.length !== 3 || s.abilities.some((a) => !G.ABILITIES[a]) || !s.awaken || !s.awaken.move || !G.AWAKEN_STORY[k] || !s.abilities.includes(MOVES[k]); });
const owners = (a) => Object.keys(G.STYLES).filter((k) => G.STYLES[k].abilities.includes(a));
check('four new characters (a striker, a winger, a midfielder, a defender), each with three moves, an Awakening and a flashback', !bad.length && NEW.map((k) => G.STYLES[k].role).join() === 'ST,WING,MID,DEF', { bad, roles: NEW.map((k) => G.STYLES[k] && G.STYLES[k].role) });
check('each has a move nobody else has, and they come from spins like any character', NEW.every((k) => owners(MOVES[k]).join() === k) && NEW.every((k) => G.poolFor('style', ['Rare', 'Epic', 'Legendary', 'Mythic', 'Generational'].indexOf(G.STYLES[k].rarity)).includes(k)), NEW.map((k) => owners(MOVES[k])));

{ // SKYFALL: up high, over a defender standing in the way, and steeply down between the posts under the bar
  const { m, p, s, foes, gk, idx } = setup('CASCADE');
  const o = foes[0]; o.wall = false; o.pos.set(0, 0, 14 * s); if (gk) gk.pos.set(30, 0, 0); // a defender 4 blocks ahead; the keeper out of the way
  p.isHuman = true; p.aimV = m.aim.clone().set(1.5, 1.6, m.oppGoalZ(0));
  const ok = m.useAbility(p, idx('skyfall'));
  let top = 0, cross = null, stopped = false;
  for (let i = 0; i < 200; i++) {
    const zb = m.ball.pos.z, vy = m.ball.vel.y; m.update(STEP); top = Math.max(top, m.ball.pos.y);
    if (m.ball.owner === o) stopped = true;
    if (!cross && Math.abs(m.ball.pos.z) >= Math.abs(m.oppGoalZ(0)) - 0.05 && Math.abs(zb) < Math.abs(m.oppGoalZ(0))) cross = { x: +m.ball.pos.x.toFixed(2), y: +m.ball.pos.y.toFixed(2), vy: +vy.toFixed(1) };
    if (m.phase !== 'play') break;
  }
  check('SKYFALL: climbs high over the defender in the way and drops steeply into the goal', ok === true && top > 7 && !stopped && !!cross && Math.abs(cross.x) < G.F.GW && cross.y < G.F.GH && cross.vy < -10 && m.score[0] === 1, { ok, top: +top.toFixed(1), stopped, cross, score: m.score });
  const n = setup('CASCADE'); n.m.ball.release(); n.m.ball.reset(20, 20);
  check('SKYFALL needs the ball', n.m.useAbility(n.p, n.idx('skyfall')) === false);
}
{ // BLINK
  const { m, p, s, foes, idx } = setup('FLICKER');
  const o = foes[0]; o.wall = false; o.pos.set(0, 0, 12 * s);
  const z0 = p.pos.z, ok = m.useAbility(p, idx('blink'));
  const jump = (p.pos.z - z0) * s, proof = p.tackleProof;
  run(m, 3);
  check('BLINK: you appear 5 blocks ahead with the ball, past the defender, and cannot be tackled for a moment', ok === true && Math.abs(jump - 5) < 0.01 && m.ball.owner === p && proof >= 0.5 && p.pos.z * s > o.pos.z * s, { ok, jump: +jump.toFixed(2), owner: m.ball.owner && m.ball.owner.role, proof });
  const e = setup('FLICKER'); e.p.pos.set(0, 0, (G.F.L - 2) * e.s); e.m.ball.reset(0, (G.F.L - 1.4) * e.s); e.m.possess(e.p, true); e.m.useAbility(e.p, e.idx('blink'));
  check('...never off the end of the pitch', Math.abs(e.p.pos.z) <= G.F.L - 1.5 + 1e-6, +e.p.pos.z.toFixed(2));
  const n = setup('FLICKER'); n.m.ball.release(); n.m.ball.reset(20, 20);
  check('BLINK needs the ball', n.m.useAbility(n.p, n.idx('blink')) === false);
}
{ // SWAP: a bot with the ball under pressure trades places with the free teammate furthest up (the ball comes along)
  const { m, p, s, foes, mates, idx } = setup('RELAY');
  const up = mates[0]; up.pos.set(6, 0, 30 * s); const o = foes[0]; o.wall = false; o.pos.set(0, 0, 11.5 * s);
  const before = { p: [p.pos.x, p.pos.z], up: [up.pos.x, up.pos.z] };
  const pick = m.swapTarget(p), ok = m.useAbility(p, idx('swap'));
  check('SWAP: you and the teammate up the pitch trade places, and the ball comes with you', pick === up && ok === true && p.pos.x === before.up[0] && p.pos.z === before.up[1] && up.pos.x === before.p[0] && up.pos.z === before.p[1] && m.ball.owner === p && Math.abs(m.ball.pos.z - p.pos.z) < 1, { ok, owner: m.ball.owner && m.ball.owner.role, p: [p.pos.x, p.pos.z], up: [up.pos.x, up.pos.z] });
  // you: the teammate you point at
  const h = setup('RELAY'), a = h.mates[0], b = h.mates[1]; a.pos.set(-12, 0, h.p.pos.z); b.pos.set(12, 0, h.p.pos.z);
  h.p.isHuman = true; h.p.camYaw = Math.PI / 2; // looking along +x
  check('...playing it yourself, you swap with the teammate you point at', h.m.swapTarget(h.p) === b, h.m.swapTarget(h.p) && h.m.swapTarget(h.p).pos.x);
  h.p.camYaw = Math.PI / 2 + Math.PI / 2; b.pos.set(2, 0, h.p.pos.z); a.pos.set(-2, 0, h.p.pos.z); // nobody far enough that way
  check('...and nobody to swap with says so', h.m.useAbility(h.p, h.idx('swap')) === false);
}
{ // REWIND
  const { m, p, s, foes, idx } = setup('CHRONO');
  m.ball.release(); m.ball.reset(30, 30);
  p.rw = null; const early = m.useAbility(p, idx('rewind')); // nothing remembered yet
  for (let i = 0; i < 150; i++) { p.pos.z += 0.1 * s; p.pos.x += 0.02; m.update(STEP); } // runs 15 blocks up in 2.5s
  p.abil[idx('rewind')].cd = 0;
  const at = { x: p.pos.x, z: p.pos.z }, ok = m.useAbility(p, idx('rewind'));
  const back = (at.z - p.pos.z) * s;
  check('REWIND: you jump back to where you were 2 seconds ago (about 12 blocks here), with a burst of speed', early === false && ok === true && back > 11 && back < 13.5 && p.fx.burst > 1, { early, ok, back: +back.toFixed(2), burst: p.fx.burst });
}
{ // bots play whole matches with the new characters
  let err = null, goals = 0, used = {};
  try {
    for (const k of NEW) {
      const m = new G.Match('quick', 0.6, { noHuman: true, autopilot: true, size: 4, length: 90, teamStyle: [k, NEW[(NEW.indexOf(k) + 1) % 4]] });
      const U = m.useAbility.bind(m); m.useAbility = (p, i) => { const r = U(p, i); if (r === true && p.abil[i]) used[p.abil[i].id] = (used[p.abil[i].id] || 0) + 1; return r; };
      let s = 0; while (!m.result && s++ < 60 * 200) m.update(STEP); goals += m.score[0] + m.score[1];
    }
  } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' | '); }
  check('bots play whole matches with every new character and use the new moves, no error', !err && Object.values(MOVES).filter((k) => used[k] > 0).length >= 3, { err, goals, used: Object.fromEntries(Object.values(MOVES).map((k) => [k, used[k] || 0])) });
}

// ---- POWER BALL ----
{
  const m = new G.Match('power', 0.5, { noHuman: true, autopilot: true, size: 4 });
  for (let i = 0; i < 400 && m.phase !== 'play'; i++) m.update(STEP);
  for (const q of m.players) { q.wall = true; q.pos.set(q.team ? 25 : -25, 0, q.isGK ? m.oppGoalZ(1 - q.team) : 0); }
  m.ball.reset(30, 0);
  run(m, 60 * 19); const off19 = !m.power.on;
  run(m, 60 * 2); const on21 = m.power.on;
  const s0 = m.score.slice(); m.ball.lastKicker = m.teams[0].find((q) => !q.isGK); m.onGoal(m.dir(0));
  const doubled = m.score[0] - s0[0], after = { on: m.power.on, t: m.power.t };
  check('POWER BALL: after 20 seconds of play the ball turns gold, a goal then counts twice, and the gold is used up', !!G.MODES.power && off19 && on21 && doubled === 2 && !after.on && after.t === 30, { off19, on21, doubled, after });
  const m2 = new G.Match('power', 0.5, { noHuman: true, autopilot: true, size: 4 });
  for (let i = 0; i < 400 && m2.phase !== 'play'; i++) m2.update(STEP);
  const s1 = m2.score.slice(); m2.ball.lastKicker = m2.teams[0].find((q) => !q.isGK); m2.onGoal(m2.dir(0));
  check('...a normal goal counts once', m2.score[0] - s1[0] === 1, m2.score);
  const srv = src('server/server.js'), net = src('src/11_net.js');
  check('POWER BALL is in MORE MODES (NEW) and featured, online with friends and in random matches', /power: \{ icon: 'bolt'[^}]*group: 'new'/.test(src('src/07_data.js')) && /FEATURED = \['power'/.test(src('src/07_data.js')) && /MODES_OK = \[[^\]]*'power'/.test(srv) && /\['power', 'POWER BALL'\]/.test(net) && /pw: m\.power/.test(srv) && /volleys,hot,power'/.test(srv));
  let err = null, golds = 0, goals = 0;
  try { const mm = new G.Match('power', 0.6, { noHuman: true, autopilot: true, size: 4, length: 120 }); let was = false, s = 0; while (!mm.result && s++ < 60 * 300) { mm.update(STEP); if (mm.power.on && !was) golds++; was = mm.power.on; } goals = mm.score[0] + mm.score[1]; } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' | '); }
  check('bots play a whole POWER BALL match (the ball turns gold again and again), no error', !err && golds >= 2, { err, golds, goals });
}

// ---- skins, celebrations, Flows ----
{
  const NEWS = ['PLATINUM', 'MAROON', 'PERIWINKLE', 'VOLT_BOOTS', 'SAND_BOOTS', 'NEBULA_BOOTS', 'MINT_GLOVES', 'LAVA_GLOVES', 'STORM_MASK', 'MINT_BAND', 'SUN_SHADES', 'ROSE_CHAIN', 'GOLD_CHECK_KIT', 'SKY_CHEVRON_KIT', 'CITRUS_BALL', 'NEBULA_BALL', 'SURF', 'ROCKET', 'SPRINKLER'];
  const missing = NEWS.filter((k) => { const s = G.SKINS[k]; return !s || s.base || s.pass || s.obj || !G.SKIN_SLOTS.some((x) => x.id === s.slot); });
  check('new skins from Skin Spins: colours, boots, gloves, extras, 2 kits, 2 balls, 3 celebrations', !missing.length, { missing });
  const m = new G.Match('quick', 0.5, { noHuman: true, autopilot: true, size: 3 }), p = m.teams[0].find((q) => !q.isGK);
  const pose = (id) => {
    p.look.celeb = id; p.setState('celebrate', 3); let ymax = 0;
    for (let i = 0; i < 60; i++) { p.stateT += 1 / 60; p.animate(1 / 60); ymax = Math.max(ymax, p.P.body.position.y); }
    const P = p.P; return { k: [P.armL.rotation.x, P.armR.rotation.x, P.armR.rotation.z, P.armL.rotation.z, P.body.rotation.x, P.body.rotation.z, P.headP.rotation.y, P.legL.rotation.x].map((v) => +v.toFixed(2)).join(','), ymax };
  };
  const P = {}; for (const id of ['surf', 'rocket', 'sprinkler', 'lasso', 'karate', 'dance']) P[id] = pose(id);
  const ks = Object.values(P).map((v) => v.k);
  check('the 3 new celebrations each move in their own way (ROCKET blasts off)', new Set(ks).size === ks.length && P.rocket.ymax > P.surf.ymax + 0.3, Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.k + ' y' + v.ymax.toFixed(2)])));
  check('two new Flows, RIPTIDE and HALO, in Flow Spins', ['RIPTIDE', 'HALO'].every((k) => !!G.FLOWS[k] && !!G.FLOWS[k].mods && !!G.FLOWS[k].fx));
}

console.log(results.join('\n'));
process.exit(results.some((x) => x.startsWith('FAIL')) ? 1 : 0);
