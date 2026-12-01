'use strict';
/* =========================================================
   52_career_contracts.js — testes (tryouts), contratos,
   negociação, call-ups, aposentadoria, Hall da Fama, Legado
   e Nova Geração.
   ========================================================= */
const PROMO_LINES = {
  agressivo: { ic: '😠', n: 'Agressivo', l: [['Eu vim aqui pra quebrar quem estiver na frente.', 8], ['Cada noite que eu entro no ringue, alguém sai de maca.', 9], ['Não me chamem de promessa. Me chamem de problema.', 7]] },
  engracado: { ic: '😂', n: 'Engraçado', l: [['Minha avó dá mais suplex que metade desse vestiário.', 8], ['Eu treinei num quintal. Literalmente. O juiz era um cachorro.', 9], ['Prometo três coisas: suor, sangue e camiseta na lojinha.', 7]] },
  inspirador: { ic: '🙌', n: 'Inspirador', l: [['Eu vim do nada e vou chegar ao topo, por cada criança que sonha.', 9], ['A lona é minha casa. A torcida, minha família.', 7], ['Ninguém acreditou. Eu acreditei. E é isso que basta.', 8]] },
  arrogante: { ic: '😏', n: 'Arrogante', l: [['Vocês deviam pagar ingresso só pra me ver respirar.', 8], ['Eu não sou o futuro. Sou o presente que vocês não merecem.', 9], ['Assinem logo meu contrato e poupem nosso tempo.', 7]] }
};
const PRODUCER_TASTE = { WWE: ['inspirador', 'arrogante'], AEW: ['agressivo', 'engracado'], TNA: ['agressivo', 'inspirador'] };
const INTERVIEW = [
  ['Por que você quer trabalhar aqui?', [['Porque é o maior palco e eu quero aprender com os melhores.', 10], ['Pelo dinheiro, óbvio.', 2], ['Porque eu mereço.', 5]]],
  ['Como você lida com críticas do booker?', [['Escuto, anoto e melhoro.', 10], ['Depende de quem critica.', 5], ['Eu sei o que estou fazendo.', 1]]],
  ['Toparia perder lutas no começo?', [['Faz parte. Confio no processo.', 10], ['Só se for um lutaço.', 7], ['Eu não perco.', 2]]]
];

const Contracts = {
  req(C, co) {
    const T = TRYOUTS[co];
    let fame = T.fame - (C.flags['scout_' + co] || 0) - (co === 'WWE' && C.flags.wweid === 'yes' ? 500 : 0);
    return { fame: Math.max(1500, fame), rating: T.rating, attr: T.attr };
  },
  status(C, co) { return C.tryouts[co] || { status: 'none', until: 0 }; },
  screen() {
    const C = Career.C;
    const ct = C.contract;
    const avgR = avg(C.ratings.slice(0, 10));
    const attr = Math.round(sum(Object.values(C.stats)));
    const tryRows = Object.keys(TRYOUTS).map(co => {
      const R = this.req(C, co), s = this.status(C, co), wait = s.until > Career.abs(C);
      const okF = C.fame >= R.fame, okR = avgR >= R.rating, okA = attr >= R.attr;
      const lbl = s.status === 'passed' ? '<span class="chip good">aprovado</span>' : wait ? `<span class="chip warn">${s.status === 'waitlist' ? 'lista de espera' : 'reprovado'}: ${s.until - Career.abs(C)} sem.</span>` : '';
      return `<div class="li"><div class="grow"><div class="t">${co} ${lbl}</div><div class="small"><span class="${okF ? 'green' : 'red'}">Fama ${fmtNum(C.fame)}/${fmtNum(R.fame)}</span> · <span class="${okR ? 'green' : 'red'}">Nota ${avgR.toFixed(2)}/${R.rating}</span> · <span class="${okA ? 'green' : 'red'}">Atributos ${attr}/${R.attr}</span></div></div>
        <button class="btn sm ${okF && okR && okA && !wait && !(ct && ct.company === co) ? 'pri' : ''}" data-a="try" data-v="${co}" ${okF && okR && okA && !wait && !(ct && ct.company === co) ? '' : 'disabled'}>Pedir teste</button></div>`;
    }).join('');
    const offers = C.offers.map((o, i) => `<div class="panel"><div class="h3">${o.company} → ${esc(FEDS[o.place].show || BRANDS[FEDS[o.place].brand].n)}</div>${this.offerKV(o)}
      <div class="row gap6 mt8 wrapr"><button class="btn sm pri" data-a="accept" data-v="${i}">✍️ Aceitar</button><button class="btn sm" data-a="nego" data-v="${i}">🤝 Negociar</button><button class="btn sm danger" data-a="refuse" data-v="${i}">Recusar</button></div></div>`).join('');
    UI.render(UI.topbar('Contratos') + `<div class="wrap col">
      <div class="panel"><h3 class="h3">📄 Situação atual</h3>${ct ? this.offerKV(ct) + `<div class="small mt8">Faltam <b>${ct.left}</b> semanas.</div>` : `<p class="small">Independente, lutando na <b>${esc(Career.fedName())}</b> por ${fmtMoney(FEDS[C.fed].pay)} por show.</p>`}</div>
      ${offers ? `<h3 class="h3">📨 Ofertas</h3>${offers}` : ''}
      <div class="panel"><h3 class="h3">🎯 Testes (tryouts)</h3><p class="small dim">3 etapas: luta de avaliação, promo e avaliação física + entrevista. O teste ocupa a semana. Olheiros e o WWE ID reduzem o requisito de fama.</p><div class="list">${tryRows}</div></div>
      ${C.flags.wweid === 'yes' ? '<div class="panel small">🟠 Membro do WWE ID: +10% de fama por luta.</div>' : ''}
      <div class="panel small dim">Caminhos: WWE → Evolve ou NXT → Raw/SmackDown · AEW → ROH ou Collision → Dynamite · TNA → Impact direto.</div>
    </div>`, {
      back: () => Career.hub(),
      try: v => Tryout.start(v),
      accept: i => this.sign(C, C.offers[+i]),
      refuse: async i => { if (await UI.confirm('Recusar esta oferta?')) { C.offers.splice(+i, 1); Career.save(); this.screen(); } },
      nego: i => this.negotiate(C, +i)
    }, {}, { back: () => Career.hub() });
  },
  offerKV(o) {
    return `<div class="kv"><span>Salário</span><span>${fmtMoney(o.salary)}/semana</span><span>Duração</span><span>${Math.round(o.weeks / 48 * 10) / 10} ano(s)</span><span>Datas por mês</span><span>${o.dates}</span>
      <span>% do merch</span><span>${o.merch}%</span><span>Bônus por título</span><span>${fmtMoney(o.titleBonus)}</span><span>Exclusividade</span><span>${o.excl ? 'Sim' : 'Não'}</span></div>`;
  },
  makeOffer(C, co, mult = 1) {
    const ovr = ovrOf(C.stats);
    const base = { TNA: 1400, AEW: 2100, WWE: 2500 }[co] + C.fame * .15 + ovr * 10;
    const place = co === 'TNA' ? 'tna' : co === 'AEW' ? (C.fame >= 7000 ? 'collision' : 'roh') : (C.fame >= 7000 ? 'nxt' : 'evolve');
    return { id: uid('o'), company: co, place, salary: Math.round(base * mult / 50) * 50, weeks: 96, dates: co === 'WWE' ? 6 : 5, merch: co === 'AEW' ? 20 : 15, titleBonus: { TNA: 2000, AEW: 3000, WWE: 4000 }[co], excl: true };
  },
  negotiate(C, idx) {
    const o = C.offers[idx];
    const base = Object.assign({}, o);
    const ask = Object.assign({}, o);
    let rounds = 0;
    const risk = () => {
      let r = Math.max(0, ask.salary / base.salary - 1) * 1.4 + Math.max(0, (ask.merch - base.merch) / 5) * .08 + (base.excl && !ask.excl ? .15 : 0)
        + Math.max(0, ask.titleBonus / base.titleBonus - 1) * .3 + Math.max(0, base.dates - ask.dates) * .06 + (ask.weeks !== base.weeks ? .03 : 0);
      if (C.skills.negociador) r *= .5;
      if (C.fame > 8000) r *= .7;
      return clamp(r, 0, .95);
    };
    const draw = () => {
      const rk = risk();
      UI.render(UI.topbar('Negociação') + `<div class="wrap col">
        <div class="panel"><div class="h3">${o.company} → ${esc(FEDS[o.place].show || BRANDS[FEDS[o.place].brand].n)}</div><div class="small dim">Rodada ${rounds + 1}. Pedir mais aumenta o risco de a oferta ser retirada.</div></div>
        <div class="panel">
          ${SettingsUI.row(`Salário: <b>${fmtMoney(ask.salary)}</b>/sem.`, `<div class="row gap4"><button class="btn xs" data-a="s" data-v="-1">−</button><button class="btn xs" data-a="s" data-v="1">＋</button></div>`, `Oferta: ${fmtMoney(base.salary)}`)}
          ${SettingsUI.row(`% do merch: <b>${ask.merch}%</b>`, `<div class="row gap4"><button class="btn xs" data-a="m" data-v="-1">−</button><button class="btn xs" data-a="m" data-v="1">＋</button></div>`, `Oferta: ${base.merch}%`)}
          ${SettingsUI.row(`Bônus por título: <b>${fmtMoney(ask.titleBonus)}</b>`, `<div class="row gap4"><button class="btn xs" data-a="b" data-v="-1">−</button><button class="btn xs" data-a="b" data-v="1">＋</button></div>`)}
          ${SettingsUI.row(`Datas por mês: <b>${ask.dates}</b>`, `<div class="row gap4"><button class="btn xs" data-a="d" data-v="-1">−</button><button class="btn xs" data-a="d" data-v="1">＋</button></div>`, 'Menos datas = menos desgaste, menos fama.')}
          ${SettingsUI.row(`Duração: <b>${Math.round(ask.weeks / 48)} ano(s)</b>`, UI.seg([[48, '1'], [96, '2'], [144, '3']], ask.weeks, 'w'))}
          ${SettingsUI.row('Exclusividade', UI.toggle(ask.excl, 'x'), 'Sem exclusividade você pode fazer datas no circuito independente.')}
        </div>
        <div class="panel"><div class="small">Risco de a oferta ser retirada: <b class="${rk > .4 ? 'red' : rk > .15 ? 'gold' : 'green'}">${Math.round(rk * 100)}%</b>${C.skills.negociador ? ' (habilidade Negociador: risco pela metade)' : ''}</div>${UI.bar(rk * 100, 100, { color: rk > .4 ? 'var(--red)' : 'var(--gold)' })}</div>
        <div class="grid2"><button class="btn pri" data-a="send">📨 Enviar contraproposta</button><button class="btn" data-a="back">Voltar</button></div></div>`, {
        back: () => this.screen(),
        s: v => { ask.salary = Math.max(base.salary * .8, ask.salary + base.salary * .05 * +v); ask.salary = Math.round(ask.salary / 50) * 50; draw(); },
        m: v => { ask.merch = clamp(ask.merch + 2.5 * +v, 5, 40); draw(); },
        b: v => { ask.titleBonus = Math.max(0, ask.titleBonus + 1000 * +v); draw(); },
        d: v => { ask.dates = clamp(ask.dates + +v, 3, 8); draw(); },
        w: v => { ask.weeks = +v; draw(); },
        x: () => { ask.excl = !ask.excl; draw(); },
        send: async () => {
          const rk = risk(), r = Math.random();
          if (r < rk) { C.offers.splice(C.offers.indexOf(o), 1); Career.msg(C, o.company, 'Pedimos desculpas, mas retiramos a nossa oferta.'); Career.save(); await UI.alert(`A ${o.company} retirou a oferta. Pediu demais!`, '❌ Oferta retirada'); return this.screen(); }
          if (rk > .12 && Math.random() < .5 && rounds < 3) {
            rounds++;
            for (const k of ['salary', 'merch', 'titleBonus']) { base[k] = Math.round((base[k] + ask[k]) / 2); }
            base.salary = Math.round(base.salary / 50) * 50; base.dates = Math.round((base.dates + ask.dates) / 2); base.excl = ask.excl || base.excl;
            Object.assign(ask, base);
            await UI.alert('A empresa fez uma contraproposta no meio do caminho.', '🤝 Contraproposta');
            return draw();
          }
          Object.assign(o, ask);
          await UI.alert('Eles toparam!', '✅ Proposta aceita');
          this.sign(C, o);
        }
      }, {}, { back: () => this.screen() });
    };
    draw();
  },
  async sign(C, o) {
    if (!o) return;
    C.contract = { company: o.company, place: o.place, salary: o.salary, weeks: o.weeks, left: o.weeks, dates: o.dates, merch: o.merch, titleBonus: o.titleBonus, excl: o.excl };
    C.offers = C.offers.filter(x => x.company !== o.company);
    C.tryouts[o.company] = { status: 'passed', until: 0 };
    C.fed = o.place; C.excursion = null;
    C.morale = clamp(C.morale + 20, 0, 100);
    Career.news(C, `✍️ ${C.name} assina contrato com a ${o.company}!`);
    Career.bookShow(C); Career.save();
    await UI.scene('contract', { big: 'CONTRATO ASSINADO!', sub: `${esc(C.name)} agora é da ${o.company}! ${fmtMoney(o.salary)} por semana.`, look: C.look, pose: 'win' });
    await UI.scene('debut', { big: 'ESTREIA!', sub: `Primeira semana na ${esc(FEDS[o.place].show || BRANDS[FEDS[o.place].brand].n)}. Mostre a que veio!`, look: C.look, pose: 'taunt' });
    Career.hub();
  },
  expire(C) {
    const co = C.contract.company;
    Career.msg(C, co, `Seu contrato terminou. ${C.fame >= 5000 ? 'Mandamos uma proposta de renovação (veja em Contratos).' : 'Não vamos renovar por agora.'}`);
    if (C.fame >= 5000) C.offers.push(this.makeOffer(C, co, 1.15));
    for (const other of Object.keys(TRYOUTS)) if (other !== co && C.fame >= TRYOUTS[other].fame + 1000 && chance(.6)) { C.offers.push(this.makeOffer(C, other, 1.1)); Career.msg(C, other, 'Soubemos que você está livre. Temos uma oferta!', 'offer'); }
    C.contract = null;
    C.fed = C.fame >= 1700 ? pick(['nwa', 'mlw', 'gcw']) : 'southern';
    Career.bookShow(C);
  },
  release(C, reason) {
    Career.msg(C, C.contract ? C.contract.company : 'Diretoria', reason);
    C.contract = null; C.rep = 30; C.fed = 'nwa';
    Career.news(C, `📉 ${C.name} é dispensado(a).`);
    Career.bookShow(C); Career.save();
  },
  callups(C) {
    const ct = C.contract; if (!ct) return;
    const avgR = avg(C.ratings.slice(0, 8));
    const up = async (to, title) => {
      C.fed = to; ct.place = to; ct.salary = Math.round(ct.salary * 1.3 / 50) * 50;
      Career.news(C, `📈 ${C.name} é promovido(a) para o ${title}!`);
      Career.msg(C, ct.company, `Parabéns! Você foi chamado(a) para o ${title}. Salário reajustado para ${fmtMoney(ct.salary)}.`);
      Career.bookShow(C);
      C.flags.callupScene = title;
    };
    if (C.fed === 'evolve' && C.fame >= 6500 && avgR >= 3) up('nxt', 'NXT');
    else if (C.fed === 'nxt' && C.fame >= 7500 && avgR >= 3.3) up(chance(.5) ? 'raw' : 'smackdown', 'elenco principal');
    else if (C.fed === 'roh' && ct.company === 'AEW' && C.fame >= 6500) up('collision', 'Collision');
    else if (C.fed === 'collision' && C.fame >= 7500 && avgR >= 3.3) up('dynamite', 'Dynamite');
  }
};

/* ---------- Teste (tryout) em 3 etapas ---------- */
const Tryout = {
  co: null, s1: 0, s2: 0, s3: 0, won: false,
  async start(co) {
    const C = Career.C;
    if (!await UI.confirm(`Fazer o teste da ${co}? Ele ocupa esta semana inteira (o show desta semana é substituído).`, { yes: 'Vamos!' })) return;
    this.co = co;
    await UI.scene('info', { big: `TESTE NA ${co}`, sub: 'Etapa 1: luta de avaliação · Etapa 2: promo · Etapa 3: avaliação física e entrevista.', look: C.look, pose: 'taunt' });
    const W = C.world;
    const T = TRYOUTS[co];
    let house = Object.values(W.wrestlers).find(w => w.name === T.house && w.gender === C.gender);
    if (!house) house = Object.values(W.wrestlers).filter(w => w.company === co && w.gender === C.gender).sort((a, b) => ovrOf(a.stats) - ovrOf(b.stats))[3] || Object.values(W.wrestlers).find(w => w.company === co);
    const M = Combat.create({ type: 'singles', teams: [[{ src: Career.playerSrc(C), ctrl: 'human', player: 1 }], [{ src: house, ctrl: 'cpu' }]], tier: 4, label: `Teste ${co}`, color: COMPANIES[co].color, mode: 'tryout' });
    M.onEnd = r => this.afterMatch(r, house);
    M.onAbort = () => this.afterMatch({ rating: 0, winnerTeam: 1, method: 'forfeit' }, house);
    await UI.loading(800);
    UI.go(() => Combat.run(M), { label: `Teste ${co}`, color: COMPANIES[co].color });
  },
  async afterMatch(r, house) {
    const T = TRYOUTS[this.co];
    this.won = !r.draw && r.winnerTeam === 0;
    this.s1 = clamp((r.rating || 0) / T.pass * 70 + (this.won ? 15 : 0), 0, 100);
    Stage.set({ ring: false, tier: 4 }); Music.game();
    await UI.alert(`Luta de avaliação contra <b>${esc(house.name)}</b>: nota ${(r.rating || 0).toFixed(2)} ${this.won ? '(vitória)' : ''}.<br>Pontuação da etapa: <b>${Math.round(this.s1)}/100</b>.`, 'Etapa 1 concluída');
    await this.promo();
  },
  async promo() {
    const C = Career.C, taste = PRODUCER_TASTE[this.co];
    let total = 0; const tones = [];
    for (let round = 1; round <= 3; round++) {
      const opts = [];
      for (const [k, P] of Object.entries(PROMO_LINES)) { const l = P.l[(round + k.length) % P.l.length]; opts.push({ label: `${P.ic} ${l[0]}`, value: k + '|' + l[1], desc: P.n }); }
      const v = await UI.choose(`🎤 Promo — frase ${round}/3`, shuffle(opts), { html: `<p class="small dim">Dica: os produtores da ${this.co} gostam de promos <b>${taste.map(t => PROMO_LINES[t].n.toLowerCase()).join(' e ')}</b>. Combine com seu personagem (${C.align === 'heel' ? 'heel' : 'face'}) e não fique monótono.</p>` });
      if (!v) { total += 5; continue; }
      const [tone, q] = v.split('|');
      tones.push(tone);
      total += +q * 3 + (taste.includes(tone) ? 25 : 5) + ((C.align === 'face' && (tone === 'inspirador' || tone === 'engracado')) || (C.align === 'heel' && (tone === 'arrogante' || tone === 'agressivo')) ? 10 : 0);
      Snd.cheer(.4);
    }
    if (tones.length === 3 && new Set(tones).size === 1) total -= 15;
    this.s2 = clamp(total / 1.9 + C.stats.cha / 4 + (C.skills.promo ? 20 : 0) + (C.flags.promoBonus || 0), 0, 100);
    C.flags.promoBonus = 0;
    await UI.alert(`A promo foi gravada. Pontuação: <b>${Math.round(this.s2)}/100</b>.`, 'Etapa 2 concluída');
    await this.physical();
  },
  async physical() {
    const C = Career.C, T = TRYOUTS[this.co];
    const attr = sum(Object.values(C.stats));
    const phys = clamp(50 + (attr - T.attr) / 2 - (C.injuries.length ? 15 : 0) + (C.health - 70) / 3, 0, 100);
    let iv = 0;
    for (const [q, opts] of INTERVIEW) {
      const v = await UI.choose('🧑‍💼 Entrevista: ' + q, opts.map((o, i) => ({ label: o[0], value: String(i) })));
      iv += v == null ? 0 : opts[+v][1];
    }
    this.s3 = phys * .6 + (iv / 30 * 100) * .4;
    await UI.alert(`Avaliação física: ${Math.round(phys)}/100 · Entrevista: ${iv}/30.<br>Pontuação da etapa: <b>${Math.round(this.s3)}/100</b>.`, 'Etapa 3 concluída');
    this.result();
  },
  async result() {
    const C = Career.C, co = this.co;
    const total = this.s1 * .4 + this.s2 * .3 + this.s3 * .3;
    const now = Career.abs(C);
    const weakest = [['luta de avaliação', this.s1], ['promo', this.s2], ['avaliação física/entrevista', this.s3]].sort((a, b) => a[1] - b[1])[0][0];
    if (total >= 70) {
      C.tryouts[co] = { status: 'passed', until: 0 };
      C.offers.push(Contracts.makeOffer(C, co));
      Career.msg(C, co, `Parabéns! Você foi aprovado(a) no teste (${Math.round(total)}/100). Nossa oferta está em Contratos.`, 'offer');
      C.fame += 100;
      await UI.scene('win', { big: 'APROVADO!', sub: `${co}: ${Math.round(total)}/100. Uma oferta de contrato chegou!`, look: C.look, pose: 'win' });
    } else if (total >= 55) {
      C.tryouts[co] = { status: 'waitlist', until: now + 3 };
      Career.msg(C, co, `Você ficou na lista de espera (${Math.round(total)}/100). Tente de novo em 3 semanas. Ponto a melhorar: ${weakest}.`);
      await UI.scene('info', { big: 'LISTA DE ESPERA', sub: `${Math.round(total)}/100. Tente de novo em 3 semanas. Melhore: ${weakest}.`, look: C.look });
    } else {
      C.tryouts[co] = { status: 'fail', until: now + 8 };
      Career.msg(C, co, `Reprovado(a) (${Math.round(total)}/100). Feedback: sua ${weakest} precisa melhorar muito. Nova chance em 8 semanas.`);
      await UI.scene('lose', { big: 'REPROVADO', sub: `${Math.round(total)}/100. Feedback: melhore a ${weakest}. Nova chance em 8 semanas.`, look: C.look, pose: 'hurt' });
    }
    Career.gainXP(C, 80);
    Career.weekSummary(Career.endWeek(), null);
  }
};

/* ---------- Aposentadoria, Hall da Fama e Nova Geração ---------- */
const Retire = {
  legacy(C) {
    const titleScore = C.titles.reduce((s, t) => s + ((TITLES.find(x => x.id === t.id) || { prestige: 3 }).prestige * 25), 0);
    const parts = [['Fama', Math.round(C.fame / 10)], ['Títulos', titleScore], ['Vitórias', C.record.w * 2], ['Melhores lutas', Math.round(avg(C.best.map(b => b.rating)) * 80)], ['Anos de carreira', C.year * 15], ['Seguidores', Math.round(C.followers / 1000 * 5)]];
    return { parts, total: sum(parts.map(p => p[1])) };
  },
  async start(forced = false) {
    const C = Career.C;
    if (!forced && !await UI.confirm('Aposentar-se de verdade? A carreira termina e seu Legado é calculado.', { danger: true, yes: 'Aposentar' })) return;
    const L = this.legacy(C);
    C.retired = true; C.legacy = L.total;
    const hof = L.total >= 1200;
    C.hof = hof;
    const list = Store.get('rd_hof', []);
    list.push({ name: C.name, legacy: L.total, titles: C.titles.length, gen: C.gen, hof, look: C.look, year: C.year, record: C.record });
    Store.set('rd_hof', list);
    Career.save();
    Snd.say(`Obrigado, ${C.name}!`);
    await UI.scene('retire', { big: 'OBRIGADO!', sub: `${esc(C.name)} se aposenta depois de ${C.year} ano(s), ${C.record.w} vitórias e ${C.titles.length} título(s). A torcida canta seu nome uma última vez.`, look: C.look, pose: 'win' });
    if (hof) await UI.scene('title', { big: 'HALL DA FAMA', sub: `${esc(C.name)} é imortalizado(a) no Hall da Fama! Legado: ${fmtNum(L.total)}.`, look: C.look, pose: 'win', belt: true });
    this.screen();
  },
  screen() { Career.retiredScreen(); }
};
Object.assign(Career, {
  retiredScreen() {
    const C = this.C, L = Retire.legacy(C);
    Stage.set({ tier: 5, label: 'LENDA', color: '#f5c542', ring: false, hype: .6 });
    UI.render(UI.topbar('Legado') + `<div class="wrap col">
      <div class="panel center"><div style="width:110px;height:160px;margin:0 auto">${Art.avatar(C.look, { pose: 'win', belt: C.titles.length > 0 })}</div><div class="h2">${esc(C.name)}</div><div class="dim">${C.hof ? '🏛️ Hall da Fama' : 'Aposentado(a)'} · Geração ${C.gen}</div></div>
      <div class="panel"><h3 class="h3">Pontuação de Legado: <span class="gold">${fmtNum(L.total)}</span></h3><div class="kv">${L.parts.map(([k, v]) => `<span>${k}</span><span>${fmtNum(v)}</span>`).join('')}</div></div>
      <div class="panel"><h3 class="h3">🏛️ Hall da Fama</h3>${Store.get('rd_hof', []).filter(h => h.hof).map(h => `<div class="small">• ${esc(h.name)} — legado ${fmtNum(h.legacy)}</div>`).join('') || '<p class="dim small">Ninguém ainda.</p>'}</div>
      <button class="btn pri big" data-a="ng">👶 Nova Geração (jogar com o herdeiro)</button><button class="btn" data-a="menu">🏠 Menu</button></div>`, {
      back: () => Menu.main(), menu: () => UI.go(() => Menu.main()),
      ng: () => this.nextGen()
    }, {}, { back: () => Menu.main() });
  },
  nextGen() {
    const C = this.C;
    const last = C.name.split(' ').slice(-1)[0];
    this.newWizard();
    this.N.name = `${C.gender === 'F' ? 'Júnior' : 'Júnior'} ${last}`;
    this.N.look = Object.assign({}, C.look, { hair: pick(HAIR_STYLES) });
    this.N.style = C.style; this.N.finName = C.finName + ' II'; this.N.finKind = C.finKind; this.N.song = C.song;
    const rare = C.deck.map(c => parseCode(c).id).filter(id => ['R', 'E', 'L'].includes(CARDS[id].r));
    this.Nextra = { gen: C.gen + 1, parent: C.name, fame: Math.min(900, Math.round(C.legacy * .3)), money: Math.min(8000, Math.max(0, Math.round(C.money * .3))), cards: rare.length ? [pick(rare)] : [] };
    UI.toast(`👶 Herdeiro(a) de ${C.name}: começa com fama, dinheiro e uma carta da família.`);
    this.drawWizard();
  }
});
