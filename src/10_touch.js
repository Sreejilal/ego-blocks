/* =====================================================================
   Touch controls: floating move stick, drag to look, action buttons.
   On for touch screens; touching a mouse or a controller hides it again.
   ===================================================================== */
const TOUCH_SHORT = { quickShot: 'QUICK', cutInside: 'CUT IN', snapPass: 'SNAP', armSwipe: 'SWIPE', pinpointPass: 'PINPOINT', lockdown: 'LOCKDOWN', undeadShuffle: 'SHUFFLE', graveGrab: 'GRAB', skyTrap: 'SKY TRAP', fakeVolley: 'FAKE', impactShot: 'IMPACT', overhead: 'OVERHEAD',
  oneTouch: 'ONE TOUCH', rainbow: 'RAINBOW', whiplash: 'WHIP', longBomb: 'BOMB', knuckle: 'KNUCKLE' };
const ITEM_SHORT = { blaster: 'BLASTER', scatter: 'SCATTER', fist: 'FIST', boom: 'BOOM', slime: 'SLIME', jet: 'JETPACK', snow: 'SNOW', magnet: 'MAGNET', bubble: 'BUBBLE', wall: 'WALL', mine: 'MINE', bolt: 'SUPER' };
const T_LOOK_X = 0.0064, T_LOOK_Y = 0.0042;

const Touch = {
  on: false, el: null, b: {}, parts: {}, st: null, ptrs: new Map(), stickId: null, lookId: null,
  moveX: 0, moveY: 0, sprint: false, lookDX: 0, lookDY: 0, held: new Set(),
  board: false, boardT: 0, lastTap: 0, s: 1, R: 56, W: 0, H: 0, sa: { l: 0, r: 0, t: 0, b: 0 },
  ghost: { x: 0, y: 0 }, zoneX: 0, portrait: false, visible: false, cache: {}, probe: null,
  mq(q) { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (e) { return false; } },
  /** first guess before any input arrives: phones and tablets report a coarse primary pointer. On CrazyGames their SDK says which device it is (their rule) */
  detect() {
    const dev = Portal.on ? Portal.try(() => Portal.sdk.user.systemInfo.device.type) : null;
    this.dev = dev || null;
    this.on = dev ? dev !== 'desktop' : this.mq('(pointer: coarse)') || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
    document.body.classList.toggle('touch', this.on);
  },
  tpl() {
    const btn = (act, cls, lb, extra = '') => `<div class="tb ${cls}" data-act="${act}"><i class="ic"></i><b class="lb">${lb}</b><span class="cd"></span><span class="num"></span>${extra}</div>`;
    return `<div class="stick idle" id="t-stick"><div class="ring"></div><div class="base"></div><div class="knob"></div><b class="lb">MOVE</b></div>`
      + btn('shoot', 'big', 'SHOOT', '<span class="chg"></span>') + btn('pass', 'pass', 'PASS') + btn('dt', 'dt', 'TACKLE', '<span class="pips"><i></i></span>') + btn('jump', '', 'JUMP')
      + btn('ab0', 'ab', '') + btn('ab1', 'ab', '') + btn('ab2', 'ab', '') + btn('flow', 'flow off', 'FLOW') + btn('item', 'item off', 'ITEM')
      + `<div class="tb sm" data-act="pause" aria-label="Pause"><i class="ic"></i></div><div class="tb sm" data-act="chat" aria-label="Chat"><i class="ic"></i></div><div class="tb sm swap" data-act="swap" aria-label="Switch player"><i class="ic"></i><b class="lb">SWITCH</b></div><div class="tb sm" data-act="cam" aria-label="Switch camera"><i class="ic"></i></div><div class="tb sm" data-act="emote" aria-label="Emotes"><i class="ic"></i></div><div class="tb sm fsgo" data-act="fs" aria-label="Full screen" hidden><i class="ic"></i><b class="lb">FULL</b></div><div class="tboard" data-act="board" aria-label="Scoreboard"></div>`;
  },
  init() {
    // owner: "on some phones the game does not work": a phone that did not say it is one got no touch buttons. The first real
    // touch on the screen switches them on (not on CrazyGames when their SDK says it is a computer: their rule)
    window.addEventListener('touchstart', () => { if (!this.on && this.dev !== 'desktop') this.setOn(true); }, { passive: true, capture: true });
    const el = document.createElement('div');
    el.id = 'touch'; el.hidden = true;
    el.innerHTML = this.tpl();
    $('app').insertBefore(el, $('scr-pause'));
    this.el = el;
    el.querySelectorAll('[data-act]').forEach((b) => {
      const a = b.dataset.act;
      this.b[a] = b;
      this.parts[a] = { ic: b.querySelector('.ic'), lb: b.querySelector('.lb'), num: b.querySelector('.num'), pips: b.querySelectorAll('.pips i') };
    });
    this.st = $('t-stick');
    const icon = (a, url) => { if (this.parts[a].ic) this.parts[a].ic.style.backgroundImage = 'url(' + url + ')'; };
    icon('pause', iconURL('pause'));
    icon('chat', iconURL('chat'));
    icon('cam', iconURL('cam'));
    icon('swap', iconURL('pass', '#ffcb3d'));
    icon('emote', iconURL('smile'));
    icon('fs', iconURL('full'));
    icon('shoot', iconURL('shot', '#ffffff'));
    icon('pass', iconURL('pass', '#a9c7ff'));
    icon('jump', iconURL('jump'));
    icon('dt', iconURL('tackle', '#e8e1cf'));
    icon('flow', iconURL('flame', '#ffffff'));
    icon('item', iconURL('lock'));
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.end(e.pointerId, e));
    el.addEventListener('pointercancel', (e) => this.end(e.pointerId, null));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // switch layouts by whatever was used last
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') { Input.usingPad = false; if (!this.on) this.setOn(true); }
      else if (e.pointerType === 'mouse' && this.on) this.setOn(false);
    }, true);
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => { World.resize(); this.layout(); }, 300));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.layout());
    document.addEventListener('fullscreenchange', () => this.onFs());
    document.addEventListener('webkitfullscreenchange', () => this.onFs());
    this.layout();
  },
  setOn(v) {
    v = !!v;
    if (this.on === v) return;
    this.on = v;
    document.body.classList.toggle('touch', v);
    if (v) Input.releaseLock();
    this.sync(); this.layout();
    if (v && UI.cur === 'lobby') this.fsTip();
    if (UI.cur === 'lobby') UI.renderLobby();
    if (Game.state === 'paused') UI.renderPause();
    if (Hud.lockHint) Hud.lockHint();
  },
  /** show the layer only while a match is being played by touch */
  sync() {
    const vis = this.on && Game.playing() && !Net.paused && !Input.usingPad;
    if (vis === this.visible) return;
    this.visible = vis;
    if (this.el) this.el.hidden = !vis;
    if (vis) this.layout(); else this.releaseAll();
  },
  safeArea() {
    let p = this.probe;
    if (!p) {
      p = this.probe = document.createElement('div');
      p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(p);
    }
    const cs = getComputedStyle(p);
    return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  },
  /** thumb-arc layout around the shoot button, scaled to the screen */
  layout() {
    if (!this.el) return;
    const W = window.innerWidth || 800, H = window.innerHeight || 600;
    const raw = this.safeArea();
    const portrait = H > W;
    // iframes may not pass the notch insets through, so keep a margin on the long sides anyway
    const sa = { t: raw.t, b: raw.b, l: Math.max(raw.l, portrait ? 0 : 16), r: Math.max(raw.r, portrait ? 0 : 16) };
    this.W = W; this.H = H; this.sa = sa; this.portrait = portrait;
    const pref = clamp((Save.data && Save.data.settings.btn) || 1, 0.7, 1.4);
    let s = clamp(Math.min(W, H) / 390, 0.8, 1.2);
    if (portrait) s = Math.min(s, clamp(W / 430, 0.74, 1.05));
    s *= pref; this.s = s;
    const cx = W - sa.r - 70 * s, cy = H - sa.b - (portrait ? 84 : 68) * s;
    const R1 = (portrait ? 100 : 106) * s, R2 = (portrait ? 174 : 192) * s;
    const put = (act, x, y, size) => {
      const st = this.b[act].style;
      st.setProperty('--x', x.toFixed(1) + 'px'); st.setProperty('--y', y.toFixed(1) + 'px'); st.setProperty('--sz', size.toFixed(1) + 'px');
    };
    const pol = (deg, R) => [cx + Math.cos(deg * Math.PI / 180) * R, cy - Math.sin(deg * Math.PI / 180) * R];
    put('shoot', cx, cy, 94 * s);
    put('pass', ...pol(180, R1), 68 * s);
    put('dt', ...pol(135, R1), 64 * s);
    put('jump', ...pol(90, R1), 64 * s);
    const lawless = !!(Game.match && (Game.match.cfg.items || Game.match.cfg.heist)); // OMEGA CORES: the ITEM button is your core power
    const arc = lawless ? [['item', 180], ['ab0', 157.5], ['ab1', 135], ['ab2', 112.5], ['flow', 90]] : [['ab0', 170], ['ab1', 146], ['ab2', 122], ['flow', 98]];
    for (const [a, deg] of arc) put(a, ...pol(deg, R2), 58 * s);
    this.b.item.hidden = !lawless;
    put('pause', W - Math.max(raw.r, 8) - 30, raw.t + 30, 46);
    // chat (online) and camera sit next to pause; an upright phone has no room beside the score, so they stack under it
    this.b.chat.hidden = Game.state !== 'online' || !Portal.chatAllowed();
    this.b.fs.hidden = !this.fsNag();
    const m = Game.match; this.b.swap.hidden = Game.state !== 'match' || !m || !!(m.fk || m.tut || m.drill); // SWITCH: offline matches only
    const tops = (this.b.swap.hidden ? [] : ['swap']).concat(this.b.chat.hidden ? ['cam', 'emote'] : ['chat', 'cam', 'emote']).concat(this.b.fs.hidden ? [] : ['fs']), px = W - Math.max(raw.r, 8) - 30;
    tops.forEach((a, i) => (portrait ? put(a, px, raw.t + 86 + i * 56, 46) : put(a, px - 56 * (i + 1), raw.t + 30, 46)));
    this.R = 58 * s;
    this.ghost.x = sa.l + (portrait ? 80 : 104) * s;
    this.ghost.y = H - sa.b - (portrait ? 150 : 100) * s;
    this.zoneX = W * (portrait ? 0.5 : 0.46);
    this.st.style.setProperty('--R', this.R.toFixed(1) + 'px');
    // tips sit just above the stick's sprint ring on a sideways phone
    document.documentElement.style.setProperty('--thb', Math.max(12, H - (this.ghost.y - this.R * 1.35) + 10).toFixed(0) + 'px');
    if (this.stickId == null) this.placeStick(this.ghost.x, this.ghost.y, this.ghost.x, this.ghost.y, true);
  },
  /* ---------- pointers ---------- */
  down(e) {
    if (e.pointerType === 'mouse') return;
    if (e.cancelable) e.preventDefault();
    Sfx.init();
    const id = e.pointerId, x = e.clientX, y = e.clientY;
    if (this.ptrs.has(id)) this.end(id, null);
    const btn = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (btn && !btn.hidden && this.el.contains(btn)) { this.press(btn, id, x, y); return; }
    if (this.stickId == null && x < this.zoneX && y > this.sa.t + 48) { this.stickStart(id, x, y); return; }
    if (this.lookId == null) { this.lookId = id; this.ptrs.set(id, { kind: 'look', x0: x, y0: y, lx: x, ly: y, t0: performance.now(), moved: false }); }
  },
  press(btn, id, x, y) {
    let act = btn.dataset.act;
    const rec = { kind: 'btn', act, el: btn, x0: x, y0: y, lx: x, ly: y, looking: false };
    this.ptrs.set(id, rec);
    btn.classList.add('down');
    if (act === 'pause' || act === 'board' || act === 'chat' || act === 'cam' || act === 'swap' || act === 'emote' || act === 'fs') return; // these act on release
    if (act === 'dt') { const m = Game.match, p = m && m.human; act = p && (m.ball.owner === p || p.isGK) ? 'dodge' : 'tackle'; rec.act = act; } // in goal it dives
    this.held.add(act);
    Input.edges.add('T_' + act);
  },
  move(e) {
    const r = this.ptrs.get(e.pointerId);
    if (!r) return;
    if (e.cancelable) e.preventDefault();
    const x = e.clientX, y = e.clientY;
    if (r.kind === 'stick') this.stickMove(r, x, y);
    else if (r.kind === 'look') {
      this.lookDX += x - r.lx; this.lookDY += y - r.ly; r.lx = x; r.ly = y;
      if (!r.moved && Math.hypot(x - r.x0, y - r.y0) > 10) r.moved = true;
    } else if (r.kind === 'btn' && (r.act === 'shoot' || r.act === 'pass')) {
      // dragging a held shoot or pass button aims the camera, so one thumb can charge and aim
      if (!r.looking && Math.hypot(x - r.x0, y - r.y0) > 9) { r.looking = true; r.lx = x; r.ly = y; }
      if (r.looking) { this.lookDX += x - r.lx; this.lookDY += y - r.ly; r.lx = x; r.ly = y; }
    }
  },
  end(id, e) {
    const r = this.ptrs.get(id);
    if (!r) return;
    this.ptrs.delete(id);
    if (r.kind === 'stick') {
      this.stickId = null; this.moveX = this.moveY = 0; this.sprint = false;
      this.placeStick(this.ghost.x, this.ghost.y, this.ghost.x, this.ghost.y, true);
    } else if (r.kind === 'look') {
      this.lookId = null;
      if (e && !r.moved && performance.now() - r.t0 < 260 && !this.nearButton(r.x0, r.y0)) { // a tap just beside a button (FEINT twice for SLOW-MO) never swings the camera
        const now = performance.now();
        if (now - this.lastTap < 380) { this.lastTap = 0; this.faceGoal(); } else this.lastTap = now;
      }
    } else if (r.kind === 'btn') {
      r.el.classList.remove('down');
      if (r.act === 'pause') { if (e) Game.pause(); return; }
      if (r.act === 'chat') { if (e) Net.openChat(); return; }
      if (r.act === 'cam') { if (e) Input.edges.add('T_cam'); return; }
      if (r.act === 'swap') { if (e) Input.edges.add('T_swap'); return; }
      if (r.act === 'emote') { if (e) UI.toggleEmotes(); return; }
      if (r.act === 'fs') { if (e) { Save.data.settings.autoFs = true; Save.save(); this.toggleFs(); } return; }
      if (r.act === 'board') { if (e) { this.board = !this.board; this.boardT = 8; } return; }
      this.held.delete(r.act);
      Input.up.add('T_' + r.act);
      if (r.act === 'shoot' && e) this.buzz(12);
    }
  },
  releaseAll() {
    for (const id of Array.from(this.ptrs.keys())) this.end(id, null);
    this.ptrs.clear(); this.stickId = null; this.lookId = null; this.held.clear();
    this.moveX = this.moveY = 0; this.sprint = false; this.lookDX = this.lookDY = 0;
    if (this.st) this.placeStick(this.ghost.x, this.ghost.y, this.ghost.x, this.ghost.y, true);
  },
  stickStart(id, x, y) {
    const R = this.R, sa = this.sa;
    const bx = clamp(x, sa.l + R + 4, Math.max(sa.l + R + 4, this.zoneX)), by = clamp(y, sa.t + R + 4, this.H - sa.b - R - 4);
    const r = { kind: 'stick', bx, by };
    this.ptrs.set(id, r); this.stickId = id;
    this.st.classList.remove('idle');
    this.stickMove(r, x, y);
  },
  stickMove(r, x, y) {
    const R = this.R, dx = x - r.bx, dy = y - r.by, d = Math.hypot(dx, dy);
    const k = Math.min(1, d / R);
    // small dead zone, then a quick ramp so a short push already runs at full speed
    const mag = k <= 0.14 ? 0 : k >= 0.72 ? 1 : 0.4 + 0.6 * (k - 0.14) / 0.58;
    const nx = d > 0 ? dx / d : 0, ny = d > 0 ? dy / d : 0;
    this.moveX = nx * mag; this.moveY = -ny * mag;
    this.sprint = d > R * 1.3;
    const kd = Math.min(d, R);
    this.placeStick(r.bx, r.by, r.bx + nx * kd, r.by + ny * kd, false);
    this.st.classList.toggle('sprint', this.sprint);
  },
  placeStick(bx, by, kx, ky, idle) {
    const s = this.st.style;
    s.setProperty('--bx', bx.toFixed(1) + 'px'); s.setProperty('--by', by.toFixed(1) + 'px');
    s.setProperty('--kx', kx.toFixed(1) + 'px'); s.setProperty('--ky', ky.toFixed(1) + 'px');
    if (idle) { this.st.classList.add('idle'); this.st.classList.remove('sprint'); }
  },
  /** a point just outside one of the buttons: a thumb that missed it by a little */
  nearButton(x, y) {
    const pad = 30 * (this.s || 1);
    for (const k in this.b) {
      const b = this.b[k];
      if (!b || b.hidden || !b.offsetParent) continue;
      const q = b.getBoundingClientRect();
      if (x > q.left - pad && x < q.right + pad && y > q.top - pad && y < q.bottom + pad) return true;
    }
    return false;
  },
  /** double tap on the look side: swing the camera round to face the goal you attack */
  faceGoal(m = Game.match) {
    const p = m && m.human;
    if (!p) return;
    const gz = m.oppGoalZ(p.team);
    Cam.snapYaw = Math.atan2(-p.pos.x, gz - p.pos.z);
  },
  buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
  /* ---------- per match + per frame ---------- */
  build(m) {
    const p = m.human;
    if (!p || !this.el) return;
    p.abil.forEach((a, i) => {
      const k = 'ab' + i, P = this.parts[k];
      P.ic.style.backgroundImage = 'url(' + iconURL(a.def.icon, p.aura) + ')';
      this.fitLabel(P.lb, TOUCH_SHORT[a.id] || a.def.name);
      this.b[k].style.setProperty('--aura', p.aura);
    });
    this.parts.flow.ic.style.backgroundImage = 'url(' + iconURL('flame', p.aura) + ')';
    this.b.flow.style.setProperty('--aura', p.aura);
    this.cache = {}; this.board = false;
    this.layout();
  },
  tog(el, cls, on) { if (el.classList.contains(cls) !== on) el.classList.toggle(cls, on); },
  setCd(act, frac, num) {
    const c = this.cache, q = frac > 0 ? Math.ceil(frac * 90) : 0; // exactly 0 only when it is ready (a rounded 0 used to leave a sliver drawn)
    if (c['cd' + act] !== q) { c['cd' + act] = q; this.b[act].style.setProperty('--p', (frac * 360).toFixed(0) + 'deg'); }
    if (c['n' + act] !== num) { c['n' + act] = num; this.parts[act].num.textContent = num; }
  },
  setLabel(act, txt) { const c = this.cache; if (c['l' + act] !== txt) { c['l' + act] = txt; this.fitLabel(this.parts[act].lb, txt); } },
  /** long names get a smaller font so they fit the button */
  fitLabel(el, txt) { el.textContent = txt; el.style.setProperty('--lbk', Math.min(0.135, 0.8 / Math.max(1, txt.length)).toFixed(3)); },
  update(m, dt) {
    if (this.board) { this.boardT -= dt; if (this.boardT <= 0) this.board = false; }
    if (!this.visible || !m || !m.human) return;
    const p = m.human, c = this.cache, b = this.b;
    const own = m.ball.owner === p, dive = !own && p.isGK; // in goal, without the ball: DIVE
    if (c.own !== own || c.dive !== dive) {
      c.own = own; c.dive = dive;
      this.parts.dt.ic.style.backgroundImage = 'url(' + (own || dive ? iconURL('dash', '#ffffff') : iconURL('tackle', '#e8e1cf')) + ')';
      this.tog(b.dt, 'dodge', own || dive);
    }
    this.setLabel('dt', own ? 'FEINT' : dive ? 'DIVE' : 'TACKLE');
    if (dive) { const w = Math.max(0, (p.diveAt || 0) - m.time); this.setCd('dt', clamp(w / 1.1, 0, 1), ''); this.parts.dt.pips.forEach((pip) => this.tog(pip, 'on', false)); }
    else if (own) {
      this.setCd('dt', p.dodgeCharges >= 1 ? 0 : clamp(1 - p.dodgeRe / FEINT_CD, 0, 1), p.dodgeCharges >= 1 ? '' : String(Math.ceil(FEINT_CD - p.dodgeRe)));
      this.parts.dt.pips.forEach((pip, i) => this.tog(pip, 'on', i < p.dodgeCharges));
    } else {
      const tf = p.tackleCd > 0 ? clamp(p.tackleCd / (2.2 * p.mods.tackleCd), 0, 1) : 0;
      this.setCd('dt', tf, p.tackleCd > 0 ? String(Math.ceil(p.tackleCd)) : '');
    }
    const pl = p.fkHold ? 'TYPE' : !own ? 'CALL' : p.passHold > 0.24 ? 'LOB' : 'PASS';
    if (c.fk !== !!p.fkHold) { c.fk = !!p.fkHold; document.getElementById('touch').classList.toggle('fk', c.fk); } // a free kick: only MOVE (curve), TYPE and SHOOT
    if (c.wall !== !!p.inWall) { c.wall = !!p.inWall; document.getElementById('touch').classList.toggle('wall', c.wall); } // in the wall: only JUMP
    if (c.pl !== pl) {
      c.pl = pl;
      this.parts.pass.lb.textContent = pl;
      this.parts.pass.ic.style.backgroundImage = 'url(' + iconURL(own ? 'pass' : 'call', '#a9c7ff') + ')';
    }
    for (let i = 0; i < 3; i++) {
      const a = p.abil[i];
      if (!a) continue;
      const k = 'ab' + i;
      this.setCd(k, a.cd > 0 ? clamp(a.cd / a.def.cd, 0, 1) : 0, a.cd > 0 ? String(Math.ceil(a.cd)) : '');
      this.tog(b[k], 'ready', a.cd <= 0);
    }
    const fr = !!p.flowId && p.flow >= 100 && p.flowT <= 0, ar = false; // one button: FLOW, or your MOVE! while awakened (Awakening comes by itself)
    this.tog(b.flow, 'ready', fr || ar); this.tog(b.flow, 'active', p.flowT > 0 || p.awakeT > 0); this.tog(b.flow, 'off', !fr && !ar && p.flowT <= 0 && p.awakeT <= 0); this.tog(b.flow, 'awaken', ar || (p.awakeT > 0 && p.flowT <= 0));
    const mv = p.awakeT > 0 && !p.awakeMoveUsed && p.style.awaken && p.style.awaken.move;
    if (mv && !fr) this.tog(b.flow, 'ready', true);
    this.setLabel('flow', p.flowT > 0 ? Math.ceil(p.flowT) + 'S' : fr ? 'FLOW!' : ar ? 'AWAKEN!' : mv ? 'MOVE!' : p.awakeT > 0 ? Math.ceil(p.awakeT) + 'S' : !p.flowId ? 'NO FLOW' : Math.floor(p.flow) + '%'); // no Flow picked: say so (it used to sit on 0% for ever)
    if (m.cfg.items) {
      const key = p.item || '';
      if (c.item !== key) {
        c.item = key;
        const it = key ? ITEMS[key] : null;
        this.parts.item.ic.style.backgroundImage = 'url(' + (it ? iconURL(it.icon) : iconURL('lock')) + ')';
        this.fitLabel(this.parts.item.lb, it ? (ITEM_SHORT[key] || it.name) : 'ITEM');
        this.tog(b.item, 'off', !it); this.tog(b.item, 'ready', !!it);
      }
    } else if (m.cfg.heist) {
      const r = p.corePow, cp = r != null ? CORE_POWERS[r] : null, key = cp ? 'core' + r : '';
      if (c.item !== key) {
        c.item = key;
        this.parts.item.ic.style.backgroundImage = 'url(' + (cp ? iconURL(cp.icon, RARITY_HEX[RARITIES[r]]) : iconURL('lock')) + ')';
        this.fitLabel(this.parts.item.lb, cp ? cp.name : 'POWER');
        this.tog(b.item, 'off', !cp); this.tog(b.item, 'ready', !!cp);
      }
    }
    this.tog(b.shoot, 'charging', !!p.charging);
    const chg = p.charging ? Math.round(Math.max(0.28, p.charge) * 100) : 0;
    if (c.chg !== chg) { c.chg = chg; b.shoot.style.setProperty('--c', chg + '%'); }
  },
  /* ---------- fullscreen (only where the page is allowed to) ---------- */
  fsAvailable() { return !BUILD.portal && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }, // portals have their own fullscreen button
  isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  /** opened from the home screen as an app: no browser bars already */
  standalone() { try { return navigator.standalone === true || this.mq('(display-mode: standalone)') || this.mq('(display-mode: fullscreen)'); } catch (e) { return false; } },
  /** how this device can show only the game: 'done' (fullscreen already, opened from the home screen, or a portal, which has
      its own button), 'can' (our FULL SCREEN works), 'ios' (iPhone browsers have no fullscreen at all: Add to Home Screen
      instead) or 'none' (this browser cannot, like the small browser inside a chat app) */
  fsWay() {
    if (BUILD.portal || this.isFs() || this.standalone()) return 'done';
    if (this.fsAvailable()) return 'can';
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : 'none';
  },
  /** a phone that could be fullscreen but is not (the browser bars eat the pitch): the gold FULL button shows in matches */
  fsNag() { return this.on && this.fsWay() === 'can' && Save.data.settings.autoFs !== false; },
  /** every match and online play goes fullscreen (phones and laptops: no web address or tabs while you play), unless you
      turned it off. Browsers only allow it straight after a tap or click, so this is called from those */
  autoFs() {
    if (!Save.data.settings.autoFs || !this.fsAvailable() || this.isFs() || (!this.on && navigator.webdriver)) return; // laptops: not in automated tests and the video tools
    const ua = navigator.userActivation; if (ua && !ua.isActive) return; // only right after a click or tap (otherwise the browser refuses and complains)
    this.toggleFs();
  },
  /** the phone reminder: once per visit on the start screen, when the game is not filling the screen */
  fsTip() {
    if (!this.on || this.tipShown || navigator.webdriver) return;
    const way = this.fsWay();
    if (way === 'done' || (way === 'can' && Save.data.settings.autoFs === false)) return;
    this.tipShown = true;
    this.showTip(way);
  },
  showTip(way) {
    let el = $('fs-tip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fs-tip'; el.className = 'panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'fst-h');
      el.innerHTML = `<span class="label gold">PHONE TIP</span><p class="fst-h" id="fst-h"></p><p class="fst-t" id="fst-t"></p>
        <div class="row"><button class="btn small blue" id="fst-go" type="button">GO FULL SCREEN</button><button class="btn small" id="fst-no" type="button">NOT NOW</button></div>`;
      $('app').appendChild(el);
      $('fst-go').addEventListener('click', () => { Save.data.settings.autoFs = true; Save.save(); this.toggleFs(); el.hidden = true; });
      $('fst-no').addEventListener('click', () => { el.hidden = true; });
    }
    const T = {
      can: ['PLAY IN FULL SCREEN', 'The game then fills your whole screen: no web address bar, a bigger pitch and the buttons right under your thumbs. Matches go full screen by themselves too.'],
      ios: ['FULL SCREEN ON IPHONE', 'iPhone browsers cannot go full screen. Tap the Share button, then Add to Home Screen. Open SCORZ from the new icon and the game fills the whole screen.'],
      none: ['THIS BROWSER CANNOT GO FULL SCREEN', 'Apps often open links in their own small browser. Open this page in Chrome or Safari instead, then the game can fill the whole screen.'],
    }[way];
    $('fst-h').textContent = T[0]; $('fst-t').textContent = T[1];
    $('fst-go').hidden = way !== 'can';
    $('fst-no').textContent = way === 'can' ? 'NOT NOW' : 'GOT IT';
    el.hidden = false;
  },
  hideTip() { const el = $('fs-tip'); if (el) el.hidden = true; },
  toggleFs() {
    const d = document, el = d.documentElement;
    try {
      if (this.isFs()) { const ex = d.exitFullscreen || d.webkitExitFullscreen; if (ex) { const r = ex.call(d); if (r && r.catch) r.catch(() => {}); } return; }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;
      const lock = () => { try { const o = screen.orientation; if (o && o.lock) { const r = o.lock('landscape'); if (r && r.catch) r.catch(() => {}); } } catch (e) {} };
      const r = req.call(el);
      if (r && r.then) r.then(lock).catch(() => {}); else lock();
    } catch (e) {}
  },
  onFs() {
    setTimeout(() => { World.resize(); this.layout(); }, 150);
    if (this.isFs()) this.hideTip();
    if (this.isFs() && !this.on && (Game.state === 'match' || (Game.state === 'online' && !Net.paused)) && !Input.locked) Input.requestLock(); // a laptop going fullscreen as the match starts: keep the mouse locked
    if (UI.cur === 'lobby') UI.renderLobby();
    if (Game.state === 'paused') UI.renderPause();
  },
};
