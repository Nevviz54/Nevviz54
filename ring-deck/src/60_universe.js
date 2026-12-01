'use strict';
/* =========================================================
   60_universe.js — Modo Universo
   Escolha as empresas (ou um universo compartilhado com
   invasões), calendário com shows semanais e eventos mensais,
   booking automático editável, cada luta jogada ou simulada,
   edição completa, draft anual, notícias, rankings, histórico
   de títulos, Hall da Fama e importação do lutador da carreira.
   ========================================================= */
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const Universe = {
  U: null, slot: 1, tab: 'cal',
  key(s) { return 'rd_univ_' + s; },
  save() { if (this.U) { this.U.saved = Date.now(); Store.set(this.key(this.slot), this.U); } },
  W() { return this.U.world; },
  customWrestlers() {
    const out = [];
    for (let s = 1; s <= 3; s++) { const U = Store.get(this.key(s), null); if (U && U.world) for (const w of Object.values(U.world.wrestlers)) if (w.custom && !w.mine) out.push(Object.assign({}, w, { mine: true })); }
    return out;
  },
  /* ---------- slots ---------- */
  slots() {
    Stage.set({ tier: 5, label: 'MODO UNIVERSO', color: '#22d3ee', ring: false, hype: .4 });
    Music.game();
    const rows = [1, 2, 3].map(s => {
      const U = Store.get(this.key(s), null);
      if (!U) return `<div class="panel row"><div class="grow"><div class="h3">Slot ${s}</div><div class="dim small">Vazio</div></div><button class="btn pri" data-a="new" data-v="${s}">＋ Novo universo</button></div>`;
      return `<div class="panel row"><div class="grow"><div class="h3">${esc(U.name)}</div><div class="small dim">${U.companies.join(' · ')}${U.shared ? ' · compartilhado' : ''} · ${U.year}, semana ${U.week}</div></div>
        <div class="col gap6"><button class="btn sm pri" data-a="cont" data-v="${s}">▶ Continuar</button><button class="btn xs" data-a="exp" data-v="${s}">📤 Exportar</button><button class="btn xs danger" data-a="del" data-v="${s}">🗑 Apagar</button></div></div>`;
    }).join('');
    UI.render(UI.topbar('Modo Universo') + `<div class="wrap col">${rows}<button class="btn" data-a="imp">📥 Importar save por código</button></div>`, {
      back: () => UI.go(() => Menu.main(), { fast: true }),
      new: s => { this.slot = +s; this.setup(); },
      cont: async s => { this.slot = +s; this.U = Store.get(this.key(s)); await UI.loading(600); UI.go(() => this.hub(), { label: this.U.name, color: '#22d3ee' }); },
      del: async s => { if (await UI.confirm('Apagar este universo?', { danger: true, yes: 'Apagar' })) { Store.del(this.key(s)); this.slots(); } },
      exp: s => { const code = SaveCode.encode({ kind: 'universe', U: Store.get(this.key(s)) }); UI.modal({ title: 'Código do save', html: `<textarea readonly onclick="this.select()">${code}</textarea>`, buttons: [{ label: 'Copiar', value: 1, cls: 'pri', onClick: () => { try { navigator.clipboard.writeText(code); UI.toast('Copiado!'); } catch (e) { /* ok */ } return false; } }, { label: 'Fechar', value: 0 }] }); },
      imp: async () => {
        const code = await UI.prompt('Cole o código do save:', '', { multiline: true }); if (!code) return;
        try { const o = SaveCode.decode(code); if (o.kind !== 'universe') throw new Error('Esse código não é de Universo.'); const s = await UI.choose('Importar para qual slot?', [1, 2, 3].map(n => ({ label: 'Slot ' + n, value: n }))); if (!s) return; Store.set(this.key(s), o.U); UI.toast('✔ Importado!'); this.slots(); }
        catch (e) { UI.alert('Não deu para importar: ' + esc(e.message)); }
      }
    }, {}, { back: () => Menu.main() });
  },
  setup() {
    const S = { name: 'Meu Universo', companies: { WWE: true, AEW: true, TNA: true }, shared: false, invasions: true, injuries: true, indies: false };
    const draw = () => UI.render(UI.topbar('Novo universo') + `<div class="wrap col"><div class="panel">
      <label class="fld">Nome<input type="text" maxlength="30" value="${esc(S.name)}" data-c="name"></label>
      ${['WWE', 'AEW', 'TNA'].map(c => SettingsUI.row(`${c}`, UI.toggle(S.companies[c], 'co', c), c === 'WWE' ? 'Raw, SmackDown, NXT, Evolve, WWE ID' : c === 'AEW' ? 'Dynamite, Collision, ROH' : 'Impact')).join('')}
      ${SettingsUI.row('Circuito independente', UI.toggle(S.indies, 'indies'), 'Inclui Quintal, Subsolo, Southern Iron, NWA, MLW, GCW.')}
      ${SettingsUI.row('Universo compartilhado', UI.toggle(S.shared, 'shared'), 'Todas as empresas no mesmo mundo: dream matches e trocas.')}
      ${SettingsUI.row('Invasões entre empresas', UI.toggle(S.invasions, 'inv'), 'Lutadores de outras empresas aparecem de surpresa.')}
      ${SettingsUI.row('Lesões', UI.toggle(S.injuries, 'inj'))}
      </div><button class="btn pri big" data-a="go">🌎 Criar universo</button></div>`, {
      back: () => this.slots(),
      co: c => { S.companies[c] = !S.companies[c]; draw(); }, indies: () => { S.indies = !S.indies; draw(); },
      shared: () => { S.shared = !S.shared; draw(); }, inv: () => { S.invasions = !S.invasions; draw(); }, inj: () => { S.injuries = !S.injuries; draw(); },
      go: async () => {
        const cos = Object.keys(S.companies).filter(c => S.companies[c]);
        if (!cos.length && !S.indies) { UI.toast('Escolha pelo menos uma empresa.'); return; }
        await UI.loading(900);
        const W = buildWorld({ companies: cos, indies: S.indies });
        this.U = { v: 1, name: S.name || 'Universo', companies: cos.concat(S.indies ? ['INDIE'] : []), shared: S.shared, invasions: S.invasions, injuries: S.injuries, world: W, week: 1, year: 2026, cards: {}, news: [], results: [], draftYear: 0 };
        this.news(`🌎 O universo "${this.U.name}" começa! Campeões definidos pelo booking automático (edite em Títulos).`);
        this.weekCards();
        this.save();
        UI.go(() => this.hub(), { label: this.U.name, color: '#22d3ee' });
      }
    }, { name: v => { S.name = v; } }, { back: () => this.slots() });
    draw();
  },
  news(t) { const U = this.U; U.news.unshift({ t, w: U.week, y: U.year }); if (U.news.length > 150) U.news.pop(); },
  month() { return Math.floor((this.U.week - 1) / 4) + 1; },
  isPLE() { return this.U.week % 4 === 0; },
  /* ---------- shows da semana ---------- */
  weekShows() {
    const U = this.U, W = this.W(), S = [];
    for (const id in W.brands) {
      const b = W.brands[id];
      if (b.program || b.hidden) continue;
      if (b.company === 'INDIE' && !U.companies.includes('INDIE')) continue;
      S.push({ key: id + ':1', brand: id, n: b.show, day: b.day });
      if (b.show2) S.push({ key: id + ':2', brand: id, n: b.show2, day: b.day2 });
    }
    if (this.isPLE()) {
      for (const co of U.companies) {
        const evs = W.events[co] || EVENTS.INDIE;
        S.push({ key: 'ple:' + co, brand: null, company: co, n: evs[this.month() - 1], day: 0, ple: true });
        if (co === 'WWE' && W.brands.nxt) S.push({ key: 'ple:NXT', brand: 'nxt', n: (W.events.NXT || EVENTS.NXT)[this.month() - 1], day: 6, ple: true });
      }
    }
    if (U.companies.includes('WWE') && W.brands.wweid && this.U.week % 4 === 2) S.push({ key: 'wweid:1', brand: 'wweid', n: 'WWE ID Showcase', day: 6 });
    return S.sort((a, b) => a.day - b.day);
  },
  showRoster(sh) {
    const W = this.W(), U = this.U;
    let ws = Object.values(W.wrestlers).filter(w => !w.retired && !(U.injuries && w.injured > 0));
    if (sh.ple && !sh.brand) ws = ws.filter(w => w.company === sh.company);
    else ws = ws.filter(w => w.brand === sh.brand || (sh.brand === 'aew' && w.brand === 'aew'));
    return ws;
  },
  weekCards() {
    const U = this.U;
    U.cards = {};
    for (const sh of this.weekShows()) U.cards[sh.key] = { sh, matches: this.autoBook(sh), done: false };
  },
  mkMatch(type, sides, titleId = null, note = '') { return { id: uid('m'), type, sides, titleId, done: false, res: null, note }; },
  autoBook(sh) {
    const W = this.W(), U = this.U;
    const ros = this.showRoster(sh);
    const used = new Set();
    const M = [];
    const free = (arr) => arr.filter(w => !used.has(w.id));
    const take = w => { used.add(w.id); return w.id; };
    const byOvr = arr => arr.slice().sort((a, b) => ovrOf(b.stats) + b.pts / 5 - ovrOf(a.stats) - a.pts / 5);
    const titles = Object.values(W.titles).filter(t => sh.ple && !sh.brand ? (W.brands[t.brand] && W.brands[t.brand].company === sh.company) : t.brand === sh.brand);
    const big = sh.ple ? 7 : 5;
    // rivalidades primeiro
    for (const rv of W.rivalries) {
      const a = W.wrestlers[rv.a], b = W.wrestlers[rv.b];
      if (!a || !b || used.has(a.id) || used.has(b.id) || !ros.includes(a) || !ros.includes(b)) continue;
      if (sh.ple || chance(.6)) { const tp = sh.ple && rv.int >= 70 ? pick(['hardcore', 'cage', 'ladder', 'lms', 'tables']) : 'singles'; M.push(this.mkMatch(tp, [[take(a)], [take(b)]], null, `🔥 Rivalidade (${rv.int}%)`)); }
    }
    // títulos
    for (const t of titles.sort((a, b) => b.prestige - a.prestige)) {
      if (M.length >= big) break;
      if (!(sh.ple || chance(t.prestige >= 9 ? .15 : .25))) continue;
      if (t.div === 'MT' || t.div === 'FT' || t.div === 'TR') {
        const g = t.div === 'FT' ? 'F' : 'M', n = t.div === 'TR' ? 3 : 2;
        const champ = W.teams[t.holder];
        const teams = Object.values(W.teams).filter(tm => tm.id !== t.holder && tm.members.length === n && tm.members.every(id => W.wrestlers[id] && W.wrestlers[id].gender === g && ros.includes(W.wrestlers[id]) && !used.has(id)));
        if (champ && champ.members.every(id => W.wrestlers[id] && ros.includes(W.wrestlers[id]) && !used.has(id)) && teams.length) {
          const ch = pick(teams);
          M.push(this.mkMatch(t.div === 'TR' ? 'trios' : 'tag', [champ.members.map(id => take(W.wrestlers[id])), ch.members.map(id => take(W.wrestlers[id]))], t.id));
        }
        continue;
      }
      const champ = W.wrestlers[t.holder];
      const pool = free(brandPool(W, t.brand, t.div)).filter(w => ros.includes(w) && w.id !== t.holder);
      if (!pool.length) continue;
      const ch = byOvr(pool)[randi(0, Math.min(3, pool.length - 1))];
      if (champ && ros.includes(champ) && !used.has(champ.id)) M.push(this.mkMatch(t.div === 'X' && chance(.3) ? 'ultimatex' : 'title', t.div === 'X' && chance(.3) ? [[take(champ)], [take(ch)], ...(free(pool).slice(0, 1).map(w => [take(w)]))] : [[take(champ)], [take(ch)]], t.id));
      else if (!t.holder) M.push(this.mkMatch('title', [[take(ch)], [take(byOvr(free(pool))[0] || ch)]], t.id, 'Título vago'));
    }
    // duplas
    const tms = Object.values(W.teams).filter(tm => tm.members.length === 2 && tm.members.every(id => W.wrestlers[id] && ros.includes(W.wrestlers[id]) && !used.has(id)));
    if (tms.length >= 2 && M.length < big && chance(.7)) { const [a, b] = shuffle(tms.slice()).slice(0, 2); M.push(this.mkMatch('tag', [a.members.map(id => take(W.wrestlers[id])), b.members.map(id => take(W.wrestlers[id]))])); }
    // invasão
    if (U.shared && U.invasions && chance(.12)) {
      const inv = Object.values(W.wrestlers).filter(w => !ros.includes(w) && !w.retired && w.company !== (W.brands[sh.brand] ? W.brands[sh.brand].company : sh.company) && w.company !== 'INDIE');
      const loc = byOvr(free(ros))[0];
      if (inv.length && loc) { const i = pick(byOvr(inv).slice(0, 10)); M.push(this.mkMatch('singles', [[take(loc)], [take(i)]], null, `⚠️ INVASÃO! ${i.company} invade ${sh.n}`)); this.news(`⚠️ INVASÃO! ${i.name} (${i.company}) aparece no ${sh.n}!`); }
    }
    // resto do card
    for (const g of ['F', 'M', 'M', 'F', 'M', 'M']) {
      if (M.length >= big) break;
      const pool = byOvr(free(ros.filter(w => w.gender === g)));
      if (pool.length < 2) continue;
      const r = Math.random();
      if (r < .15 && pool.length >= 3) M.push(this.mkMatch('triple', shuffle(pool.slice(0, 6)).slice(0, 3).map(w => [take(w)])));
      else if (sh.ple && r < .35) { const [a, b] = shuffle(pool.slice(0, 6)).slice(0, 2); M.push(this.mkMatch(pick(['hardcore', 'ladder', 'cage', 'lms', 'tables', 'submission']), [[take(a)], [take(b)]])); }
      else { const a = pool[randi(0, Math.min(5, pool.length - 1))]; const b = pick(free(pool.filter(x => x.id !== a.id)).slice(0, 8)); if (b) M.push(this.mkMatch('singles', [[take(a)], [take(b)]])); }
    }
    // Rumble em janeiro (WWE)
    if (sh.ple && sh.company === 'WWE' && this.month() === 1) {
      const pool = shuffle(ros.filter(w => w.gender === 'M')).slice(0, 30);
      if (pool.length >= 10) M.push(this.mkMatch('rumble', pool.map(w => [w.id]), null, 'Royal Rumble'));
    }
    // torneios da AEW
    if (sh.brand === 'aew' && !sh.ple && sh.key.endsWith(':1')) {
      const tor = TOURNAMENTS.find(t => t.month === this.month());
      if (tor) { const p = byOvr(free(ros.filter(w => w.gender === 'M'))).slice(0, 2); if (p.length === 2) M.unshift(this.mkMatch('singles', [[take(p[0])], [take(p[1])]], null, `🏆 ${tor.n}`)); }
    }
    // main event por último: mais prestígio
    M.sort((a, b) => (a.titleId ? (W.titles[a.titleId] || { prestige: 0 }).prestige : 0) - (b.titleId ? (W.titles[b.titleId] || { prestige: 0 }).prestige : 0));
    return M;
  },
  /* ---------- hub ---------- */
  hub(tab) {
    if (tab) this.tab = tab;
    const U = this.U;
    Stage.set({ tier: 5, label: U.name.toUpperCase(), color: '#22d3ee', ring: false, hype: .3 });
    Music.game();
    const tabs = [['cal', '📅 Calendário'], ['roster', '🧑‍🤝‍🧑 Elenco'], ['titles', '🏆 Títulos'], ['riv', '🔥 Rivalidades'], ['teams', '🤝 Equipes'], ['news', '📰 Notícias'], ['rank', '📊 Rankings'], ['hof', '🏛️ Hall da Fama'], ['edit', '🛠️ Editor']];
    const body = this['tab_' + this.tab]();
    UI.render(UI.topbar(esc(U.name), 'back', `<span class="chip">${U.year} · Sem. ${U.week}${this.isPLE() ? ' · ⭐' : ''}</span>`) + `<div class="wrap col"><div class="tabs">${tabs.map(([k, n]) => `<div class="tab ${this.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</div>`).join('')}</div>${body}</div>`,
      Object.assign({ back: () => { this.save(); UI.go(() => Menu.main()); }, tab: v => this.hub(v) }, this.acts()), this.chg(), { back: () => { this.save(); Menu.main(); }, keepScroll: true });
  },
  wname(id) { const W = this.W(); return W.wrestlers[id] ? W.wrestlers[id].name : W.teams[id] ? W.teams[id].n : '?'; },
  matchLine(m) { return m.sides.map(s => s.map(id => esc(this.wname(id))).join(' & ')).join(' <em>vs</em> '); },
  tab_cal() {
    const U = this.U;
    const shows = Object.entries(U.cards);
    const all = shows.every(([, c]) => c.done);
    return `<div class="panel small">${this.isPLE() ? '⭐ Semana de eventos especiais! ' : ''}Abra cada show para jogar, simular ou editar o card.</div>
      <div class="list">${shows.map(([k, c]) => `<div class="li click" data-a="show" data-v="${k}"><div class="grow"><div class="t">${c.done ? '✅ ' : ''}${esc(c.sh.n)}</div><div class="tiny dim">${DAYS[c.sh.day] || ''} · ${c.matches.length} luta(s)${c.sh.ple ? ' · Evento especial' : ''}</div></div><span class="chip ${c.done ? 'good' : ''}">${c.done ? 'concluído' : 'abrir ›'}</span></div>`).join('')}</div>
      <div class="grid2"><button class="btn" data-a="simweek">⏩ Simular shows restantes</button><button class="btn ${all ? 'pri' : ''}" data-a="advance">📅 Avançar semana</button></div>`;
  },
  tab_roster() {
    const W = this.W(), f = this.rf || { co: 'ALL', g: 'ALL', q: '' }; this.rf = f;
    let ws = Object.values(W.wrestlers);
    if (f.co !== 'ALL') ws = ws.filter(w => w.brand === f.co || w.company === f.co);
    if (f.g !== 'ALL') ws = ws.filter(w => w.gender === f.g);
    if (f.q) ws = ws.filter(w => w.name.toLowerCase().includes(f.q.toLowerCase()));
    ws.sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats));
    const brands = Object.keys(W.brands);
    return `<div class="row wrapr gap6"><select data-c="rfco"><option value="ALL">Todas as brands</option>${brands.map(b => `<option value="${b}" ${f.co === b ? 'selected' : ''}>${esc(W.brands[b].n)}</option>`).join('')}</select>
      ${UI.seg([['ALL', 'Todos'], ['M', 'Masc.'], ['F', 'Fem.']], f.g, 'rfg')}<input type="text" placeholder="🔎 Buscar" value="${esc(f.q)}" data-c="rfq" style="max-width:180px"></div>
      <div class="row wrapr gap6"><button class="btn sm pri" data-a="neww">＋ Criar lutador</button><button class="btn sm" data-a="impcar">📥 Importar da Carreira</button><span class="small dim">${ws.length} lutadores</span></div>
      <div class="list">${ws.slice(0, 150).map(w => `<div class="li click" data-a="editw" data-v="${w.id}"><div class="av">${Art.avatar(w.look)}</div><div class="grow"><div class="t">${esc(w.name)}${w.retired ? ' (aposentado)' : ''}${w.injured > 0 ? ' 🚑' + w.injured : ''}</div><div class="tiny dim">${esc(W.brands[w.brand] ? W.brands[w.brand].n : w.brand)} · ${STYLES[w.style] ? STYLES[w.style].n : ''} · ${w.align === 'heel' ? 'Heel' : 'Face'} · ${w.w}V ${w.l}D · contrato ${w.contract} sem.</div></div><div class="heavy gold">${ovrOf(w.stats)}</div></div>`).join('')}</div>`;
  },
  tab_titles() {
    const W = this.W();
    const by = {};
    for (const t of Object.values(W.titles)) (by[t.brand] = by[t.brand] || []).push(t);
    return `<button class="btn sm pri" data-a="newt">＋ Criar título</button>` + Object.entries(by).map(([b, ts]) => `<div class="panel"><div class="h3">${esc(W.brands[b] ? W.brands[b].n : b)}</div><div class="list">${ts.sort((a, c) => c.prestige - a.prestige).map(t => `<div class="li click" data-a="editt" data-v="${t.id}"><div class="grow"><div class="t">🏆 ${esc(t.n)}</div><div class="tiny dim">${{ M: 'Masculino', F: 'Feminino', MT: 'Duplas masc.', FT: 'Duplas fem.', TR: 'Trios', X: 'X Division' }[t.div]} · prestígio ${t.prestige}</div></div><div class="small gold">${esc(holderName(W, t))}</div></div>`).join('')}</div></div>`).join('');
  },
  tab_riv() {
    const W = this.W();
    return `<button class="btn sm pri" data-a="newr">＋ Nova rivalidade</button><div class="list">${W.rivalries.map((r, i) => `<div class="li"><div class="grow"><div class="t">${esc(this.wname(r.a))} 🔥 ${esc(this.wname(r.b))}</div><input type="range" min="0" max="100" value="${r.int}" data-c="rint" data-i="${i}"><div class="tiny dim">Intensidade: ${r.int}%</div></div><button class="btn xs danger" data-a="delr" data-v="${i}">✕</button></div>`).join('') || '<p class="dim small">Nenhuma rivalidade. Crie uma!</p>'}</div>`;
  },
  tab_teams() {
    const W = this.W();
    return `<div class="row gap6"><button class="btn sm pri" data-a="newteam">＋ Nova dupla/trio</button><button class="btn sm" data-a="newfac">＋ Nova facção</button></div>
      <h3 class="h3">Duplas e trios</h3><div class="list">${Object.values(W.teams).map(t => `<div class="li"><div class="grow"><div class="t">🤝 ${esc(t.n)}</div><div class="tiny dim">${t.members.map(id => esc(this.wname(id))).join(' & ')} · ${esc(W.brands[t.brand] ? W.brands[t.brand].n : '')}</div></div><button class="btn xs danger" data-a="delteam" data-v="${t.id}">✕</button></div>`).join('')}</div>
      <h3 class="h3">Facções</h3><div class="list">${Object.values(W.factions).map(f => `<div class="li"><div class="grow"><div class="t">👥 ${esc(f.n)}</div><div class="tiny dim">${f.members.map(id => esc(this.wname(id))).join(', ')}</div></div><button class="btn xs danger" data-a="delfac" data-v="${f.id}">✕</button></div>`).join('') || '<p class="dim small">Nenhuma facção.</p>'}</div>`;
  },
  tab_news() { return `<div class="feed">${this.U.news.map(n => `<div class="n">${esc(n.t)}<small>${n.y} · semana ${n.w}</small></div>`).join('')}</div>`; },
  tab_rank() {
    const W = this.W();
    const top = (g) => Object.values(W.wrestlers).filter(w => w.gender === g && !w.retired).sort((a, b) => b.pts - a.pts || b.w - a.w).slice(0, 10);
    const tbl = (list) => `<table class="tbl"><tr><th>#</th><th>Lutador</th><th>Pts</th><th>V-D</th></tr>${list.map((w, i) => `<tr><td>${i + 1}</td><td>${esc(w.name)}</td><td>${w.pts}</td><td>${w.w}-${w.l}</td></tr>`).join('')}</table>`;
    const teams = Object.values(W.teams).map(t => ({ t, p: sum(t.members.map(id => W.wrestlers[id] ? W.wrestlers[id].pts : 0)) })).sort((a, b) => b.p - a.p).slice(0, 8);
    return `<div class="grid2"><div class="panel scrollx"><h3 class="h3">Masculino</h3>${tbl(top('M'))}</div><div class="panel scrollx"><h3 class="h3">Feminino</h3>${tbl(top('F'))}</div></div>
      <div class="panel"><h3 class="h3">Duplas</h3>${teams.map((x, i) => `<div class="small">${i + 1}. ${esc(x.t.n)} — ${x.p} pts</div>`).join('')}</div>`;
  },
  tab_hof() {
    const W = this.W();
    const glob = Store.get('rd_hof', []).filter(h => h.hof);
    return `<div class="panel"><h3 class="h3">🏛️ Hall da Fama do universo</h3>${(W.hof || []).map(h => `<div class="small">• ${esc(h.name)} (${h.year})</div>`).join('') || '<p class="dim small">Ninguém ainda. Aposente lutadores no editor e induza aqui.</p>'}</div>
      <div class="panel"><h3 class="h3">Aposentados</h3>${Object.values(W.wrestlers).filter(w => w.retired).map(w => `<div class="li"><div class="grow">${esc(w.name)} · ${w.w}V</div>${(W.hof || []).some(h => h.id === w.id) ? '<span class="chip good">HOF</span>' : `<button class="btn xs gold" data-a="induct" data-v="${w.id}">Induzir</button>`}</div>`).join('') || '<p class="dim small">—</p>'}</div>
      <div class="panel"><h3 class="h3">Lendas da Carreira</h3>${glob.map(h => `<div class="small">• ${esc(h.name)} — legado ${fmtNum(h.legacy)}</div>`).join('') || '<p class="dim small">—</p>'}</div>`;
  },
  tab_edit() {
    const U = this.U, W = this.W();
    return `<div class="panel"><h3 class="h3">⚙️ Regras do universo</h3>
      ${SettingsUI.row('Lesões', UI.toggle(U.injuries, 'tinj'))}${SettingsUI.row('Invasões entre empresas', UI.toggle(U.invasions, 'tinv'), U.shared ? '' : 'Ligue o universo compartilhado para ter invasões.')}${SettingsUI.row('Universo compartilhado', UI.toggle(U.shared, 'tsh'))}</div>
      <div class="panel"><h3 class="h3">📺 Shows (brands)</h3><div class="list">${Object.values(W.brands).map(b => `<div class="li"><div class="grow"><div class="t">${esc(b.n)}</div><div class="tiny dim">${esc(b.show)}${b.show2 ? ' + ' + esc(b.show2) : ''} · ${DAYS[b.day]} · ${b.company}${b.hidden ? ' · oculto' : ''}</div></div><button class="btn xs" data-a="editb" data-v="${b.id}">✏️</button></div>`).join('')}</div><button class="btn sm pri mt8" data-a="newb">＋ Criar show</button></div>
      <div class="panel"><h3 class="h3">🏟️ Arenas</h3><div class="list">${W.arenas.map((a, i) => `<div class="li"><div class="grow">${esc(a.n)} <span class="tiny dim">nível ${a.tier}</span></div><button class="btn xs" data-a="edita" data-v="${i}">✏️</button></div>`).join('')}</div><button class="btn sm pri mt8" data-a="newa">＋ Criar arena</button></div>
      <div class="panel"><h3 class="h3">🗳️ Draft anual</h3><p class="small dim">Redistribui o elenco principal entre as brands de cada empresa e promove talentos do NXT/ROH.</p><button class="btn" data-a="draft">Realizar draft</button></div>
      <div class="panel"><h3 class="h3">📅 Eventos especiais</h3>${Object.entries(W.events).filter(([co]) => U.companies.includes(co) || (co === 'NXT' && U.companies.includes('WWE')) || (co === 'ROH' && U.companies.includes('AEW'))).map(([co, evs]) => `<div class="small"><b>${co}:</b> ${evs.map((e, i) => `<span class="chip" data-a="editev" data-v="${co}|${i}">${i + 1}. ${esc(e)}</span>`).join(' ')}</div>`).join('')}</div>`;
  },
  chg() {
    const U = this.U;
    return {
      rfco: v => { this.rf.co = v; this.hub(); }, rfq: v => { this.rf.q = v; clearTimeout(this._t); this._t = setTimeout(() => this.hub(), 300); },
      rint: (v, el) => { const r = this.W().rivalries[+el.dataset.i]; if (r) { r.int = +v; this.save(); } }
    };
  },
  acts() {
    const U = this.U, W = this.W();
    return {
      show: k => this.showScreen(k),
      simweek: async () => { for (const k in U.cards) if (!U.cards[k].done) await this.simShow(k, true); this.save(); this.hub('cal'); },
      advance: async () => { if (Object.values(U.cards).some(c => !c.done)) { if (!await UI.confirm('Há shows não concluídos. Simular tudo e avançar?')) return; for (const k in U.cards) if (!U.cards[k].done) await this.simShow(k, true); } this.advance(); },
      rfg: v => { this.rf.g = v; this.hub(); },
      neww: () => this.editWrestler(null), editw: id => this.editWrestler(id), impcar: () => this.importCareer(),
      newt: () => this.editTitle(null), editt: id => this.editTitle(id),
      newr: async () => { const a = await this.pickW('Primeiro rival'); if (!a) return; const b = await this.pickW('Segundo rival', w => w.id !== a); if (!b) return; W.rivalries.push({ a, b, int: 40 }); this.news(`🔥 Nova rivalidade: ${this.wname(a)} × ${this.wname(b)}!`); this.save(); this.hub(); },
      delr: i => { W.rivalries.splice(+i, 1); this.save(); this.hub(); },
      newteam: async () => { const n = await UI.prompt('Nome da dupla/trio:', 'Nova Dupla'); if (!n) return; const ms = []; for (let k = 0; k < 3; k++) { const id = await this.pickW(`Membro ${k + 1}${k === 2 ? ' (opcional)' : ''}`, w => !ms.includes(w.id)); if (!id) break; ms.push(id); } if (ms.length < 2) return; const id = uid('t'); W.teams[id] = { id, n, members: ms, brand: W.wrestlers[ms[0]].brand }; ms.forEach(m => W.wrestlers[m].team = id); this.save(); this.hub(); },
      delteam: id => { delete W.teams[id]; this.save(); this.hub(); },
      newfac: async () => { const n = await UI.prompt('Nome da facção:', 'Nova Ordem'); if (!n) return; const ms = []; for (let k = 0; k < 5; k++) { const id = await this.pickW(`Membro ${k + 1} (cancelar para terminar)`, w => !ms.includes(w.id)); if (!id) break; ms.push(id); } if (ms.length < 2) return; const id = uid('fa'); W.factions[id] = { id, n, members: ms }; ms.forEach(m => W.wrestlers[m].faction = id); this.news(`👥 Nova facção: ${n}!`); this.save(); this.hub(); },
      delfac: id => { delete W.factions[id]; this.save(); this.hub(); },
      induct: id => { W.hof = W.hof || []; const w = W.wrestlers[id]; W.hof.push({ id, name: w.name, year: U.year }); this.news(`🏛️ ${w.name} entra para o Hall da Fama!`); this.save(); UI.scene('title', { big: 'HALL DA FAMA', sub: esc(w.name), look: w.look, pose: 'win' }).then(() => this.hub()); },
      tinj: () => { U.injuries = !U.injuries; this.save(); this.hub(); }, tinv: () => { U.invasions = !U.invasions; this.save(); this.hub(); }, tsh: () => { U.shared = !U.shared; this.save(); this.hub(); },
      editb: id => this.editBrand(id), newb: () => this.editBrand(null),
      edita: i => this.editArena(+i), newa: () => this.editArena(-1),
      draft: () => this.draft(),
      editev: async v => { const [co, i] = v.split('|'); const n = await UI.prompt('Nome do evento:', W.events[co][+i]); if (n) { W.events[co][+i] = n; this.save(); this.hub(); } }
    };
  },
  /* ---------- seletores e editores ---------- */
  pickW(title, filter = () => true) {
    const W = this.W();
    let q = '';
    return new Promise(res => {
      const list = () => Object.values(W.wrestlers).filter(w => filter(w) && (!q || w.name.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 80);
      const items = () => list().map(w => `<div class="li click" data-a="p" data-v="${w.id}"><div class="grow"><div class="t">${esc(w.name)}</div><div class="tiny dim">${esc(W.brands[w.brand] ? W.brands[w.brand].n : '')} · OVR ${ovrOf(w.stats)}</div></div></div>`).join('');
      UI.modal({ title, html: `<input type="text" placeholder="🔎 Buscar" data-c="q"><div class="list mt8" id="pwl">${items()}</div>`, buttons: [{ label: 'Cancelar', value: null }], acts: { p: (v, el, back, close) => close(v) },
        chg: { q: (v, el, back) => { q = v.toLowerCase(); const l = $('#pwl', back); if (l) l.innerHTML = items(); } } }).then(res);
    });
  },
  editWrestler(id) {
    const W = this.W();
    const isNew = !id;
    const w = isNew ? Object.assign(makeWrestler(['Novo Lutador', 'M', Object.keys(W.brands)[0], 70, 'brawler', 'face', 'Golpe Final', 'strike']), { id: uid('w'), custom: true }) : deepClone(W.wrestlers[id]);
    const draw = () => UI.modal({
      title: isNew ? 'Criar lutador' : 'Editar lutador', wide: true,
      html: `<div class="row"><div style="width:80px;height:120px">${Art.avatar(w.look, { pose: 'taunt' })}</div><div class="grow col gap6">
        <label class="fld">Nome<input type="text" data-c="name" value="${esc(w.name)}"></label><label class="fld">Apelido<input type="text" data-c="nick" value="${esc(w.nick || '')}"></label></div></div>
        <div class="grid2 mt8"><label class="fld">Brand / empresa<select data-c="brand">${Object.values(W.brands).map(b => `<option value="${b.id}" ${w.brand === b.id ? 'selected' : ''}>${esc(b.n)} (${b.company})</option>`).join('')}</select></label>
        <label class="fld">Estilo<select data-c="style">${Object.entries(STYLES).map(([k, s]) => `<option value="${k}" ${w.style === k ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label>
        <label class="fld">Gênero<select data-c="gender"><option value="M" ${w.gender === 'M' ? 'selected' : ''}>Masculino</option><option value="F" ${w.gender === 'F' ? 'selected' : ''}>Feminino</option></select></label>
        <label class="fld">Alinhamento<select data-c="align"><option value="face" ${w.align === 'face' ? 'selected' : ''}>Face</option><option value="heel" ${w.align === 'heel' ? 'selected' : ''}>Heel</option></select></label>
        <label class="fld">Classe<select data-c="wclass"><option value="H" ${w.wclass === 'H' ? 'selected' : ''}>Peso-pesado</option><option value="C" ${w.wclass === 'C' ? 'selected' : ''}>Cruiser / X Division</option></select></label>
        <label class="fld">Finalizador<input type="text" data-c="fin" value="${esc(w.fin.n)}"></label>
        <label class="fld">Tipo do finalizador<select data-c="fk">${Object.entries(KIND_N).map(([k, n]) => `<option value="${k}" ${w.fin.k === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="fld">Música<select data-c="song">${Music.tracks.map(t2 => `<option value="${t2.id}" ${w.song === t2.id ? 'selected' : ''}>${esc(t2.n)}</option>`).join('')}</select></label></div>
        <div class="grid2 mt8">${Object.entries(ATTR_N).map(([k, n]) => `<label class="fld">${n}: <b id="st-${k}">${Math.round(w.stats[k])}</b><input type="range" min="20" max="99" value="${Math.round(w.stats[k])}" data-c="st" data-k="${k}"></label>`).join('')}</div>
        <div class="grid2 mt8"><label class="fld">Cor principal<input type="color" data-c="c1" value="${w.look.c1}"></label><label class="fld">Cor secundária<input type="color" data-c="c2" value="${w.look.c2}"></label>
        <label class="fld">Lesão (semanas)<input type="number" min="0" max="52" data-c="inj" value="${w.injured || 0}"></label><label class="fld">Contrato (semanas)<input type="number" min="0" max="520" data-c="ctr" value="${w.contract}"></label></div>
        <div class="row wrapr gap6 mt8"><button class="btn sm" data-a="rlook">🎲 Novo visual</button><button class="btn sm ${w.retired ? 'gold' : ''}" data-a="ret">${w.retired ? '↩️ Desaposentar' : '🎤 Aposentar'}</button>${!isNew ? '<button class="btn sm danger" data-a="del">🗑 Excluir</button>' : ''}</div>`,
      buttons: [{ label: 'Cancelar', value: null }, { label: 'Salvar', value: 'save', cls: 'pri' }],
      acts: {
        rlook: (v, el, back, close) => { w.look = Art.lookFromSeed(randi(1, 1e6), w.gender, w.style); close('redraw'); },
        ret: (v, el, back, close) => { w.retired = !w.retired; close('redraw'); },
        del: async (v, el, back, close) => { close('del'); }
      },
      chg: {
        name: v => w.name = v, nick: v => w.nick = v, brand: v => { w.brand = v; w.company = W.brands[v].company; }, style: v => w.style = v, gender: v => { w.gender = v; w.look.gender = v; },
        align: v => w.align = v, wclass: v => w.wclass = v, fin: v => w.fin.n = v, fk: v => w.fin.k = v, song: v => w.song = v,
        st: (v, el, back) => { w.stats[el.dataset.k] = +v; const s = $('#st-' + el.dataset.k, back); if (s) s.textContent = v; },
        c1: v => w.look.c1 = v, c2: v => w.look.c2 = v, inj: v => w.injured = +v, ctr: v => w.contract = +v
      }
    }).then(async r => {
      if (r === 'redraw') return draw();
      if (r === 'del') { if (await UI.confirm(`Excluir ${esc(w.name)}?`, { danger: true })) { delete W.wrestlers[w.id]; for (const t of Object.values(W.titles)) if (t.holder === w.id) t.holder = null; W.rivalries = W.rivalries.filter(x => x.a !== w.id && x.b !== w.id); this.save(); } return this.hub(); }
      if (r === 'save') { W.wrestlers[w.id] = w; if (isNew) this.news(`🆕 ${w.name} estreia no ${W.brands[w.brand].n}!`); this.save(); this.hub(); }
    });
    draw();
  },
  editTitle(id) {
    const W = this.W(), isNew = !id;
    const t = isNew ? { id: uid('ti'), n: 'Novo Cinturão', brand: Object.keys(W.brands)[0], div: 'M', prestige: 5, holder: null, history: [] } : W.titles[id];
    const draw = () => UI.modal({ title: isNew ? 'Criar título' : esc(t.n), html: `<label class="fld">Nome<input type="text" data-c="n" value="${esc(t.n)}"></label>
      <div class="grid2 mt8"><label class="fld">Brand<select data-c="brand">${Object.values(W.brands).map(b => `<option value="${b.id}" ${t.brand === b.id ? 'selected' : ''}>${esc(b.n)}</option>`).join('')}</select></label>
      <label class="fld">Divisão<select data-c="div">${[['M', 'Masculino'], ['F', 'Feminino'], ['MT', 'Duplas masc.'], ['FT', 'Duplas fem.'], ['TR', 'Trios'], ['X', 'X Division']].map(([k, n]) => `<option value="${k}" ${t.div === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Prestígio (1–10)<input type="number" min="1" max="10" data-c="pr" value="${t.prestige}"></label></div>
      <p class="mt8">Campeão: <b>${esc(holderName(W, t))}</b></p><div class="row gap6 wrapr"><button class="btn sm" data-a="hold">👑 Definir campeão</button><button class="btn sm" data-a="vac">Vagar</button></div>
      <h3 class="h3 mt12">Histórico</h3>${t.history.slice(-12).reverse().map(h => `<div class="small">• ${esc(h.holder ? this.wname(h.holder) : 'Vago')} (até a sem. ${h.until || '?'})</div>`).join('') || '<p class="dim small">—</p>'}
      ${!isNew ? '<button class="btn sm danger mt8" data-a="del">🗑 Excluir título</button>' : ''}`,
      buttons: [{ label: 'Fechar', value: 'save', cls: 'pri' }],
      acts: { hold: (v, el, back, close) => close('hold'), vac: (v, el, back, close) => { if (t.holder) t.history.push({ holder: t.holder, until: this.U.week }); t.holder = null; close('redraw'); }, del: (v, el, back, close) => close('del') },
      chg: { n: v => t.n = v, brand: v => t.brand = v, div: v => t.div = v, pr: v => t.prestige = clamp(+v, 1, 10) }
    }).then(async r => {
      if (r === 'redraw') return draw();
      if (r === 'hold') {
        let hid;
        if (['MT', 'FT', 'TR'].includes(t.div)) hid = await UI.choose('Escolha a equipe', Object.values(W.teams).map(tm => ({ label: tm.n, value: tm.id })));
        else hid = await this.pickW('Novo campeão');
        if (hid) { if (t.holder) t.history.push({ holder: t.holder, until: this.U.week }); t.holder = hid; this.news(`👑 ${this.wname(hid)} é o novo campeão: ${t.n}!`); }
        return draw();
      }
      if (r === 'del') { delete W.titles[t.id]; this.save(); return this.hub(); }
      W.titles[t.id] = t; this.save(); this.hub();
    });
    draw();
  },
  editBrand(id) {
    const W = this.W(), isNew = !id;
    const b = isNew ? { id: uid('b'), n: 'Novo Show', company: this.U.companies[0] || 'WWE', day: 2, tier: 4, color: '#ff2d75', show: 'Novo Show Semanal' } : W.brands[id];
    UI.modal({ title: isNew ? 'Criar show' : esc(b.n), html: `<label class="fld">Nome da brand<input type="text" data-c="n" value="${esc(b.n)}"></label><label class="fld mt8">Nome do show<input type="text" data-c="show" value="${esc(b.show)}"></label>
      <div class="grid2 mt8"><label class="fld">Empresa<select data-c="co">${Object.keys(COMPANIES).map(c => `<option ${b.company === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="fld">Dia<select data-c="day">${DAYS.map((d, i) => `<option value="${i}" ${b.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      <label class="fld">Arena (nível 0–5)<input type="number" min="0" max="5" data-c="tier" value="${b.tier}"></label><label class="fld">Cor<input type="color" data-c="color" value="${b.color}"></label></div>
      ${!isNew ? SettingsUI.row('Ocultar do calendário', `<input type="checkbox" data-c="hid" ${b.hidden ? 'checked' : ''}>`) : ''}`,
      buttons: [{ label: 'Cancelar', value: null }, { label: 'Salvar', value: 1, cls: 'pri' }],
      chg: { n: v => b.n = v, show: v => b.show = v, co: v => b.company = v, day: v => b.day = +v, tier: v => b.tier = clamp(+v, 0, 5), color: v => b.color = v, hid: v => b.hidden = !!v }
    }).then(r => { if (r) { W.brands[b.id] = b; this.save(); } this.hub(); });
  },
  editArena(i) {
    const W = this.W();
    const a = i >= 0 ? W.arenas[i] : { id: uid('a'), n: 'Nova Arena', tier: 4 };
    UI.modal({ title: 'Arena', html: `<label class="fld">Nome<input type="text" data-c="n" value="${esc(a.n)}"></label><label class="fld mt8">Nível visual (0 = quintal … 5 = estádio)<input type="number" min="0" max="5" data-c="t" value="${a.tier}"></label>`,
      buttons: [{ label: 'Cancelar', value: null }, { label: 'Salvar', value: 1, cls: 'pri' }], chg: { n: v => a.n = v, t: v => a.tier = clamp(+v, 0, 5) } })
      .then(r => { if (r) { if (i < 0) W.arenas.push(a); this.save(); } this.hub(); });
  },
  async importCareer() {
    const list = Career.myWrestlers();
    if (!list.length) { UI.toast('Nenhuma carreira salva para importar.'); return; }
    const w = await UI.choose('Importar lutador da Carreira', list.map(x => ({ label: x.name, value: x, desc: `OVR ${ovrOf(x.stats)}` })));
    if (!w) return;
    const W = this.W();
    const b = await UI.choose('Em qual brand?', Object.values(W.brands).map(x => ({ label: x.n, value: x.id })));
    if (!b) return;
    const nw = Object.assign(deepClone(w), { id: uid('w'), brand: b, company: W.brands[b].company, custom: true, mine: false, w: 0, l: 0, pts: 0, contract: 104, salary: 5000, injured: 0, team: null, faction: null });
    W.wrestlers[nw.id] = nw;
    this.news(`🌟 ${nw.name} (da Carreira) estreia no ${W.brands[b].n}!`);
    this.save(); UI.toast('✔ Lutador importado!'); this.hub('roster');
  },
  async draft() {
    const W = this.W(), U = this.U;
    if (!await UI.confirm('Realizar o draft agora? O elenco principal será redistribuído.')) return;
    const moves = [];
    const swap = (brands) => {
      const pool = Object.values(W.wrestlers).filter(w => brands.includes(w.brand) && !w.retired);
      shuffle(pool);
      pool.forEach((w, i) => { const nb = brands[i % brands.length]; if (nb !== w.brand) { moves.push(`${w.name} → ${W.brands[nb].n}`); w.brand = nb; } });
    };
    if (W.brands.raw && W.brands.smackdown) swap(['raw', 'smackdown']);
    if (W.brands.nxt && W.brands.raw) { const up = Object.values(W.wrestlers).filter(w => w.brand === 'nxt').sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats)).slice(0, 2); up.forEach(w => { w.brand = pick(['raw', 'smackdown']); moves.push(`⬆️ ${w.name} (NXT) → ${W.brands[w.brand].n}`); }); }
    if (W.brands.roh && W.brands.aew) { const up = Object.values(W.wrestlers).filter(w => w.brand === 'roh').sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats)).slice(0, 2); up.forEach(w => { w.brand = 'aew'; moves.push(`⬆️ ${w.name} (ROH) → AEW`); }); }
    for (const t of Object.values(W.titles)) { const h = W.wrestlers[t.holder]; if (h && !t.shared && h.brand !== t.brand) { moves.push(`🏆 ${h.name} leva o ${t.n} para ${W.brands[h.brand].n}`); t.brand = h.brand; } }
    U.draftYear = U.year;
    this.news(`🗳️ DRAFT ${U.year}: ${moves.length} mudanças de brand!`);
    moves.slice(0, 12).forEach(m => this.news('🗳️ ' + m));
    this.weekCards(); this.save();
    UI.alert(moves.slice(0, 30).map(esc).join('<br>') || 'Nenhuma mudança.', '🗳️ Resultado do draft').then(() => this.hub('news'));
  },
  /* ---------- show: card, jogar, simular ---------- */
  showScreen(k) {
    const U = this.U, c = U.cards[k], W = this.W();
    if (!c) return this.hub('cal');
    const arena = c.sh.ple ? 'Estádio Lotado' : 'Arena de TV';
    UI.render(UI.topbar(esc(c.sh.n)) + `<div class="wrap col">
      <div class="panel small">${DAYS[c.sh.day] || ''} · ${arena}${c.sh.ple ? ' · ⭐ Evento especial' : ''}. ${c.done ? '✅ Show concluído.' : 'Jogue, simule ou edite cada luta.'}</div>
      ${c.matches.map((m, i) => `<div class="matchcard ${m.done ? 'done' : ''}"><div class="tiny dim">${i === c.matches.length - 1 ? 'MAIN EVENT · ' : ''}${MATCH_TYPES[m.type].n}${m.titleId && W.titles[m.titleId] ? ' · 🏆 ' + esc(W.titles[m.titleId].n) : ''}${m.note ? ' · ' + esc(m.note) : ''}</div>
        <div class="vs">${m.type === 'rumble' ? `${m.sides.length} lutadores` : this.matchLine(m)}</div>
        ${m.done ? `<div class="small">${m.res.draw ? 'Empate' : `🏆 <b>${esc(m.res.wn)}</b> por ${METHOD_N[m.res.method] || esc(m.res.method)}`} · ${starsText(m.res.rating)}${m.res.tc ? ' · <span class="gold">NOVO CAMPEÃO</span>' : ''}</div>` : `<div class="row wrapr gap6"><button class="btn xs pri" data-a="play" data-v="${i}">🎮 Jogar</button><button class="btn xs" data-a="sim" data-v="${i}">⏩ Simular</button><button class="btn xs" data-a="edit" data-v="${i}">✏️ Editar</button><button class="btn xs danger" data-a="rm" data-v="${i}">✕</button></div>`}</div>`).join('')}
      ${c.done ? '' : `<div class="grid2"><button class="btn" data-a="add">＋ Adicionar luta</button><button class="btn" data-a="rebook">🎲 Refazer card</button><button class="btn" data-a="simall">⏩ Simular show</button><button class="btn pri" data-a="finish">✅ Concluir show</button></div>`}
      <button class="btn" data-a="back">← Calendário</button></div>`, {
      back: () => this.hub('cal'),
      play: i => this.playMatch(k, +i),
      sim: async i => { await this.simMatch(c.sh, c.matches[+i]); this.save(); this.showScreen(k); },
      edit: i => this.editMatch(k, +i),
      rm: i => { c.matches.splice(+i, 1); this.save(); this.showScreen(k); },
      add: () => this.editMatch(k, -1),
      rebook: () => { c.matches = this.autoBook(c.sh); this.save(); this.showScreen(k); },
      simall: async () => { await this.simShow(k, false); this.showScreen(k); },
      finish: async () => { if (c.matches.some(m => !m.done) && !await UI.confirm('Simular as lutas restantes e concluir?')) return; await this.simShow(k, false); this.showScreen(k); }
    }, {}, { back: () => this.hub('cal'), keepScroll: true });
  },
  async simShow(k, quiet) {
    const c = this.U.cards[k];
    if (!quiet) await UI.loading(500);
    for (const m of c.matches) if (!m.done) await this.simMatch(c.sh, m);
    c.done = true;
    const best = c.matches.filter(m => m.res).sort((a, b) => b.res.rating - a.res.rating)[0];
    if (best) this.news(`📺 ${c.sh.n}: melhor luta — ${best.res.wn || 'empate'} (${starsText(best.res.rating)})`);
    this.save();
  },
  teamsOf(m, ctrlId = null) {
    const W = this.W();
    const mt = MATCH_TYPES[m.type];
    const mk = id => ({ src: W.wrestlers[id], ctrl: id === ctrlId ? 'human' : 'cpu', player: id === ctrlId ? 1 : 0 });
    if (mt.tag || m.sides.length === 2 && m.sides.every(s => s.length === 1)) return m.sides.map(s => s.filter(id => W.wrestlers[id]).map(mk));
    return m.sides.flat().filter(id => W.wrestlers[id]).map(id => [mk(id)]);
  },
  champTeam(m) {
    const W = this.W(), t = m.titleId && W.titles[m.titleId];
    if (!t || !t.holder) return null;
    const idx = m.sides.findIndex(s => s.includes(t.holder) || (W.teams[t.holder] && W.teams[t.holder].members.every(id => s.includes(id))));
    return idx >= 0 ? idx : null;
  },
  async simMatch(sh, m) {
    const W = this.W();
    const teams = this.teamsOf(m);
    if (teams.length < 2 || teams.some(t => !t.length)) { m.done = true; m.res = { draw: true, method: 'luta cancelada', rating: 0 }; return; }
    const t = m.titleId && W.titles[m.titleId];
    const M = Combat.create({ type: m.type, teams, ui: HeadlessUI, tier: sh.ple ? 5 : 4, title: t ? { n: t.n, champTeam: this.champTeam(m) } : null });
    M.fast = true;
    const r = await Combat.run(M);
    this.applyResult(sh, m, r, M);
  },
  async playMatch(k, i) {
    const c = this.U.cards[k], m = c.matches[i], W = this.W();
    const ids = m.sides.flat();
    const v = await UI.choose('Quem você vai controlar?', [{ label: '👀 Assistir (CPU × CPU)', value: '__cpu' }, ...ids.filter(id => W.wrestlers[id]).map(id => ({ label: W.wrestlers[id].name, value: id, desc: 'OVR ' + ovrOf(W.wrestlers[id].stats) }))]);
    if (!v) return;
    const teams = this.teamsOf(m, v === '__cpu' ? null : v);
    const t = m.titleId && W.titles[m.titleId];
    const co = c.sh.company || (W.brands[c.sh.brand] ? W.brands[c.sh.brand].company : 'WWE');
    const color = c.sh.brand && W.brands[c.sh.brand] ? W.brands[c.sh.brand].color : (COMPANIES[co] || COMPANIES.WWE).color;
    const M = Combat.create({ type: m.type, teams, tier: c.sh.ple ? 5 : Math.min(5, (W.brands[c.sh.brand] || { tier: 4 }).tier), label: c.sh.n, color, mode: 'universe', title: t ? { n: t.n, champTeam: this.champTeam(m) } : null });
    M.onEnd = (r, MM) => { this.applyResult(c.sh, m, r, MM); this.save(); UI.go(() => this.showScreen(k)); };
    M.onAbort = () => UI.go(() => this.showScreen(k));
    await UI.loading(700);
    UI.go(() => Combat.run(M), { label: c.sh.n, color });
  },
  applyResult(sh, m, r, M) {
    const W = this.W(), U = this.U;
    m.done = true;
    const wTeam = r.draw ? -1 : r.winnerTeam;
    const winners = r.draw ? [] : M.fighters.filter(f => f.team === wTeam).map(f => f.wid);
    const losers = M.fighters.filter(f => f.team !== wTeam).map(f => f.wid);
    const mult = sh.ple ? 2 : 1;
    for (const id of winners) if (W.wrestlers[id]) { W.wrestlers[id].w++; W.wrestlers[id].pts += 3 * mult + (m.titleId ? 2 : 0); }
    for (const id of losers) if (W.wrestlers[id]) { W.wrestlers[id].l++; W.wrestlers[id].pts += r.rating >= 4 ? 1 : 0; }
    m.res = { draw: r.draw, method: r.method, rating: r.rating || 0, wn: r.draw ? '' : winners.map(id => this.wname(id)).join(' & '), tc: false };
    const t = m.titleId && W.titles[m.titleId];
    if (t && !r.draw && r.titleChange) {
      t.history.push({ holder: t.holder, until: U.week });
      if (['MT', 'FT', 'TR'].includes(t.div)) {
        let tm = Object.values(W.teams).find(x => x.members.length === winners.length && x.members.every(id => winners.includes(id)));
        if (!tm) { const id = uid('t'); tm = W.teams[id] = { id, n: winners.map(id2 => this.wname(id2).split(' ').slice(-1)[0]).join(' & '), members: winners, brand: t.brand }; }
        t.holder = tm.id;
      } else t.holder = winners[0];
      m.res.tc = true;
      this.news(`🏆 ${this.wname(t.holder)} conquista o ${t.n} no ${sh.n}!`);
    }
    // rivalidades esquentam
    for (const rv of W.rivalries) if (M.fighters.some(f => f.wid === rv.a) && M.fighters.some(f => f.wid === rv.b)) rv.int = clamp(rv.int + 12, 0, 100);
    // lesões
    if (U.injuries) for (const f of M.fighters) { const w = W.wrestlers[f.wid]; if (w && chance(['hardcore', 'cage', 'ladder', 'tables', 'lms'].includes(m.type) ? .05 : .02)) { w.injured = randi(1, 8); this.news(`🚑 ${w.name} se lesionou no ${sh.n} (${w.injured} sem.).`); } }
    if (r.rating >= 4.75) this.news(`🔥 LUTA DO ANO? ${m.res.wn || 'Empate'} em ${sh.n}: ${starsText(r.rating)}`);
  },
  editMatch(k, i) {
    const U = this.U, c = U.cards[k], W = this.W();
    const m = i >= 0 ? deepClone(c.matches[i]) : this.mkMatch('singles', [[], []]);
    const draw = () => UI.modal({ title: i >= 0 ? 'Editar luta' : 'Nova luta', wide: true, html: `
      <label class="fld">Tipo<select data-c="type">${Object.entries(MATCH_TYPES).map(([k2, v]) => `<option value="${k2}" ${m.type === k2 ? 'selected' : ''}>${v.n}</option>`).join('')}</select></label>
      <label class="fld mt8">Título em jogo<select data-c="title"><option value="">Nenhum</option>${Object.values(W.titles).map(t => `<option value="${t.id}" ${m.titleId === t.id ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label>
      ${m.sides.map((s, si) => `<div class="panel tight mt8"><div class="row between"><b>Lado ${si + 1}</b><div class="row gap4"><button class="btn xs" data-a="addw" data-v="${si}">＋ lutador</button>${m.sides.length > 2 ? `<button class="btn xs danger" data-a="rms" data-v="${si}">✕ lado</button>` : ''}</div></div>
        ${s.map((id, wi) => `<span class="chip on" data-a="rmw" data-v="${si}|${wi}">${esc(this.wname(id))} ✕</span>`).join(' ') || '<span class="tiny dim">vazio</span>'}</div>`).join('')}
      <button class="btn sm mt8" data-a="adds">＋ Adicionar lado (Triple Threat, Fatal 4-Way…)</button>`,
      buttons: [{ label: 'Cancelar', value: null }, { label: 'Salvar', value: 'save', cls: 'pri' }],
      acts: {
        addw: async (v, el, back, close) => close('addw:' + v), rmw: (v, el, back, close) => { const [si, wi] = v.split('|').map(Number); m.sides[si].splice(wi, 1); close('redraw'); },
        adds: (v, el, back, close) => { m.sides.push([]); close('redraw'); }, rms: (v, el, back, close) => { m.sides.splice(+v, 1); close('redraw'); }
      },
      chg: { type: v => m.type = v, title: v => m.titleId = v || null }
    }).then(async r => {
      if (r === 'redraw') return draw();
      if (r && r.startsWith('addw:')) { const si = +r.split(':')[1]; const id = await this.pickW('Escolha o lutador', w => !m.sides.flat().includes(w.id)); if (id) m.sides[si].push(id); return draw(); }
      if (r === 'save') {
        if (m.sides.filter(s => s.length).length < 2) { UI.toast('A luta precisa de pelo menos 2 lados.'); return draw(); }
        m.sides = m.sides.filter(s => s.length);
        if (i >= 0) c.matches[i] = m; else c.matches.push(m);
        this.save();
      }
      this.showScreen(k);
    });
    draw();
  },
  /* ---------- avançar semana ---------- */
  advance() {
    const U = this.U, W = this.W();
    for (const w of Object.values(W.wrestlers)) {
      if (w.injured > 0) w.injured--;
      if (w.contract > 0) { w.contract--; if (w.contract === 0 && !w.retired) { if (chance(.75)) { w.contract = randi(48, 144); } else { this.news(`📄 O contrato de ${w.name} acabou: agora é agente livre (veja no Elenco).`); w.contract = 0; } } }
    }
    for (const rv of W.rivalries) rv.int = clamp(rv.int - 2, 0, 100);
    W.rivalries = W.rivalries.filter(rv => rv.int > 0);
    if (chance(.25)) {
      const ws = Object.values(W.wrestlers).filter(w => !w.retired && w.company !== 'INDIE');
      const a = pick(ws), b = pick(ws.filter(x => x.brand === a.brand && x.gender === a.gender && x.id !== a.id));
      if (a && b && !W.rivalries.some(r => (r.a === a.id || r.b === a.id))) { W.rivalries.push({ a: a.id, b: b.id, int: 30 }); this.news(`🔥 Começa a rivalidade: ${a.name} × ${b.name}!`); }
    }
    U.week++;
    if (U.week > 48) { U.week = 1; U.year++; this.news(`🎆 Começa ${U.year}!`); for (const w of Object.values(W.wrestlers)) w.pts = Math.round(w.pts * .3); }
    this.weekCards();
    this.save();
    UI.toast(`📅 Semana ${U.week} de ${U.year}`);
    if (U.week === 1 && U.draftYear < U.year && Object.keys(W.brands).some(b => b === 'raw')) UI.confirm('Novo ano! Fazer o draft anual agora?', { yes: 'Fazer draft', no: 'Depois' }).then(y => { if (y) this.draft(); else this.hub('cal'); });
    else this.hub('cal');
  }
};
