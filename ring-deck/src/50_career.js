'use strict';
/* =========================================================
   50_career.js — Modo Carreira: núcleo
   Slots de save, criação de personagem, semana, mundo vivo,
   booking dos shows, resultado das lutas, fama, dinheiro,
   lesões, títulos, rivalidades e progressão de federações.
   ========================================================= */
const HOUSES = [
  { n: 'Quitinete', price: 0, rent: 40, fol: 0, heal: 0, mor: 0, desc: 'Um colchão, um fogão e muita vontade.' },
  { n: 'Apartamento', price: 600, rent: 150, fol: 5, heal: 2, mor: 1, desc: '+5 de fôlego e +2 de saúde por semana.' },
  { n: 'Casa', price: 2500, rent: 350, fol: 10, heal: 3, mor: 2, desc: '+10 de fôlego e +2 de moral por semana.' },
  { n: 'Casa com academia', price: 9000, rent: 700, fol: 12, heal: 4, mor: 3, gym: true, desc: 'Academia própria: sem mensalidade e +20% nos treinos.' },
  { n: 'Mansão', price: 35000, rent: 1500, fol: 15, heal: 10, mor: 5, gym: true, pool: true, desc: 'Piscina de recuperação: +10 de saúde por semana.' }
];
const SKILL_TREES = {
  ringue: { n: 'Ringue', ic: '🤼', s: [
    { id: 'pes', n: 'Pés Leves', d: 'O primeiro aéreo de cada luta custa 1 a menos.' },
    { id: 'mao', n: 'Mão Pesada', d: '+10% de dano nos golpes.' },
    { id: 'general', n: 'Ring General', d: 'Compra 1 carta a mais no 1º turno de cada luta.' }] },
  micro: { n: 'Microfone', ic: '🎤', s: [
    { id: 'lingua', n: 'Língua Afiada', d: '+50% de momentum nas provocações.' },
    { id: 'carisma', n: 'Carisma Magnético', d: '+25% de hype ganho.' },
    { id: 'promo', n: 'Promo Lendária', d: 'Começa as lutas com 20 de momentum e +20 nas promos dos testes.' }] },
  fisico: { n: 'Físico', ic: '💪', s: [
    { id: 'queixo', n: 'Queixo de Ferro', d: 'Mais chance de escapar do pin e da submissão.' },
    { id: 'pulmao', n: 'Pulmão de Aço', d: '+25 de fôlego máximo e +1 de energia a cada 3 turnos.' },
    { id: 'corpo', n: 'Corpo Fechado', d: '+10 de vida e −30% de chance de lesão.' }] },
  negocios: { n: 'Negócios', ic: '💼', s: [
    { id: 'mao_vaca', n: 'Mão de Vaca', d: '20% menos despesas.' },
    { id: 'marketing', n: 'Marketing Pessoal', d: '+50% de renda de merch.' },
    { id: 'negociador', n: 'Negociador', d: 'Metade do risco ao negociar contratos.' }] }
};
const TIER_MULT = [1, 1.6, 2.4, 3.6, 5, 7];
const ATTR_N = { str: 'Força', spd: 'Velocidade', tec: 'Técnica', res: 'Resistência', cha: 'Carisma', resil: 'Resiliência' };

const Career = {
  C: null, slot: 1, N: null, nstep: 0,
  key(s) { return 'rd_career_' + s; },
  abs(C = this.C) { return (C.year - 1) * 48 + C.week; },
  month(C = this.C) { return Math.floor((C.week - 1) / 4) + 1; },
  isPLE(C = this.C) { return C.week % 4 === 0; },
  fed(C = this.C) { return FEDS[C.fed]; },
  fedName(C = this.C) { const f = FEDS[C.fed]; return f.show || (BRANDS[f.brand] ? BRANDS[f.brand].n : C.fed); },
  tier(C = this.C) { return FEDS[C.fed].tier; },
  ovr(C = this.C) { return ovrOf(C.stats); },
  save() { if (!this.C) return; this.C.saved = Date.now(); Store.set(this.key(this.slot), this.C); },
  /* ---------- lutadores da carreira para outros modos ---------- */
  toWrestler(C) {
    return { id: 'car_' + C.uid, mine: true, name: C.name, nick: C.nick, gender: C.gender, brand: FEDS[C.fed] ? FEDS[C.fed].brand : 'quintal', company: FEDS[C.fed] && FEDS[C.fed].company ? FEDS[C.fed].company : 'INDIE', style: C.style, align: C.align, wclass: C.wclass, stats: deepClone(C.stats), fin: { n: C.finName, k: C.finKind }, sig: { n: C.sigName, k: C.sigKind }, look: deepClone(C.look), song: C.song, deck: C.deck.slice(), skills: deepClone(C.skills), injured: 0, retired: false, w: C.record.w, l: C.record.l, pts: 0, pose: C.pose, catchphrase: C.catchphrase };
  },
  myWrestlers() { const out = []; for (let s = 1; s <= 3; s++) { const C = Store.get(this.key(s), null); if (C && C.name) out.push(this.toWrestler(C)); } return out; },
  anyCharacter() { const w = this.myWrestlers()[0]; return w || null; },
  /* ---------- slots ---------- */
  slots() {
    Stage.set({ tier: 3, label: 'MODO CARREIRA', color: '#f5c542', ring: false, hype: .3 });
    Music.game();
    const rows = [1, 2, 3].map(s => {
      const C = Store.get(this.key(s), null);
      if (!C) return `<div class="panel row"><div class="grow"><div class="h3">Slot ${s}</div><div class="dim small">Vazio</div></div><button class="btn pri" data-a="new" data-v="${s}">＋ Nova carreira</button></div>`;
      return `<div class="panel row"><div style="width:56px;height:80px">${Art.avatar(C.look)}</div><div class="grow"><div class="h3">${esc(C.name)}${C.retired ? ' (aposentado)' : ''}</div>
        <div class="small dim">${esc(fameRank(C.fame))} · Fama ${fmtNum(C.fame)} · ${esc(FEDS[C.fed] ? (FEDS[C.fed].show || BRANDS[FEDS[C.fed].brand].n) : '')}<br>Ano ${C.year}, semana ${C.week} · ${C.record.w}V ${C.record.l}D · Geração ${C.gen}</div></div>
        <div class="col gap6"><button class="btn sm pri" data-a="cont" data-v="${s}">▶ Continuar</button><button class="btn xs" data-a="exp" data-v="${s}">📤 Exportar</button><button class="btn xs danger" data-a="del" data-v="${s}">🗑 Apagar</button></div></div>`;
    }).join('');
    UI.render(UI.topbar('Modo Carreira') + `<div class="wrap col">${rows}<button class="btn" data-a="imp">📥 Importar save por código</button>
      <p class="small dim">O jogo salva sozinho a cada semana e a cada luta.</p></div>`, {
      back: () => UI.go(() => Menu.main(), { fast: true }),
      new: async s => { this.slot = +s; this.newWizard(); },
      cont: async s => { this.slot = +s; this.C = this.migrate(Store.get(this.key(s))); await UI.loading(700); UI.go(() => this.hub(), { label: this.fedName(), color: BRANDS[this.fed().brand].color }); },
      del: async s => { if (await UI.confirm('Apagar esta carreira para sempre?', { danger: true, yes: 'Apagar' })) { Store.del(this.key(s)); this.slots(); } },
      exp: s => { const C = Store.get(this.key(s)); const code = SaveCode.encode({ kind: 'career', C }); UI.modal({ title: 'Código do save', html: `<p class="small dim">Copie e guarde este código. Em outro aparelho, use "Importar".</p><textarea readonly onclick="this.select()">${code}</textarea>`, buttons: [{ label: 'Copiar', value: 1, cls: 'pri', onClick: () => { try { navigator.clipboard.writeText(code); UI.toast('Copiado!'); } catch (e) { /* ok */ } return false; } }, { label: 'Fechar', value: 0 }] }); },
      imp: async () => {
        const code = await UI.prompt('Cole o código do save:', '', { multiline: true });
        if (!code) return;
        try { const o = SaveCode.decode(code); if (o.kind !== 'career') throw new Error('Esse código não é de Carreira.'); const s = await UI.choose('Importar para qual slot?', [1, 2, 3].map(n => ({ label: 'Slot ' + n, value: n, desc: Store.get(this.key(n)) ? 'vai sobrescrever' : 'vazio' }))); if (!s) return; Store.set(this.key(s), o.C); UI.toast('✔ Save importado!'); this.slots(); }
        catch (e) { UI.alert('Não deu para importar: ' + esc(e.message)); }
      }
    }, {}, { back: () => Menu.main() });
  },
  migrate(C) { C.flags = C.flags || {}; C.offers = C.offers || []; C.msgs = C.msgs || []; C.posts = C.posts || []; C.cons = C.cons || { iso: 0, tape: 0, knee: 0, eq: {} }; C.cons.eq = C.cons.eq || {}; return C; },
  /* ---------- criação de personagem ---------- */
  newWizard() {
    const seed = randi(1, 1e6);
    this.N = { name: '', nick: '', gender: 'M', country: 'Brasil', city: 'São Paulo', height: 182, weight: 95, look: Art.lookFromSeed(seed, 'M', 'brawler'), style: 'brawler', align: 'face', song: 'lona_quente', pose: POSES[1], finName: '', finKind: 'strike', catchphrase: 'Ninguém me segura!' };
    this.N.look.mask = 'nenhuma';
    this.nstep = 0; this.drawWizard();
  },
  drawWizard() {
    const N = this.N, st = this.nstep, L = N.look;
    const steps = ['Identidade', 'Corpo', 'Aparência', 'Estilo', 'Personagem', 'Resumo'];
    const sw = (key, arr, cur) => `<div class="swatches">${arr.map(c => `<div class="sw ${cur === c ? 'on' : ''}" style="background:${c}" data-a="look" data-v="${key}|${c}"></div>`).join('')}</div>`;
    const opt = (key, arr, cur) => `<div class="seg">${arr.map(v => `<button class="${cur === v ? 'on' : ''}" data-a="look" data-v="${key}|${v}">${v}</button>`).join('')}</div>`;
    const wc = N.weight <= 93 ? 'Cruiserweight / X Division' : 'Peso-pesado';
    let body = '';
    if (st === 0) body = `<label class="fld">Nome no ringue<input type="text" maxlength="28" data-c="name" value="${esc(N.name)}" placeholder="Ex.: Davi Trovão"></label>
      <label class="fld mt8">Apelido<input type="text" maxlength="28" data-c="nick" value="${esc(N.nick)}" placeholder="Ex.: O Furacão da Zona Leste"></label>
      <div class="setrow"><div class="lbl">Gênero<small>Personagens femininas seguem as divisões femininas.</small></div>${UI.seg([['M', 'Masculino'], ['F', 'Feminino']], N.gender, 'gender')}</div>
      <div class="grid2"><label class="fld">País<input type="text" maxlength="24" data-c="country" value="${esc(N.country)}"></label><label class="fld">Cidade natal<input type="text" maxlength="24" data-c="city" value="${esc(N.city)}"></label></div>`;
    else if (st === 1) body = `<label class="fld">Altura: <b id="hv">${N.height} cm</b><input type="range" min="150" max="215" value="${N.height}" data-c="height"></label>
      <label class="fld mt8">Peso: <b id="wv">${N.weight} kg</b><input type="range" min="50" max="160" value="${N.weight}" data-c="weight"></label>
      <div class="panel mt12"><b>Classe: <span id="wc">${wc}</span></b><p class="small dim">Até 93 kg você entra na divisão Cruiserweight/X Division (mais rápido). Acima disso, Peso-pesado (mais forte).</p></div>`;
    else if (st === 2) body = `<div class="setrow"><div class="lbl">Pele</div>${sw('skin', SKIN, L.skin)}</div>
      <div class="setrow"><div class="lbl">Cabelo</div>${opt('hair', HAIR_STYLES, L.hair)}</div>
      <div class="setrow"><div class="lbl">Cor do cabelo</div>${sw('hairColor', HAIR_COLORS, L.hairColor)}</div>
      ${N.gender === 'M' ? `<div class="setrow"><div class="lbl">Barba</div>${opt('beard', BEARDS, L.beard)}</div>` : ''}
      <div class="setrow"><div class="lbl">Tatuagens</div>${opt('tattoo', TATTOOS, L.tattoo)}</div>
      <div class="setrow"><div class="lbl">Máscara / pintura</div>${opt('mask', MASKS, L.mask)}</div>
      <div class="setrow"><div class="lbl">Traje</div>${opt('attire', ATTIRES, L.attire)}</div>
      <div class="setrow"><div class="lbl">Cor principal</div>${sw('c1', ATTIRE_COLORS, L.c1)}<input type="color" value="${L.c1}" data-c="c1"></div>
      <div class="setrow"><div class="lbl">Cor secundária</div>${sw('c2', ATTIRE_COLORS, L.c2)}<input type="color" value="${L.c2}" data-c="c2"></div>
      <div class="setrow"><div class="lbl">Porte</div>${opt('build', ['slim', 'normal', 'heavy'], L.build)}</div>`;
    else if (st === 3) body = `<div class="list">${Object.entries(STYLES).map(([k, s]) => `<div class="li click ${N.style === k ? 'sel' : ''}" data-a="style" data-v="${k}"><div class="grow"><div class="t">${s.n}</div><div class="small dim">${s.d}</div>
        <div class="tiny">${Object.entries(s.stats).map(([a, v]) => `${ATTR_N[a]} ${v}`).join(' · ')}</div></div></div>`).join('')}</div>
        <h3 class="h3 mt12">Deck inicial</h3><div class="cardgrid">${STYLES[N.style].deck.map(c => cardHTML(c, { size: 'mini' })).join('')}</div>`;
    else if (st === 4) body = `<div class="setrow"><div class="lbl">Alinhamento<small>Face: a torcida te ama. Heel: te vaia, e você tem mais acesso a trapaças.</small></div>${UI.seg([['face', 'Face 😇'], ['heel', 'Heel 😈']], N.align, 'align')}</div>
      <label class="fld">Música de entrada<select data-c="song">${Music.tracks.map(tr => `<option value="${tr.id}" ${N.song === tr.id ? 'selected' : ''}>${esc(tr.n)} (${tr.g})</option>`).join('')}</select></label>
      <button class="btn xs mt8" data-a="prevsong">▶ Ouvir</button>
      <label class="fld mt8">Pose de entrada<select data-c="pose">${POSES.map(p => `<option ${N.pose === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label class="fld mt8">Nome do finalizador<input type="text" maxlength="30" data-c="finName" value="${esc(N.finName)}" placeholder="Ex.: Queda do Trovão"></label>
      <div class="setrow"><div class="lbl">Tipo do finalizador</div>${UI.seg(Object.entries(KIND_N).map(([k, v]) => [k, v]), N.finKind, 'fk')}</div>
      <label class="fld">Frase de efeito<input type="text" maxlength="50" data-c="catchphrase" value="${esc(N.catchphrase)}"></label>`;
    else body = `<div class="panel"><div class="kv"><span>Nome</span><span>${esc(N.name || '—')}</span><span>Apelido</span><span>${esc(N.nick || '—')}</span><span>Origem</span><span>${esc(N.city)}, ${esc(N.country)}</span>
      <span>Corpo</span><span>${N.height} cm, ${N.weight} kg (${wc})</span><span>Estilo</span><span>${STYLES[N.style].n}</span><span>Alinhamento</span><span>${N.align === 'heel' ? 'Heel' : 'Face'}</span>
      <span>Música</span><span>${esc((Music.get(N.song) || {}).n || '')}</span><span>Finalizador</span><span>${esc(N.finName || 'Golpe Final')} (${KIND_N[N.finKind]})</span></div></div>
      <p class="small dim">Você começa na <b>Liga do Quintal</b>: festa de bairro, lona velha e cachê de pastel. O caminho até a TNA, AEW e WWE é longo. Boa sorte!</p>
      <button class="btn pri big block" data-a="create">🏁 Começar a carreira</button>`;
    const prevSide = `<div class="panel" style="position:sticky;top:60px;z-index:2;display:flex;gap:12px;align-items:center"><div style="width:80px;height:120px">${Art.avatar(L, { pose: st === 4 ? 'taunt' : 'idle' })}</div><div class="grow"><div class="h3">${esc(N.name || 'Seu lutador')}</div><div class="small dim">${esc(N.nick)}</div><div class="tiny">${STYLES[N.style].n} · ${N.align === 'heel' ? 'Heel' : 'Face'}</div></div></div>`;
    UI.render(UI.topbar('Criar lutador') + `<div class="wrap col">
      <div class="row wrapr gap4">${steps.map((s, i) => `<span class="chip ${i === st ? 'on' : i < st ? 'good' : ''}">${i + 1}. ${s}</span>`).join('')}</div>${prevSide}
      <div class="panel">${body}</div>
      <div class="row between"><button class="btn" data-a="prev">← Voltar</button>${st < 5 ? '<button class="btn pri" data-a="next">Próximo →</button>' : ''}</div></div>`, {
      back: () => this.slots(),
      prev: () => { if (st === 0) this.slots(); else { this.nstep--; this.drawWizard(); } },
      next: () => { if (st === 0 && !N.name.trim()) { UI.toast('Dê um nome ao seu lutador!'); return; } this.nstep++; this.drawWizard(); },
      gender: v => { N.gender = v; if (v === 'F') { N.look.beard = 'nenhuma'; N.look.gender = 'F'; if (N.look.hair === 'careca') N.look.hair = 'longo'; } else N.look.gender = 'M'; this.drawWizard(); },
      look: v => { const [k, val] = v.split('|'); N.look[k] = val; this.drawWizard(); },
      style: v => { N.style = v; N.finKind = STYLE_SIGK[v]; if (v === 'highflyer' && N.weight > 95) N.weight = 88; this.drawWizard(); },
      align: v => { N.align = v; this.drawWizard(); },
      fk: v => { N.finKind = v; this.drawWizard(); },
      prevsong: () => { Snd.unlock(); Music.preview(N.song); },
      create: () => this.createCareer()
    }, {
      name: v => { N.name = v; }, nick: v => { N.nick = v; }, country: v => { N.country = v; }, city: v => { N.city = v; },
      height: v => { N.height = +v; $('#hv').textContent = v + ' cm'; },
      weight: v => { N.weight = +v; $('#wv').textContent = v + ' kg'; $('#wc').textContent = N.weight <= 93 ? 'Cruiserweight / X Division' : 'Peso-pesado'; N.look.build = N.weight >= 120 ? 'heavy' : N.weight <= 80 ? 'slim' : 'normal'; },
      c1: v => { N.look.c1 = v; this.drawWizard(); }, c2: v => { N.look.c2 = v; this.drawWizard(); },
      song: v => { N.song = v; }, pose: v => { N.pose = v; }, finName: v => { N.finName = v; }, catchphrase: v => { N.catchphrase = v; }
    }, { back: () => this.slots() });
  },
  newState(N, extra = {}) {
    const st = {};
    for (const [k, v] of Object.entries(STYLES[N.style].stats)) st[k] = v - 8;
    if (N.weight >= 115) { st.str += 4; st.spd -= 4; } else if (N.weight <= 85) { st.spd += 4; st.str -= 3; }
    if (N.height >= 195) st.str += 2;
    const C = {
      v: 1, uid: uid('c'), gen: extra.gen || 1, parent: extra.parent || null,
      name: N.name.trim() || 'Novato', nick: N.nick.trim(), gender: N.gender, country: N.country, city: N.city, height: N.height, weight: N.weight, wclass: N.weight <= 93 ? 'C' : 'H',
      look: N.look, style: N.style, align: N.align, song: N.song, pose: N.pose, catchphrase: N.catchphrase,
      finName: N.finName.trim() || 'Golpe Final', finKind: N.finKind, sigName: STYLES[N.style].sig, sigKind: STYLE_SIGK[N.style],
      stats: st, level: 1, xp: 0, sp: 1, ap: 0, fame: extra.fame || 0, money: 150 + (extra.money || 0), health: 100, morale: 75, rep: 50, fol: 100, age: 20,
      week: 1, year: 1, actions: 5, fed: 'quintal', contract: null,
      deck: STYLES[N.style].deck.slice().concat(extra.cards || []), coll: {}, cons: { iso: 1, tape: 0, knee: 0, eq: {} }, skills: {}, house: 0, decor: [], outfits: [], efx: 'nenhum',
      merch: null, followers: 30, rel: {}, partner: null, faction: null, rival: null,
      titles: [], record: { w: 0, l: 0, d: 0 }, matches: [], best: [], ratings: [],
      injuries: [], overtrain: 0, tryouts: {}, offers: [], msgs: [], news: [], posts: [], flags: {}, next: null, shop: null, legacy: 0, retired: false,
      trainedThisWeek: 0, saved: 0
    };
    C.world = buildWorld({ companies: ['WWE', 'AEW', 'TNA'], indies: true });
    return C;
  },
  async createCareer() {
    const C = this.C = this.newState(this.N, this.Nextra || {});
    this.Nextra = null;
    this.msg(C, 'Seu Zé (Liga do Quintal)', `E aí, ${C.name}! Domingo tem show no meu quintal. Cachê de $40 e um pastel. Topa? Já botei seu nome no cartaz.`);
    this.msg(C, 'Velho Tonhão', 'Moleque, não esquece: treina, descansa e varia os golpes. A nota da luta é o que te leva longe.');
    this.bookShow(C);
    this.save();
    await UI.scene('debut', { big: 'A JORNADA COMEÇA', sub: `${esc(C.name)} estreia na Liga do Quintal. Do quintal ao main event!`, look: C.look, pose: 'taunt' });
    UI.go(() => this.hub(), { label: 'Liga do Quintal', color: '#65a30d' });
  },
  /* ---------- mensagens e notícias ---------- */
  msg(C, from, text, kind = 'info', data = null) { C.msgs.unshift({ id: uid('m'), from, text, kind, data, read: false, week: C.week, year: C.year }); if (C.msgs.length > 60) C.msgs.pop(); },
  news(C, text) { C.news.unshift({ text, week: C.week, year: C.year }); if (C.news.length > 80) C.news.pop(); },
  /* ---------- federação, roster e títulos ---------- */
  fedRoster(C, fedId = C.fed) {
    const b = FEDS[fedId].brand;
    return Object.values(C.world.wrestlers).filter(w => w.brand === b && !w.retired && !(w.injured > 0) && w.gender === C.gender);
  },
  fedTitles(C, fedId = C.fed) {
    const b = FEDS[fedId].brand, g = C.gender;
    return Object.values(C.world.titles).filter(t => t.brand === b && (g === 'F' ? t.div === 'F' : (t.div === 'M' || (t.div === 'X' && C.wclass === 'C')))).sort((a, b2) => b2.prestige - a.prestige);
  },
  titleName(C, t) { return t.holder === 'player' ? C.name : holderName(C.world, t); },
  myTitles(C) { return Object.values(C.world.titles).filter(t => t.holder === 'player' || (C.world.teams[t.holder] && C.world.teams[t.holder].members.includes('player'))); },
  /* ---------- booking ---------- */
  bookShow(C) {
    const f = FEDS[C.fed];
    const roster = this.fedRoster(C);
    if (roster.length < 3) { // garante gente para lutar
      const used = new Set(Object.values(C.world.wrestlers).map(w => w.name));
      for (let i = 0; i < 4; i++) { const w = genIndieWrestler(f.brand, C.gender, 30 + f.tier * 12, 45 + f.tier * 12, used); C.world.wrestlers[w.id] = w; roster.push(w); }
    }
    const pO = this.ovr(C);
    const ple = this.isPLE(C);
    const co = f.company || 'INDIE';
    const evList = C.world.events[co === 'WWE' && (C.fed === 'nxt' || C.fed === 'evolve') ? 'NXT' : co === 'AEW' && C.fed === 'roh' ? 'ROH' : co] || EVENTS.INDIE;
    const showName = ple ? evList[this.month(C) - 1] : (f.show || pick(f.shows || [BRANDS[f.brand].show]));
    const B = { showName, ple, type: 'singles', opps: [], partners: [], titleId: null, rival: false, fed: C.fed, stip: null };
    // rival
    const rv = C.rival && C.world.wrestlers[C.rival.id] && C.world.wrestlers[C.rival.id].brand === f.brand ? C.world.wrestlers[C.rival.id] : null;
    const mine = this.myTitles(C).filter(t => t.brand === f.brand);
    if (mine.length && (ple || chance(.3))) {
      const t = mine[0]; B.titleId = t.id;
      const contenders = roster.filter(w => w.id !== C.partner).sort((a, b) => ovrOf(b.stats) - ovrOf(a.stats));
      B.opps = [rv && chance(.6) ? rv.id : pick(contenders.slice(0, 5)).id];
      B.type = 'title';
    } else if (C.flags.titleShot) {
      const t = this.fedTitles(C)[C.flags.titleShot === 'sec' ? 1 : 0] || this.fedTitles(C)[0];
      if (t && t.holder && t.holder !== 'player' && C.world.wrestlers[t.holder]) { B.titleId = t.id; B.opps = [t.holder]; B.type = 'title'; }
      C.flags.titleShot = null;
    }
    if (!B.opps.length && rv && (ple || chance(.5))) {
      B.opps = [rv.id]; B.rival = true;
      if (ple && C.rival.int >= 60) { B.stip = pick(['hardcore', 'cage', 'ladder', 'lms', 'tables', C.style === 'submission' ? 'submission' : 'ironman']); B.type = B.stip; }
    }
    if (!B.opps.length) {
      const r = Math.random();
      if (C.partner && C.world.wrestlers[C.partner] && r < .18) {
        const p = C.world.wrestlers[C.partner];
        const others = shuffle(roster.filter(w => w.id !== p.id));
        B.type = 'tag'; B.partners = [p.id]; B.opps = others.slice(0, 2).map(w => w.id);
      } else if (r < .3 && roster.length >= 3) {
        B.type = C.wclass === 'C' && C.fed === 'tna' && chance(.5) ? 'ultimatex' : 'triple'; B.opps = shuffle(roster.slice()).slice(0, 2).map(w => w.id);
      } else {
        const target = pO + rand(-6, 10) + (ple ? 6 : 0);
        const o = roster.slice().sort((a, b) => Math.abs(ovrOf(a.stats) - target) - Math.abs(ovrOf(b.stats) - target))[randi(0, Math.min(2, roster.length - 1))];
        B.opps = [o.id];
        B.type = f.hardcore && chance(.45) ? 'hardcore' : C.fed === 'mexico' && chance(.3) ? 'hardcore' : 'singles';
        if (ple && chance(.35)) B.type = pick(['hardcore', 'ladder', 'cage', 'lms', 'tables']);
      }
    }
    C.next = B;
    return B;
  },
  /* ---------- fighter do jogador ---------- */
  playerSrc(C) {
    const inj = C.injuries.filter(i => i.weeks > 0);
    const eq = C.cons.eq || {};
    return {
      id: 'player', name: C.name, nick: C.nick, gender: C.gender, look: C.look, style: C.style, align: C.align, stats: C.stats, deck: C.deck,
      sig: { n: C.sigName, k: C.sigKind }, fin: { n: C.finName, k: C.finKind }, skills: C.skills, song: C.song, pose: C.pose, catchphrase: C.catchphrase,
      cons: { iso: !!eq.iso, tape: !!eq.tape, knee: !!eq.knee },
      hpBonus: C.flags.diet ? 6 : 0, hpPenalty: inj.length ? 15 : 0, injuredPart: inj.length ? inj[0].part : null,
      startMom: (C.skills.promo ? 20 : 0) + (C.flags.hypeNext || 0) + Math.round((C.morale - 50) / 5), startHype: Math.round(C.followers > 1000 ? 10 : 0) + (C.flags.hypeNext || 0)
    };
  },
  /* ---------- semana ---------- */
  spend(cost, fol) {
    const C = this.C;
    if (C.actions <= 0) { UI.toast('Sem ações nesta semana. Vá para o dia de show!'); Snd.error(); return false; }
    if (fol > 0 && C.fol < fol * .5) { UI.toast('Fôlego muito baixo. Durma um pouco!'); Snd.error(); return false; }
    if (cost > 0 && C.money < cost) { UI.toast('Dinheiro insuficiente.'); Snd.error(); return false; }
    C.actions--; C.fol = clamp(C.fol - fol, 0, 100); C.money -= cost;
    return true;
  },
  gainXP(C, x) {
    C.xp += Math.round(x);
    let up = 0;
    while (C.xp >= this.xpNeed(C.level)) { C.xp -= this.xpNeed(C.level); C.level++; C.sp += 1; C.ap += 2; up++; }
    if (up) { Snd.levelUp(); UI.toast(`⬆️ Nível ${C.level}! +${up} ponto(s) de habilidade e +${up * 2} de atributo.`); }
  },
  xpNeed(l) { return 100 + l * 60; },
  gainStat(C, k, v) {
    const mult = (HOUSES[C.house].gym ? 1.2 : 1) * (C.morale >= 70 ? 1.1 : C.morale < 30 ? .8 : 1);
    const real = v * mult * (1 - C.stats[k] / 130);
    C.stats[k] = clamp(Math.round((C.stats[k] + real) * 10) / 10, 1, 99);
    return real;
  },
  expenses(C) {
    const h = HOUSES[C.house], f = FEDS[C.fed];
    let e = h.rent + (C.contract ? 0 : f.travel) + (h.gym ? 0 : 15) + 20;
    if (C.skills.mao_vaca) e *= .8;
    return Math.round(e);
  },
  merchIncome(C) {
    if (!C.merch || !C.merch.active) return 0;
    const pct = C.contract ? C.contract.merch / 100 : .12;
    let v = C.fame / 30 * C.merch.quality * pct * 10;
    if (C.skills.marketing) v *= 1.5;
    return Math.round(v);
  },
  endWeek() {
    const C = this.C;
    const rep = [];
    const h = HOUSES[C.house];
    // dinheiro
    const exp = this.expenses(C);
    const sal = C.contract ? C.contract.salary : 0;
    const mer = this.merchIncome(C);
    C.money += sal + mer - exp;
    rep.push(['Despesas (aluguel, viagem, academia, comida)', -exp]);
    if (sal) rep.push(['Salário do contrato', sal]);
    if (mer) rep.push(['Renda de merch', mer]);
    if (C.money < 0) { C.morale = clamp(C.morale - 8, 0, 100); C.flags.debt = (C.flags.debt || 0) + 1; this.msg(C, 'Banco', 'Sua conta está no vermelho. Corte gastos ou venda alguma coisa!'); if (C.flags.debt >= 4 && C.house > 0) { C.house--; C.flags.debt = 0; this.msg(C, 'Imobiliária', `Sem pagar o aluguel, você teve que se mudar para: ${HOUSES[C.house].n}.`); } } else C.flags.debt = 0;
    // saúde e lesões
    C.health = clamp(C.health + 3 + h.heal, 0, 100);
    for (const inj of C.injuries) { inj.weeks--; if (inj.weeks <= 0) { this.msg(C, 'Médico', `Sua lesão (${PART_N[inj.part]}) está curada. Pode voltar a lutar!`); } }
    C.injuries = C.injuries.filter(i => i.weeks > 0);
    C.morale = clamp(C.morale + h.mor - (C.injuries.length ? 3 : 0), 0, 100);
    // contrato
    if (C.contract) {
      C.contract.left--;
      if (C.contract.left === 4) this.msg(C, C.contract.company, `Seu contrato acaba em 4 semanas. Vamos conversar sobre renovação?`);
      if (C.contract.left <= 0) Contracts.expire(C);
    }
    // calendário
    C.week++; C.actions = 5 + (C.house >= 2 ? 1 : 0); C.fol = clamp(C.fol + 35 + h.fol, 0, 100); C.trainedThisWeek = 0;
    if (C.week > 48) { C.week = 1; C.year++; C.age++; this.msg(C, 'Calendário', `Feliz ano novo! Você está com ${C.age} anos.`); if (C.age >= 40) this.msg(C, 'Velho Tonhão', 'O corpo cobra, moleque. Pense na aposentadoria com calma (Estatísticas → Aposentar).'); }
    C.flags.diet = false; C.flags.studied = false; C.flags.hypeNext = 0; C.flags.posts = 0;
    for (const k in C.cons.eq) if (C.cons.eq[k]) { C.cons.eq[k] = false; }
    if (C.excursion) { C.excursion.weeks--; if (C.excursion.weeks <= 0) { this.msg(C, 'Agente de viagens', `A excursão acabou. De volta para ${FEDS[C.excursion.prev].show || BRANDS[FEDS[C.excursion.prev].brand].n}!`); C.fed = C.excursion.prev; C.excursion = null; } }
    // mundo vivo
    this.simWorld(C);
    this.events(C);
    this.progression(C);
    this.bookShow(C);
    this.save();
    return rep;
  },
  simWorld(C) {
    const W = C.world, ple = this.isPLE(C);
    for (const id in W.titles) {
      const t = W.titles[id];
      if (t.holder === 'player' || (W.teams[t.holder] && W.teams[t.holder].members.includes('player'))) continue;
      if (!chance(ple ? .16 : .04)) continue;
      if (t.div === 'MT' || t.div === 'FT' || t.div === 'TR') continue;
      const pool = brandPool(W, t.brand, t.div).filter(w => w.id !== t.holder && !(w.injured > 0));
      if (!pool.length) continue;
      const nw = wpick(pool, w => Math.pow(ovrOf(w.stats) / 50, 4));
      const old = t.holder && W.wrestlers[t.holder] ? W.wrestlers[t.holder].name : null;
      t.history.push({ holder: t.holder, until: this.abs(C) });
      t.holder = nw.id;
      if (BRANDS[t.brand].company !== 'INDIE' || t.brand === FEDS[C.fed].brand) this.news(C, `🏆 ${nw.name} conquista o ${t.n}${old ? ` derrotando ${old}` : ''}!`);
    }
    for (const w of Object.values(W.wrestlers)) { if (w.injured > 0) w.injured--; else if (chance(.004)) { w.injured = randi(2, 10); if (BRANDS[w.brand].company !== 'INDIE') this.news(C, `🚑 ${w.name} se lesiona e fica fora por ${w.injured} semanas.`); } }
    if (chance(.6)) {
      const bigs = Object.values(W.wrestlers).filter(w => BRANDS[w.brand].company !== 'INDIE');
      const a = pick(bigs), b = pick(bigs.filter(x => x.brand === a.brand && x.gender === a.gender && x.id !== a.id));
      if (a && b) this.news(C, `📺 ${BRANDS[a.brand].show}: ${a.name} vence ${b.name} em ${pick(['uma luta incrível', 'um main event histórico', 'um combate brutal', 'poucos minutos'])}.`);
    }
  },
  events(C) {
    const r = Math.random();
    if (r < .08 && !C.faction && C.rep >= 55 && C.fame >= 600) {
      const mates = shuffle(this.fedRoster(C).filter(w => w.align === C.align)).slice(0, 2);
      if (mates.length === 2) this.msg(C, mates[0].name, `Estamos montando uma facção: "${pick(['Os Intocáveis', 'Sindicato do Suplex', 'A Nova Ordem', 'Clube da Lona', 'Irmandade de Aço'])}". Quer entrar? Aliados ajudam nas lutas (distraem o juiz).`, 'faction', { members: mates.map(m => m.id) });
    } else if (r < .16 && C.fame >= 1500) { const v = randi(200, 600) * (1 + this.tier(C)); C.money += v; this.msg(C, 'Patrocinador', `Uma marca de isotônico pagou ${fmtMoney(v)} por uma postagem sua!`); }
    else if (r < .22) { C.morale = clamp(C.morale + 6, 0, 100); C.followers += randi(10, 60); this.msg(C, 'Fã-clube', `Um fã-clube "${C.name} Mania" foi criado! (+moral, +seguidores)`); }
    else if (r < .28 && C.rival) { C.flags.hypeNext = 10; const rv = C.world.wrestlers[C.rival.id]; if (rv) this.msg(C, rv.name, pick(['Você é uma piada.', 'Te vejo no ringue. Traz o médico.', 'Quintal é o seu lugar.', 'Vou te aposentar.'])); }
  },
  progression(C) {
    if (C.contract) { Contracts.callups(C); return; }
    if (C.excursion) return;
    const f = FEDS[C.fed];
    const ladder = [['quintal'], ['subsolo'], ['southern'], ['nwa', 'mlw', 'gcw']];
    if (f.tier < 3) {
      const nextT = ladder[f.tier + 1];
      for (const id of nextT) {
        if (C.fame >= FEDS[id].fame && !C.msgs.some(m => m.kind === 'fed' && m.data && m.data.fed === id && !m.done)) {
          const nm = BRANDS[FEDS[id].brand].n;
          this.msg(C, `Promotor (${nm})`, `Vi suas lutas. Quer vir para a ${nm}? ${FEDS[id].desc} Cachê: ${fmtMoney(FEDS[id].pay)} por show.`, 'fed', { fed: id });
        }
      }
    }
    if (f.tier >= 2 && C.fame >= 1200 && !C.flags.excInvited) { C.flags.excInvited = true; this.msg(C, 'Agente internacional', 'Abriram vagas para excursões ao Japão e ao México (4 semanas). Lá você aprende cartas que não existem em loja nenhuma. Veja na Agenda!'); }
    if (f.tier === 3 && C.fame >= 2500 && !C.flags.wweid) { C.flags.wweid = 'invited'; this.msg(C, 'WWE ID', 'Você foi convidado(a) para o programa WWE ID de talentos independentes! Aceitar dá +10% de fama por luta e reduz o requisito do teste da WWE em 500.', 'wweid'); }
    if (f.tier === 3 && C.fame >= 3000 && !C.flags.roh) { C.flags.roh = 'invited'; this.msg(C, 'Ring of Honor', 'Queremos você em datas da ROH (ligada à AEW), sem exclusividade. Você passa a lutar na ROH com cachê maior.', 'roh'); }
  },
  /* ---------- dia de show ---------- */
  async showDay() {
    const C = this.C;
    if (C.actions > 0 && !(await UI.confirm(`Você ainda tem ${C.actions} ação(ões) nesta semana. Ir para o show mesmo assim?`, { yes: 'Ir para o show', no: 'Ficar' }))) return;
    if (!C.next) this.bookShow(C);
    const B = C.next;
    const inj = C.injuries.filter(i => i.weeks > 0);
    if (inj.length) {
      const v = await UI.choose('Você está lesionado', [{ label: '🩹 Ficar de fora', value: 'rest', desc: 'Sem cachê, mas recupera mais rápido' }, { label: '😤 Lutar machucado', value: 'fight', desc: '−15 de vida máxima e mais risco' }], { html: `<p>${inj.map(i => `${PART_N[i.part]}: ${i.weeks} semana(s)`).join(', ')}</p>` });
      if (!v) return;
      if (v === 'rest') { inj.forEach(i => i.weeks--); C.morale = clamp(C.morale - 4, 0, 100); return this.weekSummary(this.endWeek(), null); }
    }
    const W = C.world;
    const opps = B.opps.map(id => W.wrestlers[id]).filter(Boolean);
    const partners = B.partners.map(id => W.wrestlers[id]).filter(Boolean);
    const t = B.titleId ? W.titles[B.titleId] : null;
    const mt = MATCH_TYPES[B.type];
    const eq = C.cons.eq;
    const consRow = [['iso', '🥤 Isotônico', '+1 energia no 1º turno'], ['tape', '🩹 Fita esportiva', '−30% de dano nos braços'], ['knee', '🦵 Joelheira', '−30% de dano nas pernas']].map(([k, n, d]) => `<div class="setrow"><div class="lbl">${n} <span class="dim">(${C.cons[k] || 0})</span><small>${d}</small></div>${UI.toggle(!!eq[k], 'eq', k)}</div>`).join('');
    const draw = () => UI.render(UI.topbar(esc(B.showName)) + `<div class="wrap col">
      <div class="panel center"><div class="tron-mini" style="background:${BRANDS[FEDS[C.fed].brand].color}">${esc(this.fedName())}${B.ple ? ' · EVENTO ESPECIAL' : ''}</div>
        <div class="h2 mt8">${esc(C.name)}${partners.length ? ' & ' + partners.map(p => esc(p.name)).join(' & ') : ''} <span class="pink">vs</span> ${opps.map(o => esc(o.name)).join(B.type === 'tag' ? ' & ' : ' vs ')}</div>
        <div class="dim">${mt.n}${t ? ` · 🏆 ${esc(t.n)}` : ''}${B.rival ? ' · 🔥 Rivalidade' : ''}</div>
        <div class="row" style="justify-content:center;gap:20px;margin-top:10px"><div style="width:80px;height:120px">${Art.avatar(C.look, { pose: 'taunt' })}</div>${opps.slice(0, 2).map(o => `<div style="width:80px;height:120px">${Art.avatar(o.look, { pose: 'idle' })}</div>`).join('')}</div>
        ${C.flags.studied ? `<p class="small cyan">📼 Você estudou as fitas: vai ver as cartas e a intenção exata do oponente.</p>` : ''}</div>
      <div class="panel"><h3 class="h3">Consumíveis</h3>${consRow}</div>
      <div class="grid2"><button class="btn pri big" data-a="fight">🔔 Lutar</button><button class="btn" data-a="sim">⏩ Simular (fama menor)</button></div></div>`,
      { back: () => this.hub(), eq: k => { if (!eq[k] && !(C.cons[k] > 0)) { UI.toast('Você não tem esse item. Compre na loja.'); return; } eq[k] = !eq[k]; draw(); }, fight: () => this.fight(false), sim: () => this.fight(true) }, {}, { back: () => this.hub() });
    draw();
  },
  async fight(sim) {
    const C = this.C, B = C.next, W = C.world;
    for (const k of ['iso', 'tape', 'knee']) if (C.cons.eq[k]) C.cons[k] = Math.max(0, (C.cons[k] || 0) - 1);
    const me = { src: this.playerSrc(C), ctrl: sim ? 'cpu' : 'human', player: 1 };
    let teams;
    const opps = B.opps.map(id => ({ src: W.wrestlers[id], ctrl: 'cpu' })).filter(o => o.src);
    if (B.type === 'tag') teams = [[me, ...B.partners.map(id => ({ src: W.wrestlers[id], ctrl: 'cpu' }))], opps];
    else if (opps.length > 1) teams = [[me], ...opps.map(o => [o])];
    else teams = [[me], opps];
    const t = B.titleId ? W.titles[B.titleId] : null;
    const champIsMe = t && t.holder === 'player';
    const M = Combat.create({ type: B.type, teams, tier: this.tier(), label: this.fedName(), color: BRANDS[FEDS[C.fed].brand].color, mode: 'career', reveal: !!C.flags.studied,
      title: t ? { n: t.n, id: t.id, champTeam: champIsMe ? 0 : (B.opps[0] === t.holder ? 1 : null) } : null });
    if (C.faction && C.faction.members && C.faction.members.length) {
      const ally = W.wrestlers[C.faction.members[0]];
      M.hooks = { turnStart: async (MM, f) => { if (f.wid === 'player' && f.turns === 3 && MM.rules.dq && ally) { MM.ref.distracted = true; Combat.log(MM, `${ally.name} (sua facção) distrai o juiz!`); await MM.ui.banner(MM, 'Aliado na área!', `${ally.name} distrai o juiz`, '#8b5cf6'); } } };
    }
    if (sim) {
      M.ui = HeadlessUI; M.fast = true;
      await UI.loading(900);
      const r = await Combat.run(M);
      return this.afterMatch(r, M, true);
    }
    M.onEnd = (r, MM) => this.afterMatch(r, MM, false);
    M.onAbort = () => { UI.toast('Luta abandonada: conta como derrota.'); this.afterMatch({ draw: false, winnerTeam: 1, method: 'forfeit', rating: 0, winner: M.teams[1].members[0] }, M, true); };
    await UI.loading(900);
    UI.go(() => Combat.run(M), { label: B.showName, color: BRANDS[FEDS[C.fed].brand].color });
  },
  afterMatch(r, M, sim) {
    const C = this.C, B = C.next, W = C.world, tier = this.tier();
    const won = !r.draw && r.winnerTeam === 0;
    const rating = r.rating || 0;
    const diffMult = sim ? .7 : (DIFFS[M.diff] || DIFFS.pro).reward;
    let fame = (Math.pow(rating, 1.6) * 12 + (won ? 10 : 0)) * TIER_MULT[tier] * (B.ple ? 1.5 : 1) * (B.rival ? 1.2 : 1) * diffMult * (C.flags.wweid === 'yes' ? 1.1 : 1);
    if (C.contract) fame *= clamp(C.contract.dates / 6, .7, 1.3);
    if (rating < 1.5) fame = -5 * (tier + 1);
    const lines = [];
    let viral = false;
    if (rating >= 4.5 && !sim) { viral = true; fame *= 1.5; C.followers += randi(300, 900) * (tier + 1); this.news(C, `🔥 VIRALIZOU: ${C.name} fez uma luta de ${rating.toFixed(2)} estrelas no ${B.showName}!`); }
    // olheiro
    if (chance(.14) && tier >= 1 && !sim) {
      const co = pick(['TNA', 'AEW', 'WWE']);
      if (rating >= 3.5) { fame += 40 * (tier + 1); C.flags['scout_' + co] = (C.flags['scout_' + co] || 0) + 300; lines.push(`👀 Um olheiro da ${co} estava na plateia e adorou! (−300 no requisito de fama do teste)`); this.msg(C, `Olheiro ${co}`, 'Gostei do que vi. Continue assim e o teste fica mais fácil.'); }
      else lines.push(`👀 Um olheiro da ${co} estava na plateia… e foi embora no meio da luta.`);
    }
    fame = Math.round(fame);
    C.fame = clamp(C.fame + fame, 0, 10000);
    const pay = C.contract ? 0 : Math.round(FEDS[C.fed].pay * (won ? 1.2 : 1) * (B.ple ? 1.5 : 1));
    C.money += pay;
    const xp = 40 + rating * 25 + (won ? 20 : 0);
    // recorde e histórico
    if (r.draw) C.record.d++; else if (won) C.record.w++; else C.record.l++;
    const oppNames = B.opps.map(id => W.wrestlers[id] ? W.wrestlers[id].name : '?').join(' / ');
    const entry = { week: C.week, year: C.year, show: B.showName, opp: oppNames, type: B.type, res: r.draw ? 'E' : won ? 'V' : 'D', method: r.method, rating, fame };
    C.matches.unshift(entry); if (C.matches.length > 150) C.matches.pop();
    C.best.push(entry); C.best.sort((a, b) => b.rating - a.rating); C.best = C.best.slice(0, 5);
    C.ratings.unshift(rating); C.ratings = C.ratings.slice(0, 10);
    for (const id of B.opps) C.rel[id] = clamp((C.rel[id] ?? 50) + (rating >= 3 ? 4 : -2), 0, 100);
    // títulos
    const t = B.titleId ? W.titles[B.titleId] : null;
    let titleWon = false, titleLost = false;
    if (t && r.titleChange && won) { t.history.push({ holder: t.holder, until: this.abs(C) }); t.holder = 'player'; titleWon = true; C.titles.push({ id: t.id, n: t.n, won: `Ano ${C.year}, sem. ${C.week}` }); if (C.contract && C.contract.titleBonus) C.money += C.contract.titleBonus; this.news(C, `🏆 ${C.name} conquista o ${t.n}!`); }
    else if (t && t.holder === 'player' && !won && !r.draw && r.titleChange) { t.history.push({ holder: 'player', until: this.abs(C) }); t.holder = r.winner && r.winner.wid ? r.winner.wid : B.opps[0]; titleLost = true; this.news(C, `${this.titleName(C, t)} tira o ${t.n} de ${C.name}.`); }
    // rivalidade
    if (B.rival && C.rival) { C.rival.int = clamp(C.rival.int + 15, 0, 100); if (B.stip || (B.ple && C.rival.int >= 90)) { lines.push(`🔥 A rivalidade com ${oppNames} chegou ao fim!`); fame += 60; C.rival = null; } }
    // lesão
    let injury = null;
    const risk = (.03 + (['hardcore', 'cage', 'ladder', 'tables', 'lms'].includes(B.type) ? .04 : 0) + (C.health < 50 ? .05 : 0) + C.overtrain * .02 + (C.injuries.length ? .05 : 0)) * (C.skills.corpo ? .7 : 1);
    if (!sim || chance(.5)) if (chance(risk)) {
      const sev = Math.random(); const part = pick(['head', 'arms', 'torso', 'legs']);
      const weeks = sev < .6 ? randi(1, 2) : sev < .9 ? randi(3, 5) : randi(6, 12);
      injury = { part, weeks, sev: weeks >= 6 ? 'grave' : weeks >= 3 ? 'moderada' : 'leve' };
      C.injuries.push(injury); C.health = clamp(C.health - weeks * 3, 0, 100);
    }
    const me = M.fighters.find(f => f.wid === 'player');
    C.health = clamp(C.health - 2 - (me ? Math.round((1 - me.hp / me.maxHp) * 6) : 3), 0, 100);
    C.overtrain = Math.max(0, C.overtrain - 1);
    C.morale = clamp(C.morale + (won ? 4 : -2) + (rating >= 4 ? 4 : 0), 0, 100);
    this.gainXP(C, xp * (sim ? .7 : 1));
    // recompensa de carta
    const cardReward = !sim && (rating >= 3.75 || (C.excursion && won));
    this.save();
    this.results({ r, won, rating, fame, pay, xp, lines, viral, titleWon, titleLost, injury, cardReward, entry, M, sim });
  },
  async results(o) {
    const C = this.C;
    Stage.set({ ring: false, tier: this.tier(), label: this.fedName() });
    Music.game();
    if (o.titleWon && o.sim) await UI.scene('title', { big: 'NOVO CAMPEÃO!', sub: esc(C.name), look: C.look, belt: true });
    if (o.injury && o.injury.sev === 'grave') await UI.scene('injury', { big: 'LESÃO GRAVE', sub: `${PART_N[o.injury.part]}: ${o.injury.weeks} semanas de recuperação. O médico manda descansar.`, look: C.look, pose: 'down' });
    const pick3 = o.cardReward ? (C.excursion ? randomCards(3, { excl: FEDS[C.fed].excursion }) : randomCards(3, { style: C.style, align: C.align, weights: { C: 10, U: 40, R: 35, E: 12, L: 3 } })) : null;
    UI.render(UI.topbar('Resultado da luta') + `<div class="wrap col">
      <div class="panel center"><div class="h2">${o.r.draw ? 'EMPATE' : o.won ? 'VITÓRIA!' : 'DERROTA'}</div><div class="dim">${esc(o.entry.show)} · vs ${esc(o.entry.opp)} · ${METHOD_N[o.r.method] || esc(o.r.method)}</div>
      <div class="mt8">${starsHTML(o.rating)}</div><div class="small dim">Nota: ${o.rating.toFixed(2)}${o.viral ? ' · 🔥 VIRALIZOU!' : ''}${o.sim ? ' · simulada' : ''}</div></div>
      <div class="panel"><div class="kv"><span>Fama</span><span class="${o.fame >= 0 ? 'green' : 'red'}">${o.fame >= 0 ? '+' : ''}${o.fame}</span><span>Cachê</span><span>${o.pay ? fmtMoney(o.pay) : (C.contract ? 'salário semanal' : '—')}</span><span>XP</span><span>+${Math.round(o.xp)}</span>
        ${o.titleWon ? '<span>Título</span><span class="gold">🏆 CAMPEÃO!</span>' : ''}${o.titleLost ? '<span>Título</span><span class="red">perdeu o cinturão</span>' : ''}
        ${o.injury ? `<span>Lesão</span><span class="red">${PART_N[o.injury.part]} (${o.injury.sev}, ${o.injury.weeks} sem.)</span>` : ''}</div>
        ${o.lines.map(l => `<p class="small">${l}</p>`).join('')}</div>
      ${pick3 ? `<div class="panel"><h3 class="h3">🎁 Escolha uma carta de recompensa</h3><div class="cardgrid">${pick3.map(c => cardHTML(c, { attrs: `data-a="take" data-v="${c}"`, anim: true })).join('')}</div></div>` : ''}
      <button class="btn pri big" data-a="cont">Continuar →</button></div>`, {
      take: v => { Career.addCard(C, v); UI.toast(`🃏 ${CARDS[v].n} adicionada à coleção!`); Snd.coin(); $$('[data-a="take"]').forEach(e => e.remove()); },
      cont: () => this.weekSummary(this.endWeek(), o)
    }, {}, {});
  },
  addCard(C, code) { C.coll[code] = (C.coll[code] || 0) + 1; Menu.unlock([code]); },
  weekSummary(rep, o) {
    const C = this.C;
    UI.modal({ title: `Fim da semana · Ano ${C.year}, sem. ${C.week}`, html: `<div class="kv">${rep.map(([k, v]) => `<span>${k}</span><span class="${v >= 0 ? 'green' : 'red'}">${v >= 0 ? '+' : ''}${fmtMoney(v)}</span>`).join('')}<span>Saldo</span><span>${fmtMoney(C.money)}</span></div>
      <p class="small dim mt8">Próximo show: <b>${esc(C.next.showName)}</b>. Novas mensagens: ${C.msgs.filter(m => !m.read).length}.</p>`, buttons: [{ label: 'Continuar', value: 1, cls: 'pri' }] })
      .then(() => UI.go(() => this.hub(), { label: this.fedName(), color: BRANDS[this.fed().brand].color }));
  }
};
