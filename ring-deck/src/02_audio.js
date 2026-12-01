'use strict';
/* =========================================================
   02_audio.js — efeitos sonoros e torcida, tudo gerado na hora
   com a Web Audio API (nenhum arquivo de som externo).
   Barramentos separados: música, efeitos, torcida, interface.
   A voz/narração usa a fala do navegador (speechSynthesis).
   ========================================================= */
const Snd = {
  ctx: null, out: null, comp: null, bus: {}, noiseBuf: null, crowd: null, ok: false,

  init() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = this.ctx = new AC();
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -10; this.comp.ratio.value = 4;
      this.out = c.createGain();
      this.out.connect(this.comp); this.comp.connect(c.destination);
      for (const k of ['music', 'sfx', 'crowd', 'ui']) { const g = c.createGain(); g.connect(this.out); this.bus[k] = g; }
      const len = c.sampleRate * 2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.ok = true;
      this.applyVolumes();
      return true;
    } catch (e) { this.ctx = null; this.ok = false; return false; }
  },
  unlock() {
    this.init();
    try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* ok */ }
  },
  get running() { return !!(this.ctx && this.ctx.state === 'running'); },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  applyVolumes() {
    if (!this.ctx || !Settings.d) return;
    const v = Settings.d.vol, t = this.ctx.currentTime;
    const set = (g, val) => g.gain.setTargetAtTime(val, t, 0.05);
    set(this.out, (v.master / 100) ** 1.5);
    set(this.bus.music, (v.music / 100) ** 1.5 * 0.9);
    set(this.bus.sfx, (v.sfx / 100) ** 1.5);
    set(this.bus.crowd, (v.crowd / 100) ** 1.5 * 0.8);
    set(this.bus.ui, (v.ui / 100) ** 1.5 * 0.7);
  },

  /* ---- blocos básicos ---- */
  _env(g, t, a, peak, d, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(end, t + a + d);
  },
  _noise(t, dur, { type = 'bandpass', f = 1000, q = 1, vol = .5, a = .002, bus = 'sfx', f2 = null, out = null } = {}) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    s.loop = dur > 1.9;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain(); this._env(g, t, a, vol, dur);
    s.connect(fl); fl.connect(g); g.connect(out || this.bus[bus]);
    s.start(t, Math.random() * 1.5); s.stop(t + a + dur + .05);
  },
  _tone(t, f, dur, { type = 'sine', vol = .4, a = .003, f2 = null, bus = 'sfx', out = null } = {}) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain(); this._env(g, t, a, vol, dur);
    o.connect(g); g.connect(out || this.bus[bus]);
    o.start(t); o.stop(t + a + dur + .05);
  },
  _safe(fn) { if (!this.ok || !this.ctx) return; try { fn(this.ctx.currentTime + 0.005); } catch (e) { /* sem som */ } },

  /* ---- efeitos ---- */
  click() { this._safe(t => { this._tone(t, 900, .04, { type: 'square', vol: .12, bus: 'ui' }); this._tone(t + .01, 1400, .03, { vol: .08, bus: 'ui' }); }); },
  tick() { this._safe(t => this._tone(t, 1800, .02, { vol: .07, bus: 'ui' })); },
  error() { this._safe(t => { this._tone(t, 220, .12, { type: 'square', vol: .12, bus: 'ui' }); this._tone(t + .1, 160, .16, { type: 'square', vol: .12, bus: 'ui' }); }); },
  coin() { this._safe(t => { this._tone(t, 988, .08, { type: 'square', vol: .1, bus: 'ui' }); this._tone(t + .07, 1319, .25, { type: 'square', vol: .1, bus: 'ui' }); }); },
  levelUp() { this._safe(t => { [523, 659, 784, 1047].forEach((f, i) => this._tone(t + i * .09, f, .25, { type: 'triangle', vol: .18, bus: 'ui' })); }); },
  whoosh() { this._safe(t => this._noise(t, .22, { f: 600, f2: 3000, q: 2, vol: .25 })); },
  card() { this._safe(t => { this._noise(t, .09, { type: 'highpass', f: 2500, vol: .18 }); }); },
  heartbeat() {
    this._safe(t => {
      for (const o of [0, .22]) { this._tone(t + o, 60, .18, { vol: o ? .5 : .75, f2: 38 }); this._noise(t + o, .08, { type: 'lowpass', f: 140, vol: .3 }); }
    });
  },
  hit(power = 1) {
    this._safe(t => {
      const p = clamp(power, .3, 2);
      this._noise(t, .08 + p * .04, { type: 'lowpass', f: 1800 + p * 800, vol: .35 * p });
      this._tone(t, 140 + p * 40, .12, { type: 'triangle', vol: .35 * p, f2: 50 });
      this._noise(t, .03, { type: 'highpass', f: 3000, vol: .2 });
    });
  },
  slam(power = 1) {
    this._safe(t => {
      const p = clamp(power, .5, 2);
      this._tone(t, 110, .5, { vol: .9 * p, f2: 32 });
      this._noise(t, .35, { type: 'lowpass', f: 600, vol: .55 * p });
      this._noise(t, .5, { type: 'bandpass', f: 220, q: 3, vol: .35 * p }); // lona e molas do ringue
      this._tone(t + .02, 70, .6, { type: 'triangle', vol: .3 * p, f2: 45 });
    });
  },
  chair() {
    this._safe(t => {
      [523, 1271, 1960, 2733, 3310].forEach((f, i) => this._tone(t, f, .5 - i * .06, { type: i % 2 ? 'square' : 'sine', vol: .14 - i * .015 }));
      this._noise(t, .12, { type: 'highpass', f: 2000, vol: .4 });
      this._tone(t, 120, .2, { vol: .4, f2: 60 });
    });
  },
  table() { this._safe(t => { this.slam(1.4); for (let i = 0; i < 6; i++) this._noise(t + i * .03 + Math.random() * .03, .1, { type: 'bandpass', f: 800 + Math.random() * 1500, q: 2, vol: .3 }); }); },
  bell(n = 1) {
    this._safe(t => {
      for (let k = 0; k < n; k++) {
        const s = t + k * .35;
        [830, 1660 * 1.01, 2490 * .99, 3600].forEach((f, i) => this._tone(s, f, 1.4 - i * .25, { vol: .22 / (i + 1), a: .001 }));
      }
    });
  },
  countSlap() { this._safe(t => { this._noise(t, .09, { type: 'bandpass', f: 400, q: 1.5, vol: .7 }); this._tone(t, 90, .1, { vol: .5, f2: 50 }); }); },
  sparkle() { this._safe(t => { for (let i = 0; i < 6; i++) this._tone(t + i * .05, 2000 + Math.random() * 3000, .12, { vol: .05 }); }); },
  pyro() {
    this._safe(t => {
      this._tone(t, 90, .8, { vol: .8, f2: 30 });
      this._noise(t, 1.2, { type: 'lowpass', f: 1200, f2: 200, vol: .7 });
      for (let i = 0; i < 14; i++) this._noise(t + .2 + Math.random() * 1.2, .05, { type: 'highpass', f: 3000, vol: .25 });
    });
  },
  staticCrackle(dur = 2) {
    this._safe(t => {
      this._noise(t, dur, { type: 'bandpass', f: 2500, q: .6, vol: .12 });
      for (let i = 0; i < dur * 12; i++) this._noise(t + Math.random() * dur, .02, { type: 'highpass', f: 4000, vol: .3 });
    });
  },
  cheer(amount = 1) {
    this._safe(t => {
      const a = clamp(amount, .2, 2);
      this._noise(t, 1.6 + a, { type: 'bandpass', f: 1100, q: .7, vol: .35 * a, a: .15, bus: 'crowd' });
      this._noise(t, 1.4 + a, { type: 'bandpass', f: 2600, q: 1, vol: .18 * a, a: .2, bus: 'crowd' });
      for (let i = 0; i < 8 * a; i++) this._tone(t + Math.random() * .8, 1800 + Math.random() * 1600, .25, { type: 'sine', vol: .03, f2: 2400 + Math.random() * 800, bus: 'crowd' }); // assobios
    });
  },
  boo(amount = 1) {
    this._safe(t => {
      const a = clamp(amount, .2, 2);
      this._noise(t, 1.8, { type: 'bandpass', f: 320, q: 2.5, vol: .5 * a, a: .25, bus: 'crowd' });
      this._noise(t, 1.6, { type: 'bandpass', f: 520, q: 3, vol: .3 * a, a: .3, bus: 'crowd' });
    });
  },
  gasp() { this._safe(t => this._noise(t, .7, { type: 'bandpass', f: 900, f2: 1600, q: 1.2, vol: .4, a: .05, bus: 'crowd' })); },

  /* ---- ambiente de torcida contínuo ---- */
  crowdStart(level = .3) {
    if (!this.ok || this.crowd) return;
    try {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = .5;
      const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 2500;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(f1); f1.connect(f2); f2.connect(g); g.connect(this.bus.crowd); s.start();
      this.crowd = { s, g, level, timer: setInterval(() => this._crowdWave(), 600) };
      this.crowdLevel(level);
    } catch (e) { this.crowd = null; }
  },
  _crowdWave() {
    if (!this.crowd || !this.ctx) return;
    const t = this.ctx.currentTime; const L = this.crowd.level;
    this.crowd.g.gain.setTargetAtTime(Math.max(.0001, L * (.22 + Math.random() * .1)), t, .4);
  },
  crowdLevel(l) { if (this.crowd) { this.crowd.level = clamp(l, 0, 1.5); this._crowdWave(); } },
  crowdStop() {
    if (!this.crowd) return;
    try { const c = this.crowd; c.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, .3); clearInterval(c.timer); setTimeout(() => { try { c.s.stop(); } catch (e) { /* ok */ } }, 1200); } catch (e) { /* ok */ }
    this.crowd = null;
  },

  /* ---- narração (voz do navegador) ---- */
  say(text, { rate = 1.05, pitch = .9, interrupt = false } = {}) {
    try {
      if (!Settings.d.voiceOn || !('speechSynthesis' in window)) return;
      const vol = (Settings.d.vol.voice / 100) * (Settings.d.vol.master / 100);
      if (vol <= 0.01) return;
      if (interrupt) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const lang = Settings.d.lang === 'en' ? 'en-US' : 'pt-BR';
      u.lang = lang; u.rate = rate * (Settings.d.textSpeed || 1) ** .3; u.pitch = pitch; u.volume = clamp(vol, 0, 1);
      const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* sem voz */ }
  },
  hush() { try { speechSynthesis.cancel(); } catch (e) { /* ok */ } }
};
