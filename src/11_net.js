/* =====================================================================
   Net: playing online with friends. The server runs the match (same
   code as offline); this side sends your controls 30 times a second
   and draws the match from the server's snapshots, a little behind
   real time so movement stays smooth. Rooms have a 4-letter code and
   an invite link. The offline game never needs any of this.
   ===================================================================== */
const NET_STATES = ['free', 'dash', 'slide', 'dive', 'down', 'stun', 'frozen', 'celebrate', 'kickoff', 'hold', 'windup', 'awaken', 'emote'];
const NET_KICKS = [null, 'backheel', 'rabona', 'outside', 'nolook', 'throw', 'strike'];
const NET_MODES = [['quick', 'QUICK'], ['chaos', 'CHAOS'], ['bomb', 'BOMB BALL'], ['tiny', 'TINY GOALS'], ['heist', 'OMEGA CORES'], ['mega', 'MEGA GOAL'], ['koth', 'KING OF THE HILL'], ['volleys', 'VOLLEYS ONLY'], ['duel', '1V1 DUEL'], ['golden', 'GOLDEN GOAL'], ['nokeep', 'NO KEEPERS'], ['turbo', 'TURBO'], ['moon', 'MOON BALL'], ['hot', 'HOT BALL'], ['power', 'POWER BALL']];
const NET_FLY = 2.4; // online: the camera flight at the start of a match (inside the server's first kickoff wait, so nobody loses play time)
const NET_DELAY = 0.12; // the least the picture runs behind the server (more on a jittery connection: Net.delay)
const NET_COAST = 0.1; // a late snapshot: everything keeps moving the way it was going for up to this long instead of freezing
const CHAT_SHOW = [['all', 'ALL'], ['quick', 'QUICK'], ['off', 'OFF']];

/** the match as this screen knows it: models moved by snapshots, with what the HUD needs */
class NetMatch {
  constructor(msg, myId) {
    this.mode = msg.mode; this.cfg = MODES[msg.mode] || MODES.quick; this.size = msg.size; this.tier = 0; this.online = true;
    this.scene = World.scene; this.time = 0; this.clock = MATCH_LEN; this.golden = false; this.goldenClock = 0;
    this.phase = 'kickoff'; this.phaseT = 0; this.score = [0, 0]; this.players = []; this.teams = [[], []]; this.items = [];
    this.aim = V3(0, 1, F.L); this.camYaw = 0; this.aimOnTarget = false; this.human = null; this.result = null;
    this.feats = { curler: 0, volley: 0, longShot: 0, ankles: 0, trailed: false };
    this.ball = new Ball(this);
    msg.roster.forEach((r, i) => {
      const p = new Player(this, { team: r.team, role: r.role, human: !!r.id, style: r.style, flow: r.flow, look: (msg.looks && msg.looks[i]) || {}, skin: r.skin, number: r.number, name: r.id === myId ? 'YOU' : r.name });
      p.netId = r.id; p.rp = r.rp || 0;
      this.players.push(p); this.teams[r.team].push(p);
      if (r.id === myId) this.human = p;
    });
    for (const p of this.players) if (p.isHuman && p !== this.human) p.isHuman = false; // only you are "you" on this screen
    if (this.cfg.hill) this.buildHill();
    World.setGoal(this.cfg.goalW, this.cfg.goalH); // MEGA GOAL
    if (this.cfg.heist) { this.heist = { v: [HEIST_START.slice(), HEIST_START.slice()], jack: 0 }; this.vaultView = new VaultView(this); } // OMEGA CORES: the cores come with the snapshots
    if (this.cfg.chaos) this.chaos = { on: null }; // CHAOS: the twist comes with the snapshots (tw)
    if (this.cfg.bomb) this.bomb = { t: BOMB_FUSE }; // BOMB BALL: the fuse too (bm)
    if (this.cfg.hot) this.hot = { t: 0 }; // HOT BALL: the heat too (ht)
    if (this.cfg.power) this.power = { t: 0, on: false }; // POWER BALL: gold or not, and the time (pw)
  }
  twist() { return this.chaos && this.chaos.on ? CHAOS_TWISTS[this.chaos.on] : null; }
  /** a friend joined mid-match and took over player i (a bot): build that player again in their style and look */
  swap(i, r, myId) {
    const old = this.players[i]; if (!old || !r) return;
    const p = new Player(this, { team: r.team, role: r.role, human: false, style: STYLES[r.style] ? r.style : 'ROOKIE', flow: r.flow, look: r.look || {}, skin: r.skin, number: r.number, name: r.id === myId ? 'YOU' : r.name });
    p.netId = r.id; p.rp = r.rp || 0;
    p.pos.copy(old.pos); p.vel.copy(old.vel); p.yaw = old.yaw;
    old.dispose();
    this.players[i] = p;
    const T = this.teams[old.team], k = T.indexOf(old); if (k >= 0) T[k] = p;
    if (this.ball.owner === old) this.ball.owner = p;
  }
  dispose() {
    World.setGoal();
    if (this.vaultView) this.vaultView.dispose();
    for (const p of this.players) p.dispose();
    this.ball.dispose();
    if (this.hill) { this.scene.remove(this.hill.mesh); this.hill.mesh.children.forEach((c) => { c.geometry.dispose(); c.material.dispose(); }); }
  }
}
for (const k of ['dir', 'oppGoalZ', 'ownGoalZ', 'prog', 'buildHill']) NetMatch.prototype[k] = Match.prototype[k];

const APP_SITE = 'https://scorz.onrender.com/'; // invite links from the Android app point here
const APP_RELEASE = 'https://api.github.com/repos/Sreejilal/ego-blocks/releases/tags/android', APP_APK = 'https://github.com/Sreejilal/ego-blocks/releases/download/android/SCORZ.apk'; // the newest app build (UI.appUpdate)
const Net = {
  ws: null, id: null, room: null, nm: null, url: '', status: '', snaps: [], rt: 0, sendT: 0, pend: {}, paused: false, joinCode: null, lastBall: null,
  muted: new Set(), reported: new Set(), log: [], logCode: null, chatOpen: false,
  who: null, inv: null, invT: null, pendingInvite: null, retryT: null, retryWait: 10000,
  tpl() {
    return `<section id="scr-online" class="screen sub-screen" hidden>
      <div class="sub-wrap">
        <div class="sub-head"><h2>PLAY ONLINE</h2><button class="btn small" id="on-back" type="button">BACK</button></div>
        <div class="panel on-box" id="on-start">
          <label class="label" for="on-name">YOUR NAME</label>
          <input class="on-in" id="on-name" maxlength="12" autocomplete="off" spellcheck="false">
          <button class="btn blue" id="on-random" type="button">RANDOM MATCH <span class="sub">PLAY WITH ANYONE ONLINE</span></button>
          <button class="btn" id="on-create" type="button">CREATE A ROOM <span class="sub">GET A CODE FOR FRIENDS</span></button>
          <div class="on-row"><input class="on-in code" id="on-code" maxlength="4" placeholder="CODE" autocomplete="off" spellcheck="false"><button class="btn" id="on-join" type="button">JOIN</button></div>
          <p class="on-status" id="on-status"></p>
          <p class="label on-privacy">TO PLAY ONLINE, YOUR NAME AND YOUR CONTROLS GO TO THE SCORZ SERVER. IT ONLY USES THEM TO RUN THE MATCH.</p>
          <details class="on-adv"><summary class="label">SERVER ADDRESS</summary><div class="on-row"><input class="on-in" id="on-server" autocomplete="off" spellcheck="false"><button class="btn small" id="on-server-save" type="button">SAVE</button></div></details>
        </div>
        <div class="on-split">
        <div class="panel on-box" id="on-room" hidden>
          <div class="on-pub" id="on-pub" hidden><b>RANDOM MATCH</b><span class="label" id="on-pub-t">FINDING PLAYERS...</span><button class="btn small" id="on-pubbots" type="button" hidden>PLAY BOTS WHILE YOU WAIT <span class="sub">WE TELL YOU WHEN SOMEONE JOINS</span></button></div>
          <div class="on-code"><span class="label">ROOM CODE</span><b id="on-room-code">----</b><button class="btn small" id="on-copy" type="button">COPY INVITE LINK</button></div>
          <div class="on-teams"><div class="on-team" id="on-t0"></div><div class="on-team" id="on-t1"></div></div>
          <button class="btn small" id="on-switch" type="button">SWITCH TEAM</button>
          <div class="on-host" id="on-host">
            <span class="label">MODE</span><div class="seg md-seg" id="on-mode">${NET_MODES.map(([k, n]) => `<button type="button" data-m="${k}" style="--mc:${MODE_ART[k].hex}"><img class="px" alt="" src="${modeIcon(k)}">${n}</button>`).join('')}</div>
            <span class="label">TEAM SIZE</span><div class="seg" id="on-size">${[3, 4, 5].map((n) => `<button type="button" data-s="${n}">${n}V${n}</button>`).join('')}</div>
            <span class="label">BOTS</span><div class="seg" id="on-bots"><button type="button" data-b="fill">FILL</button><button type="button" data-b="keepers">KEEPERS ONLY</button><button type="button" data-b="none">NONE</button></div>
            <button class="btn blue" id="on-go" type="button">START MATCH <span class="sub" id="on-go-sub">BOTS FILL EMPTY SPOTS</span></button>
          </div>
          <p class="on-status" id="on-wait"></p>
          <button class="btn ghost" id="on-leave" type="button">LEAVE ROOM</button>
        </div>
        <div class="panel on-box on-chat" id="on-chat" hidden>
          <div class="cp-head"><span class="label">CHAT</span><div class="seg" id="on-chatset">${CHAT_SHOW.map(([v, n]) => `<button type="button" data-v="${v}">${n}</button>`).join('')}</div></div>
          <div class="chat-log" id="on-log" aria-live="polite"></div>
          <div class="chat-quick" id="on-quick">${this.quickBtns()}</div>
          <div class="on-row chat-type"><input class="on-in" id="on-say" maxlength="80" placeholder="TYPE A MESSAGE" autocomplete="off" spellcheck="false"><button class="btn small" id="on-send" type="button">SEND</button></div>
          <p class="label chat-guest">SIGN IN ON THE PROFILE SCREEN TO TYPE MESSAGES. QUICK CHAT WORKS FOR EVERYONE.</p>
          <p class="on-status" id="on-chat-note"></p>
        </div>
        </div>
        <div class="panel on-box on-who" id="on-whobox">
          <div class="cp-head"><span class="label">PLAYERS ONLINE <b id="on-who-n"></b></span><button class="btn ghost" id="on-who-refresh" type="button">REFRESH</button></div>
          <div class="who-list" id="on-who"><p class="label">CONNECTING...</p></div>
          <div class="who-set">
            <span class="label">SHOW ME HERE</span><div class="seg" id="on-show"><button type="button" data-v="1">ON</button><button type="button" data-v="0">OFF</button></div>
            <span class="label">INVITES FROM</span><div class="seg" id="on-inv"><button type="button" data-v="all">EVERYONE</button><button type="button" data-v="friends">FRIENDS</button><button type="button" data-v="off">NOBODY</button></div>
          </div>
        </div>
      </div>
    </section>`;
  },
  init() {
    const d = Save.data;
    if (!d.name) { d.name = 'PLAYER' + randi(10, 99); Save.save(); }
    $('on-name').value = d.name;
    $('on-server').value = this.serverUrl();
    const click = (id, fn) => $(id).addEventListener('click', () => { Sfx.init(); Sfx.click(); fn(); });
    click('on-back', () => UI.show('lobby'));
    click('on-create', () => this.connect(() => this.send({ t: 'create' })));
    click('on-random', () => this.connect(() => this.send({ t: 'random' })));
    click('on-join', () => this.join($('on-code').value));
    $('on-code').addEventListener('keydown', (e) => { if (e.code === 'Enter') this.join($('on-code').value); });
    $('on-name').addEventListener('change', () => { d.name = this.cleanName($('on-name').value) || d.name; $('on-name').value = d.name; Save.save(); this.hello(); });
    click('on-server-save', () => { d.settings.server = $('on-server').value.trim(); Save.save(); this.close(); this.setStatus('SAVED. CREATE OR JOIN A ROOM.'); });
    click('on-copy', () => this.copyInvite());
    click('on-switch', () => { const me = this.room && this.room.players.find((p) => p.id === this.id); if (me) this.send({ t: 'team', team: 1 - me.team }); });
    click('on-go', () => this.send({ t: 'start' }));
    click('on-pubbots', () => Game.startMatch('quick')); // you stay in the random room: PLAYER FOUND pops up when someone joins
    click('on-leave', () => { this.send({ t: 'leave' }); this.room = null; this.renderRoom(); Portal.room(null); });
    // chat
    const quickClick = (el, close) => $(el).addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; Sfx.click(); this.quick(+b.dataset.q); if (close) this.closeChat(true); });
    quickClick('on-quick', false); quickClick('cp-quick', true);
    click('on-send', () => this.say('on-say'));
    $('on-say').addEventListener('keydown', (e) => { if (e.code === 'Enter') this.say('on-say'); });
    click('cp-send', () => { this.say('cp-say'); this.closeChat(true); });
    $('cp-say').addEventListener('keydown', (e) => {
      if (e.code === 'Enter') { e.preventDefault(); this.say('cp-say'); this.closeChat(true); }
      else if (e.code === 'Escape') { e.stopPropagation(); this.closeChat(false); }
    });
    click('cp-close', () => this.closeChat(true));
    $('on-chatset').addEventListener('click', (e) => { const v = e.target.dataset.v; if (v) { Sfx.click(); this.setChatShow(v); } });
    const people = (e) => {
      const m = e.target.closest('[data-mute]'), r = e.target.closest('[data-report]'), a = e.target.closest('[data-addf]');
      if (a) { Sfx.click(); a.disabled = true; a.textContent = 'ASKED'; this.send({ t: 'freq', id: a.dataset.addf }); }
      else if (m) { Sfx.click(); this.toggleMute(m.dataset.mute); }
      else if (r) { Sfx.click(); if (!r.dataset.armed) { r.dataset.armed = '1'; r.textContent = 'SURE?'; } else this.send({ t: 'report', id: r.dataset.report }); }
    };
    $('on-room').addEventListener('click', people); $('p-people').addEventListener('click', people);
    $('on-mode').addEventListener('click', (e) => { const m = e.target.closest('[data-m]'); if (m && this.room) { Sfx.click(); this.send({ t: 'settings', mode: m.dataset.m, size: this.room.size, bots: this.room.bots }); } });
    $('on-size').addEventListener('click', (e) => { const s = e.target.closest('[data-s]'); if (s && this.room) { Sfx.click(); this.send({ t: 'settings', mode: this.room.mode, size: +s.dataset.s, bots: this.room.bots }); } });
    $('on-bots').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b && this.room) { Sfx.click(); this.send({ t: 'settings', mode: this.room.mode, size: this.room.size, bots: b.dataset.b }); } });
    // an invite link opens straight into the room
    try { const q = new URLSearchParams(location.search); this.joinCode = q.get('room'); if (q.get('server')) this.urlOverride = q.get('server'); } catch (e) {}
    // players online and invites
    click('on-who-refresh', () => this.askWho());
    $('on-who').addEventListener('click', (e) => {
      const b = e.target.closest('[data-invite],[data-add],[data-join]'); if (!b) return;
      Sfx.click();
      if (b.dataset.invite) this.invite(b.dataset.invite);
      else if (b.dataset.join) this.join(b.dataset.join);
      else if (b.dataset.add) { b.disabled = true; b.textContent = 'ASKED'; this.send({ t: 'freq', id: b.dataset.add }); }
    });
    $('on-show').addEventListener('click', (e) => { const v = e.target.dataset.v; if (v == null) return; Sfx.click(); d.settings.showOnline = v === '1'; Save.save(); this.renderOnlineSet(); this.hello(); this.askWho(); });
    $('on-inv').addEventListener('click', (e) => { const v = e.target.dataset.v; if (!v) return; Sfx.click(); d.settings.invites = v; Save.save(); this.renderOnlineSet(); this.hello(); });
    click('ip-join', () => this.acceptInvite());
    click('ip-no', () => this.declineInvite());
    this.renderOnlineSet();
    setInterval(() => { if (UI.cur === 'online' && this.ws && this.ws.readyState === 1) this.askWho(); }, 5000);
    // stay connected while the game is open, so friends see you online and can invite you (not in automated tests)
    if (/^https?:$/.test(location.protocol) && !navigator.webdriver) setTimeout(() => this.presence(), 1500);
  },
  /** the quiet background connection: you show up in PLAYERS ONLINE and on friends' lists, and invites reach you */
  presence() {
    if (this.noServerHere()) return;
    this.wantPresence = true;
    this.connect(() => {});
  },
  /** what you are doing, for PLAYERS ONLINE: in the menus or in a match against bots (rooms the server knows itself) */
  where(w) { this.send({ t: 'where', w }); },
  askWho() { if (this.ws && this.ws.readyState === 1) this.send({ t: 'who' }); else this.renderWho(); },
  renderOnlineSet() {
    const st = Save.data.settings;
    $('on-show').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.v === '1') === st.showOnline));
    $('on-inv').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.invites));
  },
  /** the list: friends first. INVITE asks them into your room (it makes one if you have none), ADD asks to be
      friends (both signed in), JOIN walks into a friend's room */
  renderWho() {
    const el = $('on-who'); if (!el) return;
    const W = this.who, on = this.ws && this.ws.readyState === 1;
    $('on-who-n').textContent = on && W ? String(W.n) : '';
    if (!on) { el.innerHTML = `<p class="label">${this.ws ? 'CONNECTING...' : 'NOT CONNECTED. CREATE OR JOIN A ROOM TO GO ONLINE.'}</p>`; return; }
    if (!W) { el.innerHTML = '<p class="label">LOOKING...</p>'; return; }
    if (!W.list.length) { el.innerHTML = '<p class="label">NOBODY ELSE IS ONLINE RIGHT NOW. SEND A FRIEND THE INVITE LINK.</p>'; return; }
    const what = { menu: 'IN THE MENUS', match: 'PLAYING BOTS', room: 'IN A ROOM', playing: 'IN AN ONLINE MATCH' };
    const canAdd = true; // device friends: no account needed
    el.innerHTML = W.list.map((p) => `<div class="fr-row who-row${p.friend ? ' friend' : ''}"><b>${esc(p.name)}</b>${p.friend ? '<span class="label gold">FRIEND</span>' : ''}<span class="label ${p.st === 'menu' ? 'on' : ''}">${p.mine ? 'IN YOUR ROOM' : what[p.st] || ''}</span>
      ${p.inv ? `<button class="btn small blue" type="button" data-invite="${esc(p.id)}">INVITE</button>` : ''}${p.friend && p.room && !p.mine ? `<button class="btn small" type="button" data-join="${esc(p.room)}">JOIN</button>` : ''}${canAdd && p.fr && !p.friend ? `<button class="btn small" type="button" data-add="${esc(p.id)}">ADD FRIEND</button>` : ''}</div>`).join('');
  },
  invite(id) {
    if (this.room) { this.send({ t: 'invite', id }); return; }
    this.pendingInvite = id; // no room yet: make one, then invite
    this.connect(() => this.send({ t: 'create' }));
  },
  /* ---------- an invite for you ---------- */
  invitePopTpl() {
    return `<div id="invite-pop" class="panel" hidden role="dialog" aria-labelledby="ip-text">
      <span class="label" id="ip-kind">INVITE</span><p class="ip-text" id="ip-text"></p><p class="label" id="ip-sub"></p>
      <div class="row"><button class="btn small blue" id="ip-join" type="button">JOIN <span class="key">J</span></button><button class="btn small" id="ip-no" type="button">NO THANKS <span class="key">N</span></button></div>
      <p class="label" id="ip-pad">CONTROLLER: A JOINS, B SAYS NO (IN THE MENUS OR THE PAUSE MENU)</p>
    </div>`;
  },
  gotInvite(m) {
    if (Save.data.settings.invites === 'off') return;
    const mode = (NET_MODES.find(([k]) => k === m.mode) || [0, 'QUICK'])[1];
    this.showPop(Object.assign({ kind: 'invite' }, m), 'INVITE', m.from + (m.friend ? ' (FRIEND)' : '') + ' INVITED YOU TO PLAY',
      mode + ' · ' + m.n + (m.n === 1 ? ' PLAYER' : ' PLAYERS') + ' IN THE ROOM' + (Game.playing() ? ' · YOU CAN SAY YES MID-MATCH' : ''), 'JOIN', 'NO THANKS');
  },
  /** ADD FRIEND from someone online */
  gotFriendAsk(m) {
    if (Save.data.settings.invites === 'off') return;
    this.showPop({ kind: 'friend', id: m.id }, 'FRIEND REQUEST', m.from + ' WANTS TO BE FRIENDS', 'FRIENDS SEE WHEN YOU ARE ONLINE AND CAN INVITE YOU', 'YES', 'NO THANKS');
  },
  /** a friend you invited is in your room while you are somewhere else */
  arrived(name, pub) {
    const bots = Game.state === 'match' || Game.state === 'paused';
    if (pub) { this.showPop({ kind: 'arrived', pub: true }, 'PLAYER FOUND', name + ' JOINED YOUR RANDOM MATCH', bots ? 'IT STARTS IN A FEW SECONDS. GO NOW? THIS MATCH AGAINST BOTS ENDS (NO REWARDS)' : 'IT STARTS IN A FEW SECONDS', 'GO', 'NOT NOW'); return; }
    this.showPop({ kind: 'arrived' }, 'YOUR ROOM', name + ' IS IN YOUR ROOM', bots ? 'GO NOW? THIS MATCH AGAINST BOTS ENDS (NO REWARDS)' : 'GO TO YOUR ROOM TO PLAY TOGETHER', 'GO', 'LATER');
  },
  showPop(inv, kind, text, sub, yes, no) {
    this.inv = inv;
    $('ip-kind').textContent = kind; $('ip-text').textContent = text; $('ip-sub').textContent = sub;
    $('ip-join').innerHTML = yes + ' <span class="key">J</span>'; $('ip-no').innerHTML = no + ' <span class="key">N</span>';
    $('invite-pop').hidden = false;
    Sfx.coin();
    clearTimeout(this.invT); this.invT = setTimeout(() => this.hideInvite(), 30000); // it goes away by itself
  },
  hideInvite() { clearTimeout(this.invT); this.inv = null; const el = $('invite-pop'); if (el) el.hidden = true; },
  acceptInvite() {
    const m = this.inv; if (!m) return;
    this.hideInvite();
    if (m.kind === 'friend') { this.send({ t: 'freq-yes', id: m.id }); return; }
    if (m.kind === 'arrived') { if (Game.match && Game.state !== 'online') Game.toLobby(); this.open(); return; } // your room is still there
    if (Game.state === 'online') { this.send({ t: 'leave' }); this.room = null; this.paused = false; Game.toLobby(); }
    else if (Game.match) Game.toLobby(); // your match against bots ends (no rewards)
    this.open(); this.join(m.code);
  },
  declineInvite() {
    const m = this.inv; if (!m) return;
    if (m.kind === 'friend') this.send({ t: 'freq-no', id: m.id });
    else if (m.kind === 'arrived' && m.pub) { this.send({ t: 'leave' }); this.room = null; this.renderRoom(); Portal.room(null); } // NOT NOW: out of the random queue
    else if (m.kind !== 'arrived') this.send({ t: 'invite-no', id: m.id });
    this.hideInvite();
  },
  /** every frame: J joins and N says no on a keyboard; on a controller A and B do, when you are not playing */
  inviteKeys() {
    if (!this.inv) return;
    const E = Input.edges, a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
    const playing = Game.state === 'match' || (Game.state === 'online' && !this.paused);
    if (E.has('KeyJ')) { E.delete('KeyJ'); this.acceptInvite(); }
    else if (E.has('KeyN')) { E.delete('KeyN'); this.declineInvite(); }
    else if (!playing && E.has('PadA')) { E.delete('PadA'); this.acceptInvite(); }
    else if (!playing && E.has('PadB')) { E.delete('PadB'); this.declineInvite(); }
  },
  /** where the server is: your saved address, the invite link's, or the server that sent you this page */
  serverUrl() {
    const s = (!BUILD.portal && Save.data.settings && Save.data.settings.server) || this.urlOverride;
    if (s) return s;
    const here = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
    if (this.servedByServer()) return here; // the server sent this page: play on that server
    if (BUILD.server) return BUILD.server; // GitHub Pages, CrazyGames, a file: the server built in
    if (location.protocol === 'file:' || !location.host) return 'ws://localhost:8787/ws';
    return here;
  },
  /** this page came from a SCORZ server itself: on this computer, the home network or Render. A Render static site
      (scorz.onrender.com: only the page, no server) is not the built-in server's address, so it plays on that one */
  servedByServer() {
    const h = location.hostname;
    const render = /\.onrender\.com$/.test(h) && (!BUILD.server || BUILD.server.indexOf('//' + location.host + '/') > 0);
    if (BUILD.portal === 'app') return false; // the Android app's own page lives at https://localhost: that is not a server
    return /^https?:$/.test(location.protocol) && (h === 'localhost' || h === '127.0.0.1' || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(h) || render);
  },
  /** the game on GitHub Pages with no server built in (SCORZ_SERVER): there is nothing there to connect to */
  noServerHere() { return !BUILD.server && !this.urlOverride && !(Save.data.settings && Save.data.settings.server) && /\.github\.io$/.test(location.hostname); },
  /** what to say when the server cannot be reached: opened as a file, nothing is running yet */
  noServerText() { return location.protocol === 'file:' && /localhost/.test(this.url || '') ? 'NO SERVER IS RUNNING. IN THE VS CODE TERMINAL TYPE NPM RUN SERVER, THEN OPEN LOCALHOST:8787' : 'CANNOT REACH THE SCORZ SERVER RIGHT NOW. TRY AGAIN IN A LITTLE WHILE.'; },
  cleanName(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 12); },
  setStatus(t) { this.status = t; const el = $('on-status'); if (el) el.textContent = t; },
  open() { Touch.autoFs(); Touch.hideTip(); UI.show('online'); this.renderRoom(); this.renderWho(); if (!navigator.webdriver && !this.noServerHere()) this.connect(() => this.askWho()); if (this.joinCode) { const c = this.joinCode; this.joinCode = null; $('on-code').value = c; this.join(c); } },
  join(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (code.length !== 4) { this.setStatus('A ROOM CODE IS 4 LETTERS OR NUMBERS'); return; } this.connect(() => this.send({ t: 'join', code })); },
  /* ---------- the connection ---------- */
  connect(then) {
    if (this.ws && this.ws.readyState === 1) { then(); return; }
    if ((this.ws && this.ws.readyState === 0) || this.waking) { this.onOpen = then; return; }
    this.url = this.serverUrl();
    if (this.noServerHere()) { this.setStatus('PLAYING WITH FRIENDS IS NOT SWITCHED ON FOR THIS WEBSITE YET. IT NEEDS THE ONLINE SERVER.'); return; }
    this.setStatus('CONNECTING...');
    // a free online server goes to sleep when nobody plays: wake it with a normal visit first (it can take a minute)
    if (/^wss:/.test(this.url) && !/localhost|127\.0\.0\.1/.test(this.url) && !this.awake) {
      this.waking = true; this.onOpen = then;
      const slow = setTimeout(() => this.setStatus('WAKING THE SERVER UP. THIS CAN TAKE UP TO A MINUTE...'), 2500);
      const done = () => { clearTimeout(slow); this.waking = false; this.awake = true; const f = this.onOpen; this.onOpen = null; this.connect(f || (() => {})); };
      fetch(this.url.replace(/^wss:/, 'https:').replace(/\/ws$/, '/health'), { mode: 'no-cors', cache: 'no-store' }).then(done, done);
      return;
    }
    let ws;
    try { ws = new WebSocket(this.url); } catch (e) { this.setStatus('THAT SERVER ADDRESS DOES NOT WORK'); return; }
    this.ws = ws; this.onOpen = then;
    ws.onopen = () => { this.setStatus('CONNECTED'); this.retryWait = 10000; this.hello(); Portal.authServer(); this.askWho(); const f = this.onOpen; this.onOpen = null; if (f) f(); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } this.onMessage(m); };
    ws.onclose = () => {
      const wasPlaying = Game.state === 'online';
      this.awake = false; // it may have gone back to sleep
      this.ws = null; this.room = null; Portal.room(null);
      if (wasPlaying) { Game.toLobby(); UI.show('online'); }
      this.renderRoom(); this.who = null; this.renderWho();
      this.setStatus(wasPlaying ? 'LOST THE CONNECTION TO THE SERVER' : this.noServerText());
      if (this.wantPresence) { clearTimeout(this.retryT); this.retryT = setTimeout(() => this.connect(() => {}), this.retryWait); this.retryWait = Math.min(300000, this.retryWait * 2); }
    };
  },
  close() { if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch (e) {} } this.ws = null; this.room = null; this.renderRoom(); },
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  hello() {
    const d = Save.data;
    this.send({ t: 'hello', name: d.name, style: d.style, flow: d.flow, look: d.look, club: d.club, tone: d.tone, rp: d.rp, token: Account.token,
      hide: !d.settings.showOnline, inv: d.settings.invites, where: Game.match ? 'match' : 'menu', fid: d.fid, fr: d.friends.map((f) => f.f) });
  },
  onMessage(m) {
    switch (m.t) {
      case 'welcome': this.id = m.id; break;
      case 'cgauth': this.cgOk = !!m.ok; break; // the server checked your CrazyGames sign-in: a tick next to your name in rooms
      case 'room': {
        const was = this.room, before = was && was.code === m.code ? was.players.map((p) => p.id) : null;
        this.room = m; this.renderRoom(); if (this.paused) this.renderPeople(); Portal.room(m);
        if (this.pendingInvite) { this.send({ t: 'invite', id: this.pendingInvite }); this.pendingInvite = null; }
        if (Friends.afterRoom) { const f = Friends.afterRoom; Friends.afterRoom = null; f(); }
        // someone you invited arrived while you were somewhere else (a match against bots, the menus): GO TO ROOM?
        const fresh = before ? m.players.filter((p) => p.id !== this.id && !before.includes(p.id)) : [];
        const found = m.pub && was && was.pub && was.need > 0 && !m.need && m.state !== 'match'; // a random room you waited in alone: someone came
        const away = UI.cur !== 'online' && Game.state !== 'online';
        if (found && away) { const o = m.players.find((p) => p.id !== this.id); this.arrived(o ? o.name : 'A PLAYER', true); }
        else if (found) Sfx.coin();
        else if (fresh.length && away && !m.pub) this.arrived(fresh[0].name);
        Friends.place();
        break;
      }
      case 'who': this.who = m; this.renderWho(); Friends.place(); break;
      case 'invite': this.gotInvite(m); break;
      case 'friends': Friends.got(m); break;
      case 'freq': this.gotFriendAsk(m); break;
      case 'fadd': Friends.add(m.f, m.name); break;
      case 'swap': if (this.nm) this.nm.swap(m.i, m.r, this.id); break;
      case 'chat': this.addChat(m); break;
      case 'chat-note': this.note(m.text); Sfx.deny(); break;
      case 'info': this.note(m.text); break; // good news from the server (the room grew), no buzz
      case 'reported': this.reported.add(m.id); this.mute(m.id, true); this.note('REPORTED. THANKS. THEY ARE MUTED FOR YOU.'); break;
      case 'error': this.setStatus(m.text); $('on-wait').textContent = m.text; Sfx.deny(); break;
      case 'left': this.room = null; this.renderRoom(); Portal.room(null); break;
      case 'start': this.start(m); break;
      case 'snap': this.onSnap(m); break;
      case 'stats': if (this.nm) m.st.forEach((s, i) => { const p = this.nm.players[i]; if (p) Object.assign(p.stats, { goals: s[0], assists: s[1], shots: s[2], tackles: s[3], saves: s[4] }); }); break;
      case 'end': this.end(m); break;
    }
  },
  /* ---------- the room screen ---------- */
  renderRoom() {
    const R = this.room;
    $('on-start').hidden = !!R; $('on-room').hidden = !R; $('on-chat').hidden = !R || !Portal.chatAllowed();
    if (!R) { this.pubSince = 0; return; }
    if (R.code !== this.logCode) { this.logCode = R.code; this.log = []; $('on-chat-note').textContent = ''; this.renderLog(); }
    this.renderChatUI();
    const host = R.host === this.id;
    $('on-room-code').textContent = R.code;
    for (const t of [0, 1]) {
      const list = R.players.filter((p) => p.team === t);
      $('on-t' + t).innerHTML = `<span class="label">${t === 0 ? 'HOME' : 'AWAY'} · ${list.length} / ${R.size - 1}</span>` + list.map((p) => `<div class="on-p ${p.id === this.id ? 'me' : ''}">${esc(p.name)}${p.v ? ' <i class="on-v" title="Signed in to CrazyGames">&#10003;</i>' : ''}${p.id === R.host ? ' <span class="chip">HOST</span>' : ''}${p.id === this.id ? ' <span class="chip">YOU</span>' : this.acts(p)}</div>`).join('') + '<div class="on-p bot">+ BOTS</div>';
    }
    $('on-host').hidden = !host;
    $('on-mode').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === R.mode));
    $('on-size').querySelectorAll('button').forEach((b) => { b.setAttribute('aria-pressed', +b.dataset.s === R.size); b.disabled = R.mode === 'duel'; });
    const bots = R.bots || 'fill';
    $('on-bots').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.b === bots));
    $('on-go-sub').textContent = bots === 'fill' ? 'BOTS FILL EMPTY SPOTS' : bots === 'keepers' ? 'JUST YOU AND YOUR FRIENDS, WITH COMPUTER KEEPERS' : 'JUST YOU AND YOUR FRIENDS, NO KEEPERS';
    $('on-wait').textContent = R.state === 'match' ? 'A MATCH IS ON. YOU PLAY IN THE NEXT ONE.' : host ? 'SHARE THE CODE, THEN PRESS START.' : R.pub ? '' : 'WAITING FOR THE HOST TO START.';
    // a random match: no host, the server starts it; count down to the kickoff
    $('on-pub').hidden = !R.pub;
    clearInterval(this.pubT); this.pubT = null;
    const wait = !!(R.pub && R.need > 0 && R.state !== 'match'); // alone in a random room: it waits for a real player (owner, Dec 2026)
    if (!wait) this.pubSince = 0; else if (!this.pubSince) this.pubSince = performance.now();
    $('on-pubbots').hidden = !wait;
    if (R.pub) {
      this.pubAt = R.startIn != null ? performance.now() + R.startIn : null;
      const tick = () => {
        const left = this.pubAt == null ? null : Math.max(0, Math.ceil((this.pubAt - performance.now()) / 1000)), n = R.players.length;
        const mode = (NET_MODES.find((x) => x[0] === R.mode) || NET_MODES[0])[1]; // a random room plays a different mode each match
        const w = Math.floor((performance.now() - this.pubSince) / 1000), clock = Math.floor(w / 60) + ':' + String(w % 60).padStart(2, '0');
        $('on-pub-t').textContent = R.state === 'match' ? 'A MATCH IS ON' : wait ? 'WAITING FOR ANOTHER PLAYER' + '.'.repeat(1 + w % 3) + ' ' + clock + ' · NEXT: ' + mode
          : 'NEXT: ' + mode + ' · ' + (left ? 'STARTS IN ' + left : 'STARTING...') + ' · ' + n + ' PLAYERS · BOTS FILL THE EMPTY SPOTS';
      };
      tick(); if (R.state !== 'match') this.pubT = setInterval(() => { if (this.room !== R) { clearInterval(this.pubT); this.pubT = null; return; } tick(); }, 250);
    }
    // a big rank gap between the teams: say so before the match
    const tiers = [0, 1].map((t) => R.players.filter((p) => p.team === t).map((p) => tierOf(p.rp || 0)));
    if (tiers[0].length && tiers[1].length && Math.abs(Math.max(...tiers[0]) - Math.max(...tiers[1])) >= 2) $('on-wait').textContent += ' BIG RANK GAP: THE HIGHER TEAM GETS NO REWARDS FOR A WIN OR DRAW.';
  },
  inviteLink() {
    if (Portal.on) return Portal.inviteLink(this.room ? this.room.code : '');
    if (BUILD.portal === 'app') return APP_SITE + '?room=' + (this.room ? this.room.code : ''); // friends open the website (or their own app and type the code)
    const base = location.origin && location.origin !== 'null' ? location.origin + location.pathname : '';
    const sameHost = this.url === (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
    return base + '?room=' + (this.room ? this.room.code : '') + (sameHost ? '' : '&server=' + encodeURIComponent(this.url));
  },
  copyInvite() {
    Promise.resolve(this.inviteLink()).then((link) => { // on CrazyGames the link can come as a promise
      const done = () => { $('on-wait').textContent = 'INVITE LINK COPIED. SEND IT TO A FRIEND.'; };
      try { navigator.clipboard.writeText(link).then(done, () => { $('on-wait').textContent = link; }); } catch (e) { $('on-wait').textContent = link; }
    });
  },
  /* ---------- chat ---------- */
  quickBtns() { return QUICK_CHAT.map((t, i) => `<button class="btn small" type="button" data-q="${i}">${i < 4 ? `<span class="key">${i + 1}</span> ` : ''}${t}</button>`).join(''); },
  chatPopTpl() {
    return `<div id="chat-pop" class="panel" hidden>
      <div class="cp-head"><span class="label">QUICK CHAT</span><button class="btn ghost" id="cp-close" type="button">CLOSE</button></div>
      <div class="chat-quick" id="cp-quick">${this.quickBtns()}</div>
      <div class="on-row chat-type"><input class="on-in" id="cp-say" maxlength="80" placeholder="TYPE, THEN ENTER" autocomplete="off" spellcheck="false"><button class="btn small" id="cp-send" type="button">SEND</button></div>
      <p class="label chat-guest">SIGN IN ON THE PROFILE SCREEN TO TYPE MESSAGES</p>
    </div>`;
  },
  quick(i) { this.send({ t: 'chat', q: i }); },
  say(id) { const el = $(id), text = el.value.trim(); el.value = ''; if (text) this.send({ t: 'chat', text: text.slice(0, 80) }); },
  /** a line from the server; muted players and the chat setting decide what you see */
  addChat(m) {
    if (!Portal.chatAllowed()) return;
    const show = Save.data.settings.chat;
    if (this.muted.has(m.id) || show === 'off' || (show === 'quick' && m.q < 0)) return;
    this.log.push(m); if (this.log.length > 40) this.log.shift();
    this.renderLog();
    if (Game.state === 'online') { this.feed(m); if (m.id !== this.id) Sfx.click(); }
  },
  line(m) {
    const d = document.createElement('div');
    d.className = 'cl' + (m.sys ? ' sys' : m.q >= 0 ? ' q' : '');
    if (m.sys) { d.textContent = m.text; return d; }
    const b = document.createElement('b'); b.className = 't' + m.team; b.textContent = m.name;
    d.append(b, ' ' + m.text);
    return d;
  },
  renderLog() {
    const el = $('on-log'); if (!el) return;
    if (Save.data.settings.chat === 'off') { el.replaceChildren(this.line({ sys: true, text: 'CHAT IS OFF. PICK ALL OR QUICK TO SEE IT.' })); return; }
    el.replaceChildren(...this.log.map((m) => this.line(m)));
    el.scrollTop = el.scrollHeight;
  },
  /** chat lines in the corner of the match screen, gone after 7 seconds */
  feed(m) {
    const wrap = $('chatfeed');
    while (wrap.children.length >= 5) wrap.removeChild(wrap.firstChild);
    const d = this.line(m); wrap.appendChild(d);
    setTimeout(() => d.remove(), 7000);
  },
  note(text) { if (Game.state === 'online') this.feed({ sys: true, text }); else $('on-chat-note').textContent = text; },
  setChatShow(v) { if (!CHAT_SHOW.some(([k]) => k === v)) return; Save.data.settings.chat = v; Save.save(); this.renderChatUI(); this.renderLog(); },
  renderChatUI() {
    const signed = !!Account.token;
    document.querySelectorAll('.chat-type').forEach((el) => { el.hidden = !signed; });
    document.querySelectorAll('.chat-guest').forEach((el) => { el.hidden = signed; if (Portal.on) el.textContent = 'QUICK CHAT WORKS FOR EVERYONE. TYPED CHAT IS OFF HERE.'; });
    $('on-chatset').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === Save.data.settings.chat));
  },
  /** MUTE / REPORT next to everyone else in the room and in the match menu */
  acts(p) {
    return `<span class="on-acts">${Friends.isFriendId(p.id) ? '<span class="label gold">FRIEND</span>' : `<button class="btn ghost tiny" type="button" data-addf="${esc(p.id)}">ADD FRIEND</button>`}<button class="btn ghost tiny" type="button" data-mute="${esc(p.id)}">${this.muted.has(p.id) ? 'UNMUTE' : 'MUTE'}</button>`
      + (this.reported.has(p.id) ? '<span class="label">REPORTED</span>' : `<button class="btn ghost tiny" type="button" data-report="${esc(p.id)}">REPORT</button>`) + '</span>';
  },
  mute(id, on) {
    if (on) { this.muted.add(id); this.log = this.log.filter((m) => m.id !== id); } else this.muted.delete(id);
    this.renderLog(); this.renderRoom(); this.renderPeople();
  },
  toggleMute(id) { this.mute(id, !this.muted.has(id)); },
  renderPeople() {
    const el = $('p-people'), R = this.room, on = Game.state === 'online' && !!R;
    el.hidden = !on; if (!on) return;
    const others = R.players.filter((p) => p.id !== this.id);
    el.innerHTML = '<span class="label">PLAYERS</span>' + (others.length ? others.map((p) => `<div class="on-p">${esc(p.name)}${this.acts(p)}</div>`).join('') : '<p class="label">ONLY YOU AND BOTS</p>');
  },
  typing() { const a = document.activeElement; return !!(a && a.id === 'cp-say'); },
  openChat() {
    if (this.chatOpen || Game.state !== 'online' || !Portal.chatAllowed()) return;
    this.chatOpen = true; this.renderChatUI();
    $('chat-pop').hidden = false;
    Input.down.clear(); Input.releaseLock();
    if (Account.token && !Touch.on) setTimeout(() => $('cp-say').focus(), 0);
  },
  closeChat(relock) {
    if (!this.chatOpen) return;
    this.chatOpen = false; $('chat-pop').hidden = true;
    if (this.typing()) document.activeElement.blur();
    if (relock && Game.state === 'online' && !this.paused) Input.requestLock();
  },
  /** in a match: 1 to 4 (or VIEW + D-pad) send a phrase, T opens the chat box */
  chatKeys() {
    if (!Portal.chatAllowed() || UI.emoteOpen) return; // the emote wheel uses 1 to 6
    const E = Input.edges;
    for (let i = 0; i < 4; i++) if (E.has('Digit' + (i + 1)) || E.has('Numpad' + (i + 1))) this.quick(i);
    if (Input.padHeld(PAD.BACK)) ['PadUp', 'PadRight', 'PadDown', 'PadLeft'].forEach((k, i) => { if (E.has(k)) this.quick(i); });
    if (E.has('KeyT')) this.openChat();
  },
  /* ---------- the match ---------- */
  start(msg) {
    if (Game.match) { Game.match.dispose(); Game.match = null; }
    Replay.stop(); Reveal.stop(); Showcase.hide(); UI.hideOverlays(); TimeCtl.reset(); FX.clear();
    [TEAM[0], TEAM[1]] = matchSides(msg.home, msg.away);
    World.paintCrowd(TEAM[0], TEAM[1]); World.setTier(2); World.setSun(SUN_MATCH);
    applyBallLook(); // your own ball, on your screen
    const nm = this.nm = new NetMatch(msg, this.id);
    Game.match = nm; Game.lastMode = 'online'; Game.ended = false;
    this.snaps = []; this.rt = -1; this.delay = NET_DELAY; this.jit = 0; this.offMin = null; this.lastNow = 0; this.pend = {}; this.paused = false; this.lastBall = null; this.lastPhase = '';
    const me = nm.human;
    Cam.reset(me && me.team === 1 ? Math.PI : 0);
    Game.state = 'online';
    UI.show('hud'); UI.buildHud(nm); $('chatfeed').replaceChildren(); this.idleWarn(null);
    Sfx.init(); Sfx.setCrowd(0.55);
    Input.consumeEdges(); Input.requestLock();
    // the start of a match: the camera flies in over the stadium while both teams wait for the kickoff (not when you jump in mid-match)
    this.intro = !msg.live && me && Game.introOn('online') ? { t: 0, yaw: me.team === 1 ? Math.PI : 0, fly: Math.min(NET_FLY, 2.5 / (nm.cfg.speed || 1) - 0.1) } : null; // Turbo's kickoff comes sooner
    if (this.intro) { document.body.classList.add('intro'); UI.showIntro(nm, true); }
    Game.matchReady();
    if (msg.live) this.note('YOU JUMPED INTO A MATCH THAT WAS ALREADY ON'); // a friend's invite, mid-match
  },
  onSnap(m) {
    const nm = this.nm; if (!nm) return;
    this.snaps.push(m); if (this.snaps.length > 30) this.snaps.shift();
    // how late this one came compared with the quickest lately: on a jittery connection the picture waits a little longer,
    // and the quickest gives a steady guess of the server's clock (real time, so a slow computer's frames do not matter)
    const off = performance.now() / 1000 - m.n / 60;
    this.offMin = this.offMin == null ? off : Math.min(off, this.offMin + 0.0005);
    this.jit = Math.max(off - this.offMin, this.jit * 0.993); // remembers a bad patch for a few seconds, so the wait stays steady
    // things that happened: banners, labels, goals, your toasts and cut-ins
    for (const e of m.ev || []) this.event(e);
    if (m.me && nm.human) {
      const p = nm.human, me = m.me;
      p.abil.forEach((a, i) => { a.cd = me.cd[i] || 0; });
      p.flow = me.fl; p.flowT = me.ft; p.awake = me.aw || 0; p.awakeT = me.awt || 0; p.awakeMoveUsed = !!me.amu; p.stamina = me.st; p.exhausted = !!me.ex; p.dodgeCharges = me.dc; p.dodgeRe = me.dr; p.slowRe = me.sr || 0; p.tackleCd = me.tc; p.mods.tackleCd = me.tk || 1; p.passHold = me.ph;
      for (const k in p.fx) p.fx[k] = 0;
      Object.assign(p.fx, me.fx || {});
      p.corePow = me.cp >= 0 ? me.cp : null; // your OMEGA CORES power
    }
    // sounds from what changed
    if (m.ph !== this.lastPhase) {
      if (m.ph === 'play' && (this.lastPhase === 'kickoff' || this.lastPhase === 'out')) Sfx.whistle(1);
      if (m.ph === 'out') Sfx.whistle(1);
      if (m.ph === 'end') Sfx.whistle(3);
      this.lastPhase = m.ph;
    }
    const b = m.b;
    if (this.lastBall) {
      const v = Math.hypot(b[0] - this.lastBall[0], b[1] - this.lastBall[1], b[2] - this.lastBall[2]) * 20, v0 = this.lastBall.v || 0;
      if (v - v0 > 8 && b[3] < 0) Sfx.kick(clamp(v / 36, 0.2, 1));
      b.v = v;
    }
    this.lastBall = b;
  },
  event(e) {
    const nm = this.nm, P = (i) => (i >= 0 ? nm.players[i] : null);
    if (e.to && e.to !== this.id) return;
    if (e.e === 'banner') UI.banner(e.big, e.small, e.color, e.quick ? 1.1 : 2.0);
    else if (e.e === 'label') { const p = P(e.i); if (p) UI.flabel(p, e.text, e.color, e.dur); }
    else if (e.e === 'goal') { nm.lastGoal = { team: e.team, scorer: P(e.s) }; UI.goalBanner(e.team, P(e.s), P(e.a), e.own); Sfx.roar(1); Sfx.whistle(1); World.excite[e.team] = 1; if (P(e.s) === nm.human) Shake.add(0.5); }
    else if (e.e === 'toast') UI.toast(e.text, e.cls);
    else if (e.e === 'bomb') bombBlast(e.x, e.z); // BOMB BALL: it went off
    else if (e.e === 'burn') hotBurst(e.x, e.z); // HOT BALL: it burned loose
    else if (e.e === 'idle') this.idleWarn('ARE YOU THERE?', 'MOVE OR PRESS ANY BUTTON. A BOT TAKES OVER IN ' + e.s, true);
    else if (e.e === 'idleok') this.idleWarn(null);
    else if (e.e === 'bot') this.idleWarn('A BOT IS PLAYING FOR YOU', 'PRESS ANY BUTTON TO PLAY AGAIN. NO REWARDS THIS MATCH.', true);
    else if (e.e === 'back') { this.idleWarn(null); UI.toast('YOU ARE BACK IN', 'good'); }
    else if (e.e === 'cutin') { const p = P(e.i); if (p && Save.data.settings.cutins) { if (/^AWAKENING/.test(e.name || '') && p === this.nm.human && p.style.awaken) UI.awakenStory(p); else UI.cutin(p, e.name); Cam.punch(0.75); Sfx.cutin(); } } // your own Awakening: the flashback (no slow motion online)
  },
  /** the idle warning in the middle of the screen (null hides it) */
  idleWarn(big, small, beep) {
    const el = $('idle-warn'); el.hidden = !big; if (!big) return;
    $('idle-big').textContent = big; $('idle-small').textContent = small;
    if (beep) Sfx.deny();
  },
  /** move every model to where it was a moment ago on the server (Net.delay), blending two snapshots */
  applySnapshots(rdt) {
    const S = this.snaps, nm = this.nm;
    if (!S.length) return;
    const now = performance.now() / 1000, real = clamp(now - (this.lastNow || now), 0, 0.25); this.lastNow = now;
    const want = clamp(0.07 + this.jit, NET_DELAY, 0.3);
    this.delay += (want - this.delay) * Math.min(1, real * (want > this.delay ? 2 : 0.25)); // waits longer soon, goes back slowly
    // the picture follows a steady guess of the server's clock, so late snapshots and bunches do not speed it up or slow it down
    const target = now - this.offMin - this.delay;
    if (this.rt < 0 || Math.abs(this.rt - target) > 0.5) this.rt = target; else this.rt += real + (target - this.rt) * Math.min(1, real * 3);
    let a = S[0], b = S[S.length - 1];
    for (let i = 0; i < S.length - 1; i++) if (S[i].n / 60 <= this.rt && S[i + 1].n / 60 >= this.rt) { a = S[i]; b = S[i + 1]; break; }
    const ta = a.n / 60, tb = b.n / 60, k = tb > ta ? clamp((this.rt - ta) / (tb - ta), 0, 1) : 1, since = Math.max(0, this.rt - tb);
    const coast = Math.min(since, NET_COAST); // past the newest snapshot: keep going along the way things were moving
    nm.time = this.rt; nm.phase = b.ph; nm.phaseT = b.pt + since; nm.clock = b.c; nm.golden = b.g >= 0; nm.goldenClock = Math.max(0, b.g); nm.score = b.s;
    nm.players.forEach((p, i) => {
      const A = a.pl[i], B = b.pl[i]; if (!A || !B) return;
      p.pos.set(lerp(A[0], B[0], k) + B[3] * coast, lerp(A[1], B[1], k), lerp(A[2], B[2], k) + B[4] * coast);
      p.vel.set(B[3], 0, B[4]);
      p.yaw = A[5] + wrapA(B[5] - A[5]) * k;
      const st = NET_STATES[B[6]] || 'free';
      if (B[17] >= 0 && EMOTES[B[17]]) p.emote = EMOTES[B[17]].id; else if (B[17] >= 100 && CINE_EMOTES[B[17] - 100]) p.emote = CINE_EMOTES[B[17] - 100]; // the cinematic poses
      if (p.state !== st) p.setState(st, B[8]);
      p.stateT = B[7] + since; p.stateDur = B[8];
      p.kickT = B[9] >= 0 ? Math.min(0.999, B[9] + since / 0.3) : -1; p.kickStyle = NET_KICKS[B[10]] || null;
      const f = B[11];
      p.charging = !!(f & 1); p.onGround = !!(f & 2); p.flowT = f & 4 ? Math.max(p.flowT, 1) : 0; p.callT = f & 8 ? 0.5 : 0;
      p.setPiece = f & 256 ? { type: 'throw' } : null;
      const aw = !!(f & 128);
      if (aw && !(p.awakeT > 0)) { FX.awakenBurst(p); if (p === nm.human) Shake.add(0.4); } // someone just awakened
      p.awakeT = aw ? Math.max(p.awakeT, 1) : 0;
      p.fx.shuffle = f & 16 ? 1 : 0; p.fx.lockdown = f & 32 ? 1 : 0; p.fx.bubble = f & 64 ? 1 : 0;
      p.fx.slowed = f & 512 ? 1 : 0; p.fx.slowmo = f & 1024 ? 1 : 0; p.fx.giant = f & 2048 ? 1 : 0; // the GIANT core
      p.charge = B[12];
      p.dive = st === 'dive' ? { side: B[13], high: !!B[14], dur: B[15] } : null;
      p.flipT = B[16];
      p.animate(rdt);
      p.P.eyes.visible = p.flowT > 0;
    });
    // the ball, with a roll worked out from how far it moved
    const ball = nm.ball, pa = a.b, pb = b.b;
    ball.last.copy(ball.pos);
    ball.pos.set(lerp(pa[0], pb[0], k), lerp(pa[1], pb[1], k), lerp(pa[2], pb[2], k));
    ball.owner = pb[3] >= 0 ? nm.players[pb[3]] : null;
    if (coast > 0) { // with its holder, or along its last flight
      const O = pb[3] >= 0 && b.pl[pb[3]], q = S.length > 1 && S[S.length - 2].b, dtb = S.length > 1 ? (b.n - S[S.length - 2].n) / 60 : 0;
      if (O) { ball.pos.x += O[3] * coast; ball.pos.z += O[4] * coast; }
      else if (q && dtb > 0) { ball.pos.x += (pb[0] - q[0]) / dtb * coast; ball.pos.y = Math.max(BALL_R, ball.pos.y + (pb[1] - q[1]) / dtb * coast); ball.pos.z += (pb[2] - q[2]) / dtb * coast; }
    }
    const dx = ball.pos.x - ball.last.x, dz = ball.pos.z - ball.last.z, dl = len2D(dx, dz);
    if (dl > 1e-4) { ball.spinAxis.set(dz / dl, 0, -dx / dl); _q1.setFromAxisAngle(ball.spinAxis, dl / BALL_R); ball.quat.premultiply(_q1); }
    ball.mesh.position.copy(ball.pos); ball.mesh.quaternion.copy(ball.quat);
    ball.blob.position.set(ball.pos.x, 0.02, ball.pos.z);
    if (nm.hill && b.hill) { const H = nm.hill; H.x = b.hill[0]; H.z = b.hill[1]; H.holder = b.hill[2]; H.mesh.position.set(H.x, 0.04, H.z); const c = H.mesh.children; c[0].material.color.copy(col(H.holder >= 0 ? TEAM[H.holder].hex : '#f5efe0')); c[1].material.color.copy(c[0].material.color); }
    if (nm.heist && b.vt) { nm.heist.v = [b.vt[0], b.vt[1]]; nm.heist.jack = b.vt[2]; nm.heist.cleaned = nm.phase === 'end' ? (!b.vt[0].length ? 0 : !b.vt[1].length ? 1 : null) : null; } // no cores left at the whistle (the winners take the rest): the OMEGA SNAP
    if (nm.vaultView) { nm.vaultView.set(nm.heist.v, nm.heist.jack); nm.vaultView.update(rdt); }
    if (nm.chaos) { nm.chaos.on = b.tw || null; const tw = nm.twist(); World.setGoal((tw && tw.goalW) || nm.cfg.goalW, (tw && tw.goalH) || nm.cfg.goalH); } // CHAOS: MEGA or TINY GOALS
    if (nm.bomb && b.bm != null) nm.bomb.t = b.bm;
    if (nm.hot && b.ht != null) nm.hot.t = b.ht;
    if (nm.power && b.pw) { nm.power.on = !!b.pw[0]; nm.power.t = b.pw[1]; }
  },
  /** remember button presses until the next send, so a quick tap is never lost */
  collect(c) {
    if (!c) { this.held = null; return; }
    const P = this.pend;
    P.jump = P.jump || c.jump; P.sd = P.sd || c.shootDown; P.su = P.su || c.shootUp; P.pd = P.pd || c.passDown; P.pu = P.pu || c.passUp;
    P.dodge = P.dodge || c.dodge; P.tackle = P.tackle || c.tackle; P.flow = P.flow || c.flow; P.aw = P.aw || c.awaken;
    if (c.emote >= 0) P.em = c.emote;
    P.a0 = P.a0 || c.ab[0]; P.a1 = P.a1 || c.ab[1]; P.a2 = P.a2 || c.ab[2]; P.it = P.it || c.item; // it: the item button (your OMEGA CORES power)
    this.held = c;
  },
  sendInput() {
    const c = this.paused ? null : this.held, P = this.pend, nm = this.nm;
    const msg = Object.assign({ t: 'input', mx: c ? +c.moveX.toFixed(2) : 0, my: c ? +c.moveY.toFixed(2) : 0, sp: !!(c && c.sprint), sl: !!(c && c.shiftLock), jh: !!(c && c.jumpHeld), sh: !!(c && c.shootHeld), ps: !!(c && c.passHeld), cy: +nm.camYaw.toFixed(3), aim: [+nm.aim.x.toFixed(2), +nm.aim.y.toFixed(2), +nm.aim.z.toFixed(2)] }, P);
    this.send(msg);
    this.pend = {};
  },
  /** one frame of an online match */
  frame(rdt) {
    const nm = this.nm; if (!nm) return;
    const busy = this.paused || this.typing();
    if (!busy) UI.emoteKeys();
    if (!busy && !this.intro) Cam.look(rdt);
    this.collect(busy ? null : Input.controls());
    const me = nm.human, hc = this.held; // the curve you are putting on a shot, for the power bar (the server works out the real one)
    if (me) me.shotCurve = me.charging && hc ? damp(me.shotCurve || 0, clamp(hc.moveX || 0, -1, 1), 12, rdt) : 0;
    if (!busy) this.chatKeys();
    this.sendT -= rdt;
    if (this.sendT <= 0) { this.sendT = 1 / 30; this.sendInput(); }
    Input.consumeEdges();
    this.applySnapshots(rdt);
    for (const p of nm.players) { if (p.flowT > 0) FX.flow(p, p.flowId, rdt); if (p.awakeT > 0) FX.awaken(p, rdt); }
    if (nm.bomb) bombFx(nm, rdt); // BOMB BALL: the fuse
    if (nm.hot) hotFx(nm, rdt); // HOT BALL: the heat
    if (nm.power) powerFx(nm, rdt); // POWER BALL: the gold ball
    FX.update(rdt); Shake.update(rdt);
    const I = this.intro;
    if (I) { I.t += rdt; if (I.t >= I.fly + 0.1 || nm.phase === 'play') this.endIntro(); else Cam.intro(rdt, nm, I.t, I.yaw, I.fly); }
    if (!this.intro) { Cam.follow(rdt, nm); Cine.update(nm, rdt); }
    UI.updateHud(nm, rdt);
  },
  endIntro() { if (!this.intro) return; this.intro = null; document.body.classList.remove('intro'); UI.hideIntro(); },
  /** the final whistle: rewards on your side, then the results with BACK TO ROOM */
  end(m) {
    const nm = this.nm; if (!nm) return;
    const mine = m.players.find((p) => p.id === this.id);
    const my = nm.human ? nm.human.team : 0, a = m.score[my], b = m.score[1 - my];
    nm.score = m.score;
    nm.result = { res: a > b ? 'win' : a < b ? 'loss' : 'draw', human: mine ? mine.stats : { goals: 0, assists: 0, shots: 0, tackles: 0 }, idle: !!(mine && mine.idle) };
    // two or more ranks above every real player on the other team: a win or a draw gives nothing (no farming easy wins)
    const them = nm.players.filter((p) => p.netId && nm.human && p.team !== nm.human.team);
    if (them.length && nm.result.res !== 'loss' && tierOf(Save.data.rp) >= Math.max(...them.map((p) => tierOf(p.rp))) + 2) nm.result.noReward = 'rank';
    this.idleWarn(null); this.endIntro();
    if (mine && mine.feats) nm.feats = mine.feats;
    this.closeChat(false);
    Game.finishMatch(false);
    $('r-again').textContent = 'BACK TO ROOM'; $('r-lobby').textContent = 'LEAVE ROOM';
  },
  /** leave the match early: a bot takes over your player */
  leaveMatch() { this.send({ t: 'leave' }); this.room = null; this.paused = false; Game.toLobby(); },
};
