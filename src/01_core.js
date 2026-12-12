
/* =====================================================================
   SCORZ  |  core utilities, field constants, save data, audio
   ===================================================================== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const sgn = (v) => (v < 0 ? -1 : 1);
const wrapA = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const dampAngle = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t) => t * t * (3 - 2 * t);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _e1 = new THREE.Euler(), _s1 = new THREE.Vector3();
const _c1 = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
function dist2D(a, b) { const dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
function len2D(x, z) { return Math.sqrt(x * x + z * z); }
function yawTo(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); }
function fwdX(yaw) { return Math.sin(yaw); }
function fwdZ(yaw) { return Math.cos(yaw); }
/** distance from point p to segment a-b on the ground plane */
function segDist2D(p, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z;
  const l2 = abx * abx + abz * abz || 1e-6;
  const t = clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / l2, 0, 1);
  const cx = a.x + abx * t, cz = a.z + abz * t;
  return { d: Math.hypot(p.x - cx, p.z - cz), t };
}
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

/* ---------- pitch geometry (1 unit = 1 block) ----------
   Blue team defends -Z and attacks +Z. Orange is the mirror. */
const F = {
  W: 35,            // touchline outer edge (x). A big field (was 21.5 x 34, then 27 x 42); players run 10% faster to match
  L: 55,            // goal line outer edge (z)
  GW: 5.5,          // half width of the goal mouth (inner): 11 wide (owner, Nov 2026: "make the posts bigger but not too big"; was 9), so a keeper at one post has to dive across
  GH: 3.5,          // goal mouth height (inner, crossbar underside; was 3). A mode can change both for its match (MODES goalW / goalH, World.setGoal)
  GD: 2.5,          // net depth behind the goal line
  POST: 0.5,        // post / bar thickness
  BOARD_X: 38.5,    // advertising boards (ball bounces off these)
  BOARD_Z: 60,
  BOX_W: 12.5,      // penalty box half width (outer edge)
  BOX_D: 10,        // penalty box depth from goal line
  CIRCLE: 10,       // centre circle radius
};
const GOAL_W0 = F.GW, GOAL_H0 = F.GH; // the normal goal (MEGA GOAL makes it the whole width of the pitch)
// bot positions were tuned on the first, smaller pitch (20.5 x 32.5); they are scaled by these to fit this one
const PITCH_KX = F.W / 20.5, PITCH_KZ = F.L / 32.5;
// the stands: rows of steps behind the boards, a corner block in each corner and a wall at the back (World.buildStands draws them)
const STAND = { ROWS: 7, DEP: 1.6, RISE: 1.0, BASE: 1.3, SIDE: F.BOARD_X + 2, END: F.BOARD_Z + 3, SIDE_LEN: F.BOARD_Z + 0.5 };
STAND.WALL = STAND.BASE + STAND.ROWS * STAND.RISE + 1.4;
/** how high the stands are at a point (0 over the pitch and the walkway in front of them) */
function standTop(x, z) {
  const S = STAND, ax = Math.abs(x), az = Math.abs(z);
  if (ax >= S.SIDE && az >= S.SIDE_LEN) return S.WALL - 0.6; // a corner block
  const row = (d) => { const i = Math.floor(d / S.DEP); return i >= S.ROWS ? S.WALL : S.BASE + i * S.RISE; };
  return Math.max(ax >= S.SIDE ? row(ax - S.SIDE) : 0, az >= S.END ? row(az - S.END) : 0);
}
const BALL_R = 0.3;
const BALL_G0 = 16; let BALL_G = BALL_G0; // Moon Ball sets its own at the start of every match step (Match.update)
const P_R = 0.42;
const P_H = 1.9;
const GRAV = 22;

/* ---------- save data ---------- */
const Save = {
  key: 'scorz.save.v1',
  oldKeys: ['egoblocks.save.v1'], // saves from before the rename to SCORZ
  backend: null, // the CrazyGames Data module on their portal, otherwise localStorage
  store() { return this.backend || window.localStorage; },
  data: null,
  ok: true,
  defaults() {
    return {
      v: 1, emeralds: 500, styles: ['ROOKIE'], flows: [], style: 'ROOKIE', flow: null,
      xp: 0, history: [], pass: { season: 0, week: -1, xp: 0, got: 0, prog: {}, done: [] }, daily: { gift: '', day: '', ch: '', prog: 0, done: false, login: 0 }, drills: {}, best: { goals: 0, assists: 0, streak: 0, run: 0, peakRp: 0 },
      club: 'ROVERS', skins: [], look: { hair: 'STYLE_HAIR', color: 'STYLE_COLOR', kit: 'TEAM_KIT', boots: 'TEAM_BOOTS', gloves: 'NO_GLOVES', acc: 'NO_ACC', celeb: 'JUMP' },
      rp: 0, pity: { style: 0, flow: 0, skin: 0 },
      stats: { played: 0, wins: 0, draws: 0, losses: 0, goals: 0, assists: 0, spins: 0, tackles: 0, ankles: 0, awakens: 0 },
      spunStyle: null, bp: 0, goalSteps: {}, tone: 1, fkBest: 0, codes: [], topUpOff: false, story: { done: [] }, squad: {}, squadLook: {}, growth: {}, autoSubs: true, rankGot: 0, market: { day: '', bought: [], sold: {}, listed: [] }, capNum: 10, tutorial: false, onboarded: false, tips: [], // topUpOff: START OVER was pressed, so the tester pack no longer refills everything by itself
      posFor: null, fid: '', friends: [], // fid: this device's friend id (random); friends: [{ f, n }] (the FRIENDS panel; kept here, so no account is needed)
      name: '', account: null, settings: { mute: false, quality: 'auto', sens: 1, invertY: false, btn: 1, assist: true, cutins: true, server: '', chat: 'all', cam: 'third', camPicked: false, autoFs: true, shiftLock: false, sky: 'day', showOnline: true, invites: 'all', frOpen: null, music: true, ballCue: 'auto', passSwitch: true },
      howto: false,
      // outfit presets (owner, Nov 2026: "1 preset its like striker then goalie", up to 20, names typed by you): each has
      // a name n, a position and, once started, s = { style, flow, tone, look }. preset = the one you wear (-1: none)
      presets: [{ n: 'STRIKER', pos: 'ST', s: null }, { n: 'KEEPER', pos: 'GK', s: null }, { n: 'MIDFIELD', pos: 'MID', s: null }, { n: 'DEFENDER', pos: 'DEF', s: null }], preset: -1,
    };
  },
  load() {
    let d = null, migrated = null;
    try {
      let raw = this.store().getItem(this.key);
      if (!raw && !this.backend) for (const k of this.oldKeys) { raw = window.localStorage.getItem(k); if (raw) { migrated = k; break; } }
      if (raw) d = JSON.parse(raw);
    } catch (e) { this.ok = false; }
    const def = this.defaults();
    const out = Object.assign({}, def, d && typeof d === 'object' ? d : {});
    out.pity = Object.assign({}, def.pity, out.pity || {});
    for (const k in out.pity) out.pity[k] = clamp(Math.floor(Number(out.pity[k]) || 0), 0, 29);
    out.look = Object.assign({}, def.look, out.look && typeof out.look === 'object' ? out.look : {});
    if (typeof out.club !== 'string') out.club = 'ROVERS';
    out.xp = Math.max(0, Math.floor(Number(out.xp) || 0));
    const dl = out.daily = Object.assign({}, def.daily, out.daily && typeof out.daily === 'object' ? out.daily : {});
    for (const k of ['gift', 'day', 'ch']) dl[k] = typeof dl[k] === 'string' ? dl[k].slice(0, 16) : '';
    dl.prog = clamp(Math.floor(Number(dl.prog) || 0), 0, 99); dl.done = !!dl.done; dl.login = Math.max(0, Math.floor(Number(dl.login) || 0)); // days of the login calendar
    const dr = out.drills && typeof out.drills === 'object' && !Array.isArray(out.drills) ? out.drills : {}; out.drills = {}; // TRAINING: best and stars per drill
    for (const k of ['drillrun', 'drilldef', 'drillgk']) if (dr[k] && typeof dr[k] === 'object') out.drills[k] = { best: Number.isFinite(dr[k].best) ? dr[k].best : null, stars: clamp(Math.floor(Number(dr[k].stars) || 0), 0, 3) };
    const ps = out.pass = Object.assign({}, def.pass, out.pass && typeof out.pass === 'object' ? out.pass : {});
    for (const k of ['season', 'week', 'xp', 'got']) ps[k] = Math.floor(Number(ps[k]) || 0);
    ps.xp = Math.max(0, ps.xp); ps.got = clamp(ps.got, 0, 30);
    ps.prog = ps.prog && typeof ps.prog === 'object' ? ps.prog : {};
    ps.done = Array.isArray(ps.done) ? ps.done.filter((x) => typeof x === 'string') : [];
    out.best = Object.assign({}, def.best, out.best && typeof out.best === 'object' ? out.best : {});
    for (const k in def.best) out.best[k] = Math.max(0, Math.floor(Number(out.best[k]) || 0));
    // the last 20 matches; anything odd in an old or edited save is dropped
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    out.history = (Array.isArray(out.history) ? out.history : []).filter((h) => h && typeof h === 'object' && typeof h.mode === 'string' && typeof h.res === 'string').slice(-20).map((h) => ({
      t: num(h.t), mode: h.mode, size: num(h.size), res: h.res, g: num(h.g), a: num(h.a), style: String(h.style || ''), club: String(h.club || ''), opp: String(h.opp || ''),
      score: Array.isArray(h.score) ? [num(h.score[0]), num(h.score[1])] : [0, 0], rp: h.rp == null ? null : num(h.rp),
    }));
    if (!Array.isArray(out.skins)) out.skins = [];
    out.skins = out.skins.filter((s) => typeof s === 'string');
    out.stats = Object.assign({}, def.stats, out.stats || {});
    for (const k in out.stats) out.stats[k] = Math.max(0, Math.floor(Number(out.stats[k]) || 0));
    out.spunStyle = typeof out.spunStyle === 'string' ? out.spunStyle : null;
    out.bp = Math.max(0, Math.floor(Number(out.bp) || 0));
    out.tone = clamp(Math.floor(Number(out.tone)), 0, 7); if (!Number.isFinite(out.tone)) out.tone = 1;
    out.pos = typeof out.pos === 'string' && /^(GK|ST|FW|MID|LW|RW|DEF|DEF2)$/.test(out.pos) ? out.pos : null; // the position you like to play (the match intro)
    // posFor: the style you picked that position with. Another style starts in its own role (roleSpot) until you pick again;
    // a save from before roles keeps its position for the style it has now
    out.posFor = typeof out.posFor === 'string' ? out.posFor.slice(0, 24) : d && typeof d === 'object' && !('posFor' in d) && out.pos ? out.style : null;
    // presets: 1 to PRESET_MAX; a missing or broken list gets the four starters back (ids are checked against the game's lists in validate)
    const posName = { ST: 'STRIKER', GK: 'KEEPER', LW: 'WINGER', MID: 'MIDFIELD', DEF: 'DEFENDER' };
    const rawP = Array.isArray(out.presets) && out.presets.length ? out.presets.slice(0, PRESET_MAX) : def.presets;
    out.presets = rawP.map((p, i) => {
      const pd = def.presets[i] || { n: 'PRESET ' + (i + 1), pos: null };
      if (!p || typeof p !== 'object') return { n: pd.n, pos: pd.pos, s: null };
      const pos = p.pos === null || (typeof p.pos === 'string' && /^(GK|ST|LW|MID|DEF)$/.test(p.pos)) ? p.pos : pd.pos;
      const nm = typeof p.n === 'string' ? p.n.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, PRESET_NAME_MAX) : '';
      const n = nm || (pos ? posName[pos] : 'PRESET ' + (i + 1)); // saves from before names: named after the position
      const s = p.s && typeof p.s === 'object' && typeof p.s.style === 'string' ? {
        style: p.s.style.slice(0, 24), flow: typeof p.s.flow === 'string' ? p.s.flow.slice(0, 24) : null,
        tone: clamp(Math.floor(Number(p.s.tone)) || 0, 0, 7),
        look: p.s.look && typeof p.s.look === 'object' ? Object.fromEntries(Object.entries(p.s.look).filter(([, v]) => typeof v === 'string').slice(0, 20)) : {},
      } : null;
      return { n, pos, s };
    });
    out.preset = Number.isInteger(out.preset) && out.preset >= 0 && out.preset < out.presets.length && out.presets[out.preset].s ? out.preset : -1;
    out.fkBest = clamp(Math.floor(Number(out.fkBest)), 0, 99); if (!Number.isFinite(out.fkBest)) out.fkBest = 0;
    out.story = { done: out.story && Array.isArray(out.story.done) ? [...new Set(out.story.done.filter((x) => typeof x === 'string'))] : [] }; // STORY: the events you finished
    const sq = out.squad && typeof out.squad === 'object' && !Array.isArray(out.squad) ? out.squad : {}; // MY TEAM: a character per spot and up to 3 on the bench
    out.squad = Object.fromEntries(Object.entries(sq).filter(([k, v]) => ['ST', 'WING', 'MID', 'DEF', 'GK'].includes(k) && typeof v === 'string'));
    out.squad.bench = Array.isArray(sq.bench) ? sq.bench.filter((v) => typeof v === 'string').slice(0, 3) : [];
    const sl = out.squadLook && typeof out.squadLook === 'object' && !Array.isArray(out.squadLook) ? out.squadLook : {}; out.squadLook = {}; // MY TEAM outfits: a number and skins for each character
    for (const [id, v] of Object.entries(sl)) {
      if (typeof STYLES === 'undefined' || !STYLES[id] || !v || typeof v !== 'object') continue;
      const o = {}; if (Number.isInteger(v.n) && v.n >= 1 && v.n <= 99) o.n = v.n;
      for (const s of ['hair', 'color', 'face', 'boots', 'gloves', 'acc', 'kit']) if (typeof v[s] === 'string' && SKINS[v[s]] && SKINS[v[s]].slot === s) o[s] = v[s];
      if (typeof v.flow === 'string' && FLOWS[v.flow]) o.flow = v.flow; // the Flow you gave them (none: no Flow)
      out.squadLook[id] = o;
    }
    out.rankGot = clamp(Math.floor(Number(out.rankGot) || 0), 0, 9999); // the RANK ROAD: the last step paid
    const gr = out.growth && typeof out.growth === 'object' && !Array.isArray(out.growth) ? out.growth : {}; out.growth = {}; // PLAYER RANKS: { id: { xp, lv } }
    for (const [k, g] of Object.entries(gr).slice(0, 120)) if (typeof k === 'string' && k.length < 24 && g && typeof g === 'object') out.growth[k] = { xp: clamp(Math.floor(Number(g.xp) || 0), 0, 99999), lv: clamp(Math.floor(Number(g.lv) || 1), 1, 10) };
    out.autoSubs = out.autoSubs !== false;
    const mk = out.market && typeof out.market === 'object' ? out.market : {}, ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.length < 24).slice(0, 60) : []); // the MARKET
    out.market = { day: typeof mk.day === 'string' ? mk.day.slice(0, 12) : '', bought: ids(mk.bought), listed: ids(mk.listed), sold: Object.fromEntries(Object.entries(mk.sold && typeof mk.sold === 'object' ? mk.sold : {}).filter(([k, v]) => typeof k === 'string' && Number.isInteger(v) && v > 0 && v < 99).slice(0, 80)) };
    out.capNum = Number.isInteger(out.capNum) && out.capNum >= 1 && out.capNum <= 99 ? out.capNum : 10; // your own shirt number
    out.topUpOff = !!out.topUpOff; out.tutorial = !!out.tutorial; out.onboarded = !!out.onboarded || out.tutorial || (out.stats && out.stats.played > 0); // only brand-new players land in the tutorial
    out.codes = Array.isArray(out.codes) ? out.codes.filter((c) => typeof c === 'string' && c.length < 20).slice(0, 50) : [];
    out.tips = Array.isArray(out.tips) ? out.tips.filter((t) => typeof t === 'string' && t.length < 16).slice(0, 20) : []; // the first-match tips you have seen
    out.goalSteps = out.goalSteps && typeof out.goalSteps === 'object' ? out.goalSteps : {};
    out.settings = Object.assign({}, def.settings, out.settings || {});
    const st = out.settings;
    if (!['auto', 'low', 'med', 'high', 'ultra'].includes(st.quality)) st.quality = 'auto';
    st.sens = clamp(Number(st.sens) || 1, 0.3, 2.5);
    st.btn = [0.85, 1, 1.15].includes(Number(st.btn)) ? Number(st.btn) : 1;
    st.assist = st.assist !== false; st.mute = !!st.mute; st.invertY = !!st.invertY; st.cutins = st.cutins !== false; st.server = typeof st.server === 'string' ? st.server.slice(0, 200) : '';
    st.chat = ['all', 'quick', 'off'].includes(st.chat) ? st.chat : 'all';
    st.sky = st.sky === 'sunset' || st.sky === 'night' ? st.sky : 'day';
    st.weather = st.weather === 'rain' ? 'rain' : 'clear';
    st.showOnline = st.showOnline !== false; st.invites = ['all', 'friends', 'off'].includes(st.invites) ? st.invites : 'all';
    st.music = st.music !== false;
    st.frOpen = typeof st.frOpen === 'boolean' ? st.frOpen : null; // the FRIENDS panel open or hidden (null: open on wide screens)
    out.fid = typeof out.fid === 'string' && /^[a-z0-9]{16}$/.test(out.fid) ? out.fid : Array.from({ length: 16 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    out.friends = Array.isArray(out.friends) ? out.friends.filter((f) => f && typeof f.f === 'string' && /^[a-z0-9]{16}$/.test(f.f) && f.f !== out.fid).map((f) => ({ f: f.f, n: String(f.n || 'FRIEND').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 12) || 'FRIEND' })).slice(0, 60) : [];
    st.camPicked = !!st.camPicked; st.cam = !st.camPicked ? 'third' : st.cam === 'third' ? 'third' : 'first'; st.autoFs = st.autoFs !== false; st.ballCue = ['auto', 'on', 'off'].includes(st.ballCue) ? st.ballCue : 'auto'; st.passSwitch = st.passSwitch !== false; st.shiftLock = !!st.shiftLock; // third person until you pick (owner, Nov 2026: new players see their own player; V still switches)
    out.account = out.account && typeof out.account === 'object' && typeof out.account.token === 'string' && typeof out.account.user === 'string' ? { user: out.account.user.slice(0, 12), token: out.account.token.slice(0, 128) } : null;
    out.name = String(out.name || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 12);
    if (!Array.isArray(out.styles)) out.styles = ['ROOKIE'];
    if (!Array.isArray(out.flows)) out.flows = [];
    out.styles = out.styles.filter((s) => typeof s === 'string');
    if (!out.styles.includes('ROOKIE')) out.styles.unshift('ROOKIE');
    out.emeralds = Math.max(0, Math.floor(Number(out.emeralds) || 0));
    out.rp = Math.max(0, Math.floor(Number(out.rp) || 0));
    this.data = out;
    // copy an old save to the new key; the old one is only removed once the copy is written
    if (migrated) { this.save(); if (this.ok) try { window.localStorage.removeItem(migrated); } catch (e) {} }
    else if (!(d && d.fid === out.fid)) this.save(); // a new friend id is kept at once (friends know you by it)
  },
  validate() {
    const d = this.data;
    codeTopUp(d); // the tester pack keeps up with new styles, Flows and skins
    d.styles = d.styles.filter((s) => STYLES[s]);
    const own = (id) => (d.styles.includes(id) || d.spunStyle === id) && !!STYLES[id], seen = new Set(); // MY TEAM: only characters you own, each once, keeper styles only in goal
    for (const k of SQUAD_KEYS) { const id = d.squad[k]; if (id && (!own(id) || (STYLES[id].gk && k !== 'GK') || seen.has(id))) delete d.squad[k]; else if (id) seen.add(id); } // keepers only in goal; anyone can go in goal
    d.squad.bench = (d.squad.bench || []).filter((id) => own(id) && !STYLES[id].gk && !seen.has(id) && (seen.add(id), true)).slice(0, BENCH_MAX);
    if (!d.styles.includes('ROOKIE')) d.styles.unshift('ROOKIE');
    d.flows = d.flows.filter((f) => FLOWS[f]);
    if (d.spunStyle && (!STYLES[d.spunStyle] || d.styles.includes(d.spunStyle))) d.spunStyle = null;
    if (!STYLES[d.style] || (!d.styles.includes(d.style) && d.style !== d.spunStyle)) d.style = 'ROOKIE'; // yours for good, or from your last spin
    delete d.gk; // the old keeper character slot (keeper styles are normal styles now)
    for (const g of GOALS) d.goalSteps[g.id] = clamp(Math.floor(Number(d.goalSteps[g.id]) || 0), 0, g.steps.length);
    for (const k in d.goalSteps) if (!GOALS.some((g) => g.id === k)) delete d.goalSteps[k];
    if (d.flow && (!FLOWS[d.flow] || !d.flows.includes(d.flow))) d.flow = null;
    if (!CLUBS[d.club]) d.club = 'ROVERS';
    for (const k in d.pass.prog) if (!CHALLENGES[k]) delete d.pass.prog[k]; else d.pass.prog[k] = Math.max(0, Math.floor(Number(d.pass.prog[k]) || 0));
    Pass.sync(d);
    d.skins = d.skins.filter((s, i) => SKINS[s] && !SKINS[s].base && d.skins.indexOf(s) === i);
    const look = {};
    for (const sl of SKIN_SLOTS) {
      const id = d.look[sl.id], sk = SKINS[id];
      look[sl.id] = sk && sk.slot === sl.id && (sk.base || d.skins.includes(id)) ? id : sl.base;
    }
    d.look = look;
    // presets keep only real ids (a style or skin you lost is skipped when you USE it, not here)
    for (const p of d.presets) {
      if (!p.s) continue;
      if (!STYLES[p.s.style]) p.s.style = 'ROOKIE';
      if (p.s.flow && !FLOWS[p.s.flow]) p.s.flow = null;
      const pl = {};
      for (const sl of SKIN_SLOTS) { const sk = SKINS[p.s.look[sl.id]]; pl[sl.id] = sk && sk.slot === sl.id ? p.s.look[sl.id] : sl.base; }
      p.s.look = pl;
    }
  },
  /** RESET PROGRESS (the profile, owner Nov 2026): a fresh start. Everything you earned goes (emeralds, styles, skins, rank,
      level, pass, stats, presets); your settings, name, friends, codes and the how-to-play steps you have seen stay. On
      CrazyGames the save is removed from their Data module (removeItem) and everything else the game kept there too
      (clear, Portal.wipe) before the fresh save goes in. Signed in to a SCORZ account: the fresh save goes there too */
  reset() {
    const d = this.data || this.defaults(), keep = {};
    for (const k of ['settings', 'name', 'fid', 'friends', 'account', 'codes', 'tutorial', 'onboarded', 'howto', 'tips']) if (d[k] !== undefined) keep[k] = d[k];
    try { const S = this.store(); S.removeItem(this.key); for (const k of this.oldKeys) S.removeItem(k); } catch (e) {}
    if (typeof Portal !== 'undefined') Portal.wipe();
    this.data = Object.assign(this.defaults(), JSON.parse(JSON.stringify(keep)));
    this.data.topUpOff = true; // owner: "when you reset you keep your characters and skins": the kept tester code must not give them all back
    this.save(); this.load(); this.validate();
  },
  save() {
    try { this.store().setItem(this.key, JSON.stringify(this.data)); this.ok = true; }
    catch (e) { this.ok = false; }
    if (typeof Account !== 'undefined') Account.changed(); // signed in: send it to the server soon
  },
};

/* ---------- WebAudio retro sound ---------- */
const Sfx = (() => {
  let ctx = null, master = null, bus = null, noiseBuf = null, crowdGain = null, crowdFilter = null, musicOut = null;
  let muted = false, crowdBase = 0, loud = 1, lastPress = -1, lastHover = -1;
  const now = () => ctx.currentTime;
  /** a menu press: a soft wooden tock, lower for BACK and CLOSE, a light two-note blip for tabs.
      A second ask in the same moment is skipped (the page and a button's own handler can both ask) */
  function press(kind = 'go') {
    if (!ctx || now() - lastPress < 0.06) return;
    lastPress = now();
    if (kind === 'back') { tone(340, 0.06, { type: 'sine', vol: 0.1, slide: 210 }); tone(1100, 0.012, { type: 'triangle', vol: 0.02 }); }
    else if (kind === 'tab') { tone(780, 0.03, { type: 'sine', vol: 0.06 }); tone(1040, 0.045, { type: 'sine', vol: 0.05, delay: 0.035 }); }
    else { tone(460, 0.05, { type: 'sine', vol: 0.11, slide: 280 }); tone(1500, 0.014, { type: 'triangle', vol: 0.024 }); noise(0.012, { vol: 0.03, type: 'highpass', freq: 3800 }); }
  }
  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; } // iPhones can leave it 'interrupted'
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.75; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
    comp.connect(master); bus = comp;
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // crowd bed: thousands of voices. Noise through the bands a voice makes for "ah" and "oh" (formants),
    // a low rumble under it, and slow swells, so it murmurs like people instead of hissing like wind
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    for (const [f, q, v] of [[620, 2.2, 1.0], [1150, 2.6, 0.65], [2400, 3, 0.25], [260, 0.9, 0.5]]) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.value = v; src.connect(bp); bp.connect(g); g.connect(lp);
      if (f === 620) crowdFilter = bp;
    }
    const swell = ctx.createGain(); swell.gain.value = 1;
    for (const [hz, depth] of [[0.13, 0.22], [0.31, 0.12]]) { const l = ctx.createOscillator(); l.frequency.value = hz; const lg = ctx.createGain(); lg.gain.value = depth; l.connect(lg); lg.connect(swell.gain); l.start(); }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.21; const lfoG = ctx.createGain(); lfoG.gain.value = 90;
    lfo.connect(lfoG); lfoG.connect(crowdFilter.frequency); lfo.start();
    lp.connect(swell); swell.connect(crowdGain); crowdGain.connect(bus); src.start();
    if (typeof Music !== 'undefined') Music.apply(); // the first click or tap: the menu music can start
  }
  function env(g, t0, attack, peak, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
  }
  function tone(freq, dur, o = {}) {
    if (!ctx || muted) return;
    const t0 = now() + (o.delay || 0), a = o.attack || 0.004;
    const osc = ctx.createOscillator(); osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + a + dur);
    const g = ctx.createGain(); env(g, t0, a, o.vol == null ? 0.12 : o.vol, dur);
    osc.connect(g); g.connect(bus); osc.start(t0); osc.stop(t0 + a + dur + 0.05);
  }
  function noise(dur, o = {}) {
    if (!ctx || muted) return;
    const t0 = now() + (o.delay || 0), a = o.attack || 0.004;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1000, t0);
    if (o.slide) f.frequency.exponentialRampToValueAtTime(o.slide, t0 + a + dur);
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain(); env(g, t0, a, o.vol == null ? 0.15 : o.vol, dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + a + dur + 0.05);
  }
  /** one voice in the crowd: noise through two vowel bands, gliding up (a "woo!") or flat (an "oh") */
  function voice(delay, dur, f1, f2, glide, vol) {
    const t0 = now() + delay, s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const g = ctx.createGain(); env(g, t0, Math.min(0.12, dur * 0.3), vol, dur);
    for (const [f, q] of [[f1, 9], [f2, 11]]) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.setValueAtTime(f, t0); bp.frequency.exponentialRampToValueAtTime(f * glide, t0 + dur);
      s.connect(bp); bp.connect(g);
    }
    g.connect(bus); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.2);
  }
  /** a clap from a few hundred people: many tiny bursts a few milliseconds apart */
  function claps(delay, vol) {
    for (let i = 0; i < 9; i++) noise(0.018, { vol: vol * (0.5 + Math.random() * 0.5), type: 'bandpass', freq: 1400 + Math.random() * 1600, q: 1.2, delay: delay + Math.random() * 0.035, attack: 0.001 });
  }
  let crowdT = 0, chantT = 8;
  function whistleBlast(t0, len) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2700;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 31;
    const lg = ctx.createGain(); lg.gain.value = 130; lfo.connect(lg); lg.connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.02);
    g.gain.setValueAtTime(0.09, t0 + Math.max(0.03, len - 0.06));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g); g.connect(bus);
    o.start(t0); lfo.start(t0); o.stop(t0 + len + 0.05); lfo.stop(t0 + len + 0.05);
  }
  const NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0, 2637.0];
  return {
    init,
    get muted() { return muted; },
    setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.75; if (typeof Music !== 'undefined') Music.apply(); },
    /** the music's own way out (11_music.js): straight to the master volume, not through the effects' compressor */
    music() {
      if (!ctx) return null;
      if (!musicOut) { musicOut = ctx.createGain(); musicOut.gain.value = 0.0001; musicOut.connect(master); }
      return { ctx, out: musicOut, noise: noiseBuf };
    },
    kick(p = 0.5) {
      tone(150 + 70 * p, 0.11, { type: 'sine', vol: 0.32 + 0.3 * p, slide: 42 });
      noise(0.04 + 0.05 * p, { vol: 0.12 + 0.22 * p, type: 'highpass', freq: 1600 });
    },
    touch() { tone(220, 0.04, { type: 'sine', vol: 0.12, slide: 120 }); },
    thud(v = 0.5) { tone(95, 0.07, { type: 'sine', vol: 0.18 * v, slide: 45 }); },
    whistle(kind = 1) {
      if (!ctx || muted) return;
      const t = now();
      if (kind === 3) { whistleBlast(t, 0.32); whistleBlast(t + 0.42, 0.32); whistleBlast(t + 0.84, 0.95); }
      else if (kind === 2) { whistleBlast(t, 0.16); whistleBlast(t + 0.24, 0.36); }
      else whistleBlast(t, 0.38);
    },
    setLoud(k) { loud = k; },
    /** every frame: the crowd's own life. Cheers and whoops pop up now and then, and every so often a chant:
        clap, clap, clap-clap-clap, then a big OH. Louder crowds cheer more often */
    crowdTick(dt) {
      if (!ctx || muted || crowdBase <= 0) return;
      const lv = Math.min(1.5, crowdBase / 0.035);
      crowdT -= dt * (0.6 + lv);
      if (crowdT <= 0) {
        crowdT = 0.35 + Math.random() * 1.4;
        const r = Math.random();
        if (r < 0.55) voice(0, 0.32 + Math.random() * 0.3, 480 + Math.random() * 160, 1050 + Math.random() * 300, 1.55, 0.03 * lv); // woo!
        else if (r < 0.8) voice(0, 0.5, 420, 780, 1.05, 0.022 * lv); // a shout
        else claps(0, 0.035 * lv);
      }
      chantT -= dt;
      if (chantT <= 0) {
        chantT = 15 + Math.random() * 15;
        const beat = 0.42;
        [0, 1, 2, 2.5, 3].forEach((b) => claps(b * beat, 0.07 * lv));
        voice(4 * beat, 0.9, 430, 820, 1.04, 0.07 * lv); voice(4 * beat + 0.05, 0.85, 470, 860, 1.03, 0.05 * lv); // OH!
      }
    },
    /** the start-screen player touches the ball: a soft thump */
    juggle(part) { tone(part === 'H' ? 170 : 125, 0.05, { type: 'sine', vol: 0.09, slide: 75 }); noise(0.03, { vol: 0.05, type: 'lowpass', freq: 900 }); },
    setCrowd(level) {
      crowdBase = level * 0.07 * loud;
      if (ctx && crowdGain) crowdGain.gain.setTargetAtTime(muted ? 0 : crowdBase, now(), 0.6);
    },
    roar(level = 1) {
      if (!ctx || muted || !crowdGain) return;
      level *= loud;
      const t = now();
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(Math.max(crowdGain.gain.value, 0.0001), t);
      crowdGain.gain.linearRampToValueAtTime(0.32 * level, t + 0.25);
      crowdGain.gain.linearRampToValueAtTime(0.22 * level, t + 1.6);
      crowdGain.gain.linearRampToValueAtTime(crowdBase, t + 4.5);
      noise(1.6, { vol: 0.2 * level, type: 'bandpass', freq: 900, q: 0.4, attack: 0.15 });
    },
    ooh() {
      if (!ctx || muted || !crowdGain) return;
      const t = now();
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(Math.max(crowdGain.gain.value, 0.0001), t);
      crowdGain.gain.linearRampToValueAtTime(0.18, t + 0.2);
      crowdGain.gain.linearRampToValueAtTime(crowdBase, t + 1.6);
      noise(0.9, { vol: 0.1, type: 'bandpass', freq: 420, slide: 280, q: 1.2, attack: 0.1 });
    },
    tick() { tone(1500 + Math.random() * 300, 0.018, { type: 'square', vol: 0.06 }); },
    click() { press(); },
    press,
    /** menu sounds: quiet and short, felt more than heard */
    hover() { if (!ctx || now() - lastHover < 0.04) return; lastHover = now(); tone(2000, 0.012, { type: 'sine', vol: 0.025, slide: 1600 }); },
    open() { noise(0.16, { vol: 0.035, type: 'bandpass', freq: 480, slide: 1700, q: 1.2 }); tone(380, 0.1, { type: 'sine', vol: 0.035, slide: 600, delay: 0.01 }); },
    close() { noise(0.14, { vol: 0.03, type: 'bandpass', freq: 1600, slide: 450, q: 1.2 }); tone(560, 0.09, { type: 'sine', vol: 0.03, slide: 340 }); },
    equip() { lastPress = ctx ? now() : -1; tone(150, 0.06, { type: 'sine', vol: 0.12, slide: 90 }); tone(660, 0.05, { type: 'sine', vol: 0.06, delay: 0.02 }); tone(990, 0.14, { type: 'triangle', vol: 0.05, delay: 0.07 }); },
    deny() { tone(180, 0.09, { type: 'square', vol: 0.07 }); tone(140, 0.12, { type: 'square', vol: 0.07, delay: 0.08 }); },
    fanfare(r) {
      const n = [3, 4, 5, 6, 8][r] || 3;
      for (let i = 0; i < n; i++) {
        tone(NOTES[i], 0.1 + 0.04 * r, { type: 'square', vol: 0.06, delay: i * (0.085 - r * 0.005) });
        tone(NOTES[i] / 2, 0.12 + 0.04 * r, { type: 'triangle', vol: 0.08, delay: i * (0.085 - r * 0.005) });
      }
      if (r >= 2) tone(NOTES[n - 1], 0.6, { type: 'triangle', vol: 0.1, delay: n * 0.08 });
      if (r >= 3) noise(0.8, { vol: 0.08, type: 'highpass', freq: 5000, delay: n * 0.08 });
      if (r >= 4) { tone(200, 1.2, { type: 'sawtooth', vol: 0.05, slide: 2400, delay: 0.05 }); tone(NOTES[7], 0.9, { type: 'square', vol: 0.05, delay: 0.9 }); }
    },
    dodge() { noise(0.14, { vol: 0.16, type: 'bandpass', freq: 900, slide: 3200, q: 2.5 }); },
    slowmo(caught) { // time winding down: a falling hum and a soft whoosh. Caught in someone else's: quieter and lower
      tone(caught ? 300 : 520, 0.6, { type: 'sine', vol: caught ? 0.08 : 0.14, slide: caught ? 70 : 110 });
      noise(0.55, { vol: caught ? 0.05 : 0.1, type: 'lowpass', freq: 1800, slide: 160 });
    },
    swoosh() { noise(0.22, { vol: 0.14, type: 'bandpass', freq: 500, slide: 2400, q: 1.6 }); },
    tackle() { noise(0.1, { vol: 0.28, type: 'lowpass', freq: 700 }); tone(80, 0.12, { type: 'sine', vol: 0.3, slide: 38 }); },
    slide() { noise(0.35, { vol: 0.12, type: 'lowpass', freq: 1400, slide: 300 }); },
    ability() { tone(330, 0.14, { type: 'sawtooth', vol: 0.06, slide: 990 }); tone(660, 0.1, { type: 'square', vol: 0.04, delay: 0.06 }); },
    flow() { for (let i = 0; i < 6; i++) tone(NOTES[i] * 0.75, 0.12, { type: 'square', vol: 0.06, delay: i * 0.05 }); noise(0.7, { vol: 0.1, type: 'bandpass', freq: 600, slide: 4000, q: 1.5 }); },
    clang() { tone(1250, 0.45, { type: 'triangle', vol: 0.13, slide: 1150 }); tone(1870, 0.3, { type: 'sine', vol: 0.07 }); },
    save() { tone(160, 0.08, { type: 'square', vol: 0.12, slide: 90 }); noise(0.08, { vol: 0.16, type: 'lowpass', freq: 900 }); },
    pickup() { tone(880, 0.05, { type: 'square', vol: 0.07 }); tone(1320, 0.08, { type: 'square', vol: 0.07, delay: 0.06 }); },
    coin() { tone(988, 0.06, { type: 'square', vol: 0.06 }); tone(1319, 0.14, { type: 'square', vol: 0.06, delay: 0.06 }); },
    /** an emerald counter going up: a soft tick that climbs as it counts (k = 0 to 1) */
    count(k) { tone(760 + 820 * k, 0.022, { type: 'sine', vol: 0.035 }); },
    boom() { noise(0.9, { vol: 0.45, type: 'lowpass', freq: 900, slide: 70 }); tone(62, 0.55, { type: 'sine', vol: 0.42, slide: 28 }); },
    zap() { tone(1800, 0.12, { type: 'sawtooth', vol: 0.06, slide: 300 }); noise(0.1, { vol: 0.1, type: 'highpass', freq: 3000 }); },
    freeze() { tone(2400, 0.25, { type: 'triangle', vol: 0.07, slide: 3600 }); noise(0.3, { vol: 0.1, type: 'highpass', freq: 4000 }); },
    snap() { noise(0.03, { vol: 0.55, type: 'bandpass', freq: 2700, q: 1.3 }); noise(0.012, { vol: 0.3, type: 'highpass', freq: 5200 }); tone(2100, 0.018, { type: 'triangle', vol: 0.08 }); }, // a finger snap: one dry click
    punch() { noise(0.08, { vol: 0.3, type: 'lowpass', freq: 1200 }); tone(110, 0.1, { type: 'square', vol: 0.15, slide: 60 }); },
    boing() { tone(260, 0.22, { type: 'sine', vol: 0.15, slide: 620 }); },
    beam() { tone(90, 0.6, { type: 'sawtooth', vol: 0.1, slide: 40 }); noise(0.5, { vol: 0.2, type: 'bandpass', freq: 2500, slide: 400, q: 1 }); },
    cutin() { noise(0.25, { vol: 0.16, type: 'bandpass', freq: 400, slide: 3800, q: 1.4 }); tone(220, 0.18, { type: 'sawtooth', vol: 0.06, slide: 880, delay: 0.04 }); },
    charge(k) { tone(300 + k * 1100, 0.05, { type: 'square', vol: 0.035 + k * 0.03 }); },
    fizzle() { tone(900, 0.35, { type: 'sawtooth', vol: 0.06, slide: 160 }); noise(0.3, { vol: 0.08, type: 'lowpass', freq: 1200, slide: 200 }); },
    countdown(hi) { tone(hi ? 1046 : 523, 0.12, { type: 'square', vol: 0.07 }); },
  };
})();
