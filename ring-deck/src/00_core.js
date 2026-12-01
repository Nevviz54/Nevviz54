'use strict';
/* =========================================================
   00_core.js — utilitários, armazenamento seguro e configurações
   ========================================================= */
const RD = { version: '1.0.0', title: 'RING DECK', studio: 'D.F.B.G. PRODUCTIONS' };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const sum = arr => arr.reduce((a, b) => a + b, 0);
const avg = arr => (arr.length ? sum(arr) / arr.length : 0);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function wpick(items, wfn) {
  const ws = items.map(wfn); const tot = sum(ws); if (tot <= 0) return items[0];
  let r = Math.random() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 8) + (Date.now() % 1e6).toString(36);
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const fmtMoney = v => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('pt-BR');
const fmtNum = v => Math.round(v).toLocaleString('pt-BR');
const deepClone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
function starsHTML(v) {
  v = clamp(Math.round(v * 4) / 4, 0, 5);
  let s = '';
  for (let i = 1; i <= 5; i++) {
    if (v >= i) s += '★';
    else if (v >= i - 0.75 && v > i - 1) s += v >= i - 0.25 ? '★' : (v >= i - 0.5 ? '½' : '¼');
    else s += '<span class="e">★</span>';
  }
  return `<span class="stars">${s}</span>`;
}
function starsText(v) { v = Math.round(v * 4) / 4; const f = Math.floor(v); const r = v - f; return '★'.repeat(f) + (r >= .75 ? '¾' : r >= .5 ? '½' : r >= .25 ? '¼' : '') + ` (${v.toFixed(2)})`; }

/* ---------- Armazenamento à prova de falhas ----------
   Se o localStorage falhar (modo privado, cheio, bloqueado), o jogo continua
   usando uma cópia em memória e avisa o jogador uma vez. */
const Store = {
  mem: {}, warned: false,
  get(k, d) {
    try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { /* segue */ }
    if (k in this.mem) { try { return JSON.parse(this.mem[k]); } catch (e) { /* segue */ } }
    return d;
  },
  set(k, v) {
    let s;
    try { s = JSON.stringify(v); } catch (e) { return false; }
    this.mem[k] = s;
    try { localStorage.setItem(k, s); return true; } catch (e) {
      if (!this.warned) { this.warned = true; setTimeout(() => window.UI && UI.toast('⚠️ Não foi possível salvar no navegador. O progresso vale só nesta sessão (use Exportar save).'), 50); }
      return false;
    }
  },
  del(k) { delete this.mem[k]; try { localStorage.removeItem(k); } catch (e) { /* ok */ } },
  has(k) { try { if (localStorage.getItem(k) != null) return true; } catch (e) { /* ok */ } return k in this.mem; }
};

/* Código de save: JSON -> UTF-8 -> base64 (com prefixo e checagem simples) */
const SaveCode = {
  encode(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return 'RDK1:' + (hashStr(json) % 9973) + ':' + btoa(bin);
  },
  decode(code) {
    code = String(code || '').trim().replace(/\s+/g, '');
    const m = code.match(/^RDK1:(\d+):(.+)$/);
    if (!m) throw new Error('Código inválido');
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    if (hashStr(json) % 9973 !== +m[1]) throw new Error('Código corrompido');
    return JSON.parse(json);
  }
};

/* ---------- Configurações ---------- */
const QUALITY_PRESETS = {
  low:   { particles: false, glow: false, shadows: false, shake: true, cardAnim: false, crowd: false, pyro: false },
  med:   { particles: true, glow: false, shadows: true, shake: true, cardAnim: true, crowd: true, pyro: false },
  high:  { particles: true, glow: true, shadows: true, shake: true, cardAnim: true, crowd: true, pyro: true },
  ultra: { particles: true, glow: true, shadows: true, shake: true, cardAnim: true, crowd: true, pyro: true }
};
const DEFAULT_SETTINGS = {
  res: 'native', fullscreen: false, uiScale: 100, fps: 60, quality: 'high',
  gfx: Object.assign({}, QUALITY_PRESETS.high),
  vol: { master: 80, music: 55, sfx: 80, crowd: 55, voice: 70, ui: 60 },
  music: { enabled: {}, menuTrack: 'aco_cadeira', genre: 'all' },
  blood: true, difficulty: 'pro', animSpeed: 1, textSpeed: 1, lang: 'pt', skipIntro: false,
  colorblind: false, textSize: 100, voiceOn: true
};
const DIFFS = {
  novato: { n: 'Novato', cpuDmg: .85, react: .45, noise: .9, zone: 1.35, kick: 1.25, reward: .8 },
  pro:    { n: 'Profissional', cpuDmg: 1, react: .7, noise: .5, zone: 1, kick: 1, reward: 1 },
  lenda:  { n: 'Lenda', cpuDmg: 1.1, react: .85, noise: .28, zone: .85, kick: .88, reward: 1.2 },
  hof:    { n: 'Hall da Fama', cpuDmg: 1.22, react: .95, noise: .12, zone: .7, kick: .78, reward: 1.45 }
};
const Settings = {
  d: null,
  load() {
    const s = Store.get('rd_settings', {});
    const d = deepClone(DEFAULT_SETTINGS);
    for (const k in s) {
      if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) Object.assign(d[k], s[k]);
      else d[k] = s[k];
    }
    this.d = d;
    return d;
  },
  save() { Store.set('rd_settings', this.d); },
  setQuality(q) { this.d.quality = q; this.d.gfx = Object.assign({}, QUALITY_PRESETS[q] || QUALITY_PRESETS.high); this.save(); this.apply(); },
  gfx(k) { return !!(this.d && this.d.gfx[k]); },
  speed() { return this.d ? this.d.animSpeed : 1; },
  diff() { return DIFFS[this.d.difficulty] || DIFFS.pro; },
  apply() {
    const d = this.d; const b = document.body;
    document.documentElement.style.fontSize = (16 * d.uiScale / 100) + 'px';
    b.style.setProperty('--txtscale', d.textSize / 100);
    b.classList.toggle('cb', !!d.colorblind);
    b.classList.toggle('noglow', !d.gfx.glow);
    b.classList.toggle('noshadow', !d.gfx.shadows);
    if (window.Snd) Snd.applyVolumes();
    if (window.Stage) Stage.resize();
    if (window.FX) FX.resize();
  }
};

/* Lê o modo de tela cheia de forma segura */
const Screen = {
  async full(on) {
    try {
      if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen();
      else if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch (e) { UI.toast('Tela cheia não disponível neste navegador.'); }
  }
};
