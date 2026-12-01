'use strict';
/* =========================================================
   01_i18n.js — idiomas. Português (Brasil) é o idioma principal;
   inglês cobre menus, configurações, pausa e HUD de combate.
   ========================================================= */
const I18N = {
  pt: {
    career: 'Modo Carreira', universe: 'Modo Universo', exhibition: 'Luta Normal', collection: 'Coleção de Cartas',
    tutorial: 'Tutorial', settings: 'Configurações', credits: 'Créditos', quit: 'Sair', back: 'Voltar',
    tapstart: 'Toque para começar', presents: 'apresenta', createdby: 'Criado por',
    video: 'Vídeo', audio: 'Áudio', music: 'Músicas', game: 'Jogo', access: 'Acessibilidade',
    resolution: 'Resolução de renderização', fullscreen: 'Tela cheia', uiscale: 'Escala da interface', fps: 'Limite de FPS',
    quality: 'Qualidade gráfica', particles: 'Partículas', glow: 'Brilho', shadows: 'Sombras', shake: 'Tremor de tela',
    cardanim: 'Animação das cartas', crowd: 'Torcida animada', pyro: 'Pirotecnia',
    master: 'Geral', vmusic: 'Música', sfx: 'Efeitos', vcrowd: 'Torcida', voice: 'Voz / Narração', ui: 'Interface',
    blood: 'Sangue', difficulty: 'Dificuldade', animspeed: 'Velocidade de animação', textspeed: 'Velocidade de texto',
    language: 'Idioma', skipintro: 'Pular introdução sempre', colorblind: 'Modo daltônico', textsize: 'Tamanho do texto',
    on: 'Ligado', off: 'Desligado', continue: 'Continuar', skipsong: 'Pular música', quicktut: 'Tutorial rápido',
    forfeit: 'Desistir da luta', tomenu: 'Voltar ao menu', paused: 'Pausa', endturn: 'Fim do turno', actions: 'Ações',
    play: 'Jogar', yourturn: 'Sua vez', nowplaying: 'Tocando agora', importmusic: 'Importar música',
    enableall: 'Ativar todas', disableall: 'Desativar todas', menutrack: 'Música do menu', preview: 'Prévia',
    hp: 'Vida', energy: 'Energia', stamina: 'Fôlego', momentum: 'Momentum', hype: 'Hype', refattn: 'Juiz',
    signature: 'Assinatura', finisher: 'Finalizador', exitq: 'Sair do jogo?', thanks: 'Obrigado por jogar!'
  },
  en: {
    career: 'Career Mode', universe: 'Universe Mode', exhibition: 'Exhibition Match', collection: 'Card Collection',
    tutorial: 'Tutorial', settings: 'Settings', credits: 'Credits', quit: 'Quit', back: 'Back',
    tapstart: 'Tap to start', presents: 'presents', createdby: 'Created by',
    video: 'Video', audio: 'Audio', music: 'Music', game: 'Game', access: 'Accessibility',
    resolution: 'Render resolution', fullscreen: 'Fullscreen', uiscale: 'UI scale', fps: 'FPS limit',
    quality: 'Graphics quality', particles: 'Particles', glow: 'Glow', shadows: 'Shadows', shake: 'Screen shake',
    cardanim: 'Card animation', crowd: 'Animated crowd', pyro: 'Pyrotechnics',
    master: 'Master', vmusic: 'Music', sfx: 'Effects', vcrowd: 'Crowd', voice: 'Voice / Commentary', ui: 'Interface',
    blood: 'Blood', difficulty: 'Difficulty', animspeed: 'Animation speed', textspeed: 'Text speed',
    language: 'Language', skipintro: 'Always skip intro', colorblind: 'Colorblind mode', textsize: 'Text size',
    on: 'On', off: 'Off', continue: 'Continue', skipsong: 'Skip song', quicktut: 'Quick tutorial',
    forfeit: 'Forfeit match', tomenu: 'Back to menu', paused: 'Paused', endturn: 'End turn', actions: 'Actions',
    play: 'Play', yourturn: 'Your turn', nowplaying: 'Now playing', importmusic: 'Import music',
    enableall: 'Enable all', disableall: 'Disable all', menutrack: 'Menu music', preview: 'Preview',
    hp: 'HP', energy: 'Energy', stamina: 'Stamina', momentum: 'Momentum', hype: 'Hype', refattn: 'Ref',
    signature: 'Signature', finisher: 'Finisher', exitq: 'Quit the game?', thanks: 'Thanks for playing!'
  }
};
function t(k) {
  const lang = (Settings.d && Settings.d.lang) || 'pt';
  return (I18N[lang] && I18N[lang][k]) || I18N.pt[k] || k;
}
