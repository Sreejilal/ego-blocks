/* =====================================================================
   Input (keyboard, mouse + pointer lock, gamepad) and the camera
   ===================================================================== */
const SHIFT_LOCK_SENS = 0.6; // how fast the camera turns in shift lock, next to normal
const GAME_KEYS = new Set(['Space', 'Tab', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'KeyG', 'KeyC', 'KeyX', 'ShiftLeft', 'ShiftRight']);
const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const Input = {
  down: new Set(), edges: new Set(), up: new Set(),
  mdx: 0, mdy: 0, mouseL: false, mouseR: false,
  locked: false, lockFailed: false, releasing: false, canvas: null,
  pad: null, padPrev: [], padNow: [], usingPad: false,
  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape') return; // typing a name or a chat message
      const inGame = Game.playing();
      if (inGame && GAME_KEYS.has(e.code)) e.preventDefault();
      if (e.code === 'Tab' && Game.playing()) e.preventDefault();
      if (!e.repeat) { this.down.add(e.code); this.edges.add(e.code); }
      if (e.code === 'Escape') { if (Net.chatOpen) Net.closeChat(false); else if (UI.emoteOpen) UI.toggleEmotes(false); else Game.onEscape(); }
      else if (e.code === 'KeyP' && !e.repeat && (Game.playing() || Game.state === 'paused')) Game.onEscape(); // P pauses too: in fullscreen ESC only leaves fullscreen
      this.usingPad = false;
    });
    window.addEventListener('keyup', (e) => { this.down.delete(e.code); this.up.add(e.code); });
    window.addEventListener('blur', () => { this.down.clear(); if (this.mouseL) this.up.add('Mouse0'); if (this.mouseR) this.up.add('Mouse2'); this.mouseL = this.mouseR = false; });
    const wake = () => Sfx.init(); // iPhones only let sound start (or start again after a call) from a touchend or a click; touch controls use pointerdown
    window.addEventListener('touchend', wake, { capture: true, passive: true }); window.addEventListener('click', wake, true);
    canvas.addEventListener('mousedown', (e) => {
      if (!Game.playing() || Net.paused) return;
      e.preventDefault();
      if (Net.chatOpen) Net.closeChat(false);
      Sfx.init();
      if (!this.locked && !this.lockFailed) { this.requestLock(); return; }
      if (e.button === 0) { this.mouseL = true; this.edges.add('Mouse0'); }
      if (e.button === 2) { this.mouseR = true; this.edges.add('Mouse2'); }
      this.usingPad = false;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && this.mouseL) { this.mouseL = false; this.up.add('Mouse0'); }
      if (e.button === 2 && this.mouseR) { this.mouseR = false; this.up.add('Mouse2'); }
    });
    window.addEventListener('mousemove', (e) => {
      if (!Game.playing()) return;
      if (this.locked) { this.mdx += e.movementX || 0; this.mdy += e.movementY || 0; }
      else if (this.lockFailed) { this.mdx += (e.movementX || 0) * 0.8; this.mdy += (e.movementY || 0) * 0.8; }
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (this.locked) { this.everLocked = true; this.lockFailed = false; }
      if (this.locked && !Game.playing()) { document.exitPointerLock(); return; } // a lock that arrives late, after you left the match, would trap the mouse in the menus
      if (was && !this.locked && Game.playing() && !Net.paused && !this.releasing) Game.pause();
      this.releasing = false;
      Hud.lockHint && Hud.lockHint();
    });
    document.addEventListener('pointerlockerror', () => this.lockError());
  },
  lockError() {
    // only a refusal straight after a click means this page can never lock the mouse. One without a click (an online match
    // starting by itself) just waits for a click on the pitch, instead of turning the camera with a free cursor all match
    const ua = navigator.userActivation;
    if (!this.everLocked && !(ua && !ua.isActive)) this.lockFailed = true;
    Hud.lockHint && Hud.lockHint();
  },
  requestLock() {
    if (Touch.on) return; // touch play never needs the mouse locked
    if (Game.intro) return; // the match intro: the mouse picks a position
    if (!this.canvas || !this.canvas.requestPointerLock) { this.lockFailed = true; return; }
    try {
      const r = this.canvas.requestPointerLock();
      if (r && typeof r.catch === 'function') r.catch(() => this.lockError());
    } catch (e) { this.lockError(); }
  },
  releaseLock() { if (document.pointerLockElement) { this.releasing = true; try { document.exitPointerLock(); } catch (e) {} } },
  pollPad() {
    let pads = [];
    try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; } catch (e) { pads = []; }
    const p = pads[0] || null;
    this.pad = p;
    this.padPrev = this.padNow;
    this.padNow = p ? p.buttons.map((b) => (typeof b === 'object' ? b.value > 0.5 || b.pressed : b > 0.5)) : [];
    if (p) {
      const any = this.padNow.some(Boolean) || p.axes.some((a) => Math.abs(a) > 0.3);
      if (any) this.usingPad = true;
      // pad edges feed the same edge set as keys
      const map = [[PAD.A, 'PadA'], [PAD.B, 'PadB'], [PAD.X, 'PadX'], [PAD.Y, 'PadY'], [PAD.LEFT, 'PadLeft'], [PAD.UP, 'PadUp'], [PAD.RIGHT, 'PadRight'], [PAD.DOWN, 'PadDown'], [PAD.RT, 'PadRT'], [PAD.LT, 'PadLT'], [PAD.RB, 'PadRB'], [PAD.START, 'PadStart'], [PAD.RS, 'PadRS']];
      for (const [i, name] of map) {
        if (this.padNow[i] && !this.padPrev[i]) { this.edges.add(name); if (name === 'PadStart') Game.onEscape(); }
        if (!this.padNow[i] && this.padPrev[i]) this.up.add(name);
      }
    }
  },
  padHeld(i) { return !!this.padNow[i]; },
  axis(i) { const p = this.pad; if (!p || !p.axes[i]) return 0; const v = p.axes[i]; return Math.abs(v) < 0.16 ? 0 : v; },
  controls() {
    const k = this.down, e = this.edges, u = this.up;
    const chatPad = (Game.state === 'online' && this.padHeld(PAD.BACK)) || UI.emoteOpen; // online, VIEW + D-pad picks a quick-chat phrase; the emote wheel uses the D-pad too
    let mx = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    let my = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    const lx = this.axis(0), ly = this.axis(1);
    if (Math.abs(lx) > 0 || Math.abs(ly) > 0) { mx = lx; my = -ly; }
    const T = Touch, th = T.held;
    if (T.stickId != null) { mx = T.moveX; my = T.moveY; }
    return {
      moveX: mx, moveY: my,
      sprint: k.has('ShiftLeft') || k.has('ShiftRight') || this.padHeld(PAD.LB) || this.padHeld(PAD.LS) || (T.stickId != null && T.sprint),
      jump: e.has('Space') || e.has('PadA') || e.has('T_jump'), jumpHeld: k.has('Space') || this.padHeld(PAD.A) || th.has('jump'),
      shootDown: e.has('Mouse0') || e.has('PadRT') || e.has('T_shoot'), shootHeld: this.mouseL || this.padHeld(PAD.RT) || th.has('shoot'), shootUp: u.has('Mouse0') || u.has('PadRT') || u.has('T_shoot'),
      passDown: e.has('Mouse2') || e.has('PadLT') || e.has('PadRB') || e.has('T_pass'), passUp: u.has('Mouse2') || u.has('PadLT') || u.has('PadRB') || u.has('T_pass'),
      passHeld: this.mouseR || this.padHeld(PAD.LT) || this.padHeld(PAD.RB) || th.has('pass'),
      dodge: e.has('KeyC') || e.has('PadB') || e.has('T_dodge'),
      tackle: e.has('KeyF') || e.has('PadX') || e.has('T_tackle'),
      ab: [e.has('KeyQ') || (e.has('PadLeft') && !chatPad) || e.has('T_ab0'), e.has('KeyE') || (e.has('PadUp') && !chatPad) || e.has('T_ab1'), e.has('KeyR') || (e.has('PadRight') && !chatPad) || e.has('T_ab2')],
      flow: e.has('KeyG') || e.has('PadY') || e.has('T_flow'),
      emote: this.takeEmote(), awaken: e.has('KeyZ'), shiftLock: !!Save.data.settings.shiftLock, // shift lock: you always face where the camera looks // the Flow button (G, Y, FLOW) awakens you too when only the Awakening bar is full
      item: e.has('KeyX') || (e.has('PadDown') && !chatPad) || e.has('T_item'),
      swap: e.has('KeyV') || (e.has('PadRS') && !Replay.offer) || e.has('T_swap'), // take over a teammate (owner: "if I press V I can change")
      board: k.has('Tab') || this.padHeld(PAD.BACK) || T.board,
    };
  },
  emotePick: -1,
  takeEmote() { const i = this.emotePick; this.emotePick = -1; return i; },
  consumeEdges() { this.edges.clear(); this.up.clear(); },
  endFrame() { this.mdx = 0; this.mdy = 0; },
};

const CAM_EYE = 1.55; // first person: eye height above the feet
const GOALCAM_D = 2.6, GOALCAM_Y = 2.45, GOALCAM_SIDE = 1.0, GOALCAM_IN = 1.85; // you in goal, third person (Cam.goalCam): closest distance, height, over the right shoulder, how far into the goal mouth it may go
/** the letter printed on the key at a position (`code`): W A S D on QWERTY, Z Q S D on a French AZERTY keyboard.
    Chrome and Edge can tell (navigator.keyboard); elsewhere the QWERTY letter */
const KeyNames = {
  map: null,
  init() { try { const k = navigator.keyboard; if (k && k.getLayoutMap) k.getLayoutMap().then((m) => { this.map = m; if (typeof UI !== 'undefined' && UI.relabelKeys) UI.relabelKeys(); }, () => {}); } catch (e) {} },
  of(code) { const v = this.map && this.map.get(code); return String(v || code.replace(/^Key|^Digit/, '')).toUpperCase(); },
  move() { return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((c) => this.of(c)).join(''); },
};
const Cam = {
  yaw: 0, pitch: -0.13, dist: 7.0, hidden: null, pos: V3(0, 5, -10), pivotY: 1.7, aim: V3(), onTarget: false, fwd: V3(0, 0, 1), snapYaw: null, punchT: 0, punchDur: 1, punchK: 0,
  /** a quick zoom in and back out for the cut-ins */
  punch(dur, amt = 1) { this.punchT = this.punchDur = dur; this.punchAmt = amt; },
  reset(yaw = 0) { this.yaw = yaw; this.pitch = -0.13; this.pos.set(0, 5, -10); this.pivotY = 1.7; this.snapYaw = null; this.snapPitch = null; this.unhide(); },
  /** a free kick: turn to the goal with the crosshair on its middle (at once, or a quick turn) */
  fkFace(yaw, dist, instant) {
    const pitch = Math.atan2(1.5 - (this.first() ? CAM_EYE : 2.55), dist);
    if (instant) { this.yaw = yaw; this.pitch = pitch; this.snapYaw = null; this.snapPitch = null; } else { this.snapYaw = yaw; this.snapPitch = pitch; }
  },
  first() { return Save.data.settings.cam === 'first'; },
  /** V, R3 or the camera button: third person <-> first person */
  toggle() {
    const s = Save.data.settings;
    s.cam = s.cam === 'first' ? 'third' : 'first'; s.camPicked = true; Save.save();
    if (s.cam === 'third') { this.pitch = clamp(this.pitch, -0.66, 0.42); this.unhide(); }
    Sfx.click(); UI.toast(s.cam === 'first' ? 'FIRST PERSON' : 'THIRD PERSON');
    if (Game.state === 'paused') UI.renderPause();
  },
  /** L or the menu: shift lock on or off */
  toggleShiftLock() {
    const s = Save.data.settings; s.shiftLock = !s.shiftLock; Save.save();
    Sfx.click(); UI.toast(s.shiftLock ? 'SHIFT LOCK ON' : 'SHIFT LOCK OFF');
    if (Game.state === 'paused') UI.renderPause();
  },
  /** your own model is hidden in first person; show it again for replays, menus and the other view */
  unhide() { if (this.hidden && this.hidden.P) this.hidden.P.root.visible = true; this.hidden = null; },
  look(realDt) {
    const s = Save.data.settings, sens = (s.sens || 1) * (s.shiftLock ? SHIFT_LOCK_SENS : 1), inv = s.invertY ? -1 : 1; // shift lock turns your player with the camera: slower (owner, Nov 26 2026: it turned too fast)
    const E = Input.edges, kd = Input.down;
    const turning = Input.mdx || Input.mdy || Touch.lookDX || Touch.lookDY || kd.has('ArrowLeft') || kd.has('ArrowRight') || kd.has('ArrowUp') || kd.has('ArrowDown') || Math.abs(Input.axis(2)) > 0.15 || Math.abs(Input.axis(3)) > 0.15;
    this.idleLook = turning ? 0 : (this.idleLook || 0) + realDt; // how long since you last turned the camera (Cam.keeperLook)
    if (E.has('KeyH') || E.has('T_cam')) { this.toggle(); E.delete('KeyH'); E.delete('T_cam'); } // one press, one switch (owner, Nov 2026: V now switches player, so the camera is H)
    if (E.has('KeyL')) { E.delete('KeyL'); this.toggleShiftLock(); }
    if (Input.mdx || Input.mdy) this.snapYaw = this.snapPitch = null;
    this.yaw -= Input.mdx * 0.0024 * sens;
    this.pitch -= Input.mdy * 0.0021 * sens * inv;
    if (Touch.lookDX || Touch.lookDY) {
      this.snapYaw = this.snapPitch = null;
      this.yaw -= Touch.lookDX * T_LOOK_X * sens;
      this.pitch -= Touch.lookDY * T_LOOK_Y * sens * inv;
      Touch.lookDX = 0; Touch.lookDY = 0;
    }
    if (this.snapYaw != null) {
      this.yaw = dampAngle(this.yaw, this.snapYaw, 13, realDt);
      this.pitch = damp(this.pitch, this.snapPitch != null ? this.snapPitch : -0.13, 10, realDt);
      if (Math.abs(wrapA(this.snapYaw - this.yaw)) < 0.01 && Math.abs(this.pitch - (this.snapPitch != null ? this.snapPitch : this.pitch)) < 0.01) this.snapYaw = this.snapPitch = null;
    }
    const k = Input.down;
    this.yaw += ((k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0)) * 2.5 * realDt * sens;
    this.pitch += ((k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0)) * 1.5 * realDt * sens * inv;
    this.yaw -= Input.axis(2) * 2.8 * realDt * sens;
    this.pitch -= Input.axis(3) * 1.9 * realDt * sens * inv;
    if (this.first()) this.pitch = clamp(this.pitch, -1.25, 0.9); // first person: look down at the ball at your feet
    else this.pitch = clamp(this.pitch, -0.66, 0.42);
    this.yaw = wrapA(this.yaw);
    const cp = Math.cos(this.pitch);
    this.fwd.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
  },
  /** the match intro: from high over the far corner, round the stadium and down to just behind you (Game.introTick).
      After the flight it simply follows you, so picking another position glides the camera to your new spot.
      yaw: the way you attack (online, the away team attacks the other way); fly: how long the flight takes */
  intro(realDt, m, t, yaw = 0, fly = INTRO_FLY) {
    this.yaw = yaw; this.pitch = -0.13; this.snapYaw = this.snapPitch = null;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(this.pitch);
    this.fwd.set(sy * cp, Math.sin(this.pitch), cy * cp);
    const u = clamp(t / fly, 0, 1);
    const p = m.human;
    if (u >= 1 || !p) { this.follow(realDt, m); return; }
    const cam = World.camera, e = 1 - Math.pow(1 - u, 3), sm = (x) => x * x * (3 - 2 * x);
    if (this.hidden) this.unhide();
    // where the normal camera will be once play starts (behind you, looking up the pitch)
    const d = this.dist, end = _v1.set(p.pos.x - this.fwd.x * d, 1.7 + 0.85 - this.fwd.y * d, p.pos.z - this.fwd.z * d);
    const th = Math.PI * (0.2 + 0.8 * e), R = F.L * (1.45 - 0.5 * e), H = 30 - 21 * e; // round the stadium and down
    const ox = Math.sin(th) * R, oz = Math.cos(th) * R; // the orbit for a team attacking +z, turned to the way you attack
    const b = sm(clamp((u - 0.5) / 0.5, 0, 1)); // the second half: settle in behind you
    this.pos.set((ox * cy + oz * sy) * (1 - b) + end.x * b, H * (1 - b) + end.y * b, (oz * cy - ox * sy) * (1 - b) + end.z * b);
    this.pivotY = 1.7;
    cam.position.copy(this.pos);
    const lx = (end.x + sy * 20) * b, lz = (end.z + cy * 20) * b, ly = (1.2 - 0.1 * b) * (1 - b) + (end.y - 20 * Math.sin(-this.pitch)) * b; // from the centre spot to straight ahead of you
    cam.lookAt(lx, ly, lz);
  },
  follow(realDt, m) {
    const cam = World.camera;
    const p = m.human || m.players[4];
    const wide = m.phase === 'goal' || m.phase === 'end';
    const tall = cam.aspect < 0.85; // phone held upright: sit further back and higher to see more pitch
    this.pivotY = damp(this.pivotY, p.pos.y + 1.7, 10, realDt);
    let pk = 0;
    if (this.punchT > 0) { this.punchT -= realDt; const u = 1 - Math.max(0, this.punchT) / this.punchDur; pk = u < 0.12 ? u / 0.12 : Math.max(0, 1 - (u - 0.12) / 0.88); }
    pk *= this.punchAmt == null ? 1 : this.punchAmt;
    if (pk > 0 || this.punchK > 0) { cam.fov = World.baseFov - pk * 10; cam.updateProjectionMatrix(); }
    this.punchK = pk;
    if (p === m.human && !wide) this.keeperLook(realDt, m, p);
    this.gcSide = 0; // set again by goalCam below while you are in goal in third person
    // first person, except for goals and the final whistle (wide shots) and when you are on the grass
    const fp = this.first() && !wide && p.state !== 'down' && p.state !== 'celebrate' && (p.state !== 'dive' || p.isGK); // owner: a keeper's dive stays in first person
    if (fp) {
      // at your eyes, a little in front of the face so the head never fills the screen
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      this.pos.set(p.pos.x + fx * 0.3, p.pos.y + CAM_EYE, p.pos.z + fz * 0.3);
      // diving: the view goes part of the way with your head, but never down on the grass or into the net (owner's video:
      // after a dive it showed the sky, the grass or a giant glove), and it glides back up as you stand
      if (p.state === 'dive' && p.P && p.P.headP) { p.P.root.updateMatrixWorld(true); p.P.headP.localToWorld(_v3.set(0, 0.32, 0.12)); this.pos.lerp(_v3, 0.55); this.pos.y = Math.max(this.pos.y, p.pos.y + 1.05); }
      this.fpGlide = p.state === 'dive' ? 0.5 : Math.max(0, (this.fpGlide || 0) - realDt); // during the dive and half a second after
      this.fpY = this.fpY == null || !this.fpGlide ? this.pos.y : damp(this.fpY, this.pos.y, 9, realDt);
      this.pos.y = this.fpY;
      if (p.isGK && m.ownGoalZ) { const s = m.dir(p.team), lim = m.ownGoalZ(p.team) - s * 0.3; if ((this.pos.z - lim) * s < 0) this.pos.z = lim; } // not behind your own goal line, in the net
      if (this.hidden !== p) { this.unhide(); this.hidden = p; }
      p.P.root.visible = false;
    } else {
      if (this.hidden) this.unhide();
      const dist = this.dist + (wide ? 2.6 : 0) + (tall ? 1.7 : 0) - pk * 2;
      // behind and above you, a little higher than eye level so the pitch ahead shows over your head
      let tx = p.pos.x - this.fwd.x * dist, ty = this.pivotY - this.fwd.y * dist + 0.85 + (tall ? 0.7 : 0), tz = p.pos.z - this.fwd.z * dist;
      let mouth = false; // the camera is inside your own goal mouth, under the bar (you in goal)
      const gc = p.isGK && !wide && m.ownGoalZ ? this.goalCam(p, m, dist, ty, realDt) : null;
      if (gc) { tx = gc.x; ty = gc.y; tz = gc.z; mouth = gc.mouth; }
      if (Save.data.settings.shiftLock && !wide && !gc) { tx += -Math.cos(this.yaw) * 1.0; tz += Math.sin(this.yaw) * 1.0; ty -= 0.25; } // shift lock: over your right shoulder
      tx = clamp(tx, -F.BOARD_X - 1.2, F.BOARD_X + 1.2); tz = clamp(tz, -F.BOARD_Z - 2.1, F.BOARD_Z + 2.1); ty = Math.max(0.45, ty);
      if (!mouth && Math.abs(tz) > F.L - 0.6 && Math.abs(tz) < F.L + F.GD + 0.8 && Math.abs(tx) < F.GW + F.POST + 0.6) ty = Math.max(ty, F.GH + F.POST + 0.7); // never inside the goal net: up over the bar
      const k = 1 - Math.exp(-16 * realDt);
      this.pos.x += (tx - this.pos.x) * k; this.pos.y += (ty - this.pos.y) * k; this.pos.z += (tz - this.pos.z) * k;
    }
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    cam.position.set(this.pos.x + rx * Shake.x, this.pos.y + Shake.y, this.pos.z + rz * Shake.x);
    _v1.copy(cam.position).add(this.fwd);
    cam.lookAt(_v1);
    this.computeAim(m, p);
  },
  /** you in goal, third person (owner, Nov 2026: "the goalie is very off ... his camera ... 3rd person"). Right behind you is
      the net, so the camera used to stop in front of the posts, which on your line is straight over your head: you could
      not see your keeper, and turning pushed him into a corner with a post filling the screen. Now it closes in as you back
      up to your line: from the normal spot to just behind your shoulder, low, inside the goal mouth under the bar
      (from there the posts and bar are out of the picture, so the top corners still show). null: the normal spot is fine */
  goalCam(p, m, dist, ty, realDt) {
    const s = m.dir(p.team), line = m.ownGoalZ(p.team), front = line + s * (F.POST + 0.3); // s: the way you attack; front: just in front of the posts
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.gcSide = 0;
    if (fz * s < 0.05) return null; // looking back at your goal or along it: the camera is up the pitch or to the side
    const a = ((p.pos.z - front) * s) / (fz * s); // how far you are from the posts, looking back along the camera
    if (a - dist > 1.3) return null; // the normal spot is well in front of the posts
    // u: 0 normal .. 1 close. Over the right shoulder, or the left one once you turn well right: the shoulder that takes
    // the camera forward, away from the post you are turning towards. It only swaps past a clear turn (owner's video: it
    // swapped at small turns, which left your keeper in the middle of the screen in front of the shooter) and glides over
    const want = fx * s < -0.42 ? -1 : fx * s > 0.42 ? 1 : this.gcShT || 1;
    this.gcShT = want; this.gcSh = this.gcSh == null ? want : this.gcSh + (want - this.gcSh) * (1 - Math.exp(-5 * (realDt || 0.016)));
    const d = clamp(a + GOALCAM_IN, GOALCAM_D, dist), u = (dist - d) / (dist - GOALCAM_D), sh = this.gcSh, side = GOALCAM_SIDE * u * sh;
    this.gcSide = u * sh; // where your keeper sits on screen (1: left of the crosshair, -1: right), for keeperLook
    let x = p.pos.x - fx * d - Math.cos(this.yaw) * side, z = p.pos.z - fz * d + Math.sin(this.yaw) * side, y = lerp(ty, p.pos.y + GOALCAM_Y, u);
    const depth = (line - z) * s, inner = F.GW - 0.4, outer = F.GW + F.POST + 0.65; // depth > 0: behind the goal line
    let mouth = false;
    if (depth > -(F.POST + 0.35) && Math.abs(x) > inner && Math.abs(x) < outer) x = Math.sign(x || 1) * (Math.abs(p.pos.x) < F.GW ? inner : outer); // never inside a post or the side netting
    if (Math.abs(x) <= inner && depth > -(F.POST + 1.6)) {
      mouth = depth > -(F.POST + 0.6);
      y = Math.min(y, F.GH - 0.5 + Math.max(0, -depth - F.POST - 0.35)); // under the bar, rising smoothly once in front of the posts
      if (depth > F.GD - F.POST - 0.45) z = line - s * (F.GD - F.POST - 0.45); // in front of the back of the net
    }
    return { x, y, z, mouth };
  },
  /** you in goal and not turning the camera yourself: it turns slowly to keep the ball in view (a keeper has to watch the
      ball, and on a phone you cannot dive and turn at once) */
  keeperLook(realDt, m, p) {
    const b = m.ball;
    if (!p.isGK || m.phase !== 'play' || b.owner === p || this.idleLook < 0.8 || this.snapYaw != null) return;
    const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z;
    if (dx * dx + dz * dz < 9) return; // right next to you: the angle jumps about
    // the ball near the crosshair, on the other side from your keeper (Cam.gcSide), so he never stands in front of it
    const off = wrapA(Math.atan2(dx, dz) - this.yaw) + (this.gcSide || 0) * 0.14, lim = 0.08;
    if (Math.abs(off) <= lim) return;
    this.yaw = wrapA(this.yaw + (off - Math.sign(off) * lim) * (1 - Math.exp(-3 * realDt)));
    const cp = Math.cos(this.pitch);
    this.fwd.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
  },
  computeAim(m, p) {
    const o = World.camera.position, d = this.fwd;
    const gz = m.oppGoalZ(p.team);
    let set = false;
    if (p.fkHold && d.z * gz > 1e-3) { // a free kick: the target is always on the goal, under the crosshair
      const t = (gz - o.z) / d.z;
      this.aim.set(clamp(o.x + d.x * t, -F.GW - 5, F.GW + 5), clamp(o.y + d.y * t, 0.2, F.GH + 3), gz);
      this.onTarget = Math.abs(this.aim.x) < F.GW && this.aim.y < F.GH;
      m.aim.copy(this.aim); m.camYaw = this.yaw; m.aimOnTarget = this.onTarget;
      return;
    }
    if (Math.abs(d.z) > 1e-4) {
      const plane = d.z * gz > 0 ? gz : -gz;
      const t = (plane - o.z) / d.z;
      if (t > 0 && t < 95) {
        const x = o.x + d.x * t, y = o.y + d.y * t;
        if (Math.abs(x) < F.W + 8 && y > -0.5) { this.aim.set(x, clamp(y, 0.25, 9), plane); set = true; }
      }
    }
    if (!set && d.y < -0.02) {
      const t = (0.3 - o.y) / d.y;
      if (t > 0 && t < 70) { this.aim.set(o.x + d.x * t, 0.3, o.z + d.z * t); set = true; }
    }
    if (!set) this.aim.set(o.x + d.x * 45, clamp(o.y + d.y * 45, 0.25, 9), o.z + d.z * 45);
    if (Save.data.settings.assist !== false && !p.fkHold) this.assist(p, gz, Touch.on && !Input.usingPad ? 1 : 0.6); // phones get the strongest help (not on a free kick: the target is yours)
    this.onTarget = Math.abs(this.aim.z - gz) < 0.6 && Math.abs(this.aim.x) < F.GW && this.aim.y < F.GH;
    m.aim.copy(this.aim); m.camYaw = this.yaw; m.aimOnTarget = this.onTarget;
  },
  /** touch aim assist: a shot aimed just wide, just high or down at the grass is pulled inside the frame.
      Anything clearly wide (more than ~2 blocks past a post) is left alone so crosses still work. */
  assist(p, gz, k = 1) {
    const o = World.camera.position, d = this.fwd;
    if ((gz - p.pos.z) * d.z <= 0 || Math.abs(d.z) < 0.25) return;
    const t = (gz - o.z) / d.z;
    if (!(t > 0)) return;
    let x = o.x + d.x * t, y = o.y + d.y * t;
    if (Math.abs(x) > F.GW + 1.9 * k || y > F.GH + 1.4 * k) return;
    const M = F.GW - 0.6;
    if (Math.abs(x) > M) x = Math.sign(x) * M;
    y = y < 0.35 ? 0.8 : Math.min(y, F.GH - 0.5);
    this.aim.set(x, y, gz);
  },
};
