'use strict';
/* =========================================================
   21_ui.js — telas, transição estilo transmissão de TV,
   modais, avisos, "tocando agora", tela de carregamento
   e cenas especiais (vitória, derrota, título, contrato,
   estreia, lesão grave e aposentadoria).
   ========================================================= */
const UI = {
  el: null, layer: null, acts: {}, chg: {}, toastsEl: null, busy: false, onBack: null,
  init() {
    this.el = $('#screen'); this.layer = $('#layer');
    this.toastsEl = document.createElement('div'); this.toastsEl.className = 'toasts'; this.layer.appendChild(this.toastsEl);
    const handler = (root, getActs) => ev => {
      const el = ev.target.closest('[data-a]');
      if (!el || !root.contains(el)) return;
      const fn = getActs()[el.dataset.a];
      if (!fn) return;
      ev.stopPropagation();
      if (!el.dataset.silent) Snd.click();
      try { fn(el.dataset.v, el, ev); } catch (e) { console.error(e); UI.toast('Ops: ' + e.message); }
    };
    this.el.addEventListener('click', handler(this.el, () => this.acts));
    const chHandler = ev => {
      const el = ev.target.closest('[data-c]');
      if (!el) return;
      const fn = this.chg[el.dataset.c];
      if (fn) try { fn(el.type === 'checkbox' ? el.checked : el.value, el, ev); } catch (e) { console.error(e); }
    };
    this.el.addEventListener('input', chHandler);
    this.el.addEventListener('change', chHandler);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.onBack && !$('.modal-back', this.layer) && !$('.mg', this.layer)) { e.preventDefault(); this.onBack(); }
    });
  },
  /* Desenha uma tela: html + ações (cliques) + mudanças (inputs) */
  render(html, acts = {}, chg = {}, { back = null, keepScroll = false } = {}) {
    const st = keepScroll ? this.el.scrollTop : 0;
    this.acts = acts; this.chg = chg; this.onBack = back;
    this.el.innerHTML = html;
    this.el.scrollTop = st;
  },
  topbar(title, backAct = 'back', extra = '') {
    return `<div class="topbar"><button class="btn sm iconbtn" data-a="${backAct}" aria-label="Voltar">←</button><div class="title">${title}</div>${extra}</div>`;
  },
  /* Transição de TV: corte de câmera, flash e o logo da federação passando */
  async go(fn, { label = null, color = null, fast = false } = {}) {
    if (this.busy) { fn(); return; }
    this.busy = true;
    const sp = Settings.speed();
    const td = (fast ? 180 : 320) / sp;
    const tv = document.createElement('div');
    tv.className = 'tv in'; tv.style.setProperty('--td', td + 'ms');
    if (color) tv.style.setProperty('--fc', color);
    let slices = '';
    for (let i = 0; i < 6; i++) slices += `<div class="slice" style="top:${i * 16.67}%;height:16.8%;animation-delay:${i * 22}ms"></div>`;
    tv.innerHTML = slices + `<div class="flash"></div><div class="scan"></div><div class="rec">AO VIVO</div>` + (label ? `<div class="bug">${esc(label)}</div>` : '');
    this.layer.appendChild(tv);
    Snd.whoosh();
    await sleep(td + 140 + (label ? td * .9 : 0));
    try { fn(); } catch (e) { console.error(e); }
    tv.className = 'tv out';
    await sleep(td + 160);
    tv.remove();
    this.busy = false;
  },
  /* ---------- Modais ---------- */
  modal({ title = '', html = '', buttons = [{ label: 'OK', value: true, cls: 'pri' }], wide = false, dismiss = true, acts = {}, chg = {}, onOpen = null } = {}) {
    return new Promise(res => {
      const back = document.createElement('div'); back.className = 'modal-back';
      back.innerHTML = `<div class="modal ${wide ? 'wide' : ''}">${title ? `<h2 class="h2">${title}</h2>` : ''}<div class="mbody">${html}</div>
        <div class="btns">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-mb="${i}">${b.label}</button>`).join('')}</div></div>`;
      const close = v => { back.remove(); res(v); };
      back.addEventListener('click', ev => {
        const b = ev.target.closest('[data-mb]');
        if (b) { Snd.click(); const bt = buttons[+b.dataset.mb]; if (bt.onClick) { const r = bt.onClick(back); if (r === false) return; } close(bt.value); return; }
        const a = ev.target.closest('[data-a]');
        if (a && acts[a.dataset.a]) { Snd.click(); const r = acts[a.dataset.a](a.dataset.v, a, back, close); return r; }
        if (ev.target === back && dismiss) close(null);
      });
      const ch = ev => { const el = ev.target.closest('[data-c]'); if (el && chg[el.dataset.c]) chg[el.dataset.c](el.type === 'checkbox' ? el.checked : el.value, el, back); };
      back.addEventListener('input', ch); back.addEventListener('change', ch);
      this.layer.appendChild(back);
      if (onOpen) onOpen(back, close);
    });
  },
  alert(text, title = '') { return this.modal({ title, html: `<p>${text}</p>` }); },
  confirm(text, { title = '', yes = 'Sim', no = 'Não', danger = false } = {}) {
    return this.modal({ title, html: `<p>${text}</p>`, buttons: [{ label: no, value: false }, { label: yes, value: true, cls: danger ? 'danger' : 'pri' }] });
  },
  prompt(text, def = '', { title = '', max = 40, multiline = false } = {}) {
    return this.modal({
      title, html: `<p>${text}</p>${multiline ? `<textarea id="pr-in">${esc(def)}</textarea>` : `<input type="text" id="pr-in" maxlength="${max}" value="${esc(def)}">`}`,
      buttons: [{ label: 'Cancelar', value: null }, { label: 'OK', value: '__ok', cls: 'pri', onClick: b => { this._pv = $('#pr-in', b).value; } }],
      onOpen: b => setTimeout(() => { const i = $('#pr-in', b); i && i.focus(); }, 50)
    }).then(v => (v === '__ok' ? this._pv : null));
  },
  choose(title, options, { html = '' } = {}) { // options: [{label, value, desc, cls}]
    return this.modal({
      title, html: html + `<div class="list">${options.map((o, i) => `<button class="btn block ${o.cls || ''}" style="justify-content:space-between;text-align:left" data-a="pick" data-v="${i}" ${o.disabled ? 'disabled' : ''}><span>${o.label}</span>${o.desc ? `<small style="font:600 .72rem var(--fb);text-transform:none;color:var(--dim)">${o.desc}</small>` : ''}</button>`).join('')}</div>`,
      buttons: [{ label: 'Cancelar', value: null }],
      acts: { pick: (v, el, back, close) => close(options[+v].value) }
    });
  },
  toast(text, ms = 3200) {
    if (!this.toastsEl) return;
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = text;
    this.toastsEl.appendChild(t);
    while (this.toastsEl.children.length > 4) this.toastsEl.firstChild.remove();
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms / (Settings.d ? Settings.d.textSpeed : 1));
  },
  nowPlaying(name) {
    if (!this.layer) return;
    $$('.np', this.layer).forEach(e => e.remove());
    const n = document.createElement('div'); n.className = 'np'; n.innerHTML = `♪ ${t('nowplaying')}: <b>${esc(name)}</b>`;
    this.layer.appendChild(n); setTimeout(() => n.remove(), 5200);
  },
  /* Tela de carregamento com dica aleatória e silhueta em pose */
  async loading(ms = 900) {
    const el = document.createElement('div'); el.className = 'loading';
    el.innerHTML = `<div class="sil">${Art.silhouette(pick(['win', 'taunt', 'idle', 'crouch']))}</div><div class="spinner"></div><div class="tip"><b>DICA</b>${esc(pick(TIPS))}</div>`;
    this.layer.appendChild(el);
    await sleep(ms / Settings.speed());
    el.style.transition = 'opacity .25s'; el.style.opacity = '0';
    await sleep(250); el.remove();
  },
  /* Cenas especiais: type = win | lose | title | contract | debut | injury | retire | info */
  scene(type, { big = '', sub = '', look = null, pose = 'win', belt = false, ms = 0, extra = '' } = {}) {
    return new Promise(res => {
      const el = document.createElement('div'); el.className = 'scene ' + type;
      el.innerHTML = `${look ? `<div class="av">${Art.avatar(look, { pose, belt, glow: type === 'win' || type === 'title' ? '#f5c542' : null })}</div>` : ''}
        ${belt ? '<div class="belt"></div>' : ''}<div class="big">${big}</div><div class="sub">${sub}</div>${extra}<div class="hint">toque para continuar</div>`;
      this.layer.appendChild(el);
      if (type === 'win' || type === 'title' || type === 'debut') { FX.confetti(type === 'title' ? 1.5 : 1); Snd.cheer(1.4); }
      if (type === 'title') { Snd.bell(3); FX.pyro(innerWidth * .2, innerHeight); FX.pyro(innerWidth * .8, innerHeight); Snd.pyro(); }
      if (type === 'contract') { Snd.coin(); FX.confetti(.6); }
      if (type === 'lose') FX.rain();
      if (type === 'injury') { Snd.gasp(); FX.shake(5); }
      if (type === 'retire') { Snd.cheer(1); Snd.bell(10); }
      let done = false;
      const close = () => { if (done) return; done = true; el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => { el.remove(); res(); }, 300); };
      setTimeout(() => el.addEventListener('click', close), 450);
      if (ms) setTimeout(close, ms);
    });
  },
  /* Barras e componentes reutilizáveis */
  bar(v, max, { cls = '', color = '', label = '', lg = false } = {}) {
    const pct = clamp(max ? v / max * 100 : 0, 0, 100);
    return `<div class="bar ${cls} ${lg ? 'lg' : ''}"><i style="width:${pct}%;${color ? `--c:${color}` : ''}"></i><b>${label}</b></div>`;
  },
  toggle(on, act, v = '') { return `<div class="toggle ${on ? 'on' : ''}" data-a="${act}" data-v="${v}" role="switch" aria-checked="${on}"></div>`; },
  seg(options, cur, act) { return `<div class="seg">${options.map(([v, l]) => `<button class="${String(v) === String(cur) ? 'on' : ''}" data-a="${act}" data-v="${v}">${l}</button>`).join('')}</div>`; }
};
