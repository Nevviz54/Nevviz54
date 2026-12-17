'use strict';
/* =========================================================
   game.js - motor do jogo: laço principal, jogador, monstros,
   colisões, desenho e telas.
   ========================================================= */

const Game = {
    canvas: null, ctx: null,
    w: 0, h: 0, escala: 1,
    estado: 'menu',           // menu | selecao | loja | jogando | nivel | pausa | fim | vitoria
    tempo: 0,
    dt: 0,
    jogador: null,
    inimigos: [], projeteis: [], projInimigos: [],
    areas: [], zonas: [], coletaveis: [], efeitos: [], textos: [],
    grade: null,
    abates: 0, ouro: 0, gemasColetadas: 0,
    dificuldade: 'normal',
    camX: 0, camY: 0, tremor: 0, tremorT: 0,
    chao: null, padrao: null, tema: 'campo',
    proximoMinuto: 1,
    purgatorio: false, purgatorioUsado: false, animacao: null, ouroJaSalvo: 0,
    infinito: false, armaAtual: null, danoPorArma: {}, danoTotal: 0, causaMorte: '',
    pactosAceitos: 0, pactosOferecidos: 0, pactosUsados: [], pactoAtual: null,
    mulVelInimigo: 1, mulVidaInimigo: 1, mulVidaChefe: 1, mulHorda: 1,
    proximoChefe: 0,
    chefeAtivo: null,
    timerSpawn: 0, timerHorda: 0,
    filaNivel: 0,
    ultimoQuadro: 0,
    hudSujo: true,
    bonus: null,
    teclas: {},
    joystick: { ativo: false, id: null, bx: 0, by: 0, x: 0, y: 0, dx: 0, dy: 0 },
    DURACAO: 900              // 15 minutos até a vitória
};

/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */
function iniciar() {
    Save.load();
    prepararArte();
    // se o jogador tiver colocado PNGs em imagens/, eles entram no
    // lugar dos desenhos feitos por código (e o jogo nem espera por isso)
    carregarImagens(nomes => {
        if (nomes.length) console.log('Imagens próprias carregadas:', nomes.join(', '));
    });

    Game.canvas = document.getElementById('tela');
    Game.ctx = Game.canvas.getContext('2d');
    Game.grade = new SpatialGrid(72);
    trocarCenario('campo');

    redimensionar();
    window.addEventListener('resize', redimensionar);

    configurarEntrada();
    configurarMenus();

    Som.ligado = Save.data.som !== false;
    Som.musicaLigada = Save.data.musica !== false;

    montarSelecaoHerois();
    atualizarMenuPrincipal();

    Game.ultimoQuadro = performance.now();
    requestAnimationFrame(laco);
}

function redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    Game.w = window.innerWidth;
    Game.h = window.innerHeight;
    Game.canvas.width = Math.floor(Game.w * dpr);
    Game.canvas.height = Math.floor(Game.h * dpr);
    Game.canvas.style.width = Game.w + 'px';
    Game.canvas.style.height = Game.h + 'px';
    Game.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Game.dpr = dpr;
    // O zoom é arredondado para múltiplos de 1/3 porque a arte é feita
    // com pixels de 3x3: assim cada pixel continua quadradinho e nítido.
    const bruto = clamp(Math.min(Game.w / 780, Game.h / 440), 1, 2.34);
    Game.escala = Math.max(3, Math.round(bruto * 3)) / 3;
}

/** Troca o chão da arena (o cenário muda conforme a partida avança). */
function trocarCenario(tema) {
    if (Game.tema === tema && Game.padrao) return;
    Game.tema = tema;
    Game.chao = criarTexturaChao(tema);
    Game.padrao = Game.ctx.createPattern(Game.chao, 'repeat');
}

function meiaLargura() { return Game.w / (2 * Game.escala); }
function meiaAltura() { return Game.h / (2 * Game.escala); }

/* =========================================================
   ENTRADA (teclado + toque)
   ========================================================= */
function configurarEntrada() {
    window.addEventListener('keydown', e => {
        Game.teclas[e.key.toLowerCase()] = true;
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') alternarPausa();
    });
    window.addEventListener('keyup', e => { Game.teclas[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { Game.teclas = {}; });

    const c = Game.canvas;

    // garante que o teclado funcione mesmo quando o jogo está dentro
    // de uma moldura (como aqui no Claude): o primeiro toque dá o foco
    c.setAttribute('tabindex', '0');
    c.addEventListener('pointerdown', () => {
        try { window.focus(); c.focus({ preventScroll: true }); } catch (e) { /* sem foco, segue o jogo */ }
    });

    c.addEventListener('touchstart', e => {
        for (const t of e.changedTouches) {
            if (!Game.joystick.ativo) {
                Game.joystick.ativo = true;
                Game.joystick.id = t.identifier;
                Game.joystick.bx = t.clientX; Game.joystick.by = t.clientY;
                Game.joystick.x = t.clientX; Game.joystick.y = t.clientY;
            }
        }
        e.preventDefault();
    }, { passive: false });

    c.addEventListener('touchmove', e => {
        for (const t of e.changedTouches) {
            if (t.identifier === Game.joystick.id) {
                Game.joystick.x = t.clientX; Game.joystick.y = t.clientY;
            }
        }
        e.preventDefault();
    }, { passive: false });

    const fim = e => {
        for (const t of e.changedTouches) {
            if (t.identifier === Game.joystick.id) {
                Game.joystick.ativo = false; Game.joystick.id = null;
                Game.joystick.dx = 0; Game.joystick.dy = 0;
            }
        }
    };
    c.addEventListener('touchend', fim);
    c.addEventListener('touchcancel', fim);
}

function direcaoEntrada() {
    let dx = 0, dy = 0;
    const t = Game.teclas;
    if (t['a'] || t['arrowleft']) dx -= 1;
    if (t['d'] || t['arrowright']) dx += 1;
    if (t['w'] || t['arrowup']) dy -= 1;
    if (t['s'] || t['arrowdown']) dy += 1;

    if (Game.joystick.ativo) {
        let jx = Game.joystick.x - Game.joystick.bx;
        let jy = Game.joystick.y - Game.joystick.by;
        const m = Math.hypot(jx, jy);
        const morto = 12, maxR = 70;
        if (m > morto) {
            const f = Math.min(m, maxR) / maxR;
            dx += (jx / m) * f;
            dy += (jy / m) * f;
        }
    }
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    return { x: dx, y: dy, m: Math.min(m, 1) };
}

/* =========================================================
   PARTIDA
   ========================================================= */
function iniciarPartida(heroiId, dificuldade) {
    const heroi = HEROIS.find(h => h.id === heroiId) || HEROIS[0];
    const b = bonusPermanentes();
    Game.bonus = b;
    Game.dificuldade = dificuldade || 'normal';

    Game.tempo = 0;
    Game.abates = 0; Game.ouro = 0; Game.gemasColetadas = 0;
    Game.inimigos = []; Game.projeteis = []; Game.projInimigos = [];
    Game.areas = []; Game.zonas = []; Game.coletaveis = []; Game.efeitos = []; Game.textos = [];
    Game.timerSpawn = 0; Game.timerHorda = 12; Game.filaNivel = 0;
    Game.proximoChefe = 0; Game.chefeAtivo = null;
    Game.tremor = 0;
    Game.proximoMinuto = 1;
    Game.purgatorio = false;
    Game.purgatorioUsado = false;
    Game.infinito = false;
    document.getElementById('caixa-tempo').classList.remove('infinito');
    Game.pactosAceitos = 0; Game.pactosOferecidos = 0; Game.pactosUsados = []; Game.pactoAtual = null;
    Game.mulVelInimigo = 1; Game.mulVidaInimigo = 1; Game.mulVidaChefe = 1; Game.mulHorda = 1;
    Game.danoPorArma = {};
    Game.danoTotal = 0;
    Game.causaMorte = '';
    Game.ouroJaSalvo = 0;
    Game.animacao = null;
    trocarCenario('campo');

    const bon = heroi.bonus || {};
    Game.jogador = {
        heroi: heroi.id, sprite: heroi.sprite,
        x: 0, y: 0, vx: 0, vy: 0, r: 13, olhar: 1, andando: 0, passo: 0,
        vidaMax: heroi.vida + b.vida,
        vida: heroi.vida + b.vida,
        velocidade: heroi.velocidade * b.vel,
        armadura: heroi.armadura + b.armadura,
        danoMul: (bon.danoMul || 1) * b.dano,
        recargaMul: bon.recargaMul || 1,
        areaMul: bon.areaMul || 1,
        velProjMul: 1,
        duracaoMul: 1,
        imaRaio: 95 * (bon.imaMul || 1) * b.ima,
        sorte: bon.sorte || 0,
        regen: bon.regen || 0,
        xpMul: b.xp,
        ouroMul: b.ouro,
        nivel: 1, xp: 0, xpProx: 10,
        armas: [], passivos: {},
        invuln: 0, vidas: b.vidas, rerolagens: b.rerolagens, morto: false,
        recargaPoder: 0, contagemPoder: 0, proximoCritico: false, bencao: 0, curaPorAbate: 0
    };
    darArma(heroi.arma);

    Save.data.partidas++;
    Save.save();

    Game.estado = 'jogando';
    Game.hudSujo = true;
    mostrarTela(null);
    document.getElementById('hud').classList.remove('escondido');
    mostrarDica();
    Som.iniciar();
    Som.tocarMusica();
    atualizarHUD();
}

/** Lembrete de controles no começo da partida (some sozinho). */
function mostrarDica() {
    const el = document.getElementById('dica');
    if (!el) return;
    const toque = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    el.innerHTML = toque
        ? '<b>Arraste o dedo</b> na tela para andar<br><span>Seus ataques são automáticos</span>'
        : '<b>W A S D</b> ou as setas para andar<br><span>Seus ataques são automáticos · ESC pausa</span>';
    el.classList.remove('escondido', 'sumindo');
    clearTimeout(mostrarDica.t1);
    clearTimeout(mostrarDica.t2);
    mostrarDica.t1 = setTimeout(() => el.classList.add('sumindo'), 4200);
    mostrarDica.t2 = setTimeout(() => el.classList.add('escondido'), 5400);
}

function esconderDica() {
    const el = document.getElementById('dica');
    if (el) el.classList.add('escondido');
    clearTimeout(mostrarDica.t1);
    clearTimeout(mostrarDica.t2);
}

function darArma(id) {
    const p = Game.jogador;
    if (p.armas.find(a => a.id === id)) return;
    p.armas.push({ id, nivel: 1, timer: 0 });
    Game.hudSujo = true;
}

/* =========================================================
   LAÇO PRINCIPAL
   ========================================================= */
function laco(agora) {
    let dt = (agora - Game.ultimoQuadro) / 1000;
    Game.ultimoQuadro = agora;
    dt = Math.min(dt, 1 / 20);   // evita saltos gigantes ao voltar de outra aba
    Game.dt = dt;

    if (Game.estado === 'jogando') atualizar(dt);
    else if (Game.estado === 'animacao') atualizarAnimacao(dt);
    desenhar();

    requestAnimationFrame(laco);
}

/* =========================================================
   ATUALIZAÇÃO
   ========================================================= */
function atualizar(dt) {
    const p = Game.jogador;
    if (!Game.purgatorio) Game.tempo += dt;

    /* ---- movimento do jogador ---- */
    const dir = direcaoEntrada();
    const vel = p.velocidade;
    p.vx = dir.x * vel;
    p.vy = dir.y * vel;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (dir.x !== 0) p.olhar = dir.x > 0 ? 1 : -1;
    p.andando = dir.m;
    if (dir.m > 0.05) p.passo += dt * 9 * dir.m;

    if (p.invuln > 0) p.invuln -= dt;
    atualizarPoder(dt);
    if (p.regen > 0 && p.vida < p.vidaMax) {
        p.vida = Math.min(p.vidaMax, p.vida + p.regen * dt);
        Game.hudSujo = true;
    }

    /* ---- armas ---- */
    for (const arma of p.armas) {
        const def = ARMAS[arma.id];
        if (!def) continue;
        Game.armaAtual = arma.id;          // para o relatório saber de quem é o dano
        if (def.continua) {
            def.atualizar(arma, dt);
        } else {
            arma.timer -= dt;
            if (arma.timer <= 0) {
                const s = def.stats(arma.nivel);
                arma.timer = Math.max(0.08, s.recarga * p.recargaMul);
                def.disparar(arma);
                poderRepeteAtaque(arma, def);
            }
        }
    }
    Game.armaAtual = null;

    /* ---- no Purgatório não há horda nem relógio: só o duelo ---- */
    if (Game.purgatorio) {
        limitarNaArena();
    } else {
        marcosDoTempo();
        verificarPacto();
        atualizarSpawn(dt);
        atualizarChefes();
    }

    /* ---- monstros ---- */
    Game.grade.clear();
    for (const e of Game.inimigos) {
        atualizarInimigo(e, dt);
        Game.grade.insert(e);
    }
    separarInimigos();

    /* ---- projéteis do jogador ---- */
    atualizarProjeteis(dt);
    /* ---- áreas de dano (golpes, explosões) ---- */
    atualizarAreas(dt);
    /* ---- poças de fogo ---- */
    atualizarZonas(dt);
    /* ---- projéteis inimigos ---- */
    atualizarProjeteisInimigos(dt);
    /* ---- itens no chão ---- */
    atualizarColetaveis(dt);
    /* ---- contato com o jogador ---- */
    colisaoJogador(dt);
    /* ---- efeitos e textos ---- */
    atualizarEfeitos(dt);

    /* ---- limpeza ---- */
    if (Game.inimigos.some(e => e.morto)) Game.inimigos = Game.inimigos.filter(e => !e.morto);
    if (Game.projeteis.some(b => b.morto)) Game.projeteis = Game.projeteis.filter(b => !b.morto);
    if (Game.projInimigos.some(b => b.morto)) Game.projInimigos = Game.projInimigos.filter(b => !b.morto);
    if (Game.coletaveis.some(c => c.morto)) Game.coletaveis = Game.coletaveis.filter(c => !c.morto);

    /* ---- câmera ---- */
    Game.camX = p.x; Game.camY = p.y;
    if (Game.tremor > 0) Game.tremor = Math.max(0, Game.tremor - dt * 26);

    /* ---- vitória por tempo (caso o chefe final já tenha caído) ---- */
    if (!Game.purgatorio && !Game.infinito && Game.tempo >= Game.DURACAO + 30 && !Game.chefeAtivo) vencer();

    atualizarHUD();
}

/* =========================================================
   PODERES DOS HERÓIS
   Tudo automático: os ganchos abaixo são chamados pelo resto
   do jogo nos momentos certos.
   ========================================================= */

/** Recarrega os poderes que dependem de tempo. */
function atualizarPoder(dt) {
    const p = Game.jogador;
    if (p.recargaPoder > 0) p.recargaPoder = Math.max(0, p.recargaPoder - dt);
    if (p.bencao > 0) p.bencao = Math.max(0, p.bencao - dt);
}

/**
 * Chamado antes do herói levar dano.
 * Devolve true quando o golpe foi anulado (muralha ou esquiva).
 */
function poderAparaGolpe() {
    const p = Game.jogador;

    // Ladino: some das sombras e revida com crítico
    if (p.heroi === 'ladino' && chance(PODERES.ladino.chance)) {
        p.proximoCritico = true;
        p.invuln = Math.max(p.invuln, 0.25);
        criarTexto(p.x, p.y - 36, 'ESQUIVA!', '#9fe8ff', 18);
        criarParticulas(p.x, p.y - 12, 8, '#9fe8ff', 150);
        Som.efeito('ui');
        return true;
    }

    // Cavaleiro: a muralha segura um golpe e joga a horda para longe
    if (p.heroi === 'cavaleiro' && p.recargaPoder <= 0) {
        const po = PODERES.cavaleiro;
        p.recargaPoder = po.recarga;
        p.invuln = Math.max(p.invuln, 0.5);
        danoNaArea(p.x, p.y, A(po.raio), po.dano * p.danoMul, po.empurrao, 'poder');
        criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: A(po.raio), vida: 0.45, cor: '#bfe0f5' });
        criarTexto(p.x, p.y - 38, 'BLOQUEADO!', '#bfe0f5', 19);
        Game.tremor = Math.max(Game.tremor, 7);
        Som.efeito('espada');
        return true;
    }
    return false;
}

/** Chamado depois do herói levar dano (Paladino). */
function poderAposGolpe() {
    const p = Game.jogador;
    if (p.heroi !== 'paladino' || p.morto) return;
    const po = PODERES.paladino;
    if (p.recargaPoder > 0 || p.vida <= 0) return;
    if (p.vida / p.vidaMax > po.limiar) return;

    p.recargaPoder = po.recarga;
    curarJogador(p.vidaMax * po.cura);
    p.invuln = Math.max(p.invuln, po.invuln);
    p.bencao = po.bencao;                                   // a luz também ataca e fortalece
    danoNaArea(p.x, p.y, A(po.raio), po.dano * p.danoMul, 420, 'poder');
    criarEfeito({ tipo: 'explosao', x: p.x, y: p.y, raio: A(po.raio), vida: 0.5, cor: '#ffe9a8' });
    criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: 190, vida: 0.6, cor: '#ffe9a8' });
    Game.tremor = Math.max(Game.tremor, 9);
    desenharAuraPoder.brilho = 1;
    criarTexto(p.x, p.y - 42, 'LUZ GUARDIÃ!', '#ffe9a8', 20);
    Som.efeito('cura');
    Som.efeito('nivel');
}

/** Multiplicador de dano que vem do poder do herói. */
function poderMultiplicaDano(alvo) {
    const p = Game.jogador;
    if (p.heroi === 'arqueiro' && alvo) {
        const po = PODERES.arqueiro;
        const d = dist(p.x, p.y, alvo.x, alvo.y);
        const t = clamp((d - po.perto) / (po.longe - po.perto), 0, 1);
        return 1 + t * po.bonus;
    }
    if (p.heroi === 'barbaro') {
        const po = PODERES.barbaro;
        const fracao = clamp(p.vida / p.vidaMax, 0, 1);
        if (fracao >= po.comeca) return 1;                  // com vida cheia, sem bônus
        const falta = (po.comeca - fracao) / po.comeca;
        return 1 + falta * po.bonus;
    }
    if (p.heroi === 'paladino' && p.bencao > 0) {
        return 1 + PODERES.paladino.bonusBencao;
    }
    return 1;
}

/** Chamado logo após uma arma disparar (Bruxa). */
function poderRepeteAtaque(arma, def) {
    const p = Game.jogador;
    if (p.heroi !== 'bruxa' || def.continua) return;
    if (!chance(PODERES.bruxa.chance)) return;
    def.disparar(arma);
    criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: 52, vida: 0.3, cor: '#c79bff' });
}

/** Chamado a cada abate (Valquíria). */
function poderConta(abatido) {
    const p = Game.jogador;
    if (p.heroi !== 'valquiria') return;
    const po = PODERES.valquiria;
    p.contagemPoder = (p.contagemPoder || 0) + 1;
    if (p.contagemPoder < po.abates) return;

    p.contagemPoder = 0;
    const alvos = inimigosNaTela(po.raios);
    for (const alvo of alvos) {
        criarEfeito({ tipo: 'raio', x: alvo.x, y: alvo.y, vida: 0.3, raio: 70, semente: randInt(0, 9999) });
    }
    danoNaArea(p.x, p.y, Math.max(meiaLargura(), meiaAltura()) + 80, po.dano * p.danoMul, 240, 'poder');
    criarTexto(p.x, p.y - 44, 'IRA DE VALHALLA!', '#ffe9a8', 21);
    Game.tremor = Math.max(Game.tremor, 12);
    Som.efeito('raio');
}

/** Marca no chão quando o poder do herói está pronto. */
function desenharAuraPoder(g) {
    const p = Game.jogador;
    if (!p || p.oculto) return;

    if (p.heroi === 'cavaleiro' && p.recargaPoder <= 0) {
        const pulso = 0.6 + 0.4 * Math.sin(Game.tempo * 3);
        g.save();
        g.globalAlpha = 0.3 + 0.25 * pulso;
        g.strokeStyle = '#bfe0f5';
        g.lineWidth = 2;
        g.beginPath(); g.ellipse(p.x, p.y - 16, 26, 30, 0, 0, TAU); g.stroke();
        g.restore();
        g.globalAlpha = 1;
    }

    if (p.heroi === 'paladino' && p.recargaPoder <= 0) {
        desenharBrilho(g, p.x, p.y - 12, 40, 'rgba(255,233,168,0.3)', 0.45);
    }
    if (p.bencao > 0) {
        const pulso = 0.6 + 0.4 * Math.sin(Game.tempo * 8);
        desenharBrilho(g, p.x, p.y - 14, 52 * pulso, 'rgba(255,240,190,0.55)', 0.7);
    }

    if (p.heroi === 'barbaro') {
        const falta = 1 - clamp(p.vida / p.vidaMax, 0, 1);
        if (falta > 0.25) desenharBrilho(g, p.x, p.y - 12, 34 + falta * 22, 'rgba(255,70,50,0.38)', falta);
    }
}

/* =========================================================
   MARCOS DE TEMPO
   A cada minuto aparece um aviso, e o cenário muda junto
   com os chefes para a partida não ficar sempre igual.
   ========================================================= */
function marcosDoTempo() {
    const minuto = Math.floor(Game.tempo / 60);
    if (minuto < Game.proximoMinuto) return;
    Game.proximoMinuto = minuto + 1;
    if (minuto <= 0) return;

    const faltam = Math.ceil((Game.DURACAO - Game.tempo) / 60);
    if (Game.infinito && minuto % 5 === 0) {
        trocarCenario(['campo', 'cripta', 'inferno'][(minuto / 5) % 3]);
    } else if (minuto === 5) trocarCenario('cripta');
    else if (minuto === 10) trocarCenario('inferno');

    if (minuto === 5 || minuto === 10) {
        mostrarAviso(minuto === 5 ? 'As criptas se abrem...' : 'A terra queima...', 2.2);
    } else if (faltam > 0 && faltam <= 3) {
        mostrarAviso('Faltam ' + faltam + (faltam === 1 ? ' minuto!' : ' minutos!'), 1.6);
    } else {
        mostrarAviso(minuto + (minuto === 1 ? ' MINUTO' : ' MINUTOS'), 1.2);
    }
}

/* =========================================================
   SURGIMENTO DE MONSTROS
   ========================================================= */
function multiplicadorVida() {
    const min = Game.tempo / 60;
    return (1 + min * 0.42 + min * min * 0.03) * DIFICULDADES[Game.dificuldade].vidaMul;
}
function multiplicadorDano() {
    const min = Game.tempo / 60;
    return (1 + min * 0.11) * DIFICULDADES[Game.dificuldade].danoMul;
}

function tiposDisponiveis() {
    const t = Game.tempo;
    const lista = [];
    for (const id in MONSTROS) {
        const m = MONSTROS[id];
        if (t >= m.desde) lista.push(id);
    }
    return lista;
}

function sortearTipo() {
    const tipos = tiposDisponiveis();
    let total = 0;
    for (const id of tipos) total += MONSTROS[id].peso;
    let r = Math.random() * total;
    for (const id of tipos) {
        r -= MONSTROS[id].peso;
        if (r <= 0) return id;
    }
    return tipos[tipos.length - 1];
}

function pontoDeSurgimento() {
    const raio = Math.max(meiaLargura(), meiaAltura()) + rand(70, 190);
    const a = rand(0, TAU);
    return { x: Game.jogador.x + Math.cos(a) * raio, y: Game.jogador.y + Math.sin(a) * raio };
}

function atualizarSpawn(dt) {
    const min = Game.tempo / 60;
    const taxa = (1.0 + min * 1.15) * DIFICULDADES[Game.dificuldade].ritmoMul;
    Game.timerSpawn -= dt;
    if (Game.timerSpawn <= 0 && Game.inimigos.length < 320) {
        Game.timerSpawn = 1 / taxa;
        const pos = pontoDeSurgimento();
        const elite = Game.tempo > 200 && chance(0.022 + Game.jogador.sorte * 0.02);
        criarInimigo(sortearTipo(), pos.x, pos.y, { elite });
    }

    // hordas periódicas: um grupo grande vem de um lado só
    Game.timerHorda -= dt;
    if (Game.timerHorda <= 0) {
        Game.timerHorda = Math.max(22, 46 - min * 1.4);
        lancarHorda();
    }
}

function lancarHorda() {
    const qtd = Math.floor((12 + Game.tempo / 60 * 5) * Game.mulHorda);
    const tipo = sortearTipo();
    const angBase = rand(0, TAU);
    const raio = Math.max(meiaLargura(), meiaAltura()) + 110;
    const p = Game.jogador;
    for (let i = 0; i < qtd; i++) {
        const a = angBase + rand(-0.6, 0.6);
        const d = raio + rand(0, 180);
        criarInimigo(tipo, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, {});
    }
    mostrarAviso('Uma horda se aproxima!', 1.6);
}

function criarInimigo(tipoId, x, y, op) {
    const def = MONSTROS[tipoId];
    if (!def) return null;
    const elite = !!(op && op.elite);
    const vidaMul = multiplicadorVida() * (elite ? 7 : 1);
    const e = {
        id: ++criarInimigo.contador,
        tipo: tipoId, def,
        nome: def.nome, sprite: def.sprite,
        x, y, vx: 0, vy: 0,
        escala: def.escala * (elite ? 1.35 : 1),
        r: def.r * (elite ? 1.35 : 1),
        vidaMax: def.vida * vidaMul * Game.mulVidaInimigo,
        vida: def.vida * vidaMul * Game.mulVidaInimigo,
        vel: def.vel * rand(0.92, 1.08) * Game.mulVelInimigo,
        dano: def.dano * multiplicadorDano(),
        xp: def.xp * (elite ? 8 : 1),
        ouro: def.ouro * (elite ? 10 : 1),
        ia: def.ia,
        elite, chefe: false,
        olhar: 1, flash: 0, ataque: 0, timer: rand(0, 2), lentidao: 0,
        empX: 0, empY: 0, morto: false
    };
    Game.inimigos.push(e);
    return e;
}
criarInimigo.contador = 0;

/* =========================================================
   CHEFES
   ========================================================= */
function atualizarChefes() {
    if (Game.proximoChefe < CHEFES.length) {
        const c = CHEFES[Game.proximoChefe];
        if (Game.tempo >= c.tempo && !Game.chefeAtivo) {
            Game.proximoChefe++;
            invocarChefe(c);
        }
        return;
    }
    // Ragnarök: os chefes voltam de tempos em tempos, cada vez mais fortes
    if (Game.infinito && !Game.chefeAtivo && Game.tempo >= Game.proximoChefeInfinito) {
        Game.proximoChefeInfinito = Game.tempo + 120;
        invocarChefe(pick(CHEFES));
    }
}

function invocarChefe(def) {
    const p = Game.jogador;
    const a = rand(0, TAU);
    const d = Math.max(meiaLargura(), meiaAltura()) + 120;
    const mul = multiplicadorVida() / 3 + 1;
    const e = {
        id: ++criarInimigo.contador,
        tipo: def.id, def,
        nome: def.nome, sprite: def.sprite,
        x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
        vx: 0, vy: 0,
        escala: def.escala, r: def.r,
        vidaMax: def.vida * mul * DIFICULDADES[Game.dificuldade].vidaMul * Game.mulVidaChefe,
        vida: def.vida * mul * DIFICULDADES[Game.dificuldade].vidaMul * Game.mulVidaChefe,
        vel: def.vel,
        dano: def.dano * multiplicadorDano(),
        xp: def.xp, ouro: def.ouro,
        ia: 'chefe', ataque: def.recarga,
        elite: false, chefe: true, final: !!def.final,
        olhar: 1, flash: 0, timer: 0,
        empX: 0, empY: 0, morto: false
    };
    Game.inimigos.push(e);
    Game.chefeAtivo = e;
    mostrarAviso(def.nome.toUpperCase() + ' DESPERTOU!', 2.6);
    Som.efeito('chefe');
    Game.tremor = 14;
    document.getElementById('barra-chefe').classList.remove('escondido');
    document.getElementById('nome-chefe').textContent = def.nome;
}

function ataqueDeChefe(e, dt) {
    const p = Game.jogador;
    e.ataque -= dt;
    if (e.ataque > 0) return;
    e.ataque = e.def.recarga;

    switch (e.def.ataque) {
        case 'pisada': {
            const x = e.x, y = e.y;
            criarEfeito({ tipo: 'aviso', x, y, raio: 170, vida: 0.6, cor: '#ff6b3a', aoFim: () => {
                danoAoJogadorSeDentro(x, y, 170, e.dano * 1.2, e.nome);
                criarEfeito({ tipo: 'explosao', x, y, raio: 170, vida: 0.4, cor: '#ffae5a' });
                Game.tremor = 12; Som.efeito('fogo');
            }});
            break;
        }
        case 'invocar': {
            const qtd = 5;
            for (let i = 0; i < qtd; i++) {
                const a = (i / qtd) * TAU + rand(-0.3, 0.3);
                criarInimigo(Game.tempo > 500 ? 'espectro' : 'esqueleto',
                    e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70, {});
            }
            criarEfeito({ tipo: 'aneis', x: e.x, y: e.y, raio: 110, vida: 0.5, cor: '#7fffc0' });
            Som.efeito('magia');
            break;
        }
        case 'leque': {
            const base = angleTo(e.x, e.y, p.x, p.y);
            for (let i = 0; i < 9; i++) {
                const ang = base + (i - 4) * 0.19;
                criarProjetilInimigo(e.x, e.y - 20, ang, 250, e.dano * 0.8, '#ff4a6a', 9, e.nome);
            }
            Som.efeito('magia');
            break;
        }
    }
}

/* =========================================================
   OS PACTOS DO MORDREK
   ========================================================= */

/** Quanto Mordrek ficou mais forte por causa dos pactos aceitos. */
function forcaDoMordrek() {
    return 1 + Game.pactosAceitos * PACTO_FORCA_MORDREK;
}

/** Chegou a hora de o Ceifador aparecer? */
function verificarPacto() {
    if (Game.pactosOferecidos >= PACTO_MINUTOS.length) return;
    if (Game.chefeAtivo || Game.filaNivel > 0) return;      // nunca por cima de um chefe
    if (Game.tempo < PACTO_MINUTOS[Game.pactosOferecidos]) return;
    abrirTelaPacto();
}

/** Sorteia dois pactos ainda não usados nesta partida. */
function sortearPactos() {
    const livres = PACTOS.filter(x => !Game.pactosUsados.includes(x.id));
    const fonte = livres.length >= 2 ? livres : PACTOS;
    return shuffled(fonte).slice(0, 2);
}

function abrirTelaPacto() {
    Game.pactosOferecidos++;
    Game.estado = 'pacto';
    esconderDica();

    const opcoes = sortearPactos();
    Game.pactoAtual = opcoes;

    document.getElementById('pacto-vez').textContent =
        Game.pactosOferecidos + 'º encontro de ' + PACTO_MINUTOS.length;
    document.getElementById('pacto-forca').textContent =
        Game.pactosAceitos === 0
            ? 'Cada pacto aceito deixa Mordrek 15% mais forte no Purgatório.'
            : 'Mordrek já está +' + Math.round(Game.pactosAceitos * PACTO_FORCA_MORDREK * 100) +
              '% mais forte no Purgatório (' + Game.pactosAceitos +
              (Game.pactosAceitos === 1 ? ' pacto aceito' : ' pactos aceitos') + ').';

    const cura = Math.round(Game.jogador.vidaMax * PACTO_CURA_RECUSA);
    document.getElementById('btn-recusar').textContent = '✋ Recusar — cura ' + cura + ' de vida';

    const cx = document.getElementById('lista-pactos');
    cx.innerHTML = '';
    for (const pacto of opcoes) {
        const b = document.createElement('button');
        b.className = 'card-pacto';
        b.innerHTML = `
            <div class="pacto-icone">${pacto.icone}</div>
            <div class="pacto-corpo">
                <div class="pacto-nome">${pacto.nome}</div>
                <div class="pacto-ganho">+ ${pacto.ganho}</div>
                <div class="pacto-preco">− ${pacto.preco}</div>
            </div>
        `;
        b.addEventListener('click', () => aceitarPacto(pacto));
        cx.appendChild(b);
    }

    desenharRetratoMordrek();
    mostrarTela('tela-pacto');
    Som.iniciar();
    Som.efeito('chefe');
}

/** Mostra o Ceifador na tela do pacto, usando o mesmo sprite do jogo. */
function desenharRetratoMordrek() {
    const tela = document.getElementById('retrato-mordrek');
    if (!tela) return;
    const g = tela.getContext('2d');
    const spr = SPR.chefe_ceifador;
    g.clearRect(0, 0, tela.width, tela.height);
    if (!spr) return;
    g.imageSmoothingEnabled = false;
    const esc = Math.min(tela.width / spr.w, tela.height / spr.h);
    const w = spr.w * esc, h = spr.h * esc;
    desenharBrilho(g, tela.width / 2, tela.height / 2, tela.width * 0.55, 'rgba(138,255,208,0.35)', 0.8);
    g.drawImage(spr.dir, (tela.width - w) / 2, (tela.height - h) / 2, w, h);
}

function aceitarPacto(pacto) {
    const p = Game.jogador;
    Som.efeito('compra');
    pacto.aplicar(p);
    Game.pactosUsados.push(pacto.id);
    Game.pactosAceitos++;
    Game.hudSujo = true;
    fecharTelaPacto();
    mostrarAviso('PACTO SELADO: ' + pacto.nome, 2.4);
    criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: 180, vida: 0.6, cor: '#8affd0' });
    Game.tremor = Math.max(Game.tremor, 8);
}

function recusarPacto() {
    const p = Game.jogador;
    const cura = p.vidaMax * PACTO_CURA_RECUSA;
    curarJogador(cura);
    Som.efeito('cura');
    fecharTelaPacto();
    mostrarAviso('Você recusou. +' + Math.round(cura) + ' de vida', 2);
    criarTexto(p.x, p.y - 36, '+' + Math.round(cura), '#7fff8a', 19);
}

function fecharTelaPacto() {
    Game.pactoAtual = null;
    mostrarTela(null);
    Game.estado = 'jogando';
    Game.ultimoQuadro = performance.now();
    // se um nível ficou esperando enquanto o Ceifador falava, abre agora
    if (Game.filaNivel > 0) abrirTelaNivel();
}

/* =========================================================
   O PURGATÓRIO
   Segunda chance: o herói recusa a morte e enfrenta Mordrek
   com exatamente as armas e os atributos que tinha ao cair.
   Vencer = Valhalla. Perder = Helheim.
   ========================================================= */
function entrarNoPurgatorio() {
    const p = Game.jogador;
    if (!p || Game.purgatorioUsado) return;

    Game.purgatorio = true;
    Game.purgatorioUsado = true;

    // limpa o mundo: aqui não existe mais horda, só o julgamento
    Game.inimigos = []; Game.projeteis = []; Game.projInimigos = [];
    Game.areas = []; Game.zonas = []; Game.coletaveis = []; Game.efeitos = []; Game.textos = [];
    Game.chefeAtivo = null;
    Game.filaNivel = 0;

    // o herói volta inteiro, mas com o mesmo arsenal com que morreu
    p.morto = false;
    p.vida = p.vidaMax;
    p.vidas = 0;
    p.invuln = 2.2;
    p.x = 0; p.y = 180;
    p.vx = 0; p.vy = 0;

    trocarCenario('purgatorio');

    const chefe = {
        id: ++criarInimigo.contador,
        tipo: 'ceifador', def: CEIFADOR,
        nome: CEIFADOR.nome, sprite: CEIFADOR.sprite,
        x: 0, y: -210, vx: 0, vy: 0,
        escala: CEIFADOR.escala, r: CEIFADOR.r,
        vidaMax: CEIFADOR.vida(p.nivel) * DIFICULDADES[Game.dificuldade].vidaMul * forcaDoMordrek(),
        vida: CEIFADOR.vida(p.nivel) * DIFICULDADES[Game.dificuldade].vidaMul * forcaDoMordrek(),
        vel: CEIFADOR.vel,
        dano: CEIFADOR.dano * (1 + Game.tempo / 60 * 0.06),
        xp: 0, ouro: 0,
        ia: 'ceifador', fase: 0, ataque: 2.4, espiral: null, foice: 0,
        elite: false, chefe: true, final: false,
        olhar: 1, flash: 0, timer: 0, lentidao: 0,
        empX: 0, empY: 0, morto: false
    };
    Game.inimigos.push(chefe);
    Game.chefeAtivo = chefe;

    document.getElementById('barra-chefe').classList.remove('escondido');
    document.getElementById('nome-chefe').textContent = CEIFADOR.nome;
    document.getElementById('hud').classList.remove('escondido');

    mostrarTela(null);
    Game.estado = 'jogando';
    Game.ultimoQuadro = performance.now();
    mostrarAviso('O PURGATÓRIO', 2.6);
    Som.iniciar();
    Som.tocarMusica();
    Som.efeito('chefe');
    Game.tremor = 16;
}

/** Mantém o herói dentro do círculo do Purgatório. */
function limitarNaArena() {
    const p = Game.jogador;
    const d = Math.hypot(p.x, p.y);
    const limite = ARENA_RAIO - p.r;
    if (d > limite) {
        p.x = p.x / d * limite;
        p.y = p.y / d * limite;
    }
}

/** Ataques do Ceifador, que mudam conforme a vida dele cai. */
function ataqueDoCeifador(e, dt) {
    const p = Game.jogador;
    const fracao = e.vida / e.vidaMax;
    const fase = fracao > 0.6 ? 1 : (fracao > 0.3 ? 2 : 3);

    if (fase !== e.fase) {
        e.fase = fase;
        e.ataque = 1.0;
        mostrarAviso(CEIFADOR.frases[fase], 1.8);
        criarEfeito({ tipo: 'aneis', x: e.x, y: e.y, raio: 220, vida: 0.6, cor: '#8affd0' });
        Som.efeito('chefe');
        if (fase >= 2) teleportarCeifador(e);
    }

    if (e.foice > 0) e.foice -= dt;

    // rajada em espiral (fase 3) dispara aos poucos
    if (e.espiral && e.espiral.restantes > 0) {
        e.espiral.t -= dt;
        if (e.espiral.t <= 0) {
            e.espiral.t = 0.08;
            e.espiral.ang += 0.44;
            for (let i = 0; i < 2; i++) {
                criarProjetilInimigo(e.x, e.y - 24, e.espiral.ang + i * Math.PI, 215,
                    e.dano * 0.65, '#b07bff', 8, e.nome);
            }
            e.espiral.restantes--;
        }
        return;
    }

    e.ataque -= dt;
    if (e.ataque > 0) return;

    const opcoes = fase === 1 ? ['ceifada', 'almas', 'ceifada']
        : fase === 2 ? ['ceifada', 'almas', 'invocar', 'teleporte']
        : ['espiral', 'almas', 'ceifada', 'invocar', 'espiral'];
    const escolha = pick(opcoes);
    e.ataque = (fase === 3 ? 1.5 : fase === 2 ? 2.0 : 2.6) * rand(0.85, 1.15);

    switch (escolha) {
        case 'ceifada': {
            // golpe de foice: avisa antes, depois corta tudo na frente
            const ang = angleTo(e.x, e.y, p.x, p.y);
            const raio = 260, abertura = 1.5;
            e.foice = 0.9;
            criarEfeito({
                tipo: 'avisoArco', x: e.x, y: e.y, raio, ang, abertura,
                vida: 0.55, cor: '#8affd0',
                aoFim: () => {
                    criarEfeito({ tipo: 'golpeArco', x: e.x, y: e.y, raio, ang, abertura, vida: 0.3, cor: '#aaffe0' });
                    if (dentroDoArco(e.x, e.y, raio, ang, abertura, p.x, p.y, p.r)) danoNoJogador(e.dano * 1.15, e.nome);
                    Som.efeito('espada');
                    Game.tremor = 7;
                }
            });
            break;
        }
        case 'almas': {
            // anel de almas com uma brecha para escapar
            const total = fase === 3 ? 18 : 13;
            const brecha = randInt(0, total - 1);
            const base = angleTo(e.x, e.y, p.x, p.y);
            for (let i = 0; i < total; i++) {
                if (i === brecha || i === (brecha + 1) % total) continue;
                criarProjetilInimigo(e.x, e.y - 20, base + (i / total) * TAU, 190,
                    e.dano * 0.7, '#8affd0', 8, e.nome);
            }
            Som.efeito('magia');
            break;
        }
        case 'invocar': {
            const qtd = fase === 3 ? 7 : 5;
            for (let i = 0; i < qtd; i++) {
                const a = (i / qtd) * TAU + rand(-0.3, 0.3);
                const d = ARENA_RAIO * 0.75;
                const alma = criarInimigo('espectro', Math.cos(a) * d, Math.sin(a) * d, {});
                if (alma) { alma.doPurgatorio = true; alma.vidaMax *= 0.6; alma.vida = alma.vidaMax; }
            }
            criarEfeito({ tipo: 'aneis', x: e.x, y: e.y, raio: 160, vida: 0.5, cor: '#8affd0' });
            Som.efeito('magia');
            break;
        }
        case 'teleporte':
            teleportarCeifador(e);
            e.ataque = 0.45;
            break;
        case 'espiral':
            e.espiral = { restantes: 16, ang: rand(0, TAU), t: 0 };
            Som.efeito('magia');
            break;
    }
}

function teleportarCeifador(e) {
    const p = Game.jogador;
    criarParticulas(e.x, e.y, 18, '#8affd0', 180);
    const ang = rand(0, TAU), d = rand(230, 330);
    e.x = clamp(p.x + Math.cos(ang) * d, -ARENA_RAIO + 60, ARENA_RAIO - 60);
    e.y = clamp(p.y + Math.sin(ang) * d, -ARENA_RAIO + 60, ARENA_RAIO - 60);
    criarParticulas(e.x, e.y, 18, '#8affd0', 180);
    criarEfeito({ tipo: 'aneis', x: e.x, y: e.y, raio: 90, vida: 0.4, cor: '#8affd0' });
}

/** O ponto (x,y) está dentro do arco com centro em (cx,cy)? */
function dentroDoArco(cx, cy, raio, ang, abertura, x, y, folga) {
    const r = raio + (folga || 0);
    if (dist2(cx, cy, x, y) > r * r) return false;
    let dif = Math.atan2(y - cy, x - cx) - ang;
    while (dif > Math.PI) dif -= TAU;
    while (dif < -Math.PI) dif += TAU;
    return Math.abs(dif) <= abertura / 2;
}

/* =========================================================
   IA DOS MONSTROS
   ========================================================= */
function atualizarInimigo(e, dt) {
    const p = Game.jogador;
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    e.olhar = dx >= 0 ? 1 : -1;
    if (e.flash > 0) e.flash -= dt;

    let vx = 0, vy = 0;

    switch (e.ia) {
        case 'perseguir':
            vx = nx * e.vel; vy = ny * e.vel;
            break;

        case 'ondulado': {
            e.timer += dt;
            const lateral = Math.sin(e.timer * 5) * 0.65;
            vx = (nx + (-ny) * lateral) * e.vel;
            vy = (ny + (nx) * lateral) * e.vel;
            break;
        }

        case 'investida': {
            e.timer -= dt;
            if (e.investida > 0) {
                e.investida -= dt;
                vx = e.invX * e.vel * 3.0; vy = e.invY * e.vel * 3.0;
            } else if (e.timer <= 0 && d < 460) {
                e.timer = rand(2.4, 4.0);
                e.investida = 0.45;
                e.invX = nx; e.invY = ny;
                criarEfeito({ tipo: 'faisca', x: e.x, y: e.y, raio: 16, vida: 0.25, cor: '#ffd24a' });
            } else {
                vx = nx * e.vel * 0.55; vy = ny * e.vel * 0.55;
            }
            break;
        }

        case 'atirador': {
            const ideal = e.def.alcance * 0.75;
            if (d > ideal + 40) { vx = nx * e.vel; vy = ny * e.vel; }
            else if (d < ideal - 60) { vx = -nx * e.vel * 0.8; vy = -ny * e.vel * 0.8; }
            else { vx = -ny * e.vel * 0.5; vy = nx * e.vel * 0.5; }
            e.ataque -= dt;
            if (e.ataque <= 0 && d < e.def.alcance + 60) {
                e.ataque = e.def.recarga * rand(0.85, 1.15);
                criarProjetilInimigo(e.x, e.y - 8, angleTo(e.x, e.y, p.x, p.y), 300,
                    e.def.danoTiro * multiplicadorDano(), e.def.corTiro || '#e8dfc0', 6, e.nome);
            }
            break;
        }

        case 'fantasma':
            vx = nx * e.vel; vy = ny * e.vel;
            break;

        case 'chefe':
            vx = nx * e.vel; vy = ny * e.vel;
            ataqueDeChefe(e, dt);
            break;

        case 'ceifador': {
            const velocidade = e.vel * (e.fase === 3 ? 1.35 : e.fase === 2 ? 1.12 : 1);
            if (d > 150) { vx = nx * velocidade; vy = ny * velocidade; }
            else { vx = -nx * velocidade * 0.35; vy = -ny * velocidade * 0.35; }
            ataqueDoCeifador(e, dt);
            break;
        }
    }

    // empurrão (knockback) some com o tempo
    e.empX *= Math.pow(0.0016, dt);
    e.empY *= Math.pow(0.0016, dt);

    // inimigo congelado anda devagar
    let freio = 1;
    if (e.lentidao > 0) { e.lentidao -= dt; freio = 0.42; }

    e.x += (vx * freio + e.empX) * dt;
    e.y += (vy * freio + e.empY) * dt;

    // no Purgatório ninguém sai do círculo
    if (Game.purgatorio) {
        const dc = Math.hypot(e.x, e.y);
        const limite = ARENA_RAIO - e.r * 0.5;
        if (dc > limite) { e.x = e.x / dc * limite; e.y = e.y / dc * limite; }
        return;
    }

    // monstros que ficaram muito longe voltam para perto;
    // se já houver gente demais no mapa, eles simplesmente somem
    if (!e.chefe && d > 1600) {
        if (Game.inimigos.length < 150) {
            const pos = pontoDeSurgimento();
            e.x = pos.x; e.y = pos.y;
        } else {
            e.morto = true;
        }
    }
}

/** Impede que os monstros fiquem todos empilhados no mesmo ponto. */
function separarInimigos() {
    const lista = Game.inimigos;
    for (let i = 0; i < lista.length; i++) {
        const a = lista[i];
        if (a.ia === 'fantasma') continue;
        Game.grade.query(a.x, a.y, a.r + 18, b => {
            if (b === a || b.ia === 'fantasma') return;
            const dx = b.x - a.x, dy = b.y - a.y;
            const dd = dx * dx + dy * dy;
            const min = (a.r + b.r) * 0.82;
            if (dd > 0.0001 && dd < min * min) {
                const d = Math.sqrt(dd);
                const f = (min - d) / min;
                const px = (dx / d) * f * 26;
                const py = (dy / d) * f * 26;
                const pesoA = a.chefe ? 0.05 : 1, pesoB = b.chefe ? 0.05 : 1;
                a.x -= px * pesoA; a.y -= py * pesoA;
                b.x += px * pesoB; b.y += py * pesoB;
            }
        });
    }
}

/* =========================================================
   PROJÉTEIS DO JOGADOR
   ========================================================= */
function criarProjetil(op) {
    if (Game.projeteis.length > 500) return;
    const b = {
        x: op.x, y: op.y,
        ang: op.ang,
        vel: op.vel,
        vx: Math.cos(op.ang) * op.vel,
        vy: Math.sin(op.ang) * op.vel,
        dano: op.dano,
        perfura: op.perfura == null ? 0 : op.perfura,
        vida: op.vida || 1.2,
        tipo: op.tipo || 'bola',
        raio: op.raio || 8,
        cor: op.cor || '#ffffff',
        knock: op.knock || 0,
        gira: op.gira || 0, rot: 0,
        bumerangue: !!op.bumerangue,
        teleguiado: op.teleguiado || 0,
        atraso: op.atraso || 0,
        cura: op.cura || 0,
        trilha: op.trilha || null, trilhaT: 0,
        fonte: op.fonte || Game.armaAtual,
        alcance: op.alcance || 0,
        andou: 0, voltando: false,
        explodir: op.explodir || null,
        zona: op.zona || null,
        acertados: new Set(),
        morto: false
    };
    Game.projeteis.push(b);
    return b;
}

function atualizarProjeteis(dt) {
    const p = Game.jogador;
    for (const b of Game.projeteis) {
        // projétil que ainda não entrou em cena (rajadas escalonadas)
        if (b.atraso > 0) {
            b.atraso -= dt;
            b.x = p.x; b.y = p.y - 4;      // acompanha o herói até sair
            continue;
        }
        b.vida -= dt;
        if (b.vida <= 0) { finalizarProjetil(b, false); continue; }

        if (b.bumerangue) {
            if (!b.voltando) {
                b.andou += b.vel * dt;
                if (b.andou >= b.alcance) { b.voltando = true; b.acertados.clear(); }
            } else {
                const ang = angleTo(b.x, b.y, p.x, p.y);
                b.vx = Math.cos(ang) * b.vel * 1.15;
                b.vy = Math.sin(ang) * b.vel * 1.15;
                if (dist2(b.x, b.y, p.x, p.y) < 24 * 24) { b.morto = true; continue; }
            }
        }

        // runas do Grimório: viram aos poucos na direção do alvo mais próximo
        if (b.teleguiado) {
            const alvo = inimigoMaisProximo(b.x, b.y, 460);
            if (alvo) {
                const desejado = angleTo(b.x, b.y, alvo.x, alvo.y);
                let dif = desejado - Math.atan2(b.vy, b.vx);
                while (dif > Math.PI) dif -= TAU;
                while (dif < -Math.PI) dif += TAU;
                const novo = Math.atan2(b.vy, b.vx) + clamp(dif, -b.teleguiado * dt, b.teleguiado * dt);
                b.vx = Math.cos(novo) * b.vel;
                b.vy = Math.sin(novo) * b.vel;
            }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.gira * dt;

        // rastro: o Mjölnir vai largando raios pelo caminho
        if (b.trilha) {
            b.trilhaT -= dt;
            if (b.trilhaT <= 0) {
                b.trilhaT = b.trilha.intervalo;
                if (b.trilha.tipo === 'raio') {
                    criarEfeito({ tipo: 'raio', x: b.x, y: b.y, vida: 0.22, raio: b.trilha.raio, semente: randInt(0, 9999) });
                } else {
                    criarEfeito({ tipo: 'explosao', x: b.x, y: b.y, raio: b.trilha.raio, vida: 0.25, cor: b.cor });
                }
                danoNaArea(b.x, b.y, b.trilha.raio, b.trilha.dano, 70, b.fonte);
            }
        }

        // colisão com monstros
        Game.grade.query(b.x, b.y, b.raio + 30, e => {
            if (b.morto || e.morto || b.acertados.has(e.id)) return;
            const rr = b.raio + e.r;
            if (dist2(b.x, b.y, e.x, e.y) <= rr * rr) {
                b.acertados.add(e.id);
                aplicarDano(e, b.dano, b.vx, b.vy, b.knock, b.fonte);
                if (b.cura) curarJogador(b.cura);       // lâminas que devolvem vida
                if (b.perfura > 0) b.perfura--;
                else finalizarProjetil(b, true);
            }
        });
    }
}

function finalizarProjetil(b, acertou) {
    if (b.morto) return;
    b.morto = true;
    if (b.explodir) {
        danoNaArea(b.x, b.y, b.explodir.raio, b.explodir.dano, 200, b.fonte);
        criarEfeito({ tipo: 'explosao', x: b.x, y: b.y, raio: b.explodir.raio, vida: 0.35, cor: b.cor });
        Game.tremor = Math.max(Game.tremor, 5);
    }
    if (b.zona) {
        criarZona({ x: b.x, y: b.y, raio: b.zona.raio, dano: b.zona.dano, vida: b.zona.vida, cor: b.zona.cor });
    }
    if (!b.explodir && acertou) criarParticulas(b.x, b.y, 3, b.cor, 90);
}

/* =========================================================
   PROJÉTEIS INIMIGOS
   ========================================================= */
function criarProjetilInimigo(x, y, ang, vel, dano, cor, raio, nome) {
    Game.projInimigos.push({
        x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel,
        dano, cor: cor || '#ff6b6b', raio: raio || 6, vida: 4, morto: false,
        nome: nome || 'um tiro inimigo'
    });
}

function atualizarProjeteisInimigos(dt) {
    const p = Game.jogador;
    for (const b of Game.projInimigos) {
        b.vida -= dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.vida <= 0) { b.morto = true; continue; }
        const rr = b.raio + p.r;
        if (dist2(b.x, b.y, p.x, p.y) <= rr * rr) {
            b.morto = true;
            danoNoJogador(b.dano, b.nome);
        }
    }
}

/* =========================================================
   ÁREAS DE DANO (golpes de espada, explosões, pulsos)
   ========================================================= */
function criarArea(op) {
    Game.areas.push({
        tipo: op.tipo || 'circulo',
        x: op.x, y: op.y, ang: op.ang || 0,
        raio: op.raio, abertura: op.abertura || TAU,
        dano: op.dano, knock: op.knock || 0,
        vida: op.vida || 0.2, vidaMax: op.vida || 0.2,
        cor: op.cor || '#ffffff',
        lentidao: op.lentidao || 0,
        fonte: op.fonte || Game.armaAtual,
        acertados: new Set()
    });
}

function atualizarAreas(dt) {
    for (let i = Game.areas.length - 1; i >= 0; i--) {
        const a = Game.areas[i];
        a.vida -= dt;
        Game.grade.query(a.x, a.y, a.raio + 30, e => {
            if (e.morto || a.acertados.has(e.id)) return;
            const rr = a.raio + e.r;
            if (dist2(a.x, a.y, e.x, e.y) > rr * rr) return;
            if (a.tipo === 'arco') {
                let dif = Math.atan2(e.y - a.y, e.x - a.x) - a.ang;
                while (dif > Math.PI) dif -= TAU;
                while (dif < -Math.PI) dif += TAU;
                if (Math.abs(dif) > a.abertura / 2) return;
            }
            a.acertados.add(e.id);
            if (a.lentidao > 0) e.lentidao = Math.max(e.lentidao, a.lentidao);
            const ang = angleTo(a.x, a.y, e.x, e.y);
            aplicarDano(e, a.dano, Math.cos(ang), Math.sin(ang), a.knock, a.fonte);
        });
        if (a.vida <= 0) Game.areas.splice(i, 1);
    }
}

/** Dano imediato num círculo. Devolve quantos monstros foram atingidos. */
function danoNaArea(x, y, raio, dano, knock, fonte) {
    let n = 0;
    Game.grade.query(x, y, raio + 30, e => {
        if (e.morto) return;
        const rr = raio + e.r;
        if (dist2(x, y, e.x, e.y) <= rr * rr) {
            const ang = angleTo(x, y, e.x, e.y);
            aplicarDano(e, dano, Math.cos(ang), Math.sin(ang), knock || 0, fonte);
            n++;
        }
    });
    return n;
}

/* =========================================================
   ZONAS PERSISTENTES (poças de fogo)
   ========================================================= */
function criarZona(op) {
    if (Game.zonas.length > 18) Game.zonas.shift();   // evita entupir a tela de fogo
    Game.zonas.push({
        x: op.x, y: op.y, raio: op.raio, dano: op.dano,
        vida: op.vida, vidaMax: op.vida, cor: op.cor || '#ff7b2a',
        fonte: op.fonte || Game.armaAtual,
        intervalo: 0.4, timer: 0
    });
}

function atualizarZonas(dt) {
    for (let i = Game.zonas.length - 1; i >= 0; i--) {
        const z = Game.zonas[i];
        z.vida -= dt;
        z.timer -= dt;
        if (z.timer <= 0) {
            z.timer = z.intervalo;
            danoNaArea(z.x, z.y, z.raio, z.dano, 0, z.fonte);
        }
        if (z.vida <= 0) Game.zonas.splice(i, 1);
    }
}

/* =========================================================
   DANO
   ========================================================= */
function aplicarDano(e, dano, dirX, dirY, knock, fonte) {
    const p = Game.jogador;
    let critico = false;
    let valor = dano * poderMultiplicaDano(e);
    if (p.proximoCritico) { p.proximoCritico = false; critico = true; }
    else if (Math.random() < 0.05 + p.sorte * 0.35) critico = true;
    if (critico) valor *= 2;
    const efetivo = Math.min(valor, Math.max(0, e.vida));   // não conta exagero no alvo morto
    e.vida -= valor;

    const origem = fonte || Game.armaAtual;
    if (origem) {
        Game.danoPorArma[origem] = (Game.danoPorArma[origem] || 0) + efetivo;
        Game.danoTotal += efetivo;
    }
    e.flash = 0.09;

    if (knock && !e.chefe) {
        const m = Math.hypot(dirX, dirY) || 1;
        const f = e.elite ? 0.45 : 1;
        e.empX += (dirX / m) * knock * f;
        e.empY += (dirY / m) * knock * f;
    }

    // só mostra o número em parte dos acertos: com centenas de inimigos
    // a tela viraria uma sopa de números
    if (critico || e.chefe || e.elite || chance(0.4)) {
        criarTexto(e.x, e.y - e.r - 6, Math.round(valor), critico ? '#ffd24a' : '#ffffff', critico ? 20 : 15);
    }
    if (critico) Som.efeito('critico'); else Som.efeito('acerto');

    if (e.vida <= 0) matarInimigo(e);
}

function matarInimigo(e) {
    if (e.morto) return;
    e.morto = true;
    Game.abates++;
    poderConta(e);
    if (Game.jogador.curaPorAbate > 0) curarJogador(Game.jogador.curaPorAbate);
    criarParticulas(e.x, e.y, e.chefe ? 26 : (e.elite ? 14 : 6), e.chefe ? '#ff5a5a' : '#c0393b', e.chefe ? 220 : 130);
    Som.efeito('morte');

    // truques de morte: uns estouram, outros se partem ao meio
    if (e.def && e.def.explode && !e.semTruque) {
        const ex = e.def.explode;
        criarEfeito({ tipo: 'explosao', x: e.x, y: e.y, raio: ex.raio, vida: 0.4, cor: '#ff8b3a' });
        criarZona({ x: e.x, y: e.y, raio: ex.raio * 0.8, dano: ex.dano * 0.35, vida: ex.duracao, cor: '#ff6b2a', fonte: 'inimigo' });
        danoAoJogadorSeDentro(e.x, e.y, ex.raio, ex.dano * multiplicadorDano(), e.nome);
        Som.efeito('fogo');
    }
    if (e.def && e.def.divide && !e.semTruque) {
        const d = e.def.divide;
        for (let i = 0; i < d.quantidade; i++) {
            const a = (i / d.quantidade) * TAU + rand(0, 1);
            const filho = criarInimigo(e.tipo, e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 24, {});
            if (!filho) continue;
            filho.semTruque = true;                 // os filhotes não se dividem de novo
            filho.escala = e.escala * d.escala;
            filho.r = e.r * d.escala;
            filho.vidaMax = e.vidaMax * d.vida;
            filho.vida = filho.vidaMax;
            filho.vel = e.vel * d.velocidade;
            filho.xp = Math.max(1, Math.round(e.xp * 0.4));
            filho.ouro = e.ouro * 0.4;
            filho.empX = Math.cos(a) * 150;
            filho.empY = Math.sin(a) * 150;
        }
    }

    // no Purgatório não há experiência nem ouro: o duelo é com o que se tem
    if (Game.purgatorio) {
        if (e.ia === 'ceifador') {
            Game.chefeAtivo = null;
            document.getElementById('barra-chefe').classList.add('escondido');
            Game.tremor = 22;
            criarParticulas(e.x, e.y, 40, '#8affd0', 260);
            mostrarAviso('MORDREK CAIU!', 2.4);
            setTimeout(irParaValhalla, 1300);
        } else if (chance(0.14)) {
            soltarItem(e.x, e.y, 'coracao', 18);
        }
        return;
    }

    // recompensas
    soltarGema(e.x, e.y, e.xp);
    const ouro = e.ouro * (1 + Game.jogador.sorte * 0.5);
    if (ouro >= 1) {
        for (let i = 0; i < Math.min(8, Math.floor(ouro)); i++)
            soltarItem(e.x + rand(-16, 16), e.y + rand(-16, 16), 'moeda', 1);
    } else if (chance(ouro)) {
        soltarItem(e.x, e.y, 'moeda', 1);
    }
    if (chance(0.012 + Game.jogador.sorte * 0.01)) soltarItem(e.x, e.y, 'coracao', 20);
    if (chance(0.004 + Game.jogador.sorte * 0.004)) soltarItem(e.x, e.y, 'ima', 1);
    if (chance(0.003 + Game.jogador.sorte * 0.003)) soltarItem(e.x, e.y, 'trovao', 1);
    if (e.elite || e.chefe) soltarItem(e.x, e.y, 'bau', 1);

    if (e.chefe) {
        Game.chefeAtivo = null;
        document.getElementById('barra-chefe').classList.add('escondido');
        Game.tremor = 18;
        mostrarAviso(e.nome + ' foi derrotado!', 2.2);
        for (let i = 0; i < 14; i++) soltarItem(e.x + rand(-70, 70), e.y + rand(-70, 70), 'moeda', 5);
        if (e.final && !Game.infinito) { setTimeout(vencer, 1400); }
    }
}

function danoNoJogador(dano, culpado) {
    const p = Game.jogador;
    if (p.invuln > 0 || p.morto) return;
    if (culpado) Game.ultimoAgressor = culpado;
    if (poderAparaGolpe()) return;
    const reducao = clamp(p.armadura * 0.035, 0, 0.7);
    const valor = Math.max(1, dano * (1 - reducao));
    p.vida -= valor;
    p.invuln = 0.6;
    Game.tremor = Math.max(Game.tremor, 6);
    Som.efeito('dano');
    criarTexto(p.x, p.y - 30, '-' + Math.round(valor), '#ff6b6b', 17);
    document.getElementById('flash-dano').classList.add('ativo');
    setTimeout(() => document.getElementById('flash-dano').classList.remove('ativo'), 120);
    Game.hudSujo = true;
    if (p.vida <= 0) morrerJogador();
    else poderAposGolpe();
}

function danoAoJogadorSeDentro(x, y, raio, dano, culpado) {
    const p = Game.jogador;
    if (dist2(x, y, p.x, p.y) <= (raio + p.r) * (raio + p.r)) danoNoJogador(dano, culpado);
}

function curarJogador(v) {
    const p = Game.jogador;
    p.vida = Math.min(p.vidaMax, p.vida + v);
    Game.hudSujo = true;
}

function morrerJogador() {
    const p = Game.jogador;
    Game.causaMorte = Game.ultimoAgressor || '';
    if (p.vidas > 0) {
        p.vidas--;
        p.vida = p.vidaMax * 0.7;
        p.invuln = 3;
        danoNaArea(p.x, p.y, 340, 9999, 500);
        criarEfeito({ tipo: 'explosao', x: p.x, y: p.y, raio: 340, vida: 0.6, cor: '#ffe9a8' });
        mostrarAviso('RENASCEU!', 2);
        Som.efeito('vitoria');
        return;
    }
    p.morto = true;
    if (Game.purgatorio) { irParaHelheim(); return; }
    perder();
}

/* =========================================================
   COLISÃO COM O JOGADOR
   ========================================================= */
function colisaoJogador(dt) {
    const p = Game.jogador;
    if (p.invuln > 0) return;
    let atingiu = null;
    Game.grade.query(p.x, p.y, p.r + 60, e => {
        if (atingiu || e.morto) return;
        const rr = p.r + e.r * 0.8;
        if (dist2(p.x, p.y, e.x, e.y) <= rr * rr) atingiu = e;
    });
    if (atingiu) danoNoJogador(atingiu.dano, atingiu.nome);
}

/* =========================================================
   ITENS NO CHÃO
   ========================================================= */
function soltarGema(x, y, valor) {
    let sprite = 'gema1';
    if (valor >= 40) sprite = 'gema4';
    else if (valor >= 12) sprite = 'gema3';
    else if (valor >= 4) sprite = 'gema2';
    soltarItem(x, y, 'gema', valor, sprite);
}

const SPRITE_DE_ITEM = {
    moeda: 'moeda', coracao: 'coracao', bau: 'bau', ima: 'ima', trovao: 'trovao'
};

function soltarItem(x, y, tipo, valor, sprite) {
    if (Game.coletaveis.length > 900) {
        // se o chão estiver lotado, junta o valor no item mais antigo
        const primeiro = Game.coletaveis.find(c => c.tipo === tipo);
        if (primeiro) { primeiro.valor += valor; return; }
    }
    Game.coletaveis.push({
        x: x + rand(-6, 6), y: y + rand(-6, 6), tipo, valor,
        sprite: sprite || SPRITE_DE_ITEM[tipo] || 'bau',
        t: rand(0, 6), atraido: false, vx: 0, vy: 0, morto: false
    });
}

function atualizarColetaveis(dt) {
    const p = Game.jogador;
    const raioIma = p.imaRaio;
    for (const c of Game.coletaveis) {
        c.t += dt;
        const d2 = dist2(c.x, c.y, p.x, p.y);
        if (!c.atraido && d2 < raioIma * raioIma) c.atraido = true;
        if (c.atraido) {
            const ang = angleTo(c.x, c.y, p.x, p.y);
            const vel = 260 + (raioIma * raioIma - d2) / Math.max(1, raioIma * raioIma) * 340;
            c.x += Math.cos(ang) * vel * dt;
            c.y += Math.sin(ang) * vel * dt;
        }
        if (d2 < 26 * 26) coletar(c);
    }
}

function coletar(c) {
    if (c.morto) return;
    c.morto = true;
    const p = Game.jogador;
    switch (c.tipo) {
        case 'gema':
            ganharXP(c.valor);
            Game.gemasColetadas++;
            if (chance(0.3)) Som.efeito('gema');
            break;
        case 'moeda':
            Game.ouro += Math.round(c.valor * p.ouroMul);
            if (chance(0.35)) Som.efeito('moeda');
            Game.hudSujo = true;
            break;
        case 'coracao':
            curarJogador(c.valor);
            criarTexto(p.x, p.y - 34, '+' + c.valor, '#7fff8a', 17);
            Som.efeito('cura');
            break;
        case 'ima':
            // puxa TODAS as gemas espalhadas pelo mapa
            for (const outro of Game.coletaveis) {
                if (outro.tipo === 'gema') outro.atraido = true;
            }
            criarTexto(p.x, p.y - 40, 'ÍMÃ!', '#ff7b7b', 20);
            criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: 260, vida: 0.5, cor: '#ff8a8a' });
            Som.efeito('nivel');
            break;
        case 'trovao': {
            // raio em todos os inimigos visíveis
            const alvos = inimigosNaTela(14);
            for (const e of alvos) {
                criarEfeito({ tipo: 'raio', x: e.x, y: e.y, vida: 0.3, raio: 60, semente: randInt(0, 9999) });
            }
            const dano = 60 + Game.tempo * 0.9;
            danoNaArea(p.x, p.y, Math.max(meiaLargura(), meiaAltura()) + 80, dano, 260, 'trovao');
            criarTexto(p.x, p.y - 40, 'IRA DIVINA!', '#ffe9a8', 22);
            Game.tremor = 14;
            Som.efeito('raio');
            break;
        }
        case 'bau':
            abrirBau();
            break;
    }
}

function abrirBau() {
    Som.efeito('bau');
    Game.ouro += Math.round(rand(15, 45) * Game.jogador.ouroMul);
    const opcoes = gerarOpcoes(1);
    if (opcoes.length) {
        aplicarOpcao(opcoes[0]);
        criarTexto(Game.jogador.x, Game.jogador.y - 44, 'BAÚ: ' + opcoes[0].titulo, '#ffd24a', 19);
    } else {
        curarJogador(40);
    }
    Game.hudSujo = true;
}

/* =========================================================
   EXPERIÊNCIA E NÍVEIS
   ========================================================= */
function ganharXP(v) {
    const p = Game.jogador;
    p.xp += v * p.xpMul;
    while (p.xp >= p.xpProx) {
        p.xp -= p.xpProx;
        p.nivel++;
        p.xpProx = Math.floor(4 + p.nivel * 2.6 + Math.pow(p.nivel, 1.5));
        Game.filaNivel++;
    }
    if (Game.filaNivel > 0 && Game.estado === 'jogando') abrirTelaNivel();
    Game.hudSujo = true;
}

/* =========================================================
   EFEITOS VISUAIS E TEXTOS
   ========================================================= */
// Efeitos que contam a história da luta não podem ser descartados quando
// a tela está cheia de partículas: eles furam a fila.
const EFEITOS_IMPORTANTES = {
    raio: 1, explosao: 1, aneis: 1, aviso: 1, avisoArco: 1, golpeArco: 1, meteoro: 1
};

function criarEfeito(op) {
    if (Game.efeitos.length > 500) {
        if (!EFEITOS_IMPORTANTES[op.tipo]) return;
        // abre espaço jogando fora a partícula mais antiga
        const i = Game.efeitos.findIndex(f => f.tipo === 'particula');
        if (i < 0) return;
        Game.efeitos.splice(i, 1);
    }
    Game.efeitos.push({
        tipo: op.tipo, x: op.x, y: op.y,
        raio: op.raio || 20, vida: op.vida || 0.3, vidaMax: op.vida || 0.3,
        cor: op.cor || '#fff', semente: op.semente || 0,
        ang: op.ang || 0, abertura: op.abertura || TAU,
        vx: op.vx || 0, vy: op.vy || 0,
        aoFim: op.aoFim || null
    });
}

function criarParticulas(x, y, n, cor, vel) {
    for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), v = rand(vel * 0.3, vel);
        criarEfeito({
            tipo: 'particula', x, y, raio: rand(2, 4.5), vida: rand(0.25, 0.6), cor,
            vx: Math.cos(a) * v, vy: Math.sin(a) * v
        });
    }
}

function criarTexto(x, y, txt, cor, tam) {
    if (Game.textos.length > 70) return;
    Game.textos.push({ x: x + rand(-6, 6), y, txt: String(txt), cor, tam: tam || 15, vida: 0.75, vidaMax: 0.75 });
}

function atualizarEfeitos(dt) {
    for (let i = Game.efeitos.length - 1; i >= 0; i--) {
        const f = Game.efeitos[i];
        f.vida -= dt;
        if (f.tipo === 'particula') {
            f.x += f.vx * dt; f.y += f.vy * dt;
            f.vx *= Math.pow(0.02, dt); f.vy *= Math.pow(0.02, dt);
        }
        if (f.vida <= 0) {
            if (f.aoFim) f.aoFim();
            Game.efeitos.splice(i, 1);
        }
    }
    for (let i = Game.textos.length - 1; i >= 0; i--) {
        const t = Game.textos[i];
        t.vida -= dt;
        t.y -= 34 * dt;
        if (t.vida <= 0) Game.textos.splice(i, 1);
    }
}

/* =========================================================
   BUSCA DE ALVOS (usada pelas armas)
   ========================================================= */
function inimigoMaisProximo(x, y, raioMax) {
    let melhor = null, melhorD = raioMax * raioMax;
    for (const e of Game.inimigos) {
        if (e.morto) continue;
        const d = dist2(x, y, e.x, e.y);
        if (d < melhorD) { melhorD = d; melhor = e; }
    }
    return melhor;
}

function inimigosNaTela(n) {
    const p = Game.jogador;
    const hw = meiaLargura() + 40, hh = meiaAltura() + 40;
    const lista = [];
    for (const e of Game.inimigos) {
        if (e.morto) continue;
        if (Math.abs(e.x - p.x) < hw && Math.abs(e.y - p.y) < hh) lista.push(e);
        if (lista.length > 60) break;
    }
    return shuffled(lista).slice(0, n);
}

function inimigoAleatorioNaTela() {
    const l = inimigosNaTela(1);
    return l.length ? l[0] : null;
}

/* =========================================================
   DESENHO
   ========================================================= */
function desenhar() {
    const g = Game.ctx;
    const dpr = Game.dpr || 1;

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0d0b12';
    g.fillRect(0, 0, Game.w, Game.h);

    if (!Game.jogador) { desenharFundoMenu(g); return; }

    const tx = rand(-Game.tremor, Game.tremor);
    const ty = rand(-Game.tremor, Game.tremor);
    const esc = Game.escala * dpr;
    g.setTransform(esc, 0, 0, esc, Game.w * dpr / 2 - Game.camX * esc + tx, Game.h * dpr / 2 - Game.camY * esc + ty);
    g.imageSmoothingEnabled = false;

    const hw = meiaLargura() + 60, hh = meiaAltura() + 60;
    const x0 = Game.camX - hw, x1 = Game.camX + hw;
    const y0 = Game.camY - hh, y1 = Game.camY + hh;

    desenharChao(g, x0, y0, x1, y1);
    if (Game.purgatorio) desenharArena(g);
    else desenharCenario(g, x0, y0, x1, y1);
    desenharZonas(g);

    // aura por baixo das criaturas
    for (const arma of Game.jogador.armas) {
        const def = ARMAS[arma.id];
        if (def && def.desenhar && (arma.id === 'aura' || arma.id === 'circulo')) def.desenhar(arma, g);
    }

    desenharColetaveis(g, x0, y0, x1, y1);

    // criaturas ordenadas pelo eixo Y (quem está mais abaixo aparece na frente)
    const lista = [];
    for (const e of Game.inimigos) {
        if (e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1) lista.push(e);
    }
    if (!Game.jogador.oculto) lista.push(Game.jogador);
    lista.sort((a, b) => a.y - b.y);
    for (const ent of lista) {
        if (ent === Game.jogador) desenharJogador(g);
        else desenharInimigo(g, ent);
    }

    // escudos e outros efeitos por cima
    for (const arma of Game.jogador.armas) {
        const def = ARMAS[arma.id];
        if (def && def.desenhar && arma.id !== 'aura' && arma.id !== 'circulo') def.desenhar(arma, g);
    }

    desenharAreas(g);
    desenharProjeteis(g);
    desenharEfeitos(g);
    desenharTextos(g);

    // efeitos de tela cheia
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenharVinheta(g);
    desenharAlertaVida(g);
    desenharSetaChefe(g);
    desenharAnimacao(g);
    if (Game.joystick.ativo) desenharJoystick(g);
}

function desenharChao(g, x0, y0, x1, y1) {
    g.save();
    g.fillStyle = Game.padrao;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.restore();
}

/** Objetos decorativos gerados de forma determinística (o mundo é infinito). */
function desenharCenario(g, x0, y0, x1, y1) {
    const C = 230;
    const cx0 = Math.floor(x0 / C), cx1 = Math.floor(x1 / C);
    const cy0 = Math.floor(y0 / C), cy1 = Math.floor(y1 / C);
    for (let cx = cx0; cx <= cx1; cx++) {
        for (let cy = cy0; cy <= cy1; cy++) {
            const h = hash2(cx, cy);
            if (h > 0.62) continue;
            const px = cx * C + hash2(cx + 7, cy) * C;
            const py = cy * C + hash2(cx, cy + 13) * C;
            let spr;
            if (h < 0.16) spr = SPR.arvore;
            else if (h < 0.30) spr = SPR.tumulo;
            else if (h < 0.48) spr = SPR.pedra;
            else spr = SPR.cranio;
            desenharSombra(g, px, py + 2, spr.w * 0.35, spr.h * 0.14, 0.25);
            g.drawImage(spr.dir, Math.round(px - spr.w / 2), Math.round(py - spr.h));
        }
    }
}

/** O círculo do Purgatório: a borda de onde não se sai, e as almas penadas ao fundo. */
function desenharArena(g) {
    const t = Game.ultimoQuadro / 1000;

    // almas flutuando dentro do círculo
    for (let i = 0; i < 26; i++) {
        const a = hash2(i, 11) * TAU + t * (0.1 + hash2(i, 12) * 0.2);
        const d = ARENA_RAIO * (0.2 + hash2(i, 13) * 0.75);
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d * 0.9 + Math.sin(t * 1.5 + i) * 14;
        desenharBrilho(g, x, y, 26 + hash2(i, 14) * 22, 'rgba(120,200,255,0.16)', 0.5);
    }

    // a borda
    const pulso = 0.6 + 0.4 * Math.sin(t * 2);
    g.save();
    g.globalAlpha = 0.35 + 0.2 * pulso;
    g.strokeStyle = '#8affd0';
    g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, ARENA_RAIO, 0, TAU); g.stroke();
    g.globalAlpha = 0.14;
    g.lineWidth = 26;
    g.stroke();
    g.restore();
    g.globalAlpha = 1;

    // runas marcando o círculo
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = '#8affd0';
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.08;
        const x = Math.cos(a) * ARENA_RAIO, y = Math.sin(a) * ARENA_RAIO;
        g.fillRect(x - 3, y - 3, 6, 6);
    }
    g.restore();
    g.globalAlpha = 1;
}

function desenharZonas(g) {
    for (const z of Game.zonas) {
        const t = clamp(z.vida / z.vidaMax * 2, 0, 1);
        const pulso = 0.8 + 0.2 * Math.sin(Game.tempo * 9 + z.x);
        desenharBrilho(g, z.x, z.y, z.raio * pulso, z.cor, 0.26 * t);
        // labaredas: pequenos focos de fogo dentro da poça
        g.globalAlpha = 0.5 * t;
        g.fillStyle = z.cor;
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + Game.tempo * 1.4 + z.x;
            const d = z.raio * (0.25 + 0.45 * hash2(Math.floor(z.x) + i, i));
            const alt = 5 + 5 * Math.sin(Game.tempo * 11 + i * 2);
            g.fillRect(z.x + Math.cos(a) * d - 3, z.y + Math.sin(a) * d * 0.6 - alt, 6, alt);
        }
        g.globalAlpha = 1;
    }
}

function desenharColetaveis(g, x0, y0, x1, y1) {
    for (const c of Game.coletaveis) {
        if (c.x < x0 || c.x > x1 || c.y < y0 || c.y > y1) continue;
        const spr = SPR[c.sprite];
        if (!spr) continue;
        const bob = Math.sin(c.t * 3.5) * 3;
        if (c.tipo === 'gema') desenharBrilho(g, c.x, c.y + bob, 16, 'rgba(140,200,255,0.5)', 0.5);
        if (c.tipo === 'bau') desenharBrilho(g, c.x, c.y + bob, 30, 'rgba(255,210,120,0.6)', 0.6);
        if (c.tipo === 'ima') desenharBrilho(g, c.x, c.y + bob, 28, 'rgba(255,120,120,0.7)', 0.7);
        if (c.tipo === 'trovao') desenharBrilho(g, c.x, c.y + bob, 28, 'rgba(255,230,140,0.75)', 0.75);
        g.drawImage(spr.dir, Math.round(c.x - spr.w / 2), Math.round(c.y - spr.h / 2 + bob));
    }
}

function desenharInimigo(g, e) {
    const spr = SPR[e.sprite];
    if (!spr) return;
    const w = spr.w * e.escala, h = spr.h * e.escala;
    const bob = Math.sin(Game.tempo * 8 + e.id) * (e.ia === 'ondulado' || e.ia === 'fantasma' ? 4 : 2);
    const px = Math.round(e.x - w / 2);
    const py = Math.round(e.y - h + bob);

    desenharSombra(g, e.x, e.y, w * 0.32, h * 0.11, 0.3);

    if (e.elite) desenharBrilho(g, e.x, e.y - h * 0.4, w * 0.9, 'rgba(255,120,60,0.45)', 0.55);
    if (e.chefe) desenharBrilho(g, e.x, e.y - h * 0.4, w * 1.0,
        e.ia === 'ceifador' ? 'rgba(90,255,200,0.34)' : 'rgba(255,60,60,0.4)', 0.6);

    g.globalAlpha = e.ia === 'fantasma' ? 0.75 : 1;
    const img = e.flash > 0
        ? (e.olhar >= 0 ? spr.flash : spr.flashEsq)
        : (e.olhar >= 0 ? spr.dir : spr.esq);
    if (e.escala === 1) g.drawImage(img, px, py);      // sem redimensionar: bem mais rápido
    else g.drawImage(img, px, py, w, h);
    g.globalAlpha = 1;

    // congelado pelo Sopro Gélido
    if (e.lentidao > 0) desenharBrilho(g, e.x, e.y - h * 0.4, w * 0.75, 'rgba(150,225,255,0.55)', 0.55);

    // a foice de Mordrek
    if (e.ia === 'ceifador') desenharFoice(g, e, w, h, bob);

    // barra de vida dos grandões
    if ((e.elite || e.chefe) && e.vida < e.vidaMax) {
        const bw = w * 0.9, bh = 4;
        g.fillStyle = '#000a'; g.fillRect(e.x - bw / 2, py - 8, bw, bh);
        g.fillStyle = e.chefe ? '#e04a4a' : '#ff9b3a';
        g.fillRect(e.x - bw / 2, py - 8, bw * clamp(e.vida / e.vidaMax, 0, 1), bh);
    }
}

/** A foice do Ceifador: fica balançando de leve e gira no golpe. */
function desenharFoice(g, e, w, h, bob) {
    const giro = e.foice > 0
        ? (1 - e.foice / 0.9) * 3.0 - 0.9          // varre durante a ceifada
        : Math.sin(Game.tempo * 1.1 + e.id) * 0.12;
    const r = e.r;
    g.save();
    g.translate(e.x + r * 1.05 * e.olhar, e.y - r * 0.3 + bob);
    g.rotate(giro * e.olhar);
    g.scale(e.olhar, 1);

    // cabo
    g.strokeStyle = '#1d1526';
    g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, r * 0.8); g.lineTo(0, -r * 1.5); g.stroke();

    // lâmina curva, voltada para fora
    g.beginPath();
    g.moveTo(0, -r * 1.5);
    g.quadraticCurveTo(r * 0.9, -r * 1.75, r * 1.0, -r * 0.95);
    g.strokeStyle = '#cfe8ff'; g.lineWidth = 7; g.stroke();
    g.strokeStyle = '#8affd0'; g.lineWidth = 3; g.stroke();
    g.restore();
    g.globalAlpha = 1;
}

function desenharJogador(g) {
    const p = Game.jogador;
    const spr = SPR[p.sprite];
    const bob = Math.sin(p.passo * 2) * 2 * p.andando;
    const inclina = Math.sin(p.passo) * 0.06 * p.andando;
    const px = p.x, py = p.y - spr.h + bob;

    // um brilho discreto embaixo do herói: no meio da horda,
    // sem isso é fácil perder de vista quem é você
    desenharBrilho(g, p.x, p.y - 4, 30, 'rgba(255,228,150,0.34)', 0.55);
    desenharAuraPoder(g);
    desenharSombra(g, p.x, p.y, spr.w * 0.33, spr.h * 0.11, 0.35);

    g.save();
    g.translate(px, p.y);
    g.rotate(inclina);
    g.translate(-px, -p.y);
    if (p.invuln > 0 && Math.floor(Game.tempo * 20) % 2 === 0) g.globalAlpha = 0.45;
    g.drawImage(p.olhar >= 0 ? spr.dir : spr.esq, Math.round(px - spr.w / 2), Math.round(py));
    g.globalAlpha = 1;
    g.restore();
}

function desenharAreas(g) {
    for (const a of Game.areas) {
        const prog = 1 - a.vida / a.vidaMax;
        if (a.tipo === 'arco') desenharArco(g, a.x, a.y, a.raio, a.ang, a.abertura, prog, a.cor);
        else desenharBrilho(g, a.x, a.y, a.raio, a.cor, (1 - prog) * 0.4);
    }
}

function desenharProjeteis(g) {
    for (const b of Game.projeteis) {
        if (b.atraso > 0) continue;        // ainda não saiu da mão
        g.save();
        g.translate(b.x, b.y);
        switch (b.tipo) {
            case 'flecha': {
                g.rotate(Math.atan2(b.vy, b.vx));
                g.fillStyle = b.cor;
                g.fillRect(-10, -2, 20, 4);
                g.fillStyle = '#8a7a55';
                g.fillRect(-12, -3, 5, 6);
                break;
            }
            case 'faca': {
                g.rotate(Math.atan2(b.vy, b.vx));
                g.fillStyle = b.cor;
                g.fillRect(-7, -1.5, 14, 3);
                break;
            }
            case 'machado': {
                g.rotate(b.rot);
                g.fillStyle = '#6b4a28'; g.fillRect(-2, -12, 4, 24);
                g.fillStyle = b.cor;
                g.beginPath();
                g.moveTo(-2, -12); g.lineTo(-14, -6); g.lineTo(-14, 4); g.lineTo(-2, 8);
                g.lineTo(2, 8); g.lineTo(14, 4); g.lineTo(14, -6); g.lineTo(2, -12);
                g.closePath(); g.fill();
                break;
            }
            case 'martelo': {
                g.rotate(b.rot);
                g.fillStyle = '#6b4a28'; g.fillRect(-2.5, -6, 5, 22);
                g.fillStyle = b.cor; g.fillRect(-13, -14, 26, 14);
                g.strokeStyle = '#8a6a20'; g.lineWidth = 2; g.strokeRect(-13, -14, 26, 14);
                break;
            }
            case 'runa': {
                desenharBrilho(g, 0, 0, b.raio * 2.4, 'rgba(176,123,255,0.8)', 0.8);
                g.rotate(Game.tempo * 3);
                g.fillStyle = b.cor;
                g.fillRect(-b.raio * 0.55, -b.raio * 0.55, b.raio * 1.1, b.raio * 1.1);
                g.strokeStyle = '#efe4ff'; g.lineWidth = 2;
                g.strokeRect(-b.raio * 0.55, -b.raio * 0.55, b.raio * 1.1, b.raio * 1.1);
                break;
            }
            case 'bola':
            default: {
                desenharBrilho(g, 0, 0, b.raio * 2.6, 'rgba(255,150,60,0.75)', 0.75);
                g.fillStyle = b.cor;
                g.beginPath(); g.arc(0, 0, b.raio, 0, TAU); g.fill();
                g.fillStyle = '#ffe9a8';
                g.beginPath(); g.arc(0, 0, b.raio * 0.45, 0, TAU); g.fill();
                break;
            }
        }
        g.restore();
    }

    for (const b of Game.projInimigos) {
        desenharBrilho(g, b.x, b.y, b.raio * 3, 'rgba(255,80,80,0.55)', 0.6);
        g.fillStyle = b.cor;
        g.beginPath(); g.arc(b.x, b.y, b.raio, 0, TAU); g.fill();
    }
}

function desenharEfeitos(g) {
    for (const f of Game.efeitos) {
        const t = 1 - f.vida / f.vidaMax;
        switch (f.tipo) {
            case 'particula':
                g.globalAlpha = 1 - t;
                g.fillStyle = f.cor;
                g.fillRect(f.x - f.raio / 2, f.y - f.raio / 2, f.raio, f.raio);
                g.globalAlpha = 1;
                break;
            case 'aneis':
                g.globalAlpha = (1 - t) * 0.8;
                g.strokeStyle = f.cor; g.lineWidth = 4;
                g.beginPath(); g.arc(f.x, f.y, f.raio * (0.6 + t * 0.5), 0, TAU); g.stroke();
                g.globalAlpha = 1;
                break;
            case 'explosao':
                desenharBrilho(g, f.x, f.y, f.raio * (0.5 + t), f.cor, (1 - t) * 0.85);
                g.globalAlpha = (1 - t) * 0.9;
                g.strokeStyle = '#fff'; g.lineWidth = 3;
                g.beginPath(); g.arc(f.x, f.y, f.raio * (0.4 + t * 0.8), 0, TAU); g.stroke();
                g.globalAlpha = 1;
                break;
            case 'raio':
                desenharRaio(g, f.x, f.y, 420, f.semente, 1 - t);
                desenharBrilho(g, f.x, f.y, f.raio * 1.4, 'rgba(200,230,255,0.8)', 1 - t);
                break;
            case 'meteoro': {
                const alt = 460 * (1 - t);
                g.globalAlpha = 0.9;
                g.fillStyle = '#ff8b3a';
                g.beginPath(); g.arc(f.x + alt * 0.3, f.y - alt, 12, 0, TAU); g.fill();
                desenharBrilho(g, f.x + alt * 0.3, f.y - alt, 34, 'rgba(255,140,60,0.8)', 0.8);
                g.globalAlpha = 0.5;
                g.strokeStyle = '#ff5a2a'; g.lineWidth = 3;
                g.beginPath(); g.ellipse(f.x, f.y, f.raio * 0.9, f.raio * 0.55, 0, 0, TAU); g.stroke();
                g.globalAlpha = 1;
                break;
            }
            case 'aviso':
                g.globalAlpha = 0.35 + 0.3 * Math.sin(Game.tempo * 22);
                g.strokeStyle = f.cor; g.lineWidth = 4;
                g.beginPath(); g.ellipse(f.x, f.y, f.raio, f.raio * 0.62, 0, 0, TAU); g.stroke();
                g.globalAlpha = 1;
                break;
            case 'avisoArco': {
                g.save();
                g.globalAlpha = 0.22 + 0.22 * Math.sin(Game.tempo * 22);
                g.fillStyle = f.cor;
                g.beginPath();
                g.moveTo(f.x, f.y);
                g.arc(f.x, f.y, f.raio, f.ang - f.abertura / 2, f.ang + f.abertura / 2);
                g.closePath(); g.fill();
                g.globalAlpha = 0.5;
                g.strokeStyle = f.cor; g.lineWidth = 3; g.stroke();
                g.restore();
                g.globalAlpha = 1;
                break;
            }
            case 'golpeArco':
                desenharArco(g, f.x, f.y, f.raio, f.ang, f.abertura, t, f.cor);
                break;
            case 'faisca':
                g.globalAlpha = 1 - t;
                g.fillStyle = f.cor;
                g.beginPath(); g.arc(f.x, f.y - 20, f.raio * (1 - t), 0, TAU); g.fill();
                g.globalAlpha = 1;
                break;
        }
    }
}

function desenharTextos(g) {
    g.textAlign = 'center';
    for (const t of Game.textos) {
        const a = clamp(t.vida / t.vidaMax * 1.6, 0, 1);
        g.globalAlpha = a;
        g.font = 'bold ' + t.tam + 'px "Trebuchet MS", system-ui, sans-serif';
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.85)';
        g.strokeText(t.txt, t.x, t.y);
        g.fillStyle = t.cor;
        g.fillText(t.txt, t.x, t.y);
    }
    g.globalAlpha = 1;
    g.textAlign = 'left';
}

let _vinheta = null, _vinhetaTam = '';
function desenharVinheta(g) {
    const chave = Game.w + 'x' + Game.h;
    if (chave !== _vinhetaTam) {
        // desenha a vinheta uma única vez numa imagem: repetir o gradiente
        // a cada quadro custa caro
        _vinhetaTam = chave;
        _vinheta = novoCanvas(Game.w, Game.h);
        const vg = _vinheta.getContext('2d');
        const grad = vg.createRadialGradient(Game.w / 2, Game.h / 2, Math.min(Game.w, Game.h) * 0.35,
            Game.w / 2, Game.h / 2, Math.max(Game.w, Game.h) * 0.75);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.55)');
        vg.fillStyle = grad;
        vg.fillRect(0, 0, Game.w, Game.h);
    }
    g.drawImage(_vinheta, 0, 0);
}

/** Borda vermelha pulsando quando a vida está acabando. */
let _vermelho = null, _vermelhoTam = '';
function desenharAlertaVida(g) {
    const p = Game.jogador;
    if (!p || p.morto) return;
    const fracao = p.vida / p.vidaMax;
    if (fracao > 0.3) return;

    const chave = Game.w + 'x' + Game.h;
    if (chave !== _vermelhoTam) {
        _vermelhoTam = chave;
        _vermelho = novoCanvas(Game.w, Game.h);
        const vg = _vermelho.getContext('2d');
        const grad = vg.createRadialGradient(Game.w / 2, Game.h / 2, Math.min(Game.w, Game.h) * 0.42,
            Game.w / 2, Game.h / 2, Math.max(Game.w, Game.h) * 0.68);
        grad.addColorStop(0, 'rgba(180,20,20,0)');
        grad.addColorStop(1, 'rgba(180,20,20,1)');
        vg.fillStyle = grad;
        vg.fillRect(0, 0, Game.w, Game.h);
    }
    const perigo = (0.3 - fracao) / 0.3;
    const pulso = 0.5 + 0.5 * Math.sin(Game.tempo * 7);
    g.globalAlpha = clamp((0.14 + 0.26 * perigo) * (0.55 + 0.45 * pulso), 0, 0.5);
    g.drawImage(_vermelho, 0, 0);
    g.globalAlpha = 1;
}

/** Seta na borda da tela apontando para o chefe quando ele está fora de vista. */
function desenharSetaChefe(g) {
    const c = Game.chefeAtivo;
    if (!c || c.morto) return;
    const margem = 46;
    const sx = (c.x - Game.camX) * Game.escala + Game.w / 2;
    const sy = (c.y - Game.camY) * Game.escala + Game.h / 2;
    if (sx > margem && sx < Game.w - margem && sy > margem && sy < Game.h - margem) return;

    const ang = Math.atan2(c.y - Game.camY, c.x - Game.camX);
    const cos = Math.cos(ang), sen = Math.sin(ang);
    const limite = Math.min(
        (Game.w / 2 - margem) / Math.max(Math.abs(cos), 0.0001),
        (Game.h / 2 - margem) / Math.max(Math.abs(sen), 0.0001)
    );
    const px = Game.w / 2 + cos * limite;
    const py = Game.h / 2 + sen * limite;
    const pulso = 0.6 + 0.4 * Math.sin(Game.tempo * 6);

    g.save();
    g.translate(px, py);
    g.rotate(ang);
    g.globalAlpha = 0.55 + 0.35 * pulso;
    g.fillStyle = '#e0453a';
    g.beginPath();
    g.moveTo(16, 0); g.lineTo(-10, -11); g.lineTo(-5, 0); g.lineTo(-10, 11);
    g.closePath(); g.fill();
    g.strokeStyle = '#ffd6d6'; g.lineWidth = 2; g.stroke();
    g.restore();
    g.globalAlpha = 1;
}

function desenharJoystick(g) {
    const j = Game.joystick;
    g.globalAlpha = 0.28;
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 3;
    g.beginPath(); g.arc(j.bx, j.by, 62, 0, TAU); g.stroke();
    let dx = j.x - j.bx, dy = j.y - j.by;
    const m = Math.hypot(dx, dy);
    if (m > 62) { dx = dx / m * 62; dy = dy / m * 62; }
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.arc(j.bx + dx, j.by + dy, 26, 0, TAU); g.fill();
    g.globalAlpha = 1;
}

/** Fundo animado das telas de menu. */
function desenharFundoMenu(g) {
    const t = performance.now() / 1000;
    g.save();
    g.fillStyle = '#0f0d16';
    g.fillRect(0, 0, Game.w, Game.h);
    for (let i = 0; i < 60; i++) {
        const x = (hash2(i, 1) * Game.w + t * (8 + hash2(i, 2) * 22)) % (Game.w + 60) - 30;
        const y = (hash2(i, 3) * Game.h + Math.sin(t * 0.5 + i) * 22);
        g.globalAlpha = 0.10 + hash2(i, 4) * 0.16;
        g.fillStyle = '#c9a84a';
        g.fillRect(x, y, 3, 3);
    }
    g.globalAlpha = 1;
    g.restore();
}

/* =========================================================
   HUD
   ========================================================= */
function atualizarHUD() {
    const p = Game.jogador;
    if (!p) return;

    document.getElementById('tempo').textContent = formatTime(Game.tempo);
    document.getElementById('abates').textContent = formatNum(Game.abates);
    document.getElementById('ouro-hud').textContent = formatNum(Game.ouro);
    document.getElementById('nivel-num').textContent = p.nivel;

    const barraVida = document.getElementById('vida-preenche');
    barraVida.style.width = clamp(p.vida / p.vidaMax, 0, 1) * 100 + '%';
    document.getElementById('vida-texto').textContent = Math.max(0, Math.ceil(p.vida)) + ' / ' + Math.round(p.vidaMax);

    document.getElementById('xp-preenche').style.width = clamp(p.xp / p.xpProx, 0, 1) * 100 + '%';

    if (Game.chefeAtivo) {
        document.getElementById('chefe-preenche').style.width =
            clamp(Game.chefeAtivo.vida / Game.chefeAtivo.vidaMax, 0, 1) * 100 + '%';
    }

    if (Game.hudSujo) {
        Game.hudSujo = false;
        const cx = document.getElementById('itens-hud');
        cx.innerHTML = '';
        for (const a of p.armas) {
            const def = ARMAS[a.id];
            cx.appendChild(iconeItem(def.icone, a.nivel, def.max, def.evoluida));
        }
        for (const id in p.passivos) {
            const def = PASSIVOS[id];
            cx.appendChild(iconeItem(def.icone, p.passivos[id], def.max, false, true));
        }
    }
}

function iconeItem(icone, nivel, max, evo, passivo) {
    const d = document.createElement('div');
    d.className = 'item-hud' + (evo ? ' evoluido' : '') + (passivo ? ' passivo' : '');
    d.innerHTML = '<span class="ico">' + icone + '</span><span class="niv">' +
        (nivel >= max ? 'MAX' : nivel) + '</span>';
    return d;
}

function mostrarAviso(texto, dur) {
    const el = document.getElementById('aviso');
    el.textContent = texto;
    el.classList.remove('escondido');
    el.classList.remove('anima');
    void el.offsetWidth;
    el.classList.add('anima');
    clearTimeout(mostrarAviso.t);
    mostrarAviso.t = setTimeout(() => el.classList.add('escondido'), (dur || 2) * 1000);
}

/* =========================================================
   TELAS / MENUS
   ========================================================= */
function mostrarTela(id) {
    document.querySelectorAll('.tela-ui').forEach(t => t.classList.add('escondido'));
    if (id) document.getElementById(id).classList.remove('escondido');
}

function configurarMenus() {
    const clique = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => { Som.iniciar(); Som.efeito('ui'); fn(); });
    };

    clique('btn-jogar', () => { montarSelecaoHerois(); mostrarTela('tela-selecao'); });
    clique('btn-loja', () => { montarLoja(); mostrarTela('tela-loja'); });
    clique('btn-ajuda', () => mostrarTela('tela-ajuda'));
    clique('btn-voltar-selecao', () => { atualizarMenuPrincipal(); mostrarTela('tela-menu'); });
    clique('btn-voltar-loja', () => { atualizarMenuPrincipal(); mostrarTela('tela-menu'); });
    clique('btn-voltar-ajuda', () => mostrarTela('tela-menu'));
    clique('btn-continuar', () => alternarPausa());
    clique('btn-sair', () => voltarAoMenu());
    clique('btn-reiniciar', () => iniciarPartida(Game.ultimoHeroi, Game.dificuldade));
    clique('btn-menu-fim', () => voltarAoMenu());
    clique('btn-menu-vitoria', () => voltarAoMenu());
    clique('btn-reiniciar-vitoria', () => iniciarPartida(Game.ultimoHeroi, Game.dificuldade));
    clique('btn-purgatorio', () => entrarNoPurgatorio());
    clique('btn-reroll', () => rerolarCartas());
    clique('btn-recusar', () => recusarPacto());
    clique('btn-infinito', () => continuarInfinito());
    clique('btn-menu-valhalla', () => voltarAoMenu());
    clique('btn-reiniciar-valhalla', () => iniciarPartida(Game.ultimoHeroi, Game.dificuldade));
    clique('btn-menu-helheim', () => voltarAoMenu());
    clique('btn-reiniciar-helheim', () => iniciarPartida(Game.ultimoHeroi, Game.dificuldade));

    document.querySelectorAll('.btn-dificuldade').forEach(b => {
        b.addEventListener('click', () => {
            Som.efeito('ui');
            document.querySelectorAll('.btn-dificuldade').forEach(o => o.classList.remove('ativo'));
            b.classList.add('ativo');
            Game.dificuldade = b.dataset.dif;
        });
    });

    const botoesSom = ['btn-som', 'btn-som2'].map(i => document.getElementById(i)).filter(Boolean);
    const botoesMusica = ['btn-musica', 'btn-musica2'].map(i => document.getElementById(i)).filter(Boolean);
    const sincronizarAudio = () => {
        botoesSom.forEach(b => b.textContent = '🔊 Efeitos: ' + (Som.ligado ? 'ligado' : 'desligado'));
        botoesMusica.forEach(b => b.textContent = '🎵 Música: ' + (Som.musicaLigada ? 'ligada' : 'desligada'));
    };
    botoesSom.forEach(b => b.addEventListener('click', () => {
        Som.definirSom(!Som.ligado);
        Save.data.som = Som.ligado; Save.save();
        sincronizarAudio(); Som.efeito('ui');
    }));
    botoesMusica.forEach(b => b.addEventListener('click', () => {
        Som.iniciar();
        Som.definirMusica(!Som.musicaLigada);
        Save.data.musica = Som.musicaLigada; Save.save();
        sincronizarAudio();
    }));
    sincronizarAudio();

    // botões que ficam sobre o jogo
    const pausaBtn = document.getElementById('btn-pausa');
    if (pausaBtn) pausaBtn.addEventListener('click', () => { Som.efeito('ui'); alternarPausa(); });
    document.querySelectorAll('.btn-tela-cheia').forEach(b => {
        b.addEventListener('click', () => { Som.efeito('ui'); alternarTelaCheia(); });
    });

    // apagar progresso pede confirmação no próprio botão (dois toques)
    const resetBtn = document.getElementById('btn-apagar');
    if (resetBtn) {
        const textoOriginal = resetBtn.textContent;
        let armado = false, tempoArmado = null;
        const desarmar = () => { armado = false; resetBtn.textContent = textoOriginal; resetBtn.classList.remove('armado'); };
        resetBtn.addEventListener('click', () => {
            clearTimeout(tempoArmado);
            if (!armado) {
                armado = true;
                resetBtn.textContent = 'Tem certeza? Toque de novo';
                resetBtn.classList.add('armado');
                tempoArmado = setTimeout(desarmar, 4000);
                Som.efeito('erro');
                return;
            }
            desarmar();
            Save.reset();
            montarLoja(); atualizarMenuPrincipal(); montarSelecaoHerois();
            Som.efeito('compra');
        });
    }
}

/** Tela cheia: funciona no computador e na maioria dos celulares. */
function alternarTelaCheia() {
    try {
        const el = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
            if (!pedir) return;
            const r = pedir.call(el);
            if (r && r.catch) r.catch(() => {});
        } else {
            const sair = document.exitFullscreen || document.webkitExitFullscreen;
            if (!sair) return;
            const r = sair.call(document);
            if (r && r.catch) r.catch(() => {});
        }
    } catch (e) {
        // alguns navegadores (e telas embutidas) não permitem - segue o jogo
    }
}

function atualizarMenuPrincipal() {
    document.getElementById('ouro-menu').textContent = formatNum(Save.data.ouro);
    document.getElementById('recorde-tempo').textContent = formatTime(Save.data.melhorTempo || 0);
    document.getElementById('recorde-abates').textContent = formatNum(Save.data.melhorAbates || 0);
    document.getElementById('recorde-vitorias').textContent = Save.data.vitorias || 0;
    document.getElementById('recorde-valhalla').textContent = Save.data.valhalla || 0;
    document.getElementById('recorde-infinito').textContent = formatTime(Save.data.melhorInfinito || 0);
}

/* ----------------------- seleção de herói ----------------------- */
function montarSelecaoHerois() {
    const cx = document.getElementById('lista-herois');
    cx.innerHTML = '';
    document.getElementById('ouro-selecao').textContent = formatNum(Save.data.ouro);

    for (const h of HEROIS) {
        const bloqueado = !Save.data.desbloqueados.includes(h.id);
        const card = document.createElement('button');
        card.className = 'card-heroi' + (bloqueado ? ' bloqueado' : '');
        card.innerHTML = `
            <div class="heroi-icone">${bloqueado ? '🔒' : h.icone}</div>
            <div class="heroi-nome">${bloqueado && h.segredo ? '???' : h.nome}</div>
            <div class="heroi-desc">${bloqueado && h.segredo ? 'Um herói ainda por merecer.' : h.desc}</div>
            <div class="heroi-detalhe">${h.detalhe}</div>
            <div class="heroi-arma">Arma inicial: <b>${ARMAS[h.arma].nome}</b></div>
            ${h.dica && !(bloqueado && h.segredo) ? `<div class="heroi-dica">💡 ${h.dica}</div>` : ''}
            ${PODERES[h.id] && !(bloqueado && h.segredo) ? `<div class="heroi-poder">
                <div class="poder-titulo">${PODERES[h.id].icone} ${PODERES[h.id].nome}</div>
                <div class="poder-desc">${PODERES[h.id].desc}</div>
            </div>` : ''}
            ${bloqueado ? (h.segredo
                ? `<div class="heroi-preco segredo">🔒 ${h.segredo}</div>`
                : `<div class="heroi-preco">Desbloquear por ${h.preco} 🪙</div>`) : ''}
        `;
        card.addEventListener('click', () => {
            Som.iniciar();
            if (bloqueado && h.segredo) {
                Som.efeito('erro');
                mostrarAviso(h.segredo, 2.2);
                return;
            }
            if (bloqueado) {
                if (Save.data.ouro >= h.preco) {
                    Save.data.ouro -= h.preco;
                    Save.data.desbloqueados.push(h.id);
                    Save.save();
                    Som.efeito('compra');
                    montarSelecaoHerois();
                } else {
                    Som.efeito('erro');
                    mostrarAviso('Ouro insuficiente!', 1.5);
                }
                return;
            }
            Som.efeito('ui');
            Game.ultimoHeroi = h.id;
            iniciarPartida(h.id, Game.dificuldade);
        });
        cx.appendChild(card);
    }

    document.querySelectorAll('.btn-dificuldade').forEach(b => {
        b.classList.toggle('ativo', b.dataset.dif === Game.dificuldade);
    });
}

/* ----------------------- loja ----------------------- */
function montarLoja() {
    const cx = document.getElementById('lista-loja');
    cx.innerHTML = '';
    document.getElementById('ouro-loja').textContent = formatNum(Save.data.ouro);

    for (const item of LOJA) {
        const nivel = Save.nivelMelhoria(item.id);
        const maximo = nivel >= item.max;
        const custo = item.custo(nivel);
        const pode = !maximo && Save.data.ouro >= custo;

        const b = document.createElement('button');
        b.className = 'card-loja' + (maximo ? ' maximo' : '') + (pode ? '' : ' sem-ouro');
        b.innerHTML = `
            <div class="loja-icone">${item.icone}</div>
            <div class="loja-info">
                <div class="loja-nome">${item.nome} <span class="loja-nivel">${nivel}/${item.max}</span></div>
                <div class="loja-desc">${item.desc}</div>
            </div>
            <div class="loja-custo">${maximo ? 'MÁX' : custo + ' 🪙'}</div>
        `;
        b.addEventListener('click', () => {
            Som.iniciar();
            if (maximo) return;
            if (Save.data.ouro < custo) { Som.efeito('erro'); return; }
            Save.data.ouro -= custo;
            Save.data.melhorias[item.id] = nivel + 1;
            Save.save();
            Som.efeito('compra');
            montarLoja();
        });
        cx.appendChild(b);
    }
}

/* ----------------------- subir de nível ----------------------- */
/** Qual item essa arma precisa para evoluir (para mostrar na carta). */
function dicaDaArma(armaId) {
    const def = ARMAS[armaId];
    if (!def || !def.evolucao) return null;
    const passivo = PASSIVOS[def.evolucao.passivo];
    return {
        texto: passivo.icone + ' ' + passivo.nome,
        evo: ARMAS[def.evolucao.arma].nome,
        tem: (Game.jogador.passivos[def.evolucao.passivo] || 0) >= 1
    };
}

/** Quais armas suas esse item faz evoluir (para mostrar na carta do item). */
function dicaDoItem(passivoId) {
    const p = Game.jogador;
    const armas = p.armas
        .map(a => ARMAS[a.id])
        .filter(d => d && d.evolucao && d.evolucao.passivo === passivoId);
    if (!armas.length) return null;
    return {
        texto: armas.map(d => d.icone + ' ' + d.nome).join(' e '),
        evo: armas.map(d => ARMAS[d.evolucao.arma].nome).join(' / '),
        tem: true
    };
}

function gerarOpcoes(qtd) {
    const p = Game.jogador;
    const opcoes = [];

    /** Já tenho a forma evoluída dessa arma na mochila? */
    const jaEvoluida = id => {
        const def = ARMAS[id];
        return !!(def && def.evolucao && p.armas.some(a => a.id === def.evolucao.arma));
    };

    // evoluções têm prioridade
    for (const arma of p.armas) {
        const def = ARMAS[arma.id];
        if (def.evolucao && arma.nivel >= def.max && !jaEvoluida(arma.id)) {
            const pas = def.evolucao.passivo;
            if ((p.passivos[pas] || 0) >= 1) {        // basta ter o item, em qualquer nível
                const evo = ARMAS[def.evolucao.arma];
                opcoes.push({
                    tipo: 'evolucao', id: def.evolucao.arma, de: arma.id,
                    titulo: evo.nome, icone: evo.icone,
                    sub: 'EVOLUÇÃO', desc: evo.desc, evo: true
                });
            }
        }
    }

    const pool = [];
    for (const arma of p.armas) {
        const def = ARMAS[arma.id];
        if (arma.nivel < def.max) {
            pool.push({
                tipo: 'arma', id: arma.id, titulo: def.nome, icone: def.icone,
                sub: 'Nível ' + (arma.nivel + 1), desc: def.proximo(arma.nivel),
                dica: dicaDaArma(arma.id)
            });
        }
    }
    for (const id in p.passivos) {
        const def = PASSIVOS[id];
        if (p.passivos[id] < def.max) {
            pool.push({
                tipo: 'passivo', id, titulo: def.nome, icone: def.icone,
                sub: 'Nível ' + (p.passivos[id] + 1), desc: def.porNivel,
                dica: dicaDoItem(id)
            });
        }
    }
    if (p.armas.length < 6) {
        for (const id in ARMAS) {
            const def = ARMAS[id];
            // nem a arma repetida, nem a arma cuja evolução você já carrega
            if (def.oculta || p.armas.find(a => a.id === id) || jaEvoluida(id)) continue;
            pool.push({
                tipo: 'novaArma', id, titulo: def.nome, icone: def.icone,
                sub: 'NOVA ARMA', desc: def.desc, dica: dicaDaArma(id)
            });
        }
    }
    if (Object.keys(p.passivos).length < 6) {
        for (const id in PASSIVOS) {
            if (p.passivos[id]) continue;
            const def = PASSIVOS[id];
            pool.push({
                tipo: 'novoPassivo', id, titulo: def.nome, icone: def.icone,
                sub: 'NOVO ITEM', desc: def.desc, dica: dicaDoItem(id)
            });
        }
    }

    for (const o of shuffled(pool)) {
        if (opcoes.length >= qtd) break;
        opcoes.push(o);
    }

    // quando não há mais nada para melhorar, o nível ainda vale a pena
    while (opcoes.length < qtd) {
        opcoes.push({
            tipo: 'bonus', id: 'cura', titulo: 'Bênção Antiga', icone: '💖',
            sub: 'RECOMPENSA', desc: 'Cura total, +6% de dano e 80 de ouro'
        });
        break;
    }
    return opcoes;
}

function abrirTelaNivel() {
    Game.estado = 'nivel';
    Som.efeito('nivel');
    const qtd = 3 + (Math.random() < Game.jogador.sorte * 0.6 ? 1 : 0);
    const opcoes = gerarOpcoes(qtd);
    const cx = document.getElementById('lista-nivel');
    cx.innerHTML = '';
    document.getElementById('nivel-titulo').textContent = 'NÍVEL ' + Game.jogador.nivel;

    for (const o of opcoes) {
        const b = document.createElement('button');
        b.className = 'card-nivel' + (o.evo ? ' evolucao' : '');
        b.innerHTML = `
            <div class="nivel-icone">${o.icone}</div>
            <div class="nivel-sub">${o.sub}</div>
            <div class="nivel-nome">${o.titulo}</div>
            <div class="nivel-desc">${o.desc}</div>
            ${o.dica ? `<div class="nivel-combina${o.dica.tem ? ' pronto' : ''}">
                <span class="combina-rotulo">${o.dica.tem ? '✓ combina com' : 'combina com'}</span>
                <span class="combina-item">${o.dica.texto}</span>
                <span class="combina-vira">${o.dica.evo}</span>
            </div>` : ''}
        `;
        b.addEventListener('click', () => {
            Som.efeito('ui');
            aplicarOpcao(o);
            fecharTelaNivel();
        });
        cx.appendChild(b);
    }

    const troca = document.getElementById('btn-reroll');
    if (troca) {
        const sobrando = Game.jogador.rerolagens || 0;
        troca.classList.toggle('escondido', sobrando <= 0);
        troca.textContent = '🔄 Trocar as cartas (' + sobrando + ')';
    }
    mostrarTela('tela-nivel');
}

/** Troca as cartas oferecidas, gastando uma rerrolagem. */
function rerolarCartas() {
    const p = Game.jogador;
    if (!p || p.rerolagens <= 0 || Game.estado !== 'nivel') return;
    p.rerolagens--;
    abrirTelaNivel();
}

/* =========================================================
   MODO INFINITO (Ragnarök)
   Depois de derrotar o Rei Vampiro, quem quiser continua:
   a dificuldade não para mais de subir.
   ========================================================= */
function continuarInfinito() {
    if (!Game.jogador) return;
    Game.infinito = true;
    Game.proximoChefeInfinito = Game.tempo + 90;
    Game.jogador.vida = Game.jogador.vidaMax;
    Game.jogador.invuln = 2;
    Game.estado = 'jogando';
    mostrarTela(null);
    document.getElementById('hud').classList.remove('escondido');
    document.getElementById('caixa-tempo').classList.add('infinito');
    Game.ultimoQuadro = performance.now();
    Som.iniciar();
    Som.tocarMusica();
    mostrarAviso('RAGNARÖK — aguente o quanto puder!', 3);
    Game.tremor = 12;
}

/* =========================================================
   RELATÓRIO DE FIM DE PARTIDA
   Mostra de onde veio o dano, para dar para entender o que
   funcionou na build.
   ========================================================= */
function nomeDaFonte(chave) {
    if (ARMAS[chave]) return { nome: ARMAS[chave].nome, icone: ARMAS[chave].icone };
    if (chave === 'trovao') return { nome: 'Ira Divina', icone: '⚡' };
    return { nome: chave, icone: '•' };
}

function montarRelatorio(id, mostrarMorte) {
    const cx = document.getElementById(id);
    if (!cx) return;

    const linhas = Object.keys(Game.danoPorArma)
        .map(k => [k, Game.danoPorArma[k]])
        .filter(par => par[1] > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7);

    if (!linhas.length) { cx.innerHTML = ''; return; }

    const maior = linhas[0][1];
    let html = '<div class="rel-titulo">De onde veio o dano <span>' +
        formatNum(Game.danoTotal) + ' no total</span></div>';

    for (const [chave, valor] of linhas) {
        const info = nomeDaFonte(chave);
        const pct = Game.danoTotal > 0 ? Math.round(valor / Game.danoTotal * 100) : 0;
        html += '<div class="rel-linha">' +
            '<span class="rel-ico">' + info.icone + '</span>' +
            '<span class="rel-nome">' + info.nome + '</span>' +
            '<span class="rel-barra"><i style="width:' + Math.max(4, Math.round(valor / maior * 100)) + '%"></i></span>' +
            '<span class="rel-valor">' + pct + '%</span>' +
            '</div>';
    }

    if (mostrarMorte && Game.causaMorte) {
        html += '<div class="rel-morte">Derrubado por <b>' + Game.causaMorte + '</b></div>';
    }
    cx.innerHTML = html;
}

function fecharTelaNivel() {
    Game.filaNivel--;
    if (Game.filaNivel > 0) {
        abrirTelaNivel();
    } else {
        Game.filaNivel = 0;
        mostrarTela(null);
        Game.estado = 'jogando';
        Game.ultimoQuadro = performance.now();
    }
}

function aplicarOpcao(o) {
    const p = Game.jogador;
    switch (o.tipo) {
        case 'novaArma':
            darArma(o.id);
            break;
        case 'arma': {
            const arma = p.armas.find(a => a.id === o.id);
            if (arma) arma.nivel = Math.min(ARMAS[o.id].max, arma.nivel + 1);
            break;
        }
        case 'evolucao': {
            const idx = p.armas.findIndex(a => a.id === o.de);
            if (idx >= 0) p.armas[idx] = { id: o.id, nivel: 1, timer: 0 };
            Som.efeito('vitoria');
            mostrarAviso('EVOLUÇÃO: ' + ARMAS[o.id].nome, 2.4);
            break;
        }
        case 'novoPassivo':
        case 'passivo':
            p.passivos[o.id] = (p.passivos[o.id] || 0) + 1;
            aplicarPassivo(o.id);
            break;
        case 'bonus':
            curarJogador(p.vidaMax);
            p.danoMul += 0.06;
            Game.ouro += 80;
            break;
    }
    Game.hudSujo = true;
}

function aplicarPassivo(id) {
    const p = Game.jogador;
    switch (id) {
        case 'anel': p.danoMul += 0.12; break;
        case 'ampulheta': p.recargaMul = Math.max(0.35, p.recargaMul - 0.08); break;
        case 'botas': p.velocidade *= 1.08; break;
        case 'coracao': p.vidaMax += 20; curarJogador(20); break;
        case 'armadura': p.armadura += 2; break;
        case 'amuleto': p.imaRaio *= 1.3; break;
        case 'tomo': p.areaMul += 0.12; break;
        case 'trevo': p.sorte += 0.08; break;
        case 'relicario': p.regen += 0.5; break;
    }
}

/* ----------------------- pausa / fim ----------------------- */
function alternarPausa() {
    if (Game.estado === 'jogando') {
        Game.estado = 'pausa';
        esconderDica();
        mostrarTela('tela-pausa');
        montarResumoPausa();
    } else if (Game.estado === 'pausa') {
        Game.estado = 'jogando';
        mostrarTela(null);
        Game.ultimoQuadro = performance.now();
    }
}

function montarResumoPausa() {
    const p = Game.jogador;
    const cx = document.getElementById('resumo-pausa');
    let html = `<div class="linha-resumo"><span>Tempo</span><b>${formatTime(Game.tempo)}</b></div>
                <div class="linha-resumo"><span>Nível</span><b>${p.nivel}</b></div>
                <div class="linha-resumo"><span>Abates</span><b>${Game.abates}</b></div>
                <div class="linha-resumo"><span>Ouro</span><b>${Game.ouro}</b></div>
                <div class="linha-resumo"><span>Dano</span><b>${Math.round(p.danoMul * 100)}%</b></div>
                <div class="linha-resumo"><span>Armadura</span><b>${p.armadura}</b></div>`;
    cx.innerHTML = html;
}

function finalizarPartida() {
    Som.pararMusica();
    esconderDica();
    document.getElementById('hud').classList.add('escondido');
    document.getElementById('barra-chefe').classList.add('escondido');

    const aindaNaoGuardado = Game.ouro - (Game.ouroJaSalvo || 0);
    if (aindaNaoGuardado > 0) Save.data.ouro += aindaNaoGuardado;
    Game.ouroJaSalvo = Game.ouro;
    if (Game.tempo > (Save.data.melhorTempo || 0)) Save.data.melhorTempo = Game.tempo;
    if (Game.infinito && Game.tempo > (Save.data.melhorInfinito || 0)) Save.data.melhorInfinito = Game.tempo;
    if (Game.abates > (Save.data.melhorAbates || 0)) Save.data.melhorAbates = Game.abates;
    Save.save();
}

function perder() {
    if (Game.estado === 'fim') return;
    Game.estado = 'fim';
    finalizarPartida();
    Som.efeito('gameover');
    document.getElementById('fim-tempo').textContent = formatTime(Game.tempo);
    document.getElementById('fim-nivel').textContent = Game.jogador.nivel;
    document.getElementById('fim-abates').textContent = Game.abates;
    document.getElementById('fim-ouro').textContent = Game.ouro;
    document.getElementById('oferta-purgatorio').classList.toggle('escondido', Game.purgatorioUsado);
    montarRelatorio('rel-fim', true);
    mostrarTela('tela-fim');
}

function vencer() {
    if (Game.estado === 'vitoria') return;
    Game.estado = 'vitoria';
    Game.ouro += 500;
    Save.data.vitorias = (Save.data.vitorias || 0) + 1;
    finalizarPartida();
    Som.efeito('vitoria');
    document.getElementById('vit-tempo').textContent = formatTime(Game.tempo);
    document.getElementById('vit-nivel').textContent = Game.jogador.nivel;
    document.getElementById('vit-abates').textContent = Game.abates;
    document.getElementById('vit-ouro').textContent = Game.ouro;
    montarRelatorio('rel-vitoria', false);
    mostrarTela('tela-vitoria');
}

/* =========================================================
   VALHALLA E HELHEIM
   Os dois desfechos possíveis do Purgatório, cada um com
   sua animação antes da tela de resultado.
   ========================================================= */
function irParaValhalla() {
    if (Game.estado === 'animacao' || Game.estado === 'valhalla') return;
    Game.estado = 'animacao';
    prepararCena();
    Game.animacao = { tipo: 'valhalla', t: 0, dur: 4.6 };
    Som.pararMusica();
    Som.efeito('vitoria');
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => Som.tom(f, 0.7, 'triangle', 0.16, null, 0.55 + i * 0.24));
}

function irParaHelheim() {
    if (Game.estado === 'animacao' || Game.estado === 'helheim') return;
    Game.estado = 'animacao';
    prepararCena();
    Game.animacao = { tipo: 'helheim', t: 0, dur: 4.0 };
    Som.pararMusica();
    Som.efeito('gameover');
    [196, 174, 146, 110].forEach((f, i) => Som.tom(f, 0.9, 'sawtooth', 0.14, null, 0.5 + i * 0.4));
}

/** Tira a interface da frente para a animação ficar limpa. */
function prepararCena() {
    Game.jogador.oculto = true;
    Game.textos = [];
    Game.projInimigos = [];
    Game.areas = [];
    esconderDica();
    document.getElementById('hud').classList.add('escondido');
    document.getElementById('barra-chefe').classList.add('escondido');
    document.getElementById('flash-dano').classList.remove('ativo');
}

function atualizarAnimacao(dt) {
    const a = Game.animacao;
    if (!a) return;
    a.t += dt;
    if (a.t < a.dur) return;

    Game.animacao = null;
    Game.jogador.oculto = false;
    if (a.tipo === 'valhalla') concluirValhalla();
    else concluirHelheim();
}

function concluirValhalla() {
    Game.estado = 'valhalla';
    const bonus = 300 + Math.round(Game.ouro * 0.5);
    Game.ouro += bonus;
    Save.data.valhalla = (Save.data.valhalla || 0) + 1;

    // vencer Mordrek liberta a Valquíria
    const novaHeroina = !Save.data.desbloqueados.includes('valquiria');
    if (novaHeroina) Save.data.desbloqueados.push('valquiria');

    finalizarPartida();
    document.getElementById('val-tempo').textContent = formatTime(Game.tempo);
    document.getElementById('val-nivel').textContent = Game.jogador.nivel;
    document.getElementById('val-abates').textContent = Game.abates;
    document.getElementById('val-ouro').textContent = Game.ouro;
    document.getElementById('val-bonus').textContent = '+' + bonus;
    document.getElementById('val-desbloqueio').classList.toggle('escondido', !novaHeroina);
    montarRelatorio('rel-valhalla', false);
    mostrarTela('tela-valhalla');
}

function concluirHelheim() {
    Game.estado = 'helheim';
    Save.data.helheim = (Save.data.helheim || 0) + 1;
    finalizarPartida();
    document.getElementById('hel-tempo').textContent = formatTime(Game.tempo);
    document.getElementById('hel-nivel').textContent = Game.jogador.nivel;
    document.getElementById('hel-abates').textContent = Game.abates;
    document.getElementById('hel-ouro').textContent = Game.ouro;
    montarRelatorio('rel-helheim', true);
    mostrarTela('tela-helheim');
}

/** Desenha a subida a Valhalla ou a descida a Helheim. */
function desenharAnimacao(g) {
    const a = Game.animacao;
    if (!a) return;
    const p = Game.jogador;
    const spr = SPR[p.sprite];
    const cx = Game.w / 2, cy = Game.h / 2;
    const t = a.t;

    if (a.tipo === 'valhalla') {
        const subida = clamp((t - 1.2) / 1.8, 0, 1);
        const clarao = clamp((t - 3.0) / 1.6, 0, 1);
        const heroiY = cy - subida * (cy * 0.55);

        // escurece o campo de batalha
        g.globalAlpha = clamp(t / 1.2, 0, 1) * 0.72;
        g.fillStyle = '#1a1206';
        g.fillRect(0, 0, Game.w, Game.h);
        g.globalAlpha = 1;

        // raios girando
        g.save();
        g.translate(cx, heroiY);
        g.rotate(t * 0.5);
        g.globalAlpha = 0.24 + 0.12 * Math.sin(t * 5);
        g.fillStyle = '#ffe9a8';
        for (let i = 0; i < 12; i++) {
            g.rotate(TAU / 12);
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(Game.h * 1.2, -34);
            g.lineTo(Game.h * 1.2, 34);
            g.closePath(); g.fill();
        }
        g.restore();
        g.globalAlpha = 1;

        // coluna de luz
        const larguraFeixe = 90 + 50 * Math.sin(t * 3);
        const feixe = g.createLinearGradient(0, 0, 0, Game.h);
        feixe.addColorStop(0, 'rgba(255,233,168,0.75)');
        feixe.addColorStop(1, 'rgba(255,233,168,0)');
        g.globalAlpha = clamp(t / 0.8, 0, 1);
        g.fillStyle = feixe;
        g.fillRect(cx - larguraFeixe / 2, 0, larguraFeixe, Game.h);
        g.globalAlpha = 1;

        // fagulhas subindo
        for (let i = 0; i < 40; i++) {
            const fase = (t * 0.4 + hash2(i, 3)) % 1;
            const px = cx + (hash2(i, 1) - 0.5) * 320;
            const py = Game.h - fase * Game.h * 1.1;
            g.globalAlpha = (1 - fase) * 0.85;
            g.fillStyle = i % 3 === 0 ? '#fff6d8' : '#e0b04a';
            const s = 2 + hash2(i, 2) * 4;
            g.fillRect(px, py, s, s);
        }
        g.globalAlpha = 1;

        // o herói sobe
        if (spr) {
            desenharBrilho(g, cx, heroiY, 120 + 40 * subida, 'rgba(255,233,168,0.85)', 0.75);
            const esc = Game.escala * (1 + subida * 0.35);
            g.save();
            g.translate(cx, heroiY);
            g.scale(esc, esc);
            g.drawImage(spr.dir, -spr.w / 2, -spr.h);
            g.restore();
        }

        // clarão final + nome
        if (clarao > 0) {
            g.globalAlpha = clarao * 0.92;
            g.fillStyle = '#fff3d0';
            g.fillRect(0, 0, Game.w, Game.h);
            g.globalAlpha = 1;
            g.textAlign = 'center';
            g.globalAlpha = clamp((clarao - 0.3) / 0.5, 0, 1);
            g.fillStyle = '#6b4a10';
            g.font = 'bold ' + Math.round(Math.min(Game.w * 0.13, 92)) + 'px Cinzel, Georgia, serif';
            g.fillText('VALHALLA', cx, cy + 20);
            g.globalAlpha = 1;
            g.textAlign = 'left';
        }

    } else {
        const descida = clamp((t - 1.0) / 1.6, 0, 1);
        const escuro = clamp((t - 2.6) / 1.4, 0, 1);
        const heroiY = cy + descida * 70;

        // o mundo esfria
        g.globalAlpha = clamp(t / 1.0, 0, 1) * 0.8;
        g.fillStyle = '#08121c';
        g.fillRect(0, 0, Game.w, Game.h);
        g.globalAlpha = 1;

        // névoa caindo
        for (let i = 0; i < 46; i++) {
            const fase = (t * 0.25 + hash2(i, 5)) % 1;
            const px = (hash2(i, 6) * Game.w + Math.sin(t + i) * 20);
            const py = fase * Game.h;
            desenharBrilho(g, px, py, 50 + hash2(i, 8) * 80,
                'rgba(127,168,200,0.22)', 0.35 + hash2(i, 9) * 0.3);
        }
        g.globalAlpha = 1;

        // o herói afunda
        if (spr) {
            g.save();
            g.globalAlpha = 1 - descida * 0.85;
            g.translate(cx, heroiY);
            g.scale(Game.escala, Game.escala * (1 - descida * 0.45));
            g.drawImage(spr.dir, -spr.w / 2, -spr.h);
            g.restore();
            g.globalAlpha = 1;
            desenharBrilho(g, cx, heroiY, 90, 'rgba(40,90,130,0.6)', 0.5 * (1 - descida));
        }

        if (escuro > 0) {
            g.globalAlpha = escuro * 0.95;
            g.fillStyle = '#04070c';
            g.fillRect(0, 0, Game.w, Game.h);
            g.globalAlpha = 1;
            g.textAlign = 'center';
            g.globalAlpha = clamp((escuro - 0.3) / 0.5, 0, 1);
            g.fillStyle = '#5f8ba8';
            g.font = 'bold ' + Math.round(Math.min(Game.w * 0.13, 92)) + 'px Cinzel, Georgia, serif';
            g.fillText('HELHEIM', cx, cy + 20);
            g.globalAlpha = 1;
            g.textAlign = 'left';
        }
    }
}

function voltarAoMenu() {
    if (Game.estado === 'jogando' || Game.estado === 'pausa' || Game.estado === 'nivel') finalizarPartida();
    Game.estado = 'menu';
    Game.jogador = null;
    Game.inimigos = []; Game.projeteis = []; Game.projInimigos = [];
    Game.areas = []; Game.zonas = []; Game.coletaveis = []; Game.efeitos = []; Game.textos = [];
    Game.chefeAtivo = null;
    Game.purgatorio = false;
    Game.infinito = false;
    Game.animacao = null;
    document.getElementById('caixa-tempo').classList.remove('infinito');
    Som.pararMusica();
    document.getElementById('hud').classList.add('escondido');
    document.getElementById('barra-chefe').classList.add('escondido');
    atualizarMenuPrincipal();
    montarSelecaoHerois();
    mostrarTela('tela-menu');
}

// arranca assim que a página estiver pronta (ou já estiver, se o script
// for carregado depois do load)
if (document.readyState === 'complete') iniciar();
else window.addEventListener('load', iniciar);
