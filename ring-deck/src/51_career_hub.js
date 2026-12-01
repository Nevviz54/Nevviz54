'use strict';
/* =========================================================
   51_career_hub.js — hub semanal da carreira
   5 ações por semana + dia de show. Casa, Treino, Bastidores,
   Loja, Habilidades, Deck, Agenda, Celular, Estatísticas.
   ========================================================= */
const ENTRANCE_FX = [['nenhum', 'Nenhum', 0], ['fumaca', 'Fumaça', 300], ['luzes', 'Show de luzes', 800], ['confete', 'Chuva de confete', 1500], ['piro', 'Pirotecnia', 5000]];
const DECOR = [['poster', 'Pôster de lenda', 120, 3], ['tv', 'TV gigante', 600, 5], ['trofeus', 'Estante de troféus', 1500, 6], ['jukebox', 'Jukebox de entrada', 3000, 8], ['estatua', 'Estátua de si mesmo', 12000, 12]];
const SHIRT_ICONS = ['⚡', '🔥', '💀', '👑', '🐍', '🦅', '⭐', '🥊', '🐺', '🌪️'];

Object.assign(Career, {
  /* ---------- tela principal ---------- */
  hub() {
    const C = this.C;
    if (!C) return Menu.main();
    if (C.retired) return this.retiredScreen();
    if (C.flags.callupScene) { const t = C.flags.callupScene; C.flags.callupScene = null; this.save(); UI.scene('debut', { big: 'CALL-UP!', sub: `${esc(C.name)} sobe para o ${esc(t)}!`, look: C.look, pose: 'win' }).then(() => this.hub()); return; }
    if (C.age >= 46 || (C.health <= 5 && C.injuries.some(i => i.weeks >= 8))) { UI.alert('O corpo não aguenta mais. Chegou a hora de pendurar as botas.', '🎤 Fim da linha').then(() => Retire.start(true)); return; }
    const f = FEDS[C.fed], br = BRANDS[f.brand];
    Stage.set({ tier: f.tier, label: br.n.toUpperCase(), color: br.color, ring: false, hype: .2 });
    Music.game();
    const unread = C.msgs.filter(m => !m.read).length;
    const fr = FAME_RANKS.find(([v], i) => C.fame < (FAME_RANKS[i + 1] ? FAME_RANKS[i + 1][0] : 1e9) && C.fame >= v);
    const nextRank = FAME_RANKS.find(([v]) => v > C.fame);
    const B = C.next;
    const opp = B && B.opps[0] && C.world.wrestlers[B.opps[0]];
    const tiles = [['casa', '🏠', 'Casa'], ['treino', '🏋️', 'Treino'], ['bast', '🎭', 'Bastidores'], ['loja', '🛒', 'Loja'], ['skills', '⭐', 'Habilidades', C.sp], ['deck', '🃏', 'Deck'], ['agenda', '📅', 'Agenda'], ['cel', '📱', 'Celular', unread], ['stats', '📊', 'Estatísticas'], ['contr', '💼', 'Contratos', C.offers.length], ['attr', '💪', 'Atributos', C.ap], ['save', '💾', 'Salvar e sair']];
    UI.render(`<div class="wrap col">
      <div class="panel hubhead"><div class="av">${Art.avatar(C.look, { pose: 'taunt', belt: this.myTitles(C).length > 0 })}</div>
        <div class="grow"><div class="h2">${esc(C.name)}</div><div class="small dim">${C.nick ? '“' + esc(C.nick) + '” · ' : ''}${STYLES[C.style].n} · ${C.align === 'heel' ? 'Heel' : 'Face'} · Nível ${C.level}</div>
          <div class="tron-mini mt8" style="background:${br.color}">${esc(this.fedName())}${C.contract ? ' · contratado' : ''}</div>
          <div class="small mt8"><b class="gold">${esc(fameRank(C.fame))}</b> · Fama ${fmtNum(C.fame)}${nextRank ? ` <span class="dim">(próx.: ${nextRank[1]} em ${fmtNum(nextRank[0])})</span>` : ''}</div>
          ${UI.bar(C.fame - (fr ? fr[0] : 0), (nextRank ? nextRank[0] : 10000) - (fr ? fr[0] : 0), { color: 'var(--gold)' })}</div></div>
      <div class="grid2 m4">
        <div class="panel tight small">💰 <b>${fmtMoney(C.money)}</b><br><span class="dim">despesa/sem.: ${fmtMoney(this.expenses(C))}</span></div>
        <div class="panel tight small">❤️ Saúde <b>${Math.round(C.health)}</b>${C.injuries.length ? ` <span class="red">🦴 ${C.injuries.map(i => PART_N[i.part] + ' ' + i.weeks + 's').join(', ')}</span>` : ''}${UI.bar(C.health, 100, { cls: 'hpb' })}</div>
        <div class="panel tight small">😊 Moral <b>${Math.round(C.morale)}</b> · 🤝 Bastidores <b>${Math.round(C.rep)}</b>${UI.bar(C.morale, 100, { color: 'var(--green)' })}</div>
        <div class="panel tight small">💨 Fôlego <b>${Math.round(C.fol)}</b> · ✋ Ações <b>${C.actions}</b>/5${UI.bar(C.fol, 100, { color: 'var(--stam)' })}</div>
      </div>
      <div class="panel"><div class="row between wrapr"><div><div class="small dim">Ano ${C.year} · ${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][this.month(C) - 1]} · semana ${C.week}${this.isPLE(C) ? ' · <span class="gold">EVENTO ESPECIAL</span>' : ''}</div>
        <div class="h3">Próximo show: ${esc(B ? B.showName : '')}</div><div class="small">${B ? `${MATCH_TYPES[B.type].n} vs <b>${esc(B.opps.map(id => C.world.wrestlers[id] ? C.world.wrestlers[id].name : '?').join(' / '))}</b>${B.titleId ? ' · 🏆 ' + esc(C.world.titles[B.titleId].n) : ''}${B.rival ? ' · 🔥 rival' : ''}` : ''}</div></div>
        ${opp ? `<div style="width:54px;height:80px">${Art.avatar(opp.look)}</div>` : ''}</div>
        <button class="btn pri big block mt8" data-a="show">🔔 Dia de show</button></div>
      <div class="tiles">${tiles.map(([a, ic, n, b]) => `<div class="tile" data-a="${a}">${b ? `<span class="badge">${b}</span>` : ''}<span class="ic">${ic}</span>${n}</div>`).join('')}</div>
    </div>`, {
      show: () => this.showDay(), casa: () => this.casa(), treino: () => this.treino(), bast: () => this.bastidores(), loja: () => this.loja('cards'),
      skills: () => this.habilidades(), deck: () => this.deckEdit(), agenda: () => this.agenda(), cel: () => this.celular('redes'), stats: () => this.stats(),
      contr: () => Contracts.screen(), attr: () => this.atributos(), save: () => { this.save(); UI.toast('💾 Salvo!'); UI.go(() => Menu.main()); }
    }, {}, { back: () => { this.save(); Menu.main(); } });
  },
  sub(title, body, acts) {
    UI.render(UI.topbar(title, 'back', `<span class="chip">✋ ${this.C.actions} · 💨 ${Math.round(this.C.fol)} · ${fmtMoney(this.C.money)}</span>`) + `<div class="wrap col">${body}</div>`,
      Object.assign({ back: () => this.hub() }, acts), {}, { back: () => this.hub(), keepScroll: true });
  },
  actBtn(a, ic, n, desc, cost = '', dis = false) { return `<button class="btn" style="justify-content:space-between;text-align:left" data-a="${a}" ${dis ? 'disabled' : ''}><span>${ic} ${n}<br><small style="font:600 .72rem var(--fb);text-transform:none;color:var(--dim)">${desc}</small></span><small class="cyan" style="font:700 .72rem var(--fb)">${cost}</small></button>`; },
  done(text) { Snd.coin(); UI.toast(text); this.save(); },
  /* ---------- casa ---------- */
  casa() {
    const C = this.C, h = HOUSES[C.house], nx = HOUSES[C.house + 1];
    const body = `<div class="panel"><div class="h3">🏠 ${h.n}</div><div class="small dim">${h.desc} Aluguel ${fmtMoney(h.rent)}/sem.</div>${C.decor.length ? `<div class="small mt8">Decoração: ${C.decor.map(d => (DECOR.find(x => x[0] === d) || [0, d])[1]).join(', ')}</div>` : ''}</div>
      <div class="list">
      ${this.actBtn('sleep', '😴', 'Dormir', 'Recupera fôlego e um pouco de saúde.', '+40 💨')}
      ${this.actBtn('diet', '🥗', 'Cozinhar / seguir a dieta', 'Bônus de vida e fôlego na próxima luta.', '$25')}
      ${this.actBtn('tapes', '📼', 'Estudar fitas do próximo oponente', 'Revela as cartas do deck e a intenção exata dele.', '−10 💨')}
      ${this.actBtn('light', '🚶', 'Treino leve', 'Um pouco de XP sem cansar muito.', '−10 💨')}
      ${this.actBtn('game', '🎮', 'Relaxar com videogame', 'Recupera moral.', '+12 😊')}
      ${this.actBtn('promo', '🗣️', 'Ensaiar promo', 'Melhora o carisma e a próxima entrevista/teste.', '−5 💨')}
      ${this.actBtn('heal', '🩹', 'Cuidar dos ferimentos', 'Gelo, alongamento e fisioterapia caseira.', '+10 ❤️')}
      ${!C.contract ? this.actBtn('job', '🧰', 'Fazer um bico', 'Segurança de balada, entregas, pintura… paga as contas.', `+${fmtMoney(60 + this.tier(C) * 25)} · −15 💨`) : ''}
      ${HOUSES[C.house].gym ? this.actBtn('homegym', '🏋️', 'Treinar na academia de casa', 'Força e resistência, sem mensalidade.', '−18 💨') : ''}
      </div>
      ${nx ? `<div class="panel"><div class="h3">⬆️ Mudar para: ${nx.n}</div><div class="small dim">${nx.desc} Aluguel ${fmtMoney(nx.rent)}/sem.</div><button class="btn gold mt8" data-a="upgrade">Comprar/mudar por ${fmtMoney(nx.price)}</button></div>` : '<div class="panel small">Você já mora na melhor casa. 🏰</div>'}`;
    this.sub('Casa', body, {
      sleep: () => { if (!this.spend(0, 0)) return; C.fol = clamp(C.fol + 40, 0, 100); C.health = clamp(C.health + 4, 0, 100); this.done('😴 Noite bem dormida! +40 de fôlego.'); this.casa(); },
      diet: () => { if (!this.spend(25, 5)) return; C.flags.diet = true; this.done('🥗 Dieta em dia: +6 de vida na próxima luta.'); this.casa(); },
      tapes: () => { if (!this.spend(0, 10)) return; C.flags.studied = true; this.done('📼 Fitas estudadas! Você vai ver as cartas do oponente.'); this.casa(); },
      light: () => { if (!this.spend(0, 10)) return; this.gainXP(C, 20); this.done('🚶 Treino leve: +20 XP.'); this.casa(); },
      game: () => { if (!this.spend(0, 0)) return; C.morale = clamp(C.morale + 12, 0, 100); this.done('🎮 Vitória no online! +12 de moral.'); this.casa(); },
      promo: () => { if (!this.spend(0, 5)) return; this.gainStat(C, 'cha', 1); C.flags.promoBonus = (C.flags.promoBonus || 0) + 8; this.done('🗣️ Promo ensaiada no espelho. +Carisma.'); this.casa(); },
      heal: () => { if (!this.spend(0, 0)) return; C.health = clamp(C.health + 10, 0, 100); C.injuries.forEach(i => { if (chance(.4)) i.weeks = Math.max(0, i.weeks - 1); }); this.done('🩹 Gelo e descanso: +10 de saúde.'); this.casa(); },
      job: () => { if (!this.spend(0, 15)) return; const v = 60 + this.tier(C) * 25; C.money += v; C.morale = clamp(C.morale - 2, 0, 100); this.done(`🧰 Bico feito: +${fmtMoney(v)}.`); this.casa(); },
      homegym: () => { if (!this.spend(0, 18)) return; this.gainStat(C, 'str', 2); this.gainStat(C, 'res', 1.5); this.gainXP(C, 15); this.overtrain(); this.done('🏋️ Treino em casa: +Força, +Resistência.'); this.casa(); },
      upgrade: async () => { if (C.money < nx.price) { UI.toast('Dinheiro insuficiente.'); return; } if (!await UI.confirm(`Mudar para ${nx.n} por ${fmtMoney(nx.price)}?`)) return; C.money -= nx.price; C.house++; C.morale = clamp(C.morale + 15, 0, 100); this.save(); await UI.scene('contract', { big: 'CASA NOVA!', sub: nx.n + ' — ' + nx.desc, look: C.look, pose: 'win' }); this.casa(); }
    });
  },
  overtrain() {
    const C = this.C;
    C.trainedThisWeek++;
    let risk = 0;
    if (C.trainedThisWeek > 2) { C.overtrain++; risk += .08 * (C.trainedThisWeek - 2); }
    if (C.fol < 15) risk += .25;
    if (C.skills.corpo) risk *= .7;
    if (chance(risk)) {
      const part = pick(['arms', 'legs', 'torso']), weeks = randi(1, 3);
      C.injuries.push({ part, weeks, sev: 'leve' }); C.health = clamp(C.health - 8, 0, 100);
      UI.alert(`Você exagerou no treino e se machucou: ${PART_N[part]}, ${weeks} semana(s). Treinar cansado é pedir lesão!`, '🦴 Lesão no treino');
    } else if (C.trainedThisWeek > 2) UI.toast('⚠️ Cuidado: treinar demais aumenta o risco de lesão.');
  },
  /* ---------- treino ---------- */
  treino() {
    const C = this.C, gymFee = HOUSES[C.house].gym ? 0 : 20;
    const body = `<div class="panel small">Treinos desta semana: <b>${C.trainedThisWeek}</b>. Mais de 2 por semana ou com fôlego baixo = risco de lesão.</div><div class="list">
      ${this.actBtn('gym', '🏋️', 'Academia', 'Força e Resistência.', `${gymFee ? '$' + gymFee : 'grátis'} · −20 💨`)}
      ${this.actBtn('ring', '🤼', 'Ringue de treino', 'Técnica e Velocidade + aprenda 1 carta entre 3.', '−20 💨')}
      ${this.actBtn('class', '🎤', 'Aula de promo', 'Carisma.', '$30 · −8 💨')}
      ${this.actBtn('spar', '🥊', 'Sparring (sem risco)', 'Bastante XP, sem chance de lesão.', '−15 💨')}
      ${this.actBtn('coach', '🧑‍🏫', 'Treinador particular', 'Ensina uma carta rara (1 entre 3) e melhora 2 atributos.', '$250 · −15 💨')}
      ${this.actBtn('resil', '🧊', 'Treino de resiliência (banho de gelo)', 'Resiliência: aguentar pin e submissão.', '−15 💨')}
      </div>`;
    this.sub('Treino', body, {
      gym: () => { if (!this.spend(gymFee, 20)) return; this.gainStat(C, 'str', 2); this.gainStat(C, 'res', 1.5); this.gainXP(C, 15); this.overtrain(); this.done('🏋️ +Força e +Resistência!'); this.treino(); },
      ring: async () => { if (!this.spend(0, 20)) return; this.gainStat(C, 'tec', 2); this.gainStat(C, 'spd', 1.5); this.gainXP(C, 15); this.overtrain(); this.save(); await this.learnCard(randomCards(3, { style: C.style, align: C.align, weights: { C: 50, U: 38, R: 10, E: 2 } }), 'Ringue de treino: aprenda uma carta'); this.treino(); },
      class: () => { if (!this.spend(30, 8)) return; this.gainStat(C, 'cha', 2.5); this.gainXP(C, 10); this.done('🎤 +Carisma!'); this.treino(); },
      spar: () => { if (!this.spend(0, 15)) return; this.gainXP(C, 45); this.done('🥊 Sparring: +45 XP.'); this.treino(); },
      coach: async () => { if (!this.spend(250, 15)) return; const ks = shuffle(Object.keys(ATTR_N)).slice(0, 2); ks.forEach(k => this.gainStat(C, k, 2)); this.gainXP(C, 20); this.overtrain(); this.save(); await this.learnCard(randomCards(3, { style: C.style, align: C.align, weights: { R: 70, E: 25, L: 5 } }), `Treinador particular (+${ks.map(k => ATTR_N[k]).join(', +')})`); this.treino(); },
      resil: () => { if (!this.spend(0, 15)) return; this.gainStat(C, 'resil', 2.5); this.gainXP(C, 10); this.overtrain(); this.done('🧊 +Resiliência!'); this.treino(); }
    });
  },
  learnCard(codes, title) {
    const C = this.C;
    return UI.modal({ title, wide: true, html: `<p class="small dim">Escolha 1 carta. Ela vai para a sua coleção (adicione no Deck).</p><div class="cardgrid">${codes.map(c => cardHTML(c, { attrs: `data-a="lc" data-v="${c}"`, anim: true })).join('')}</div>`,
      buttons: [{ label: 'Nenhuma', value: null }], acts: { lc: (v, el, back, close) => { this.addCard(C, v); Snd.coin(); UI.toast(`🃏 Aprendeu: ${CARDS[v].n}!`); this.save(); close(v); } } });
  },
  /* ---------- atributos ---------- */
  atributos() {
    const C = this.C;
    const body = `<div class="panel"><div class="small">Pontos de atributo disponíveis: <b class="gold">${C.ap}</b> (ganhos a cada nível). Treinos também sobem atributos.</div></div>
      <div class="list">${Object.entries(ATTR_N).map(([k, n]) => `<div class="li"><div class="grow"><div class="t">${n} <span class="gold">${Math.floor(C.stats[k])}</span></div>${UI.bar(C.stats[k], 99, { color: 'var(--cyan)' })}</div><button class="btn sm" data-a="up" data-v="${k}" ${C.ap > 0 && C.stats[k] < 99 ? '' : 'disabled'}>＋</button></div>`).join('')}</div>
      <div class="panel small dim">Força: dano de golpes e agarrões · Velocidade: aéreos e escaladas · Técnica: submissões · Resistência: fôlego · Carisma: momentum e hype · Resiliência: escapar de pin/chave. Resistência+Velocidade com média 90 dá +1 de energia por turno!</div>`;
    this.sub('Atributos', body, { up: k => { if (C.ap <= 0) return; C.ap--; C.stats[k] = Math.min(99, Math.floor(C.stats[k]) + 1); Snd.tick(); this.save(); this.atributos(); } });
  },
  /* ---------- bastidores ---------- */
  bastidores() {
    const C = this.C;
    const body = `<div class="list">
      ${this.actBtn('locker', '🚪', 'Vestiário', 'Converse, faça amizades ou rivalidades. Convites para duplas.', '1 ação')}
      ${this.actBtn('booker', '📋', 'Escritório do booker', 'Peça chance pelo título, rivalidade ou troca de alinhamento.', '1 ação')}
      ${this.actBtn('reporter', '🎙️', 'Repórter de bastidores', 'Entrevista de múltipla escolha.', '1 ação')}
      ${this.actBtn('doctor', '🩺', 'Médico', 'Tratamento de lesões e check-up.', '$')}
      </div>
      <div class="panel small">Reputação nos bastidores: <b>${Math.round(C.rep)}</b>. ${C.partner && C.world.wrestlers[C.partner] ? `🤝 Dupla: <b>${esc(C.world.wrestlers[C.partner].name)}</b>. ` : ''}${C.faction ? `👥 Facção: <b>${esc(C.faction.n)}</b>. ` : ''}${C.rival && C.world.wrestlers[C.rival.id] ? `🔥 Rival: <b>${esc(C.world.wrestlers[C.rival.id].name)}</b> (${C.rival.int}%).` : ''}</div>`;
    this.sub('Bastidores', body, {
      locker: () => { if (!this.spend(0, 5)) return; this.randomBackstage(() => this.vestiario(2)); },
      booker: () => { if (!this.spend(0, 0)) return; this.booker(); },
      reporter: () => { if (!this.spend(0, 5)) return; this.reporter(); },
      doctor: () => this.doctor()
    });
  },
  async randomBackstage(next) {
    const C = this.C;
    if (chance(.3)) {
      const r = Math.random(), roster = this.fedRoster(C);
      if (r < .35 && roster.length) {
        const a = pick(roster);
        C.health = clamp(C.health - 8, 0, 100); C.rival = C.rival || { id: a.id, int: 30, since: this.abs() }; C.flags.hypeNext = 10;
        await UI.alert(`<b>${esc(a.name)}</b> te ataca pelas costas no corredor! (−8 de saúde). ${C.rival.id === a.id ? 'Começou uma rivalidade!' : ''} A torcida quer ver o troco: +hype na próxima luta.`, '💥 Ataque surpresa!');
      } else if (r < .65 && roster.length) {
        const a = pick(roster);
        const v = await UI.choose(`Briga no catering com ${esc(a.name)}!`, [{ label: '🍗 Partir pra cima', value: 'fight', desc: '+fama, −reputação' }, { label: '🕊️ Deixar quieto', value: 'calm', desc: '+reputação' }]);
        if (v === 'fight') { C.fame += 15; C.rep = clamp(C.rep - 6, 0, 100); C.rel[a.id] = clamp((C.rel[a.id] ?? 50) - 20, 0, 100); }
        else if (v === 'calm') { C.rep = clamp(C.rep + 5, 0, 100); }
      } else {
        const codes = randomCards(3, { style: C.style, align: C.align, weights: { U: 30, R: 55, E: 15 } });
        await this.learnCard(codes, '🧓 Um veterano quer te ensinar um truque');
      }
      this.save();
    }
    next();
  },
  vestiario(talks) {
    const C = this.C;
    const ros = this.fedRoster(C).slice(0, 14);
    const relBar = v => `<div class="bar" style="width:80px"><i style="width:${v}%;--c:${v >= 70 ? 'var(--green)' : v <= 25 ? 'var(--red)' : 'var(--cyan)'}"></i></div>`;
    const body = `<div class="panel small">Conversas restantes nesta visita: <b>${talks}</b>. Relação de 0 (inimizade) a 100 (amizade).</div>
      <div class="list">${ros.map(w => { const v = C.rel[w.id] ?? 50; return `<div class="li"><div class="av">${Art.avatar(w.look)}</div><div class="grow"><div class="t">${esc(w.name)}</div><div class="tiny dim">${STYLES[w.style].n} · ${w.align === 'heel' ? 'Heel' : 'Face'} · OVR ${ovrOf(w.stats)}</div>${relBar(v)}</div>
        <div class="col gap4"><button class="btn xs" data-a="talk" data-v="${w.id}" ${talks ? '' : 'disabled'}>💬 Conversar</button><button class="btn xs" data-a="provoke" data-v="${w.id}" ${talks ? '' : 'disabled'}>😤 Provocar</button>${v >= 65 && C.partner !== w.id ? `<button class="btn xs cyan" data-a="team" data-v="${w.id}">🤝 Dupla</button>` : ''}</div></div>`; }).join('')}</div>`;
    this.sub('Vestiário', body, {
      back: () => this.bastidores(),
      talk: id => { const w = C.world.wrestlers[id]; const g = randi(4, 12) + (C.align === w.align ? 3 : 0); C.rel[id] = clamp((C.rel[id] ?? 50) + g, 0, 100); C.rep = clamp(C.rep + 1, 0, 100); if (chance(.25)) { this.gainXP(C, 15); UI.toast(`🧠 ${w.name} te deu um conselho valioso: +15 XP`); } else UI.toast(`💬 Papo bom com ${w.name} (+${g})`); this.vestiario(talks - 1); },
      provoke: id => { const w = C.world.wrestlers[id]; C.rel[id] = clamp((C.rel[id] ?? 50) - 18, 0, 100); C.fame += 5; if ((C.rel[id]) <= 25 && (!C.rival || C.rival.id !== id)) { C.rival = { id, int: 35, since: this.abs() }; UI.toast(`🔥 Nova rivalidade: ${w.name}!`); } else UI.toast(`😤 ${w.name} não gostou nada disso.`); this.vestiario(talks - 1); },
      team: id => { C.partner = id; const w = C.world.wrestlers[id]; this.news(C, `🤝 ${C.name} e ${w.name} formam uma dupla!`); UI.toast(`🤝 Agora você faz dupla com ${w.name}!`); this.save(); this.vestiario(talks); }
    });
  },
  async booker() {
    const C = this.C;
    const ts = this.fedTitles(C);
    const v = await UI.choose('📋 Escritório do booker', [
      { label: '🏆 Pedir chance pelo título principal', value: 'title', desc: ts[0] ? `${ts[0].n} (${this.titleName(C, ts[0])})` : 'sem título' },
      { label: '🥈 Pedir chance pelo título secundário', value: 'sec', desc: ts[1] ? `${ts[1].n} (${this.titleName(C, ts[1])})` : 'sem título' },
      { label: '🔥 Pedir uma rivalidade', value: 'rival', desc: 'Escolha um oponente' },
      { label: C.align === 'face' ? '😈 Virar heel' : '😇 Virar face', value: 'turn', desc: 'Muda a reação da torcida e as cartas que aparecem' },
      { label: '😠 Reclamar do booking', value: 'complain', desc: 'Pode melhorar sua posição… ou gerar heat' }
    ], { html: `<p class="small dim">Reputação: ${Math.round(C.rep)} · reclamações recentes: ${C.flags.complaints || 0}</p>` });
    if (!v) { C.actions++; return this.bastidores(); }
    if (v === 'title' || v === 'sec') {
      const t = ts[v === 'title' ? 0 : 1];
      if (!t) { UI.toast('Esta federação não tem esse título para você.'); return this.bastidores(); }
      if (t.holder === 'player') { UI.toast('Você já é o campeão!'); return this.bastidores(); }
      const need = FEDS[C.fed].fame + (v === 'title' ? 900 : 300);
      const p = clamp(.2 + (C.fame - need) / 1500 + (C.rep - 50) / 200 + avg(C.ratings.slice(0, 5)) / 20, .05, .9);
      if (chance(p)) { C.flags.titleShot = v === 'title' ? 'main' : 'sec'; this.bookShow(C); await UI.alert(`O booker topou! Sua luta pelo <b>${esc(t.n)}</b> é no próximo show.`, '🏆 Chance pelo título'); }
      else { C.rep = clamp(C.rep - 2, 0, 100); await UI.alert(`"Ainda não, garoto(a). Mostra mais serviço." (chance era ${Math.round(p * 100)}%)`, '📋 Booker'); }
    } else if (v === 'rival') {
      const ros = this.fedRoster(C);
      const id = await UI.choose('Rivalidade com quem?', ros.slice(0, 10).map(w => ({ label: w.name, value: w.id, desc: `OVR ${ovrOf(w.stats)}` })));
      if (id) { C.rival = { id, int: 40, since: this.abs() }; C.rel[id] = Math.min(C.rel[id] ?? 50, 30); this.bookShow(C); UI.toast(`🔥 Rivalidade com ${C.world.wrestlers[id].name} começou!`); }
    } else if (v === 'turn') {
      C.align = C.align === 'face' ? 'heel' : 'face'; C.fame += 30; C.morale = clamp(C.morale + 5, 0, 100);
      this.news(C, `${C.align === 'heel' ? '😈' : '😇'} ${C.name} vira ${C.align}!`);
      await UI.scene('info', { big: C.align === 'heel' ? 'HEEL TURN!' : 'FACE TURN!', sub: C.align === 'heel' ? 'A torcida agora te odeia. Ótimo.' : 'A torcida agora está do seu lado!', look: C.look, pose: 'taunt' });
    } else if (v === 'complain') {
      C.flags.complaints = (C.flags.complaints || 0) + 1;
      if (chance(.5 - C.flags.complaints * .1)) { C.flags.titleShot = C.flags.complaints <= 1 ? 'sec' : null; C.fame += 10; UI.toast('📋 O booker prometeu te usar melhor.'); }
      else { C.rep = clamp(C.rep - 8 * C.flags.complaints, 0, 100); UI.toast('😬 A diretoria não gostou. Heat nos bastidores!'); if (C.rep <= 5 && C.contract) { Contracts.release(C, 'Você foi demitido por causar problemas nos bastidores.'); } }
    }
    this.save(); this.bastidores();
  },
  async reporter() {
    const C = this.C;
    const Q = [
      ['O que você acha do seu próximo oponente?', [['Respeito, mas vou vencer.', 'face', 2], ['Ele é um zé-ninguém!', 'heel', 3], ['Não penso nele, só em mim.', 'any', 1]]],
      ['Qual é o seu grande objetivo?', [['Inspirar a molecada do meu bairro.', 'face', 3], ['Ser campeão e esfregar na cara de todo mundo.', 'heel', 3], ['Pagar as contas, sinceramente.', 'any', 0]]],
      ['E os boatos de que você está insatisfeito?', [['Sem comentários.', 'any', 1], ['A diretoria sabe o que fez.', 'heel', 1], ['Estou feliz e agradecido.', 'face', 2]]]
    ];
    let score = 0;
    for (const [q, opts] of Q) {
      const v = await UI.choose('🎙️ ' + q, opts.map((o, i) => ({ label: o[0], value: String(i) })));
      if (v == null) break;
      const o = opts[+v];
      score += o[2] + (o[1] === C.align ? 2 : o[1] === 'any' ? 0 : -1) + C.stats.cha / 40 + (C.flags.promoBonus || 0) / 10;
    }
    C.flags.promoBonus = 0;
    const g = Math.round(score);
    C.flags.hypeNext = Math.min(20, g * 2); C.fame += g * 3; C.rep = clamp(C.rep + (g > 6 ? 3 : 0), 0, 100); C.followers += g * 5;
    this.done(`🎙️ Entrevista no ar! +${g * 3} de fama e hype para a próxima luta.`);
    this.bastidores();
  },
  async doctor() {
    const C = this.C;
    const inj = C.injuries;
    const cost = 80 + inj.reduce((s, i) => s + i.weeks * 60, 0);
    const v = await UI.choose('🩺 Médico', [
      { label: '🩻 Check-up', value: 'check', desc: '$40 · +12 de saúde' },
      { label: '💉 Tratar lesões', value: 'treat', desc: inj.length ? `${fmtMoney(cost)} · corta o tempo de recuperação pela metade` : 'Sem lesões', disabled: !inj.length }
    ], { html: `<p class="small">Saúde: ${Math.round(C.health)}. ${inj.length ? 'Lesões: ' + inj.map(i => `${PART_N[i.part]} (${i.weeks} sem.)`).join(', ') : 'Sem lesões.'}</p>` });
    if (v === 'check') { if (C.money < 40) return UI.toast('Dinheiro insuficiente.'); C.money -= 40; C.health = clamp(C.health + 12, 0, 100); this.done('🩻 Check-up feito: +12 de saúde.'); }
    if (v === 'treat') { if (C.money < cost) return UI.toast('Dinheiro insuficiente.'); C.money -= cost; inj.forEach(i => i.weeks = Math.ceil(i.weeks / 2)); this.done('💉 Tratamento feito. Recuperação acelerada!'); }
    this.bastidores();
  },
  /* ---------- loja ---------- */
  shopStock(C) {
    if (!C.shop || C.shop.week !== this.abs(C)) C.shop = { week: this.abs(C), stock: randomCards(6, { style: C.style, align: C.align, weights: { C: 30, U: 40, R: 22, E: 7, L: 1 } }) };
    return C.shop.stock;
  },
  cardPrice(id) { return { C: 40, U: 90, R: 220, E: 600, L: 1500 }[CARDS[id].r]; },
  loja(tab) {
    const C = this.C;
    const tabs = [['cards', '🃏 Cartas'], ['cons', '🥤 Consumíveis'], ['look', '👕 Trajes e entrada'], ['decor', '🛋️ Casa'], ['serv', '🔧 Serviços'], ['merch', '👕 Merch']];
    let body = '';
    const A = { tab: v => this.loja(v), back: () => this.hub() };
    if (tab === 'cards') {
      const stock = this.shopStock(C);
      body = `<div class="grid2 m3">${[['bronze', '🥉 Pacote Bronze', 50, '3 cartas, até Incomum'], ['prata', '🥈 Pacote Prata', 160, '4 cartas, até Rara'], ['ouro', '🥇 Pacote Ouro', 420, '5 cartas, até Lendária']].map(([k, n, p, d]) => `<button class="btn" style="flex-direction:column;min-height:80px" data-a="pack" data-v="${k}"><span>${n}</span><small class="tiny dim">${d}</small><span class="gold">${fmtMoney(p)}</span></button>`).join('')}</div>
        <h3 class="h3">Cartas avulsas (renovam toda semana)</h3><div class="cardgrid">${stock.map((c, i) => `<div class="col gap4" style="align-items:center">${cardHTML(c)}<button class="btn xs gold" data-a="buy" data-v="${i}">${fmtMoney(this.cardPrice(c))}</button></div>`).join('')}</div>`;
      A.pack = async k => {
        const P = { bronze: [50, 3, { C: 70, U: 30 }], prata: [160, 4, { C: 30, U: 45, R: 25 }], ouro: [420, 5, { U: 30, R: 45, E: 20, L: 5 }] }[k];
        if (C.money < P[0]) { UI.toast('Dinheiro insuficiente.'); return; }
        C.money -= P[0];
        const got = randomCards(P[1], { style: C.style, align: C.align, weights: P[2], unique: false });
        got.forEach(c => this.addCard(C, c)); this.save(); Snd.coin(); FX.confetti(.3);
        await UI.modal({ title: 'Você abriu o pacote!', wide: true, html: `<div class="cardgrid">${got.map((c, i) => cardHTML(c, { anim: true, delay: i * 150 })).join('')}</div>` });
        this.loja('cards');
      };
      A.buy = i => { const c = stock[+i]; const p = this.cardPrice(c); if (C.money < p) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= p; this.addCard(C, c); stock.splice(+i, 1); this.done(`🃏 Comprou ${CARDS[c].n}!`); this.loja('cards'); };
    } else if (tab === 'cons') {
      body = `<div class="list">${[['iso', '🥤 Isotônico', '+1 de energia no 1º turno da luta.', 30], ['tape', '🩹 Fita esportiva', 'Reduz em 30% o dano acumulado nos braços.', 25], ['knee', '🦵 Joelheira', 'Reduz em 30% o dano acumulado nas pernas.', 35]].map(([k, n, d, p]) => `<div class="li"><div class="grow"><div class="t">${n} <span class="dim">(você tem ${C.cons[k] || 0})</span></div><div class="small dim">${d} Equipe no dia do show.</div></div><button class="btn sm gold" data-a="cons" data-v="${k}|${p}">${fmtMoney(p)}</button></div>`).join('')}</div>`;
      A.cons = v => { const [k, p] = v.split('|'); if (C.money < +p) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= +p; C.cons[k] = (C.cons[k] || 0) + 1; this.done('Comprado!'); this.loja('cons'); };
    } else if (tab === 'look') {
      body = `<div class="panel"><h3 class="h3">Novo traje (cores)</h3><div class="row"><div style="width:70px;height:100px">${Art.avatar(C.look, { pose: 'taunt' })}</div><div class="grow">
          <div class="small">Cor principal</div><div class="swatches">${ATTIRE_COLORS.map(c => `<div class="sw ${C.look.c1 === c ? 'on' : ''}" style="background:${c}" data-a="col" data-v="c1|${c}"></div>`).join('')}</div>
          <div class="small mt8">Cor secundária</div><div class="swatches">${ATTIRE_COLORS.map(c => `<div class="sw ${C.look.c2 === c ? 'on' : ''}" style="background:${c}" data-a="col" data-v="c2|${c}"></div>`).join('')}</div>
          <div class="small mt8">Modelo</div><div class="seg">${ATTIRES.map(a => `<button class="${C.look.attire === a ? 'on' : ''}" data-a="att" data-v="${a}">${a}</button>`).join('')}</div>
          <div class="tiny dim mt8">Cada troca custa $60.</div></div></div></div>
        <div class="panel"><h3 class="h3">Efeito de entrada</h3><div class="list">${ENTRANCE_FX.map(([k, n, p]) => `<div class="li"><div class="grow"><div class="t">${n}${C.efx === k ? ' ✔' : ''}</div></div>${(C.outfits.includes('fx_' + k) || p === 0) ? `<button class="btn xs" data-a="efx" data-v="${k}">Usar</button>` : `<button class="btn xs gold" data-a="bfx" data-v="${k}|${p}">${fmtMoney(p)}</button>`}</div>`).join('')}</div>
        <p class="tiny dim">A entrada também cresce sozinha com o tamanho da federação: caixa de som no quintal, pirotecnia e telão no topo.</p></div>`;
      A.col = v => { if (C.money < 60) { UI.toast('Dinheiro insuficiente.'); return; } const [k, c] = v.split('|'); C.money -= 60; C.look[k] = c; this.done('👕 Traje novo!'); this.loja('look'); };
      A.att = v => { if (C.money < 60) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= 60; C.look.attire = v; this.done('👕 Traje novo!'); this.loja('look'); };
      A.efx = v => { C.efx = v; this.done('✨ Efeito de entrada equipado.'); this.loja('look'); };
      A.bfx = v => { const [k, p] = v.split('|'); if (C.money < +p) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= +p; C.outfits.push('fx_' + k); C.efx = k; C.fame += Math.round(+p / 200); this.done('✨ Comprado e equipado!'); this.loja('look'); };
    } else if (tab === 'decor') {
      body = `<div class="list">${DECOR.map(([k, n, p, m]) => `<div class="li"><div class="grow"><div class="t">${n}</div><div class="small dim">+${m} de moral na hora</div></div>${C.decor.includes(k) ? '<span class="chip good">✔ seu</span>' : `<button class="btn sm gold" data-a="dec" data-v="${k}">${fmtMoney(p)}</button>`}</div>`).join('')}</div>`;
      A.dec = k => { const d = DECOR.find(x => x[0] === k); if (C.money < d[2]) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= d[2]; C.decor.push(k); C.morale = clamp(C.morale + d[3], 0, 100); this.done('🛋️ Casa mais bonita!'); this.loja('decor'); };
    } else if (tab === 'serv') {
      body = `<div class="panel small">🗑️ <b>Remover carta</b> do deck: $50 (some para sempre). ⬆️ <b>Melhorar carta (+)</b>: preço pela raridade. Toque numa carta do deck ou da coleção.</div>
        <h3 class="h3">Deck (${C.deck.length})</h3><div class="cardgrid">${C.deck.map((c, i) => `<div class="col gap4" style="align-items:center">${cardHTML(c, { size: 'mini' })}<div class="row gap4"><button class="btn xs danger" data-a="rem" data-v="${i}">🗑</button>${!c.endsWith('+') && CARDS[parseCode(c).id].up ? `<button class="btn xs gold" data-a="upg" data-v="d|${i}">⬆ ${fmtMoney(this.cardPrice(parseCode(c).id) * .8)}</button>` : ''}</div></div>`).join('')}</div>
        <h3 class="h3">Coleção</h3><div class="cardgrid">${Object.entries(C.coll).filter(([, n]) => n > 0).map(([c, n]) => `<div class="col gap4" style="align-items:center">${cardHTML(c, { size: 'mini' })}<span class="tiny">×${n}</span>${!c.endsWith('+') && CARDS[parseCode(c).id].up ? `<button class="btn xs gold" data-a="upg" data-v="c|${c}">⬆ ${fmtMoney(this.cardPrice(parseCode(c).id) * .8)}</button>` : ''}</div>`).join('') || '<span class="dim small">vazia</span>'}</div>`;
      A.rem = async i => { if (C.deck.length <= 20) { UI.toast('O deck precisa ter pelo menos 20 cartas.'); return; } if (C.money < 50) { UI.toast('Dinheiro insuficiente.'); return; } if (!await UI.confirm(`Remover ${cardDef(C.deck[+i]).n} para sempre por $50?`)) return; C.money -= 50; C.deck.splice(+i, 1); this.done('🗑️ Carta removida.'); this.loja('serv'); };
      A.upg = v => {
        const [where, x] = v.split('|');
        const code = where === 'd' ? C.deck[+x] : x; const p = Math.round(this.cardPrice(parseCode(code).id) * .8);
        if (C.money < p) { UI.toast('Dinheiro insuficiente.'); return; }
        C.money -= p;
        if (where === 'd') C.deck[+x] = code + '+'; else { C.coll[code]--; if (C.coll[code] <= 0) delete C.coll[code]; C.coll[code + '+'] = (C.coll[code + '+'] || 0) + 1; }
        this.done(`⬆️ ${CARDS[parseCode(code).id].n}+ melhorada!`); this.loja('serv');
      };
    } else if (tab === 'merch') {
      const m = C.merch || { c1: C.look.c1, c2: C.look.c2, slogan: C.catchphrase.slice(0, 24) || C.name, icon: '⚡', active: false, quality: 1 };
      const shirt = `<svg viewBox="0 0 120 120" style="width:140px;height:140px"><path d="M30 20 L48 12 Q60 22 72 12 L90 20 L108 40 L94 52 L88 46 L88 108 L32 108 L32 46 L26 52 L12 40 Z" fill="${m.c1}" stroke="#000" stroke-width="2"/><path d="M48 12 Q60 26 72 12" fill="none" stroke="${m.c2}" stroke-width="4"/>
        <text x="60" y="66" font-size="22" text-anchor="middle">${m.icon}</text><text x="60" y="88" font-size="8.5" font-family="Impact, Arial Black" fill="${m.c2}" text-anchor="middle">${esc(m.slogan.toUpperCase())}</text></svg>`;
      body = `<div class="panel row"><div>${shirt}</div><div class="grow col gap6">
          <label class="fld">Frase da camiseta<input type="text" maxlength="24" value="${esc(m.slogan)}" data-c="slogan"></label>
          <div class="swatches">${ATTIRE_COLORS.map(c => `<div class="sw ${m.c1 === c ? 'on' : ''}" style="background:${c}" data-a="mc" data-v="c1|${c}"></div>`).join('')}</div>
          <div class="swatches">${ATTIRE_COLORS.map(c => `<div class="sw ${m.c2 === c ? 'on' : ''}" style="background:${c}" data-a="mc" data-v="c2|${c}"></div>`).join('')}</div>
          <div class="swatches">${SHIRT_ICONS.map(i => `<div class="sw ${m.icon === i ? 'on' : ''}" style="display:flex;align-items:center;justify-content:center;background:#222" data-a="mi" data-v="${i}">${i}</div>`).join('')}</div></div></div>
        <div class="panel small">${m.active ? `✅ À venda! Renda estimada: <b>${fmtMoney(this.merchIncome(C))}</b>/semana (cresce com a fama).` : 'Lançar a camiseta custa $200 e gera renda passiva toda semana.'}</div>
        <button class="btn gold" data-a="launch">${m.active ? '🔁 Relançar design ($100)' : '🚀 Lançar camiseta ($200)'}</button>`;
      C._mdraft = m;
      A.mc = v => { const [k, c] = v.split('|'); m[k] = c; C._mdraft = m; this.loja('merch'); };
      A.mi = v => { m.icon = v; this.loja('merch'); };
      A.launch = () => { const p = m.active ? 100 : 200; if (C.money < p) { UI.toast('Dinheiro insuficiente.'); return; } C.money -= p; m.active = true; m.quality = clamp(.6 + C.stats.cha / 100 + (m.slogan.length > 3 ? .1 : 0) + rand(-.1, .2), .5, 1.6); C.merch = m; delete C._mdraft; this.news(C, `👕 Nova camiseta de ${C.name} à venda: "${m.slogan}"`); this.done('👕 Camiseta lançada!'); this.loja('merch'); };
    }
    UI.render(UI.topbar('Loja', 'back', `<span class="chip">${fmtMoney(C.money)}</span>`) + `<div class="wrap col"><div class="tabs">${tabs.map(([k, n]) => `<div class="tab ${tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</div>`).join('')}</div>${body}</div>`, A,
      { slogan: v => { if (C._mdraft) C._mdraft.slogan = v; } }, { back: () => this.hub(), keepScroll: true });
  },
  /* ---------- habilidades ---------- */
  habilidades() {
    const C = this.C;
    const body = `<div class="panel small">Pontos de habilidade: <b class="gold">${C.sp}</b> (1 por nível). Custo: nível 1 = 1, nível 2 = 2, nível 3 = 3. Precisa do nível anterior da mesma árvore.</div>
      <div class="grid2">${Object.entries(SKILL_TREES).map(([tk, tr]) => `<div class="panel"><div class="h3">${tr.ic} ${tr.n}</div><div class="list">${tr.s.map((s, i) => {
        const have = !!C.skills[s.id], prev = i === 0 || C.skills[tr.s[i - 1].id], cost = i + 1;
        return `<div class="li"><div class="grow"><div class="t">${have ? '✅' : prev ? '🔓' : '🔒'} Nv.${i + 1} ${s.n}</div><div class="small dim">${s.d}</div></div>${have ? '' : `<button class="btn xs ${prev && C.sp >= cost ? 'gold' : ''}" data-a="learn" data-v="${tk}|${i}" ${prev && C.sp >= cost ? '' : 'disabled'}>${cost} pt</button>`}</div>`;
      }).join('')}</div></div>`).join('')}</div>`;
    this.sub('Habilidades', body, {
      learn: v => { const [tk, i] = v.split('|'); const s = SKILL_TREES[tk].s[+i]; const cost = +i + 1; if (C.sp < cost) return; C.sp -= cost; C.skills[s.id] = true; if (s.id === 'pulmao') C.skills.gas = true; Snd.levelUp(); this.done(`⭐ Habilidade aprendida: ${s.n}!`); this.habilidades(); }
    });
  },
  /* ---------- deck ---------- */
  deckEdit() {
    const C = this.C;
    const errs = validateDeck(C.deck);
    const sorted = C.deck.map((c, i) => [c, i]).sort((a, b) => cardDef(a[0]).t.localeCompare(cardDef(b[0]).t) || cardDef(a[0]).c - cardDef(b[0]).c);
    const body = `<div class="panel small">${errs.length ? `<span class="red">${errs.map(esc).join('<br>')}</span>` : `✅ Deck válido: <b>${C.deck.length}</b> cartas (20 a 40).`}<br>Toque numa carta do deck para mandar para a coleção, e numa da coleção para colocar no deck.</div>
      <div class="panel"><h3 class="h3">Área especial (fora do baralho)</h3><div class="row wrapr" style="gap:10px">${cardHTML(makeSpecial('sig', C.sigName, C.sigKind), { size: 'mini' })}${cardHTML(makeSpecial('fin', C.finName, C.finKind), { size: 'mini' })}
        <div class="col gap4"><button class="btn xs" data-a="rnfin">✏️ Renomear finalizador</button><button class="btn xs" data-a="rnsig">✏️ Renomear assinatura</button></div></div></div>
      <h3 class="h3">Deck (${C.deck.length})</h3><div class="cardgrid">${sorted.map(([c, i]) => cardHTML(c, { size: 'mini', attrs: `data-a="out" data-v="${i}"` })).join('')}</div>
      <h3 class="h3">Coleção</h3><div class="cardgrid">${Object.entries(C.coll).filter(([, n]) => n > 0).map(([c, n]) => `<div class="col gap4" style="align-items:center">${cardHTML(c, { size: 'mini', attrs: `data-a="in" data-v="${c}"` })}<span class="tiny">×${n}</span></div>`).join('') || '<p class="dim small">Sua coleção está vazia. Aprenda cartas no treino, compre na loja ou ganhe em lutas.</p>'}</div>`;
    this.sub('Deck', body, {
      out: i => { if (C.deck.length <= 20) { UI.toast('Mínimo de 20 cartas.'); return; } const c = C.deck.splice(+i, 1)[0]; C.coll[c] = (C.coll[c] || 0) + 1; this.save(); this.deckEdit(); },
      in: c => { if (C.deck.length >= 40) { UI.toast('Máximo de 40 cartas.'); return; } const id = parseCode(c).id; if (C.deck.filter(x => parseCode(x).id === id).length >= copyLimit(id)) { UI.toast(`Limite de ${copyLimit(id)} cópia(s) desta carta.`); return; } C.coll[c]--; if (C.coll[c] <= 0) delete C.coll[c]; C.deck.push(c); this.save(); this.deckEdit(); },
      rnfin: async () => { const n = await UI.prompt('Nome do finalizador:', C.finName, { max: 30 }); if (n) { C.finName = n.trim(); this.save(); this.deckEdit(); } },
      rnsig: async () => { const n = await UI.prompt('Nome da assinatura:', C.sigName, { max: 30 }); if (n) { C.sigName = n.trim(); this.save(); this.deckEdit(); } }
    });
  },
  /* ---------- agenda ---------- */
  agenda() {
    const C = this.C, f = FEDS[C.fed];
    const weeks = [];
    for (let i = 0; i < 8; i++) {
      const w = ((C.week - 1 + i) % 48) + 1, mo = Math.floor((w - 1) / 4) + 1, ple = w % 4 === 0;
      const co = f.company || 'INDIE';
      weeks.push(`<div class="li"><div class="grow"><div class="t">${i === 0 ? '▶ ' : ''}Semana ${w} · ${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][mo - 1]}</div><div class="small dim">${ple ? `<span class="gold">⭐ ${esc((C.world.events[co] || EVENTS.INDIE)[mo - 1])}</span>` : esc(f.show || (f.shows ? f.shows[0] : BRANDS[f.brand].show))}${i === 0 && C.next ? ' · ' + MATCH_TYPES[C.next.type].n : ''}${(w % 12 === 6) ? ' · 🚐 Turnê regional (cachê +50%)' : ''}</div></div></div>`);
    }
    const canExc = FEDS[C.fed].tier >= 2 && C.fame >= 1200 && !C.contract && !C.excursion;
    const indieGig = C.contract && !C.contract.excl;
    const body = `<div class="list">${weeks.join('')}</div>
      <div class="panel"><h3 class="h3">✈️ Excursões (4 semanas)</h3><p class="small dim">Lute no exterior e aprenda cartas exclusivas (1 entre 3 a cada vitória). Requer fama 1.200 e estar no Southern Iron ou acima, sem contrato exclusivo.</p>
        <div class="grid2"><button class="btn" data-a="exc" data-v="japao" ${canExc ? '' : 'disabled'}>🇯🇵 Japão — strong style</button><button class="btn" data-a="exc" data-v="mexico" ${canExc ? '' : 'disabled'}>🇲🇽 México — lucha libre</button></div></div>
      ${indieGig ? this.actBtn('gig', '🎟️', 'Data no circuito independente', 'Seu contrato não é exclusivo: luta extra simulada por cachê e fama.', '1 ação · −25 💨') : ''}`;
    this.sub('Agenda', body, {
      exc: async v => { if (!await UI.confirm(`Partir para a excursão (${BRANDS[v].n}) por 4 semanas?`)) return; C.excursion = { fed: v, weeks: 4, prev: C.fed }; C.fed = v; this.bookShow(C); this.save(); await UI.scene('debut', { big: v === 'japao' ? 'RUMO AO JAPÃO!' : 'RUMO AO MÉXICO!', sub: 'Quatro semanas para aprender com os melhores.', look: C.look, pose: 'taunt' }); this.hub(); },
      gig: () => { if (!this.spend(0, 25)) return; const pay = 300 + C.fame / 10; C.money += pay; C.fame += 15; this.done(`🎟️ Data indie: +${fmtMoney(pay)} e +15 de fama.`); this.agenda(); }
    });
  },
  /* ---------- celular ---------- */
  celular(tab) {
    const C = this.C;
    const tabs = [['redes', '📸 Redes sociais'], ['msgs', `💬 Mensagens${C.msgs.some(m => !m.read) ? ' •' : ''}`], ['news', '📰 Notícias']];
    let body = '';
    const A = { tab: v => this.celular(v), back: () => this.hub() };
    if (tab === 'redes') {
      const left = 2 - (C.flags.posts || 0);
      body = `<div class="panel"><div class="h3">@${esc(C.name.toLowerCase().replace(/\s+/g, ''))}</div><div class="small">${fmtNum(C.followers)} seguidores · ${left} post(s) restantes nesta semana</div></div>
        <div class="list">${[['p_train', '📸 Foto do treino', 'Seguidores e moral.'], ['p_rival', '😤 Provocar o rival / próximo oponente', 'Hype na próxima luta. Pode piorar relações.'], ['p_fans', '🙏 Agradecer os fãs', 'Seguidores; faces ganham mais.'], ['p_drama', '🌶️ Polêmica', 'Muitos seguidores e fama… e heat nos bastidores.']].map(([k, n, d]) => this.actBtn(k, '', n, d, '', left <= 0)).join('')}</div>
        <div class="feed">${C.posts.slice(0, 8).map(p => `<div class="n">${esc(p.t)}<small>❤️ ${fmtNum(p.likes)} · semana ${p.week}</small></div>`).join('')}</div>`;
      const post = (t, fol, extra) => { C.flags.posts = (C.flags.posts || 0) + 1; const likes = Math.round(C.followers * rand(.05, .3) + fol); C.followers += fol; C.posts.unshift({ t, likes, week: C.week }); if (C.posts.length > 30) C.posts.pop(); if (extra) extra(); this.done(`📱 Postado! +${fol} seguidores`); this.celular('redes'); };
      A.p_train = () => post(pick(['Mais um dia de treino. 💪', 'Sem dor, sem glória.', 'Academia às 6h. E você?']), randi(5, 25) + Math.round(C.fame / 100), () => { C.morale = clamp(C.morale + 3, 0, 100); });
      A.p_rival = () => { const B = C.next; const o = B && C.world.wrestlers[B.opps[0]]; post(o ? `${o.name}, prepara o gelo. Domingo eu te aposento.` : 'Quem tiver coragem, me procure.', randi(10, 40) + Math.round(C.fame / 60), () => { C.flags.hypeNext = 15; if (o) C.rel[o.id] = clamp((C.rel[o.id] ?? 50) - 10, 0, 100); }); };
      A.p_fans = () => post('Obrigado a cada um de vocês que grita meu nome! ❤️', randi(10, 35) * (C.align === 'face' ? 2 : 1), () => { C.morale = clamp(C.morale + 4, 0, 100); });
      A.p_drama = () => post(pick(['Essa empresa não sabe o que tem nas mãos…', 'Vou falar o que ninguém tem coragem de falar.', 'Treta? Que treta? 🍿']), randi(40, 150) + Math.round(C.fame / 30), () => { C.fame += 25; C.rep = clamp(C.rep - 8, 0, 100); });
    } else if (tab === 'msgs') {
      body = `<div class="list">${C.msgs.map(m => `<div class="msg ${m.read ? '' : 'unread'}"><div class="row between"><div class="from">${esc(m.from)}</div><div class="tiny dim">ano ${m.year}, sem. ${m.week}</div></div><div class="body">${esc(m.text)}</div>
        ${m.kind !== 'info' && !m.done ? `<div class="row gap6 mt8"><button class="btn xs pri" data-a="acc" data-v="${m.id}">Aceitar</button><button class="btn xs" data-a="dec" data-v="${m.id}">Recusar</button></div>` : ''}</div>`).join('') || '<p class="dim">Nenhuma mensagem.</p>'}</div>`;
      C.msgs.forEach(m => m.read = true);
      A.acc = id => this.acceptMsg(id, true);
      A.dec = id => this.acceptMsg(id, false);
    } else {
      body = `<div class="feed">${C.news.map(n => `<div class="n">${esc(n.text)}<small>ano ${n.year}, semana ${n.week}</small></div>`).join('') || '<p class="dim">Sem notícias.</p>'}</div>`;
    }
    this.save();
    UI.render(UI.topbar('Celular') + `<div class="wrap col"><div class="tabs">${tabs.map(([k, n]) => `<div class="tab ${tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</div>`).join('')}</div>${body}</div>`, A, {}, { back: () => this.hub() });
  },
  async acceptMsg(id, yes) {
    const C = this.C, m = C.msgs.find(x => x.id === id); if (!m) return;
    m.done = true;
    if (yes) {
      if (m.kind === 'fed') {
        if (C.contract && C.contract.excl) { UI.toast('Seu contrato é exclusivo.'); }
        else { const prev = C.fed; C.fed = m.data.fed; this.bookShow(C); this.news(C, `${C.name} assina com a ${BRANDS[FEDS[C.fed].brand].n}!`); this.save(); await UI.scene('contract', { big: 'NOVA CASA!', sub: `${esc(C.name)} agora luta na ${esc(BRANDS[FEDS[C.fed].brand].n)}. Cachê: ${fmtMoney(FEDS[C.fed].pay)} por show.`, look: C.look, pose: 'win' }); void prev; }
      } else if (m.kind === 'faction') {
        C.faction = { n: (m.text.match(/"([^"]+)"/) || [0, 'Facção'])[1], members: m.data.members }; this.news(C, `👥 ${C.name} entra na facção ${C.faction.n}!`); UI.toast('👥 Você entrou na facção!');
      } else if (m.kind === 'wweid') { C.flags.wweid = 'yes'; UI.toast('🟠 Você agora faz parte do WWE ID!'); }
      else if (m.kind === 'roh') { C.fed = 'roh'; this.bookShow(C); this.news(C, `${C.name} começa a lutar na ROH!`); await UI.scene('debut', { big: 'ESTREIA NA ROH!', sub: 'Ring of Honor, a casa dos lutadores de verdade.', look: C.look, pose: 'taunt' }); }
      else if (m.kind === 'offer') Contracts.screen();
    } else if (m.kind === 'wweid') C.flags.wweid = 'no';
    else if (m.kind === 'roh') C.flags.roh = 'no';
    this.save();
    if (m.kind !== 'offer' || !yes) this.celular('msgs');
  },
  /* ---------- estatísticas ---------- */
  stats() {
    const C = this.C;
    const avgR = avg(C.ratings);
    const body = `<div class="panel"><div class="kv"><span>Recorde</span><span>${C.record.w}V · ${C.record.l}D · ${C.record.d}E</span><span>Nota média (últimas 10)</span><span>${avgR.toFixed(2)} ★</span><span>Fama</span><span>${fmtNum(C.fame)} (${fameRank(C.fame)})</span>
        <span>Idade</span><span>${C.age} anos</span><span>Carreira</span><span>${C.year} ano(s)</span><span>Seguidores</span><span>${fmtNum(C.followers)}</span><span>Geração</span><span>${C.gen}${C.parent ? ` (herdeiro de ${esc(C.parent)})` : ''}</span></div></div>
      <div class="panel"><h3 class="h3">🏆 Títulos</h3>${C.titles.length ? C.titles.map(t => `<div class="small">• ${esc(t.n)} — ${esc(t.won)}${this.myTitles(C).some(x => x.id === t.id) ? ' <span class="gold">(atual)</span>' : ''}</div>`).join('') : '<p class="dim small">Nenhum ainda.</p>'}</div>
      <div class="panel"><h3 class="h3">⭐ Melhores lutas</h3>${C.best.map(m => `<div class="small">${starsText(m.rating)} vs ${esc(m.opp)} — ${esc(m.show)} (ano ${m.year})</div>`).join('') || '<p class="dim small">—</p>'}</div>
      <div class="panel scrollx"><h3 class="h3">📜 Histórico</h3><table class="tbl"><tr><th>Ano/Sem</th><th>Show</th><th>Oponente</th><th>Res.</th><th>Nota</th></tr>${C.matches.slice(0, 40).map(m => `<tr><td>${m.year}/${m.week}</td><td>${esc(m.show)}</td><td>${esc(m.opp)}</td><td class="${m.res === 'V' ? 'green' : m.res === 'D' ? 'red' : ''}">${m.res}</td><td>${m.rating.toFixed(2)}</td></tr>`).join('')}</table></div>
      <button class="btn danger" data-a="retire">🎤 Aposentar-se</button>`;
    this.sub('Estatísticas', body, { retire: () => Retire.start() });
  }
});
