#!/usr/bin/env node
/*
 * SCORZ online server.
 *   npm run server          (or: node server/server.js)
 * then open http://localhost:8787 and pick PLAY WITH FRIENDS.
 *
 * One server runs every online match with the same code as the browser game (src/), 60 steps a second,
 * and sends each player a snapshot 20 times a second. Players send only their controls.
 * It also serves the built game (docs/index.html), so one address is all your friends need.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const THREE = require('three');
const G = require('./headless').load();
const Accounts = require('./accounts');
const Filter = require('./filter');
const CGAuth = require('./cgauth'); // CrazyGames sign-in check (getUserToken)
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');

const PORT = Number(process.env.PORT) || 8787;
const STEP = 1 / 60, SNAP_EVERY = 3;
const MODES_OK = ['quick', 'chaos', 'bomb', 'tiny', 'heist', 'mega', 'koth', 'volleys', 'duel', 'golden', 'nokeep', 'turbo', 'moon', 'hot', 'power'];
const STATES = ['free', 'dash', 'slide', 'dive', 'down', 'stun', 'frozen', 'celebrate', 'kickoff', 'hold', 'windup', 'awaken', 'emote'];
const KICKS = [null, 'backheel', 'rabona', 'outside', 'nolook', 'throw', 'strike'];
const FX_SENT = ['burst', 'turbo', 'shuffle', 'lockdown', 'skyTrap', 'vision', 'scent', 'loaded', 'call', 'bubble', 'feathers', 'slowmo', 'slowed'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// doing nothing while the ball is in play: a warning after IDLE_SECONDS, a bot after IDLE_GRACE more
const IDLE_WARN = Number(process.env.IDLE_SECONDS) || 30, IDLE_GRACE = Number(process.env.IDLE_GRACE) || 10;
const rooms = new Map();
const online = new Map(); // account name -> connection, so friends can see who is on and in which room
const clients = new Set(); // every open game (also in the menus or an offline match), for PLAYERS ONLINE and invites
let nextId = 1;

/* ---------- the web page ---------- */
const PAGE = path.join(__dirname, '..', 'docs', 'index.html');
// the icon files next to the page, so a shortcut to this address shows the SCORZ icon too
const ICONS = { '/favicon.ico': 'image/x-icon', '/icon-192.png': 'image/png', '/icon-512.png': 'image/png', '/icon-maskable-512.png': 'image/png', '/apple-touch-icon.png': 'image/png', '/manifest.json': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/')) { api(req, res, url.slice(5)); return; }
  if (url === '/' || url === '/index.html') {
    fs.readFile(PAGE, (err, data) => {
      if (err) { res.writeHead(500); res.end('Build the game first: npm run build'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(data);
    });
  } else if (Object.hasOwn(ICONS, url)) {
    fs.readFile(path.join(path.dirname(PAGE), url.slice(1)), (err, data) => {
      if (err) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': ICONS[url], 'Cache-Control': 'public, max-age=86400' }); res.end(data);
    });
  } else if (url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok ' + rooms.size + ' rooms'); }
  else { res.writeHead(404); res.end('not found'); }
});

/* ---------- accounts and friends (JSON over HTTP, a sign-in token in the Authorization header) ---------- */
const tries = new Map(); // sign-in attempts per address, to slow down password guessing
function api(req, res, route) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const reply = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 160 * 1024) { reply(413, { error: 'TOO BIG' }); req.destroy(); } });
  req.on('end', () => {
    let data = {}; try { data = body ? JSON.parse(body) : {}; } catch (e) { reply(400, { error: 'BAD REQUEST' }); return; }
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const u = Accounts.byToken(token);
    if (route === 'register' || route === 'login') {
      const ip = req.socket.remoteAddress || '?', t = (tries.get(ip) || []).filter((x) => Date.now() - x < 60000);
      if (t.length >= 10) { reply(429, { error: 'TOO MANY TRIES. WAIT A MINUTE.' }); return; }
      t.push(Date.now()); tries.set(ip, t);
      const r = route === 'register' ? Accounts.register(data.user, data.pass) : Accounts.login(data.user, data.pass);
      reply(r.error ? 400 : 200, r); return;
    }
    if (!u) { reply(401, { error: 'SIGN IN AGAIN' }); return; }
    const friendInfo = (name) => { const f = Accounts.get(name), c = online.get(name); return { user: name, online: !!c, id: c ? c.id : null, room: c && c.room ? c.room.code : null, playing: !!(c && c.room && c.room.match), card: f ? Accounts.card(f) : null }; };
    switch (route) {
      case 'me': reply(200, { user: u.user, save: u.save }); return;
      case 'logout': Accounts.logout(u, token); reply(200, { ok: true }); return;
      case 'save': { const r = Accounts.setSave(u, data.save); reply(r.error ? 400 : 200, r); return; }
      case 'friends': reply(200, { friends: u.friends.map(friendInfo), requests: u.requests.slice() }); return;
      case 'friends/add': { const r = Accounts.addFriend(u, data.user); reply(r.error ? 400 : 200, r); return; }
      case 'friends/accept': { const r = Accounts.accept(u, data.user); reply(r.error ? 400 : 200, r); return; }
      case 'friends/decline': reply(200, Accounts.decline(u, data.user)); return;
      case 'friends/remove': reply(200, Accounts.remove(u, data.user)); return;
    }
    if (route.startsWith('card/')) {
      const name = route.slice(5).toUpperCase(), f = Accounts.get(name);
      if (!f || (f !== u && !u.friends.includes(f.user))) { reply(404, { error: 'ONLY FRIENDS CAN SEE THAT CARD' }); return; }
      reply(200, Accounts.card(f)); return;
    }
    reply(404, { error: 'NOT FOUND' });
  });
}

/* ---------- helpers ---------- */
const clean = (s, n) => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, n);
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const r2 = (v) => Math.round(v * 100) / 100;
function newCode() { let c; do { c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; } while (rooms.has(c)); return c; }
function maxPerTeam(room) { return room.size - 1; } // the keeper's spot is never a player's (a computer keeper, or none with bots off)
const MAX_SIZE = 5, MAX_PLAYERS = 2 * (MAX_SIZE - 1); // 5v5 with computer keepers: 8 friends
/* random matches (owner, Nov 2026: "add random multiplayer"): RANDOM MATCH puts you in an open public room with other
   players (the busiest one that has space), or opens a new one. Nobody is the host. Dec 2026 (owner: "keep you waiting
   until someone joins, not just put you in a random match"): the countdown only runs while PUB_MIN real players are in
   the room (`pubClock`); alone you wait, and a lone waiter is moved to any other random room with people (`pubMerge`).
   Bots still fill the empty spots, anyone who arrives later takes a bot's place mid-match, and the next match starts
   by itself after the results while two or more are still there, so the same group keeps playing */
const PUB_MAX = Number(process.env.PUB_MAX) || 6, PUB_MIN = 2, PUB_WAIT = Number(process.env.PUB_WAIT_MS) || 10000, PUB_JOIN_WAIT = Math.min(5000, PUB_WAIT), PUB_NEXT = Number(process.env.PUB_NEXT_MS) || 20000;
// the modes a random room plays, a different one each match (Quick Match comes up most). Never a Duel: a random room is for a crowd
// an emote for the snapshot: its place in EMOTES, or 100 + its place in CINE_EMOTES (the core grab, the OMEGA SNAP, losing)
const emoteCode = (id) => { const i = G.EMOTES.findIndex((e) => e.id === id); if (i >= 0) return i; const c = G.CINE_EMOTES.indexOf(id); return c >= 0 ? 100 + c : -1; };
const PUB_MODES = (process.env.PUB_MODES || 'quick,quick,chaos,bomb,tiny,heist,mega,turbo,moon,golden,nokeep,koth,volleys,hot,power').split(',').filter((m) => MODES_OK.includes(m) && m !== 'duel');
function pubMode(last) {
  const list = PUB_MODES.length ? PUB_MODES : ['quick'], other = list.filter((m) => m !== last), from = other.length ? other : list;
  return from[Math.floor(Math.random() * from.length)];
}
function findPublic() {
  let best = null, bs = -1;
  for (const r of rooms.values()) {
    if (!r.pub || r.players.length >= PUB_MAX) continue;
    const s = (!r.match && r.players.length < PUB_MIN ? 100 : 0) + r.players.length * 2 + (r.match ? 0 : 1); // someone waiting alone first (they get a match), then most players, then one still waiting to start
    if (s > bs) { bs = s; best = r; }
  }
  return best;
}
function joinRandom(me) {
  leave(me);
  let r = findPublic();
  if (!r) { r = { code: newCode(), pub: true, host: null, hostClub: me.club, mode: pubMode(null), size: 3, bots: 'fill', players: [], match: null, events: [], log: [], reports: new Set(), silenced: new Set(), startAt: 0, made: Date.now() }; rooms.set(r.code, r); }
  join(me, r, true);
}
/** a random room's countdown: none while fewer than PUB_MIN real players are in it (they wait), PUB_WAIT once the second
    arrives, and at least PUB_JOIN_WAIT for anyone who just arrived (a moment to see who you play with) */
function pubClock(r, arrived) {
  if (!r.pub || r.match) return;
  const now = Date.now();
  if (r.players.length < PUB_MIN) r.startAt = 0;
  else if (!r.startAt) r.startAt = now + PUB_WAIT;
  else if (arrived && r.startAt - now < PUB_JOIN_WAIT) r.startAt = now + PUB_JOIN_WAIT;
}
/** once a second: someone alone in a random room that is not playing goes to another random room with people in it (a
    match that is on takes them at once), so two people never wait in two rooms. Ties go to the older room */
function pubMerge() {
  const lone = [...rooms.values()].filter((r) => r.pub && !r.match && r.players.length === 1);
  for (const r of lone) {
    if (rooms.get(r.code) !== r || r.players.length !== 1) continue;
    let to = null, ts = -1;
    for (const o of rooms.values()) {
      if (o === r || !o.pub || !o.players.length || o.players.length >= PUB_MAX) continue;
      if (!o.match && (o.players.length < r.players.length || (o.players.length === 1 && (o.made || 0) > (r.made || 0)))) continue;
      const s = o.players.length * 2 + (o.match ? 0 : 1);
      if (s > ts) { ts = s; to = o; }
    }
    if (to) { const me = r.players[0]; leave(me); join(me, to, true); }
  }
}
/** the smallest team size that holds everyone in the room, plus one more if `extra` */
const sizeFor = (room, extra = 0) => Math.max(3, Math.min(MAX_SIZE, Math.ceil((room.players.length + extra) / 2) + 1));
/** a friend arrives and the room has no spot: it grows (a Duel becomes a normal match) so nobody is turned away */
function makeRoom(room) {
  const need = sizeFor(room, 1);
  if (room.mode === 'duel') { if (room.players.length < 2) return; room.mode = 'quick'; room.size = need; }
  else if (room.size < need) room.size = need;
  else return;
  broadcast(room, { t: 'info', text: (room.pub ? 'A PLAYER' : 'A FRIEND') + ' JOINED: THE ROOM IS NOW ' + room.size + 'V' + room.size });
}
const BOTS_OK = ['fill', 'keepers', 'none']; // fill: bots in the empty spots; keepers: only computer keepers; none: only the friends
function summary(room) {
  return { t: 'room', code: room.code, host: room.host, mode: room.mode, size: room.size, bots: room.bots, state: room.match ? 'match' : 'room', pub: !!room.pub, startIn: room.pub && !room.match && room.startAt ? Math.max(0, room.startAt - Date.now()) : null,
    need: room.pub && !room.match ? Math.max(0, PUB_MIN - room.players.length) : 0, // a random room still waiting for this many real players
    players: room.players.map((p) => ({ id: p.id, name: p.name, team: p.team, rp: p.rp || 0, v: p.cg ? 1 : 0 })) }; // v: a checked CrazyGames account
}
/** a name a signed-in, checked CrazyGames player online is using (nobody else may take it) */
function takenByCG(me, name) { for (const c of clients) if (c !== me && c.cg && c.name === name) return true; return false; }
function broadcast(room, msg) { const s = JSON.stringify(msg); for (const p of room.players) if (p.ws.readyState === 1) p.ws.send(s); }
function sync(room) { broadcast(room, summary(room)); }
function pickTeam(room) {
  const n = [0, 1].map((t) => room.players.filter((p) => p.team === t).length);
  return n[0] <= n[1] ? 0 : 1;
}

/** a player's controls from their input message (held buttons stay, presses count once) */
function toCtl(m, prev) {
  const b = (k) => !!(m && m[k]);
  const aim = m && Array.isArray(m.aim) ? new THREE.Vector3(+m.aim[0] || 0, +m.aim[1] || 0, +m.aim[2] || 0) : (prev && prev.aim) || null;
  return {
    moveX: Math.max(-1, Math.min(1, +m.mx || 0)), moveY: Math.max(-1, Math.min(1, +m.my || 0)), sprint: b('sp'),
    jump: b('jump'), jumpHeld: b('jh'), shootDown: b('sd'), shootHeld: b('sh'), shootUp: b('su'), passDown: b('pd'), passUp: b('pu'), passHeld: m && 'ps' in m ? b('ps') : undefined,
    dodge: b('dodge'), tackle: b('tackle'), ab: [b('a0'), b('a1'), b('a2')], flow: b('flow'), awaken: b('aw'), shiftLock: b('sl'), emote: Number.isInteger(m && m.em) && m.em >= 0 && m.em < G.EMOTES.length ? m.em : -1, item: b('it'), board: false, // item: an OMEGA CORES power
    camYaw: Number.isFinite(+m.cy) ? +m.cy : 0, aim,
  };
}
const EDGES = ['jump', 'shootDown', 'shootUp', 'passDown', 'passUp', 'dodge', 'tackle', 'flow', 'awaken', 'item'];
function clearEdges(c) { for (const k of EDGES) c[k] = false; c.ab = [false, false, false]; c.emote = -1; }
/** moving or pressing anything counts; only turning the camera does not */
const active = (c) => Math.abs(c.moveX) > 0.2 || Math.abs(c.moveY) > 0.2 || c.sprint || c.jumpHeld || c.shootHeld || EDGES.some((k) => c[k]) || c.ab.some(Boolean);
/** one step of the idle clock for a human player */
function idleStep(room, h) {
  h.idleT = (h.idleT || 0) + STEP;
  if (h.idleT < IDLE_WARN) return;
  const left = IDLE_WARN + IDLE_GRACE - h.idleT, s = Math.max(0, Math.ceil(left));
  if (s !== h.idleWarned && s > 0) { h.idleWarned = s; room.events.push({ e: 'idle', s, to: h.netId }); }
  if (left > 0) return;
  // a bot plays for them; they keep watching and get the player back with any button
  const m = room.match;
  h.isHuman = false; h.ctl = null; h.botFor = true; h.wasIdle = true; h.idleT = 0; h.idleWarned = null;
  m.humans = m.humans.filter((x) => x !== h);
  room.events.push({ e: 'bot', to: h.netId });
}

/* ---------- who is online, and invites ---------- */
const WHO_MAX = 40, INVITE_GAP = 20000, INVITE_PER_MIN = 6, INVITE_MUTE = 10 * 60000;
const INVITES_OK = ['all', 'friends', 'off'], WHERE_OK = ['menu', 'match'];
const byId = (id) => { for (const c of clients) if (c.id === id) return c; return null; };
/** friends: both signed in and on each other's account list, or each on the other's FRIENDS list on their own device
    (`fid` and `fr` from hello: nothing is stored here, so it survives the free server forgetting everything when it restarts) */
function friendsOf(a, b) {
  if (a.fid && b.fid && a.fr.has(b.fid) && b.fr.has(a.fid)) return true;
  if (!a.account || !b.account) return false;
  const u = Accounts.get(a.account); return !!(u && u.friends.includes(b.account));
}
const FID = /^[a-z0-9]{16}$/, FRIENDS_MAX = 60;
/** the FRIENDS panel: which of your friends are online and what they are doing (device friends by their fid, account friends by name) */
function friendList(me) {
  const list = [];
  for (const c of clients) {
    if (c === me || !c.hello || !friendsOf(me, c)) continue;
    const mine = !!(me.room && c.room === me.room);
    list.push({ id: c.id, f: c.fid && me.fr.has(c.fid) ? c.fid : null, name: c.name, st: statusOf(c), room: c.room ? c.room.code : null, mine, inv: !mine && takesInvites(c, true) });
  }
  return { t: 'friends', list };
}
/** ADD FRIEND: it pops up on their screen; only a YES swaps the two device ids */
function friendAsk(me, m) {
  const to = byId(m.id), now = Date.now();
  if (!to || to === me || !to.hello || !to.fid || !me.fid) { send(me.ws, { t: 'error', text: 'THAT PLAYER IS NOT ONLINE ANY MORE' }); return; }
  if (friendsOf(me, to)) { send(me.ws, { t: 'info', text: to.name + ' IS ALREADY YOUR FRIEND' }); return; }
  me.invTimes = (me.invTimes || []).filter((t) => now - t < 60000);
  if (me.invTimes.length >= INVITE_PER_MIN || now - (me.frAt.get(to.id) || 0) < INVITE_GAP) { send(me.ws, { t: 'error', text: 'WAIT A LITTLE BEFORE ASKING AGAIN' }); return; }
  me.invTimes.push(now); me.frAt.set(to.id, now);
  if ((to.invMute.get(me.id) || 0) < now) { to.frAsk.set(me.id, now); send(to.ws, { t: 'freq', id: me.id, from: me.name }); }
  send(me.ws, { t: 'info', text: 'FRIEND REQUEST SENT TO ' + to.name });
}
function friendAnswer(me, m, yes) {
  const from = byId(m.id);
  if (!from || !me.frAsk.has(from.id)) return; // only an answer to a real request
  me.frAsk.delete(from.id);
  if (!yes) { me.invMute.set(from.id, Date.now() + INVITE_MUTE); send(from.ws, { t: 'info', text: me.name + ' SAID NO THANKS' }); return; }
  send(from.ws, { t: 'fadd', f: me.fid, name: me.name });
  send(me.ws, { t: 'fadd', f: from.fid, name: from.name });
}
const statusOf = (c) => (c.room ? (c.room.match ? 'playing' : 'room') : c.where === 'match' ? 'match' : 'menu');
const takesInvites = (to, friend) => to.inv === 'all' ? !to.hide || friend : to.inv === 'friends' && friend;
/** PLAYERS ONLINE: names and what they are doing. A room code only for friends (nobody else can walk in uninvited).
    Hidden players only show to their friends */
function whoList(me) {
  const list = [];
  for (const c of clients) {
    if (c === me || !c.hello) continue;
    const friend = friendsOf(me, c);
    if (c.hide && !friend) continue;
    const mine = !!(me.room && c.room === me.room);
    list.push({ id: c.id, name: c.name, acc: !!c.account, fr: !!(c.fid && me.fid), friend, st: statusOf(c), room: friend && c.room ? c.room.code : null, mine, inv: !mine && takesInvites(c, friendsOf(c, me)) });
  }
  list.sort((a, b) => (b.friend - a.friend) || (a.mine - b.mine) || a.name.localeCompare(b.name));
  return { t: 'who', n: list.length, list: list.slice(0, WHO_MAX) };
}
/** ask someone into your room: it pops up on their screen with JOIN and NO THANKS. Not too often, and never
    to someone who turned invites off or said no to you a moment ago */
function invite(me, m) {
  const to = byId(m.id), now = Date.now();
  if (!me.room) { send(me.ws, { t: 'error', text: 'MAKE A ROOM FIRST' }); return; }
  if (!to || to === me || !to.hello) { send(me.ws, { t: 'error', text: 'THAT PLAYER IS NOT ONLINE ANY MORE' }); return; }
  if (to.room === me.room) { send(me.ws, { t: 'info', text: to.name + ' IS ALREADY IN YOUR ROOM' }); return; }
  const friend = friendsOf(to, me);
  if (!takesInvites(to, friend)) { send(me.ws, { t: 'error', text: to.name + ' IS NOT TAKING INVITES' }); return; }
  me.invTimes = (me.invTimes || []).filter((t) => now - t < 60000);
  if (me.invTimes.length >= INVITE_PER_MIN || now - (me.invAt.get(to.id) || 0) < INVITE_GAP) { send(me.ws, { t: 'error', text: 'WAIT A LITTLE BEFORE INVITING AGAIN' }); return; }
  me.invTimes.push(now); me.invAt.set(to.id, now);
  if ((to.invMute.get(me.id) || 0) < now) send(to.ws, { t: 'invite', id: me.id, from: me.name, friend, code: me.room.code, mode: me.room.mode, n: me.room.players.length });
  send(me.ws, { t: 'info', text: 'INVITE SENT TO ' + to.name });
}

/* ---------- chat ---------- */
const CHAT_MAX = 5, CHAT_WINDOW = 8000; // at most 5 messages in 8 seconds
function chat(me, room, m) {
  const now = Date.now();
  me.chatTimes = (me.chatTimes || []).filter((t) => now - t < CHAT_WINDOW);
  if (me.chatTimes.length >= CHAT_MAX) { send(me.ws, { t: 'chat-note', text: 'SLOW DOWN A LITTLE' }); return; }
  let text, q = -1;
  if (Number.isInteger(m.q) && m.q >= 0 && m.q < G.QUICK_CHAT.length) { q = m.q; text = G.QUICK_CHAT[q]; }
  else {
    // typed chat only for signed-in players, and never for someone the room has reported
    if (!me.account) { send(me.ws, { t: 'chat-note', text: 'SIGN IN ON THE PROFILE SCREEN TO TYPE MESSAGES' }); return; }
    if (room.silenced.has(me.id)) { send(me.ws, { t: 'chat-note', text: 'YOUR TYPED CHAT IS OFF IN THIS ROOM' }); return; }
    text = Filter.clean(m.text).text;
    if (!text) return;
  }
  me.chatTimes.push(now);
  const line = { t: 'chat', id: me.id, name: me.name, team: me.team, text, q };
  room.log.push({ id: me.id, name: me.name, text, at: now }); if (room.log.length > 60) room.log.shift();
  broadcast(room, line);
}
/** a report keeps the last things that player said, for the owner to read in reports.jsonl */
function report(me, room, m) {
  const target = room.players.find((p) => p.id === m.id);
  if (!target || target === me) return;
  const key = me.id + '>' + target.id;
  if (room.reports.has(key)) { send(me.ws, { t: 'reported', id: target.id }); return; }
  room.reports.add(key);
  const entry = { at: new Date().toISOString(), room: room.code, by: me.account || me.name, byAccount: !!me.account, player: target.name, account: target.account || null,
    said: room.log.filter((l) => l.id === target.id).slice(-12).map((l) => l.text) };
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.appendFileSync(path.join(DATA_DIR, 'reports.jsonl'), JSON.stringify(entry) + '\n'); } catch (e) { console.error('could not save a report:', e.message); }
  // enough reports in this room (2, or everyone else when there are only two of you): their typed chat stops here
  const others = room.players.length - 1, by = [...room.reports].filter((k) => k.endsWith('>' + target.id)).length;
  if (by >= Math.min(2, others)) room.silenced.add(target.id);
  send(me.ws, { t: 'reported', id: target.id });
}

/* ---------- matches ---------- */
function startMatch(room) {
  const humans = room.players.map((p) => ({ id: p.id, team: p.team, name: p.name, style: p.style, flow: p.flow, look: p.look, tone: p.tone }));
  // the host's club at home against another club
  const home = G.CLUBS[room.hostClub] ? room.hostClub : 'ROVERS', away = G.CLUB_IDS.filter((c) => c !== home)[Math.floor(Math.random() * (G.CLUB_IDS.length - 1))];
  const m = new G.Match(room.mode, 0.5, { humans, size: room.size, bots: room.bots, home, away, length: Number(process.env.MATCH_SECONDS) || undefined, goldenLength: Number(process.env.GOLDEN_SECONDS) || undefined });
  room.match = m; room.events = []; room.steps = 0; room.acc = 0; room.last = Date.now();
  room.sides = { home: G.TEAM[0].club, away: G.TEAM[1].club, awayKit: G.TEAM[1].away }; // kept: another room's match changes G.TEAM
  for (const h of m.humans) h.ctl = toCtl({}, null);
  broadcast(room, startMsg(room));
  sync(room);
}
function rosterOf(room, p) {
  const rp = p.netId ? room.players.find((x) => x.id === p.netId) : null;
  return { team: p.team, role: p.role, number: p.number, name: p.name, style: p.styleId, flow: p.flowId, look: p.lookIds || null, skin: p.skin, id: p.netId || null, rp: rp ? rp.rp || 0 : 0 };
}
function startMsg(room) {
  const m = room.match;
  return Object.assign({ t: 'start', mode: room.mode, size: m.size, roster: m.players.map((p) => rosterOf(room, p)), looks: m.players.map((p) => p.lookIds || null) }, room.sides);
}
/** a friend arrives while the match is on: they take a bot's place at once (their own style and look) instead of
    waiting for the next match. With no bot to take over (bots off, or only friends) they play the next one */
function joinLive(me, room) {
  const m = room.match, net = { id: me.id, team: me.team, name: me.name, style: me.style, flow: me.flow, look: me.look, tone: me.tone };
  let p = m.joinLive(net);
  const other = 1 - me.team; // no bot left on your team: the other team, if it still has a spot
  if (!p && room.players.filter((o) => o !== me && o.team === other).length < maxPerTeam(room)) p = m.joinLive(Object.assign(net, { team: other }));
  if (!p) return false;
  me.team = p.team; p.ctl = toCtl({}, null);
  const i = m.players.indexOf(p), r = rosterOf(room, p);
  for (const o of room.players) if (o !== me) send(o.ws, { t: 'swap', i, r });
  send(me.ws, Object.assign(startMsg(room), { live: true }));
  return true;
}
function snapshot(room) {
  const m = room.match, b = m.ball, idx = (p) => (p ? m.players.indexOf(p) : -1);
  const pl = m.players.map((p) => {
    let flags = 0;
    if (p.charging) flags |= 1; if (p.onGround) flags |= 2; if (p.flowT > 0) flags |= 4; if (p.callT > 0 || p.fx.call > 0) flags |= 8;
    if (p.fx.shuffle > 0) flags |= 16; if (p.fx.lockdown > 0) flags |= 32; if (p.fx.bubble > 0) flags |= 64; if (p.awakeT > 0) flags |= 128; if (p.setPiece && p.setPiece.type === 'throw') flags |= 256;
    if (p.fx.slowed > 0) flags |= 512; if (p.fx.slowmo > 0) flags |= 1024; if (p.fx.giant > 0 || p.fx.big > 0) flags |= 2048; // GIANT (and CHAOS GIANTS: looks only)
    return [r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.vel.x), r2(p.vel.z), r2(p.yaw), STATES.indexOf(p.state), r2(p.stateT), r2(p.stateDur), r2(p.kickT), KICKS.indexOf(p.kickStyle || null), flags, r2(p.charge),
      p.dive ? p.dive.side : 0, p.dive ? (p.dive.high ? 1 : 0) : 0, p.dive ? r2(p.dive.dur) : 0, r2(p.flipT), p.state === 'emote' ? emoteCode(p.emote) : -1];
  });
  const base = { t: 'snap', n: room.steps, ph: m.phase, pt: r2(m.phaseT), c: r2(m.clock), g: m.golden ? r2(m.goldenClock) : -1, s: m.score, b: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), idx(b.owner)], pl,
    hill: m.hill ? [r2(m.hill.x), r2(m.hill.z), m.hill.holder] : null, vt: m.heist ? [m.heist.v[0], m.heist.v[1], m.heist.jack] : null, tw: m.chaos ? m.chaos.on : undefined, bm: m.bomb ? r2(m.bomb.t) : undefined, ht: m.hot ? r2(m.hot.t) : undefined, pw: m.power ? [m.power.on ? 1 : 0, r2(m.power.t)] : undefined, ev: room.events };
  room.events = [];
  for (const rp of room.players) {
    const p = m.humans.find((h) => h.netId === rp.id);
    const me = p ? { i: idx(p), cd: p.abil.map((a) => r2(a.cd)), fl: r2(p.flow), ft: r2(p.flowT), aw: r2(p.awake), awt: r2(p.awakeT), amu: p.awakeMoveUsed ? 1 : 0, st: r2(p.stamina), ex: p.exhausted ? 1 : 0, dc: p.dodgeCharges, dr: r2(p.dodgeRe), sr: r2(p.slowRe), tc: r2(p.tackleCd), tk: r2(p.mods.tackleCd), ph: r2(p.passHold || 0), cp: p.corePow == null ? -1 : p.corePow,
      fx: FX_SENT.reduce((o, k) => (p.fx[k] > 0 ? (o[k] = r2(p.fx[k]), o) : o), {}) } : null;
    send(rp.ws, Object.assign({ me }, base));
  }
  // stats for the scoreboard, once a second
  if (room.steps % 60 === 0) broadcast(room, { t: 'stats', st: m.players.map((p) => [p.stats.goals, p.stats.assists, p.stats.shots, p.stats.tackles, p.stats.saves]) });
}
function endMatch(room) {
  const m = room.match;
  broadcast(room, { t: 'end', score: m.score, players: m.players.map((p) => ({ id: p.netId || null, team: p.team, stats: p.stats, feats: p.feats || null, idle: !!p.wasIdle })) });
  m.dispose();
  room.match = null;
  if (room.pub) { room.startAt = room.players.length >= PUB_MIN ? Date.now() + PUB_NEXT : 0; room.mode = pubMode(room.mode); } // a random room plays on by itself, in another mode (alone: wait for someone)
  sync(room);
}
function tick(room) {
  const m = room.match; if (!m) return;
  const now = Date.now();
  room.acc = Math.min(0.25, room.acc + (now - room.last) / 1000); room.last = now;
  while (room.acc >= STEP) {
    room.acc -= STEP;
    G.Hud.room = room;
    m.update(STEP);
    for (const h of m.humans) if (h.ctl) clearEdges(h.ctl);
    if (m.phase === 'play') for (const h of m.humans.slice()) idleStep(room, h);
    room.steps++;
    if (room.steps % SNAP_EVERY === 0) snapshot(room);
    if (m.phase === 'end' && m.phaseT > m.outroLen()) { endMatch(room); return; } // after the ending (Cine on the screens)
  }
}

/* ---------- what the match says to players ---------- */
const H = G.Hud, cur = () => H.room;
const pi = (p) => (p && cur() && cur().match ? cur().match.players.indexOf(p) : -1);
const ev = (e) => { const r = cur(); if (r) r.events.push(e); };
H.toast = (text, cls, to) => { if (to && to.netId) ev({ e: 'toast', text, cls, to: to.netId }); };
H.label = (p, text, color, dur) => ev({ e: 'label', i: pi(p), text, color, dur });
H.banner = (big, small, color, quick) => ev({ e: 'banner', big, small, color, quick: !!quick });
H.goal = (team, scorer, assister, own) => ev({ e: 'goal', team, s: pi(scorer), a: pi(assister), own: !!own });
H.bomb = (x, z) => ev({ e: 'bomb', x: r2(x), z: r2(z) });
H.burn = (x, z) => ev({ e: 'burn', x: r2(x), z: r2(z) }); // HOT BALL
H.cutin = (p, name) => { if (p.netId) ev({ e: 'cutin', i: pi(p), name, to: p.netId }); };
H.flash = H.flowReady = H.lockHint = () => {};

/* ---------- connections ---------- */
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
wss.on('connection', (ws) => {
  const me = { id: 'p' + nextId++, ws, name: 'PLAYER', team: 0, style: 'ROOKIE', flow: null, look: {}, club: 'ROVERS', room: null,
    hello: false, where: 'menu', hide: false, inv: 'all', invAt: new Map(), invMute: new Map(), fid: null, fr: new Set(), frAt: new Map(), frAsk: new Map() };
  clients.add(me);
  send(ws, { t: 'welcome', id: me.id });
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    const room = me.room;
    switch (m.t) {
      case 'hello': { // who I am and what I wear; signed-in players play under their account name
        const acc = m.token ? Accounts.byToken(m.token) : null;
        if (me.account && online.get(me.account) === me) online.delete(me.account);
        me.account = acc ? acc.user : null;
        if (acc) online.set(acc.user, me);
        const typed = clean(m.name, 12) || 'PLAYER';
        me.name = acc ? acc.user : Filter.clean(typed).changed ? 'PLAYER' + (10 + Math.floor(Math.random() * 90)) : typed; // no rude names or numbers
        if (me.cg) me.name = me.cg.name; // a checked CrazyGames account always plays under its own name
        else if (!acc && takenByCG(me, me.name)) me.name = 'PLAYER' + (10 + Math.floor(Math.random() * 90)); // that name belongs to a signed-in CrazyGames player who is online
        me.style = G.STYLES[m.style] ? m.style : 'ROOKIE';
        me.flow = G.FLOWS[m.flow] ? m.flow : null;
        me.look = {}; if (m.look && typeof m.look === 'object') for (const s of G.SKIN_SLOTS) if (G.SKINS[m.look[s.id]] && G.SKINS[m.look[s.id]].slot === s.id) me.look[s.id] = m.look[s.id];
        me.club = G.CLUBS[m.club] ? m.club : 'ROVERS';
        me.tone = Number.isInteger(m.tone) && m.tone >= 0 && m.tone < 8 ? m.tone : 1;
        me.rp = Math.max(0, Math.min(99999, Math.floor(Number(m.rp) || 0)));
        me.hello = true; me.hide = !!m.hide; me.inv = INVITES_OK.includes(m.inv) ? m.inv : 'all';
        if (WHERE_OK.includes(m.where)) me.where = m.where;
        me.fid = typeof m.fid === 'string' && FID.test(m.fid) ? m.fid : null;
        me.fr = new Set(Array.isArray(m.fr) ? m.fr.filter((f) => typeof f === 'string' && FID.test(f)).slice(0, FRIENDS_MAX) : []);
        if (room) sync(room);
        break;
      }
      case 'create': {
        leave(me);
        const r = { code: newCode(), host: me.id, hostClub: me.club, mode: 'quick', size: 3, bots: 'fill', players: [], match: null, events: [], log: [], reports: new Set(), silenced: new Set() };
        rooms.set(r.code, r); join(me, r);
        break;
      }
      case 'cgauth': { // their portal: a signed-in player's CrazyGames token. Once it checks out, that name is theirs
        CGAuth.verify(m.token).then((u) => {
          if (!clients.has(me)) return;
          if (!u) { send(ws, { t: 'cgauth', ok: false }); return; }
          me.cg = { id: u.id, name: clean(u.username, 12) || 'PLAYER' }; me.name = me.cg.name;
          for (const c of clients) if (c !== me && !c.cg && !c.account && c.name === me.name) { c.name = 'PLAYER' + (10 + Math.floor(Math.random() * 90)); if (c.room) sync(c.room); } // someone using that name without the account
          send(ws, { t: 'cgauth', ok: true, name: me.name });
          if (me.room) sync(me.room);
        }, () => send(ws, { t: 'cgauth', ok: false }));
        break;
      }
      case 'random': joinRandom(me); break;
      case 'join': {
        const r = rooms.get(clean(m.code, 4));
        if (!r) { send(ws, { t: 'error', text: 'NO ROOM WITH THAT CODE' }); break; }
        if (r.players.length >= MAX_PLAYERS) { send(ws, { t: 'error', text: 'THAT ROOM IS FULL (8 PLAYERS)' }); break; }
        leave(me); join(me, r);
        break;
      }
      case 'team':
        if (room && !room.match && (m.team === 0 || m.team === 1) && room.players.filter((p) => p.team === m.team).length < maxPerTeam(room)) { me.team = m.team; sync(room); }
        break;
      case 'settings':
        if (room && room.host === me.id && !room.match) {
          if (MODES_OK.includes(m.mode)) room.mode = m.mode;
          if (BOTS_OK.includes(m.bots)) room.bots = m.bots;
          if (room.mode === 'duel' && room.players.length > 2) room.mode = 'quick'; // a Duel is only for two
          // never smaller than what holds everyone in the room
          room.size = room.mode === 'duel' ? 2 : Math.max(sizeFor(room), Math.min(MAX_SIZE, Math.round(+m.size) || room.size));
          if (room.mode !== 'duel' && room.size < 3) room.size = 3;
          // players who no longer fit sit out the next match
          for (const t of [0, 1]) room.players.filter((p) => p.team === t).slice(maxPerTeam(room)).forEach((p) => { p.team = 1 - t; });
          sync(room);
        }
        break;
      case 'start':
        if (room && room.host === me.id && !room.match) {
          for (const t of [0, 1]) if (room.players.filter((p) => p.team === t).length > maxPerTeam(room)) { send(ws, { t: 'error', text: 'TOO MANY PLAYERS ON ONE TEAM' }); return; }
          if (room.bots !== 'fill' && [0, 1].some((t) => !room.players.some((p) => p.team === t))) { send(ws, { t: 'error', text: 'WITH NO BOTS, EACH TEAM NEEDS A PLAYER' }); return; }
          startMatch(room);
        }
        break;
      case 'input':
        if (room && room.match) {
          const M = room.match;
          let p = M.humans.find((h) => h.netId === me.id);
          const c = toCtl(m, p && p.ctl);
          if (!p) { // a bot is playing for you: any button takes your player back
            p = M.players.find((x) => x.netId === me.id && x.botFor);
            if (!p || !active(c)) break;
            p.isHuman = true; p.botFor = false; M.humans.push(p); p.ctl = null;
            room.events.push({ e: 'back', to: me.id });
          }
          if (active(c)) { p.idleT = 0; if (p.idleWarned != null) { p.idleWarned = null; room.events.push({ e: 'idleok', to: me.id }); } }
          for (const k of EDGES) c[k] = c[k] || (p.ctl && p.ctl[k]); c.ab = c.ab.map((v, i) => v || (p.ctl && p.ctl.ab[i])); if (c.emote < 0 && p.ctl) c.emote = p.ctl.emote; p.ctl = c;
        }
        break;
      case 'chat': if (room) chat(me, room, m); break;
      case 'report': if (room) report(me, room, m); break;
      case 'leave': leave(me); send(ws, { t: 'left' }); break;
      case 'where': if (WHERE_OK.includes(m.w)) me.where = m.w; break;
      case 'who': send(ws, whoList(me)); break;
      case 'invite': invite(me, m); break;
      case 'friends': send(ws, friendList(me)); break;
      case 'freq': friendAsk(me, m); break;
      case 'freq-yes': friendAnswer(me, m, true); break;
      case 'freq-no': friendAnswer(me, m, false); break;
      case 'invite-no': { // no thanks: no more invites from them for a while
        const from = byId(m.id);
        if (from) { me.invMute.set(from.id, Date.now() + INVITE_MUTE); send(from.ws, { t: 'info', text: me.name + ' CANNOT PLAY RIGHT NOW' }); }
        break;
      }
    }
  });
  ws.on('close', () => { clients.delete(me); leave(me); if (me.account && online.get(me.account) === me) online.delete(me.account); });
});
function join(me, room, arrived) {
  const full = (t) => room.players.filter((p) => p.team === t).length >= maxPerTeam(room);
  if (full(0) && full(1)) makeRoom(room);
  if (full(0) && full(1)) { send(me.ws, { t: 'error', text: 'THAT ROOM IS FULL (8 PLAYERS)' }); return; }
  me.room = room; me.team = pickTeam(room);
  if (full(me.team)) me.team = 1 - me.team;
  room.players.push(me);
  if (room.match) joinLive(me, room);
  pubClock(room, arrived);
  sync(room);
}
function leave(me) {
  const room = me.room; if (!room) return;
  me.room = null;
  room.players = room.players.filter((p) => p !== me);
  if (room.match) { const p = room.match.players.find((h) => h.netId === me.id); if (p) { p.isHuman = false; p.netId = null; p.ctl = null; p.botFor = false; room.match.humans = room.match.humans.filter((h) => h !== p); } } // a bot takes over
  if (!room.players.length) { if (room.match) room.match.dispose(); rooms.delete(room.code); return; }
  if (room.host === me.id) { room.host = room.players[0].id; room.hostClub = room.players[0].club; }
  pubClock(room); // down to one: the countdown stops and they wait again
  sync(room);
}

let pubSec = 0;
setInterval(() => {
  const now = Date.now();
  if (now - pubSec >= 1000) { pubSec = now; pubMerge(); }
  for (const r of rooms.values()) {
    if (r.pub && !r.match && r.startAt && now >= r.startAt && r.players.length >= PUB_MIN) { r.startAt = 0; startMatch(r); }
    tick(r);
  }
}, 1000 / 60);
server.listen(PORT, () => console.log('SCORZ server on http://localhost:' + PORT + '  (WebSocket: ws://localhost:' + PORT + '/ws)'));
