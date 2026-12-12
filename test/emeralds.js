// Emerald counters count up (owner, Dec 2026: "when you get emeralds it should show 500, then to the side smaller +250, then the
// number goes up"): +N beside the counter first, then the number climbs to the new total, then +N goes away. Spending shows the new
// total at once, a counter you cannot see waits, and one gain counts up once (the next counter just shows it).
const { open } = require('./harness');
const results = [];
const check = (name, ok, info) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
// what a counter shows on every animation frame for a while: the number, the +N beside it
// pre: code run first in the same step (the gain), so the film never misses the start
const film = (page, id, ms, pre = '') => page.evaluate(([id, ms, pre]) => new Promise((ok) => {
  if (pre) new Function(pre)();
  const out = [], t0 = performance.now();
  const f = () => {
    const el = document.getElementById(id), p = el.parentElement.querySelector('.em-plus');
    out.push({ t: Math.round(performance.now() - t0), n: +el.textContent, plus: p ? p.textContent : null, on: !!(p && p.classList.contains('in') && !p.classList.contains('out')) });
    if (performance.now() - t0 < ms) requestAnimationFrame(f); else ok(out);
  };
  f();
}), [id, ms, pre]);
const sum = (fl) => ({ frames: fl.length, first: fl[0], mid: [...new Set(fl.map((x) => x.n))].length, last: fl[fl.length - 1] });
(async () => {
  const { browser, page, logs } = await open({ wait: 1500 });
  await page.evaluate(() => { EGO.UI.emTest = true; EGO.Game.manual = true; EGO.Save.data.emeralds = 500; EGO.UI.emWatch(); EGO.UI.renderLobby(); });

  // the start screen: +250
  const a = await film(page, 'lob-em', 3600, 'EGO.Save.data.emeralds += 250; EGO.UI.emWatch();');
  const beforeCount = a.filter((x) => x.t < 300);
  check('+250 shows beside the number while it still says 500', beforeCount.length > 0 && beforeCount.every((x) => x.n === 500) && a.some((x) => x.plus === '+250' && x.n === 500), sum(a));
  const nums = a.map((x) => x.n);
  check('then the number climbs through the values in between, never down', nums.every((n, i) => i === 0 || n >= nums[i - 1]) && new Set(nums.filter((n) => n > 500 && n < 750)).size >= 3, [...new Set(nums)].slice(0, 12));
  const gone = await page.waitForFunction(() => !document.querySelector('#lob-em ~ .em-plus'), null, { timeout: 15000 }).then(() => true, () => false); // this PC can stall for seconds, so wait for it
  check('it ends on 750 and +250 goes away', a[a.length - 1].n === 750 && a.some((x) => x.n === 750 && x.plus === '+250') && gone, { last: a[a.length - 1], gone });

  // a picture of +N beside the number (taken on its own: a screenshot stops the page for a moment, so it is not filmed), then wait for it to end
  await page.evaluate(() => { EGO.Save.data.emeralds += 250; EGO.UI.emWatch(); });
  await page.screenshot({ path: __dirname + '/shots/emeralds_plus.png', timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector('#lob-em ~ .em-plus'), null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { EGO.Save.data.emeralds -= 250; EGO.UI.emWatch(); });
  // spending: the new total at once, no +N
  const spend = await page.evaluate(() => { EGO.Save.data.emeralds -= 200; EGO.UI.emWatch(); const el = document.getElementById('lob-em'); return { n: +el.textContent, plus: !!el.parentElement.querySelector('.em-plus') }; });
  check('spending shows the new total at once', spend.n === 550 && !spend.plus, spend);

  // a gain while you are on another screen: the start screen counts up when you come back
  await page.evaluate(() => { EGO.UI.show('howto'); EGO.Save.data.emeralds += 100; EGO.UI.emWatch(); });
  const hidden = await page.evaluate(() => +document.getElementById('lob-em').textContent);
  await page.evaluate(() => EGO.UI.show('lobby'));
  const b = await film(page, 'lob-em', 2600);
  check('a hidden counter waits, then counts up when you see it', hidden === 550 && b[0].n === 550 && b.some((x) => x.plus === '+100') && b[b.length - 1].n === 650, { hidden, ...sum(b) });

  // one gain counts up once: SPINS just shows the total the start screen already counted
  await page.evaluate(() => EGO.UI.openSpins());
  const sp = await page.evaluate(() => { const el = document.getElementById('spin-em'); return { n: +el.textContent, plus: !!el.parentElement.querySelector('.em-plus') }; });
  check('the next counter just shows it (no second +100)', sp.n === 650 && !sp.plus, sp);
  await page.evaluate(() => EGO.UI.show('lobby'));

  // after a match: the counter behind the results counts up what the match paid (on a laptop)
  await page.evaluate(() => { EGO.Game.startMatch('quick'); EGO.Game.stepManual(5); const m = EGO.Game.match; m.score = [3, 0]; m.clock = 0.05; });
  const r = await film(page, 'hud-em', 2800, 'for (let i = 0; i < 1200 && EGO.Game.state !== "results"; i++) EGO.Game.stepManual(1);');
  const paid = await page.evaluate(() => EGO.Save.data.emeralds - 650);
  check('the results: +N (what the match paid) beside the counter, then it counts up', paid > 0 && r[0].n === 650 && r.some((x) => x.plus === '+' + paid) && r[r.length - 1].n === 650 + paid, { paid, ...sum(r) });
  await page.screenshot({ path: __dirname + '/shots/emeralds_results.png', timeout: 120000 }).catch(() => {});
  await page.evaluate(() => { EGO.Game.toLobby(); EGO.Game.stepManual(2); });
  const lob = await page.evaluate(() => { const el = document.getElementById('lob-em'); return { n: +el.textContent, plus: !!el.parentElement.querySelector('.em-plus') }; });
  check('back on the start screen it shows the new total (already counted)', lob.n === 650 + paid && !lob.plus, lob);

  // test robots get the number at once (old tests and the video tools)
  const robot = await page.evaluate(() => { EGO.UI.emTest = false; EGO.Save.data.emeralds += 40; EGO.UI.emWatch(); const el = document.getElementById('lob-em'); return { n: +el.textContent, plus: !!el.parentElement.querySelector('.em-plus') }; });
  const now = await page.evaluate(() => EGO.Save.data.emeralds);
  check('without UI.emTest a test robot sees the total at once', robot.n === now && !robot.plus, robot);

  check('no page errors', logs.filter((l) => /PAGEERROR|error/i.test(l)).length === 0, logs);
  await browser.close();
  console.log(results.join('\n'));
  const bad = results.filter((l) => l.startsWith('FAIL')).length;
  console.log(bad ? bad + ' FAILED' : 'ALL ' + results.length + ' PASSED');
  process.exit(bad ? 1 : 0);
})();
