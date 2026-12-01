'use strict';
/* =========================================================
   22_intro.js — abertura do jogo
   1) tela preta + batimento cardíaco + torcida ao fundo
   2) dois holofotes revelam "Criado por D.F.B.G. PRODUCTIONS"
      em letras metálicas, com brilho e faíscas; embaixo, "apresenta"
   3) o logo cai na tela: tremor, poeira e som de body slam
   4) "Toque para começar" piscando
   Da 2ª vez em diante, um toque pula a introdução.
   ========================================================= */
const Intro = {
  timers: [], beat: null, done: false,
  run() {
    const seen = Store.get('rd_intro_seen', false);
    if (Settings.d.skipIntro) { this.title(true); return; }
    this.done = false;
    const el = document.createElement('div');
    el.className = 'intro';
    el.innerHTML = `
      <div class="spot a"></div><div class="spot b"></div>
      <div class="credit"><div class="by">${t('createdby')}</div><div class="studio metal">D.F.B.G.<br>PRODUCTIONS</div><div class="pres">${t('presents')}</div></div>
      <div class="logo"><div class="logo-ring"><span class="r1">RING</span> <span class="r2">DECK</span></div><div class="logo-sub">Do Quintal ao Main Event</div></div>
      <div class="tap">${t('tapstart')}</div>
      ${Snd.running ? '' : '<div class="snd">🔊 toque para ativar o som</div>'}
      ${seen ? '<div class="skip">toque para pular ›</div>' : ''}`;
    UI.el.innerHTML = ''; UI.el.appendChild(el);
    Stage.stop();
    const at = (ms, fn) => this.timers.push(setTimeout(fn, ms / Settings.speed()));
    // batimento cardíaco + torcida
    const startAudio = () => {
      Snd.crowdStart(.18);
      this.beat = setInterval(() => Snd.heartbeat(), 900);
      Snd.heartbeat();
    };
    if (Snd.running) startAudio();
    el.addEventListener('click', () => {
      const wasRunning = Snd.running;
      Snd.unlock();
      if (!wasRunning) { const s = $('.snd', el); if (s) s.remove(); if (!this.beat) startAudio(); if (!seen) return; }
      if (this.done) { this.finish(); return; }
      if (seen) this.skipToEnd(el);
    });
    at(2300, () => { $('.credit', el).classList.add('show'); Snd.sparkle(); this.sparks(); });
    at(3000, () => this.sparks());
    at(5600, () => { $('.credit', el).classList.add('hide'); $$('.spot', el).forEach(s => s.style.opacity = '.25'); });
    at(6300, () => this.dropLogo(el));
  },
  sparks() {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    FX.burst(cx - Math.min(innerWidth * .32, 260), cy, { n: 18, speed: 260 });
    FX.burst(cx + Math.min(innerWidth * .32, 260), cy, { n: 18, speed: 260 });
  },
  dropLogo(el) {
    const lg = $('.logo', el); lg.classList.add('drop');
    setTimeout(() => {
      Snd.slam(1.6); Snd.cheer(1.2); FX.shake(14, .6);
      FX.dust(innerWidth / 2 - 120, innerHeight / 2 + 50, 1.5); FX.dust(innerWidth / 2 + 120, innerHeight / 2 + 50, 1.5);
      FX.sparks(innerWidth / 2, innerHeight / 2 + 40, 1.4);
      clearInterval(this.beat); this.beat = null;
      Snd.crowdLevel(.5);
      $('.tap', el).classList.add('show');
      this.done = true;
      Store.set('rd_intro_seen', true);
    }, 750 / Settings.speed());
  },
  skipToEnd(el) {
    this.timers.forEach(clearTimeout); this.timers = [];
    $('.credit', el).style.display = 'none';
    const lg = $('.logo', el); lg.classList.remove('drop'); lg.style.opacity = '1';
    $('.tap', el).classList.add('show');
    clearInterval(this.beat); this.beat = null;
    this.done = true;
    this.finish();
  },
  /* Tela de título simples (usada quando "pular introdução" está ligado ou ao "Sair") */
  title(fromSkip) {
    UI.render(`<div class="intro" data-a="start"><div class="logo" style="opacity:1"><div class="logo-ring"><span class="r1">RING</span> <span class="r2">DECK</span></div><div class="logo-sub">Do Quintal ao Main Event</div></div><div class="tap show">${t('tapstart')}</div></div>`,
      { start: () => { Snd.unlock(); Snd.crowdStart(.3); this.finish(); } });
  },
  finish() {
    this.timers.forEach(clearTimeout); this.timers = [];
    clearInterval(this.beat); this.beat = null;
    Snd.unlock();
    UI.go(() => Menu.main(), { label: 'RING DECK' });
  }
};
