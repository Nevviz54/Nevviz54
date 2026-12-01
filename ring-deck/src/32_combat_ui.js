'use strict';
/* =========================================================
   32_combat_ui.js — interface do combate
   HUD (vida, energia, fôlego, momentum, hype, juiz, partes do
   corpo, intenção do oponente), palco com os lutadores, mão
   de cartas, minigames de pin / submissão / contagem de 10,
   reações, entrada (walkout), pausa e modo 2 jogadores.
   ========================================================= */
const CUI = {
  M: null, me: null, sel: null, turnRes: null, pending: [], inputOn: false, busy: false, paused: false,
  speedMult: 1, figEls: {}, figKey: {}, lastHuman: null, keyH: null, popOpen: false,

  /* ---------- início ---------- */
  async begin(M) {
    this.M = M; this.sel = null; this.pending = []; this.figEls = {}; this.figKey = {}; this.lastHuman = null; this.busy = false; this.paused = false; this.speedMult = M.vsHuman ? 1 : 2;
    this.me = Combat.humans(M)[0] || M.teams[0].legal;
    Stage.set({ tier: M.tier, label: M.label, color: M.color, ring: true, hype: .3 });
    Snd.crowdStart(.3); Snd.crowdLevel(.25 + M.tier * .06);
    this.renderShell(M);
    this.keyH = e => this.onKey(e);
    window.addEventListener('keydown', this.keyH);
    this.refresh(M);
    if (!M.skipWalkout) {
      const list = M.mt.rumble || M.fighters.length > 6 ? [] : M.fighters.slice().sort((a, b) => b.team - a.team).filter(f => f.mi === 0 || f.ctrl === 'human' || M.fighters.length <= 4);
      for (const f of list) { if (M.aborted) return; await this.walkout(f, M); }
      Music.endEntrance();
    }
    if (M.title) await this.banner(M, M.title.n, 'está em jogo!', '#f5c542');
    Snd.bell(3);
    await this.banner(M, MATCH_TYPES[M.type].n, M.mt.d, M.color);
    Snd.say(Settings.d.lang === 'en' ? 'Ring the bell!' : 'Toca o sino!');
    this.refresh(M);
  },
  renderShell(M) {
    UI.render(`<div class="cb">
      <div class="cb-top" id="cbTop"></div>
      <div class="stage" id="stage"><div class="stagehud" id="shud"></div><div id="figs"></div><div class="ref" id="ref">${Art.refSVG()}</div><div class="cblog" id="cblog"></div></div>
      <div class="cb-me" id="cbMe"></div>
      <div class="cb-hand" id="cbHand"><div id="cinfo"></div><div class="hand" id="hand"></div><div class="cb-actions" id="cbAct"></div></div>
    </div>`, {
      card: v => this.onCard(v),
      play: () => { const inst = this.me && this.me.hand.find(i => i.uid === this.sel); if (inst) this.onCard(inst.uid, true); },
      tgt: v => this.setTarget(v),
      end: () => this.endTurn(),
      acts: () => this.toggleActions(),
      act: v => this.doAction(v),
      sig: () => this.special('sig'),
      fin: () => this.special('fin'),
      pause: () => this.pause(),
      speed: () => { this.speedMult = this.speedMult >= 4 ? 1 : this.speedMult * 2; this.renderHud(this.M); },
      skipall: () => { this.M.fast = true; UI.toast('⏩ Simulando até o fim…'); },
      info: v => this.fighterInfo(v)
    }, {}, { back: () => this.pause() });
    setTimeout(() => this.ringBox(), 30);
    window.addEventListener('resize', this._rs = () => { this.ringBox(); this.renderFigs(this.M); });
  },
  ringBox() {
    const st = $('#stage'); if (!st) return;
    const r = st.getBoundingClientRect(), H = innerHeight;
    Stage.rb = [(r.top + r.height * .46) / H, (r.top + r.height * .9) / H];
  },
  /* ---------- desenho ---------- */
  refresh(M) {
    if (!M || !$('#cbTop')) return;
    try { this.renderTop(M); this.renderMe(M); this.renderHand(M); this.renderFigs(M); this.renderHud(M); } catch (e) { console.error(e); }
  },
  focusOpp(M) {
    const me = this.me;
    if (me && me.target && Combat.isActive(M, me.target)) return me.target;
    const o = me ? Combat.opps(M, me)[0] : null;
    return o || M.fighters.find(f => f !== me && Combat.isActive(M, f));
  },
  chips(f, M) {
    const C = [];
    const P = { center: 'Centro', corner: 'Corner', ropes: 'Cordas', top: 'Topo', outside: 'Fora', apron: 'Apron', ladder: 'Escada', cage: 'Jaula' };
    C.push(`<span class="chip">📍 ${P[f.pos] || f.pos}</span>`);
    if (f.st.down) C.push('<span class="chip bad">⬇ Caído</span>');
    if (f.st.stun) C.push('<span class="chip warn">💫 Atordoado</span>');
    if (f.st.bleed) C.push(`<span class="chip bad">${Settings.d.blood ? '🩸 Sangrando' : '✂️ Corte'} ${f.st.bleed}</span>`);
    if (f.st.blind) C.push('<span class="chip warn">🙈 Cego</span>');
    if (f.st.fury) C.push('<span class="chip warn">😡 Furioso</span>');
    if (f.st.exhausted) C.push('<span class="chip bad">😮‍💨 Exausto</span>');
    if (f.st.hold) C.push(`<span class="chip bad">🔒 ${esc(f.st.hold.n)}</span>`);
    if (f.st.block) C.push(`<span class="chip good">🛡️ ${f.st.block}</span>`);
    if (f.st.dodge) C.push('<span class="chip good">💨 Esquiva</span>');
    if (f.st.rope) C.push('<span class="chip good">🪢 Corda</span>');
    if (f.st.pinBoost) C.push(`<span class="chip bad">📌 +${Math.round(f.st.pinBoost * 100)}%</span>`);
    for (const p in f.injured) if (f.injured[p]) C.push(`<span class="chip bad">🦴 ${PART_N[p]}</span>`);
    if (f.heat > 0 && M.rules.dq) C.push(`<span class="chip ${f.heat >= 70 ? 'bad' : 'warn'}">👁 Juiz ${Math.round(Math.min(100, f.heat))}</span>`);
    if (f.reserved > 0 && f !== M.cur) C.push(`<span class="chip on">🔋 Reserva ${f.reserved}</span>`);
    if (f.climb > 0) C.push(`<span class="chip on">🪜 ${Math.round(f.climb)}%</span>`);
    if (f.countout > 0 && f.pos === 'outside') C.push(`<span class="chip bad">⏱ ${f.countout}</span>`);
    if (M.iron) C.push(`<span class="chip on">🏅 ${f.falls} queda(s)</span>`);
    return C.join('');
  },
  panel(f, M, isMe) {
    if (!f) return '';
    const momMk = '<span class="mk" style="left:50%"></span>';
    let intent = '';
    if (!isMe && f.intent && f.ctrl === 'cpu' && M.cur !== f) {
      const [ic, nm] = INTENT_N[f.intent.type] || ['❔', '?'];
      intent = `<div class="intent" title="Próxima ação">${ic} ${M.reveal && f.intent.n ? esc(f.intent.n) : nm}</div>`;
    }
    return `<div class="fpanel">
      <div class="fav" data-a="info" data-v="${f.id}">${Art.avatar(f.look, { pose: 'idle' })}</div>
      <div class="fmain">
        <div class="fname">${esc(f.name)} <span class="al ${f.align}">${f.align === 'heel' ? 'HEEL' : 'FACE'}</span>${f.ctrl === 'human' ? `<span class="chip on">🎮 J${f.player || 1}</span>` : ''}${M.cur === f ? '<span class="chip warn">▶ vez</span>' : ''}</div>
        <div class="fbars">
          ${UI.bar(f.hp, f.maxHp, { cls: 'hpb', label: `❤ ${Math.round(f.hp)}/${f.maxHp}` })}
          ${UI.bar(f.momentum, 100, { cls: 'momb', label: `⚡ ${Math.round(f.momentum)}${f.momentum >= 100 ? ' FIN!' : f.momentum >= 50 ? ' ASS.' : ''}` }).replace('</div>', momMk + '</div>')}
          ${UI.bar(f.stamina, f.maxStamina, { color: 'var(--stam)', label: `💨 Fôlego ${Math.round(f.stamina)}` })}
          ${UI.bar(f.hype, 100, { color: 'var(--hype)', label: `🔥 Hype ${Math.round(f.hype)}` })}
        </div>
        <div class="fstat">${this.chips(f, M)}</div>
      </div>
      <div class="fside">${Art.bodyMini(f.parts)}${intent}</div>
    </div>`;
  },
  renderTop(M) {
    const el = $('#cbTop'); if (!el) return;
    const me = this.me;
    const opps = M.fighters.filter(f => f !== me && f.team !== (me ? me.team : -1) || (me && f.team !== me.team));
    const others = M.fighters.filter(f => !me || f.team !== me.team);
    let chips = '';
    if (others.length > 1 || M.mt.tag) {
      const list = M.mt.tag ? M.fighters.filter(f => f !== me) : others;
      chips = `<div class="oppchips">${list.map(f => `<div class="oppchip ${me && me.target === f ? 'tg' : ''} ${f.elim || !f.entered || (M.mt.tag && !Combat.isActive(M, f)) ? 'out' : ''}" data-a="tgt" data-v="${f.id}">${Art.avatar(f.look)}<div><div>${esc(f.name.split(' ')[0])}${M.mt.tag && f.team === (me && me.team) ? ' 🤝' : ''}</div><div class="mhp"><i style="width:${f.hp / f.maxHp * 100}%"></i></div></div></div>`).join('')}</div>`;
    }
    el.innerHTML = chips + this.panel(this.focusOpp(M), M, false);
    void opps;
  },
  renderMe(M) { const el = $('#cbMe'); if (el) el.innerHTML = this.panel(this.me, M, true); },
  renderHand(M) {
    const el = $('#hand'), act = $('#cbAct'); if (!el) return;
    const f = this.me;
    const myTurn = this.inputOn && M.cur === f;
    if (!f) { el.innerHTML = ''; return; }
    if (!M.vsHuman) {
      el.innerHTML = `<div class="empty">CPU × CPU — assistindo. ${M.cur ? `Vez de <b>${esc(M.cur.name)}</b>.` : ''}</div>`;
      act.innerHTML = `<button class="btn sm iconbtn" data-a="pause">⏸</button><div class="grow"><button class="btn sm" data-a="speed">⏩ ${this.speedMult}×</button><button class="btn sm" data-a="skipall">⏭ Simular fim</button></div>`;
      $('#cinfo').innerHTML = '';
      return;
    }
    const cards = f.hand.map((i, idx) => {
      const chk = myTurn ? Combat.canPlay(M, f, i.def, f.target) : { ok: false };
      return cardHTML(i.def, { dis: !chk.ok, sel: this.sel === i.uid, react: !!i.def.ctr, cost: Combat.costOf(M, f, i.def), attrs: `data-a="card" data-v="${i.uid}" data-k="${idx + 1}"` });
    }).join('');
    el.innerHTML = cards || `<div class="empty">${myTurn ? 'Sem cartas na mão.' : 'Aguardando…'}</div>`;
    const pips = [];
    for (let i = 0; i < Math.max(f.maxEnergy, f.energy); i++) pips.push(`<i class="${i < f.energy ? 'on' : ''}"></i>`);
    for (let i = 0; i < f.reserved && !myTurn; i++) pips.push('<i class="res"></i>');
    const sigOk = myTurn && Combat.canPlay(M, f, f.sig, f.target).ok, finOk = myTurn && Combat.canPlay(M, f, f.fin, f.target).ok;
    act.innerHTML = `<button class="btn sm iconbtn" data-a="pause" title="Pausa (Esc)">⏸</button>
      <button class="btn sm" data-a="acts" ${myTurn ? '' : 'disabled'} title="Mover / ações (A)">🏃 ${t('actions')}</button>
      <div class="grow"><div class="energy" title="Energia">${pips.join('')}</div><span class="tiny dim">🂠${f.draw.length} ♻${f.discard.length}</span></div>
      <div class="sigfin"><button class="sigbtn ${sigOk ? 'ready' : ''}" data-a="sig" ${sigOk ? '' : 'disabled'} title="Assinatura (S) — 50 de momentum">⭐ ${esc(f.sig.n)}</button>
      <button class="sigbtn fin ${finOk ? 'ready' : ''}" data-a="fin" ${finOk ? '' : 'disabled'} title="Finalizador (F) — 100 de momentum">💥 ${esc(f.fin.n)}</button></div>
      <button class="btn sm pri" data-a="end" ${myTurn ? '' : 'disabled'} title="Encerrar turno (E)">${myTurn ? t('endturn') : '⏳'}</button>`;
    this.renderInfo(M);
  },
  renderInfo(M) {
    const box = $('#cinfo'); if (!box) return;
    const f = this.me;
    if (!this.sel || !f || !this.inputOn) { box.innerHTML = ''; return; }
    const inst = f.hand.find(i => i.uid === this.sel);
    if (!inst) { box.innerHTML = ''; return; }
    const chk = Combat.canPlay(M, f, inst.def, f.target);
    box.innerHTML = `<div class="cardinfo">${chk.ok ? `<button class="btn pri playbtn" data-a="play">▶ ${t('play')} ${esc(inst.def.n)}</button>` : `<div class="why">⛔ ${esc(chk.why)}</div>`}</div>`;
  },
  posXY(M, f) {
    const ffa = M.teams.length > 2;
    const act = M.fighters.filter(x => x.entered && !x.elim);
    let sx;
    if (!ffa) sx = f.team === 0 ? -1 : 1;
    else { const i = act.indexOf(f); sx = act.length <= 1 ? 0 : -1 + 2 * Math.max(0, i) / (act.length - 1); }
    const sg = sx < 0 ? -1 : 1;
    const crowded = act.length > 4;
    switch (f.pos) {
      case 'center': return { x: 50 + sx * (ffa ? (crowded ? 36 : 26) : 13), y: 84 - (ffa && crowded ? Math.abs(sx) * 6 : 0) };
      case 'corner': return { x: 50 + sg * 29, y: 64 };
      case 'ropes': return { x: 50 + sx * 11, y: 57 };
      case 'top': return { x: 50 + sg * 31, y: 47 };
      case 'outside': return { x: 50 + sg * (40 + Math.abs(sx) * 4), y: 101 };
      case 'apron': return { x: 50 + sg * 45, y: 68, small: true, ghost: true };
      case 'ladder': case 'cage': return { x: 50 + sx * 7, y: 46 - f.climb * .14 };
    }
    return { x: 50, y: 84 };
  },
  poseOf(M, f) {
    if (M.over && M.result && M.result.winner === f) return 'win';
    if (f.st.down) return 'down';
    if (f.pos === 'top') return 'crouch';
    if (f.pos === 'ladder' || f.pos === 'cage') return 'grab';
    if (f.st.stun || f.st.hold) return 'hurt';
    return 'idle';
  },
  renderFigs(M) {
    const box = $('#figs'); if (!box || !M) return;
    const act = M.fighters.filter(f => f.entered && !f.elim);
    const many = act.length > 4;
    const seen = new Set();
    for (const f of M.fighters) {
      if (!f.entered || (f.elim && !(M.over && M.result && M.result.winner === f))) continue;
      seen.add(f.id);
      let el = this.figEls[f.id];
      if (!el) { el = document.createElement('div'); el.className = 'ftr'; el.dataset.a = 'tgt'; el.dataset.v = f.id; box.appendChild(el); this.figEls[f.id] = el; }
      const p = this.posXY(M, f);
      el.style.left = p.x + '%'; el.style.top = p.y + '%';
      const tgt = f.target && f.target.entered && !f.target.elim ? this.posXY(M, f.target) : null;
      const flip = tgt ? tgt.x < p.x : p.x > 50;
      el.classList.toggle('flip', flip);
      el.classList.toggle('small', !!p.small || many);
      el.classList.toggle('ghost', !!p.ghost);
      el.classList.toggle('tg', !!(this.me && this.me.target === f && this.inputOn));
      el.style.zIndex = Math.round(p.y);
      const pose = this.poseOverride && this.poseOverride[f.id] || this.poseOf(M, f);
      const key = pose + (f.st.bleed && Settings.d.blood ? 'b' : '');
      if (this.figKey[f.id] !== key) {
        this.figKey[f.id] = key;
        el.innerHTML = Art.avatar(f.look, { pose, glow: f.ctrl === 'human' ? '#22d3ee' : null }) + `<div class="tagname">${esc(f.name.split(' ').slice(-1)[0])}</div>`;
      }
    }
    for (const id in this.figEls) if (!seen.has(id)) { this.figEls[id].remove(); delete this.figEls[id]; delete this.figKey[id]; }
    const ref = $('#ref');
    if (ref) { ref.style.left = '50%'; ref.style.top = M.ref.down ? '88%' : '60%'; ref.style.transform = M.ref.down ? 'translate(-50%,-100%) rotate(80deg)' : 'translate(-50%,-100%)'; ref.style.opacity = M.ref.distracted ? .5 : 1; }
  },
  renderHud(M) {
    const el = $('#shud'); if (!el) return;
    const ti = M.iron ? `<span class="chip on">⏱ ${Math.min(M.round, M.iron.limit)}/${M.iron.limit} min</span>` : `<span class="chip">Rodada ${M.round}</span>`;
    const props = [M.props.table ? '<span class="chip warn">🪵 Mesa</span>' : '', M.props.ladder ? '<span class="chip warn">🪜 Escada</span>' : '', M.ref.down ? '<span class="chip bad">🧑‍⚖️ Juiz KO</span>' : '', M.ref.distracted ? '<span class="chip warn">🧑‍⚖️ Distraído</span>' : ''].join('');
    const rum = M.mt.rumble ? `<span class="chip on">Entraram ${M.fighters.filter(f => f.entered).length}/30 · Restam ${M.fighters.filter(f => !f.elim).length}</span>` : '';
    el.innerHTML = `<div class="row gap4 wrapr">${ti}${rum}${props}</div><div class="row gap4">${M.title ? '<span class="chip warn">🏆 Título</span>' : ''}${!M.vsHuman ? `<span class="chip on" style="pointer-events:auto" data-a="speed">⏩ ${this.speedMult}×</span>` : ''}</div>`;
  },
  /* ---------- entrada do jogador ---------- */
  async humanTurn(M, f) {
    if (M.hotseat && this.lastHuman != null && this.lastHuman !== f.player) await this.handoff(f);
    this.lastHuman = f.player;
    this.me = f;
    this.inputOn = true; this.sel = null;
    if (!f.target || !Combat.isActive(M, f.target)) f.target = Combat.opps(M, f)[0] || null;
    this.refresh(M);
    return new Promise(res => {
      this.turnRes = () => { this.inputOn = false; this.turnRes = null; this.sel = null; this.closePop(); res(); };
    });
  },
  async turnStart(M, f) {
    if (f.ctrl === 'human') this.me = f;
    this.refresh(M);
    if (M.fast) return;
    if (f.ctrl === 'human') { Snd.tick(); await this.banner(M, M.hotseat ? `Vez do Jogador ${f.player}` : t('yourturn'), f.st.hold ? 'Preso na submissão!' : '', '#22d3ee'); }
    else await this.wait(M, 200);
  },
  endTurnNow(M, f) { if (this.turnRes && this.me === f) this.turnRes(); },
  stopInput(M) { if (this.turnRes) this.turnRes(); this.closePop(); this.pending.slice().forEach(fn => fn()); this.pending = []; },
  async onCard(uid, force) {
    const M = this.M, f = this.me;
    if (!this.inputOn || this.busy || M.cur !== f) {
      const inst = f && f.hand.find(i => i.uid === uid);
      if (inst) UI.modal({ html: `<div class="row" style="justify-content:center">${cardHTML(inst.def, { size: 'big' })}</div>`, buttons: [{ label: 'Fechar', value: 1 }] });
      return;
    }
    const inst = f.hand.find(i => i.uid === uid); if (!inst) return;
    if (this.sel !== uid && !force) { this.sel = uid; Snd.card(); this.renderHand(M); return; }
    const chk = Combat.canPlay(M, f, inst.def, f.target);
    if (!chk.ok) { UI.toast('⛔ ' + chk.why); Snd.error(); return; }
    await this.run(() => Combat.play(M, f, inst, f.target));
  },
  async special(slot) {
    const M = this.M, f = this.me;
    if (!this.inputOn || this.busy) return;
    const chk = Combat.canPlay(M, f, f[slot], f.target);
    if (!chk.ok) { UI.toast('⛔ ' + chk.why); return; }
    await this.run(() => Combat.playSpecial(M, f, slot, f.target));
  },
  async run(fn) {
    this.busy = true; this.sel = null; this.closePop();
    try { await fn(); } catch (e) { console.error(e); }
    this.busy = false;
    this.refresh(this.M);
  },
  endTurn() {
    if (!this.inputOn || this.busy) return;
    const f = this.me;
    if (f.energy > 0 && f.hand.some(i => i.def.ctr)) UI.toast(`🔋 ${Math.min(3, f.energy)} de energia reservada para reações.`);
    if (this.turnRes) this.turnRes();
  },
  setTarget(id) {
    const M = this.M, f = this.me; if (!f) return;
    const t = M.fighters.find(x => x.id === id);
    if (!t) return;
    if (t.team === f.team || !Combat.isActive(M, t)) { this.fighterInfo(id); return; }
    f.target = t; Snd.tick();
    this.refresh(M);
  },
  fighterInfo(id) {
    const M = this.M; const f = M.fighters.find(x => x.id === id); if (!f) return;
    const s = f.stats;
    const deck = M.reveal && f.ctrl === 'cpu' && this.me && f.team !== this.me.team ? `<h3 class="h3 mt12">Deck (fitas estudadas)</h3><div class="cardgrid">${f.deck.map(c => cardHTML(c, { size: 'mini' })).join('')}</div>` : '';
    UI.modal({ title: esc(f.name), wide: !!deck, html: `<div class="row"><div style="width:90px;height:130px">${Art.avatar(f.look, { pose: 'taunt' })}</div><div class="grow"><div class="stat6">
      ${[['Força', s.str], ['Velocidade', s.spd], ['Técnica', s.tec], ['Resistência', s.res], ['Carisma', s.cha], ['Resiliência', s.resil]].map(([n, v]) => `<div class="s">${n}<br><b>${v}</b></div>`).join('')}
      </div><p class="small dim">${STYLES[f.style] ? STYLES[f.style].n : ''} · ${f.align === 'heel' ? 'Heel' : 'Face'}<br>⭐ ${esc(f.sig.n)} · 💥 ${esc(f.fin.n)} (${KIND_N[f.fin.kind]})</p>
      <div class="kv"><span>Cabeça</span><span>${f.parts.head}</span><span>Braços</span><span>${f.parts.arms}</span><span>Tronco</span><span>${f.parts.torso}</span><span>Pernas</span><span>${f.parts.legs}</span></div></div></div>${deck}` });
  },
  toggleActions() {
    if (this.popOpen) { this.closePop(); return; }
    const M = this.M, f = this.me; if (!this.inputOn) return;
    const A = Combat.actions(M, f);
    const box = document.createElement('div'); box.className = 'popmenu'; box.id = 'popm';
    box.innerHTML = `<div class="tiny dim">1º movimento do turno é grátis; os seguintes custam 1.</div>` + A.map(a => `<button class="btn sm ${a.ok ? '' : 'off'}" data-a="act" data-v="${a.id}"><span>${esc(a.n)}${a.cost ? ` <span class="cyan">(${a.cost}⚡)</span>` : ''}</span><small>${esc(a.ok ? a.desc : a.why)}</small></button>`).join('') || '<div class="small dim">Nenhuma ação.</div>';
    $('#cbHand').appendChild(box); this.popOpen = true;
  },
  closePop() { const p = $('#popm'); if (p) p.remove(); this.popOpen = false; },
  async doAction(id) {
    const M = this.M, f = this.me; if (!this.inputOn || this.busy) return;
    const a = Combat.actions(M, f).find(x => x.id === id);
    if (!a || !a.ok) { UI.toast('⛔ ' + (a ? a.why : 'Indisponível')); return; }
    await this.run(() => Combat.doAction(M, f, id, f.target));
  },
  onKey(e) {
    const M = this.M; if (!M || M.over) return;
    if ($('.mg', UI.layer) || $('.modal-back', UI.layer) || $('.walk', UI.layer)) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { e.preventDefault(); this.pause(); return; }
    if (!this.inputOn) return;
    if (/^[1-9]$/.test(k)) { const i = this.me.hand[+k - 1]; if (i) this.onCard(i.uid); }
    else if (k === ' ' || k === 'enter') { e.preventDefault(); if (this.sel) this.onCard(this.sel, true); }
    else if (k === 'e') this.endTurn();
    else if (k === 'a') this.toggleActions();
    else if (k === 's') this.special('sig');
    else if (k === 'f') this.special('fin');
    else if (k === 'tab') { e.preventDefault(); const o = Combat.opps(M, this.me); if (o.length) { const i = o.indexOf(this.me.target); this.me.target = o[(i + 1) % o.length]; this.refresh(M); } }
  },
  /* ---------- animação e feedback ---------- */
  async wait(M, ms) {
    if (M.fast) return;
    const humanInvolved = M.cur && M.cur.ctrl === 'human' || (M.cur && M.cur.target && M.cur.target.ctrl === 'human');
    const mult = (M.vsHuman && !humanInvolved && M.fighters.length > 2 ? 2.5 : 1) * this.speedMult * Settings.speed();
    await sleep(ms / mult);
    while (this.paused && !M.aborted) await sleep(120);
  },
  toast(M, msg) { if (M.cur && M.cur.ctrl === 'human') { UI.toast('⛔ ' + msg); Snd.error(); } },
  log(M, text) {
    if (M.fast) return;
    const el = $('#cblog'); if (!el) return;
    const d = document.createElement('div'); d.textContent = text; el.appendChild(d);
    while (el.children.length > 3) el.firstChild.remove();
  },
  figCenter(f) {
    const el = this.figEls[f.id], st = $('#stage');
    if (!el || !st) return { x: innerWidth / 2, y: innerHeight / 2 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * .35 };
  },
  float(M, f, text, cls = 'dmg') {
    if (M.fast || !f) return;
    const st = $('#stage'), el = this.figEls[f.id]; if (!st || !el) return;
    const sr = st.getBoundingClientRect(), r = el.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'floater ' + cls; d.textContent = text;
    d.style.left = (r.left + r.width / 2 - sr.left + rand(-12, 12)) + 'px'; d.style.top = (r.top - sr.top + r.height * .1) + 'px';
    st.appendChild(d); setTimeout(() => d.remove(), 1100);
  },
  banner(M, text, sub = '', color = '') {
    if (M.fast) return Promise.resolve();
    const st = $('#stage'); if (!st) return Promise.resolve();
    $$('.banner', st).forEach(b => b.remove());
    const b = document.createElement('div'); b.className = 'banner'; if (color) b.style.setProperty('--bc', color);
    b.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : '');
    st.appendChild(b); setTimeout(() => b.remove(), 1450 / Settings.speed());
    return this.wait(M, 900);
  },
  fx(M, f, kind) { if (M.fast) return; const c = this.figCenter(f); if (kind === 'blood') FX.blood(c.x, c.y); },
  crowd(M, lvl) { Snd.crowdLevel(.2 + lvl * .9); Stage.hype = lvl; },
  setPose(f, pose) { this.poseOverride = this.poseOverride || {}; this.poseOverride[f.id] = pose; this.renderFigs(this.M); },
  clearPose(f) { if (this.poseOverride) delete this.poseOverride[f.id]; this.renderFigs(this.M); },
  async cardPlayed(M, f, def, tgt) {
    if (M.fast) return;
    Snd.card();
    this.refresh(M);
    if (Settings.gfx('cardAnim') && (f.ctrl === 'human' || M.vsHuman)) {
      const st = $('#stage');
      if (st) {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:absolute;left:50%;top:6%;transform:translateX(-50%) scale(.85);z-index:8;pointer-events:none;transition:opacity .3s, transform .3s';
        wrap.innerHTML = cardHTML(def, {});
        st.appendChild(wrap);
        setTimeout(() => { wrap.style.opacity = '0'; wrap.style.transform = 'translateX(-50%) scale(.6) translateY(30px)'; }, 520 / Settings.speed());
        setTimeout(() => wrap.remove(), 900 / Settings.speed());
      }
    }
    await this.wait(M, 330);
  },
  async anim(M, f, t, kind) {
    if (M.fast) return;
    const el = this.figEls[f.id];
    const pose = kind === 'aerial' ? 'fly' : kind === 'grapple' || kind === 'sub' ? 'grab' : 'attack';
    this.setPose(f, pose);
    if (el && t) {
      const a = this.posXY(M, f), b = this.posXY(M, t);
      el.style.setProperty('--ld', (b.x > a.x ? 1 : -1) * (kind === 'aerial' ? 50 : 30) + 'px');
      el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge');
    }
    if (kind === 'aerial') Snd.whoosh();
    await this.wait(M, 240);
    this.clearPose(f);
    if (el) el.classList.remove('lunge');
  },
  async hit(M, att, tgt, d, part, o) {
    if (M.fast) { return; }
    const el = this.figEls[tgt.id];
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    const c = this.figCenter(tgt);
    const k = o.kind;
    if (k === 'bleed') { this.float(M, tgt, '-' + d, 'dmg'); FX.blood(c.x, c.y); await this.wait(M, 160); this.refresh(M); return; }
    this.float(M, tgt, d > 0 ? '-' + d : '0', d >= 15 ? 'crit' : 'dmg');
    if (k === 'grapple' || (o.def && (o.def.t === 'fin' || o.def.t === 'sig') && k !== 'strike')) { Snd.slam(.6 + d / 25); FX.dust(c.x, c.y + 40, d / 12); }
    else if (k === 'weapon') { Snd.chair(); FX.sparks(c.x, c.y, 1.3); }
    else if (k === 'aerial') { Snd.slam(.8 + d / 25); FX.dust(c.x, c.y + 40, 1); }
    else if (k === 'sub') { Snd.hit(.4); FX.sweat(c.x, c.y); }
    else { Snd.hit(.4 + d / 14); FX.sparks(c.x, c.y, .5 + d / 20); FX.sweat(c.x, c.y); }
    if (d >= 10) FX.shake(Math.min(16, d / 1.6), .3);
    if (d >= 18) Snd.gasp();
    this.refresh(M);
    await this.wait(M, o.multi ? 140 : 260);
    if (el) el.classList.remove('hit');
  },
  async miss(M, f, t, def) { if (M.fast) return; this.float(M, t || f, 'ERROU!', 'miss'); Snd.whoosh(); if (def.t === 'aerial') { Snd.slam(.6); Snd.gasp(); } await this.wait(M, 380); },
  async reactFx(M, tgt, att, def) {
    if (M.fast) return;
    Snd.whoosh(); const c = this.figCenter(tgt); FX.sparks(c.x, c.y, .8);
    await this.banner(M, def.n + '!', tgt.name, '#14b8a6');
  },
  /* contagem animada quando a CPU está sendo pinada */
  async pinShow(M, att, tgt, res, mode = 'pin') {
    if (M.fast) return;
    const st = $('#stage'); if (!st) return;
    this.setPose(att, 'crouch');
    const max = mode === 'ten' ? 10 : 3;
    const upto = res.kicked ? Math.min(res.count, max - 1) : max;
    const el = document.createElement('div'); el.className = 'banner'; el.style.animation = 'none'; el.style.opacity = '1';
    st.appendChild(el);
    const stepMs = mode === 'ten' ? 260 : 520;
    for (let i = 1; i <= upto; i++) {
      el.innerHTML = `${i}${i === max ? '!' : ''}<small>${mode === 'ten' ? 'Contagem de 10' : 'Pin em ' + esc(tgt.name)}</small>`;
      Snd.countSlap();
      if (mode !== 'ten' || i % 3 === 0 || i === upto) Snd.say(String(i), { rate: 1.3, interrupt: true });
      await this.wait(M, stepMs);
    }
    if (res.kicked) { el.innerHTML = `${mode === 'ten' ? 'DE PÉ!' : 'KICKOUT!'}<small>${esc(tgt.name)} ${res.count >= 2 ? 'escapa no 2!' : 'escapa'}</small>`; if (res.count >= 2) { Snd.cheer(1.2); FX.shake(6); } }
    await this.wait(M, 600);
    el.remove();
    this.clearPose(att);
  },
  async subShow(M, att, tgt, res, h) {
    if (M.fast) return;
    this.setPose(att, 'grab'); this.setPose(tgt, 'hurt');
    const txt = res === 'tap' ? 'BATEU!' : res === 'escape' ? 'ESCAPOU!' : 'AGUENTA!';
    await this.banner(M, h.n, `${tgt.name}: ${txt}`, '#eab308');
    this.clearPose(att); this.clearPose(tgt);
  },
  /* ---------- minigame de pin / contagem de 10 ---------- */
  pinGame(M, att, tgt, P, mode = 'pin') {
    return new Promise(res => {
      const D = DIFFS[M.diff] || DIFFS.pro;
      let zone = clamp((1 - P) * .42 * D.zone + .035, .04, .5);
      let z0 = rand(.05, .95 - zone);
      const counts = mode === 'ten' ? 10 : 3;
      const step = (mode === 'ten' ? 720 : 1080) / Math.max(.75, Math.min(1.25, Settings.speed()));
      const freq = (.85 + P * .7) / Math.sqrt(D.zone);
      const el = document.createElement('div'); el.className = 'mg';
      el.innerHTML = `<div class="lbl">${mode === 'ten' ? 'LEVANTE-SE!' : 'ESCAPE DO PIN!'}</div><div class="hint">${esc(att.name)} ${mode === 'ten' ? 'espera você ficar no chão' : 'faz o pin em ' + esc(tgt.name)}${M.hotseat ? ` — <b>Jogador ${tgt.player}</b>` : ''}</div>
        <div class="count pop">1</div><div class="tbar"><div class="zone"></div><div class="mark"></div></div>
        <div class="hint">Toque (ou ESPAÇO) quando o marcador estiver no verde.${mode === 'pin' ? '<br>Escapar no <b>2</b> = near fall: +hype e +momentum!' : ''}</div>`;
      UI.layer.appendChild(el);
      const zEl = $('.zone', el), mEl = $('.mark', el), cEl = $('.count', el), bar = $('.tbar', el);
      const drawZone = () => { zEl.style.left = (z0 * 100) + '%'; zEl.style.width = (zone * 100) + '%'; };
      drawZone();
      let count = 1, x = 0, done = false, lock = 0, raf = 0;
      const t0 = performance.now();
      Snd.countSlap();
      const loop = now => {
        if (done) return;
        const ph = ((now - t0) / 1000 * freq) % 1;
        x = ph < .5 ? ph * 2 : 2 - ph * 2;
        mEl.style.left = (x * 100) + '%';
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      const timer = setInterval(() => {
        if (done) return;
        count++;
        if (count > counts) { finish(false); return; }
        cEl.textContent = count + (count === counts ? '!' : ''); cEl.classList.remove('pop'); void cEl.offsetWidth; cEl.classList.add('pop');
        Snd.countSlap();
        if (mode !== 'ten' || count % 3 === 0) Snd.say(String(count), { rate: 1.3, interrupt: true });
      }, step);
      const tap = ev => {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        if (done) return;
        const now = performance.now(); if (now < lock) return;
        if (x >= z0 && x <= z0 + zone) finish(true);
        else { zone = Math.max(.025, zone * .7); z0 = clamp(z0 + rand(-.1, .1), .02, .98 - zone); drawZone(); lock = now + 260; Snd.error(); bar.classList.remove('missf'); void bar.offsetWidth; bar.classList.add('missf'); }
      };
      const key = e => { if (e.key === ' ' || e.key === 'Enter') tap(e); };
      el.addEventListener('pointerdown', tap);
      window.addEventListener('keydown', key);
      const finish = kicked => {
        if (done) return; done = true;
        clearInterval(timer); cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        const near = kicked && count >= (mode === 'ten' ? 8 : 2);
        cEl.textContent = kicked ? (mode === 'ten' ? 'DE PÉ!' : 'KICKOUT!') : (mode === 'ten' ? 'NOCAUTE!' : '3!');
        if (kicked) { Snd.cheer(near ? 1.4 : .8); if (near) FX.shake(8); } else Snd.bell(3);
        this.pending = this.pending.filter(p => p !== abort);
        setTimeout(() => { el.remove(); res({ kicked, count: kicked ? (mode === 'ten' ? count : Math.min(2, count)) : counts }); }, 650);
      };
      const abort = () => finish(true);
      this.pending.push(abort);
    });
  },
  /* ---------- minigame de submissão (tocar rápido) ---------- */
  subGame(M, att, tgt, T, h) {
    return new Promise(res => {
      const D = DIFFS[M.diff] || DIFFS.pro;
      let escv = 0, pain = 0, done = false, raf = 0;
      const dur = 4600;
      const painRate = (T * 42 + 6) / Math.sqrt(D.zone);
      const add = 7.5 * (1 + (tgt.stats.resil - 50) / 200) * Math.sqrt(D.zone);
      const el = document.createElement('div'); el.className = 'mg';
      el.innerHTML = `<div class="lbl">${esc(att.name)} aplica ${esc(h.n)}!</div><div class="hint">Toque rápido para escapar${tgt.pos === 'ropes' ? '' : ' ou chegar às cordas'}!${M.hotseat ? ` — <b>Jogador ${tgt.player}</b>` : ''}</div>
        <div class="mash"><div class="small">ESCAPE</div><div class="bar lg"><i id="mgE" style="--c:var(--cyan)"></i></div>
        <div class="small">DOR</div><div class="bar lg"><i id="mgP" style="--c:var(--red)"></i></div>
        <div class="bar"><i id="mgT" style="--c:#888;width:100%"></i></div>
        <button class="tapbtn">TOQUE!</button></div>`;
      UI.layer.appendChild(el);
      const E = $('#mgE', el), Pn = $('#mgP', el), Tm = $('#mgT', el);
      E.style.transition = Pn.style.transition = Tm.style.transition = 'none';
      const t0 = performance.now(); let last = t0;
      const loop = now => {
        if (done) return;
        const dt = (now - last) / 1000; last = now;
        escv = Math.max(0, escv - 4 * dt); pain += painRate * dt;
        E.style.width = escv + '%'; Pn.style.width = Math.min(100, pain) + '%'; Tm.style.width = Math.max(0, 100 - (now - t0) / dur * 100) + '%';
        if (escv >= 100) return finish('escape');
        if (pain >= 100) return finish('tap');
        if (now - t0 > dur) return finish('endure');
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      const tap = ev => { if (ev) { ev.preventDefault(); ev.stopPropagation(); } if (done) return; escv += add; Snd.tick(); };
      const key = e => { if (e.key === ' ' || e.key === 'Enter' || e.key.length === 1) tap(e); };
      el.addEventListener('pointerdown', tap);
      window.addEventListener('keydown', key);
      const finish = r => {
        if (done) return; done = true;
        cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        $('.lbl', el).textContent = r === 'escape' ? 'ESCAPOU!' : r === 'tap' ? 'DESISTIU…' : 'AGUENTOU!';
        if (r === 'escape') Snd.cheer(1); else if (r === 'tap') Snd.bell(3);
        this.pending = this.pending.filter(p => p !== abort);
        setTimeout(() => { el.remove(); res(r); }, 600);
      };
      const abort = () => finish('escape');
      this.pending.push(abort);
    });
  },
  /* ---------- pergunta de reação (turno do oponente) ---------- */
  askReact(M, tgt, att, card, opts) {
    if (M.fast) return Promise.resolve(opts[0]);
    return new Promise(res => {
      const [ic, tn] = INTENT_N[card.t === 'sig' || card.t === 'fin' ? card.t : cardKind(card)] || ['❔', card.t];
      const el = document.createElement('div'); el.className = 'mg'; el.style.cursor = 'default';
      el.innerHTML = `<div class="lbl">⚠️ ${esc(att.name)} vai usar<br><span class="gold">${ic} ${esc(card.n)}</span> (${tn})</div>
        <div class="hint">${M.hotseat ? `<b>Jogador ${tgt.player}</b>, ` : ''}reagir com a energia reservada (🔋 ${tgt.reserved})?</div>
        <div class="row" style="flex-wrap:wrap;justify-content:center;gap:10px">${opts.map((o, i) => cardHTML(o.def, { attrs: `data-ri="${i}"` })).join('')}</div>
        <div class="bar" style="width:min(80vw,400px)"><i id="rqT" style="--c:var(--cyan);width:100%;transition:none"></i></div>
        <button class="btn" data-ri="-1">Não reagir</button>`;
      UI.layer.appendChild(el);
      let done = false; const t0 = performance.now(), dur = 6500 / Settings.d.textSpeed;
      const T = $('#rqT', el);
      const iv = setInterval(() => { const p = 1 - (performance.now() - t0) / dur; T.style.width = Math.max(0, p * 100) + '%'; if (p <= 0) finish(null); }, 60);
      el.addEventListener('click', ev => { const b = ev.target.closest('[data-ri]'); if (!b) return; Snd.click(); const i = +b.dataset.ri; finish(i >= 0 ? opts[i] : null); });
      const finish = v => { if (done) return; done = true; clearInterval(iv); el.remove(); this.pending = this.pending.filter(p => p !== abort); res(v); };
      const abort = () => finish(null);
      this.pending.push(abort);
    });
  },
  handoff(f) {
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'scene';
      el.innerHTML = `<div class="big" style="color:var(--cyan)">Vez do Jogador ${f.player}</div><div class="sub">${esc(f.name)} — passe o aparelho e toque quando estiver pronto.</div><div class="av">${Art.avatar(f.look, { pose: 'taunt' })}</div>`;
      UI.layer.appendChild(el);
      el.addEventListener('click', () => { el.remove(); res(); });
    });
  },
  /* ---------- entrada do lutador (walkout) ---------- */
  walkout(f, M) {
    return new Promise(res => {
      const tier = M.tier;
      const tr = Music.get(f.song) || pick(Music.tracks.filter(x => !x.imported));
      const el = document.createElement('div'); el.className = 'walk';
      el.style.setProperty('--wc', f.look.c1);
      el.innerHTML = `<canvas></canvas>${tier >= 4 ? `<div class="tron">${esc(f.name)}</div>` : ''}${tier === 0 ? '<div class="speaker">📻</div>' : ''}
        <div class="fig">${Art.avatar(f.look, { pose: 'taunt', glow: f.look.c1 })}</div>
        <div class="who">${f.nick ? `<div class="nick">"${esc(f.nick)}"</div>` : ''}<div class="nm">${esc(f.name)}</div><div class="song">♪ ${esc(tr ? tr.n : '')} ${tier === 0 ? '· (caixa de som chiando)' : ''}</div>${f.pose ? `<div class="song">Pose: ${esc(f.pose)}</div>` : ''}${f.catchphrase ? `<div class="song gold">“${esc(f.catchphrase)}”</div>` : ''}</div>
        <div class="skiph">toque para pular ›</div>`;
      UI.layer.appendChild(el);
      if (tr) Music.entrance(tr.id);
      if (tier === 0) Snd.staticCrackle(3.5);
      const cv = $('canvas', el), c = cv.getContext('2d');
      const dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      let done = false, raf = 0; const t0 = performance.now();
      const draw = now => {
        if (done) return;
        const t = (now - t0) / 1000, W = cv.width, H = cv.height;
        c.fillStyle = tier === 0 ? '#0b1020' : '#05040a'; c.fillRect(0, 0, W, H);
        if (tier === 0) { c.fillStyle = '#2b1d10'; c.fillRect(0, H * .7, W, H * .3); c.fillStyle = 'rgba(253,230,138,' + (.15 + .1 * Math.sin(t * 9)) + ')'; c.beginPath(); c.arc(W * .5, H * .3, W * .25, 0, 6.28); c.fill(); }
        if (tier >= 1) {
          c.globalCompositeOperation = 'lighter';
          const n = tier >= 4 ? 6 : tier >= 2 ? 3 : 1;
          for (let i = 0; i < n; i++) {
            const x0 = W * (i + .5) / n, sw = Math.sin(t * (1 + i * .3) + i) * W * .3;
            const g = c.createLinearGradient(x0, 0, x0 + sw, H);
            g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.35)' : hexA(f.look.c1, .45)); g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 6, 0); c.lineTo(x0 + sw - W * .12, H); c.lineTo(x0 + sw + W * .12, H); c.lineTo(x0 + 6, 0); c.fill();
          }
          c.globalCompositeOperation = 'source-over';
        }
        if (tier >= 3 && Settings.gfx('particles')) { for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(200,200,220,.06)'; c.beginPath(); c.arc((i * 97 + t * 40) % W, H * .78 + Math.sin(t + i) * 30, 80 * dpr, 0, 6.28); c.fill(); } }
        if (tier >= 4 && Math.sin(t * 14) > .96 && Settings.gfx('glow')) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, W, H); }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      const say = f.nick ? `${f.nick}! ${f.name}!` : `${f.name}!`;
      const tA = setTimeout(() => Snd.say(say, { rate: .95, pitch: .7 }), 500);
      const tB = tier >= 4 ? setTimeout(() => { FX.pyro(innerWidth * .15, innerHeight); FX.pyro(innerWidth * .85, innerHeight); Snd.pyro(); Snd.cheer(1.3); }, 1100) : setTimeout(() => Snd.cheer(.3 + tier * .2), 900);
      const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearTimeout(tA); clearTimeout(tB); clearTimeout(tC); el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => { el.remove(); res(); }, 300); };
      const tC = setTimeout(finish, (tier >= 4 ? 4200 : tier >= 2 ? 3400 : 2800) / Settings.speed());
      el.addEventListener('click', finish);
    });
  },
  /* ---------- pausa ---------- */
  async pause() {
    const M = this.M; if (!M || M.over || this.paused) return;
    this.paused = true;
    const v = await UI.modal({
      title: '⏸ ' + t('paused'), html: `<div class="col pause">
        <button class="btn pri" data-a="go" data-v="cont">▶ ${t('continue')}</button>
        <button class="btn" data-a="go" data-v="set">⚙️ ${t('settings')}</button>
        <button class="btn" data-a="go" data-v="skip">⏭ ${t('skipsong')}</button>
        <button class="btn" data-a="go" data-v="tut">🎓 ${t('quicktut')}</button>
        ${M.vsHuman ? `<button class="btn danger" data-a="go" data-v="forfeit">🏳️ ${t('forfeit')}</button>` : ''}
        <button class="btn danger" data-a="go" data-v="menu">🏠 ${t('tomenu')}</button></div>
        <p class="tiny dim mt8">Atalhos: 1–9 cartas · Espaço joga · E fim do turno · A ações · S assinatura · F finalizador · Tab troca alvo</p>`,
      buttons: [], acts: { go: (val, el, back, close) => close(val) }
    });
    if (v === 'set') { SettingsUI.open(() => { this.paused = false; this.refresh(M); }); return; }
    if (v === 'skip') Music.skip();
    if (v === 'tut') await Tutorial.quick();
    if (v === 'forfeit') { if (await UI.confirm('Desistir desta luta? Conta como derrota.', { danger: true, yes: 'Desistir' })) { this.paused = false; Combat.forfeit(M, this.me); return; } }
    if (v === 'menu') { if (await UI.confirm('Voltar ao menu? Esta luta não será salva.', { danger: true, yes: 'Sair' })) { this.paused = false; M.aborted = true; Combat.forfeit(M, this.me || M.fighters[0]); return; } }
    this.paused = false;
  },
  /* ---------- fim ---------- */
  async end(M) {
    this.inputOn = false; this.closePop();
    window.removeEventListener('keydown', this.keyH);
    window.removeEventListener('resize', this._rs);
    this.pending.slice().forEach(fn => fn()); this.pending = [];
    Stage.rb = null;
    if (M.aborted) { Snd.crowdStop(); Music.endEntrance(); if (M.onAbort) M.onAbort(); else UI.go(() => Menu.main()); return; }
    const r = M.result || { draw: true, method: '?' };
    M.fast = false;
    this.refresh(M);
    Snd.bell(3);
    const txt = r.draw ? 'EMPATE!' : `${r.winner.name} VENCE!`;
    await this.banner(M, txt, r.draw ? r.method : 'por ' + (METHOD_N[r.method] || r.method), '#f5c542');
    Snd.say(r.draw ? 'Empate!' : `O vencedor: ${r.winner.name}!`, { interrupt: true });
    await sleep(900 / Settings.speed());
    if (!M.noScene) {
      const humans = Combat.humans(M);
      const hWon = !r.draw && humans.some(h => h.team === r.winnerTeam);
      if (r.titleChange && !r.draw) await UI.scene('title', { big: 'NOVO CAMPEÃO!', sub: `${esc(r.winner.name)} conquista o ${esc(M.title.n)}!`, look: r.winner.look, pose: 'win', belt: true });
      else if (!humans.length || M.hotseat) { if (!r.draw) await UI.scene('win', { big: esc(r.winner.name), sub: 'vence por ' + (METHOD_N[r.method] || r.method), look: r.winner.look, ms: 3500 }); }
      else if (hWon) await UI.scene('win', { big: 'VITÓRIA!', sub: `${esc(r.winner.name)} vence por ${METHOD_N[r.method] || r.method}`, look: r.winner.look, pose: 'win' });
      else if (!r.draw) await UI.scene('lose', { big: 'DERROTA', sub: `${esc(r.winner.name)} venceu por ${METHOD_N[r.method] || r.method}. Levanta a cabeça!`, look: humans[0].look, pose: 'down' });
    }
    Snd.crowdLevel(.25);
    if (M.onEnd) M.onEnd(r, M);
  }
};
function hexA(hex, a) {
  const h = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16) || 0;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* =========================================================
   Interface "sem tela": usada para simular lutas inteiras
   (Modo Universo / testes). Nada é desenhado.
   ========================================================= */
const HeadlessUI = {
  begin() {}, refresh() {}, log() {}, toast() {}, float() {}, banner() { return Promise.resolve(); }, fx() {}, crowd() {},
  async wait() {}, async cardPlayed() {}, async anim() {}, async hit() {}, async miss() {}, async reactFx() {},
  async pinShow() {}, async subShow() {}, async turnStart() {}, endTurnNow() {}, stopInput() {}, async end() {},
  async humanTurn(M, f) { await AI.turn(M, f); },
  async pinGame(M, att, tgt, P) { return Combat.cpuKick(M, att, tgt, P); },
  async subGame(M, att, tgt, T) { const r = Math.random(); return r < T ? 'tap' : r > T + .42 ? 'escape' : 'endure'; },
  async askReact(M, tgt, att, card, opts) { return AI.react(M, tgt, att, card, opts); }
};
