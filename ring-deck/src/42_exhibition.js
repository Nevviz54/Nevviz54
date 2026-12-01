'use strict';
/* =========================================================
   42_exhibition.js — Luta Normal (exibição)
   Empresa → divisão → seus lutadores → oponentes → tipo de
   luta → arena → regras → dificuldade e controle. Dá para
   misturar empresas (dream match), CPU × CPU e 2 jogadores.
   ========================================================= */
const Exhibition = {
  W: null, X: null, step: 0,
  STEPS: ['Empresa', 'Divisão', 'Seu lado', 'Oponentes', 'Tipo de luta', 'Arena', 'Regras', 'Controle'],
  world() {
    if (!this.W) this.W = buildWorld({ companies: ['WWE', 'AEW', 'TNA'], indies: true });
    return this.W;
  },
  pool() {
    const W = this.world();
    const list = Object.values(W.wrestlers).filter(w => !w.retired);
    for (const w of Career.myWrestlers()) list.push(w);
    for (const w of Universe.customWrestlers()) list.push(w);
    return list;
  },
  start(keep = false) {
    if (!keep || !this.X) this.X = { company: 'ALL', div: 'M', mine: [], opps: [], type: 'singles', arena: 'estadio', rules: { dq: true, countout: true, timeLimit: 0, ironLimit: 20 }, diff: Settings.d.difficulty, ctrl: {}, filterCo: 'ALL', q: '', titleName: 'Cinturão de Exibição' };
    this.step = keep ? 2 : 0;
    Stage.set({ tier: 4, label: 'LUTA NORMAL', color: '#ff2d75', ring: false, hype: .3 });
    Music.game();
    this.draw();
  },
  byId(id) { return this.pool().find(w => w.id === id); },
  divOk(w, div) {
    if (div === 'M' || div === 'MT' || div === 'TR') return w.gender === 'M';
    if (div === 'F' || div === 'FT') return w.gender === 'F';
    if (div === 'H') return w.gender === 'M' && w.wclass !== 'C';
    if (div === 'C') return w.gender === 'M' && w.wclass === 'C';
    return true;
  },
  typesFor(n1, n2) {
    const X = this.X;
    if (X.div === 'MT' || X.div === 'FT') return n1 === 2 && n2 === 2 ? ['tag', 'hardcore', 'tables', 'ladder'] : [];
    if (X.div === 'TR') return n1 === 3 && n2 === 3 ? ['trios'] : [];
    const tot = n1 + n2;
    const T = [];
    if (n1 === 1 && n2 === 1) T.push('singles', 'title', 'hardcore', 'cage', 'ladder', 'tables', 'lms', 'submission', 'ironman');
    if (n1 === 1 && n2 === 2) T.push('triple', 'ultimatex', 'ladder', 'hardcore');
    if (n1 === 1 && n2 === 3) T.push('fatal4', 'ladder', 'hardcore');
    if (n1 === 2 && n2 === 2) T.push('tag');
    if (n1 === 3 && n2 === 3) T.push('trios');
    if (tot >= 4) T.push('battleroyal');
    T.push('rumble');
    if (X.div === 'C' && n1 === 1 && n2 <= 3 && !T.includes('ultimatex')) T.push('ultimatex');
    return [...new Set(T)];
  },
  maxSide(side) {
    const d = this.X.div;
    if (d === 'MT' || d === 'FT') return 2;
    if (d === 'TR') return 3;
    return side === 0 ? 1 : 7;
  },
  draw() {
    const X = this.X, st = this.step;
    const prog = `<div class="row wrapr gap4 mb8">${this.STEPS.map((s, i) => `<span class="chip ${i === st ? 'on' : i < st ? 'good' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
    let body = '', canNext = true;
    const A = {
      back: () => { if (this.step === 0) UI.go(() => Menu.main(), { fast: true }); else { this.step--; this.draw(); } },
      next: () => { this.step++; if (this.step >= this.STEPS.length) this.launch(); else this.draw(); },
      co: v => { X.company = v; X.filterCo = v; this.step++; this.draw(); },
      div: v => { X.div = v; X.mine = []; X.opps = []; this.step++; this.draw(); },
      fco: v => { X.filterCo = v; this.draw(); },
      pick: v => this.toggle(v),
      rm: v => { X.mine = X.mine.filter(i => i !== v); X.opps = X.opps.filter(i => i !== v); this.draw(); },
      rand: () => this.randomFill(),
      team: v => { const W = this.world(); const tm = W.teams[v]; if (!tm) return; const side = this.step === 2 ? 'mine' : 'opps'; X[side] = tm.members.slice(0, this.maxSide(this.step === 2 ? 0 : 1)); this.draw(); },
      type: v => { X.type = v; const mt = MATCH_TYPES[v]; X.rules.dq = !mt.nodq; X.rules.countout = !mt.nodq; this.step++; this.draw(); },
      arena: v => { X.arena = v; this.step++; this.draw(); },
      dq: () => { X.rules.dq = !X.rules.dq; this.draw(); },
      co2: () => { X.rules.countout = !X.rules.countout; this.draw(); },
      tl: v => { X.rules.timeLimit = +v; this.draw(); },
      il: v => { X.rules.ironLimit = +v; this.draw(); },
      diff: v => { X.diff = v; this.draw(); },
      ctrl: v => { const cur = X.ctrl[v] || 'cpu'; X.ctrl[v] = cur === 'cpu' ? 'p1' : cur === 'p1' ? 'p2' : 'cpu'; this.draw(); },
      title: v => { X.titleName = v; this.draw(); },
      go: () => this.launch()
    };
    const C = { q: v => { X.q = v; clearTimeout(this._qt); this._qt = setTimeout(() => this.draw(), 250); } };
    if (st === 0) {
      body = `<h2 class="h2">Escolha a empresa</h2><p class="small dim">Você pode misturar lutadores de empresas diferentes nos próximos passos (dream match).</p>
        <div class="grid2 m3">${[['WWE', '🔴 WWE', 'Raw, SmackDown, NXT, Evolve'], ['AEW', '🟡 AEW', 'Dynamite, Collision, ROH'], ['TNA', '🔵 TNA', 'Impact, X Division'], ['INDIE', '🟢 Independentes', 'Quintal até NWA/MLW/GCW'], ['MINE', '⭐ Meus lutadores', 'Criados na Carreira/Universo'], ['ALL', '🌎 Todas (dream match)', 'Elenco completo']].map(([k, n, d]) => `<button class="btn" data-a="co" data-v="${k}" style="flex-direction:column;min-height:84px"><span>${n}</span><small style="font:600 .7rem var(--fb);text-transform:none;color:var(--dim)">${d}</small></button>`).join('')}</div>`;
      canNext = false;
    } else if (st === 1) {
      body = `<h2 class="h2">Divisão</h2><div class="grid2 m3">${[['M', '♂ Masculina'], ['F', '♀ Feminina'], ['H', '🏋️ Peso-pesado'], ['C', '⚡ Cruiserweight / X Division'], ['MT', '🤝 Tag masculina'], ['FT', '🤝 Tag feminina'], ['TR', '👥 Trios']].map(([k, n]) => `<button class="btn ${X.div === k ? 'pri' : ''}" data-a="div" data-v="${k}" style="min-height:64px">${n}</button>`).join('')}</div>`;
      canNext = false;
    } else if (st === 2 || st === 3) {
      const side = st === 2 ? 0 : 1, key = side ? 'opps' : 'mine';
      const max = this.maxSide(side);
      const sel = X[key];
      const used = new Set([...X.mine, ...X.opps]);
      const q = X.q.toLowerCase();
      let list = this.pool().filter(w => this.divOk(w, X.div) && (!q || w.name.toLowerCase().includes(q)));
      if (X.filterCo === 'MINE') list = list.filter(w => w.mine);
      else if (X.filterCo !== 'ALL') list = list.filter(w => w.company === X.filterCo);
      list.sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats));
      const W = this.world();
      const teams = (X.div === 'MT' || X.div === 'FT') ? Object.values(W.teams).filter(t => t.members.length === 2 && W.wrestlers[t.members[0]] && this.divOk(W.wrestlers[t.members[0]], X.div) && (X.filterCo === 'ALL' || W.wrestlers[t.members[0]].company === X.filterCo)) : [];
      body = `<h2 class="h2">${side ? 'Oponente(s)' : 'Seu lado'}</h2>
        <p class="small dim">${side ? 'Escolha 1 ou mais oponentes (2+ libera Triple Threat, Fatal 4-Way, Battle Royal…).' : `Escolha até ${max} lutador(es).`} Selecionados: ${sel.length}/${max}</p>
        <div class="row wrapr gap6 mb8">${sel.map(id => { const w = this.byId(id); return w ? `<span class="chip on" data-a="rm" data-v="${id}">${esc(w.name)} ✕</span>` : ''; }).join('') || '<span class="tiny dim">ninguém ainda</span>'}</div>
        <div class="tabs mb8">${[['ALL', 'Todas'], ['WWE', 'WWE'], ['AEW', 'AEW'], ['TNA', 'TNA'], ['INDIE', 'Indies'], ['MINE', 'Meus']].map(([k, n]) => `<div class="tab ${X.filterCo === k ? 'on' : ''}" data-a="fco" data-v="${k}">${n}</div>`).join('')}</div>
        <div class="row mb8"><input type="text" placeholder="🔎 Buscar lutador" value="${esc(X.q)}" data-c="q"><button class="btn sm" data-a="rand">🎲 Aleatório</button></div>
        ${teams.length ? `<div class="tabs mb8">${teams.map(t => `<div class="tab" data-a="team" data-v="${t.id}">🤝 ${esc(t.n)}</div>`).join('')}</div>` : ''}
        <div class="list">${list.slice(0, 120).map(w => {
          const on = sel.includes(w.id), dis = !on && used.has(w.id);
          return `<div class="li click ${on ? 'sel' : ''}" data-a="pick" data-v="${w.id}" style="${dis ? 'opacity:.35' : ''}"><div class="av">${Art.avatar(w.look)}</div><div class="grow"><div class="t">${esc(w.name)}</div><div class="tiny dim">${esc(BRANDS[w.brand] ? BRANDS[w.brand].n : w.company)} · ${STYLES[w.style] ? STYLES[w.style].n : ''} · ${w.align === 'heel' ? 'Heel' : 'Face'}${w.wclass === 'C' ? ' · Cruiser' : ''}</div></div><div class="heavy gold">${ovrOf(w.stats)}</div></div>`;
        }).join('') || '<p class="dim">Ninguém encontrado.</p>'}</div>`;
      canNext = sel.length > 0 && (side === 0 || this.typesFor(X.mine.length, X.opps.length).length > 0);
    } else if (st === 4) {
      const T = this.typesFor(X.mine.length, X.opps.length);
      if (!T.includes(X.type)) X.type = T[0];
      body = `<h2 class="h2">Tipo de luta</h2><div class="list">${T.map(k => `<button class="btn ${X.type === k ? 'pri' : ''}" style="justify-content:space-between;text-align:left" data-a="type" data-v="${k}"><span>${MATCH_TYPES[k].n}</span><small style="font:600 .72rem var(--fb);text-transform:none;color:var(--dim);max-width:60%">${MATCH_TYPES[k].d}</small></button>`).join('')}</div>`;
      canNext = false;
    } else if (st === 5) {
      body = `<h2 class="h2">Arena</h2><div class="grid2 m3">${ARENAS.map(a => `<button class="btn ${X.arena === a.id ? 'pri' : ''}" data-a="arena" data-v="${a.id}" style="min-height:64px;flex-direction:column"><span>${esc(a.n)}</span><small class="tiny dim">${'★'.repeat(a.tier + 1)}</small></button>`).join('')}</div>`;
      canNext = false;
    } else if (st === 6) {
      const mt = MATCH_TYPES[X.type];
      body = `<h2 class="h2">Regras</h2><div class="panel">
        ${SettingsUI.row('Desqualificação (DQ)', UI.toggle(X.rules.dq, 'dq'), mt.nodq ? 'Este tipo de luta normalmente é sem DQ.' : 'Trapaças vistas e armas podem desqualificar.')}
        ${SettingsUI.row('Contagem fora do ringue', UI.toggle(X.rules.countout, 'co2'), 'Fora do ringue até o 10 = derrota.')}
        ${mt.ironman ? SettingsUI.row('Duração do Iron Man', UI.seg([[10, '10 min'], [20, '20 min'], [30, '30 min']], X.rules.ironLimit, 'il'), '1 rodada = 1 minuto.') : SettingsUI.row('Limite de tempo', UI.seg([[0, 'Sem'], [10, '10'], [15, '15'], [20, '20']], X.rules.timeLimit, 'tl'), 'Em rodadas. Fim do tempo = empate.')}
        ${X.type === 'title' ? SettingsUI.row('Cinturão em jogo', `<select data-c="titleSel">${['Cinturão de Exibição', ...TITLES.map(t => t.n)].map(n => `<option ${X.titleName === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`, 'O oponente é o campeão.') : ''}
      </div>`;
      C.titleSel = v => { X.titleName = v; };
    } else if (st === 7) {
      const all = [...X.mine.map(id => [id, 0]), ...X.opps.map(id => [id, 1])];
      for (const [id, side] of all) if (!X.ctrl[id]) X.ctrl[id] = side === 0 && id === X.mine[0] ? 'p1' : 'cpu';
      const lbl = { cpu: '🤖 CPU', p1: '🎮 Jogador 1', p2: '🎮 Jogador 2' };
      const anyHuman = Object.values(X.ctrl).some(v => v !== 'cpu');
      body = `<h2 class="h2">Dificuldade e controle</h2>
        <div class="panel">${SettingsUI.row('Dificuldade da CPU', UI.seg(Object.entries(DIFFS).map(([k, v]) => [k, v.n]), X.diff, 'diff'))}</div>
        <p class="small dim mt12">Toque em cada lutador para trocar: CPU → Jogador 1 → Jogador 2. Dois jogadores = passem o aparelho a cada turno. Todos CPU = assistir.</p>
        <div class="list">${all.map(([id, side]) => { const w = this.byId(id); return `<div class="li click" data-a="ctrl" data-v="${id}"><div class="av">${Art.avatar(w.look)}</div><div class="grow"><div class="t">${esc(w.name)}</div><div class="tiny dim">${side ? 'Oponente' : 'Seu lado'}</div></div><span class="chip ${X.ctrl[id] !== 'cpu' ? 'on' : ''}">${lbl[X.ctrl[id]]}</span></div>`; }).join('')}</div>
        <div class="panel mt12"><b>${MATCH_TYPES[X.type].n}</b> · ${esc((ARENAS.find(a => a.id === X.arena) || {}).n || '')}${X.type === 'rumble' ? ' · as vagas restantes serão preenchidas automaticamente' : ''}<br><span class="small dim">${anyHuman ? '' : 'Modo espectador: CPU × CPU.'}</span></div>
        <button class="btn pri big block mt12" data-a="go">🔔 Começar a luta!</button>`;
      canNext = false;
    }
    UI.render(UI.topbar('Luta Normal') + `<div class="wrap">${prog}${body}
      <div class="row between mt16"><button class="btn" data-a="back">← Voltar</button>${canNext ? '<button class="btn pri" data-a="next">Próximo →</button>' : ''}</div></div>`, A, C, { back: A.back, keepScroll: st === 2 || st === 3 });
  },
  toggle(id) {
    const X = this.X, key = this.step === 2 ? 'mine' : 'opps', max = this.maxSide(this.step === 2 ? 0 : 1);
    const other = key === 'mine' ? 'opps' : 'mine';
    if (X[other].includes(id)) { UI.toast('Esse lutador já está do outro lado.'); return; }
    if (X[key].includes(id)) X[key] = X[key].filter(i => i !== id);
    else { if (X[key].length >= max) X[key].shift(); X[key].push(id); }
    this.draw();
  },
  randomFill() {
    const X = this.X, key = this.step === 2 ? 'mine' : 'opps', max = this.step === 2 ? this.maxSide(0) : (X.div === 'MT' || X.div === 'FT' ? 2 : X.div === 'TR' ? 3 : 1);
    const used = new Set([...X.mine, ...X.opps]);
    let list = this.pool().filter(w => this.divOk(w, X.div) && !used.has(w.id));
    if (X.filterCo !== 'ALL' && X.filterCo !== 'MINE') list = list.filter(w => w.company === X.filterCo);
    shuffle(list);
    X[key] = list.slice(0, max).map(w => w.id);
    this.draw();
  },
  async launch() {
    const X = this.X;
    const mt = MATCH_TYPES[X.type];
    const ctrlOf = id => X.ctrl[id] === 'p1' ? { ctrl: 'human', player: 1 } : X.ctrl[id] === 'p2' ? { ctrl: 'human', player: 2 } : { ctrl: 'cpu', player: 0 };
    const mk = id => Object.assign({ src: this.byId(id) }, ctrlOf(id));
    let teams;
    if (mt.tag) teams = [X.mine.map(mk), X.opps.map(mk)];
    else if (X.mine.length === 1 && X.opps.length === 1 && !mt.rumble && !mt.elim) teams = [[mk(X.mine[0])], [mk(X.opps[0])]];
    else teams = [...X.mine, ...X.opps].map(id => [mk(id)]);
    if (mt.rumble) {
      const used = new Set([...X.mine, ...X.opps]);
      const extra = shuffle(this.pool().filter(w => !used.has(w.id) && this.divOk(w, X.div === 'MT' || X.div === 'TR' ? 'M' : X.div === 'FT' ? 'F' : X.div))).slice(0, Math.max(0, 30 - teams.length));
      for (const w of extra) teams.push([{ src: w, ctrl: 'cpu' }]);
      shuffle(teams);
    }
    const arena = ARENAS.find(a => a.id === X.arena) || ARENAS[5];
    const co = this.byId(X.mine[0]) ? this.byId(X.mine[0]).company : 'WWE';
    const color = (COMPANIES[co] || COMPANIES.WWE).color;
    await UI.loading(1000);
    const M = Combat.create({ type: X.type, teams, rules: Object.assign({}, X.rules), tier: arena.tier, label: arena.n, color, diff: X.diff, mode: 'exh',
      title: X.type === 'title' ? { n: X.titleName, champTeam: 1 } : null });
    M.onEnd = (r, MM) => this.results(r, MM);
    UI.go(() => Combat.run(M), { label: MATCH_TYPES[X.type].n, color });
  },
  results(r, M) {
    Stage.set({ ring: false, tier: M.tier });
    Music.game();
    const rows = M.fighters.filter(f => f.entered).map(f => `<tr><td>${esc(f.name)}${r.winner === f ? ' 🏆' : ''}</td><td>${Math.round(f.hp)}</td><td>${f.stat.dmg}</td><td>${f.stat.cards}</td><td>${f.stat.specials}</td></tr>`).join('');
    UI.render(UI.topbar('Resultado') + `<div class="wrap col">
      <div class="panel center"><div class="h2">${r.draw ? 'EMPATE' : esc(r.winner.name) + ' venceu'}</div><div class="dim">${r.draw ? esc(r.method) : 'por ' + (METHOD_N[r.method] || r.method)} · ${MATCH_TYPES[M.type].n}${r.titleChange ? ' · NOVO CAMPEÃO!' : ''}</div>
        <div class="mt12">${starsHTML(r.rating)}</div><div class="small dim">Nota da luta: ${r.rating.toFixed(2)} / 5</div></div>
      <div class="panel"><div class="kv"><span>Rodadas</span><span>${M.round}</span><span>Near falls</span><span>${Math.floor(M.rate.nearFalls)}</span><span>Reversões</span><span>${M.rate.reversals}</span><span>Viradas</span><span>${M.rate.leadChanges}</span><span>Momentos marcantes</span><span>${M.rate.highspots}</span><span>Hype médio</span><span>${Math.round(avg(M.rate.hypeSamples))}</span></div></div>
      <div class="panel scrollx"><table class="tbl"><tr><th>Lutador</th><th>Vida</th><th>Dano</th><th>Cartas</th><th>Especiais</th></tr>${rows}</table></div>
      <div class="grid2"><button class="btn pri" data-a="again">🔁 Revanche</button><button class="btn" data-a="new">🤼 Nova luta</button><button class="btn" data-a="edit">✏️ Mudar lutadores</button><button class="btn" data-a="menu">🏠 Menu</button></div></div>`, {
      back: () => UI.go(() => Menu.main()), menu: () => UI.go(() => Menu.main()),
      again: () => this.launch(), new: () => this.start(false), edit: () => this.start(true)
    }, {}, { back: () => Menu.main() });
  }
};
