// More modes: the MORE MODES button lists every extra mode (one tagged FEATURED, a fixed 3-hour rotation from the clock)
// and starts any of them, and each mode's rules.
const { open } = require('./harness');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
(async () => {
  const { browser, page, logs } = await open({ wait: 1500 });
  const sched = await page.evaluate(() => {
    const H = 3600 * 1000, base = Date.UTC(2026, 9, 28, 0, 0, 0);
    const modes = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => EGO.featuredAt(base + i * 3 * H + 60000).mode);
    const a = EGO.featuredAt(base + 30 * 60000), b = EGO.featuredAt(base + 31 * 60000);
    return { modes, leftA: Math.round(a.left / 60000), drop: Math.round((a.left - b.left) / 1000), same: a.mode === b.mode };
  });
  check('featured mode rotates every 3 hours through all eight (POWER BALL and HOT BALL too)', new Set(sched.modes.slice(0, 8)).size === 8 && sched.modes[8] === sched.modes[0] && ['power', 'hot', 'heist', 'koth', 'mega', 'volleys', 'duel', 'lawless'].every((m) => sched.modes.includes(m)), sched.modes);
  check('the countdown runs down to the next one', sched.leftA === 150 && sched.drop === 60 && sched.same, sched);

  await page.click('#go-modes');
  const panel = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#md-pick [data-mode]')]; // the featured mode is the big card on top (#md-hero), the rest in groups
    const tagged = [...document.querySelectorAll('#md-hero [data-mode]')].map((c) => c.dataset.mode);
    return { open: !document.getElementById('scr-modes').hidden, modes: cards.map((c) => c.dataset.mode), tagged, feat: EGO.featuredAt().mode };
  });
  check('MORE MODES lists Omega Cores, Mega Goal, King of the Hill, Volleys, Duel, Free Kicks and the Tutorial', panel.open && ['heist', 'mega', 'koth', 'volleys', 'duel', 'freekick', 'tutorial'].every((k) => panel.modes.includes(k)), panel);
  check('the featured one is the big card on top, and not listed twice', panel.tagged.join() === panel.feat && panel.modes.filter((k) => k === panel.feat).length === 1, panel);
  await page.screenshot({ path: __dirname + '/shots/f1_modes.png' });
  await page.click('#md-pick [data-mode="volleys"]');
  const started = await page.evaluate(() => ({ state: EGO.Game.state, mode: EGO.Game.lastMode, panel: !document.getElementById('scr-modes').hidden }));
  check('a card starts that mode and the panel closes', started.state === 'match' && started.mode === 'volleys' && !started.panel, started);
  await page.evaluate(() => { EGO.Game.match.dispose(); EGO.Game.match = null; EGO.Game.toLobby(); });

  // King of the Hill
  const koth = await page.evaluate(() => {
    const G = EGO.Game; G.startMatch('koth'); G.manual = true; G.stepManual(170, false);
    const m = G.match, h = m.human, H = m.hill;
    for (const o of m.teams[1]) if (!o.isGK) o.pos.set(-20, 0, 30);
    m.phase = 'play'; H.tx = H.x = 0; H.tz = H.z = 6; H.moveT = 99;
    h.pos.set(0, 0, 6); h.vel.set(0, 0, 0); m.ball.owner = null; m.possess(h, true);
    const s0 = m.score[0];
    for (let i = 0; i < 150; i++) { h.pos.set(0, 0, 6); h.vel.set(0, 0, 0); m.update(1 / 60); }
    const inside = m.score[0] - s0;
    h.pos.set(15, 0, -20); const s1 = m.score[0];
    for (let i = 0; i < 120; i++) { h.pos.set(15, 0, -20); h.vel.set(0, 0, 0); m.update(1 / 60); }
    const outside = m.score[0] - s1;
    m.ball.owner = null; m.ball.lastKicker = h; m.ball.lastTouch = h; const s2 = m.score[0]; m.onGoal(1);
    G.stepManual(2, true);
    return { inside, outside, goal: m.score[0] - s2, ring: !!H.mesh.parent, chip: document.getElementById('hud-mode').textContent };
  });
  check('King of the Hill: a point a second in the ring, none outside', koth.inside === 2 && koth.outside === 0, koth);
  check('King of the Hill: goals are worth 3', koth.goal === 3 && koth.ring && /KING OF THE HILL/.test(koth.chip), koth);
  await page.screenshot({ path: __dirname + '/shots/f2_koth.png' });

  // Volleys Only
  const vol = await page.evaluate(() => {
    const G = EGO.Game; G.toLobby(); G.startMatch('volleys'); G.manual = true; G.stepManual(170, false);
    const m = G.match, h = m.human;
    m.phase = 'play'; m.ball.owner = null;
    m.ball.lastKicker = h; m.ball.kick = { by: h, type: 'shot', t: m.time, aerial: false }; m.ball.inGoal = 1;
    m.onGoal(1);
    const ground = { score: m.score[0], phase: m.phase, banner: document.getElementById('banner-big').textContent };
    G.stepManual(120, false); m.phase = 'play';
    m.ball.owner = null; m.ball.lastKicker = h; m.ball.kick = { by: h, type: 'shot', t: m.time, aerial: true };
    m.onGoal(1);
    return { ground, aerialScore: m.score[0] };
  });
  check('Volleys Only: a goal off the ground does not count', vol.ground.score === 0 && vol.ground.phase === 'out' && vol.ground.banner === 'NO GOAL', vol);
  check('Volleys Only: a volley or header counts', vol.aerialScore === 1, vol);

  // 1v1 Duel
  const duel = await page.evaluate(() => {
    const G = EGO.Game; G.toLobby(); G.startMatch('duel'); G.manual = true; G.stepManual(170, false);
    const m = G.match, h = m.human, sizes = [m.teams[0].length, m.teams[1].length];
    for (let g = 0; g < 3; g++) { m.phase = 'play'; m.ball.owner = null; m.ball.lastKicker = h; m.onGoal(1); for (let i = 0; i < 60 * 4.2; i++) m.update(1 / 60); }
    return { sizes, score: m.score.slice(), phase: m.phase, chip: document.getElementById('hud-mode').textContent };
  });
  check('1v1 Duel: one player and a keeper each, first to 3 ends it', duel.sizes.join() === '2,2' && duel.score[0] === 3 && duel.phase === 'end' && duel.chip === '1V1 DUEL', duel);

  // rewards: offline, only full-time matches (Quick Match, Ranked, Lawless) give them; the others are just for fun
  const rew = await page.evaluate(() => {
    const G = EGO.Game, d = EGO.Save.data;
    const run = (mode) => {
      G.toLobby(); G.startMatch(mode); G.manual = true; G.stepManual(170, false);
      const e0 = d.emeralds, p0 = d.stats.played, x0 = d.xp;
      G.match.endMatch(); G.stepManual(240, false);
      return { state: G.state, em: d.emeralds - e0, played: d.stats.played - p0, xp: d.xp - x0, fun: /JUST FOR FUN/.test(document.getElementById('r-earn').textContent) };
    };
    const out = {}; for (const mode of ['duel', 'koth', 'volleys', 'quick', 'lawless']) out[mode] = run(mode);
    G.toLobby(); G.stepManual(2, true);
    return out;
  });
  check('King of the Hill, Volleys and Duels offline: no emeralds, XP or GOALS progress, and it says why', ['duel', 'koth', 'volleys'].every((k) => rew[k].state === 'results' && rew[k].em === 0 && rew[k].xp === 0 && rew[k].played === 0 && rew[k].fun), rew);
  check('Quick Match and Lawless still give rewards', ['quick', 'lawless'].every((k) => rew[k].state === 'results' && rew[k].em > 0 && rew[k].xp > 0 && rew[k].played === 1 && !rew[k].fun), rew);
  await page.screenshot({ path: __dirname + '/shots/f3_lobby_rewards.png' });

  // bots play every featured mode to the end
  const sims = await page.evaluate(() => ['koth', 'volleys', 'duel'].map((mode) => { const r = EGO.simulate(mode, 0.6, 120, mode === 'duel' ? 2 : 3); return { mode, score: r.score, shots: r.shots }; }));
  check('bot matches run in every featured mode', sims.every((s) => Array.isArray(s.score)) && sims[0].score[0] + sims[0].score[1] > 5, sims);
  check('no errors', logs.length === 0, logs.slice(0, 4));
  await browser.close();
  console.log(results.join('\n'));
  process.exitCode = results.some((r) => r.startsWith('FAIL')) ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
