'use strict';
/* =========================================================
   data.js - todo o conteúdo do jogo:
   heróis, armas, itens passivos, monstros, chefes e loja.
   ========================================================= */

/* Atalhos que aplicam os bônus do jogador */
function D(v) { return v * Game.jogador.danoMul; }          // dano
function A(v) { return v * Game.jogador.areaMul; }          // área
function V(v) { return v * Game.jogador.velProjMul; }       // velocidade do projétil
function Du(v) { return v * Game.jogador.duracaoMul; }      // duração

/* =========================================================
   HERÓIS
   ========================================================= */
const HEROIS = [
    {
        id: 'cavaleiro', nome: 'Cavaleiro', icone: '🛡️', sprite: 'heroi_cavaleiro',
        desc: 'Resistente e equilibrado. Começa com a Espada Longa.',
        vida: 130, velocidade: 168, armadura: 2, arma: 'espada',
        bonus: { danoMul: 1.0, imaMul: 1.0 },
        detalhe: '+vida · +2 armadura',
        preco: 0
    },
    {
        id: 'arqueiro', nome: 'Arqueiro', icone: '🏹', sprite: 'heroi_arqueiro',
        desc: 'Rápido e certeiro. Começa com a Besta e enxerga longe.',
        vida: 100, velocidade: 196, armadura: 0, arma: 'besta',
        bonus: { danoMul: 1.1, imaMul: 1.15 },
        detalhe: '+velocidade · +10% dano',
        preco: 0
    },
    {
        id: 'bruxa', nome: 'Bruxa', icone: '🔮', sprite: 'heroi_bruxa',
        desc: 'Frágil, mas domina a magia. Começa com o Fogo Grego.',
        vida: 85, velocidade: 172, armadura: 0, arma: 'fogo',
        bonus: { danoMul: 1.0, areaMul: 1.2, recargaMul: 0.9, imaMul: 1.3 },
        detalhe: '+20% área · +10% recarga · +ímã',
        preco: 0
    },
    {
        id: 'paladino', nome: 'Paladino', icone: '✨', sprite: 'heroi_paladino',
        desc: 'A luz o protege. Começa com a Aura Sagrada e regenera vida.',
        vida: 120, velocidade: 170, armadura: 3, arma: 'aura',
        bonus: { danoMul: 1.05, regen: 0.6 },
        detalhe: '+3 armadura · regeneração',
        dica: 'Fique perto dos inimigos',
        preco: 600
    },
    {
        id: 'barbaro', nome: 'Bárbaro', icone: '🪓', sprite: 'heroi_barbaro',
        desc: 'Couro, músculo e um machado. Troca velocidade por porrada.',
        vida: 165, velocidade: 150, armadura: 1, arma: 'machado',
        bonus: { danoMul: 1.25, areaMul: 1.1 },
        detalhe: '+25% dano · muita vida · mais lento',
        preco: 400
    },
    {
        id: 'ladino', nome: 'Ladino', icone: '🗡', sprite: 'heroi_ladino',
        desc: 'Rápido e traiçoeiro. Vive de golpes críticos e de fugir a tempo.',
        vida: 80, velocidade: 208, armadura: 0, arma: 'adagas',
        bonus: { danoMul: 1.05, sorte: 0.22, imaMul: 1.1 },
        detalhe: 'muitos críticos · o mais rápido · frágil',
        preco: 450
    },
    {
        id: 'valquiria', nome: 'Valquíria', icone: '⚡', sprite: 'heroi_valquiria',
        desc: 'Guerreira de Valhalla. Chama os raios e recarrega mais rápido.',
        vida: 115, velocidade: 184, armadura: 2, arma: 'raio',
        bonus: { danoMul: 1.1, recargaMul: 0.92 },
        detalhe: '+10% dano · recarga rápida',
        preco: 0, segredo: 'Vença Mordrek no Purgatório'
    }
];

/* =========================================================
   PODERES DOS HERÓIS
   Cada herói tem um poder que funciona sozinho: nada de botão
   novo, porque o jogo é jogado com um dedo só.
   ========================================================= */
const PODERES = {
    cavaleiro: {
        nome: 'Muralha', icone: '🛡️',
        desc: 'A cada 20s bloqueia um golpe sem tomar dano e empurra quem está perto.',
        recarga: 20, raio: 170, empurrao: 520, dano: 40
    },
    arqueiro: {
        nome: 'Tiro Certeiro', icone: '🎯',
        desc: 'Quanto mais longe o alvo, mais forte o acerto (até +55%).',
        perto: 150, longe: 620, bonus: 0.55
    },
    bruxa: {
        nome: 'Eco Arcano', icone: '🔮',
        desc: '1 em cada 5 ataques sai repetido, de graça.',
        chance: 0.2
    },
    paladino: {
        nome: 'Luz Guardiã', icone: '✨',
        desc: 'Com pouca vida: cura, 2s invencível, explosão de luz e +35% de dano por 10s. 1x por minuto.',
        limiar: 0.4, cura: 0.5, invuln: 2, recarga: 60,
        raio: 230, dano: 220, bencao: 10, bonusBencao: 0.35
    },
    barbaro: {
        nome: 'Fúria de Sangue', icone: '💢',
        desc: 'Abaixo de 70% da vida o golpe fica mais pesado, até +60% à beira da morte.',
        bonus: 0.6, comeca: 0.7
    },
    ladino: {
        nome: 'Sombra', icone: '🌀',
        desc: '20% de chance de desviar do golpe. Depois de desviar, o próximo acerto é crítico.',
        chance: 0.2
    },
    valquiria: {
        nome: 'Ira de Valhalla', icone: '⚡',
        desc: 'A cada 100 abates, raios caem sobre a tela inteira.',
        abates: 100, raios: 14, dano: 95
    }
};

/* =========================================================
   ARMAS
   Cada arma tem no máximo 8 níveis.
   ========================================================= */
const ARMAS = {

    /* ---------- Espada Longa: golpe em arco perto do herói ---------- */
    espada: {
        nome: 'Espada Longa', icone: '⚔️', max: 8,
        desc: 'Um golpe amplo que corta tudo à frente.',
        stats(n) {
            return {
                dano: 14 + n * 5.5,
                recarga: 1.0 - n * 0.045,
                area: 95 + n * 7,
                abertura: 1.5 + n * 0.09,
                golpes: n >= 4 ? 2 : 1
            };
        },
        proximo(n) {
            if (n + 1 === 4) return '+1 golpe (frente e costas)';
            return '+dano, +alcance e ataque mais rápido';
        },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 460);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.golpes; i++) {
                criarArea({
                    tipo: 'arco', x: p.x, y: p.y - 6,
                    ang: base + i * Math.PI, raio: A(s.area), abertura: s.abertura,
                    dano: D(s.dano), vida: 0.22, knock: 130, cor: '#e8f0ff'
                });
            }
            Som.efeito('espada');
        },
        evolucao: { arma: 'excalibur', passivo: 'anel' }
    },

    /* ---------- Excalibur (evolução da espada) ---------- */
    excalibur: {
        nome: 'Excalibur', icone: '🗡️', max: 1, oculta: true, evoluida: true,
        desc: 'A lâmina sagrada. Golpes gigantes em todas as direções.',
        stats() { return { dano: 92, recarga: 0.62, area: 172, abertura: 2.5, golpes: 3 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const alvo = inimigoMaisProximo(p.x, p.y, 520);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.golpes; i++) {
                criarArea({
                    tipo: 'arco', x: p.x, y: p.y - 6,
                    ang: base + i * (TAU / s.golpes), raio: A(s.area), abertura: s.abertura,
                    dano: D(s.dano), vida: 0.26, knock: 300, cor: '#ffe9a8'
                });
            }
            Som.efeito('espada'); Som.efeito('critico');
        }
    },

    /* ---------- Besta: virotes no inimigo mais próximo ---------- */
    besta: {
        nome: 'Besta', icone: '🏹', max: 8,
        desc: 'Dispara virotes perfurantes no alvo mais próximo.',
        stats(n) {
            return {
                dano: 9 + n * 4,
                recarga: 0.95 - n * 0.055,
                qtd: 1 + Math.floor(n / 3),
                perfura: 1 + Math.floor(n / 2),
                vel: 520 + n * 14
            };
        },
        proximo(n) {
            const p = n + 1;
            if (p % 3 === 0) return '+1 virote por disparo';
            if (p % 2 === 0) return '+1 perfuração';
            return '+dano e recarga mais rápida';
        },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 700);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                const desvio = (i - (s.qtd - 1) / 2) * 0.13;
                criarProjetil({
                    x: p.x, y: p.y - 4, ang: base + desvio, vel: V(s.vel),
                    dano: D(s.dano), perfura: s.perfura, vida: 1.5,
                    tipo: 'flecha', raio: 7, cor: '#e8dfc0', knock: 90
                });
            }
            Som.efeito('flecha');
        },
        evolucao: { arma: 'balista', passivo: 'ampulheta' }
    },

    balista: {
        nome: 'Balista Sagrada', icone: '🎯', max: 1, oculta: true, evoluida: true,
        desc: 'Rajadas contínuas de lanças que atravessam tudo.',
        stats() { return { dano: 44, recarga: 0.22, qtd: 3, perfura: 99, vel: 760 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const alvo = inimigoMaisProximo(p.x, p.y, 800);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                criarProjetil({
                    x: p.x, y: p.y - 4, ang: base + (i - 1) * 0.16, vel: V(s.vel),
                    dano: D(s.dano), perfura: s.perfura, vida: 1.6,
                    tipo: 'flecha', raio: 9, cor: '#ffe9a8', knock: 120
                });
            }
            Som.efeito('flecha');
        }
    },

    /* ---------- Machado: volta como bumerangue ---------- */
    machado: {
        nome: 'Machado Giratório', icone: '🪓', max: 8,
        desc: 'Machados que giram, atravessam a horda e voltam.',
        stats(n) {
            return {
                dano: 16 + n * 6,
                recarga: 1.9 - n * 0.09,
                qtd: 1 + Math.floor((n + 1) / 3),
                alcance: 190 + n * 16
            };
        },
        proximo(n) { return (n + 1) % 3 === 2 ? '+1 machado' : '+dano e alcance'; },
        evolucao: { arma: 'carrasco', passivo: 'trevo' },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 600);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                const ang = base + (i - (s.qtd - 1) / 2) * 0.45;
                criarProjetil({
                    x: p.x, y: p.y - 6, ang, vel: V(420),
                    dano: D(s.dano), perfura: 99, vida: 2.4,
                    tipo: 'machado', raio: 15, cor: '#c9d2e0', knock: 140,
                    bumerangue: true, alcance: A(s.alcance), gira: 16
                });
            }
            Som.efeito('machado');
        }
    },

    /* ---------- Aura Sagrada: dano constante em volta ---------- */
    aura: {
        nome: 'Aura Sagrada', icone: '🕯️', max: 8,
        desc: 'Uma luz que queima os mortos-vivos ao seu redor.',
        stats(n) {
            return { dano: 7 + n * 3.2, raio: 74 + n * 11, intervalo: 0.62 - n * 0.028 };
        },
        proximo() { return '+dano, +raio e pulsos mais rápidos'; },
        continua: true,
        atualizar(arma, dt) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            arma.pulso = (arma.pulso || 0) - dt;
            if (arma.pulso <= 0) {
                arma.pulso = s.intervalo * p.recargaMul;
                danoNaArea(p.x, p.y, A(s.raio), D(s.dano), 40);
                criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: A(s.raio), vida: 0.35, cor: '#ffe9a8' });
            }
        },
        desenhar(arma, g) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const r = A(s.raio);
            const pulso = 0.5 + 0.5 * Math.sin(Game.tempo * 4);
            desenharBrilho(g, p.x, p.y, r, 'rgba(255,220,140,0.30)', 0.35 + pulso * 0.15);
        },
        evolucao: { arma: 'circulo', passivo: 'coracao' }
    },

    circulo: {
        nome: 'Círculo Divino', icone: '🌟', max: 1, oculta: true, evoluida: true,
        desc: 'Aura imensa que queima inimigos e cura você a cada pulso.',
        stats() { return { dano: 30, raio: 210, intervalo: 0.35 }; },
        proximo() { return 'No poder máximo'; },
        continua: true,
        atualizar(arma, dt) {
            const p = Game.jogador, s = this.stats();
            arma.pulso = (arma.pulso || 0) - dt;
            if (arma.pulso <= 0) {
                arma.pulso = s.intervalo * p.recargaMul;
                const acertos = danoNaArea(p.x, p.y, A(s.raio), D(s.dano), 90);
                if (acertos > 0) curarJogador(0.35);
                criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: A(s.raio), vida: 0.35, cor: '#fff4c0' });
            }
        },
        desenhar(arma, g) {
            const p = Game.jogador, r = A(this.stats().raio);
            desenharBrilho(g, p.x, p.y, r, 'rgba(255,240,190,0.34)', 0.5);
        }
    },

    /* ---------- Fogo Grego: bola de fogo que deixa poça ---------- */
    fogo: {
        nome: 'Fogo Grego', icone: '🔥', max: 8,
        desc: 'Explode e deixa chamas ardendo no chão.',
        stats(n) {
            return {
                dano: 14 + n * 5,
                danoChama: 5 + n * 2.4,
                recarga: 2.0 - n * 0.1,
                qtd: 1 + Math.floor(n / 4),
                raio: 62 + n * 6,
                duracao: 3.0 + n * 0.25
            };
        },
        proximo(n) { return (n + 1) % 4 === 0 ? '+1 bola de fogo' : '+dano, +área e mais duração'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            for (let i = 0; i < s.qtd; i++) {
                const alvo = inimigoAleatorioNaTela();
                const ang = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) + rand(-0.12, 0.12) : rand(0, TAU);
                const alcance = alvo ? dist(p.x, p.y, alvo.x, alvo.y) : 220;
                criarProjetil({
                    x: p.x, y: p.y - 6, ang, vel: V(330),
                    dano: D(s.dano), perfura: 0, vida: clamp(alcance / 330, 0.25, 2.2),
                    tipo: 'bola', raio: 12, cor: '#ff9b3a', knock: 60,
                    explodir: { raio: A(s.raio), dano: D(s.dano) },
                    zona: { raio: A(s.raio) * 0.9, dano: D(s.danoChama), vida: Du(s.duracao), cor: '#ff7b2a' }
                });
            }
            Som.efeito('fogo');
        },
        evolucao: { arma: 'inferno', passivo: 'tomo' }
    },

    inferno: {
        nome: 'Inferno Sagrado', icone: '☄️', max: 1, oculta: true, evoluida: true,
        desc: 'Chuva de meteoros que transforma o campo em brasas.',
        stats() { return { dano: 60, danoChama: 26, recarga: 1.1, qtd: 3, raio: 110, duracao: 5 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            for (let i = 0; i < s.qtd; i++) {
                const alvo = inimigoAleatorioNaTela();
                const x = alvo ? alvo.x : p.x + rand(-260, 260);
                const y = alvo ? alvo.y : p.y + rand(-200, 200);
                criarEfeito({ tipo: 'meteoro', x, y, vida: 0.45, raio: A(s.raio), cor: '#ff8b3a', aoFim: () => {
                    danoNaArea(x, y, A(s.raio), D(s.dano), 200);
                    criarZona({ x, y, raio: A(s.raio) * 0.9, dano: D(s.danoChama), vida: Du(s.duracao), cor: '#ff6b2a' });
                    criarEfeito({ tipo: 'explosao', x, y, raio: A(s.raio), vida: 0.4, cor: '#ffb03a' });
                    Som.efeito('fogo');
                }});
            }
        }
    },

    /* ---------- Escudos orbitais ---------- */
    orbes: {
        nome: 'Escudos Sagrados', icone: '🛡️', max: 8,
        desc: 'Escudos giram ao seu redor ferindo quem encostar.',
        stats(n) {
            return { dano: 9 + n * 4, qtd: 2 + Math.floor(n / 2), raio: 74 + n * 5, vel: 2.1 + n * 0.09 };
        },
        proximo(n) { return (n + 1) % 2 === 0 ? '+1 escudo' : '+dano e giro mais rápido'; },
        evolucao: { arma: 'coroa', passivo: 'amuleto' },
        continua: true,
        atualizar(arma, dt) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            arma.ang = (arma.ang || 0) + s.vel * dt;
            arma.golpe = (arma.golpe || 0) - dt;
            const bate = arma.golpe <= 0;
            if (bate) arma.golpe = 0.22;
            arma.pos = [];
            for (let i = 0; i < s.qtd; i++) {
                const a = arma.ang + (i / s.qtd) * TAU;
                const x = p.x + Math.cos(a) * A(s.raio);
                const y = p.y + Math.sin(a) * A(s.raio) * 0.8;
                arma.pos.push({ x, y });
                if (bate) danoNaArea(x, y, 22 * Game.jogador.areaMul, D(s.dano), 220);
            }
        },
        desenhar(arma, g) {
            if (!arma.pos) return;
            for (const o of arma.pos) {
                desenharBrilho(g, o.x, o.y, 22, 'rgba(160,220,255,0.55)', 0.6);
                g.fillStyle = '#dfe8ff';
                g.beginPath(); g.arc(o.x, o.y, 9, 0, TAU); g.fill();
                g.strokeStyle = '#7fb0e0'; g.lineWidth = 2; g.stroke();
            }
        }
    },

    /* ---------- Relâmpago ---------- */
    raio: {
        nome: 'Relâmpago Divino', icone: '⚡', max: 8,
        desc: 'Raios caem do céu sobre inimigos aleatórios.',
        stats(n) {
            return { dano: 22 + n * 9, recarga: 2.6 - n * 0.14, qtd: 1 + Math.floor((n + 1) / 2), raio: 46 + n * 4 };
        },
        proximo(n) { return (n + 1) % 2 === 1 ? '+1 raio' : '+dano e área'; },
        evolucao: { arma: 'tempestade', passivo: 'ampulheta' },
        disparar(arma) {
            const s = this.stats(arma.nivel);
            const alvos = inimigosNaTela(s.qtd);
            if (!alvos.length) return;
            for (let i = 0; i < s.qtd; i++) {
                const alvo = alvos[i % alvos.length];
                const x = alvo.x + rand(-10, 10), y = alvo.y;
                criarEfeito({ tipo: 'raio', x, y, vida: 0.28, raio: A(s.raio), semente: randInt(0, 9999) });
                danoNaArea(x, y, A(s.raio), D(s.dano), 120);
            }
            Som.efeito('raio');
        }
    },

    /* ---------- Adagas ---------- */
    adagas: {
        nome: 'Adagas Velozes', icone: '🗡', max: 8,
        desc: 'Rajada rápida de adagas na direção em que você anda.',
        stats(n) {
            return { dano: 7 + n * 3, recarga: 0.62 - n * 0.035, qtd: 1 + Math.floor(n / 2), perfura: n >= 6 ? 2 : 1 };
        },
        proximo(n) { return (n + 1) % 2 === 0 ? '+1 adaga' : '+dano e velocidade'; },
        evolucao: { arma: 'sanguinarias', passivo: 'relicario' },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 520);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                // a rajada sai escalonada, mas pelo relógio do próprio jogo
                criarProjetil({
                    x: p.x, y: p.y - 4, ang: base + rand(-0.1, 0.1), vel: V(640),
                    dano: D(s.dano), perfura: s.perfura, vida: 1.1,
                    tipo: 'faca', raio: 6, cor: '#dfe8ff', knock: 60,
                    atraso: i * 0.07
                });
            }
            Som.efeito('flecha');
        }
    },

    /* ---------- Lança: estocada reta que varre a linha ---------- */
    lanca: {
        nome: 'Lança Longa', icone: '🔱', max: 8,
        desc: 'Estocada reta e rápida que atravessa todos na linha.',
        stats(n) {
            return {
                dano: 13 + n * 5.5,
                recarga: 0.85 - n * 0.045,
                alcance: 160 + n * 16,
                abertura: 0.30 + n * 0.012,
                golpes: n >= 5 ? 2 : 1
            };
        },
        proximo(n) { return (n + 1) === 5 ? '+1 estocada (frente e costas)' : '+dano e alcance'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 620);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.golpes; i++) {
                criarArea({
                    tipo: 'arco', x: p.x, y: p.y - 6,
                    ang: base + i * Math.PI, raio: A(s.alcance), abertura: s.abertura,
                    dano: D(s.dano), vida: 0.18, knock: 110, cor: '#cfe8ff'
                });
            }
            Som.efeito('espada');
        },
        evolucao: { arma: 'gungnir', passivo: 'botas' }
    },

    gungnir: {
        nome: 'Gungnir', icone: '⚜️', max: 1, oculta: true, evoluida: true,
        desc: 'A lança de Odin: estoca em todas as direções sem parar.',
        stats() { return { dano: 70, recarga: 0.5, alcance: 310, abertura: 0.42, golpes: 6 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const giro = (arma.giro = (arma.giro || 0) + 0.5);
            for (let i = 0; i < s.golpes; i++) {
                criarArea({
                    tipo: 'arco', x: p.x, y: p.y - 6,
                    ang: giro + i * (TAU / s.golpes), raio: A(s.alcance), abertura: s.abertura,
                    dano: D(s.dano), vida: 0.2, knock: 180, cor: '#ffe9a8'
                });
            }
            Som.efeito('espada');
        }
    },

    /* ---------- Grimório: runas que perseguem sozinhas ---------- */
    grimorio: {
        nome: 'Grimório', icone: '📖', max: 8,
        desc: 'Runas mágicas que caçam os inimigos sozinhas.',
        stats(n) {
            return { dano: 11 + n * 4.5, recarga: 1.5 - n * 0.09, qtd: 2 + Math.floor(n / 2), vel: 250 + n * 10 };
        },
        proximo(n) { return (n + 1) % 2 === 0 ? '+1 runa' : '+dano e recarga mais rápida'; },
        evolucao: { arma: 'olho', passivo: 'tomo' },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            for (let i = 0; i < s.qtd; i++) {
                const ang = rand(0, TAU);
                criarProjetil({
                    x: p.x, y: p.y - 6, ang, vel: V(s.vel),
                    dano: D(s.dano), perfura: 0, vida: 3.2,
                    tipo: 'runa', raio: 9, cor: '#b07bff', knock: 70,
                    teleguiado: 3.4
                });
            }
            Som.efeito('magia');
        }
    },

    /* ---------- Sopro Gélido: cone que congela ---------- */
    gelo: {
        nome: 'Sopro Gélido', icone: '❄️', max: 8,
        desc: 'Um cone de gelo que fere e deixa a horda lenta.',
        stats(n) {
            return {
                dano: 9 + n * 3.5,
                recarga: 1.7 - n * 0.09,
                raio: 160 + n * 16,
                abertura: 0.95 + n * 0.07,
                lentidao: 1.3 + n * 0.14
            };
        },
        proximo() { return '+dano, cone maior e congelamento mais longo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 520);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            criarArea({
                tipo: 'arco', x: p.x, y: p.y - 6,
                ang: base, raio: A(s.raio), abertura: s.abertura,
                dano: D(s.dano), vida: 0.3, knock: 60, cor: '#9fe8ff',
                lentidao: Du(s.lentidao)
            });
            Som.efeito('magia');
        },
        evolucao: { arma: 'inverno', passivo: 'armadura' }
    },

    inverno: {
        nome: 'Inverno Eterno', icone: '🌨️', max: 1, oculta: true, evoluida: true,
        desc: 'Uma nevasca permanente ao seu redor: tudo congela e sangra.',
        stats() { return { dano: 26, raio: 200, intervalo: 0.45, lentidao: 2.2 }; },
        proximo() { return 'No poder máximo'; },
        continua: true,
        atualizar(arma, dt) {
            const p = Game.jogador, s = this.stats();
            arma.pulso = (arma.pulso || 0) - dt;
            if (arma.pulso <= 0) {
                arma.pulso = s.intervalo * p.recargaMul;
                criarArea({
                    tipo: 'circulo', x: p.x, y: p.y, raio: A(s.raio),
                    dano: D(s.dano), vida: 0.12, knock: 70, cor: '#9fe8ff',
                    lentidao: Du(s.lentidao)
                });
                criarEfeito({ tipo: 'aneis', x: p.x, y: p.y, raio: A(s.raio), vida: 0.35, cor: '#bfeaff' });
            }
        },
        desenhar(arma, g) {
            const p = Game.jogador, r = A(this.stats().raio);
            desenharBrilho(g, p.x, p.y, r, 'rgba(150,220,255,0.26)', 0.45);
        }
    },

    /* ---------- Martelo ---------- */
    martelo: {
        nome: 'Martelo do Trovão', icone: '🔨', max: 8,
        desc: 'Projétil pesado que explode e empurra a horda.',
        stats(n) {
            return { dano: 26 + n * 11, recarga: 2.4 - n * 0.11, raio: 74 + n * 8, qtd: n >= 5 ? 2 : 1 };
        },
        proximo(n) { return (n + 1) === 5 ? '+1 martelo' : '+dano e explosão maior'; },
        evolucao: { arma: 'mjolnir', passivo: 'armadura' },
        disparar(arma) {
            const p = Game.jogador, s = this.stats(arma.nivel);
            const alvo = inimigoMaisProximo(p.x, p.y, 620);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                criarProjetil({
                    x: p.x, y: p.y - 6, ang: base + (i - (s.qtd - 1) / 2) * 0.35, vel: V(300),
                    dano: D(s.dano), perfura: 2, vida: 1.6,
                    tipo: 'martelo', raio: 16, cor: '#cfa14a', knock: 260, gira: 9,
                    explodir: { raio: A(s.raio), dano: D(s.dano * 0.7) }
                });
            }
            Som.efeito('machado');
        }
    },

    /* ---------- Evoluções das armas restantes ---------- */

    carrasco: {
        nome: 'Machado do Carrasco', icone: '🪓', max: 1, oculta: true, evoluida: true,
        desc: 'Cinco machados enormes que ceifam a horda inteira e voltam.',
        stats() { return { dano: 82, recarga: 1.0, qtd: 5, alcance: 330 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const alvo = inimigoMaisProximo(p.x, p.y, 700);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                criarProjetil({
                    x: p.x, y: p.y - 6, ang: base + (i - (s.qtd - 1) / 2) * 0.5, vel: V(480),
                    dano: D(s.dano), perfura: 99, vida: 2.8,
                    tipo: 'machado', raio: 24, cor: '#ffd24a', knock: 260,
                    bumerangue: true, alcance: A(s.alcance), gira: 20
                });
            }
            Som.efeito('machado');
        }
    },

    coroa: {
        nome: 'Coroa de Almas', icone: '👑', max: 1, oculta: true, evoluida: true,
        desc: 'Oito almas giram por você, ferindo tudo e puxando as gemas do chão.',
        stats() { return { dano: 30, qtd: 8, raio: 128, vel: 2.9 }; },
        proximo() { return 'No poder máximo'; },
        continua: true,
        atualizar(arma, dt) {
            const p = Game.jogador, s = this.stats();
            arma.ang = (arma.ang || 0) + s.vel * dt;
            arma.golpe = (arma.golpe || 0) - dt;
            arma.puxao = (arma.puxao || 0) - dt;
            const bate = arma.golpe <= 0;
            if (bate) arma.golpe = 0.2;

            arma.pos = [];
            for (let i = 0; i < s.qtd; i++) {
                const a = arma.ang + (i / s.qtd) * TAU;
                const x = p.x + Math.cos(a) * A(s.raio);
                const y = p.y + Math.sin(a) * A(s.raio) * 0.8;
                arma.pos.push({ x, y });
                if (bate) danoNaArea(x, y, 26 * p.areaMul, D(s.dano), 240);
            }

            // as almas também arrastam as gemas espalhadas
            if (arma.puxao <= 0) {
                arma.puxao = 0.5;
                const alcance = A(s.raio) * 2.6;
                for (const c of Game.coletaveis) {
                    if (c.tipo === 'gema' && !c.atraido &&
                        dist2(c.x, c.y, p.x, p.y) < alcance * alcance) c.atraido = true;
                }
            }
        },
        desenhar(arma, g) {
            if (!arma.pos) return;
            for (const o of arma.pos) {
                desenharBrilho(g, o.x, o.y, 26, 'rgba(190,160,255,0.6)', 0.65);
                g.fillStyle = '#efe4ff';
                g.beginPath(); g.arc(o.x, o.y, 10, 0, TAU); g.fill();
                g.strokeStyle = '#a07be0'; g.lineWidth = 2; g.stroke();
            }
        }
    },

    tempestade: {
        nome: 'Tempestade de Odin', icone: '🌩️', max: 1, oculta: true, evoluida: true,
        desc: 'Uma tempestade que não para: raios caem sem descanso.',
        stats() { return { dano: 66, recarga: 0.45, qtd: 4, raio: 78 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const s = this.stats();
            const alvos = inimigosNaTela(s.qtd);
            if (!alvos.length) return;
            for (let i = 0; i < s.qtd; i++) {
                const alvo = alvos[i % alvos.length];
                const x = alvo.x + rand(-14, 14), y = alvo.y;
                criarEfeito({ tipo: 'raio', x, y, vida: 0.26, raio: A(s.raio), semente: randInt(0, 9999) });
                danoNaArea(x, y, A(s.raio), D(s.dano), 150);
            }
            Som.efeito('raio');
        }
    },

    sanguinarias: {
        nome: 'Lâminas Sanguinárias', icone: '🩸', max: 1, oculta: true, evoluida: true,
        desc: 'Adagas malditas: cada corte devolve um pouco da sua vida.',
        stats() { return { dano: 34, recarga: 0.3, qtd: 3, perfura: 3, cura: 0.4 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const alvo = inimigoMaisProximo(p.x, p.y, 620);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            for (let i = 0; i < s.qtd; i++) {
                criarProjetil({
                    x: p.x, y: p.y - 4, ang: base + (i - 1) * 0.14, vel: V(700),
                    dano: D(s.dano), perfura: s.perfura, vida: 1.2,
                    tipo: 'faca', raio: 8, cor: '#ff6b7b', knock: 70,
                    cura: s.cura, atraso: i * 0.05
                });
            }
            Som.efeito('flecha');
        }
    },

    olho: {
        nome: 'Olho de Odin', icone: '👁️', max: 1, oculta: true, evoluida: true,
        desc: 'Runas que enxergam tudo, perseguem sem errar e atravessam.',
        stats() { return { dano: 50, recarga: 0.7, qtd: 6, vel: 330, perfura: 2 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            for (let i = 0; i < s.qtd; i++) {
                criarProjetil({
                    x: p.x, y: p.y - 6, ang: (i / s.qtd) * TAU, vel: V(s.vel),
                    dano: D(s.dano), perfura: s.perfura, vida: 3.6,
                    tipo: 'runa', raio: 12, cor: '#ffd24a', knock: 90,
                    teleguiado: 6.5
                });
            }
            Som.efeito('magia');
        }
    },

    mjolnir: {
        nome: 'Mjölnir', icone: '🔨', max: 1, oculta: true, evoluida: true,
        desc: 'O martelo do trovão: atravessa a horda deixando raios no caminho e volta.',
        stats() { return { dano: 104, recarga: 1.15, raio: 140, danoRaio: 46 }; },
        proximo() { return 'No poder máximo'; },
        disparar(arma) {
            const p = Game.jogador, s = this.stats();
            const alvo = inimigoMaisProximo(p.x, p.y, 700);
            const base = alvo ? angleTo(p.x, p.y, alvo.x, alvo.y) : (p.olhar >= 0 ? 0 : Math.PI);
            criarProjetil({
                x: p.x, y: p.y - 6, ang: base, vel: V(430),
                dano: D(s.dano), perfura: 99, vida: 3,
                tipo: 'martelo', raio: 22, cor: '#ffe9a8', knock: 320, gira: 12,
                bumerangue: true, alcance: A(300),
                trilha: { intervalo: 0.16, raio: A(s.raio) * 0.45, dano: D(s.danoRaio), tipo: 'raio' }
            });
            Som.efeito('raio');
        }
    }
};

/* =========================================================
   ITENS PASSIVOS
   ========================================================= */
const PASSIVOS = {
    anel:      { nome: 'Anel de Poder',   icone: '💍', max: 5, desc: '+12% de dano em tudo', porNivel: '+12% dano' },
    ampulheta: { nome: 'Ampulheta',        icone: '⏳', max: 5, desc: 'Armas recarregam mais rápido', porNivel: '-8% recarga' },
    botas:     { nome: 'Botas de Couro',   icone: '🥾', max: 5, desc: 'Você corre mais', porNivel: '+8% velocidade' },
    coracao:   { nome: 'Coração de Leão',  icone: '❤️', max: 5, desc: 'Aumenta a vida máxima e cura', porNivel: '+20 vida máxima' },
    armadura:  { nome: 'Armadura',         icone: '🪖', max: 5, desc: 'Reduz o dano recebido', porNivel: '+2 armadura' },
    amuleto:   { nome: 'Amuleto do Ímã',   icone: '🧲', max: 5, desc: 'Atrai gemas de longe', porNivel: '+30% coleta' },
    tomo:      { nome: 'Tomo Antigo',      icone: '📖', max: 5, desc: 'Aumenta a área das armas', porNivel: '+12% área' },
    trevo:     { nome: 'Trevo da Sorte',   icone: '🍀', max: 5, desc: 'Mais chance de crítico e itens', porNivel: '+8% sorte' },
    relicario: { nome: 'Relicário',        icone: '⚜️', max: 5, desc: 'Regenera vida devagar', porNivel: '+0,5 vida/s' }
};

/* =========================================================
   MONSTROS
   ========================================================= */
const MONSTROS = {
    rato: {
        nome: 'Rato Gigante', sprite: 'rato', escala: 0.7, r: 13,
        vida: 9, vel: 104, dano: 6, xp: 1, ouro: 0.06, ia: 'perseguir', desde: 0, peso: 10
    },
    esqueleto: {
        nome: 'Esqueleto', sprite: 'hum_esqueleto', escala: 1, r: 15,
        vida: 16, vel: 74, dano: 9, xp: 2, ouro: 0.10, ia: 'perseguir', desde: 0, peso: 10
    },
    goblin: {
        nome: 'Goblin', sprite: 'hum_goblin', escala: 0.95, r: 14,
        vida: 22, vel: 112, dano: 10, xp: 3, ouro: 0.12, ia: 'perseguir', desde: 55, peso: 9
    },
    morcego: {
        nome: 'Morcego', sprite: 'morcego', escala: 1, r: 12,
        vida: 12, vel: 142, dano: 7, xp: 2, ouro: 0.08, ia: 'ondulado', desde: 110, peso: 8
    },
    lobo: {
        nome: 'Lobo Faminto', sprite: 'lobo', escala: 0.9, r: 16,
        vida: 30, vel: 138, dano: 13, xp: 4, ouro: 0.16, ia: 'investida', desde: 170, peso: 7
    },
    arqueiro: {
        nome: 'Arqueiro Esquelético', sprite: 'hum_arqueiro', escala: 1, r: 15,
        vida: 24, vel: 62, dano: 8, xp: 5, ouro: 0.2, ia: 'atirador', desde: 240, peso: 5,
        alcance: 300, recarga: 2.2, danoTiro: 11
    },
    orc: {
        nome: 'Orc Bruto', sprite: 'hum_orc', escala: 1.35, r: 22,
        vida: 78, vel: 58, dano: 18, xp: 8, ouro: 0.3, ia: 'perseguir', desde: 300, peso: 6
    },
    espectro: {
        nome: 'Espectro', sprite: 'espectro', escala: 1.1, r: 16,
        vida: 44, vel: 92, dano: 14, xp: 7, ouro: 0.26, ia: 'fantasma', desde: 420, peso: 6
    },
    cultista: {
        nome: 'Cultista', sprite: 'hum_cultista', escala: 1, r: 15,
        vida: 40, vel: 78, dano: 12, xp: 7, ouro: 0.28, ia: 'atirador', desde: 480, peso: 5,
        alcance: 260, recarga: 1.9, danoTiro: 15, corTiro: '#c07bff'
    },
    alfa: {
        nome: 'Lobo Alfa', sprite: 'alfa', escala: 1.15, r: 20,
        vida: 120, vel: 148, dano: 20, xp: 12, ouro: 0.5, ia: 'investida', desde: 540, peso: 4
    },
    cavaleiro: {
        nome: 'Cavaleiro Negro', sprite: 'hum_cavaleiro', escala: 1.25, r: 20,
        vida: 190, vel: 84, dano: 24, xp: 16, ouro: 0.7, ia: 'perseguir', desde: 600, peso: 5
    },
    vampiro: {
        nome: 'Morcego Vampiro', sprite: 'vampiro', escala: 1.15, r: 14,
        vida: 70, vel: 168, dano: 16, xp: 10, ouro: 0.4, ia: 'ondulado', desde: 660, peso: 5
    },
    alma: {
        nome: 'Alma Penada', sprite: 'alma', escala: 1.2, r: 17,
        vida: 130, vel: 104, dano: 22, xp: 14, ouro: 0.6, ia: 'fantasma', desde: 720, peso: 5
    },
    carnical: {
        nome: 'Carniçal Inchado', sprite: 'hum_carnical', escala: 1.15, r: 18,
        vida: 52, vel: 94, dano: 12, xp: 6, ouro: 0.24, ia: 'perseguir', desde: 330, peso: 5,
        // estoura ao morrer: matar colado é perigoso
        explode: { raio: 95, dano: 26, duracao: 2.6 }
    },
    gosma: {
        nome: 'Gosma Pútrida', sprite: 'gosma', escala: 1.25, r: 18,
        vida: 78, vel: 72, dano: 13, xp: 7, ouro: 0.26, ia: 'perseguir', desde: 400, peso: 5,
        // morre e vira duas menores
        divide: { quantidade: 2, escala: 0.62, vida: 0.34, velocidade: 1.5 }
    }
};

/* =========================================================
   CHEFES
   ========================================================= */
const CHEFES = [
    {
        id: 'ogro', tempo: 300, nome: 'Ogro da Ponte', sprite: 'chefe_ogro', escala: 1.5, r: 44,
        vida: 2600, vel: 62, dano: 30, xp: 120, ouro: 60, ia: 'chefe',
        ataque: 'pisada', recarga: 3.2
    },
    {
        id: 'necro', tempo: 600, nome: 'Necromante', sprite: 'chefe_necro', escala: 1.5, r: 42,
        vida: 6200, vel: 74, dano: 28, xp: 220, ouro: 120, ia: 'chefe',
        ataque: 'invocar', recarga: 2.6
    },
    {
        id: 'rei', tempo: 900, nome: 'Rei Vampiro', sprite: 'chefe_rei', escala: 1.8, r: 50,
        vida: 9500, vel: 88, dano: 38, xp: 500, ouro: 300, ia: 'chefe',
        ataque: 'leque', recarga: 2.0, final: true
    }
];

/* =========================================================
   O PURGATÓRIO
   Quando o herói cai, ele pode recusar a morte e desafiar o
   guardião do Purgatório. Vencer leva a alma a Valhalla;
   perder, a Helheim.
   ========================================================= */
const CEIFADOR = {
    id: 'ceifador',
    nome: 'Mordrek, o Ceifador de Almas',
    titulo: 'Guardião do Purgatório',
    sprite: 'chefe_ceifador',
    escala: 1.6, r: 46,
    vel: 84, dano: 32,
    // a vida acompanha o quanto o herói evoluiu antes de cair
    vida(nivel) { return 2200 + nivel * 430; },
    frases: {
        1: 'Mordrek ergue a foice.',
        2: 'O Ceifador vacila... e some nas sombras!',
        3: 'MORDREK ENLOUQUECE!'
    }
};

const ARENA_RAIO = 520;

/* =========================================================
   OS PACTOS DO MORDREK
   Três vezes por partida (perto dos minutos 3, 7 e 12, longe
   dos chefes) o Ceifador aparece e oferece dois pactos. Todo
   pacto tem um ganho forte e um preço claro, dá sempre para
   recusar, e cada um aceito deixa Mordrek mais forte lá no
   Purgatório.
   ========================================================= */
const PACTO_MINUTOS = [180, 420, 720];
const PACTO_FORCA_MORDREK = 0.15;   // +15% de vida nele por pacto aceito
const PACTO_CURA_RECUSA = 0.20;     // recusar devolve 20% da vida máxima

const PACTOS = [
    {
        id: 'sangue', nome: 'Sangue por Poder', icone: '🩸',
        ganho: '40% a mais de dano em tudo',
        preco: '25% da sua vida máxima',
        aplicar(p) {
            p.danoMul *= 1.4;
            p.vidaMax = Math.max(20, Math.round(p.vidaMax * 0.75));
            p.vida = Math.min(p.vida, p.vidaMax);
        }
    },
    {
        id: 'pressa', nome: 'Pressa do Ceifador', icone: '⏩',
        ganho: 'Armas recarregam 25% mais rápido',
        preco: 'Os monstros ficam 15% mais velozes',
        aplicar(p) {
            p.recargaMul *= 0.75;
            Game.mulVelInimigo *= 1.15;
        }
    },
    {
        id: 'ouro', nome: 'Ouro Maldito', icone: '💰',
        ganho: 'O dobro de ouro na partida',
        preco: 'As hordas vêm 40% maiores',
        aplicar(p) {
            p.ouroMul *= 2;
            Game.mulHorda *= 1.4;
        }
    },
    {
        id: 'alma', nome: 'Alma Adiantada', icone: '⏫',
        ganho: 'Uma das suas armas sobe 4 níveis agora',
        preco: 'Você não poderá recusar a morte nesta partida',
        aplicar(p) {
            const candidatas = p.armas.filter(a => ARMAS[a.id] && a.nivel < ARMAS[a.id].max);
            const alvo = candidatas.length ? pick(candidatas) : null;
            if (alvo) alvo.nivel = Math.min(ARMAS[alvo.id].max, alvo.nivel + 4);
            Game.purgatorioUsado = true;          // fecha a porta do Purgatório
        }
    },
    {
        id: 'pedra', nome: 'Pele de Pedra', icone: '🪨',
        ganho: '6 pontos de armadura',
        preco: 'Você anda 12% mais devagar',
        aplicar(p) {
            p.armadura += 6;
            p.velocidade *= 0.88;
        }
    },
    {
        id: 'abismo', nome: 'Olho do Abismo', icone: '🕳️',
        ganho: '50% a mais de área nas armas',
        preco: 'Os monstros nascem com 20% mais vida',
        aplicar(p) {
            p.areaMul += 0.5;
            Game.mulVidaInimigo *= 1.2;
        }
    },
    {
        id: 'banquete', nome: 'Banquete Profano', icone: '🍖',
        ganho: 'Cada abate devolve um pouco de vida',
        preco: 'Os chefes ficam 25% mais fortes',
        aplicar(p) {
            p.curaPorAbate += 0.6;
            Game.mulVidaChefe *= 1.25;
        }
    }
];

/* =========================================================
   DIFICULDADES
   ========================================================= */
const DIFICULDADES = {
    facil:  { nome: 'Escudeiro', vidaMul: 0.75, danoMul: 0.7, ritmoMul: 0.8, ouroMul: 0.8 },
    normal: { nome: 'Cavaleiro', vidaMul: 1.0, danoMul: 1.0, ritmoMul: 1.0, ouroMul: 1.0 },
    dificil:{ nome: 'Lenda',     vidaMul: 1.5, danoMul: 1.35, ritmoMul: 1.3, ouroMul: 1.6 }
};

/* =========================================================
   LOJA PERMANENTE (gasta o ouro guardado entre partidas)
   ========================================================= */
const LOJA = [
    { id: 'vigor',    nome: 'Vigor',        icone: '❤️', max: 8, custo: n => 120 + n * 110, desc: '+12 vida máxima' },
    { id: 'furia',    nome: 'Fúria',        icone: '💢', max: 8, custo: n => 160 + n * 140, desc: '+6% de dano' },
    { id: 'passada',  nome: 'Passada Leve', icone: '🥾', max: 5, custo: n => 140 + n * 120, desc: '+4% de velocidade' },
    { id: 'couraca',  nome: 'Couraça',      icone: '🪖', max: 5, custo: n => 180 + n * 150, desc: '+1 armadura' },
    { id: 'ganancia', nome: 'Ganância',     icone: '💰', max: 5, custo: n => 200 + n * 160, desc: '+12% de ouro' },
    { id: 'sabedoria',nome: 'Sabedoria',    icone: '📜', max: 5, custo: n => 220 + n * 170, desc: '+8% de experiência' },
    { id: 'ima',      nome: 'Ímã Arcano',   icone: '🧲', max: 3, custo: n => 260 + n * 200, desc: '+20% de coleta' },
    { id: 'presagio', nome: 'Presságio',    icone: '🔄', max: 3, custo: n => 240 + n * 190, desc: '+1 troca de cartas por partida' },
    { id: 'renascer', nome: 'Renascer',     icone: '⚜️', max: 2, custo: n => 1200 + n * 1500, desc: 'Reviva 1 vez por partida' }
];

/* Bônus permanentes aplicados no início da partida */
function bonusPermanentes() {
    const m = Save.data.melhorias;
    return {
        vida: (m.vigor || 0) * 12,
        dano: 1 + (m.furia || 0) * 0.06,
        vel: 1 + (m.passada || 0) * 0.04,
        armadura: (m.couraca || 0),
        ouro: 1 + (m.ganancia || 0) * 0.12,
        xp: 1 + (m.sabedoria || 0) * 0.08,
        ima: 1 + (m.ima || 0) * 0.20,
        vidas: (m.renascer || 0),
        rerolagens: 2 + (m.presagio || 0)
    };
}
