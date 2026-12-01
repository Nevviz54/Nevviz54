'use strict';
/* =========================================================
   10_cards.js — banco de cartas
   Campos: n=nome, t=tipo, c=custo, r=raridade, d=dano, p=parte,
   hits=nº de golpes, req=exigências, fx=efeitos, bon=bônus,
   miss=chance de errar, mdmg=dano em si ao errar, pin=bônus de pin,
   sub={turns,power}, ctr=reação, heat=atenção do juiz,
   wpn=arma, env=só sem DQ, up=versão melhorada (+), pool=estilos
   ========================================================= */
const TYPES = {
  strike: { n: 'Golpe', ic: '👊' }, grapple: { n: 'Agarrão', ic: '🤼' }, aerial: { n: 'Aéreo', ic: '🦅' },
  sub: { n: 'Submissão', ic: '🔒' }, counter: { n: 'Contra-ataque', ic: '🔄' }, defense: { n: 'Defesa', ic: '🛡️' },
  taunt: { n: 'Provocação', ic: '📣' }, pin: { n: 'Pin', ic: '📌' }, cheat: { n: 'Trapaça', ic: '😈' },
  weapon: { n: 'Arma/Ambiente', ic: '🪑' }, tag: { n: 'Tag', ic: '🤝' }, outside: { n: 'Fora do Ringue', ic: '🚪' },
  sig: { n: 'Assinatura', ic: '⭐' }, fin: { n: 'Finalizador', ic: '💥' }
};
const RARITY = { C: 'Comum', U: 'Incomum', R: 'Rara', E: 'Épica', L: 'Lendária' };
const RAR_ORDER = ['C', 'U', 'R', 'E', 'L'];
const PART_N = { head: 'cabeça', arms: 'braços', torso: 'tronco', legs: 'pernas' };
const POS_N = { center: 'centro', corner: 'corner', ropes: 'cordas', top: 'topo do corner', outside: 'fora do ringue', apron: 'apron', ladder: 'na escada', cage: 'na jaula' };
const STATUS_N = { down: 'Caído', stun: 'Atordoado', bleed: 'Sangrando', blind: 'Cego', fury: 'Furioso', exhausted: 'Exausto' };
const IN_RING = ['center', 'corner', 'ropes'];
const ALL = ['brawler', 'tecnico', 'highflyer', 'powerhouse', 'submission', 'hardcore', 'showman'];

const CARDS = {};
function C(id, n, t, c, r, o = {}) { CARDS[id] = Object.assign({ id, n, t, c, r }, o); }

/* ---------------- GOLPES ---------------- */
C('jab', 'Jab Rápido', 'strike', 0, 'C', { d: 3, p: 'head', fx: [['draw', 1]], up: { d: 5 }, pool: ALL });
C('clothesline', 'Clothesline', 'strike', 1, 'C', { d: 8, p: 'torso', bon: [{ if: 'os:stun', d: 4 }], up: { d: 10, bon: [{ if: 'os:stun', d: 6 }] }, pool: ALL });
C('chop', 'Chop no Peito', 'strike', 1, 'C', { d: 6, p: 'torso', hype: 8, up: { d: 8, hype: 12 }, pool: ['brawler', 'showman', 'tecnico'] });
C('euro', 'Uppercut Europeu', 'strike', 1, 'C', { d: 7, p: 'head', fx: [['stun', .2]], up: { d: 9, fx: [['stun', .3]] }, pool: ['tecnico', 'brawler', 'submission'] });
C('dropkick', 'Dropkick', 'strike', 1, 'U', { d: 7, p: 'torso', fx: [['opPos', 'ropes'], ['stun', .25]], up: { d: 9 }, pool: ['highflyer', 'tecnico', 'showman'] });
C('superkick', 'Superkick', 'strike', 2, 'R', { d: 12, p: 'head', fx: [['stun', .45]], hype: 12, up: { d: 15 }, pool: ['showman', 'highflyer', 'brawler'] });
C('running_knee', 'Joelhada Voadora', 'strike', 2, 'U', { d: 10, p: 'head', bon: [{ if: 'op:corner', d: 4 }], up: { d: 12 }, pool: ['brawler', 'highflyer', 'tecnico'] });
C('lariat', 'Lariat Brutal', 'strike', 2, 'U', { d: 11, p: 'torso', fx: [['down', .5]], up: { d: 13, fx: [['down', .65]] }, pool: ['brawler', 'powerhouse'] });
C('spear', 'Spear', 'strike', 2, 'R', { d: 13, p: 'torso', fx: [['down', 1]], hype: 12, up: { d: 16 }, pool: ['powerhouse', 'brawler'] });
C('headbutt', 'Cabeçada', 'strike', 1, 'C', { d: 6, p: 'head', fx: [['stun', .3], ['selfDmg', 2]], up: { d: 8, fx: [['stun', .4], ['selfDmg', 2]] }, pool: ['brawler', 'hardcore', 'powerhouse'] });
C('leg_kick', 'Chute na Perna', 'strike', 0, 'C', { d: 4, p: 'legs', up: { d: 6 }, pool: ['tecnico', 'submission', 'brawler'] });
C('stomp', 'Pisão', 'strike', 0, 'C', { d: 5, p: 'torso', req: { os: 'down' }, up: { d: 7 }, pool: ['brawler', 'hardcore', 'powerhouse'] });
C('elbow_drop', 'Cotovelada no Chão', 'strike', 1, 'C', { d: 7, p: 'torso', req: { os: 'down' }, hype: 6, up: { d: 9, hype: 10 }, pool: ['showman', 'brawler'] });
C('corner_splash', 'Avalanche no Corner', 'strike', 1, 'U', { d: 9, p: 'torso', req: { op: ['corner'] }, fx: [['stun', .35]], up: { d: 11 }, pool: ['powerhouse', 'brawler'] });
C('big_boot', 'Big Boot', 'strike', 1, 'U', { d: 9, p: 'head', fx: [['down', .3]], up: { d: 11 }, pool: ['powerhouse', 'brawler'] });
C('flurry', 'Sequência de Socos', 'strike', 1, 'C', { d: 2, hits: 4, p: 'head', req: { op: ['corner'] }, hype: 8, up: { d: 3 }, pool: ['brawler', 'showman', 'hardcore'] });
C('discus', 'Clothesline Giratória', 'strike', 2, 'R', { d: 12, p: 'head', fx: [['down', .4]], up: { d: 15 }, pool: ['brawler', 'powerhouse'] });
C('enzui', 'Enzuigiri', 'strike', 1, 'U', { d: 8, p: 'head', fx: [['stun', .5]], up: { d: 10 }, pool: ['highflyer', 'tecnico'] });
C('rolling_elbow', 'Cotovelada Giratória', 'strike', 1, 'U', { d: 8, p: 'head', fx: [['stun', .35]], up: { d: 10 }, pool: ['brawler', 'showman', 'tecnico'] });
C('boom_knee', 'Joelhada Explosiva', 'strike', 2, 'E', { d: 15, p: 'head', fx: [['stun', .5], ['down', .4]], hype: 15, up: { d: 18 }, pool: ['brawler', 'showman'] });
C('forearms', 'Antebraços em Sequência', 'strike', 2, 'U', { d: 4, hits: 3, p: 'head', fx: [['stun', .3]], up: { d: 5 }, pool: ['brawler', 'tecnico'] });
C('corner_chops', 'Chops no Corner', 'strike', 1, 'C', { d: 3, hits: 3, p: 'torso', req: { op: ['corner'] }, hype: 10, up: { d: 4 }, pool: ['brawler', 'showman'] });
C('palm', 'Golpe de Palma', 'strike', 1, 'U', { d: 7, p: 'head', fx: [['stun', .4]], up: { d: 9 }, pool: ['powerhouse', 'tecnico'] });
C('pele', 'Chute Pelé', 'strike', 2, 'R', { d: 12, p: 'head', fx: [['down', .5]], hype: 14, up: { d: 15 }, pool: ['highflyer', 'tecnico'] });
C('spin_kick', 'Chute Giratório', 'strike', 1, 'U', { d: 9, p: 'torso', up: { d: 11 }, pool: ['highflyer', 'tecnico', 'showman'] });
C('knee_lift', 'Joelhada no Estômago', 'strike', 0, 'C', { d: 4, p: 'torso', fx: [['opStam', -8]], up: { d: 5, fx: [['opStam', -12]] }, pool: ALL });
C('shoulder', 'Ombrada', 'strike', 1, 'C', { d: 6, p: 'torso', fx: [['down', .35]], up: { d: 8 }, pool: ['powerhouse', 'brawler'] });

/* ---------------- AGARRÕES ---------------- */
C('body_slam', 'Body Slam', 'grapple', 1, 'C', { d: 7, p: 'torso', fx: [['down', 1]], up: { d: 9 }, pool: ALL });
C('snap_suplex', 'Snap Suplex', 'grapple', 1, 'C', { d: 8, p: 'torso', mom: 10, up: { d: 10 }, pool: ['tecnico', 'submission', 'showman'] });
C('german', 'Suplex Alemão', 'grapple', 2, 'U', { d: 12, p: 'torso', mom: 15, fx: [['down', 1]], up: { d: 15 }, pool: ['tecnico', 'submission', 'powerhouse'] });
C('ddt', 'DDT', 'grapple', 2, 'U', { d: 11, p: 'head', fx: [['stun', .4], ['down', 1]], up: { d: 13 }, pool: ['tecnico', 'hardcore', 'showman'] });
C('powerbomb', 'Powerbomb', 'grapple', 3, 'R', { d: 17, p: 'torso', fx: [['down', 1]], hype: 15, up: { d: 20 }, pool: ['powerhouse', 'hardcore'] });
C('piledriver', 'Piledriver', 'grapple', 3, 'E', { d: 16, p: 'head', fx: [['stun', .65], ['down', 1]], hype: 18, up: { d: 19 }, pool: ['powerhouse', 'brawler', 'hardcore'] });
C('irish_corner', 'Irish Whip', 'grapple', 0, 'C', { fx: [['opPos', 'corner']], mom: 4, txt: 'Manda o oponente para o corner.', up: { fx: [['opPos', 'corner'], ['draw', 1]] }, pool: ALL });
C('irish_ropes', 'Jogar nas Cordas', 'grapple', 0, 'C', { fx: [['opPos', 'ropes']], mom: 4, txt: 'Manda o oponente para as cordas.', up: { fx: [['opPos', 'ropes'], ['draw', 1]] }, pool: ALL });
C('backbreaker', 'Backbreaker', 'grapple', 1, 'U', { d: 8, p: 'torso', fx: [['stun', .2]], up: { d: 10 }, pool: ['powerhouse', 'tecnico'] });
C('brainbuster', 'Brainbuster', 'grapple', 2, 'R', { d: 13, p: 'head', fx: [['stun', .3], ['down', 1]], up: { d: 16 }, pool: ['tecnico', 'submission'] });
C('throw_out', 'Jogar pra Fora', 'grapple', 1, 'C', { d: 4, p: 'torso', req: { op: ['ropes', 'corner'] }, fx: [['opPos', 'outside']], up: { d: 6 }, pool: ['brawler', 'hardcore', 'powerhouse'] });
C('superplex', 'Superplex', 'grapple', 3, 'R', { d: 16, p: 'torso', req: { op: ['corner'] }, fx: [['down', 1], ['selfDmg', 3], ['bothPos', 'center']], hype: 18, up: { d: 19 }, pool: ['tecnico', 'powerhouse'] });
C('fallaway', 'Fallaway Slam', 'grapple', 1, 'C', { d: 8, p: 'torso', fx: [['down', .5]], up: { d: 10 }, pool: ['powerhouse', 'brawler'] });
C('headlock', 'Headlock Apertado', 'grapple', 0, 'C', { d: 3, p: 'head', fx: [['opStam', -10]], up: { d: 4, fx: [['opStam', -15]] }, pool: ['tecnico', 'submission'] });
C('vertical', 'Suplex Vertical Demorado', 'grapple', 2, 'U', { d: 11, p: 'torso', hype: 18, fx: [['down', 1]], up: { d: 13 }, pool: ['powerhouse', 'showman'] });
C('spinebuster', 'Spinebuster', 'grapple', 2, 'U', { d: 11, p: 'torso', fx: [['down', 1]], up: { d: 13 }, pool: ['powerhouse', 'brawler', 'showman'] });
C('chokeslam', 'Chokeslam', 'grapple', 2, 'R', { d: 13, p: 'torso', hype: 10, fx: [['down', 1]], up: { d: 15 }, pool: ['powerhouse'] });
C('arm_drag', 'Arm Drag', 'grapple', 0, 'C', { d: 3, p: 'arms', mom: 6, fx: [['opStam', -5]], up: { d: 4, fx: [['opStam', -5], ['draw', 1]] }, pool: ['tecnico', 'highflyer', 'submission'] });
C('snapmare', 'Snapmare', 'grapple', 1, 'C', { d: 4, p: 'head', fx: [['down', 1]], up: { d: 5, c: 0 }, pool: ['tecnico', 'submission'] });
C('german_chain', 'Alemães em Série', 'grapple', 3, 'E', { d: 6, hits: 3, p: 'torso', mom: 25, fx: [['down', 1]], hype: 18, up: { d: 7 }, pool: ['tecnico', 'submission'] });
C('northern', 'Suplex Northern Lights', 'grapple', 1, 'U', { d: 8, p: 'torso', fx: [['pinBoost', .1]], up: { d: 10 }, pool: ['tecnico'] });
C('samoan', 'Samoan Drop', 'grapple', 2, 'U', { d: 11, p: 'torso', fx: [['down', 1]], up: { d: 13 }, pool: ['powerhouse', 'brawler'] });
C('gutwrench', 'Gutwrench Powerbomb', 'grapple', 3, 'R', { d: 16, p: 'torso', fx: [['down', 1]], up: { d: 18 }, pool: ['powerhouse', 'tecnico'] });
C('tiger_driver', 'Tiger Driver', 'grapple', 3, 'E', { d: 18, p: 'head', fx: [['down', 1], ['stun', .5]], hype: 20, up: { d: 21 }, pool: ['tecnico', 'powerhouse'] });
C('fireman', "Fireman's Carry", 'grapple', 1, 'C', { d: 6, p: 'torso', fx: [['down', 1]], up: { d: 8 }, pool: ['tecnico', 'powerhouse'] });
C('neckbreaker', 'Neckbreaker', 'grapple', 1, 'C', { d: 7, p: 'head', fx: [['down', .5]], up: { d: 9 }, pool: ALL });
C('side_slam', 'Side Slam', 'grapple', 1, 'C', { d: 8, p: 'torso', fx: [['down', .6]], up: { d: 10 }, pool: ['powerhouse', 'brawler'] });

/* ---------------- AÉREOS ---------------- */
C('climb', 'Escalada Rápida', 'aerial', 0, 'C', { req: { sp: IN_RING }, fx: [['selfPos', 'top'], ['draw', 1]], txt: 'Você sobe no topo do corner.', up: { fx: [['selfPos', 'top'], ['draw', 1], ['mom', 6]] }, pool: ['highflyer', 'showman'] });
C('moonsault', 'Moonsault', 'aerial', 3, 'R', { d: 18, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .2, mdmg: 6, hype: 20, up: { d: 22 }, pool: ['highflyer'] });
C('crossbody', 'Crossbody do Topo', 'aerial', 2, 'U', { d: 11, p: 'torso', req: { sp: ['top'] }, miss: .1, mdmg: 3, fx: [['down', .4]], hype: 10, up: { d: 13 }, pool: ['highflyer', 'showman'] });
C('top_elbow', 'Cotovelada do Topo', 'aerial', 2, 'U', { d: 13, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .15, mdmg: 4, hype: 14, up: { d: 16 }, pool: ['highflyer', 'showman', 'hardcore'] });
C('frog', 'Frog Splash', 'aerial', 3, 'R', { d: 17, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .2, mdmg: 5, hype: 18, up: { d: 20 }, pool: ['highflyer'] });
C('springboard', 'Springboard Cutter', 'aerial', 2, 'R', { d: 12, p: 'head', req: { sp: ['ropes'] }, fx: [['stun', .4], ['down', 1]], hype: 16, up: { d: 15 }, pool: ['highflyer'] });
C('tope', 'Tope Suicida', 'aerial', 2, 'U', { d: 12, p: 'torso', req: { op: ['outside'], sp: IN_RING }, fx: [['selfPos', 'outside']], miss: .15, mdmg: 5, hype: 22, up: { d: 14 }, pool: ['highflyer', 'hardcore'] });
C('plancha', 'Plancha', 'aerial', 2, 'C', { d: 9, p: 'torso', req: { op: ['outside'], sp: IN_RING }, fx: [['selfPos', 'outside']], miss: .1, mdmg: 4, hype: 15, up: { d: 11 }, pool: ['highflyer', 'showman'] });
C('missile', 'Dropkick do Topo', 'aerial', 2, 'U', { d: 11, p: 'torso', req: { sp: ['top'] }, fx: [['down', .3]], miss: .08, mdmg: 3, up: { d: 13 }, pool: ['highflyer', 'tecnico'] });
C('ssp', 'Shooting Star Press', 'aerial', 3, 'E', { d: 20, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .3, mdmg: 8, hype: 30, up: { d: 24 }, pool: ['highflyer'] });
C('splash450', '450 Splash', 'aerial', 3, 'E', { d: 19, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .25, mdmg: 7, hype: 26, up: { d: 23 }, pool: ['highflyer'] });
C('rana', 'Hurracanrana', 'aerial', 1, 'U', { d: 8, p: 'head', fx: [['down', .5]], hype: 8, up: { d: 10 }, pool: ['highflyer'] });
C('top_rana', 'Hurracanrana do Topo', 'aerial', 2, 'R', { d: 12, p: 'head', req: { op: ['corner'] }, fx: [['down', 1], ['opPos', 'center']], hype: 15, up: { d: 15 }, pool: ['highflyer'] });
C('diving_hb', 'Cabeçada Mergulhadora', 'aerial', 2, 'U', { d: 14, p: 'torso', req: { sp: ['top'], os: 'down' }, fx: [['selfDmg', 3]], miss: .15, mdmg: 5, hype: 14, up: { d: 17 }, pool: ['hardcore', 'brawler'] });
C('senton', 'Senton do Topo', 'aerial', 2, 'U', { d: 13, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .15, mdmg: 4, hype: 14, up: { d: 16 }, pool: ['hardcore', 'highflyer'] });
C('coast', 'Coast to Coast', 'aerial', 3, 'E', { d: 16, p: 'head', req: { op: ['corner'] }, miss: .2, mdmg: 6, hype: 30, up: { d: 20 }, pool: ['highflyer', 'hardcore'] });
C('run_cross', 'Crossbody Corrido', 'aerial', 1, 'C', { d: 6, p: 'torso', fx: [['down', .3]], up: { d: 8 }, pool: ['highflyer', 'showman'] });
C('sb_moon', 'Springboard Moonsault', 'aerial', 2, 'R', { d: 12, p: 'torso', req: { sp: ['ropes'] }, fx: [['down', .4]], hype: 18, up: { d: 15 }, pool: ['highflyer'] });
C('tornado_ddt', 'Tornado DDT', 'aerial', 2, 'U', { d: 11, p: 'head', fx: [['stun', .35], ['down', 1]], hype: 12, up: { d: 13 }, pool: ['highflyer', 'tecnico'] });
C('corkscrew', 'Corkscrew Moonsault', 'aerial', 3, 'E', { d: 20, p: 'torso', req: { sp: ['top'], os: 'down' }, miss: .25, mdmg: 7, hype: 28, excl: 'mexico', up: { d: 24 } });
C('tornillo', 'Tornillo', 'aerial', 2, 'R', { d: 13, p: 'torso', req: { op: ['outside'], sp: IN_RING }, fx: [['selfPos', 'outside']], hype: 25, miss: .12, mdmg: 4, excl: 'mexico', up: { d: 16 } });
C('con_hilo', 'Topé con Hilo', 'aerial', 2, 'E', { d: 15, p: 'torso', req: { op: ['outside'], sp: IN_RING }, fx: [['selfPos', 'outside']], hype: 30, miss: .15, mdmg: 5, excl: 'mexico', up: { d: 18 } });
C('tijera', 'Tijera', 'aerial', 1, 'R', { d: 8, p: 'head', fx: [['opPos', 'ropes'], ['down', .5]], hype: 10, excl: 'mexico', up: { d: 10 } });

/* ---------------- SUBMISSÕES ---------------- */
C('arm_bar', 'Chave de Braço', 'sub', 2, 'U', { d: 6, p: 'arms', sub: { turns: 2, power: 1 }, up: { d: 8 }, pool: ['submission', 'tecnico'] });
C('boston', 'Caranguejo (Boston Crab)', 'sub', 2, 'U', { d: 6, p: 'legs', req: { os: 'down' }, sub: { turns: 2, power: 1.1 }, up: { d: 8 }, pool: ['submission', 'tecnico', 'powerhouse'] });
C('sleeper', 'Mata-Leão', 'sub', 2, 'U', { d: 5, p: 'head', sub: { turns: 2, power: 1 }, fx: [['opStam', -20]], up: { d: 7 }, pool: ['submission', 'tecnico', 'brawler'] });
C('sharpshooter', 'Sharpshooter', 'sub', 2, 'R', { d: 7, p: 'legs', req: { os: 'down' }, sub: { turns: 2, power: 1.25 }, up: { d: 9 }, pool: ['submission', 'tecnico'] });
C('crossface', 'Crossface', 'sub', 2, 'R', { d: 7, p: 'head', sub: { turns: 2, power: 1.25 }, up: { d: 9 }, pool: ['submission'] });
C('figure4', 'Figura Quatro', 'sub', 3, 'R', { d: 8, p: 'legs', req: { os: 'down' }, sub: { turns: 3, power: 1.2 }, hype: 10, up: { d: 10 }, pool: ['submission', 'showman', 'tecnico'] });
C('ankle', 'Chave de Tornozelo', 'sub', 2, 'U', { d: 7, p: 'legs', sub: { turns: 2, power: 1.15 }, up: { d: 9 }, pool: ['submission', 'tecnico'] });
C('kimura', 'Kimura', 'sub', 2, 'R', { d: 8, p: 'arms', sub: { turns: 2, power: 1.25 }, up: { d: 10 }, pool: ['submission'] });
C('stf', 'STF', 'sub', 2, 'U', { d: 6, p: 'head', req: { os: 'down' }, sub: { turns: 2, power: 1.1 }, up: { d: 8 }, pool: ['submission', 'tecnico'] });
C('dragon_sleeper', 'Dragon Sleeper', 'sub', 3, 'E', { d: 9, p: 'head', sub: { turns: 2, power: 1.4 }, up: { d: 11 }, pool: ['submission'] });
C('camel', 'Camel Clutch', 'sub', 2, 'U', { d: 6, p: 'torso', req: { os: 'down' }, sub: { turns: 2, power: 1.1 }, up: { d: 8 }, pool: ['submission', 'powerhouse'] });
C('triangle', 'Triângulo', 'sub', 2, 'R', { d: 8, p: 'head', sub: { turns: 2, power: 1.3 }, up: { d: 10 }, pool: ['submission'] });
C('heel_hook', 'Chave de Calcanhar', 'sub', 3, 'E', { d: 10, p: 'legs', req: { os: 'down' }, sub: { turns: 2, power: 1.5 }, up: { d: 12 }, pool: ['submission'] });
C('abdominal', 'Abdominal Stretch', 'sub', 1, 'C', { d: 4, p: 'torso', sub: { turns: 1, power: .9 }, up: { d: 6 }, pool: ['submission', 'tecnico', 'showman'] });
C('octopus', 'Polvo (Octopus)', 'sub', 2, 'E', { d: 9, p: 'torso', sub: { turns: 2, power: 1.4 }, excl: 'japan', up: { d: 11 } });

/* ---------------- CONTRA-ATAQUES (jogados no turno do oponente) ---------------- */
C('reversal', 'Reversão!', 'counter', 1, 'U', { ctr: { vs: ['grapple'], cancel: true, reflect: .5 }, up: { ctr: { vs: ['grapple'], cancel: true, reflect: .75 } }, pool: ALL });
C('block', 'Bloqueio', 'counter', 1, 'C', { ctr: { vs: ['strike'], reduce: .3 }, up: { ctr: { vs: ['strike'], reduce: .1 } }, pool: ALL });
C('counter_punch', 'Contragolpe', 'counter', 1, 'U', { ctr: { vs: ['strike'], cancel: true, dmg: 6, part: 'head' }, up: { ctr: { vs: ['strike'], cancel: true, dmg: 8, part: 'head' } }, pool: ['brawler', 'tecnico', 'showman'] });
C('catch_air', 'Pegar no Ar', 'counter', 1, 'R', { ctr: { vs: ['aerial'], cancel: true, dmg: 10, part: 'torso', down: true }, up: { ctr: { vs: ['aerial'], cancel: true, dmg: 13, part: 'torso', down: true } }, pool: ['powerhouse', 'tecnico', 'brawler'] });
C('sub_escape', 'Escapada Técnica', 'counter', 0, 'C', { ctr: { vs: ['sub'], cancel: true }, up: { ctr: { vs: ['sub'], cancel: true, draw: 1 } }, pool: ['tecnico', 'submission', 'highflyer'] });
C('dodge', 'Esquiva', 'counter', 1, 'C', { ctr: { vs: ['strike', 'aerial'], cancel: true, chance: .65 }, up: { ctr: { vs: ['strike', 'aerial'], cancel: true, chance: .8 } }, pool: ['highflyer', 'showman', 'tecnico'] });
C('rollup_rev', 'Pin Invertido', 'counter', 1, 'R', { ctr: { vs: ['pin'], cancel: true, pin: .15 }, up: { ctr: { vs: ['pin'], cancel: true, pin: .25 } }, pool: ['tecnico', 'highflyer', 'showman'] });
C('no_cheat', 'Malandro Não!', 'counter', 0, 'U', { ctr: { vs: ['cheat'], cancel: true, heat: 15 }, up: { ctr: { vs: ['cheat'], cancel: true, heat: 25, dmg: 4, part: 'head' } }, pool: ['tecnico', 'showman', 'submission'] });
C('fin_rev', 'Reversão de Finalizador', 'counter', 2, 'E', { ctr: { vs: ['fin', 'sig'], cancel: true, dmg: 12, part: 'head' }, up: { ctr: { vs: ['fin', 'sig'], cancel: true, dmg: 15, part: 'head' } }, pool: ALL });
C('counter_suplex', 'Contra-Suplex', 'counter', 2, 'R', { ctr: { vs: ['grapple'], cancel: true, dmg: 10, part: 'torso', down: true }, up: { ctr: { vs: ['grapple'], cancel: true, dmg: 13, part: 'torso', down: true } }, pool: ['tecnico', 'powerhouse'] });
C('duck', 'Abaixar!', 'counter', 0, 'C', { ctr: { vs: ['strike'], cancel: true, chance: .5 }, up: { ctr: { vs: ['strike'], cancel: true, chance: .65 } }, pool: ALL });
C('sidestep', 'Sair da Frente', 'counter', 1, 'U', { ctr: { vs: ['aerial'], cancel: true, self: 6 }, up: { ctr: { vs: ['aerial'], cancel: true, self: 9 } }, pool: ['tecnico', 'brawler', 'showman'] });
C('kick_weapon', 'Chutar a Arma', 'counter', 1, 'U', { ctr: { vs: ['weapon'], cancel: true, dmg: 5, part: 'torso' }, up: { ctr: { vs: ['weapon'], cancel: true, dmg: 8, part: 'torso' } }, pool: ['hardcore', 'brawler'] });

/* ---------------- DEFESA ---------------- */
C('guard', 'Guarda Alta', 'defense', 1, 'C', { fx: [['block', 8]], up: { fx: [['block', 12]] }, pool: ALL });
C('roll_out', 'Rolando pra Fora', 'defense', 1, 'C', { fx: [['dodge'], ['stam', 20]], hype: -10, txt: 'Desvia do próximo golpe.', up: { fx: [['dodge'], ['stam', 30]] }, pool: ALL });
C('breathe', 'Recuperar o Fôlego', 'defense', 0, 'C', { fx: [['stam', 25]], up: { fx: [['stam', 35]] }, pool: ALL });
C('rope_grab', 'Agarrar nas Cordas', 'defense', 1, 'U', { fx: [['selfPos', 'ropes'], ['rope']], txt: 'O próximo pin ou submissão contra você é anulado.', up: { fx: [['selfPos', 'ropes'], ['rope'], ['block', 4]] }, pool: ['tecnico', 'showman', 'submission'] });
C('second_wind', 'Segundo Fôlego', 'defense', 2, 'R', { fx: [['heal', 8], ['stam', 15], ['clearEx']], up: { fx: [['heal', 12], ['stam', 20], ['clearEx']] }, pool: ALL });
C('brace', 'Firmar a Base', 'defense', 1, 'U', { fx: [['block', 6], ['brace']], txt: 'Não pode ficar Caído até seu próximo turno.', up: { fx: [['block', 9], ['brace']] }, pool: ['powerhouse', 'brawler'] });
C('no_pain', 'Não Sente Dor', 'defense', 1, 'E', { req: { hpBelow: 50 }, fx: [['fury', 2], ['block', 5], ['clearStun']], hype: 15, up: { fx: [['fury', 2], ['block', 8], ['clearStun']] }, pool: ['powerhouse', 'hardcore', 'brawler'] });
C('tape', 'Enfaixar', 'defense', 1, 'U', { fx: [['fixPart', 15]], txt: 'Reduz o dano da parte mais machucada.', up: { fx: [['fixPart', 25]] }, pool: ALL });
C('spirit', 'Espírito de Luta', 'defense', 1, 'E', { req: { hpBelow: 35 }, fx: [['heal', 10], ['fury', 2], ['mom', 20]], hype: 20, excl: 'japan', up: { fx: [['heal', 14], ['fury', 2], ['mom', 25]] } });
C('stall', 'Ganhar Tempo', 'defense', 0, 'C', { fx: [['stam', 10], ['opMom', -5]], hype: -5, up: { fx: [['stam', 15], ['opMom', -10]] }, pool: ['showman', 'tecnico'] });

/* ---------------- PROVOCAÇÕES ---------------- */
C('crowd_taunt', 'Provocação à Torcida', 'taunt', 1, 'C', { mom: 20, hype: 12, txt: 'Heel: a torcida vaia, mas o momentum sobe igual.', up: { mom: 28 }, pool: ALL });
C('pose', 'Pose Arrogante', 'taunt', 0, 'C', { mom: 10, hype: 5, up: { mom: 14 }, pool: ['showman', 'powerhouse', 'brawler'] });
C('trash_talk', 'Xingar o Oponente', 'taunt', 1, 'U', { mom: 15, fx: [['opStam', -10]], up: { mom: 20, fx: [['opStam', -15]] }, pool: ALL });
C('pump', 'Inflar a Torcida', 'taunt', 1, 'U', { mom: 10, hype: 25, fx: [['fury', 1]], up: { hype: 32 }, pool: ['showman', 'brawler', 'hardcore'] });
C('mock_fin', 'Imitar o Finalizador', 'taunt', 1, 'R', { mom: 30, fx: [['opMom', -20]], up: { fx: [['opMom', -30]] }, pool: ['showman'] });
C('ear', 'Ouçam a Torcida!', 'taunt', 2, 'R', { mom: 35, hype: 20, up: { mom: 45 }, pool: ['showman'] });
C('stare', 'Encarada', 'taunt', 0, 'C', { mom: 8, hype: 5, fx: [['draw', 1]], up: { mom: 12 }, pool: ALL });
C('catchphrase', 'Frase de Efeito', 'taunt', 1, 'E', { mom: 10, hype: 22, fx: [['chaMom']], txt: 'Momentum extra = Carisma ÷ 3.', up: { hype: 30 }, pool: ['showman'] });
C('dance', 'Dancinha', 'taunt', 1, 'U', { mom: 12, hype: 18, up: { mom: 16, hype: 22 }, pool: ['showman', 'highflyer'] });
C('kiss', 'Mandar Beijo pro Rival', 'taunt', 0, 'U', { mom: 8, hype: 8, fx: [['opMom', -10]], up: { fx: [['opMom', -15]] }, pool: ['showman'] });

/* ---------------- PIN ---------------- */
C('pin', 'Tentativa de Pin', 'pin', 1, 'C', { pin: 0, txt: 'A chance de vitória aumenta conforme a vida do oponente cai.', up: { pin: .08 }, pool: ALL });
C('rollup', 'Rollup Surpresa', 'pin', 1, 'U', { pin: .08, up: { pin: .14 }, pool: ALL });
C('small_package', 'Small Package', 'pin', 1, 'R', { pin: .15, up: { pin: .22 }, pool: ['tecnico', 'highflyer', 'showman'] });
C('bridge_pin', 'Pin em Ponte', 'pin', 2, 'R', { pin: .2, req: { os: 'down' }, up: { pin: .28 }, pool: ['tecnico', 'submission'] });
C('jackknife', 'Jackknife Pin', 'pin', 2, 'U', { pin: .15, req: { os: 'down' }, up: { pin: .22 }, pool: ['powerhouse', 'tecnico'] });
C('magistral', 'La Magistral', 'pin', 1, 'E', { pin: .25, excl: 'mexico', up: { pin: .32 } });
C('hook_leg', 'Pin com Perna Presa', 'pin', 1, 'C', { pin: .05, req: { os: 'down' }, up: { pin: .1 }, pool: ALL });

/* ---------------- TRAPAÇAS ---------------- */
C('eye_poke', 'Dedo no Olho', 'cheat', 0, 'U', { fx: [['blind', 1], ['opEnergy', -1]], heat: 30, txt: 'Cego: 50% de chance de errar o próximo golpe.', up: { heat: 22 }, pool: ['heel'] });
C('low_blow', 'Golpe Baixo', 'cheat', 1, 'U', { d: 8, p: 'torso', fx: [['stun', 1]], heat: 40, up: { d: 10, heat: 34 }, pool: ['heel'] });
C('rope_choke', 'Enforcar na Corda', 'cheat', 1, 'C', { d: 6, p: 'head', req: { op: ['ropes'] }, fx: [['opStam', -15]], heat: 25, up: { d: 8 }, pool: ['heel'] });
C('distract', 'Distrair o Juiz', 'cheat', 1, 'U', { fx: [['distract']], mom: 5, heat: 10, txt: 'Suas trapaças não são vistas até o fim do turno.', up: { c: 0 }, pool: ['heel'] });
C('tights', 'Puxar o Calção no Pin', 'cheat', 1, 'U', { pin: .25, heat: 20, up: { pin: .32 }, pool: ['heel'] });
C('brass', 'Soco Inglês Escondido', 'cheat', 2, 'R', { d: 14, p: 'head', fx: [['stun', .6]], heat: 45, up: { d: 17 }, pool: ['heel'] });
C('powder', 'Pó nos Olhos', 'cheat', 1, 'R', { fx: [['blind', 2]], heat: 35, excl: 'mexico', up: { heat: 28 } });
C('mist', 'Névoa Verde', 'cheat', 1, 'E', { fx: [['blind', 2], ['stun', 1]], heat: 40, excl: 'japan', up: { heat: 32 } });
C('hair_pull', 'Puxão de Cabelo', 'cheat', 0, 'C', { d: 3, p: 'head', fx: [['opStam', -5]], heat: 15, up: { d: 4 }, pool: ['heel'] });
C('fake_injury', 'Fingir Lesão', 'cheat', 1, 'R', { fx: [['opEnergy', -2], ['block', 5]], heat: 15, up: { heat: 10 }, pool: ['heel'] });
C('ref_shove', 'Empurrar o Juiz', 'cheat', 1, 'R', { fx: [['refBump']], heat: 50, txt: 'Nocauteia o juiz por 2 rodadas (ninguém conta pin).', up: { heat: 40 }, pool: ['heel'] });
C('belt_shot', 'Cinturada', 'cheat', 2, 'E', { d: 16, p: 'head', fx: [['down', 1]], heat: 60, hype: 15, up: { d: 19 }, pool: ['heel'] });

/* ---------------- ARMAS / AMBIENTE ---------------- */
C('chair', 'Cadeirada de Aço', 'weapon', 2, 'R', { d: 15, p: 'head', fx: [['bleed', .7]], hype: 20, wpn: true, up: { d: 18 }, pool: ['hardcore', 'heel'] });
C('kendo', 'Bastão de Kendo', 'weapon', 1, 'U', { d: 10, p: 'torso', fx: [['bleed', .3]], wpn: true, up: { d: 12 }, pool: ['hardcore'] });
C('trash_can', 'Lata de Lixo', 'weapon', 1, 'C', { d: 8, p: 'head', wpn: true, hype: 8, up: { d: 10 }, pool: ['hardcore'] });
C('table_set', 'Montar Mesa', 'weapon', 1, 'C', { fx: [['table']], env: true, txt: 'Com a mesa montada, agarrões fortes e aéreos podem mandar o oponente ATRAVÉS DA MESA.', up: { c: 0 }, pool: ['hardcore'] });
C('table_spot', 'Através da Mesa!', 'weapon', 2, 'R', { d: 16, p: 'torso', req: { table: true }, fx: [['down', 1], ['breakTable']], hype: 30, env: true, up: { d: 19 }, pool: ['hardcore'] });
C('ladder_set', 'Montar Escada', 'weapon', 1, 'C', { fx: [['ladder']], env: true, up: { c: 0 }, pool: ['hardcore', 'highflyer'] });
C('ladder_hit', 'Escadada', 'weapon', 2, 'U', { d: 13, p: 'head', wpn: true, fx: [['stun', .4]], hype: 14, up: { d: 15 }, pool: ['hardcore'] });
C('ladder_climb', 'Subir na Escada', 'weapon', 1, 'C', { req: { ladder: true }, fx: [['climb', 40]], env: true, txt: 'Avança 40% rumo ao objeto (luta de Escada).', up: { fx: [['climb', 50]] }, pool: ['highflyer', 'hardcore'] });
C('steps', 'Degraus de Aço', 'weapon', 2, 'R', { d: 14, p: 'torso', req: { sp: ['outside'], op: ['outside'] }, fx: [['bleed', .4]], wpn: true, hype: 18, up: { d: 17 }, pool: ['hardcore'] });
C('barbed', 'Taco com Arame Farpado', 'weapon', 2, 'E', { d: 16, p: 'torso', fx: [['bleed', 1]], hype: 25, wpn: true, up: { d: 19 }, pool: ['hardcore'] });
C('tacks', 'Tachinhas', 'weapon', 2, 'E', { d: 12, p: 'torso', fx: [['bleed', 1], ['down', 1]], hype: 30, wpn: true, up: { d: 15 }, pool: ['hardcore'] });
C('cage_climb', 'Escalar a Jaula', 'weapon', 1, 'C', { req: { match: 'cage' }, fx: [['climb', 40]], env: true, txt: 'Avança 40% na fuga da jaula.', up: { fx: [['climb', 50]] }, pool: ['highflyer', 'hardcore'] });
C('cage_slam', 'Arremesso na Grade', 'weapon', 1, 'U', { d: 9, p: 'head', req: { match: 'cage' }, fx: [['stun', .3]], env: true, up: { d: 11 }, pool: ['hardcore', 'brawler'] });
C('bell_hit', 'Sino do Ringue', 'weapon', 1, 'R', { d: 12, p: 'head', fx: [['stun', .5]], wpn: true, up: { d: 14 }, pool: ['hardcore', 'heel'] });

/* ---------------- TAG ---------------- */
C('hot_tag', 'Hot Tag', 'tag', 1, 'U', { req: { partner: true }, fx: [['tag', 1, 20]], txt: 'Seu parceiro entra com +1 de energia e +20 de momentum.', up: { c: 0 }, pool: ALL });
C('quick_tag', 'Troca Rápida', 'tag', 0, 'C', { req: { partner: true }, fx: [['tag', 0, 5]], txt: 'Troca com o parceiro.', pool: ALL });
C('double_team', 'Golpe em Dupla', 'tag', 2, 'U', { d: 14, p: 'torso', req: { partner: true }, fx: [['down', 1]], hype: 14, up: { d: 17 }, pool: ALL });
C('double_suplex', 'Suplex Duplo', 'tag', 2, 'R', { d: 16, p: 'torso', req: { partner: true }, fx: [['down', 1]], hype: 16, up: { d: 19 }, pool: ALL });
C('tag_fin', 'Finalizador em Dupla', 'tag', 2, 'E', { d: 20, p: 'torso', req: { partner: true, mom: 60 }, momCost: 40, fx: [['down', 1], ['pinBoost', .25]], hype: 25, up: { d: 24 }, pool: ALL });
C('partner_distract', 'Parceiro Distrai o Juiz', 'tag', 0, 'U', { req: { partner: true }, fx: [['distract']], pool: ['heel'] });
C('trios_combo', 'Combo de Trio', 'tag', 3, 'E', { d: 22, p: 'torso', req: { partner: true, partners: 2 }, fx: [['down', 1]], hype: 30, up: { d: 26 }, pool: ALL });
C('partner_save', 'Salvamento do Parceiro', 'tag', 1, 'U', { req: { partner: true }, ctr: { vs: ['pin', 'sub'], cancel: true }, txt: 'Seu parceiro invade e quebra o pin ou a submissão.', up: { c: 0 }, pool: ALL });

/* ---------------- FORA DO RINGUE ---------------- */
C('barricade', 'Arremesso na Barricada', 'outside', 1, 'C', { d: 9, p: 'torso', req: { sp: ['outside'], op: ['outside'] }, up: { d: 11 }, pool: ['brawler', 'hardcore'] });
C('apron', 'Golpe no Apron', 'outside', 2, 'R', { d: 14, p: 'torso', req: { op: ['ropes', 'outside'] }, fx: [['down', 1]], hype: 15, txt: 'A parte mais dura do ringue!', up: { d: 17 }, pool: ['brawler', 'tecnico', 'hardcore'] });
C('announce', 'Mesa dos Comentaristas', 'outside', 3, 'E', { d: 18, p: 'torso', req: { sp: ['outside'], op: ['outside'] }, fx: [['down', 1]], hype: 30, up: { d: 22 }, pool: ['hardcore', 'brawler', 'powerhouse'] });
C('post', 'Arremesso no Poste', 'outside', 1, 'U', { d: 10, p: 'head', req: { sp: ['outside'], op: ['outside'] }, fx: [['bleed', .3]], up: { d: 12 }, pool: ['brawler', 'hardcore'] });
C('back_in', 'Voltar ao Ringue', 'outside', 0, 'C', { req: { sp: ['outside'] }, fx: [['selfPos', 'center'], ['draw', 1]], txt: 'Você volta para dentro do ringue.', up: { fx: [['selfPos', 'center'], ['draw', 1], ['stam', 10]] }, pool: ALL });
C('brawl', 'Briga na Plateia', 'outside', 1, 'U', { d: 8, p: 'head', req: { sp: ['outside'], op: ['outside'] }, hype: 20, up: { d: 10 }, pool: ['brawler', 'hardcore'] });
C('drag_out', 'Puxar pra Fora', 'outside', 1, 'C', { d: 3, p: 'torso', fx: [['opPos', 'outside'], ['selfPos', 'outside']], txt: 'Os dois vão para fora do ringue.', up: { d: 5 }, pool: ['brawler', 'hardcore'] });

/* Exclusivas de excursão (Japão: strong style) */
C('strong_chop', 'Chop Strong Style', 'strike', 1, 'R', { d: 9, p: 'torso', fx: [['opStam', -8]], hype: 12, excl: 'japan', up: { d: 11 } });
C('strong_lariat', 'Lariat Strong Style', 'strike', 2, 'E', { d: 15, p: 'torso', fx: [['down', 1]], hype: 18, excl: 'japan', up: { d: 18 } });

/* ---------- Assinatura e Finalizador (área especial, fora do baralho) ---------- */
const SPECIAL_KINDS = {
  sig: {
    strike: { d: 15, p: 'head', fx: [['stun', .6], ['down', .5]] },
    grapple: { d: 16, p: 'torso', fx: [['down', 1]] },
    aerial: { d: 17, p: 'torso', fx: [['down', 1]], miss: .1, mdmg: 4 },
    sub: { d: 8, p: 'legs', sub: { turns: 2, power: 1.5 } }
  },
  fin: {
    strike: { d: 25, p: 'head', fx: [['down', 1], ['stun', 1], ['pinBoost', .4]] },
    grapple: { d: 25, p: 'torso', fx: [['down', 1], ['pinBoost', .4]] },
    aerial: { d: 26, p: 'torso', fx: [['down', 1], ['pinBoost', .4]], miss: .08, mdmg: 6 },
    sub: { d: 10, p: 'legs', sub: { turns: 2, power: 2.2 } }
  }
};
const KIND_N = { strike: 'golpe', grapple: 'agarrão', aerial: 'aéreo', sub: 'submissão' };
function makeSpecial(slot, name, kind, plus) {
  const base = SPECIAL_KINDS[slot][kind] || SPECIAL_KINDS[slot].grapple;
  const c = Object.assign({ id: slot === 'sig' ? 'SIG' : 'FIN', n: name, t: slot, c: 0, r: slot === 'fin' ? 'L' : 'E', kind }, deepClone(base));
  c.req = { mom: slot === 'fin' ? 100 : 50 };
  c.momCost = slot === 'fin' ? 100 : 50;
  c.hype = slot === 'fin' ? 30 : 18;
  if (plus) c.d += slot === 'fin' ? 4 : 3;
  return c;
}

/* ---------- Instâncias: "id" ou "id+" ---------- */
function parseCode(code) { const plus = code.endsWith('+'); return { id: plus ? code.slice(0, -1) : code, plus }; }
function cardDef(code) {
  const { id, plus } = parseCode(code);
  const base = CARDS[id];
  if (!base) return null;
  if (!plus || !base.up) return plus ? Object.assign({}, base, { plus: true }) : base;
  return Object.assign({}, base, base.up, { plus: true, up: base.up });
}
function cardKind(c) { return c.kind || c.t; } // tipo "de ataque" usado por reações

/* ---------- Texto automático das cartas ---------- */
function condText(cond) {
  const [k, v] = cond.split(':');
  if (k === 'os') return 'o oponente estiver ' + (STATUS_N[v] || v);
  if (k === 'op') return 'o oponente estiver no ' + POS_N[v];
  return cond;
}
function cardLines(c) {
  const L = [];
  const r = c.req || {};
  const rq = [];
  if (r.sp) rq.push(r.sp === IN_RING ? 'você dentro do ringue' : 'você ' + (r.sp.length === 1 ? (r.sp[0] === 'top' ? 'no topo do corner' : 'no ' + POS_N[r.sp[0]]) : 'em ' + r.sp.map(p => POS_N[p]).join('/')));
  if (r.op) rq.push('oponente ' + r.op.map(p => (p === 'outside' ? 'fora do ringue' : 'no ' + POS_N[p])).join(' ou '));
  if (r.os) rq.push('oponente ' + STATUS_N[r.os]);
  if (r.mom && c.t !== 'sig' && c.t !== 'fin') rq.push(r.mom + ' de momentum');
  if (r.partner) rq.push(r.partners ? '2 parceiros' : 'parceiro');
  if (r.table) rq.push('mesa montada');
  if (r.ladder) rq.push('escada montada');
  if (r.match === 'cage') rq.push('luta na Jaula');
  if (r.hpBelow) rq.push(`vida abaixo de ${r.hpBelow}`);
  if (c.t === 'fin') rq.push('100 de momentum');
  if (c.t === 'sig') rq.push('50 de momentum');
  if (rq.length) L.push('<i>Exige: ' + rq.join('; ') + '.</i>');
  if (c.ctr) {
    const k = c.ctr; const vs = k.vs.map(v => (TYPES[v] ? TYPES[v].n : v)).join('/');
    let s = `<b>REAÇÃO</b> contra ${vs}: `;
    const p = [];
    if (k.chance) p.push(`${Math.round(k.chance * 100)}% de chance de anular`);
    else if (k.cancel) p.push('anula o ataque');
    if (k.reduce != null) p.push(`você sofre só ${Math.round(k.reduce * 100)}% do dano`);
    if (k.reflect) p.push(`devolve ${Math.round(k.reflect * 100)}% do dano`);
    if (k.dmg) p.push(`causa ${k.dmg} de dano`);
    if (k.down) p.push('deixa o atacante Caído');
    if (k.pin) p.push(`vira o pin a seu favor (+${Math.round(k.pin * 100)}%)`);
    if (k.heat) p.push(`+${k.heat} de Atenção do Juiz ao trapaceiro`);
    if (k.self) p.push(`o atacante se esborracha (${k.self} de dano)`);
    if (k.draw) p.push(`compra ${k.draw}`);
    L.push(s + p.join(', ') + '.');
  }
  if (c.sub) L.push(`${c.d} de dano (${PART_N[c.p]}) por turno, ${c.sub.turns} turno(s). Desistência cresce com o dano no(a) ${PART_N[c.p]}.`);
  else if (c.d) L.push(c.hits ? `${c.hits}× ${c.d} de dano (${PART_N[c.p]}).` : `${c.d} de dano (${PART_N[c.p] || 'geral'}).`);
  for (const b of c.bon || []) L.push(`+${b.d} se ${condText(b.if)}.`);
  for (const f of c.fx || []) {
    const [k, a, b] = f;
    const pc = a != null && a < 1 ? ` (${Math.round(a * 100)}%)` : '';
    const map = {
      down: `Deixa o oponente Caído${pc}.`, stun: `Atordoa${pc}.`, bleed: (Settings.d && !Settings.d.blood ? 'Causa Corte' : 'Causa Sangramento') + pc + '.',
      blind: 'Deixa o oponente Cego.', fury: `Você fica Furioso (${a}t).`, opPos: `Oponente vai para ${POS_N[a] === 'centro' ? 'o centro' : POS_N[a] === 'fora do ringue' ? 'fora do ringue' : 'o ' + POS_N[a]}.`,
      selfPos: a === 'top' ? '' : `Você vai para ${a === 'outside' ? 'fora do ringue' : a === 'center' ? 'o centro' : 'as ' + POS_N[a]}.`, bothPos: '', draw: `Compra ${a} carta${a > 1 ? 's' : ''}.`,
      energy: `+${a} de energia.`, opEnergy: `Oponente perde ${-a} de energia no próximo turno.`, heal: `Recupera ${a} de vida.`,
      stam: `+${a} de fôlego.`, opStam: `Oponente perde ${-a} de fôlego.`, block: `Bloqueia ${a} de dano.`, dodge: '', rope: '', brace: '',
      pinBoost: `+${Math.round(a * 100)}% de chance no próximo pin.`, opMom: `Oponente perde ${-a} de momentum.`, mom: `+${a} de momentum.`,
      distract: '', table: '', ladder: 'Monta a escada no ringue.', climb: '', breakTable: '', tag: '', clearEx: 'Remove Exausto.',
      clearStun: 'Remove Atordoado.', selfDmg: `Você sofre ${a}.`, fixPart: '', chaMom: '', refBump: '', opfury: ''
    };
    if (map[k]) L.push(map[k]);
  }
  if (c.t === 'pin' || c.pin != null && c.t === 'cheat') L.push(`Inicia a contagem${c.pin ? ` (+${Math.round(c.pin * 100)}%)` : ''}.`);
  if (c.mom && c.t !== 'grapple') L.push(`+${c.mom} de momentum.`);
  else if (c.mom && c.t === 'grapple' && c.mom >= 10) L.push(`+${c.mom} de momentum.`);
  if (c.hype > 0 && c.t === 'taunt') L.push(`+${c.hype} de hype.`);
  if (c.hype < 0) L.push(`${c.hype} de hype.`);
  if (c.miss) L.push(`Pode errar (${Math.round(c.miss * 100)}%). Se errar, você sofre ${c.mdmg || 0}.`);
  if (c.heat) L.push(`+${c.heat} de Atenção do Juiz.`);
  if (c.momCost && c.t === 'tag') L.push(`Gasta ${c.momCost} de momentum.`);
  if (c.wpn) L.push('<i>Com DQ: se o juiz vir, é desqualificação.</i>');
  if (c.env) L.push('<i>Só em lutas sem desqualificação.</i>');
  if (c.txt) L.push(c.txt);
  return L.filter(Boolean);
}

/* ---------- HTML de uma carta ---------- */
function cardHTML(codeOrDef, o = {}) {
  const c = typeof codeOrDef === 'string' ? cardDef(codeOrDef) : codeOrDef;
  if (!c) return '';
  const ty = TYPES[c.t];
  const cls = ['card', 't-' + c.t, 'r-' + c.r, o.size || '', c.plus ? 'up' : '', o.cls || '', o.dis ? 'dis' : '', o.sel ? 'sel' : '', o.locked ? 'locked' : '', o.anim && Settings.gfx('cardAnim') ? 'anim-in' : '', o.react ? 'react' : ''].filter(Boolean).join(' ');
  const cost = o.cost != null ? o.cost : c.c;
  const attrs = o.attrs || '';
  return `<div class="${cls}" ${attrs} style="${o.delay ? `animation-delay:${o.delay}ms` : ''}">
    <div class="cost">${c.t === 'fin' || c.t === 'sig' ? (c.t === 'fin' ? '★' : '½') : cost}</div><div class="rar" title="${RARITY[c.r]}"></div>
    ${c.plus ? '<div class="plus">+</div>' : ''}
    <div class="art">${ty.ic}</div>
    <div class="nm">${esc(c.n)}${c.plus ? '+' : ''}</div>
    <div class="tp">${ty.n} · ${RARITY[c.r]}</div>
    <div class="tx">${o.locked ? '' : cardLines(c).map(l => `<p>${l}</p>`).join('')}</div>
  </div>`;
}

/* ---------- Decks iniciais por estilo de luta ---------- */
const STYLES = {
  brawler: { n: 'Brawler', d: 'Briga de rua: socos, chops e muita pancadaria.', sig: 'Lariat Assinatura', sk: 'strike', fk: 'strike',
    stats: { str: 55, spd: 40, tec: 38, res: 55, cha: 45, resil: 55 },
    deck: ['jab', 'jab', 'clothesline', 'clothesline', 'chop', 'chop', 'headbutt', 'headbutt', 'knee_lift', 'body_slam', 'body_slam', 'stomp', 'big_boot', 'flurry', 'irish_corner', 'crowd_taunt', 'pin', 'pin', 'guard', 'block', 'neckbreaker'] },
  tecnico: { n: 'Técnico', d: 'Suplexes, chaves e contra-ataques precisos.', sig: 'Suplex Assinatura', sk: 'grapple', fk: 'grapple',
    stats: { str: 45, spd: 45, tec: 60, res: 50, cha: 40, resil: 50 },
    deck: ['jab', 'leg_kick', 'leg_kick', 'arm_drag', 'arm_drag', 'snap_suplex', 'snap_suplex', 'german', 'headlock', 'irish_corner', 'euro', 'arm_bar', 'boston', 'reversal', 'sub_escape', 'pin', 'pin', 'small_package', 'guard', 'stare', 'neckbreaker'] },
  highflyer: { n: 'High-Flyer', d: 'Voos do topo do corner. Alto risco, alta recompensa.', sig: 'Voo Assinatura', sk: 'aerial', fk: 'aerial',
    stats: { str: 38, spd: 62, tec: 48, res: 45, cha: 50, resil: 45 },
    deck: ['jab', 'jab', 'dropkick', 'dropkick', 'rana', 'rana', 'climb', 'climb', 'crossbody', 'top_elbow', 'run_cross', 'irish_ropes', 'arm_drag', 'pin', 'pin', 'rollup', 'dodge', 'roll_out', 'stare', 'snapmare', 'leg_kick'] },
  powerhouse: { n: 'Powerhouse', d: 'Força bruta: slams, bombas e quem aguenta mais.', sig: 'Bomba Assinatura', sk: 'grapple', fk: 'grapple',
    stats: { str: 62, spd: 35, tec: 38, res: 55, cha: 45, resil: 55 },
    deck: ['clothesline', 'clothesline', 'big_boot', 'body_slam', 'body_slam', 'shoulder', 'shoulder', 'backbreaker', 'backbreaker', 'vertical', 'side_slam', 'stomp', 'stomp', 'irish_corner', 'corner_splash', 'pin', 'pin', 'brace', 'guard', 'pose', 'knee_lift'] },
  submission: { n: 'Especialista em Submissão', d: 'Destrói um membro e faz o oponente desistir.', sig: 'Chave Assinatura', sk: 'sub', fk: 'sub',
    stats: { str: 45, spd: 42, tec: 62, res: 50, cha: 38, resil: 52 },
    deck: ['jab', 'jab', 'arm_drag', 'arm_drag', 'leg_kick', 'leg_kick', 'headlock', 'snap_suplex', 'snapmare', 'arm_bar', 'arm_bar', 'ankle', 'boston', 'sleeper', 'abdominal', 'stf', 'sub_escape', 'reversal', 'pin', 'small_package', 'guard'] },
  hardcore: { n: 'Hardcore', d: 'Cadeiras, mesas e sangue. Brilha nas lutas sem regras.', sig: 'Golpe Hardcore', sk: 'grapple', fk: 'grapple',
    stats: { str: 52, spd: 42, tec: 38, res: 52, cha: 45, resil: 62 },
    deck: ['jab', 'flurry', 'clothesline', 'headbutt', 'headbutt', 'stomp', 'stomp', 'trash_can', 'kendo', 'chair', 'table_set', 'throw_out', 'barricade', 'barricade', 'post', 'back_in', 'pin', 'pin', 'guard', 'pump', 'ddt'] },
  showman: { n: 'Showman', d: 'Carisma puro: a torcida é sua arma.', sig: 'Golpe de Show', sk: 'strike', fk: 'strike',
    stats: { str: 45, spd: 48, tec: 42, res: 45, cha: 65, resil: 45 },
    deck: ['jab', 'chop', 'chop', 'dropkick', 'rolling_elbow', 'crowd_taunt', 'crowd_taunt', 'pose', 'stare', 'stare', 'snap_suplex', 'body_slam', 'elbow_drop', 'elbow_drop', 'neckbreaker', 'pin', 'pin', 'rollup', 'block', 'dance', 'knee_lift'] }
};

/* ---------- Pools para aprender/comprar cartas ---------- */
function cardPool({ style, align, maxR = 'L', minR = 'C', excl = null, types = null } = {}) {
  const mi = RAR_ORDER.indexOf(minR), ma = RAR_ORDER.indexOf(maxR);
  return Object.values(CARDS).filter(c => {
    const ri = RAR_ORDER.indexOf(c.r);
    if (ri < mi || ri > ma) return false;
    if (excl) return c.excl === excl;
    if (c.excl) return false;
    if (types && !types.includes(c.t)) return false;
    const pool = c.pool || [];
    if (pool.includes('heel') && pool.length === 1) return align === 'heel' || chance(.12); // faces raramente acham trapaças
    return !style || pool.includes(style) || pool === ALL || chance(.25);
  }).map(c => c.id);
}
function rollRarity(weights) { // weights: {C:..,U:..,R:..,E:..,L:..}
  return wpick(RAR_ORDER, r => weights[r] || 0);
}
function randomCards(n, { style, align, weights = { C: 55, U: 30, R: 11, E: 3.5, L: .5 }, excl = null, unique = true } = {}) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const r = excl ? null : rollRarity(weights);
    const pool = excl ? cardPool({ excl }) : cardPool({ style, align, minR: r, maxR: r });
    const filtered = unique ? pool.filter(id => !out.includes(id)) : pool;
    if (filtered.length) out.push(pick(filtered));
  }
  return out;
}
function copyLimit(id) { const c = CARDS[id]; return !c ? 0 : (c.r === 'C' || c.r === 'U') ? 2 : 1; }
function validateDeck(deck) {
  const errs = [];
  if (deck.length < 20) errs.push(`O deck precisa de pelo menos 20 cartas (tem ${deck.length}).`);
  if (deck.length > 40) errs.push(`O deck pode ter no máximo 40 cartas (tem ${deck.length}).`);
  const cnt = {};
  for (const code of deck) { const id = parseCode(code).id; cnt[id] = (cnt[id] || 0) + 1; }
  for (const id in cnt) if (cnt[id] > copyLimit(id)) errs.push(`"${CARDS[id] ? CARDS[id].n : id}": máximo de ${copyLimit(id)} cópia(s).`);
  return errs;
}
