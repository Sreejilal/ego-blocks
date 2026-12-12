/* =====================================================================
   TeamUI: MY CLUB (owner, Nov 2026: "the team system should be like [a big mobile football game] where you can have subs";
   Nov 26: drag and drop, every character on the side, outfits; Nov 27: the captain, the team at the side, the market and a
   locker room; Nov 28: "the card designs are way too basic", "when I click customise bring them to the locker where there
   is only the clothes selection", "customise every player with my things so everything is fair", "clickable to view the
   entire team, then exit", "rank up your player if they have been playing for a long time", "subs are useless").
   Three tabs, each with the 3D stage (Showcase in 'locker' mode, drag to turn):
   - SQUAD: your CAPTAIN in 3D with a plate (rating, PLAYER RANK bar, VIEW PLAYER, CUSTOMISE), the pitch (tilted like a TV
     camera, cards on top) with the five spots (SQUAD_SLOTS, a spot nobody was put in is ROOKIE), the bench with AUTO SUBS,
     YOUR PLAYERS beside it. Drag any card onto a spot or the bench, or tap a spot and then a player. Tap the grass or VIEW
     TEAM for the TEAM VIEW: the starters in 3D (Showcase.teamOpen), EXIT goes back.
   - LOCKER ROOM: clothes only. Pick who (the captain first), then a slot, then a skin from YOUR collection: the same skins
     for every player (owner: "everything is fair"). The 3D model changes at once.
   - MARKET: today's characters as cards with prices, the 3D stage shows the one you pick, and selling yours.
   VIEW PLAYER (#pv): the big card with its numbers, PLAYER RANK (Grow: XP from playing, RANK UP when the bar is full),
   moves, shirt number and Flow, CUSTOMISE. In a match the pause menu's SUBS (Match.subIn) shows how tired everyone is.
   The story screen's small team still uses the story picker (#st-pick, StoryUI.openPick)
   ===================================================================== */
const TM_SPOTS = { ST: [50, 9], WING: [17, 35], MID: [83, 35], DEF: [50, 59], GK: [50, 94] }; // each spot on the flat pitch (%), before the tilt
const TM_OUTFIT = [['hair', 'HAIR'], ['color', 'HAIR COLOUR'], ['face', 'FACE'], ['boots', 'BOOTS'], ['gloves', 'GLOVES'], ['acc', 'EXTRA'], ['kit', 'KIT']];
const TM_TABS = [['squad', 'SQUAD'], ['room', 'LOCKER ROOM'], ['market', 'MARKET']];
const TM_SLOT_POS = { ST: 'ST', WING: 'LW', MID: 'MID', DEF: 'DEF', GK: 'GK' }; // a spot -> the position your captain starts at in matches (Save.data.pos)
/** a spot on the tilted pitch: further away (the top) is narrower, like a camera behind your goal */
const tmProj = (xy) => [50 + (xy[0] - 50) * (0.76 + 0.24 * xy[1] / 100), 9 + xy[1] * 0.84];
const TM_TILT = 22, TM_PERSP = 820; // the grass's tilt and perspective (must match .sq-grass in the CSS): layoutPitch stands the cards on it
const TeamUI = {
  from: 'lobby', subPick: null, sel: null, drag: null, tab: 'squad', who: null, mk: null, slot: 'hair', pvWho: null,
  tpl() {
    return `<section id="scr-team" class="screen sub-screen club" hidden>
      <div class="sub-wrap cl-wrap">
        <div class="sub-head cl-head"><h2>MY CLUB</h2>
          <div class="cl-tabs" role="tablist">${TM_TABS.map(([k, n]) => `<button class="cl-tab" type="button" role="tab" data-tab="${k}" id="cl-tab-${k}">${n}</button>`).join('')}</div>
          <div class="tm-ovr" id="tm-ovr"></div><span class="cl-em" id="cl-em"></span><button class="btn small" id="team-back" type="button">BACK</button></div>
        <section class="cl-body cl-squad" id="cl-squad">
          <div class="cl-col cl-cap"><div class="cl-stage" id="cl-fit-squad" title="Drag to turn"><span class="label lk-drag">CAPTAIN · DRAG TO TURN</span></div><div class="cl-info panel cp" id="cl-capinfo"></div></div>
          <div class="cl-col sq-main">
            <div class="sq-pitch" id="tm-pitch"><div class="sq-grass"><i class="tm-half"></i><i class="tm-circle"></i><i class="tm-box1"></i><i class="tm-box2"></i></div><button class="btn small sq-view" id="sq-view" type="button">VIEW TEAM</button></div>
            <div class="sq-benchrow"><h3>BENCH</h3><div class="tm-bench" id="tm-bench"></div><button class="btn small sq-auto" id="sq-auto" type="button"></button></div>
          </div>
          <div class="cl-col tm-side panel">
            <div class="tm-sel" id="tm-sel"></div>
            <div class="tm-rhead"><h3>YOUR PLAYERS</h3><span class="tm-note" id="tm-rnote"></span></div>
            <div class="tm-roster" id="tm-roster"></div>
          </div>
        </section>
        <section class="cl-body cl-room" id="cl-room" hidden>
          <div class="cl-col panel"><h3>WHO</h3><div class="lr-list" id="lr-list"></div></div>
          <div class="cl-col cl-mid"><div class="cl-stage" id="cl-fit-room" title="Drag to turn"><span class="label lk-drag">DRAG TO TURN</span></div><div class="lr-name" id="lr-name"></div></div>
          <div class="cl-col panel lr-edit" id="lr-edit"><h3>CLOTHES</h3><div class="lr-slots" id="lr-slots" role="tablist"></div><div class="lr-grid" id="lr-grid"></div>
            <p class="tm-note">Every player wears from the same collection: the skins you own. Get more from SPINS, GOALS and the RANK ROAD.</p><button class="btn small emerald" id="lr-spins" type="button">GET MORE SKINS</button></div>
        </section>
        <section class="cl-body cl-market" id="cl-market" hidden>
          <div class="cl-col panel"><h3>FOR SALE TODAY</h3><p class="tm-note">A new list every day. Players you sell come back here, for more.</p><div class="mk-grid" id="mk-buy"></div></div>
          <div class="cl-col cl-mid"><div class="cl-stage" id="cl-fit-market" title="Drag to turn"><span class="label lk-drag">DRAG TO TURN</span></div><div class="cl-info panel" id="mk-info"></div></div>
          <div class="cl-col panel"><h3>SELL YOUR PLAYERS</h3><p class="tm-note">You get half their price. Story characters and your captain stay.</p><div class="mk-list" id="mk-sell"></div></div>
        </section>
      </div>
    </section>
    <section id="tv" class="screen tv" hidden>
      <div class="tv-stage" id="tv-stage" title="Drag to turn"></div><div class="tv-tags" id="tv-tags"></div>
      <div class="tv-top" id="tv-top"></div>
      <div class="tv-bot"><div class="tv-bench" id="tv-bench"></div><button class="btn blue" id="tv-close" type="button">EXIT</button></div>
    </section>
    <section id="pv" class="overlay" hidden><div class="dialog panel pv-box"><div class="pv-card" id="pv-card"></div><div class="pv-info" id="pv-info"></div><button class="btn small pv-x" id="pv-close" type="button">CLOSE</button></div></section>
    <section id="subs" class="overlay" hidden>
      <div class="dialog panel subs-box"><h2>SUBS</h2><p class="md-sub" id="subs-msg"></p>
        <div class="subs-cols"><div><h3>BENCH</h3><div class="subs-list" id="subs-bench"></div></div><div><h3>COMING OFF</h3><div class="subs-list" id="subs-on"></div></div></div>
        <p class="tm-note">The bar on each card is how tired they are. Tired players are slower: fresh legs from the bench win games.</p>
        <button class="btn" id="subs-close" type="button">CLOSE</button></div>
    </section>`;
  },
  bind() {
    const click = (id, fn) => $(id).addEventListener('click', () => { Sfx.init(); Sfx.click(); fn(); });
    click('team-back', () => UI.show(this.from || 'lobby'));
    click('subs-close', () => { $('subs').hidden = true; });
    click('pv-close', () => { $('pv').hidden = true; this.render(); });
    click('tv-close', () => this.closeTeam());
    click('sq-view', () => this.openTeam());
    click('sq-auto', () => { const d = Save.data; d.autoSubs = d.autoSubs === false; Save.save(); this.render(); UI.toast(d.autoSubs ? 'AUTO SUBS ON: TIRED PLAYERS COME OFF BY THEMSELVES' : 'AUTO SUBS OFF: USE SUBS IN THE PAUSE MENU', 'gold'); });
    click('lr-spins', () => UI.show('spins'));
    window.addEventListener('resize', () => { if (UI.cur === 'team' && this.tab === 'squad') this.layoutPitch(); });
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('tv').hidden) { e.preventDefault(); this.closeTeam(); } else if (e.code === 'Escape' && !$('pv').hidden) { e.preventDefault(); $('pv').hidden = true; this.render(); } }); // preventDefault: ESC closed a box, so the screen stays (UI's ESC checks it)
    document.querySelector('#scr-team .cl-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; Sfx.click(); this.setTab(b.dataset.tab); });
    // SQUAD: tap a spot, then one of your players; tap the grass for the TEAM VIEW
    const pick = (e) => {
      if (this.dragged) { this.dragged = false; return; } // the click that ends a drag
      const b = e.target.closest('[data-slot]');
      if (!b) { if (e.currentTarget.id === 'tm-pitch' && !e.target.closest('button')) { Sfx.click(); this.openTeam(); } return; }
      Sfx.click(); this.sel = b.dataset.slot; this.render();
    };
    $('tm-pitch').addEventListener('click', pick); $('tm-bench').addEventListener('click', pick);
    $('tm-roster').addEventListener('click', (e) => {
      if (this.dragged) { this.dragged = false; return; }
      const b = e.target.closest('[data-pick]'); if (!b) return;
      this.place(b.dataset.pick, this.sel);
    });
    $('tm-sel').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      Sfx.click();
      if (b.id === 'tm-out') { TeamUI.assign(Save.data, this.sel, null); Save.save(); this.changed(); return; }
      if (b.dataset.room) { this.who = b.dataset.room; this.setTab('room'); }
      if (b.dataset.pv) this.openPlayer(b.dataset.pv);
      if (b.dataset.cap) this.makeCaptain(b.dataset.cap);
    });
    $('cl-capinfo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; Sfx.click(); if (b.id === 'cl-player') this.openPlayer('CAPTAIN'); else if (b.id === 'cl-up') this.rankUp('CAPTAIN'); else if (b.id === 'cl-change') { this.sel = mySlot(Save.data); this.render(); UI.toast('TAP ONE OF YOUR PLAYERS TO MAKE THEM CAPTAIN', 'gold'); } else { this.who = 'CAPTAIN'; this.setTab('room'); } });
    // LOCKER ROOM: pick who, a slot, then a skin (the 3D model changes with it)
    $('lr-list').addEventListener('click', (e) => { const b = e.target.closest('[data-who]'); if (!b) return; Sfx.click(); this.who = b.dataset.who; this.renderRoom(); });
    $('lr-slots').addEventListener('click', (e) => { const b = e.target.closest('[data-lslot]'); if (!b) return; Sfx.click(); this.slot = b.dataset.lslot; this.renderRoom(); });
    $('lr-grid').addEventListener('click', (e) => { const b = e.target.closest('[data-wear]'); if (!b) return; this.wear(this.slot, b.dataset.wear); });
    // VIEW PLAYER: rank up, number, Flow, customise
    $('pv').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.id === 'pv-close') return;
      Sfx.click();
      if (b.id === 'pv-up') this.rankUp(this.pvWho);
      else if (b.dataset.num) this.setNum(+b.dataset.num, this.pvWho);
      else if (b.dataset.flow !== undefined) this.setFlow(b.dataset.flow || null, this.pvWho);
      else if (b.id === 'pv-clothes') { $('pv').hidden = true; this.who = this.pvWho; this.setTab('room'); }
      else if (b.id === 'pv-cap') { if (this.makeCaptain(this.pvWho)) { this.pvWho = 'CAPTAIN'; this.renderPlayer(); } }
    });
    // MARKET: tap a player to see them, BUY or SELL (a second tap to be sure)
    const mk = (e) => {
      const b = e.target.closest('[data-mk]'); if (!b) return;
      const [act, id] = b.dataset.mk.split(':');
      if (act === 'see') { Sfx.click(); this.mk = id; this.renderMarket(); return; }
      if (b.dataset.armed !== '1') { Sfx.click(); this.mk = id; this.renderMarket(); const nb = document.querySelector(`[data-mk="${act}:${id}"]`); if (nb) { nb.dataset.armed = '1'; nb.textContent = act === 'buy' ? 'TAP AGAIN TO BUY' : 'TAP AGAIN TO SELL'; } return; }
      const d = Save.data, gets = act === 'sell' ? Market.sellPrice(d, id) : 0, r = act === 'buy' ? Market.buy(d, id) : Market.sell(d, id);
      if (r === true) { Sfx.coin(); Save.save(); UI.toast(act === 'buy' ? STYLES[id].name + ' JOINED YOUR CLUB' : 'SOLD ' + STYLES[id].name + ' FOR ' + gets + ' EMERALDS', 'gold'); this.mk = act === 'buy' ? id : null; UI.renderLobby(); }
      else { Sfx.deny(); UI.toast(r, 'bad'); }
      this.render();
    };
    $('mk-buy').addEventListener('click', mk); $('mk-sell').addEventListener('click', mk);
    this.bindDrag();
    $('subs-bench').addEventListener('click', (e) => { const b = e.target.closest('[data-sub]'); if (!b) return; Sfx.click(); this.subPick = b.dataset.sub; this.renderSubs(); });
    $('subs-on').addEventListener('click', (e) => {
      const b = e.target.closest('[data-off]'), m = Game.match; if (!b || !m || !this.subPick) return;
      const old = m.players[+b.dataset.off], p = m.subIn(old, this.subPick);
      if (p) { Sfx.coin(); this.subPick = null; $('subs-msg').textContent = STYLES[p.styleId].name + ' IS ON. ' + m.subsLeft + ' SUBS LEFT'; this.renderSubs(true); }
    });
  },
  setTab(t) { this.tab = TM_TABS.some((x) => x[0] === t) ? t : 'squad'; this.render(); },
  /* ---------- drag and drop (mouse, touch and pen: pointer events) ---------- */
  bindDrag() {
    const root = $('scr-team');
    root.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.fc-card[data-drag]'); if (!c || e.button > 0) return;
      this.drag = { el: c, id: c.dataset.drag, from: c.dataset.slot || null, x0: e.clientX, y0: e.clientY, on: false, pid: e.pointerId, over: null };
    });
    window.addEventListener('pointermove', (e) => {
      const D = this.drag; if (!D || e.pointerId !== D.pid) return;
      if (!D.on) {
        if (Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 9) return;
        D.on = true; D.ghost = D.el.cloneNode(true); D.ghost.className = D.el.className + ' tm-ghost'; D.ghost.removeAttribute('data-slot'); D.ghost.removeAttribute('data-drag'); D.ghost.style.left = D.ghost.style.top = '';
        document.body.appendChild(D.ghost); D.el.classList.add('dragging'); Sfx.click();
      }
      D.ghost.style.left = e.clientX + 'px'; D.ghost.style.top = e.clientY + 'px';
      const t = document.elementFromPoint(e.clientX, e.clientY), s = t && t.closest('#scr-team [data-slot]');
      if (D.over && D.over !== s) D.over.classList.remove('drop');
      D.over = s && s !== D.el && this.fits(D.id, s.dataset.slot) ? s : null;
      if (D.over) D.over.classList.add('drop');
      e.preventDefault();
    }, { passive: false });
    const end = (e, ok) => {
      const D = this.drag; if (!D || e.pointerId !== D.pid) return;
      this.drag = null;
      if (!D.on) return;
      D.ghost.remove(); D.el.classList.remove('dragging'); if (D.over) D.over.classList.remove('drop');
      this.dragged = true; setTimeout(() => { this.dragged = false; }, 0); // the click right after a drag is not a tap
      if (ok && D.over) this.dropOn(D, D.over.dataset.slot);
      else if (ok && D.from && D.id !== Save.data.style) { const t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.closest('#tm-roster')) { this.assign(Save.data, D.from, null); Save.save(); this.changed(); } } // dragged back to YOUR PLAYERS: off the team
    };
    window.addEventListener('pointerup', (e) => end(e, true));
    window.addEventListener('pointercancel', (e) => end(e, false));
  },
  /** who is in a spot ('ST', 'B0' for the bench...), or null */
  at(d, slot) { return slot[0] === 'B' ? (d.squad.bench || [])[+slot.slice(1)] || null : d.squad[slot] || null; },
  /** can a character go there: keepers only in goal (their powers only work there), anyone can go in goal; not your spot */
  fits(id, slot) {
    const st = STYLES[id]; if (!st || !slot) return false;
    if (id === Save.data.style && slot[0] === 'B') return false; // your captain always plays
    return slot === 'GK' || !st.gk;
  },
  /** a card dropped on a spot: from the pitch or the bench the two swap, from YOUR PLAYERS it simply goes there */
  dropOn(D, slot) {
    const d = Save.data;
    if (D.id === d.style) { if (!this.moveCaptain(slot)) Sfx.deny(); return; } // the captain's card moved to another spot
    if (slot === mySlot(d)) { if (!(D.from && D.from[0] !== 'B' ? this.moveCaptain(D.from) : this.makeCaptain(D.id, true))) Sfx.deny(); return; } // a pitch card dropped on the captain: they swap spots; from YOUR PLAYERS or the bench: the new captain
    if (!this.fits(D.id, slot)) { Sfx.deny(); return; }
    if (D.from && D.from !== slot) {
      const other = this.at(d, slot);
      this.assign(d, slot, D.id);
      if (other && this.fits(other, D.from)) this.assign(d, D.from, other);
    } else this.assign(d, slot, D.id);
    this.sel = slot; Sfx.equip ? Sfx.equip() : Sfx.click(); Save.save(); this.changed();
  },
  /** tap a player with a spot picked */
  place(id, slot) {
    if (slot && slot === mySlot(Save.data)) { if (!this.makeCaptain(id, true)) Sfx.deny(); return; } // the captain's spot picked: this player is the new captain
    if (!slot || !this.fits(id, slot)) { Sfx.deny(); UI.toast(STYLES[id] && STYLES[id].gk ? 'KEEPERS ONLY PLAY IN GOAL' : 'TAP A SPOT FIRST'); return; }
    Sfx.equip ? Sfx.equip() : Sfx.click();
    this.assign(Save.data, slot, id); Save.save(); this.changed();
  },
  changed() { this.render(); if (UI.cur === 'story') StoryUI.render(); UI.renderLobby(); },
  /* ---------- the CAPTAIN (owner, Nov 29 2026: "I want to change everyone in my team, and choose your captain") ----------
     The captain is the character you play yourself (Save.data.style; they wear your own look, number and Flow). Any of your
     players can be made captain, and the captain can play any spot (Save.data.pos / posFor, used by Game.startMatch) */
  /** whoever you play from now. here (a player tapped or dropped on the captain's spot): they play the captain's spot and the
      old captain takes the spot they left (or their bench place, else back to YOUR PLAYERS). MAKE CAPTAIN (here false): only
      the armband moves, a player on the pitch keeps their spot and the old captain keeps theirs. A keeper style goes in goal */
  makeCaptain(id, here) {
    const d = Save.data, old = d.style, me = mySlot(d);
    if (!STYLES[id] || id === old || !(d.styles.includes(id) || d.spunStyle === id)) return false;
    const from = SQUAD_KEYS.find((k) => k !== me && d.squad[k] === id) || null, bi = (d.squad.bench || []).indexOf(id);
    for (const k of SQUAD_KEYS) if (d.squad[k] === id) delete d.squad[k];
    d.squad.bench = (d.squad.bench || []).filter((x) => x !== id);
    let to = STYLES[id].gk ? 'GK' : me;
    if (from && !here) { to = from; d.squad[me] = old; } // MAKE CAPTAIN: nobody moves
    else if (to !== me) { const g = d.squad.GK; if (this.fits(old, me)) d.squad[me] = old; if (g && bi >= 0) d.squad.bench.splice(bi, 0, g); } // a keeper captain goes in goal: the old captain keeps playing their spot
    else if (from && this.fits(old, from)) d.squad[from] = old; // a swap: the old captain plays where the new one was
    else if (bi >= 0) d.squad.bench.splice(Math.min(bi, d.squad.bench.length), 0, old); // the new one came off the bench: the old captain sits there
    delete d.squad[to];
    d.style = id; d.pos = TM_SLOT_POS[to]; d.posFor = id; this.sel = to;
    if (UI.syncPreset) UI.syncPreset();
    Save.save(); Sfx.equip ? Sfx.equip() : Sfx.click(); UI.toast(STYLES[id].name + ' IS YOUR CAPTAIN. YOU PLAY AS THEM NOW', 'gold');
    this.changed(); Showcase.ensure();
    return true;
  },
  /** the captain to another spot: whoever was there swaps into the captain's old spot (if they can play it) */
  moveCaptain(slot) {
    const d = Save.data, me = mySlot(d), st = STYLES[d.style];
    if (!slot || slot === me) return true;
    if (slot[0] === 'B') { UI.toast('YOUR CAPTAIN ALWAYS PLAYS. MAKE SOMEONE ELSE CAPTAIN FIRST', 'bad'); return false; }
    if (st.gk && slot !== 'GK') { UI.toast('KEEPERS ONLY PLAY IN GOAL', 'bad'); return false; }
    const other = d.squad[slot] || null;
    delete d.squad[slot];
    if (other && this.fits(other, me)) d.squad[me] = other; else delete d.squad[me];
    d.pos = TM_SLOT_POS[slot]; d.posFor = d.style; this.sel = slot;
    Save.save(); Sfx.equip ? Sfx.equip() : Sfx.click(); UI.toast('YOUR CAPTAIN PLAYS ' + (SQUAD_SLOTS.find((x) => x[0] === slot) || [0, slot])[1] + ' NOW', 'gold');
    this.changed();
    return true;
  },
  /** put a character in a spot or on the bench (null: ROOKIE plays the spot / the bench place is empty); a character already somewhere else moves here */
  assign(d, slot, id) {
    const S = d.squad; S.bench = S.bench || [];
    if (id) { for (const k of SQUAD_KEYS) if (S[k] === id) delete S[k]; S.bench = S.bench.filter((x) => x !== id); }
    if (slot[0] === 'B') { const i = +slot.slice(1); if (id) S.bench[Math.min(i, S.bench.length)] = id; else S.bench.splice(i, 1); S.bench = S.bench.filter(Boolean).slice(0, BENCH_MAX); }
    else if (id) S[slot] = id; else delete S[slot];
  },
  /* ---------- outfits: a squad character's in Save.data.squadLook, the captain's is your own look ---------- */
  look(id) { const d = Save.data; d.squadLook = d.squadLook || {}; return d.squadLook[id] || (d.squadLook[id] = {}); },
  /** 'CAPTAIN' or a character id -> the character */
  idOf(who) { return who === 'CAPTAIN' ? Save.data.style : who; },
  /** a slot's choices: the free ones first, then the skins you own (the same collection for everyone) */
  options(slot) {
    const d = Save.data, base = (SKIN_SLOTS.find((x) => x.id === slot) || {}).base;
    return [base, ...Object.keys(SKINS).filter((k) => SKINS[k].slot === slot && k !== base && SKINS[k].base), ...Object.keys(SKINS).filter((k) => SKINS[k].slot === slot && !SKINS[k].base && d.skins.includes(k)).sort((a, b) => RARITIES.indexOf(SKINS[a].rarity) - RARITIES.indexOf(SKINS[b].rarity))].filter((k) => SKINS[k]);
  },
  worn(who, slot) { const d = Save.data, base = this.options(slot)[0]; return (who === 'CAPTAIN' ? d.look[slot] : ((d.squadLook || {})[who] || {})[slot]) || base; },
  /** LOCKER ROOM: put a skin from your collection on whoever is picked */
  wear(slot, k) {
    const d = Save.data, cap = this.who === 'CAPTAIN', id = this.idOf(this.who), opts = this.options(slot);
    if (!id || !STYLES[id] || !opts.includes(k)) { Sfx.deny(); return; }
    if (cap) d.look[slot] = k; else if (k === opts[0]) delete this.look(id)[slot]; else this.look(id)[slot] = k;
    Sfx.equip ? Sfx.equip() : Sfx.click(); Save.save(); this.renderRoom(); if (cap) UI.renderLobby();
  },
  setNum(dir, who) {
    const d = Save.data, cap = who === 'CAPTAIN', id = this.idOf(who); if (!id) return;
    const n0 = cap ? d.capNum || 10 : this.look(id).n || 0;
    let n = n0 ? n0 + dir : dir > 0 ? 2 : 99;
    if (n > 99) n = 1; if (n < 1) n = 99;
    if (cap) d.capNum = n; else this.look(id).n = n;
    Save.save(); this.renderPlayer(); this.render(); // the 3D model behind wears the new number
  },
  setFlow(f, who) {
    const d = Save.data, cap = who === 'CAPTAIN', id = this.idOf(who); if (!id || (f && !d.flows.includes(f))) return;
    if (cap) d.flow = f; else if (f) this.look(id).flow = f; else delete this.look(id).flow;
    Save.save(); this.renderPlayer(); this.render(); if (cap) UI.renderLobby();
  },
  /** PLAYER RANKS: the bar is full, so up a rank (+1 rating) */
  rankUp(who) {
    const d = Save.data, id = this.idOf(who);
    if (!Grow.up(d, id)) { Sfx.deny(); UI.toast('PLAY MORE MATCHES WITH ' + (STYLES[id] ? STYLES[id].name : 'THEM') + ' TO RANK THEM UP', 'bad'); return; }
    Save.save(); Sfx.fanfare ? Sfx.fanfare(1) : Sfx.coin();
    UI.toast(STYLES[id].name + ' RANKED UP TO ' + Grow.lv(d, id) + '! RATING ' + ovrLv(d, id, who === 'CAPTAIN' ? mySlot(d) : null), 'gold');
    this.flash = id; setTimeout(() => { this.flash = null; }, 900);
    if (!$('pv').hidden) this.renderPlayer(); this.render(); UI.renderLobby();
  },
  /** a player card: rating, position, the portrait on a foil in its rarity, the name plate, its rank; stats on big cards */
  card(id, slot, o = {}) {
    const d = Save.data, st = STYLES[id], bench = slot[0] === 'B', list = slot === 'LIST', key = bench || list ? null : slot;
    const own = st && !o.filler, lv = own ? Grow.lv(d, id) : 1, ovr = st ? (own ? ovrLv(d, id, key) : ovrOf(id, key)) : 0, out = st && key && st.role !== key;
    const pos = key ? (key === 'WING' ? 'WG' : key) : st ? (st.role === 'WING' ? 'WG' : st.role) : 'SUB';
    const num = o.me ? d.capNum || 10 : own && d.squadLook && d.squadLook[id] && d.squadLook[id].n;
    const drag = st && !o.attr && !o.filler ? ` data-drag="${id}"` : ''; // the captain's card too: drag it to another spot // filler: ROOKIE in a spot nobody was put in (owner: never AUTO)
    const ready = own && !o.noUp && Grow.ready(d, id), xy = o.xy ? tmProj(o.xy) : null;
    const cls = ['fc-card', 'pc', st ? (o.filler ? 'r-none' : 'r-' + st.rarity) : 'empty', o.me ? 'me' : '', o.sel ? 'sel' : '', o.dim ? 'dim' : '', o.big ? 'lg' : '', o.stats ? 'st' : '', this.flash === id ? 'pc-flash' : ''].filter(Boolean).join(' ');
    const S = o.stats && st ? cardStats(id, lv) : null, SN = st && st.gk ? CARD_STATS_GK : CARD_STATS;
    return `<button class="${cls}" type="button" ${o.attr || `data-slot="${slot}"`}${drag} style="--rc:${st ? RARITY_HEX[st.rarity] : '#5a5f78'}${xy ? `;left:${xy[0].toFixed(1)}%;top:${xy[1].toFixed(1)}%;--d:${(0.86 + 0.14 * o.xy[1] / 100).toFixed(3)}` : ''}">`
      + `<span class="pc-tl"><b class="fc-ovr${out ? ' out' : ''}">${st ? ovr : bench ? '+' : '?'}</b><span class="fc-pos">${pos}</span></span>`
      + (num ? `<span class="fc-num">${num}</span>` : '') + (o.me ? '<span class="pc-c" title="Captain">C</span>' : '')
      + `<i class="fc-pt" data-port="${st ? id : ''}"${o.me ? ' data-me="1"' : ''}></i>`
      + `<span class="pc-plate"><b class="fc-name">${st ? st.name : bench ? 'EMPTY' : 'ROOKIE'}</b>${own ? `<span class="pc-lv">LV ${lv}</span>` : ''}</span>`
      + (S ? `<span class="pc-stats">${S.map((v, i) => `<i><em>${v}</em>${SN[i]}</i>`).join('')}</span>` : '')
      + (o.energy != null ? `<span class="pc-en${o.energy < ENERGY_LOW ? ' low' : ''}"><i style="width:${Math.round(o.energy * 100)}%"></i></span>` : '')
      + (o.tag ? `<span class="fc-tag">${o.tag}</span>` : '') + (ready ? '<span class="pc-up">RANK UP</span>' : '') + '</button>';
  },
  /** swap the placeholder of each card for its portrait (wearing their outfit; the captain wears your look) */
  ports(root) {
    const d = Save.data, L = d.squadLook || {};
    for (const el of root.querySelectorAll('.fc-pt')) {
      const id = el.dataset.port, me = el.dataset.me === '1', big = !!el.closest('.lg');
      const cv = !id ? iconCanvas('smile', '#a4a9cf') : portraitCanvas(id, big ? 96 : 64, me ? Object.assign(lookFor(id, d.look), { sig: true, skin: SKIN_TONES[d.tone] }) : L[id] ? Object.assign(lookFor(id, L[id]), { sig: true }) : { sig: true });
      cv.className = 'px fc-face'; el.replaceWith(cv);
    }
  },
  /** every character you have (your own one is the captain, so it is not here) */
  roster(d) { const ids = d.styles.slice(); if (d.spunStyle && STYLES[d.spunStyle] && !ids.includes(d.spunStyle)) ids.push(d.spunStyle); return ids.filter((id) => STYLES[id] && id !== d.style); },
  /** who the 3D stage shows, and where */
  stage(id, spec) { Showcase.setStage(id, 'locker'); Showcase.preview(spec); },
  specFor(id) { const L = (Save.data.squadLook || {})[id] || {}, gk = !!(STYLES[id] && STYLES[id].gk); return { style: id, flow: L.flow || null, look: squadLookIds(L), number: L.n || (gk ? 1 : 7), pos: gk ? 'GK' : 'ST' }; },
  /** the PLAYER RANK bar: "RANK 3 · 140 / 240 XP" */
  rankBar(id) {
    const d = Save.data, g = Grow.of(d, id), max = g.lv >= GROW_MAX, need = Grow.need(g.lv);
    return `<div class="pr"><span class="pr-lv"><small>RANK</small>${g.lv}</span><div class="pr-xp"><span class="label">${max ? 'TOP RANK' : Math.min(g.xp, need) + ' / ' + need + ' XP'}</span><div class="xpbar"><i style="width:${max ? 100 : Math.min(100, g.xp / need * 100).toFixed(1)}%"></i></div></div></div>`;
  },
  render() {
    if (!$('tm-pitch')) return;
    const d = Save.data;
    for (const [k] of TM_TABS) { $('cl-' + k).hidden = k !== this.tab; $('cl-tab-' + k).setAttribute('aria-selected', String(k === this.tab)); }
    $('tm-ovr').innerHTML = `<span>TEAM OVR</span><b>${teamOvr(d)}</b>`;
    if (!$('cl-em-n')) $('cl-em').innerHTML = `<img class="px" alt="" src="${iconURL('emerald')}"><b id="cl-em-n"></b>`; // made once, so it can count up (UI.emShow)
    UI.emShow('cl-em-n');
    if (this.tab === 'room') this.renderRoom(); else if (this.tab === 'market') this.renderMarket(); else this.renderSquad();
  },
  renderSquad() {
    const d = Save.data, me = mySlot(d), st = STYLES[d.style];
    if (!this.sel || (this.sel[0] !== 'B' && !SQUAD_KEYS.includes(this.sel))) this.sel = SQUAD_KEYS.find((k) => k !== me) || 'ST';
    this.stage('cl-fit-squad', null); // the captain: your own player, as you look
    const ready = Grow.ready(d, d.style);
    $('cl-capinfo').innerHTML = `<div class="cp-head"><span class="cp-ovr">${ovrLv(d, d.style, me)}</span><div><span class="label">CAPTAIN · ${(SQUAD_SLOTS.find((x) => x[0] === me) || [0, me])[1]} · #${d.capNum || 10}</span><b class="cl-capname">${st.name}</b></div><span class="rar" data-r="${st.rarity}">${st.rarity.toUpperCase()}</span></div>`
      + this.rankBar(d.style)
      + `<span class="cl-capline">${d.flow && FLOWS[d.flow] ? 'FLOW ' + FLOWS[d.flow].name : 'NO FLOW'} · ${st.abilities.map((a) => esc(ABILITIES[a].name)).join(' · ')}</span>`
      + `<span class="cl-btns">${ready ? '<button class="btn small gold pr-go" id="cl-up" type="button">RANK UP</button>' : ''}<button class="btn small blue" id="cl-custom" type="button">CUSTOMISE</button><button class="btn small" id="cl-player" type="button">VIEW PLAYER</button><button class="btn small cp-change" id="cl-change" type="button">CHANGE CAPTAIN</button></span>`;
    const P = $('tm-pitch'); P.querySelectorAll('.fc-card').forEach((c) => c.remove());
    const order = SQUAD_KEYS.slice().sort((a, b) => TM_SPOTS[a][1] - TM_SPOTS[b][1]); // far cards first, so near ones sit on top
    P.insertAdjacentHTML('beforeend', order.map((k) => (k === me ? this.card(d.style, k, { me: true, xy: TM_SPOTS[k], sel: this.sel === k }) : this.card(d.squad[k] || 'ROOKIE', k, { xy: TM_SPOTS[k], sel: this.sel === k, filler: !d.squad[k] }))).join(''));
    $('tm-bench').innerHTML = [0, 1, 2].map((i) => this.card(d.squad.bench[i], 'B' + i, { sel: this.sel === 'B' + i })).join('');
    $('sq-auto').innerHTML = `AUTO SUBS: <b>${d.autoSubs === false ? 'OFF' : 'ON'}</b>`; $('sq-auto').classList.toggle('on', d.autoSubs !== false);
    this.layoutPitch();
    this.renderSel(d, me);
    const where = (id) => { const k = SQUAD_KEYS.find((x) => d.squad[x] === id); return k ? (k === 'WING' ? 'WG' : k) : (d.squad.bench || []).includes(id) ? 'BENCH' : ''; };
    const key = this.sel[0] === 'B' ? 'BENCH' : this.sel, ids = this.roster(d).sort((a, b) => ovrLv(d, b, key) - ovrLv(d, a, key));
    $('tm-roster').innerHTML = ids.map((id) => this.card(id, 'LIST', { attr: `data-pick="${id}" data-drag="${id}"`, stats: true, dim: this.sel !== me && !this.fits(id, this.sel), tag: where(id) || (STYLES[id].gk ? 'KEEPER' : '') })).join('') || '<p class="tm-note">NO OTHER CHARACTERS YET. GET THEM FROM SPINS, THE MARKET AND STORY MODE.</p>';
    $('tm-rnote').textContent = ids.length + (ids.length === 1 ? ' PLAYER' : ' PLAYERS') + (this.sel === me ? ' · TAP ONE TO MAKE THEM CAPTAIN' : ' · DRAG ONE ONTO A SPOT');
    this.ports($('tm-pitch')); this.ports($('tm-bench')); this.ports($('tm-roster'));
  },
  /** stand each pitch card on its spot of the tilted grass: the same sums as the CSS transform (perspective from the bottom
      edge, then rotateX), on the grass's untransformed box; nearer cards are bigger (--d) */
  layoutPitch() {
    const P = $('tm-pitch'), G = P && P.querySelector('.sq-grass'); if (!G || !G.offsetWidth) return;
    const gw = G.offsetWidth, gh = G.offsetHeight, gl = G.offsetLeft, gb = G.offsetTop + gh, th = TM_TILT * Math.PI / 180;
    for (const c of P.querySelectorAll('.fc-card[data-slot]')) {
      const xy = TM_SPOTS[c.dataset.slot]; if (!xy) continue;
      const dd = (1 - xy[1] / 100) * gh, s = TM_PERSP / (TM_PERSP + dd * Math.sin(th));
      c.style.left = (gl + gw / 2 + (xy[0] / 100 - 0.5) * gw * s).toFixed(1) + 'px'; c.style.top = (gb - dd * Math.cos(th) * s).toFixed(1) + 'px';
      c.style.setProperty('--d', (0.72 + 0.28 * s).toFixed(3));
    }
  },
  /** SQUAD: the spot you picked: who plays there, VIEW PLAYER, CUSTOMISE and TAKE OFF */
  renderSel(d, me) {
    const s = this.sel, nm = s[0] === 'B' ? 'BENCH ' + (+s.slice(1) + 1) : (SQUAD_SLOTS.find((x) => x[0] === s) || [0, s])[1], el = $('tm-sel'), id = this.at(d, s);
    if (s === me) { el.innerHTML = `<span class="label">${nm} · CAPTAIN</span><b>${STYLES[d.style].name}</b><span class="tm-note">Tap a player below (or drag one here) to make them captain. Drag your captain's card to move them to another spot.</span><span class="tm-selbtns"><button class="btn small blue" type="button" data-pv="CAPTAIN">VIEW PLAYER</button><button class="btn small" type="button" data-room="CAPTAIN">CUSTOMISE</button></span>`; return; }
    if (!id) { el.innerHTML = `<span class="label">${nm}</span><b>${s[0] === 'B' ? 'EMPTY' : 'ROOKIE'}</b><span class="tm-note">${s[0] === 'B' ? 'Nobody here yet.' : 'ROOKIE plays here until you pick someone.'} Tap a player below or drag one here.</span>`; return; }
    el.innerHTML = `<span class="label">${nm} · RATING ${ovrLv(d, id, s[0] === 'B' ? 'BENCH' : s)} · RANK ${Grow.lv(d, id)}${Grow.ready(d, id) ? ' · RANK UP READY' : ''}</span><b>${STYLES[id].name}</b><span class="tm-selbtns"><button class="btn small blue" type="button" data-pv="${id}">VIEW PLAYER</button><button class="btn small" type="button" data-room="${id}">CUSTOMISE</button><button class="btn small" type="button" data-cap="${id}">MAKE CAPTAIN</button><button class="btn small" id="tm-out" type="button">TAKE OFF</button></span>`;
  },
  /* ---------- VIEW PLAYER ---------- */
  openPlayer(who) { this.pvWho = who; this.renderPlayer(); $('pv').hidden = false; },
  renderPlayer() {
    const d = Save.data, who = this.pvWho; if (!who || $('pv').hidden && !this.pvWho) return;
    const cap = who === 'CAPTAIN', id = this.idOf(who), st = STYLES[id]; if (!st) return;
    const g = Grow.of(d, id), ready = Grow.ready(d, id), max = g.lv >= GROW_MAX, slot = cap ? mySlot(d) : SQUAD_KEYS.find((k) => d.squad[k] === id) || null;
    const L = cap ? null : (d.squadLook || {})[id] || {}, num = cap ? d.capNum || 10 : L.n || 0, fl = cap ? d.flow || null : L.flow || null;
    $('pv-card').innerHTML = this.card(id, slot || 'LIST', { attr: 'data-pvcard="1"', big: true, stats: true, me: cap, noUp: true });
    this.ports($('pv-card'));
    const flows = [null].concat(d.flows.filter((f) => FLOWS[f]));
    $('pv-info').innerHTML = `<span class="label">${cap ? 'CAPTAIN · YOU' : 'YOUR PLAYER'} · ${ROLES[st.role].name}</span><h2 class="pv-name">${st.name}</h2><span class="rar" data-r="${st.rarity}">${st.rarity.toUpperCase()}</span>
      <div class="pv-rank">${this.rankBar(id)}<button class="btn small ${ready ? 'gold pr-go' : ''}" id="pv-up" type="button" ${ready ? '' : 'disabled'}>${max ? 'TOP RANK' : ready ? 'RANK UP' : 'KEEP PLAYING'}</button></div>
      <p class="tm-note">XP comes from playing in your matches (subs for their minutes, goals too). Every rank: +1 rating, a little faster, harder shots.</p>
      <div class="pv-set"><span class="label">NUMBER</span><button class="btn small" type="button" data-num="-1" aria-label="lower number">-</button><b class="tm-n">${num || 'ANY'}</b><button class="btn small" type="button" data-num="1" aria-label="higher number">+</button></div>
      <div class="pv-set pv-flows"><span class="label">FLOW</span>${flows.map((f) => `<button class="btn small fl${(f || null) === fl ? ' on' : ''}" type="button" data-flow="${f || ''}" ${f ? `style="--fc:${FLOWS[f].color}"` : ''}>${f ? esc(FLOWS[f].name) : 'NO FLOW'}</button>`).join('')}</div>
      <div class="cl-btns"><button class="btn small blue" id="pv-clothes" type="button">CUSTOMISE CLOTHES</button>${cap ? '' : '<button class="btn small gold" id="pv-cap" type="button">MAKE CAPTAIN</button>'}</div>
      <h3>MOVES</h3><div class="pv-moves">${st.abilities.map((a) => `<div><b>${esc(ABILITIES[a].name)}</b><span>${esc(ABILITIES[a].desc || '')}</span></div>`).join('')}</div>`;
  },
  /* ---------- TEAM VIEW: the starters in 3D ---------- */
  openTeam() {
    const d = Save.data, me = mySlot(d), L = d.squadLook || {};
    const keys = [me].concat(['WING', 'MID', 'ST', 'DEF', 'GK'].filter((k) => k !== me));
    const specs = keys.map((k) => {
      if (k === me) return { style: d.style, look: d.look, number: d.capNum || 10, gk: me === 'GK', flow: d.flow, captain: true, k };
      const id = d.squad[k] || 'ROOKIE', sl = d.squad[k] ? L[id] || {} : {};
      return { style: id, look: squadLookIds(sl), number: sl.n || (k === 'GK' ? 1 : 0) || 2 + SQUAD_KEYS.indexOf(k) * 4, gk: k === 'GK', flow: sl.flow || null, k, filler: !d.squad[k] };
    });
    $('scr-team').hidden = true; $('tv').hidden = false;
    Showcase.setStage('tv-stage', 'locker'); Showcase.teamOpen(specs);
    $('tv-top').innerHTML = `<i class="tv-crest" id="tv-crest"></i><div><span class="label">MY CLUB · ${SQUAD_KEYS.length} STARTERS</span><h2>${esc(TEAM_OF(d.club).full)}</h2></div><div class="tm-ovr"><span>TEAM OVR</span><b>${teamOvr(d)}</b></div>`;
    const cr = crestCanvas(d.club, 56); cr.className = 'px tv-crest'; $('tv-crest').replaceWith(cr);
    $('tv-tags').innerHTML = specs.map((s) => { const st = STYLES[s.style], own = !s.filler; return `<div class="tv-tag${s.captain ? ' cap' : ''}" style="--rc:${s.filler ? '#9aa0b8' : RARITY_HEX[st.rarity]}"><b>${own ? ovrLv(d, s.style, s.k) : ovrOf(s.style, s.k)}</b><span>${st.name}</span><em>${s.captain ? 'CAPTAIN' : (SQUAD_SLOTS.find((x) => x[0] === s.k) || [0, s.k])[1]}${own ? ' · LV ' + Grow.lv(d, s.style) : ''}</em></div>`; }).join('');
    const bn = (d.squad.bench || []).filter((id) => STYLES[id]);
    $('tv-bench').innerHTML = `<span class="label">BENCH</span>${bn.map((id) => `<span class="tv-b" style="--rc:${RARITY_HEX[STYLES[id].rarity]}">${STYLES[id].name} <em>${ovrLv(d, id)}</em></span>`).join('') || '<span class="tm-note">EMPTY</span>'}`;
  },
  closeTeam() {
    if ($('tv').hidden) return;
    Showcase.teamClose(); $('tv').hidden = true; $('scr-team').hidden = UI.cur !== 'team';
    this.render();
  },
  /* ---------- LOCKER ROOM: clothes only ---------- */
  renderRoom() {
    const d = Save.data, ids = this.roster(d);
    if (!this.who || (this.who !== 'CAPTAIN' && !ids.includes(this.who))) this.who = 'CAPTAIN';
    if (!TM_OUTFIT.some((x) => x[0] === this.slot)) this.slot = 'hair';
    const cap = this.who === 'CAPTAIN', id = this.idOf(this.who), st = STYLES[id];
    this.stage('cl-fit-room', cap ? null : this.specFor(id));
    const row = (w, x, sub, on) => `<button class="lr-row${on ? ' on' : ''}" type="button" data-who="${w}" style="--rc:${RARITY_HEX[STYLES[x].rarity]}"><i class="fc-pt" data-port="${x}"${w === 'CAPTAIN' ? ' data-me="1"' : ''}></i><b>${STYLES[x].name}</b><span>${sub}</span><em class="lr-lv">LV ${Grow.lv(d, x)}</em></button>`;
    $('lr-list').innerHTML = [row('CAPTAIN', d.style, 'CAPTAIN · YOU', cap)].concat(ids.map((x) => row(x, x, ROLES[STYLES[x].role].name, x === id && !cap))).join('');
    this.ports($('lr-list'));
    $('lr-name').innerHTML = `<span class="label">${cap ? 'CAPTAIN · YOU' : ROLES[st.role].name}</span><b>${st.name}</b>`;
    $('lr-slots').innerHTML = TM_OUTFIT.map(([s, n]) => `<button class="tab" type="button" role="tab" data-lslot="${s}" aria-selected="${s === this.slot}">${n}</button>`).join('');
    const cur = this.worn(this.who, this.slot);
    $('lr-grid').innerHTML = this.options(this.slot).map((k) => { const K = SKINS[k]; return `<button class="lcard lr-item" type="button" data-wear="${k}" aria-pressed="${k === cur}" style="--rc:${K.base ? '#5a5f78' : RARITY_HEX[K.rarity]}"><span class="art"><span class="cv" data-skin="${k}"></span><span class="nm">${esc(K.name)}</span></span>${k === cur ? '<span class="lr-on">WEARING</span>' : ''}</button>`; }).join('');
    for (const el of document.querySelectorAll('#lr-grid .cv')) { const cv = skinCanvas(el.dataset.skin, 40); cv.className = 'px'; el.replaceWith(cv); }
  },
  /* ---------- MARKET ---------- */
  renderMarket() {
    const d = Save.data, offers = Market.list(d), mine = d.styles.filter((id) => Market.canSell(d, id));
    if (!this.mk || !(offers.some((o) => o.id === this.mk) || mine.includes(this.mk))) this.mk = (offers[0] || {}).id || mine[0] || null;
    const id = this.mk, st = id && STYLES[id];
    this.stage('cl-fit-market', st ? this.specFor(id) : null);
    $('mk-buy').innerHTML = offers.map((o) => `<div class="mk-row mk-offer${o.id === id ? ' on' : ''}">${this.card(o.id, 'LIST', { attr: `data-mk="see:${o.id}"`, stats: true, sel: o.id === id })}<span class="mk-price"><img class="px" alt="" src="${iconURL('emerald')}">${o.price}</span>${o.mine ? '<em class="mk-up">YOU SOLD THEM: PRICE UP</em>' : ''}${d.styles.includes(o.id) ? '<span class="tm-note">YOURS</span>' : `<button class="btn small ${d.emeralds >= o.price ? 'emerald' : ''}" type="button" data-mk="buy:${o.id}" ${d.emeralds >= o.price ? '' : 'disabled'}>${d.emeralds >= o.price ? 'BUY' : 'NEED ' + (o.price - d.emeralds)}</button>`}</div>`).join('') || '<p class="tm-note">NOTHING LEFT TODAY. COME BACK TOMORROW.</p>';
    $('mk-sell').innerHTML = mine.map((x) => `<div class="mk-row${x === id ? ' on' : ''}" style="--rc:${RARITY_HEX[STYLES[x].rarity]}"><button class="mk-see" type="button" data-mk="see:${x}"><i class="fc-pt" data-port="${x}"></i><b>${STYLES[x].name}</b><span>${STYLES[x].rarity.toUpperCase()} · ${ovrLv(d, x)} · LV ${Grow.lv(d, x)}</span></button><span class="mk-price"><img class="px" alt="" src="${iconURL('emerald')}">+${Market.sellPrice(d, x)}</span><button class="btn small" type="button" data-mk="sell:${x}">SELL</button></div>`).join('') || '<p class="tm-note">NOBODY TO SELL: YOUR CAPTAIN AND STORY CHARACTERS STAY.</p>';
    const off = offers.find((o) => o.id === id);
    $('mk-info').innerHTML = st ? `<div class="cp-head"><span class="cp-ovr">${ovrLv(d, id)}</span><div><span class="label">${ROLES[st.role].name}${off ? ' · ' + off.price + ' EMERALDS' : d.styles.includes(id) ? ' · YOURS' : ''}</span><b class="cl-capname">${st.name}</b></div><span class="rar" data-r="${st.rarity}">${st.rarity.toUpperCase()}</span></div><span class="cl-moves">${st.abilities.map((a) => `<i>${esc(ABILITIES[a].name)}</i>`).join('')}</span><span class="tm-note">${esc(st.blurb || '')}</span>` : '<span class="tm-note">PICK A PLAYER TO SEE THEM</span>';
    this.ports($('mk-buy')); this.ports($('mk-sell'));
  },
  /** the story screen's small version: the five cards and the OVR */
  mini() {
    const d = Save.data, me = mySlot(d);
    return `<div class="tm-mini">${SQUAD_KEYS.map((k) => (k === me ? this.card(d.style, k, { me: true }) : this.card(d.squad[k] || 'ROOKIE', k, { attr: `data-slot="${k}"`, filler: !d.squad[k] }))).join('')}</div>`;
  },
  /** SUBS in the pause menu: pick someone on the bench, then who comes off (the bars show how tired they are) */
  openSubs() { this.subPick = null; $('subs-msg').textContent = ''; this.renderSubs(); $('subs').hidden = false; },
  renderSubs(keepMsg) {
    const m = Game.match; if (!m) return;
    if (!keepMsg) $('subs-msg').textContent = m.subsLeft > 0 ? (this.subPick ? 'NOW PICK WHO COMES OFF' : 'PICK A PLAYER ON THE BENCH') + ' · ' + m.subsLeft + ' SUBS LEFT' + (m.autoSubs ? ' · AUTO SUBS ON' : '') : 'NO SUBS LEFT THIS MATCH';
    $('subs-bench').innerHTML = m.bench.map((id) => this.card(id, 'B0', { attr: `data-sub="${id}"`, sel: this.subPick === id, energy: 1, tag: 'FRESH' })).join('') || '<p class="tm-note">YOUR BENCH IS EMPTY. FILL IT IN MY CLUB.</p>';
    const on = m.players.map((p, i) => [p, i]).filter(([p]) => p.team === m.human.team && !p.isHuman && !p.isGK).sort((a, b) => a[0].energy - b[0].energy);
    $('subs-on').innerHTML = on.map(([p, i]) => this.card(p.styleId, SQUAD_OF[p.role] || 'MID', { attr: `data-off="${i}"`, filler: !p.mine, energy: m.fatigue ? p.energy : null, tag: m.fatigue ? (p.energy < 0.35 ? 'TIRED' : p.energy < ENERGY_LOW ? 'TIRING' : '') : '' })).join('');
    $('subs-on').classList.toggle('off', !this.subPick || m.subsLeft <= 0);
    this.ports($('subs-bench')); this.ports($('subs-on'));
  },
};
/** a club's names for the TEAM VIEW */
const TEAM_OF = (club) => { const c = CLUBS[club] || CLUBS.ROVERS; return { full: c.name, short: c.short }; };
