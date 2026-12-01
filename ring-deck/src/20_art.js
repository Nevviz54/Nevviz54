'use strict';
/* =========================================================
   20_art.js — avatares estilizados (SVG), cenário das arenas
   (canvas de fundo) e partículas (faíscas, poeira, confete,
   pirotecnia, sangue). Nada de fotos ou logos oficiais.
   ========================================================= */
const SKIN = ['#f6d7c3', '#eac3a2', '#d6a079', '#b97f55', '#8d5a3b', '#5e3b26'];
const HAIR_COLORS = ['#111111', '#3b2414', '#6b4423', '#a0522d', '#d4a017', '#e6e2d3', '#c0392b', '#2563eb', '#db2777', '#16a34a'];
const ATTIRE_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#111827', '#f8fafc', '#a16207', '#64748b', '#d4af37', '#7f1d1d'];
const HAIR_STYLES = ['curto', 'raspado', 'careca', 'longo', 'moicano', 'rabo', 'black', 'topete'];
const BEARDS = ['nenhuma', 'cavanhaque', 'cheia', 'bigode', 'por fazer'];
const TATTOOS = ['nenhuma', 'braço', 'peito', 'fechado'];
const MASKS = ['nenhuma', 'lucha', 'meia', 'pintura'];
const ATTIRES = ['sunga', 'calça', 'macacão', 'bermuda'];
const POSES = ['Braços abertos', 'Punho erguido', 'Apontar pra torcida', 'De joelhos', 'Cinturão no ombro', 'Pose de força'];

const Art = {
  lookFromSeed(seed, gender, style) {
    const r = mulberry32(seed);
    const pk = a => a[Math.floor(r() * a.length)];
    const f = gender === 'F';
    return {
      skin: pk(SKIN), hair: f ? pk(['longo', 'rabo', 'curto', 'black', 'longo']) : pk(HAIR_STYLES), hairColor: pk(HAIR_COLORS.slice(0, f ? 10 : 6)),
      beard: f ? 'nenhuma' : pk(BEARDS), tattoo: r() < .35 ? pk(TATTOOS.slice(1)) : 'nenhuma',
      mask: style === 'highflyer' && r() < .3 ? 'lucha' : r() < .05 ? 'pintura' : 'nenhuma',
      attire: f ? pk(['macacão', 'sunga', 'calça']) : pk(ATTIRES), c1: pk(ATTIRE_COLORS), c2: pk(ATTIRE_COLORS),
      build: style === 'powerhouse' ? 'heavy' : style === 'highflyer' ? 'slim' : pk(['normal', 'normal', 'slim', 'heavy']), gender: f ? 'F' : 'M'
    };
  },
  /* Poses: ângulos (radianos, 0 = para baixo, + = para frente) de ombro/cotovelo/quadril/joelho */
  POSE: {
    idle:   { la: [.6, -1.9], ra: [.9, -2.1], ll: [-.12, .05], rl: [.18, .05], lean: 0 },
    attack: { la: [.4, -1.6], ra: [1.75, -.1], ll: [-.35, .1], rl: [.45, .05], lean: .12 },
    hurt:   { la: [-.6, -.6], ra: [-.3, -.8], ll: [.1, .2], rl: [.3, .3], lean: -.25 },
    win:    { la: [2.9, -.1], ra: [-2.9, .1], ll: [-.15, 0], rl: [.15, 0], lean: 0 },
    taunt:  { la: [1.6, -.3], ra: [-1.6, .3], ll: [-.2, 0], rl: [.2, 0], lean: 0 },
    grab:   { la: [1.4, -.4], ra: [1.5, -.3], ll: [-.3, .2], rl: [.35, .1], lean: .18 },
    crouch: { la: [.9, -1.6], ra: [1.1, -1.8], ll: [-.9, 1.9], rl: [.6, 1.7], lean: .15 },
    fly:    { la: [2.6, -.3], ra: [2.2, -.2], ll: [-.9, .6], rl: [-.6, .8], lean: .5 },
    down:   { la: [.3, 0], ra: [-.3, 0], ll: [-.05, 0], rl: [.05, 0], lean: 0 }
  },
  avatar(look, { pose = 'idle', sil = false, glow = null, belt = false, cls = '' } = {}) {
    const L = look || this.lookFromSeed(1, 'M', 'brawler');
    const P = this.POSE[pose] || this.POSE.idle;
    const bw = L.build === 'heavy' ? 1.22 : L.build === 'slim' ? .86 : 1;
    const f = L.gender === 'F';
    const skin = sil ? '#05040a' : L.skin, c1 = sil ? '#05040a' : L.c1, c2 = sil ? '#05040a' : L.c2;
    const hairC = sil ? '#05040a' : L.hairColor;
    const S = 'stroke-linecap="round" stroke-linejoin="round" fill="none"';
    const limb = (x, y, a1, l1, a2, l2, w, col, bootCol) => {
      const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1;
      const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
      let s = `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${col}" stroke-width="${w}" ${S}/>`;
      if (bootCol) {
        const bx = x1 + Math.sin(a1 + a2) * l2 * .45, by = y1 + Math.cos(a1 + a2) * l2 * .45;
        s += `<path d="M${bx.toFixed(1)} ${by.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${bootCol}" stroke-width="${w + 1.5}" ${S}/>`;
        s += `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${(w / 2 + 1).toFixed(1)}" fill="${bootCol}"/>`;
      }
      return s;
    };
    const lw = 8.5 * bw, aw = 7 * bw;
    const shY = 40, hipY = 84, sx = 15 * bw, hx = 8.5 * bw;
    const legCol = L.attire === 'calça' || L.attire === 'macacão' ? c1 : skin;
    const boot = c2;
    // pernas
    let s = '';
    s += limb(50 - hx * .6, hipY, P.ll[0], 26, P.ll[1], 28, lw, legCol, boot);
    s += limb(50 + hx * .6, hipY, P.rl[0], 26, P.rl[1], 28, lw, legCol, boot);
    // braço de trás
    s += limb(50 - sx + 3, shY + 3, -P.la[0], 21, -P.la[1], 20, aw, skin);
    // tronco
    const tw = 13 * bw, ww = 10 * bw;
    const torsoFill = L.attire === 'macacão' || f ? c1 : skin;
    s += `<path d="M${50 - sx} ${shY} Q50 ${shY - 6} ${50 + sx} ${shY} L${50 + ww} ${hipY} L${50 - ww} ${hipY} Z" fill="${torsoFill}"/>`;
    if (f && L.attire !== 'macacão') s += `<path d="M${50 - sx + 2} ${shY + 18} L${50 + sx - 2} ${shY + 18} L${50 + ww} ${hipY} L${50 - ww} ${hipY} Z" fill="${skin}"/>`;
    if (!f && L.attire !== 'macacão' && !sil) s += `<path d="M${50 - 7 * bw} ${shY + 12} q7 4 14 0 M50 ${shY + 22} v14 M${50 - 6 * bw} ${shY + 30} h${12 * bw}" stroke="rgba(0,0,0,.18)" stroke-width="1.6" fill="none"/>`;
    if (L.tattoo === 'peito' || L.tattoo === 'fechado') if (!sil) s += `<path d="M${50 - 9 * bw} ${shY + 6} q4 6 9 2 q5 -4 9 2" stroke="#1e293b" stroke-width="2" opacity=".55" fill="none"/>`;
    // calção / sunga
    const trunkH = L.attire === 'bermuda' ? 18 : 12;
    s += `<path d="M${50 - ww - 1} ${hipY - 6} L${50 + ww + 1} ${hipY - 6} L${50 + ww + 2} ${hipY + trunkH - 4} L50 ${hipY + 3} L${50 - ww - 2} ${hipY + trunkH - 4} Z" fill="${c1}"/>`;
    s += `<rect x="${50 - ww - 1}" y="${hipY - 7}" width="${ww * 2 + 2}" height="3.5" rx="1.5" fill="${c2}"/>`;
    // cabeça
    s += `<rect x="46" y="${shY - 10}" width="8" height="9" fill="${skin}"/>`;
    const hy = shY - 18;
    s += `<circle cx="50" cy="${hy}" r="10.5" fill="${skin}"/>`;
    // máscara
    if (L.mask === 'lucha' && !sil) s += `<path d="M39.5 ${hy} a10.5 10.5 0 0 1 21 0 v3 a10.5 10.5 0 0 1 -21 0 Z" fill="${c2}"/><path d="M43 ${hy - 2} q3 -3 5 0 q-2 2 -5 0 M57 ${hy - 2} q-3 -3 -5 0 q2 2 5 0" fill="#fff"/><path d="M50 ${hy - 10} v8" stroke="${c1}" stroke-width="2"/>`;
    if (L.mask === 'meia' && !sil) s += `<path d="M39.5 ${hy - 1} h21 v-2 a10.5 10.5 0 0 0 -21 0 Z" fill="${c2}"/><path d="M43 ${hy - 3} h4 M53 ${hy - 3} h4" stroke="#fff" stroke-width="1.6"/>`;
    if (L.mask === 'pintura' && !sil) s += `<path d="M42 ${hy - 4} l5 4 l-5 3 M58 ${hy - 4} l-5 4 l5 3" stroke="${c2}" stroke-width="2.2" fill="none"/>`;
    // cabelo
    if (L.mask !== 'lucha') {
      const hc = hairC;
      const H = {
        curto: `<path d="M39.6 ${hy - 1} a10.5 10.5 0 0 1 20.8 0 q-4 -5 -10.4 -5 q-6 0 -10.4 5z" fill="${hc}"/>`,
        raspado: `<path d="M40 ${hy - 2} a10.5 10.5 0 0 1 20 0 q-10 -4 -20 0z" fill="${hc}" opacity=".7"/>`,
        careca: '',
        longo: `<path d="M39 ${hy + 1} a11 11 0 0 1 22 0 l1 16 q-2 2 -4 0 l-1 -14 q-7 -6 -14 0 l-1 14 q-2 2 -4 0z" fill="${hc}"/>`,
        moicano: `<path d="M47 ${hy - 9} q3 -9 6 0 v6 h-6z" fill="${hc}"/>`,
        rabo: `<path d="M39.6 ${hy - 1} a10.5 10.5 0 0 1 20.8 0 q-10 -6 -20.8 0z" fill="${hc}"/><path d="M40 ${hy - 2} q-7 6 -5 16" stroke="${hc}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
        black: `<circle cx="50" cy="${hy - 5}" r="12" fill="${hc}"/>`,
        topete: `<path d="M40 ${hy - 2} q2 -12 14 -10 q8 2 6 9 q-10 -5 -20 1z" fill="${hc}"/>`
      };
      s += H[L.hair] || '';
    }
    if (!sil && L.mask !== 'lucha') {
      s += `<circle cx="54.5" cy="${hy - 1}" r="1.3" fill="#111"/>`; // olho (perfil 3/4)
      const B = { cavanhaque: `<path d="M50 ${hy + 6} q3 4 6 0 v3 q-3 3 -6 0z" fill="${hairC}"/>`, cheia: `<path d="M41 ${hy + 1} q9 14 19 0 v3 q-9 11 -19 0z" fill="${hairC}"/>`, bigode: `<path d="M50 ${hy + 4} q3 -2 7 1" stroke="${hairC}" stroke-width="2" fill="none"/>`, 'por fazer': `<path d="M42 ${hy + 3} q8 10 17 0" stroke="${hairC}" stroke-width="3" opacity=".35" fill="none"/>` };
      s += B[L.beard] || '';
    }
    // braço da frente
    s += limb(50 + sx - 3, shY + 3, P.ra[0], 21, P.ra[1], 20, aw, skin);
    if ((L.tattoo === 'braço' || L.tattoo === 'fechado') && !sil) {
      const x = 50 + sx - 3, y = shY + 3, a = P.ra[0];
      s += `<path d="M${x + Math.sin(a) * 6} ${y + Math.cos(a) * 6} L${x + Math.sin(a) * 16} ${y + Math.cos(a) * 16}" stroke="#1e293b" stroke-width="${aw * .55}" opacity=".5" stroke-dasharray="3 2" fill="none"/>`;
    }
    if (belt && !sil) s += `<g transform="translate(${50 + sx - 10} ${shY - 2}) rotate(-25)"><rect x="-4" y="0" width="30" height="7" rx="3" fill="#3b2208"/><circle cx="11" cy="3.5" r="6" fill="#f5c542" stroke="#fde68a"/></g>`;
    const rot = pose === 'down' ? `rotate(-82 50 ${hipY + 20}) translate(0 26)` : `rotate(${(P.lean * 57).toFixed(1)} 50 ${hipY + 50})`;
    const gl = glow && Settings.gfx('glow') ? `filter="drop-shadow(0 0 6px ${glow})"` : '';
    return `<svg viewBox="0 0 100 160" class="${cls}" ${gl} preserveAspectRatio="xMidYMax meet"><g transform="${rot}">${s}</g></svg>`;
  },
  silhouette(pose = 'win') { return this.avatar(this.lookFromSeed(randi(1, 1e6), chance(.5) ? 'M' : 'F', 'powerhouse'), { pose, sil: true }); },
  bodyMini(parts) {
    const c = v => v >= 60 ? 'var(--red)' : v >= 30 ? '#f59e0b' : '#22c55e';
    return `<svg class="body-mini" viewBox="0 0 34 52"><circle cx="17" cy="7" r="5.5" fill="${c(parts.head)}"/><rect x="11" y="13.5" width="12" height="16" rx="3" fill="${c(parts.torso)}"/>
      <rect x="4" y="14" width="5.5" height="15" rx="2.5" fill="${c(parts.arms)}"/><rect x="24.5" y="14" width="5.5" height="15" rx="2.5" fill="${c(parts.arms)}"/>
      <rect x="11.5" y="31" width="5" height="19" rx="2.5" fill="${c(parts.legs)}"/><rect x="17.5" y="31" width="5" height="19" rx="2.5" fill="${c(parts.legs)}"/></svg>`;
  },
  refSVG() {
    return `<svg viewBox="0 0 100 160"><g><path d="M42 84 L38 150 M58 84 L62 150" stroke="#111" stroke-width="8" stroke-linecap="round"/><path d="M35 40 Q50 34 65 40 L60 86 L40 86Z" fill="#f8fafc"/>
      <path d="M40 42 v42 M46 40 v46 M52 40 v46 M58 42 v42" stroke="#111" stroke-width="2.5"/><circle cx="50" cy="22" r="10" fill="#d6a079"/><path d="M40 21 a10 10 0 0 1 20 0 q-10 -5 -20 0z" fill="#333"/>
      <path d="M36 44 L28 78 M64 44 L72 76" stroke="#d6a079" stroke-width="7" stroke-linecap="round"/></g></svg>`;
  }
};

/* =========================================================
   Stage — cenário de fundo (canvas) com holofotes e torcida.
   tier 0 = quintal, 1 = ginásio, 2 = salão, 3 = indie lotada,
   4 = arena de TV, 5 = estádio com telão.
   ========================================================= */
const Stage = {
  cv: null, ctx: null, w: 0, h: 0, scale: 1, tier: 5, mode: 'menu', t: 0, last: 0, raf: 0, crowd: [], color: '#ff2d75', label: '', hype: .3, ring: false, running: false,
  init() {
    this.cv = $('#bg'); this.ctx = this.cv.getContext('2d');
    window.addEventListener('resize', () => this.resize());
    this.resize();
  },
  resize() {
    if (!this.cv) return;
    const cssW = this.cv.clientWidth || window.innerWidth, cssH = this.cv.clientHeight || window.innerHeight;
    const res = Settings.d ? Settings.d.res : 'native';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let sc = dpr;
    const target = { '720p': 720, '900p': 900, '1080p': 1080, '1440p': 1440 }[res];
    if (target) sc = target / Math.min(cssW, cssH);
    sc = clamp(sc, .35, 3);
    this.scale = sc; this.w = Math.round(cssW * sc); this.h = Math.round(cssH * sc);
    this.cv.width = this.w; this.cv.height = this.h;
    this.makeCrowd();
  },
  set(o) {
    Object.assign(this, o);
    this.makeCrowd();
    if (!this.running) this.start();
  },
  makeCrowd() {
    const n = [14, 60, 110, 220, 320, 420][this.tier] * (Settings.d && Settings.d.quality === 'ultra' ? 1.4 : Settings.d && Settings.d.quality === 'low' ? .4 : 1);
    const r = mulberry32(this.tier * 77 + 3);
    this.crowd = [];
    for (let i = 0; i < n; i++) this.crowd.push({ x: r(), y: r(), c: ATTIRE_COLORS[Math.floor(r() * ATTIRE_COLORS.length)], p: r() * 6.28, s: .6 + r() * .8 });
  },
  start() {
    this.running = true;
    const loop = ts => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const fps = Settings.d ? Settings.d.fps : 60;
      if (ts - this.last < 1000 / fps - 2) return;
      const dt = Math.min(.1, (ts - this.last) / 1000); this.last = ts; this.t += dt;
      if (document.hidden) return;
      try { this.draw(); } catch (e) { /* desenho nunca derruba o jogo */ }
    };
    this.raf = requestAnimationFrame(loop);
  },
  stop() { this.running = false; cancelAnimationFrame(this.raf); },
  draw() {
    const c = this.ctx, W = this.w, H = this.h, T = this.tier, t = this.t;
    c.globalCompositeOperation = 'source-over';
    // céu / paredes
    let g = c.createLinearGradient(0, 0, 0, H);
    if (T === 0) { g.addColorStop(0, '#0b1230'); g.addColorStop(.6, '#1b1440'); g.addColorStop(1, '#2a1a1a'); }
    else if (T <= 2) { g.addColorStop(0, '#1a1714'); g.addColorStop(1, '#0c0a08'); }
    else { g.addColorStop(0, '#05040b'); g.addColorStop(.55, '#100c22'); g.addColorStop(1, '#05040a'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const horizon = this.ring && this.rb ? this.rb[0] * H - H * .015 : H * .5;
    if (T === 0) this.drawBackyard(c, W, H, horizon, t);
    else if (T <= 2) this.drawGym(c, W, H, horizon, t, T);
    else this.drawArena(c, W, H, horizon, t, T);
    if (this.ring) this.drawRing(c, W, H, T);
    // holofotes
    if (T >= 2 && Settings.gfx('glow')) {
      c.globalCompositeOperation = 'lighter';
      const n = T >= 4 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const ang = Math.sin(t * (.4 + i * .13) + i * 2) * .5;
        const x0 = W * (i + .5) / n, x1 = x0 + Math.sin(ang) * W * .6;
        const gr = c.createLinearGradient(x0, 0, x1, H);
        const col = i % 2 ? '255,45,117' : '34,211,238';
        gr.addColorStop(0, `rgba(${col},.22)`); gr.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = gr; c.beginPath(); c.moveTo(x0 - W * .01, 0); c.lineTo(x1 - W * .14, H); c.lineTo(x1 + W * .14, H); c.lineTo(x0 + W * .01, 0); c.closePath(); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
    // vinheta
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.7)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  },
  drawCrowd(c, W, H, top, bottom, t, size) {
    const anim = Settings.gfx('crowd');
    const amp = (.6 + this.hype * 1.6) * size * .25;
    for (const p of this.crowd) {
      const x = p.x * W, y = top + p.y * (bottom - top);
      const sz = size * p.s * (.55 + .45 * (y - top) / (bottom - top + 1));
      const bob = anim ? Math.abs(Math.sin(t * (2 + this.hype * 4) * p.s + p.p)) * amp : 0;
      c.fillStyle = p.c; c.globalAlpha = .55;
      c.fillRect(x - sz * .5, y - bob, sz, sz * 1.2);
      c.fillStyle = '#d6a079'; c.globalAlpha = .45;
      c.beginPath(); c.arc(x, y - bob - sz * .35, sz * .35, 0, 6.28); c.fill();
      if (anim && this.hype > .7 && p.s > 1.25) { c.fillStyle = '#fff'; c.globalAlpha = .5; c.fillRect(x + sz * .3, y - bob - sz * 1.2, sz * .2, sz * .7); }
    }
    c.globalAlpha = 1;
  },
  drawBackyard(c, W, H, hz, t) {
    // estrelas
    const r = mulberry32(5);
    c.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { c.globalAlpha = .3 + .4 * Math.abs(Math.sin(t + i)); c.fillRect(r() * W, r() * hz * .8, 1.5 * this.scale, 1.5 * this.scale); }
    c.globalAlpha = 1;
    // casa ao fundo
    c.fillStyle = '#2a2236'; c.fillRect(W * .62, hz * .55, W * .3, hz * .5);
    c.fillStyle = '#3a2f4a'; c.beginPath(); c.moveTo(W * .6, hz * .58); c.lineTo(W * .77, hz * .35); c.lineTo(W * .94, hz * .58); c.fill();
    c.fillStyle = '#f5c542'; c.globalAlpha = .75; c.fillRect(W * .68, hz * .7, W * .05, hz * .12); c.fillRect(W * .8, hz * .7, W * .05, hz * .12); c.globalAlpha = 1;
    // cerca de madeira
    const fy = hz * .78;
    c.fillStyle = '#5b3a1e';
    for (let x = 0; x < W; x += W / 28) { c.fillRect(x, fy, W / 34, hz * .35); c.beginPath(); c.moveTo(x, fy); c.lineTo(x + W / 68, fy - W / 60); c.lineTo(x + W / 34, fy); c.fill(); }
    c.fillStyle = '#4a2f18'; c.fillRect(0, fy + hz * .08, W, hz * .03); c.fillRect(0, fy + hz * .22, W, hz * .03);
    // varal de lâmpadas
    c.strokeStyle = '#222'; c.lineWidth = 1.5 * this.scale; c.beginPath(); c.moveTo(0, hz * .3);
    for (let i = 0; i <= 10; i++) c.lineTo(W * i / 10, hz * .3 + Math.sin(i / 10 * Math.PI) * hz * .12);
    c.stroke();
    for (let i = 0; i <= 20; i++) {
      const x = W * i / 20, y = hz * .3 + Math.sin(i / 20 * Math.PI) * hz * .12 + 4 * this.scale;
      const on = .6 + .4 * Math.sin(t * 3 + i);
      c.fillStyle = ['#fde68a', '#f87171', '#86efac', '#93c5fd'][i % 4]; c.globalAlpha = on;
      c.beginPath(); c.arc(x, y, 3.5 * this.scale, 0, 6.28); c.fill();
    }
    c.globalAlpha = 1;
    // grama
    const gg = c.createLinearGradient(0, hz, 0, H); gg.addColorStop(0, '#1f3d1a'); gg.addColorStop(1, '#0d1a0b');
    c.fillStyle = gg; c.fillRect(0, hz + hz * .12, W, H);
    // poucas pessoas em cadeiras de plástico
    this.drawCrowd(c, W, H, hz * .95, hz * 1.12, t, 16 * this.scale);
  },
  drawGym(c, W, H, hz, t, T) {
    // parede de tijolos/azulejos e arquibancada
    c.fillStyle = T === 1 ? '#2b2620' : '#231d2b'; c.fillRect(0, 0, W, hz * 1.05);
    c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1;
    for (let y = 0; y < hz; y += 18 * this.scale) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // luzes fluorescentes
    for (let i = 0; i < 5; i++) { const x = W * (i + .5) / 5; c.fillStyle = `rgba(230,240,255,${.55 + .1 * Math.sin(t * 8 + i * 3)})`; c.fillRect(x - W * .05, hz * .08, W * .1, 5 * this.scale); }
    // faixa / bandeira
    c.fillStyle = this.color; c.globalAlpha = .85; c.fillRect(W * .3, hz * .22, W * .4, hz * .14); c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.font = `900 ${Math.round(hz * .08)}px Impact, Arial Black, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText((this.label || '').toUpperCase(), W * .5, hz * .29);
    // arquibancada
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#3a3226' : '#443a2c'; c.fillRect(0, hz * .5 + i * hz * .09, W, hz * .09); }
    this.drawCrowd(c, W, H, hz * .52, hz * 1.02, t, (T === 1 ? 14 : 12) * this.scale);
    c.fillStyle = '#16120d'; c.fillRect(0, hz * 1.05, W, H);
  },
  drawArena(c, W, H, hz, t, T) {
    // telão
    if (T >= 4) {
      const tw = W * .46, th = hz * .32, tx = W / 2 - tw / 2, ty = hz * .08;
      c.fillStyle = '#000'; c.fillRect(tx - 6, ty - 6, tw + 12, th + 12);
      const tg = c.createLinearGradient(tx, ty, tx + tw, ty + th);
      const hue = (t * 30) % 360;
      tg.addColorStop(0, `hsla(${hue},80%,45%,.9)`); tg.addColorStop(1, this.color);
      c.fillStyle = tg; c.fillRect(tx, ty, tw, th);
      c.fillStyle = '#fff'; c.font = `900 ${Math.round(th * .32)}px Impact, Arial Black, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText((this.label || 'RING DECK').toUpperCase(), W / 2, ty + th / 2);
      c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = ty; y < ty + th; y += 4 * this.scale) c.fillRect(tx, y, tw, 1);
    }
    // arquibancadas em curva
    const top = T >= 4 ? hz * .45 : hz * .2;
    for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(${20 + i * 3},${16 + i * 2},${36 + i * 4},1)`; c.fillRect(0, top + i * (hz * 1.05 - top) / 10, W, (hz * 1.05 - top) / 10 + 1); }
    this.drawCrowd(c, W, H, top, hz * 1.04, t, (T >= 5 ? 9 : 11) * this.scale);
    // flashes de câmera
    if (Settings.gfx('particles') && this.hype > .4) {
      for (let i = 0; i < 3; i++) if (Math.random() < .08 * this.hype) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(Math.random() * W, top + Math.random() * (hz - top), 3 * this.scale, 0, 6.28); c.fill(); }
    }
    c.fillStyle = '#07060c'; c.fillRect(0, hz * 1.05, W, H);
    // barricada
    c.fillStyle = '#1f2937'; c.fillRect(0, hz * 1.03, W, hz * .05);
    c.fillStyle = this.color; c.globalAlpha = .5; c.fillRect(0, hz * 1.03, W, 3 * this.scale); c.globalAlpha = 1;
  },
  drawRing(c, W, H, T) {
    // ringue em perspectiva
    const cx = W / 2, top = this.rb ? this.rb[0] * H : H * .55, bot = this.rb ? this.rb[1] * H : H * .86, tw = W * .62, bw = W * .9;
    const apron = T === 0 ? '#555' : this.color;
    c.fillStyle = '#000'; c.globalAlpha = .45; c.beginPath(); c.ellipse(cx, bot + H * .03, bw * .55, H * .04, 0, 0, 6.28); c.fill(); c.globalAlpha = 1;
    c.fillStyle = apron; c.beginPath(); c.moveTo(cx - bw / 2, bot); c.lineTo(cx + bw / 2, bot); c.lineTo(cx + bw / 2, bot + H * .06); c.lineTo(cx - bw / 2, bot + H * .06); c.fill();
    const mat = c.createLinearGradient(0, top, 0, bot); mat.addColorStop(0, T === 0 ? '#5a6b7a' : '#e5e7eb'); mat.addColorStop(1, T === 0 ? '#3d4a55' : '#9ca3af');
    c.fillStyle = mat; c.beginPath(); c.moveTo(cx - tw / 2, top); c.lineTo(cx + tw / 2, top); c.lineTo(cx + bw / 2, bot); c.lineTo(cx - bw / 2, bot); c.closePath(); c.fill();
    if (T >= 3) { c.fillStyle = this.color; c.globalAlpha = .18; c.beginPath(); c.ellipse(cx, (top + bot) / 2, tw * .2, (bot - top) * .22, 0, 0, 6.28); c.fill(); c.globalAlpha = 1; }
    // postes e cordas
    const postH = H * .16;
    const posts = [[cx - tw / 2, top], [cx + tw / 2, top], [cx + bw / 2, bot], [cx - bw / 2, bot]];
    c.lineWidth = 3 * this.scale;
    const ropeCols = T === 0 ? ['#bbb', '#bbb', '#bbb'] : T >= 4 ? [this.color, '#fff', this.color] : ['#ef4444', '#fff', '#3b82f6'];
    for (let k = 0; k < 3; k++) {
      const off = postH * (.35 + k * .3);
      c.strokeStyle = ropeCols[k];
      c.beginPath(); c.moveTo(posts[0][0], posts[0][1] - off); c.lineTo(posts[1][0], posts[1][1] - off); c.stroke();
      c.beginPath(); c.moveTo(posts[1][0], posts[1][1] - off); c.lineTo(posts[2][0], posts[2][1] - off * 1.15); c.stroke();
      c.beginPath(); c.moveTo(posts[3][0], posts[3][1] - off * 1.15); c.lineTo(posts[0][0], posts[0][1] - off); c.stroke();
      c.globalAlpha = .9; c.beginPath(); c.moveTo(posts[3][0], posts[3][1] - off * 1.15); c.lineTo(posts[2][0], posts[2][1] - off * 1.15); c.stroke(); c.globalAlpha = 1;
    }
    c.fillStyle = T === 0 ? '#777' : '#111827';
    posts.forEach(([x, y], i) => { const ph = i >= 2 ? postH * 1.2 : postH; c.fillRect(x - 4 * this.scale, y - ph, 8 * this.scale, ph); c.fillStyle = i % 2 ? '#3b82f6' : '#ef4444'; c.fillRect(x - 5 * this.scale, y - ph * .9, 10 * this.scale, ph * .5); c.fillStyle = T === 0 ? '#777' : '#111827'; });
  }
};

/* =========================================================
   FX — partículas por cima de tudo (faíscas, poeira, confete,
   pirotecnia, sangue/suor). Respeita as configurações gráficas.
   ========================================================= */
const FX = {
  cv: null, ctx: null, ps: [], raf: 0, last: 0, w: 0, h: 0, dpr: 1,
  init() { this.cv = $('#fx'); this.ctx = this.cv.getContext('2d'); window.addEventListener('resize', () => this.resize()); this.resize(); },
  resize() { if (!this.cv) return; this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.w = this.cv.clientWidth || innerWidth; this.h = this.cv.clientHeight || innerHeight; this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr; },
  mult() { return !Settings.gfx('particles') ? 0 : Settings.d.quality === 'ultra' ? 1.6 : Settings.d.quality === 'med' ? .6 : 1; },
  add(p) { this.ps.push(p); if (!this.raf) this.loop(); },
  burst(x, y, { n = 20, colors = ['#fff', '#fde68a', '#f59e0b'], speed = 260, life = .7, size = 3, grav = 500, kind = 'spark', spread = 6.28, dir = -1.57 } = {}) {
    const m = this.mult(); if (!m) return;
    for (let i = 0; i < n * m; i++) {
      const a = dir + (Math.random() - .5) * spread, v = speed * (.3 + Math.random() * .9);
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (.6 + Math.random() * .6), age: 0, size: size * (.5 + Math.random()), col: pick(colors), grav, kind, rot: Math.random() * 6, vr: (Math.random() - .5) * 12 });
    }
  },
  sparks(x, y, k = 1) { this.burst(x, y, { n: 16 * k, speed: 320 * k }); },
  dust(x, y, k = 1) { this.burst(x, y, { n: 26 * k, colors: ['#d6d3d1', '#a8a29e', '#78716c'], speed: 160, life: 1, size: 7, grav: -20, kind: 'dust', spread: 3.2, dir: -1.57 }); },
  sweat(x, y) { this.burst(x, y, { n: 10, colors: ['#bae6fd', '#e0f2fe'], speed: 200, life: .6, size: 2.5 }); },
  blood(x, y) {
    if (!Settings.d.blood) { this.burst(x, y, { n: 8, colors: ['#e5e7eb', '#cbd5e1'], speed: 150, size: 2 }); return; }
    this.burst(x, y, { n: 14, colors: ['#b91c1c', '#7f1d1d', '#dc2626'], speed: 220, life: .8, size: 3 });
  },
  confetti(k = 1) {
    const m = this.mult(); if (!m) return;
    for (let i = 0; i < 120 * k * m; i++) this.add({ x: Math.random() * this.w, y: -20 - Math.random() * this.h * .5, vx: (Math.random() - .5) * 60, vy: 80 + Math.random() * 120, life: 4, age: 0, size: 6, col: pick(ATTIRE_COLORS), grav: 20, kind: 'conf', rot: Math.random() * 6, vr: (Math.random() - .5) * 10 });
  },
  pyro(x, y) {
    if (!Settings.gfx('pyro')) return;
    const m = this.mult() || .5;
    for (let i = 0; i < 70 * m; i++) { const a = -1.57 + (Math.random() - .5) * .5, v = 500 + Math.random() * 500; this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.3, age: 0, size: 3.5, col: pick(['#fff7ae', '#fde047', '#fb923c', '#f97316']), grav: 700, kind: 'spark', rot: 0, vr: 0 }); }
  },
  rain() { const m = this.mult(); if (!m) return; for (let i = 0; i < 80 * m; i++) this.add({ x: Math.random() * this.w, y: -Math.random() * this.h, vx: -30, vy: 600 + Math.random() * 300, life: 2, age: 0, size: 1.5, col: '#93c5fd', grav: 0, kind: 'rain', rot: 0, vr: 0 }); },
  loop() {
    const step = ts => {
      const fps = Settings.d ? Settings.d.fps : 60;
      if (ts - this.last < 1000 / fps - 2) { this.raf = requestAnimationFrame(step); return; }
      const dt = Math.min(.05, (ts - this.last) / 1000 || .016); this.last = ts;
      const c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
      for (const p of this.ps) {
        p.age += dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const a = clamp(1 - p.age / p.life, 0, 1);
        c.globalAlpha = p.kind === 'dust' ? a * .35 : a;
        c.fillStyle = p.col;
        if (p.kind === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); c.restore(); }
        else if (p.kind === 'rain') { c.fillRect(p.x, p.y, 1.2, 12); }
        else { c.beginPath(); c.arc(p.x, p.y, p.kind === 'dust' ? p.size * (1 + p.age * 2) : p.size, 0, 6.28); c.fill(); }
      }
      c.globalAlpha = 1;
      this.ps = this.ps.filter(p => p.age < p.life);
      if (this.ps.length) this.raf = requestAnimationFrame(step);
      else { this.raf = 0; c.clearRect(0, 0, this.w, this.h); }
    };
    this.raf = requestAnimationFrame(step);
  },
  shake(power = 6, dur = .35) {
    if (!Settings.gfx('shake')) return;
    const app = $('#app');
    if (!app) return;
    app.style.setProperty('--shk', power); app.style.setProperty('--shk-d', dur + 's');
    app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
    clearTimeout(this._sh); this._sh = setTimeout(() => app.classList.remove('shake'), dur * 1000 + 50);
  }
};
