'use strict';
/* =========================================================
   40_menu.js — menu principal, configurações, créditos,
   coleção de cartas e saída.
   ========================================================= */
const Menu = {
  main() {
    Stage.set({ tier: 5, label: '★ AO VIVO ★', color: '#ff2d75', ring: true, hype: .55, mode: 'menu' });
    Music.menu();
    Snd.crowdStart(.35); Snd.crowdLevel(.35);
    const B = (a, ic, k) => `<button class="btn" data-a="${a}"><span class="ic">${ic}</span>${t(k)}</button>`;
    UI.render(`<div class="menu">
      <div class="center"><div class="logo-ring"><span class="r1">RING</span> <span class="r2">DECK</span></div><div class="logo-sub">Do Quintal ao Main Event</div></div>
      <div class="mbtns">
        ${B('career', '🏆', 'career')}${B('universe', '🌎', 'universe')}${B('exhibition', '🤼', 'exhibition')}
        ${B('collection', '🃏', 'collection')}${B('tutorial', '🎓', 'tutorial')}${B('settings', '⚙️', 'settings')}
        ${B('credits', '🎬', 'credits')}${B('quit', '🚪', 'quit')}
      </div>
      <div class="foot">Criado por <b>D.F.B.G. PRODUCTIONS</b> · v${RD.version}</div>
    </div>`, {
      career: () => UI.go(() => Career.slots(), { label: 'Modo Carreira', color: '#f5c542' }),
      universe: () => UI.go(() => Universe.slots(), { label: 'Modo Universo', color: '#22d3ee' }),
      exhibition: () => UI.go(() => Exhibition.start(), { label: 'Luta Normal' }),
      collection: () => UI.go(() => Menu.collection(), { fast: true }),
      tutorial: () => UI.go(() => Tutorial.menu(), { label: 'Tutorial', color: '#16a34a' }),
      settings: () => UI.go(() => SettingsUI.screen(() => Menu.main()), { fast: true }),
      credits: () => UI.go(() => Menu.credits(), { fast: true }),
      quit: () => Menu.quit()
    });
  },
  async quit() {
    if (!await UI.confirm(t('exitq'), { yes: t('quit'), no: t('back') })) return;
    Snd.crowdStop(); Music.stop(1.2); Stage.stop();
    try { window.close(); } catch (e) { /* navegadores só fecham abas abertas por script */ }
    UI.render(`<div class="intro" data-a="back" style="flex-direction:column;gap:14px"><div class="h1 metal">${t('thanks')}</div><div class="dim">D.F.B.G. PRODUCTIONS</div><div class="tap show">toque para voltar</div></div>`,
      { back: () => { Stage.start(); Menu.main(); } });
  },
  credits() {
    UI.render(UI.topbar(t('credits')) + `<div class="wrap center col" style="align-items:center;gap:16px">
      <div class="dim small" style="letter-spacing:.3em">CRIADO POR</div>
      <div class="h1 metal" style="font-size:clamp(2rem,9vw,3.6rem)">D.F.B.G.<br>PRODUCTIONS</div>
      <div class="panel" style="max-width:560px;text-align:left">
        <div class="kv">
          <span>Direção e game design</span><span>D.F.B.G. PRODUCTIONS</span>
          <span>Ideia original</span><span>D.F.B.G. PRODUCTIONS</span>
          <span>Programação</span><span>D.F.B.G. PRODUCTIONS (com assistência de IA)</span>
          <span>Trilha sonora</span><span>15 faixas geradas por código (Web Audio)</span>
          <span>Arte</span><span>Avatares e arenas desenhados por código</span>
          <span>Treinador</span><span>Velho Tonhão</span>
        </div>
      </div>
      <div class="panel small dim" style="max-width:560px;text-align:left">
        RING DECK é um jogo de fã, gratuito e sem fins lucrativos. Os nomes de empresas, eventos e lutadores reais pertencem aos seus respectivos donos e são usados apenas como referência; não há logos oficiais, fotos nem afiliação. Tudo pode ser editado no Modo Universo.
      </div>
      <div class="gold heavy">Obrigado por jogar!</div>
    </div>`, { back: () => UI.go(() => Menu.main(), { fast: true }) }, {}, { back: () => Menu.main() });
    FX.confetti(.4);
  },
  /* ---------- Coleção de cartas ---------- */
  unlocked() {
    const set = new Set(Store.get('rd_unlocked', []));
    for (const s in STYLES) STYLES[s].deck.forEach(c => set.add(parseCode(c).id));
    return set;
  },
  unlock(ids) {
    const set = new Set(Store.get('rd_unlocked', []));
    let n = 0; for (const id of ids) { const b = parseCode(id).id; if (!set.has(b)) { set.add(b); n++; } }
    if (n) Store.set('rd_unlocked', [...set]);
  },
  collection(filter = { t: 'all', r: 'all' }) {
    const un = this.unlocked();
    const all = Object.values(CARDS).filter(c => (filter.t === 'all' || c.t === filter.t) && (filter.r === 'all' || c.r === filter.r));
    all.sort((a, b) => RAR_ORDER.indexOf(a.r) - RAR_ORDER.indexOf(b.r) || a.t.localeCompare(b.t) || a.n.localeCompare(b.n));
    const total = Object.keys(CARDS).length, have = Object.keys(CARDS).filter(id => un.has(id)).length;
    const ttabs = [['all', 'Todos'], ...Object.keys(TYPES).filter(k => k !== 'sig' && k !== 'fin').map(k => [k, TYPES[k].ic + ' ' + TYPES[k].n])];
    const rtabs = [['all', 'Todas'], ...RAR_ORDER.map(r => [r, RARITY[r]])];
    UI.render(UI.topbar(t('collection'), 'back', `<span class="chip on">${have}/${total}</span>`) + `<div class="wrap">
      <div class="tabs">${ttabs.map(([k, l]) => `<div class="tab ${filter.t === k ? 'on' : ''}" data-a="ft" data-v="${k}">${l}</div>`).join('')}</div>
      <div class="tabs mt8">${rtabs.map(([k, l]) => `<div class="tab ${filter.r === k ? 'on' : ''}" data-a="fr" data-v="${k}">${l}</div>`).join('')}</div>
      <p class="small dim">Cartas ganhas na Carreira ficam desbloqueadas aqui. Toque numa carta para ver a versão melhorada (+).</p>
      <div class="cardgrid">${all.map((c, i) => cardHTML(c.id, { locked: !un.has(c.id), attrs: `data-a="view" data-v="${c.id}"`, anim: i < 30, delay: i * 15 })).join('')}</div>
    </div>`, {
      back: () => UI.go(() => Menu.main(), { fast: true }),
      ft: v => this.collection({ t: v, r: filter.r }),
      fr: v => this.collection({ t: filter.t, r: v }),
      view: v => { if (!un.has(v)) { UI.toast('🔒 Carta ainda não desbloqueada.'); return; } UI.modal({ html: `<div class="row" style="justify-content:center;flex-wrap:wrap;gap:14px">${cardHTML(v, { size: 'big' })}${CARDS[v].up ? cardHTML(v + '+', { size: 'big' }) : ''}</div>`, buttons: [{ label: 'Fechar', value: 1 }], wide: true }); }
    }, {}, { back: () => Menu.main() });
  }
};

/* =========================================================
   Configurações (tela cheia ou sobreposta durante a luta)
   ========================================================= */
const SettingsUI = {
  tab: 'video', root: null, onClose: null, overlay: false, genre: 'all',
  screen(onClose) { this.overlay = false; this.onClose = onClose; this.root = UI.el; this.draw(); },
  open(onClose) {
    this.overlay = true; this.onClose = onClose;
    const el = document.createElement('div'); el.className = 'modal-back'; el.style.alignItems = 'stretch'; el.style.padding = '0';
    el.innerHTML = '<div class="setov" style="width:100%;height:100%;overflow:auto;background:var(--bg)"></div>';
    UI.layer.appendChild(el); this.root = $('.setov', el); this.ovEl = el;
    const h = ev => { const a = ev.target.closest('[data-a]'); if (a && this._acts[a.dataset.a]) { Snd.click(); this._acts[a.dataset.a](a.dataset.v, a, ev); } };
    const c = ev => { const a = ev.target.closest('[data-c]'); if (a && this._chg[a.dataset.c]) this._chg[a.dataset.c](a.value, a, ev); };
    this.root.addEventListener('click', h); this.root.addEventListener('input', c); this.root.addEventListener('change', c);
    this.draw();
  },
  close() {
    Settings.save();
    if (Music.mode === 'preview') { if (this.overlay) Music.game(); else Music.menu(); }
    if (this.overlay) { this.ovEl.remove(); this.overlay = false; }
    if (this.onClose) this.onClose();
  },
  row(lbl, ctrl, sub = '') { return `<div class="setrow"><div class="lbl">${lbl}${sub ? `<small>${sub}</small>` : ''}</div>${ctrl}</div>`; },
  slider(key, v, min, max, step = 1, fmt = x => x) { return `<div style="width:46%;display:flex;align-items:center;gap:8px"><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-c="${key}"><span class="small" style="min-width:42px;text-align:right" id="sv-${key.replace(/\W/g, '')}">${fmt(v)}</span></div>`; },
  draw() {
    const d = Settings.d, tab = this.tab;
    const tabs = [['video', t('video')], ['audio', t('audio')], ['music', t('music')], ['game', t('game')], ['access', t('access')]];
    let body = '';
    if (tab === 'video') {
      body = this.row(t('resolution'), UI.seg([['720p', '720p'], ['900p', '900p'], ['1080p', '1080p'], ['1440p', '1440p'], ['native', 'Nativa']], d.res, 'res'), 'Resolução interna do cenário.')
        + this.row(t('fullscreen'), UI.seg([['0', 'Janela'], ['1', 'Tela cheia']], document.fullscreenElement ? '1' : '0', 'fs'))
        + this.row(t('uiscale'), this.slider('uiScale', d.uiScale, 70, 140, 5, v => v + '%'))
        + this.row(t('fps'), UI.seg([[30, '30'], [60, '60']], d.fps, 'fps'))
        + this.row(t('quality'), UI.seg([['low', 'Baixa'], ['med', 'Média'], ['high', 'Alta'], ['ultra', 'Ultra']], d.quality, 'q'))
        + ['particles', 'glow', 'shadows', 'shake', 'cardAnim', 'crowd', 'pyro'].map(k => this.row(t(k.toLowerCase()), UI.toggle(d.gfx[k], 'gfx', k))).join('');
    } else if (tab === 'audio') {
      body = [['master', 'master'], ['music', 'vmusic'], ['sfx', 'sfx'], ['crowd', 'vcrowd'], ['voice', 'voice'], ['ui', 'ui']].map(([k, l]) => this.row(t(l), this.slider('vol.' + k, d.vol[k], 0, 100, 1, v => v + '%'))).join('')
        + this.row('Narração por voz', UI.toggle(d.voiceOn, 'voiceOn'), 'Usa a voz do navegador para o locutor e o juiz.')
        + `<div class="row mt12 wrapr"><button class="btn sm" data-a="testsfx">🔊 Testar efeitos</button><button class="btn sm" data-a="testvoice">🎙️ Testar voz</button></div>`;
    } else if (tab === 'music') {
      const genres = ['all', ...Music.genres()];
      const list = Music.tracks.filter(tr => this.genre === 'all' || tr.g === this.genre);
      body = `<div class="row wrapr mb8"><button class="btn sm" data-a="allon">✅ ${t('enableall')}</button><button class="btn sm" data-a="alloff">⛔ ${t('disableall')}</button>
          <label class="btn sm cyan" style="position:relative;overflow:hidden">📥 ${t('importmusic')}<input type="file" accept="audio/*" multiple data-c="import" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div>
        <div class="tabs mb8">${genres.map(g => `<div class="tab ${this.genre === g ? 'on' : ''}" data-a="genre" data-v="${g}">${g === 'all' ? 'Todos' : g}</div>`).join('')}</div>
        <p class="tiny dim">Ligue/desligue cada faixa. Durante o jogo toca uma aleatória entre as ligadas, sem repetir até todas terem tocado. ★ = música do menu. Para importar, use MP3 de bibliotecas livres de direitos (YouTube Audio Library, Pixabay Music).</p>
        <div class="list">${list.map(tr => `<div class="li"><div class="grow"><div class="t">${esc(tr.n)} ${d.music.menuTrack === tr.id ? '<span class="gold">★</span>' : ''} ${Music.curId === tr.id ? '<span class="cyan">♪</span>' : ''}</div>
            <div class="tiny dim">${tr.g} · ${tr.bpm} BPM · ${tr.mood}${tr.dur ? ` · ${Math.floor(tr.dur / 60)}:${String(tr.dur % 60).padStart(2, '0')}` : ''}</div></div>
            <button class="btn xs" data-a="prev" data-v="${tr.id}" title="${t('preview')}">▶</button>
            <button class="btn xs ${d.music.menuTrack === tr.id ? 'gold' : ''}" data-a="menutrack" data-v="${tr.id}" title="${t('menutrack')}">★</button>
            ${tr.imported ? `<button class="btn xs danger" data-a="del" data-v="${tr.id}">✕</button>` : ''}
            ${UI.toggle(Music.enabled(tr.id), 'tr', tr.id)}</div>`).join('')}</div>`;
    } else if (tab === 'game') {
      body = this.row(t('blood'), UI.seg([['1', t('on')], ['0', t('off')]], d.blood ? '1' : '0', 'blood'), 'Desligado: "Sangrando" vira "Corte", sem nada vermelho.')
        + this.row(t('difficulty'), UI.seg(Object.entries(DIFFS).map(([k, v]) => [k, v.n]), d.difficulty, 'diff'))
        + this.row(t('animspeed'), UI.seg([[.5, '0,5×'], [1, '1×'], [1.5, '1,5×'], [2, '2×']], d.animSpeed, 'anim'))
        + this.row(t('textspeed'), UI.seg([[.75, 'Lenta'], [1, 'Normal'], [1.5, 'Rápida']], d.textSpeed, 'txtsp'))
        + this.row(t('language'), UI.seg([['pt', 'Português'], ['en', 'English (menus)']], d.lang, 'lang'))
        + this.row(t('skipintro'), UI.toggle(d.skipIntro, 'skipintro'))
        + `<div class="row mt12 wrapr"><button class="btn sm danger" data-a="reset">Restaurar padrão</button></div>`;
    } else {
      body = this.row(t('colorblind'), UI.toggle(d.colorblind, 'cb'), 'Paleta Okabe-Ito + padrões nas barras e ícones em todas as cartas.')
        + this.row(t('textsize'), this.slider('textSize', d.textSize, 80, 140, 5, v => v + '%'))
        + this.row('Prévia', `<div class="row gap6">${cardHTML('clothesline', { size: 'mini' })}${cardHTML('german', { size: 'mini' })}${cardHTML('moonsault', { size: 'mini' })}${cardHTML('reversal', { size: 'mini' })}</div>`);
    }
    this._acts = {
      back: () => this.close(),
      tab: v => { this.tab = v; this.draw(); },
      res: v => { d.res = v; this.save(); },
      fs: v => { Screen.full(v === '1').then(() => setTimeout(() => this.draw(), 200)); },
      fps: v => { d.fps = +v; this.save(); },
      q: v => { Settings.setQuality(v); this.draw(); },
      gfx: k => { d.gfx[k] = !d.gfx[k]; this.save(); },
      voiceOn: () => { d.voiceOn = !d.voiceOn; this.save(); },
      testsfx: () => { Snd.unlock(); Snd.hit(1); setTimeout(() => Snd.slam(1), 250); setTimeout(() => Snd.cheer(1), 600); setTimeout(() => Snd.bell(1), 1100); },
      testvoice: () => Snd.say(d.lang === 'en' ? 'Ladies and gentlemen, Ring Deck!' : 'Senhoras e senhores, Ring Deck!', { interrupt: true }),
      allon: () => { Music.tracks.forEach(tr => d.music.enabled[tr.id] = true); this.save(); },
      alloff: () => { Music.tracks.forEach(tr => d.music.enabled[tr.id] = false); this.save(); },
      genre: v => { this.genre = v; this.draw(); },
      prev: v => { Snd.unlock(); Music.preview(v); setTimeout(() => this.draw(), 100); },
      menutrack: v => { d.music.menuTrack = v; this.save(); },
      tr: v => { Music.setEnabled(v, !Music.enabled(v)); this.draw(); },
      del: async v => { if (await UI.confirm('Remover esta música importada?')) { await Music.remove(v); this.draw(); } },
      blood: v => { d.blood = v === '1'; this.save(); },
      diff: v => { d.difficulty = v; this.save(); },
      anim: v => { d.animSpeed = +v; this.save(); },
      txtsp: v => { d.textSpeed = +v; this.save(); },
      lang: v => { d.lang = v; this.save(); },
      skipintro: () => { d.skipIntro = !d.skipIntro; this.save(); },
      cb: () => { d.colorblind = !d.colorblind; this.save(); },
      reset: async () => { if (await UI.confirm('Restaurar todas as configurações?')) { const mus = d.music; Settings.d = deepClone(DEFAULT_SETTINGS); Settings.d.music = mus; this.save(); } }
    };
    this._chg = {
      uiScale: v => { d.uiScale = +v; this.live('uiScale', v + '%'); Settings.apply(); },
      textSize: v => { d.textSize = +v; this.live('textSize', v + '%'); Settings.apply(); },
      import: async (v, el) => { if (el.files && el.files.length) { await Music.importFiles([...el.files]); this.draw(); } }
    };
    for (const k of ['master', 'music', 'sfx', 'crowd', 'voice', 'ui']) this._chg['vol.' + k] = v => { d.vol[k] = +v; this.live('vol.' + k, v + '%'); Snd.applyVolumes(); };
    const html = UI.topbar(t('settings')) + `<div class="wrap"><div class="tabs">${tabs.map(([k, l]) => `<div class="tab ${tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${l}</div>`).join('')}</div><div class="panel mt12">${body}</div></div>`;
    if (this.overlay) { const st = this.root.scrollTop; this.root.innerHTML = html; this.root.scrollTop = st; }
    else UI.render(html, this._acts, this._chg, { back: () => this.close(), keepScroll: true });
  },
  live(key, txt) { const el = document.getElementById('sv-' + key.replace(/\W/g, '')); if (el) el.textContent = txt; Settings.save(); },
  save() { Settings.save(); Settings.apply(); this.draw(); }
};
