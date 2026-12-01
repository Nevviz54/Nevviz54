'use strict';
/* =========================================================
   03_music.js — trilha sonora original gerada por código.
   Cada faixa tem BPM, tom, escala, progressão e estrutura
   própria (intro, verso, refrão, ponte, final) e dura 2–3 min.
   Nenhuma música tem direitos autorais: tudo é sintetizado.
   ========================================================= */
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10],
  mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11],
  blues: [0, 3, 5, 6, 7, 10], penta: [0, 3, 5, 7, 10], pentaM: [0, 2, 4, 7, 9]
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const BLUES12 = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];

/* g = gênero, root = nota MIDI do baixo, v/c/b = progressões (semitons) do verso, refrão e ponte */
const TRACKS = [
  // ---- ROCK ----
  { id: 'lona_quente', n: 'Lona Quente', g: 'Rock', st: 'rock', bpm: 140, root: 40, lead: 'penta', mood: 'Energético', dur: 150, seed: 11, dist: 22, v: [0, 0, 8, 10], c: [0, 8, 3, 10], b: [5, 5, 8, 10] },
  { id: 'corda_bamba', n: 'Corda Bamba', g: 'Rock', st: 'rock', bpm: 126, root: 33, lead: 'pentaM', mood: 'Confiante', dur: 165, seed: 22, dist: 18, v: [0, 10, 5, 0], c: [5, 0, 10, 7], b: [10, 5, 7, 7] },
  { id: 'turne_van', n: 'Turnê de Van', g: 'Rock', st: 'rock', bpm: 118, root: 38, lead: 'pentaM', mood: 'Estrada', dur: 175, seed: 33, dist: 14, v: [0, 7, 9, 5], c: [5, 0, 7, 7], b: [9, 5, 0, 7] },
  // ---- METAL ----
  { id: 'aco_cadeira', n: 'Aço e Cadeira', g: 'Metal', st: 'metal', bpm: 168, root: 28, lead: 'phryg', mood: 'Agressivo', dur: 150, seed: 44, dist: 70, gallop: true, v: [0, 0, 1, 0], c: [0, 8, 5, 1], b: [3, 1, 0, 1] },
  { id: 'jaula_ferro', n: 'Jaula de Ferro', g: 'Metal', st: 'metal', bpm: 100, root: 25, lead: 'harm', mood: 'Pesado', dur: 160, seed: 55, dist: 80, half: true, v: [0, 0, 3, 1], c: [0, 8, 7, 3], b: [5, 3, 1, 0] },
  { id: 'contagem_tres', n: 'Contagem de Três', g: 'Metal', st: 'metal', bpm: 184, root: 26, lead: 'minor', mood: 'Thrash', dur: 140, seed: 66, dist: 65, v: [0, 3, 0, 5], c: [0, 10, 8, 7], b: [8, 7, 5, 3] },
  // ---- BLUES ----
  { id: 'blues_vestiario', n: 'Blues do Vestiário', g: 'Blues', st: 'blues', bpm: 86, root: 33, lead: 'blues', mood: 'Malandro', dur: 170, seed: 77, dist: 7 },
  { id: 'estrada_poeirenta', n: 'Estrada Poeirenta', g: 'Blues', st: 'blues', bpm: 104, root: 28, lead: 'blues', mood: 'Viajante', dur: 160, seed: 88, dist: 9 },
  { id: 'gelo_joelho', n: 'Gelo no Joelho', g: 'Blues', st: 'blues', bpm: 66, root: 31, lead: 'blues', mood: 'Melancólico', dur: 180, seed: 99, dist: 5, minorBlues: true },
  // ---- RAP AMERICANO ----
  { id: 'main_event_money', n: 'Main Event Money', g: 'Rap', st: 'trap', bpm: 140, root: 29, lead: 'harm', mood: 'Trap', dur: 150, seed: 111, v: [0, 0, 8, 7], c: [0, 3, 8, 7], b: [5, 3, 1, 0] },
  { id: 'steel_chair_cypher', n: 'Steel Chair Cypher', g: 'Rap', st: 'boombap', bpm: 90, root: 26, lead: 'minor', mood: 'Boom bap', dur: 155, seed: 122, v: [0, 0, 5, 3], c: [0, 8, 5, 7], b: [3, 5, 8, 7] },
  { id: 'backstage_flow', n: 'Backstage Flow', g: 'Rap', st: 'boombap', bpm: 86, root: 34, lead: 'dorian', mood: 'Jazzy', dur: 165, seed: 133, jazz: true, v: [0, 5, 0, 5], c: [3, 5, 0, 10], b: [8, 7, 5, 3] },
  // ---- PUNK ----
  { id: 'desqualificado', n: 'Desqualificado!', g: 'Punk', st: 'punk', bpm: 190, root: 33, lead: 'pentaM', mood: 'Caótico', dur: 130, seed: 144, dist: 40, v: [0, 5, 7, 5], c: [0, 7, 9, 5], b: [9, 7, 5, 7] },
  { id: 'golpe_baixo', n: 'Golpe Baixo', g: 'Punk', st: 'punk', bpm: 176, root: 28, lead: 'penta', mood: 'Sujo', dur: 125, seed: 155, dist: 45, v: [0, 3, 5, 3], c: [0, 10, 8, 10], b: [5, 3, 0, 10] },
  { id: 'tres_acordes', n: 'Três Acordes e um Suplex', g: 'Punk', st: 'punk', bpm: 200, root: 31, lead: 'pentaM', mood: 'Festa', dur: 135, seed: 166, dist: 38, v: [0, 5, 7, 7], c: [0, 5, 7, 5], b: [7, 5, 0, 7] }
];

/* ---------- Banco de dados local (IndexedDB) para músicas importadas ---------- */
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise(res => {
      try {
        const r = indexedDB.open('ringdeck', 1);
        r.onupgradeneeded = () => { try { r.result.createObjectStore('tracks', { keyPath: 'id' }); } catch (e) { /* ok */ } };
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  },
  async op(mode, fn) {
    const db = await this.open(); if (!db) return null;
    return new Promise(res => {
      try { const tx = db.transaction('tracks', mode); const st = tx.objectStore('tracks'); const rq = fn(st); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); } catch (e) { res(null); }
    });
  },
  all() { return this.op('readonly', s => s.getAll()); },
  put(o) { return this.op('readwrite', s => s.put(o)); },
  del(id) { return this.op('readwrite', s => s.delete(id)); }
};

/* ---------- Motor de síntese de uma faixa ---------- */
class SongEngine {
  constructor(def, out, { startBar = 0, loop = false } = {}) {
    this.def = def; this.c = Snd.ctx; this.out = out; this.loop = loop;
    this.st = 60 / def.bpm / 4; // duração de 1/16
    this.rng = mulberry32(def.seed);
    this.bars = this.compose();
    this.step = startBar * 16; this.total = this.bars.length * 16;
    this.swing = def.st === 'blues' ? 0.667 : def.st === 'boombap' ? 0.33 : 0;
    this.buildGuitar();
    this.motifs = {};
    for (const s of ['intro', 'verse', 'chorus', 'bridge', 'outro']) this.motifs[s] = this.makeMotif(s);
    this.onEnd = null; this.timer = null; this.stopped = false;
  }
  compose() {
    const d = this.def, barSec = this.st * 16, total = Math.max(16, Math.round(d.dur / barSec));
    const blues = d.st === 'blues';
    const L = blues ? 12 : 8, introL = blues ? 4 : 4, outroL = blues ? 4 : 4;
    const seq = [['intro', introL]];
    const cyc = blues ? ['verse', 'chorus', 'bridge', 'chorus', 'verse', 'bridge'] : ['verse', 'chorus', 'verse', 'chorus', 'bridge', 'chorus'];
    let used = introL, i = 0;
    while (used + L + outroL <= total + 2) { seq.push([cyc[i % cyc.length], L]); used += L; i++; }
    seq.push(['outro', outroL]);
    const bars = [];
    for (const [sec, len] of seq) {
      for (let b = 0; b < len; b++) {
        let chord;
        if (blues) chord = sec === 'intro' || sec === 'outro' ? BLUES12[8 + b % 4] : BLUES12[b % 12];
        else { const p = sec === 'chorus' || sec === 'outro' ? d.c : sec === 'bridge' ? d.b : d.v; chord = p[Math.floor(b / (len >= 8 ? 2 : 1)) % p.length]; }
        bars.push({ sec, i: b, len, chord, last: b === len - 1 });
      }
    }
    bars[bars.length - 1].final = true;
    return bars;
  }
  makeMotif(sec) {
    const r = this.rng, dens = { rock: .32, metal: .45, blues: .3, boombap: .22, trap: .3, punk: .35 }[this.def.st] || .3;
    const m = new Array(32).fill(null); const len = new Array(32).fill(1);
    let deg = Math.floor(r() * 4);
    for (let i = 0; i < 32; i++) {
      const strong = i % 4 === 0;
      if (r() < (strong ? dens * 1.6 : dens)) { deg = clamp(deg + Math.floor(r() * 5) - 2, -2, 8); m[i] = deg; }
    }
    // segunda metade repete a primeira com pequena variação (soa "composto")
    for (let i = 16; i < 28; i++) if (r() < .6) m[i] = m[i - 16];
    for (let i = 0; i < 32; i++) if (m[i] != null) { let k = 1; while (k < 4 && i + k < 32 && m[i + k] == null) k++; len[i] = k; }
    return { m, len };
  }
  buildGuitar() {
    const c = this.c, k = this.def.dist || 20;
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; curve[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    this.gIn = c.createGain(); this.gIn.gain.value = 1;
    const ws = c.createWaveShaper(); ws.curve = curve; ws.oversample = '2x';
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = k > 50 ? 3600 : 3000;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 800; pk.gain.value = -4;
    const post = c.createGain(); post.gain.value = k > 50 ? .16 : k > 20 ? .2 : .32;
    this.gIn.connect(ws); ws.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(post); post.connect(this.out);
  }
  start() {
    this.next = this.c.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }
  stop() { this.stopped = true; clearInterval(this.timer); this.timer = null; }
  tick() {
    if (this.stopped) return;
    const c = this.c;
    if (this.next < c.currentTime - .5) this.next = c.currentTime + .05; // aba ficou em segundo plano
    while (this.next < c.currentTime + 0.15) {
      if (this.step >= this.total) {
        if (this.loop) { this.step = 0; } else { this.stop(); const cb = this.onEnd; setTimeout(() => cb && cb(), 2200); return; }
      }
      const b = this.bars[Math.floor(this.step / 16)], s = this.step % 16;
      let t = this.next;
      if (this.swing && s % 4 === 2) t += this.st * this.swing;
      try { this.play(b, s, t); } catch (e) { /* nunca derruba o jogo */ }
      this.next += this.st; this.step++;
    }
  }
  play(b, s, t) {
    if (b.final && s === 0) { this.crash(t, .5); this.kick(t, 1); if (this.def.st === 'boombap' || this.def.st === 'trap') this.sub(t, this.def.root, this.st * 12, .5); else this.power(t, this.def.root + 12, this.st * 30, { vol: .8 }); this.bass(t, this.def.root, this.st * 24, .5); return; }
    if (b.final) return;
    this[this.def.st](b, s, t);
  }

  /* ---- estilos ---- */
  rock(b, s, t) {
    const d = this.def, root = d.root + b.chord, ch = b.sec === 'chorus' || b.sec === 'outro';
    if (b.sec === 'intro' && b.i < 2) {
      if (s === 0 && b.i === 0) this.power(t, root + 12, this.st * 30, { vol: .6 });
      if (s % 4 === 0) this.hat(t, .22); if (b.i === 1 && s >= 8 && s % 2 === 0) this.snare(t, .3 + s * .03);
      return;
    }
    if (s === 0 || s === 8 || (ch && s === 6) || (!ch && s === 10 && b.i % 2)) this.kick(t, 1);
    if (s === 4 || s === 12) this.snare(t, .9);
    if (s % 2 === 0) this.hat(t, s % 4 === 0 ? .26 : .16, ch && s % 4 === 2);
    if (s === 0 && (b.i === 0 || (ch && b.i % 2 === 0))) this.crash(t, .4);
    if (b.last && s >= 12) this.snare(t, .45 + (s - 12) * .12);
    if (s % 2 === 0) this.bass(t, root + (s === 14 && b.i % 2 ? 12 : 0), this.st * 1.8, .5);
    if (b.sec === 'verse') { if (s % 2 === 0) this.power(t, root + 12, this.st * 1.4, { mute: true, vol: .5 }); }
    else if (ch) { if ([0, 3, 6, 8, 11, 14].includes(s)) this.power(t, root + 12, this.st * (s === 8 ? 2.8 : 2.4), { vol: .72 }); }
    else if (b.sec === 'bridge') { if (s === 0 || s === 8) this.power(t, root + 12, this.st * 7.5, { vol: .55 }); }
    else if (s % 2 === 0) this.power(t, root + 12, this.st * 1.5, { mute: true, vol: .45 });
    if (ch || b.sec === 'bridge') this.melody(b, s, t, { wave: 'sawtooth', oct: 24, vol: .085, dur: 1.6 });
  }
  metal(b, s, t) {
    const d = this.def, root = d.root + b.chord, ch = b.sec === 'chorus' || b.sec === 'outro';
    if (b.sec === 'intro' && b.i < 2) {
      if (s === 0) { this.power(t, root + 12, this.st * 15, { vol: .7 }); this.crash(t, .45); this.kick(t, 1); }
      if (b.i === 1 && s >= 8 && s % 2 === 0) this.tom(t, 170 - (s - 8) * 12);
      return;
    }
    if (d.half) {
      if ([0, 3, 6, 10].includes(s)) this.kick(t, 1); if (s === 8) this.snare(t, 1);
      if (s % 2 === 0) this.hat(t, .22, ch); if (s === 0) this.crash(t, ch ? .4 : .25);
    } else if (ch) {
      if (s % 2 === 0) this.kick(t, .8); if (s % 4 === 2) this.snare(t, .85); if (s % 4 === 0) this.crash(t, .16);
    } else {
      this.kick(t, s % 2 ? .45 : .8); if (s === 4 || s === 12) this.snare(t, .9); if (s % 4 === 0) this.hat(t, .22);
    }
    if (b.last && s >= 8 && s % 2 === 0) this.tom(t, 180 - (s - 8) * 12);
    if (b.sec === 'verse' || b.sec === 'bridge') {
      const pat = d.gallop ? [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1] : d.half ? [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0] : [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1];
      if (pat[s]) this.power(t, (s === 0 || s === 8) ? root + 12 : d.root + 12, this.st * (d.half ? 2.5 : .9), { mute: !d.half, vol: s % 4 === 0 ? .7 : .5 });
    } else if (s % 4 === 0) this.power(t, root + 12, this.st * 3.8, { vol: .8 });
    if (s % 2 === 0) this.bass(t, b.sec === 'verse' ? d.root : root, this.st * 1.6, .55);
    if (ch) this.melody(b, s, t, { wave: 'sawtooth', oct: 24, vol: .075, dur: 1 });
  }
  blues(b, s, t) {
    const d = this.def, root = d.root + b.chord, minor = !!d.minorBlues;
    if (b.sec === 'intro' && b.i === 0 && s === 0) this.crash(t, .25);
    if (s === 0 || s === 8 || (s === 10 && b.i % 2)) this.kick(t, .65);
    if (s === 4 || s === 12) this.snare(t, .45);
    if (s % 2 === 0) this.ride(t, s % 4 === 0 ? .2 : .13);
    if (s % 4 === 0) {
      const walk = minor ? [0, 3, 7, 10] : [0, 4, 7, 9], beat = s / 4;
      const iv = b.i % 2 === 0 ? walk[beat] : walk[3 - beat];
      this.bass(t, root + iv, this.st * 3.4, .55, 'triangle');
    }
    const ch7 = [root + 24, root + 24 + (minor ? 3 : 4), root + 31, root + 34];
    if (b.sec === 'verse' || b.sec === 'chorus') { if (s === 2 || s === 10) this.organ(t, ch7, this.st * 2.6, b.sec === 'chorus' ? .08 : .06); }
    else if (s === 0) this.organ(t, ch7, this.st * 14, .05);
    if (b.sec === 'bridge' || b.sec === 'intro' || (b.i % 2 === 1 && b.sec !== 'outro')) this.melody(b, s, t, { wave: 'sawtooth', oct: 24, vol: .1, dur: 1.4, gtr: true });
  }
  boombap(b, s, t) {
    const d = this.def, root = d.root + b.chord, intro = b.sec === 'intro';
    if (this.rng() < .3) this.vinyl(t);
    if (!intro || b.i >= 2) {
      if (s === 0 || s === 7 || s === 10 || (s === 3 && b.i % 2)) this.kick(t, 1);
      if (s === 4 || s === 12) this.snare(t, .8, true);
      if (s % 2 === 0) this.hat(t, s % 4 === 0 ? .17 : .1);
      if (s === 0 || s === 10) this.sub(t, root, this.st * (s === 0 ? 6 : 4), .5);
    }
    const ch = d.jazz ? [root + 24, root + 27, root + 31, root + 34, root + 38] : [root + 24, root + 27, root + 31, root + 34];
    if (s === 0 || s === 6 || (s === 11 && b.i % 2)) this.keys(t, ch, this.st * (s === 0 ? 5 : 3), d.jazz ? .07 : .08);
    if (b.sec === 'chorus' || b.sec === 'bridge') this.melody(b, s, t, { wave: 'triangle', oct: 36, vol: .085, dur: 2 });
    if (b.last && s === 12 && b.sec !== 'outro') this.scratch(t);
  }
  trap(b, s, t) {
    const d = this.def, root = d.root + b.chord, intro = b.sec === 'intro';
    if (!intro || b.i >= 2) {
      this.hat(t, s % 4 === 0 ? .15 : .09);
      if ((s === 7 || s === 15) && b.i % 2) for (let k = 1; k < 3; k++) this.hat(t + this.st * k / 3, .07);
      if (s === 14 && b.i % 4 === 3) for (let k = 1; k < 4; k++) this.hat(t + this.st * k / 4, .06);
    }
    if (!intro) {
      if (s === 8) this.clap(t, .8);
      if (s === 0 || s === 7 || s === 10 || (s === 13 && b.i % 2)) this.kick(t, .85);
      if (s === 0 || s === 10) this.e808(t, root, this.st * (s === 0 ? 7 : 5), s === 10 && b.i % 2 ? root + 7 : null);
    }
    if (s === 0 && b.i % 2 === 0) this.pad(t, [root + 24, root + 27, root + 31], this.st * 32, .035);
    this.melody(b, s, t, { wave: 'sine', oct: 36, vol: .09, dur: 1, bell: true });
  }
  punk(b, s, t) {
    const d = this.def, root = d.root + b.chord, ch = b.sec === 'chorus' || b.sec === 'outro';
    if (b.sec === 'intro' && b.i < 2) { if (s % 2 === 0) this.power(t, root + 12, this.st * 1.6, { vol: .55, mute: true }); if (s === 0 && b.i === 0) this.crash(t, .35); if (b.i === 1 && s >= 8) this.snare(t, .5); return; }
    if (ch) { if (s % 4 === 0) this.kick(t, 1); if (s % 4 === 2) this.snare(t, .9); if (s % 2 === 0) this.crash(t, .1); }
    else { if (s === 0 || s === 6 || s === 8) this.kick(t, 1); if (s === 4 || s === 12) this.snare(t, .9); if (s % 2 === 0) this.hat(t, .24); }
    if (b.last && s >= 12) this.snare(t, .7);
    if (s % 2 === 0) { this.power(t, root + 12, this.st * 1.7, { vol: .68, mute: !ch }); this.bass(t, root, this.st * 1.7, .55); }
    if (b.sec === 'chorus') this.melody(b, s, t, { wave: 'square', oct: 24, vol: .055, dur: 2 });
  }
  melody(b, s, t, o) {
    const mo = this.motifs[b.sec]; if (!mo) return;
    const idx = (b.i % 2) * 16 + s, deg = mo.m[idx]; if (deg == null) return;
    const sc = SCALES[this.def.lead] || SCALES.penta, n = sc.length;
    const semi = sc[((deg % n) + n) % n] + 12 * Math.floor(deg / n);
    this.lead(t, mtof(this.def.root + o.oct + semi), this.st * mo.len[idx] * (o.dur || 1), o);
  }

  /* ---- instrumentos ---- */
  g(t, peak, a, d, out) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, .0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out || this.out); return g; }
  osc(type, f, t, dur, dest) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dur + .05); return o; }
  nz(t, dur, ftype, f, q, dest) { const s = this.c.createBufferSource(); s.buffer = Snd.noiseBuf; const fl = this.c.createBiquadFilter(); fl.type = ftype; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(dest); s.start(t, Math.random()); s.stop(t + dur + .05); return fl; }
  kick(t, v) { const g = this.g(t, .9 * v, .002, .32); const o = this.osc('sine', 150, t, .4, g); o.frequency.exponentialRampToValueAtTime(42, t + .1); this.nz(t, .02, 'highpass', 3000, 1, this.g(t, .15 * v, .001, .02)); }
  snare(t, v, fat) { this.nz(t, .18, 'bandpass', 1900, .8, this.g(t, .5 * v, .001, .16)); const o = this.osc('triangle', 190, t, .12, this.g(t, .35 * v, .001, .09)); o.frequency.exponentialRampToValueAtTime(150, t + .08); if (fat) this.nz(t, .22, 'lowpass', 900, .7, this.g(t, .3 * v, .002, .2)); }
  clap(t, v) { for (const o of [0, .011, .023]) this.nz(t + o, .03, 'bandpass', 1500, 1.2, this.g(t + o, .45 * v, .001, .03)); this.nz(t + .03, .2, 'bandpass', 1300, 1, this.g(t + .03, .3 * v, .002, .18)); }
  hat(t, v, open) { this.nz(t, open ? .25 : .05, 'highpass', 7500, 1, this.g(t, v, .001, open ? .22 : .035)); }
  ride(t, v) { this.nz(t, .3, 'highpass', 5200, 1, this.g(t, v * .8, .001, .28)); this.osc('sine', 3520, t, .3, this.g(t, v * .08, .001, .3)); }
  crash(t, v) { this.nz(t, 1.5, 'highpass', 3500, .7, this.g(t, v, .002, 1.4)); }
  tom(t, f) { const o = this.osc('sine', f, t, .3, this.g(t, .6, .002, .25)); o.frequency.exponentialRampToValueAtTime(f * .6, t + .25); }
  bass(t, m, dur, v, wave = 'sawtooth') {
    const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 2; lp.connect(this.g(t, .45 * v, .005, dur));
    this.osc(wave, mtof(m), t, dur, lp);
  }
  sub(t, m, dur, v) { this.osc('sine', mtof(m), t, dur, this.g(t, .7 * v, .01, dur)); }
  e808(t, m, dur, glide) { const o = this.osc('sine', mtof(m), t, dur, this.g(t, .75, .005, dur)); if (glide) o.frequency.exponentialRampToValueAtTime(mtof(glide), t + this.st * 2); }
  power(t, m, dur, { mute = false, vol = .6 } = {}) {
    const d = mute ? Math.min(dur, this.st * 1.2) : dur;
    const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (mute ? .7 : 1), t + .006);
    g.gain.setTargetAtTime(vol * .6, t + .02, mute ? .03 : .3); g.gain.setTargetAtTime(0.0001, t + d, .04); g.connect(this.gIn);
    for (const iv of [0, 7, 12]) for (const dt of [-7, 7]) { const o = this.osc('sawtooth', mtof(m + iv), t, d + .25, g); o.detune.value = dt; }
  }
  organ(t, ms, dur, v) {
    const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .02); g.gain.setTargetAtTime(0.0001, t + dur, .05); g.connect(this.out);
    for (const m of ms) { const f = mtof(m); this.osc('sine', f, t, dur + .3, g); const h = this.c.createGain(); h.gain.value = .5; h.connect(g); this.osc('sine', f * 2, t, dur + .3, h); const h3 = this.c.createGain(); h3.gain.value = .25; h3.connect(g); this.osc('sine', f * 3, t, dur + .3, h3); }
  }
  keys(t, ms, dur, v) {
    const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(this.g(t, v, .004, dur));
    for (const m of ms) { this.osc('triangle', mtof(m), t, dur, lp); }
  }
  pad(t, ms, dur, v) {
    const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * .3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(this.out); lp.connect(g);
    for (const m of ms) { const o = this.osc('sawtooth', mtof(m), t, dur, lp); o.detune.value = (Math.random() - .5) * 14; }
  }
  lead(t, f, dur, o) {
    const dest = o.gtr ? this.gIn : this.out;
    const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol * (o.gtr ? 3 : 1), t + .01);
    g.gain.setTargetAtTime(0.0001, t + dur * (o.bell ? .3 : .85), o.bell ? .15 : .05); g.connect(dest);
    const osc = this.osc(o.wave, f, t, dur + .4, g);
    if (!o.bell) { const l = this.c.createOscillator(); l.frequency.value = 5.5; const lg = this.c.createGain(); lg.gain.value = f * .007; l.connect(lg); lg.connect(osc.frequency); l.start(t + .08); l.stop(t + dur + .4); }
    else { const h = this.c.createGain(); h.gain.value = .35; h.connect(g); this.osc('sine', f * 2.76, t, dur, h); }
  }
  vinyl(t) { this.nz(t, .01, 'highpass', 3000, 1, this.g(t, .05 + Math.random() * .05, .001, .008)); }
  scratch(t) { const fl = this.nz(t, .3, 'bandpass', 500, 3, this.g(t, .35, .01, .28)); fl.frequency.setValueAtTime(500, t); fl.frequency.exponentialRampToValueAtTime(2200, t + .12); fl.frequency.exponentialRampToValueAtTime(600, t + .28); }
}

/* ---------- Tocador ---------- */
const Music = {
  tracks: [], cur: null, curId: null, mode: null, played: new Set(), eng: null, src: null, out: null, prevMode: null,
  init() {
    this.tracks = TRACKS.map(d => Object.assign({}, d));
    IDB.all().then(list => {
      if (!list) return;
      for (const it of list) this.tracks.push({ id: it.id, n: it.n, g: 'Importada', imported: true, data: it.data, mood: 'Sua música', bpm: '—', dur: it.dur || 0 });
    });
  },
  get(id) { return this.tracks.find(t => t.id === id); },
  enabled(id) { return Settings.d.music.enabled[id] !== false; },
  setEnabled(id, on) { Settings.d.music.enabled[id] = !!on; Settings.save(); },
  genres() { return ['Rock', 'Metal', 'Blues', 'Rap', 'Punk', 'Importada']; },
  _stopCur(fade = .6) {
    const eng = this.eng, src = this.src, out = this.out;
    this.eng = null; this.src = null; this.out = null;
    if (eng) eng.stop();
    if (out && Snd.ctx) {
      try { out.gain.setTargetAtTime(0.0001, Snd.ctx.currentTime, fade / 4); } catch (e) { /* ok */ }
      setTimeout(() => { try { if (src) src.stop(); out.disconnect(); } catch (e) { /* ok */ } }, fade * 1000 + 300);
    }
  },
  stop(fade = .6) { this._stopCur(fade); this.cur = null; this.curId = null; },
  async play(id, { loop = false, startBar = 0, announce = true } = {}) {
    if (!Snd.ok) return;
    const tr = this.get(id) || this.tracks[0];
    this._stopCur(.5);
    this.cur = tr; this.curId = tr.id;
    const out = Snd.ctx.createGain(); out.gain.value = 0.0001; out.connect(Snd.bus.music);
    out.gain.setTargetAtTime(.85, Snd.ctx.currentTime, .15);
    this.out = out;
    const myOut = out;
    if (tr.imported) {
      try {
        if (!tr.buffer) tr.buffer = await Snd.ctx.decodeAudioData(tr.data.slice(0));
        if (this.out !== myOut) return;
        const s = Snd.ctx.createBufferSource(); s.buffer = tr.buffer; s.loop = loop; s.connect(out); s.start();
        s.onended = () => { if (this.out === myOut && !loop) this.onEnd(); };
        this.src = s;
      } catch (e) { UI.toast('Não foi possível tocar "' + tr.n + '".'); setTimeout(() => this.onEnd(), 500); return; }
    } else {
      const eng = new SongEngine(tr, out, { startBar, loop });
      eng.onEnd = () => { if (this.eng === eng) this.onEnd(); };
      this.eng = eng; eng.start();
    }
    if (announce && window.UI) UI.nowPlaying(tr.n);
  },
  onEnd() {
    if (this.mode === 'menu') this.play(this.curId, { announce: false });
    else if (this.mode === 'game') this.next();
  },
  pool() {
    let p = this.tracks.filter(t => this.enabled(t.id));
    if (!p.length) p = [];
    return p;
  },
  next() {
    const pool = this.pool();
    if (!pool.length) { this.stop(); return; }
    let left = pool.filter(t => !this.played.has(t.id) && t.id !== this.curId);
    if (!left.length) { this.played.clear(); left = pool.filter(t => t.id !== this.curId); if (!left.length) left = pool; }
    const tr = pick(left); this.played.add(tr.id);
    this.play(tr.id);
  },
  menu() {
    this.mode = 'menu';
    const id = Settings.d.music.menuTrack;
    if (this.curId === id && (this.eng || this.src)) return;
    this.play(this.get(id) ? id : 'aco_cadeira');
  },
  game() {
    if (this.mode === 'game' && (this.eng || this.src)) return;
    this.mode = 'game'; this.next();
  },
  preview(id) { this.mode = 'preview'; const tr = this.get(id); this.play(id, { loop: true, startBar: tr && !tr.imported ? 4 : 0 }); },
  entrance(id) {
    this.prevMode = this.mode === 'entrance' ? this.prevMode : this.mode; this.mode = 'entrance';
    const tr = this.get(id) || pick(this.tracks.filter(t => !t.imported));
    this.play(tr.id, { loop: true, startBar: tr.imported ? 0 : (tr.st === 'blues' ? 4 : 12), announce: false });
  },
  endEntrance() { if (this.mode === 'entrance') { this.mode = 'game'; this.next(); } },
  skip() { if (this.mode !== 'game') this.mode = 'game'; this.next(); },
  async importFiles(files) {
    let n = 0;
    for (const f of files) {
      try {
        const data = await f.arrayBuffer();
        Snd.unlock();
        const buf = await Snd.ctx.decodeAudioData(data.slice(0));
        const id = 'imp_' + uid('m');
        const name = f.name.replace(/\.[^.]+$/, '').slice(0, 60);
        const tr = { id, n: name, g: 'Importada', imported: true, data, buffer: buf, mood: 'Sua música', bpm: '—', dur: Math.round(buf.duration) };
        this.tracks.push(tr);
        await IDB.put({ id, n: name, data, dur: tr.dur });
        n++;
      } catch (e) { UI.toast('Arquivo inválido: ' + esc(f.name)); }
    }
    if (n) UI.toast(`🎵 ${n} música(s) importada(s).`);
    return n;
  },
  async remove(id) { this.tracks = this.tracks.filter(t => t.id !== id); await IDB.del(id); if (this.curId === id) this.next(); }
};
