'use strict';
/* =========================================================
   43_tutorial.js — Tutorial com o Velho Tonhão
   10 lições curtas com marcação de concluído, luta de prática
   contra o boneco de treino e glossário do wrestling.
   ========================================================= */
const TONHAO_LOOK = { skin: '#d6a079', hair: 'raspado', hairColor: '#e6e2d3', beard: 'cheia', tattoo: 'braço', mask: 'nenhuma', attire: 'calça', c1: '#1f2937', c2: '#b91c1c', build: 'heavy', gender: 'M' };
const LESSONS = [
  { t: 'Básico do turno', p: [
    'Senta aí, moleque. Eu sou o <b>Velho Tonhão</b>: 30 anos de lona, 2 joelhos de titânio. Vou te ensinar a lutar com <b>cartas</b>.',
    'Todo turno você <b>compra 5 cartas</b> e ganha <b>3 de energia</b> (a bolinha azul no canto de cada carta é o custo). Jogue quantas a energia deixar e aperte <b>Fim do turno</b>.',
    'Toque numa carta para <b>selecionar</b> e toque de novo (ou no botão Jogar) para <b>usar</b>. Se ela estiver apagada, o jogo mostra o motivo.',
    'O botão <b>Ações</b> serve para se mexer no ringue: centro, corner, cordas, topo do corner, sair e voltar. O <b>1º movimento do turno é grátis</b>.',
    'Cuidado com o <b>Fôlego</b>: cartas caras cansam. Fôlego baixo = golpes mais fracos, e com fôlego zerado você fica <b>Exausto</b> e compra 1 carta a menos.'
  ], cards: ['jab', 'clothesline', 'body_slam'] },
  { t: 'Tipos de carta', p: [
    'Cada tipo tem cor e ícone: 👊 <b>Golpe</b>, 🤼 <b>Agarrão</b>, 🦅 <b>Aéreo</b>, 🔒 <b>Submissão</b>, 🔄 <b>Contra-ataque</b>, 🛡️ <b>Defesa</b>, 📣 <b>Provocação</b>, 📌 <b>Pin</b>.',
    'Também tem 😈 <b>Trapaça</b>, 🪑 <b>Arma/Ambiente</b> (só sem DQ), 🤝 <b>Tag</b> (duplas e trios), 🚪 <b>Fora do Ringue</b>, ⭐ <b>Assinatura</b> e 💥 <b>Finalizador</b>.',
    'A pedrinha no canto mostra a <b>raridade</b>: Comum, Incomum, Rara, Épica e Lendária. Toda carta pode ser <b>melhorada (+)</b> na loja.',
    'Algumas cartas exigem <b>posição</b>: o Moonsault pede você no topo do corner e o oponente Caído. As Avalanches pedem o oponente no corner.',
    'O deck tem de <b>20 a 40 cartas</b>: até 2 cópias de comuns/incomuns e 1 de raras, épicas e lendárias. Assinatura e Finalizador ficam numa área especial, fora do baralho.'
  ], cards: ['german', 'moonsault', 'arm_bar', 'reversal', 'crowd_taunt', 'eye_poke', 'chair'] },
  { t: 'Momentum, Assinatura e Finalizador', p: [
    'Cada golpe que você acerta enche o <b>Momentum</b> (a barra amarela). Provocações enchem rápido. Levar porrada também dá um pouquinho: é o combustível da virada!',
    'Com <b>50</b> de momentum, o botão ⭐ <b>Assinatura</b> acende. Com <b>100</b>, o 💥 <b>Finalizador</b>: 25 de dano, deixa o oponente Caído e dá <b>+40%</b> no pin seguinte.',
    'O <b>Hype</b> da torcida (barra rosa) multiplica o momentum que você ganha e pesa na nota da luta. Voos, near falls e provocações levantam a galera.'
  ], cards: ['crowd_taunt', 'ear'] },
  { t: 'Pin e submissão', p: [
    'A carta de <b>Pin</b> abre a contagem 1, 2, 3. Quanto menos vida o oponente tiver, maior a chance. Caído ajuda; depois do Finalizador, melhor ainda.',
    'Quando <b>você</b> estiver sendo pinado aparece uma barra: toque quando o marcador passar no <b>verde</b>. A faixa verde <b>encolhe quando sua vida está baixa</b> e a cada erro.',
    'Escapar no <b>2</b> é um <b>near fall</b>: a torcida explode e você ganha momentum. Arriscado… mas lindo!',
    'Na <b>submissão</b>, toque rápido para encher a barra de ESCAPE antes que a DOR chegue ao fim. Quanto mais dano na parte atacada, mais perigosa a chave.',
    'Dica de veterano: se estiver nas <b>cordas</b>, o juiz manda soltar a chave e para o pin com o pé na corda (menos em luta sem DQ).'
  ], cards: ['pin', 'small_package', 'sharpshooter'], demo: true },
  { t: 'Contra-ataques e energia reservada', p: [
    'Energia que sobrar no fim do turno vira <b>reserva</b> (bolinhas verdes). Cartas de <b>REAÇÃO</b> ficam guardadas na sua mão.',
    'No turno do oponente, se ele usar algo que sua reação pega, aparece a pergunta: <b>reagir?</b> A Reversão! anula um Agarrão e devolve metade do dano.',
    'O ícone em cima do oponente é a <b>intenção</b> dele: 👊 golpe, 🤼 agarrão, 🦅 aéreo, 😈 trapaça… Use isso para guardar a reação certa!',
    'Quem está <b>Atordoado</b> não consegue reagir. Por isso atordoar antes do golpe grande é jogada de mestre.'
  ], cards: ['reversal', 'block', 'catch_air', 'rollup_rev'] },
  { t: 'Trapaças e juiz', p: [
    'Trapaças são fortes: Dedo no Olho cega, Golpe Baixo atordoa… mas se o juiz vir, sobe a <b>Atenção do Juiz</b> (👁). Chegou a 100, <b>desqualificação</b>.',
    'Distraia o juiz antes, ou aproveite quando ele estiver <b>nocauteado</b> (ref bump): aí ninguém vê nada — mas também ninguém conta pin!',
    'Armas em luta normal? Se o juiz vir a cadeirada, é DQ na hora. Em luta <b>Sem DQ / Hardcore</b>, pode tudo. <b>Heels</b> encontram mais trapaças no caminho.'
  ], cards: ['eye_poke', 'low_blow', 'distract', 'chair'] },
  { t: 'Nota da luta', p: [
    'Toda luta recebe de <b>0 a 5 estrelas</b>. Conta: variedade de golpes, viradas, near falls, reversões, hype e uma duração boa.',
    '<b>Repetir a mesma carta</b> várias vezes derruba a nota. DQ e contagem fora também.',
    'Na carreira, a <b>fama depende da nota</b>, não só da vitória. Perder um lutaço dá fama; ganhar uma luta chata, quase nada.'
  ] },
  { t: 'Hub da carreira', p: [
    'Na carreira você tem <b>5 ações por semana</b> antes do dia de show. Cada ação gasta tempo e fôlego.',
    '<b>Casa</b>: dormir, dieta, estudar fitas do próximo oponente, videogame. <b>Treino</b>: academia, ringue (aprenda 1 carta entre 3), aula de promo, sparring.',
    '<b>Bastidores</b>: vestiário, booker, repórter, médico. <b>Loja</b>: pacotes, consumíveis, trajes, remover e melhorar cartas, sua camiseta de merch.',
    '<b>Habilidades</b>: 4 árvores (Ringue, Microfone, Físico, Negócios). Cada nível de XP dá pontos.',
    'Treinar demais com pouco fôlego dá <b>lesão</b>. Ouça o corpo, moleque!'
  ] },
  { t: 'Testes e contratos', p: [
    'Do quintal você sobe para o Subsolo, Southern Iron, os indies grandes (NWA, MLW, GCW) e excursões ao Japão e México.',
    'Com fama suficiente, peça um <b>teste</b>: TNA (3.500 de fama), AEW (5.500) e WWE (6.000). Também contam a nota média e os atributos.',
    'O teste tem 3 etapas: <b>luta de avaliação</b>, <b>promo</b> (escolha frases e tom) e <b>avaliação física + entrevista</b>.',
    'Aprovado? Vem a oferta: salário, duração, datas, % do merch, bônus por título e exclusividade. <b>Pedir mais</b> aumenta o risco de a oferta ser retirada.'
  ] },
  { t: 'Modo Universo', p: [
    'No Universo você é o <b>dono do mundo</b>: escolha as empresas (ou junte todas com invasões), veja o calendário e os shows.',
    'Cada luta do card pode ser <b>jogada ou simulada</b>. O booking é automático, mas dá para editar tudo.',
    'Crie e edite lutadores, campeões, títulos, shows, arenas, rivalidades, duplas e facções. Faça o draft anual e importe seu lutador da carreira.'
  ] }
];

const Tutorial = {
  done() { return new Set(Store.get('rd_tut_done', [])); },
  mark(i) { const d = this.done(); d.add(i); Store.set('rd_tut_done', [...d]); },
  menu() {
    Stage.set({ tier: 1, label: 'ACADEMIA DO TONHÃO', color: '#16a34a', ring: false, hype: .2 });
    Music.game();
    const d = this.done();
    UI.render(UI.topbar('Tutorial') + `<div class="wrap col">
      <div class="tut"><div class="av">${Art.avatar(TONHAO_LOOK, { pose: 'taunt' })}</div><div class="bubble grow">Bem-vindo à minha academia! Escolha uma lição. <b>${d.size}/${LESSONS.length}</b> concluídas.</div></div>
      <div class="list">${LESSONS.map((l, i) => `<button class="btn" style="justify-content:space-between" data-a="les" data-v="${i}"><span>${i + 1}. ${l.t}</span><span class="${d.has(i) ? 'check' : 'dim'}">${d.has(i) ? '✔ concluída' : '›'}</span></button>`).join('')}</div>
      <div class="grid2"><button class="btn pri" data-a="practice">🥊 Luta de prática (boneco)</button><button class="btn" data-a="gloss">📖 Glossário</button></div>
    </div>`, {
      back: () => UI.go(() => Menu.main(), { fast: true }),
      les: v => this.lesson(+v, 0),
      practice: () => this.practice(),
      gloss: () => this.glossary()
    }, {}, { back: () => Menu.main() });
  },
  lesson(i, p) {
    const L = LESSONS[i]; const last = p >= L.p.length - 1;
    UI.render(UI.topbar(`${i + 1}. ${L.t}`) + `<div class="wrap col">
      <div class="tut"><div class="av">${Art.avatar(TONHAO_LOOK, { pose: p % 2 ? 'taunt' : 'idle' })}</div><div class="bubble grow">${L.p[p]}</div></div>
      <div class="row center gap6" style="justify-content:center">${L.p.map((_, k) => `<span class="pips"><i class="${k <= p ? 'on' : ''}"></i></span>`).join('')}</div>
      ${L.cards && (p === L.p.length - 1 || i === 1) ? `<div class="cardgrid">${L.cards.map((c, k) => cardHTML(c, { anim: true, delay: k * 60 })).join('')}</div>` : ''}
      ${L.demo && p >= 1 ? `<div class="grid2"><button class="btn cyan" data-a="dpin">📌 Treinar escape do pin</button><button class="btn cyan" data-a="dsub">🔒 Treinar escape da chave</button></div>` : ''}
      <div class="row between"><button class="btn" data-a="prev" ${p === 0 ? 'disabled' : ''}>← Anterior</button><button class="btn pri" data-a="next">${last ? '✔ Concluir' : 'Próximo →'}</button></div>
    </div>`, {
      back: () => this.menu(),
      prev: () => this.lesson(i, Math.max(0, p - 1)),
      next: () => { if (last) { this.mark(i); Snd.levelUp(); UI.toast(`✔ Lição "${L.t}" concluída!`); this.menu(); } else this.lesson(i, p + 1); },
      dpin: async () => { const M = { diff: Settings.d.difficulty, hotseat: false }; const r = await CUI.pinGame(M, { name: 'Velho Tonhão' }, { name: 'Você', player: 1 }, .35, 'pin'); UI.toast(r.kicked ? (r.count >= 2 ? '🔥 NEAR FALL! Escapou no 2!' : '✔ Escapou!') : '❌ Pinado… tenta de novo!'); },
      dsub: async () => { const M = { diff: Settings.d.difficulty, hotseat: false }; const r = await CUI.subGame(M, { name: 'Velho Tonhão' }, { name: 'Você', player: 1, pos: 'center', stats: { resil: 50 } }, .45, { n: 'Chave de Braço' }); UI.toast(r === 'escape' ? '✔ Escapou da chave!' : r === 'tap' ? '❌ Bateu! Toca mais rápido!' : '😤 Aguentou! Mas a chave continua…'); }
    }, {}, { back: () => this.menu() });
  },
  glossary() {
    UI.render(UI.topbar('Glossário do wrestling') + `<div class="wrap"><div class="list">${GLOSSARY.map(([k, v]) => `<div class="li"><div class="grow"><div class="t gold">${esc(k)}</div><div class="small">${esc(v)}</div></div></div>`).join('')}</div></div>`,
      { back: () => this.menu() }, {}, { back: () => this.menu() });
  },
  async practice() {
    const me = Career.anyCharacter() || { name: 'Você', gender: 'M', style: 'brawler', align: 'face', stats: STYLES.brawler.stats, deck: STYLES.brawler.deck, look: Art.lookFromSeed(42, 'M', 'brawler'), sig: { n: 'Lariat Assinatura', k: 'strike' }, fin: { n: 'Golpe Final', k: 'strike' } };
    const dummy = { name: 'Boneco de Treino', gender: 'M', style: 'powerhouse', align: 'face', stats: { str: 25, spd: 20, tec: 20, res: 70, cha: 20, resil: 30 }, deck: ['guard', 'guard', 'breathe', 'breathe', 'jab', 'jab', 'shoulder', 'shoulder', 'block', 'block', 'pose', 'pose', 'knee_lift', 'knee_lift', 'body_slam', 'stall', 'stall', 'brace', 'brace', 'leg_kick'], look: { skin: '#c8a165', hair: 'careca', hairColor: '#000', beard: 'nenhuma', tattoo: 'nenhuma', mask: 'pintura', attire: 'macacão', c1: '#a16207', c2: '#78350f', build: 'heavy', gender: 'M' }, sig: { n: 'Abraço de Pano', k: 'grapple' }, fin: { n: 'Queda de Saco', k: 'grapple' } };
    await UI.loading(700);
    const M = Combat.create({ type: 'singles', teams: [[{ src: me, ctrl: 'human', player: 1 }], [{ src: dummy, ctrl: 'cpu' }]], tier: 1, label: 'Academia do Tonhão', color: '#16a34a', diff: 'novato', mode: 'tutorial' });
    M.skipWalkout = true;
    M.onEnd = () => { UI.toast('🥊 Boa luta! O Velho Tonhão aprova.'); this.mark(0); this.menu(); };
    M.onAbort = () => this.menu();
    UI.go(() => { Combat.run(M); setTimeout(() => this.hints(M), 2500); }, { label: 'Treino', color: '#16a34a' });
  },
  async hints(M) {
    const tips = ['Toque numa carta para ver o que ela faz. Toque de novo para jogar.', 'Gaste a energia (bolinhas azuis) e aperte FIM DO TURNO.', 'Encha o momentum: com 50 acende a Assinatura ⭐, com 100 o Finalizador 💥.', 'Deixe o boneco Caído e use a carta de Pin. Quanto menos vida, maior a chance!'];
    for (const tp of tips) { if (M.over) return; UI.toast('🎓 Tonhão: ' + tp, 5200); await sleep(7000); }
  },
  quick() {
    return UI.modal({ title: '🎓 Tutorial rápido', html: `<div class="tut"><div class="av" style="width:60px;height:90px">${Art.avatar(TONHAO_LOOK)}</div><div class="bubble grow small">
      • 5 cartas e 3 de energia por turno. Sobra de energia vira reserva para <b>reações</b>.<br>
      • Momentum 50 = ⭐ Assinatura; 100 = 💥 Finalizador.<br>
      • Pin: menos vida = mais chance. Escapar no 2 = near fall!<br>
      • Ícone sobre o oponente = intenção dele no próximo turno.<br>
      • Ações: se mova pelo ringue (1º movimento do turno é grátis).<br>
      • Juiz em 100 = DQ. Varie os golpes para subir a nota!</div></div>`, buttons: [{ label: 'Entendi', value: 1, cls: 'pri' }] });
  }
};
