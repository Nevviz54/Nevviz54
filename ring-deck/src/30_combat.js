'use strict';
/* =========================================================
   30_combat.js — motor de combate com cartas
   Recursos: Vida 100, Energia 3/turno (reserva para reações),
   Fôlego, Momentum (50 = Assinatura, 100 = Finalizador), Hype.
   Partes do corpo, posições, status, pin, submissão, juiz,
   contagem fora, DQ, todos os tipos de luta e nota (0–5★).
   A interface é chamada por M.ui (pode ser trocada por uma
   versão "sem tela" para simular lutas e testar).
   ========================================================= */
const ATTACK_TYPES = ['strike', 'grapple', 'aerial', 'outside', 'weapon', 'cheat', 'tag', 'sig', 'fin'];
const OPP_FX = ['down', 'stun', 'blind', 'opPos', 'opStam', 'opEnergy', 'bleed', 'pinBoost'];
const STYLE_SIGK = { brawler: 'strike', tecnico: 'grapple', highflyer: 'aerial', powerhouse: 'grapple', submission: 'sub', hardcore: 'grapple', showman: 'strike' };

const Combat = {
  /* ---------- Deck automático para lutadores da CPU ---------- */
  autoDeck(style, ovr, align) {
    const base = (STYLES[style] || STYLES.brawler).deck.slice();
    const rng = Math.random;
    const nUp = Math.round(clamp((ovr - 45) / 6, 0, 10));
    const out = base.map(c => c);
    // troca cartas básicas por cartas mais fortes conforme o overall
    const nSwap = Math.round(clamp((ovr - 50) / 7, 0, 7));
    const maxR = ovr >= 88 ? 'E' : ovr >= 78 ? 'R' : ovr >= 62 ? 'U' : 'C';
    const pool = cardPool({ style, align, minR: 'U', maxR: RAR_ORDER.indexOf(maxR) >= 1 ? maxR : 'U' }).filter(id => !CARDS[id].env && CARDS[id].t !== 'tag');
    for (let i = 0; i < nSwap && pool.length; i++) {
      const id = pick(pool);
      const cnt = out.filter(c => parseCode(c).id === id).length;
      if (cnt >= copyLimit(id)) continue;
      const idx = out.findIndex(c => CARDS[parseCode(c).id].r === 'C' && !['pin'].includes(CARDS[parseCode(c).id].t));
      if (idx >= 0) out[idx] = id;
    }
    if (align === 'heel' && ovr >= 55) { out.push(pick(['eye_poke', 'hair_pull', 'low_blow'])); if (ovr >= 75) out.push(pick(['distract', 'tights'])); }
    if (ovr >= 70 && !out.some(c => CARDS[parseCode(c).id].ctr)) out.push(pick(['reversal', 'block', 'dodge']));
    if (ovr >= 82) out.push(pick(['fin_rev', 'counter_suplex', 'catch_air', 'rollup_rev']));
    // melhora algumas cartas (+)
    const idxs = shuffle(out.map((_, i) => i)).slice(0, nUp);
    for (const i of idxs) if (!out[i].endsWith('+') && CARDS[out[i]] && CARDS[out[i]].up) out[i] += '+';
    if (rng() < 0) return base;
    return out;
  },
  /* ---------- Cria o lutador para a luta ---------- */
  fighter(src, { ctrl = 'cpu', player = 0 } = {}) {
    const st = Object.assign({ str: 50, spd: 50, tec: 50, res: 50, cha: 50, resil: 50 }, src.stats || {});
    const sk = src.skills || {};
    const ovr = ovrOf(st);
    const deck = (src.deck && src.deck.length >= 10 ? src.deck : this.autoDeck(src.style || 'brawler', ovr, src.align || 'face')).slice();
    const sigK = (src.sig && src.sig.k) || STYLE_SIGK[src.style] || 'strike';
    const finK = (src.fin && src.fin.k) || sigK;
    const maxHp = 100 + (sk.corpo ? 10 : 0) + (src.hpBonus || 0) - (src.hpPenalty || 0);
    const F = {
      id: uid('f'), wid: src.id || null, src, name: src.name || 'Lutador', nick: src.nick || '', gender: src.gender || 'M',
      look: src.look || Art.lookFromSeed(hashStr(src.name || 'x'), src.gender, src.style), style: src.style || 'brawler', align: src.align || 'face',
      stats: st, skills: sk, cons: Object.assign({}, src.cons || {}), ctrl, player, song: src.song, catchphrase: src.catchphrase || '', pose: src.pose || '',
      hp: maxHp, maxHp, energy: 0, maxEnergy: 3 + ((st.res + st.spd) / 2 >= 90 ? 1 : 0), reserved: 0,
      stamina: 100 + Math.round((st.res - 50) / 2) + (sk.pulmao ? 25 : 0), maxStamina: 100 + Math.round((st.res - 50) / 2) + (sk.pulmao ? 25 : 0),
      momentum: clamp(src.startMom || 0, 0, 60), hype: 20 + (src.startHype || 0),
      parts: { head: 0, arms: 0, torso: 0, legs: 0 }, injured: {}, pos: 'center',
      st: { stun: 0, down: false, bleed: 0, blind: 0, fury: 0, exhausted: false, hold: null, pinBoost: 0, block: 0, dodge: false, rope: false, brace: false, enPen: 0 },
      deck, draw: [], hand: [], discard: [],
      sig: makeSpecial('sig', (src.sig && src.sig.n) || STYLES[src.style || 'brawler'].sig, sigK, ovr >= 80),
      fin: makeSpecial('fin', (src.fin && src.fin.n) || 'Finalizador', finK, ovr >= 85),
      heat: 0, countout: 0, falls: 0, elim: false, entered: true, climb: 0, turns: 0, moved: false, usedAerial: false,
      intent: null, target: null, team: null, stat: { dmg: 0, cards: 0, specials: 0 }
    };
    if (src.injuredPart) { F.parts[src.injuredPart] = 35; }
    F.draw = shuffle(deck.map(code => ({ uid: uid('c'), code, def: cardDef(code) })).filter(i => i.def));
    return F;
  },
  /* ---------- Cria a luta ----------
     teams: [[{src, ctrl, player}], ...]  (FFA: um por time) */
  create({ type = 'singles', teams, rules = {}, tier = 3, label = '', color = '#ff2d75', arena = '', diff = null, title = null, mode = 'exh', ui = null, reveal = false, extras = {} }) {
    const mt = MATCH_TYPES[type] || MATCH_TYPES.singles;
    const M = {
      type, mt, tier, label, color, arena, mode, title, reveal, extras,
      diff: diff || (Settings.d ? Settings.d.difficulty : 'pro'),
      rules: Object.assign({ dq: !mt.nodq, countout: !mt.nodq, timeLimit: 0 }, rules),
      fighters: [], teams: [], round: 1, turns: 0, cur: null, pendingTag: null,
      ref: { down: 0, distracted: false }, props: { table: false, ladder: false },
      rate: { played: [], reversals: 0, nearFalls: 0, leadChanges: 0, leader: null, hypeSamples: [], highspots: 0, botches: 0, finishers: 0 },
      log: [], over: false, aborted: false, result: null, ui: ui || CUI, speed: 1, fast: false
    };
    if (mt.ironman) M.iron = { limit: rules.ironLimit || 20 };
    teams.forEach((tm, ti) => {
      const team = { id: ti, members: [], legal: null };
      tm.forEach((m, mi) => {
        const src = mt.subOnly ? Object.assign({}, m.src, { deck: (m.src.deck && m.src.deck.length >= 10 ? m.src.deck : this.autoDeck(m.src.style || 'brawler', ovrOf(Object.assign({ str: 50, spd: 50, tec: 50, res: 50, cha: 50, resil: 50 }, m.src.stats || {})), m.src.align || 'face')).concat(['arm_bar', 'sleeper']) }) : m.src;
        const f = this.fighter(src, { ctrl: m.ctrl || 'cpu', player: m.player || 0 });
        if (mt.tag) { for (const code of ['hot_tag', 'double_team']) { const inst = { uid: uid('c'), code, def: cardDef(code) }; f.draw.splice(randi(0, f.draw.length), 0, inst); f.deck.push(code); } }
        f.team = ti; f.mi = mi;
        if (mt.tag && mi > 0) f.pos = 'apron';
        team.members.push(f); M.fighters.push(f);
      });
      team.legal = team.members[0];
      M.teams.push(team);
    });
    M.vsHuman = M.fighters.some(f => f.ctrl === 'human');
    M.hotseat = new Set(M.fighters.filter(f => f.ctrl === 'human').map(f => f.player)).size > 1;
    if (mt.rumble) {
      M.fighters.forEach((f, i) => { f.entered = i < 2; if (i >= 2) f.pos = 'outside'; });
      M.rumbleNext = 2;
    }
    if (title) { M.title = title; }
    for (const f of M.fighters) f.target = this.opps(M, f)[0] || null;
    return M;
  },
  /* ---------- Consultas ---------- */
  noDQ(M) { return !M.rules.dq; },
  teamOf(M, f) { return M.teams[f.team]; },
  isActive(M, f) {
    if (!f || f.elim || !f.entered) return false;
    if (M.mt.tag) return M.teams[f.team].legal === f;
    return true;
  },
  actors(M) {
    if (M.mt.tag) return M.teams.map(t => t.legal).filter(f => f && !f.elim);
    return M.fighters.filter(f => this.isActive(M, f));
  },
  opps(M, f) { return M.fighters.filter(o => o.team !== f.team && this.isActive(M, o)); },
  partners(M, f) { return M.teams[f.team].members.filter(p => p !== f && !p.elim); },
  partnerAvail(M, f) { return M.mt.tag && this.partners(M, f).length > 0; },
  zone(p) { return p === 'outside' ? 'out' : p === 'apron' ? 'apron' : 'in'; },
  humans(M) { return M.fighters.filter(f => f.ctrl === 'human'); },
  log(M, text) { M.log.push(text); if (M.log.length > 200) M.log.shift(); M.ui.log(M, text); },
  costOf(M, f, def) {
    let c = def.c || 0;
    if (def.t === 'aerial' && f.skills.pes && !f.usedAerial) c -= 1;
    return Math.max(0, c);
  },
  isAttack(def) { return ATTACK_TYPES.includes(def.t) && (def.d > 0 || def.t === 'sig' || def.t === 'fin'); },
  needsTarget(def) {
    if (def.ctr) return false;
    return !!(def.d || def.sub || def.t === 'pin' || def.pin != null || (def.fx || []).some(([k]) => OPP_FX.includes(k)));
  },
  cond(M, f, t, c) {
    if (!t) return false;
    const [k, v] = c.split(':');
    if (k === 'os') return v === 'down' ? t.st.down : v === 'stun' ? t.st.stun > 0 : false;
    if (k === 'op') return t.pos === v;
    return false;
  },
  /* ---------- Pode jogar a carta? ---------- */
  canPlay(M, f, def, tgt) {
    if (!def) return { ok: false, why: 'Carta inválida' };
    if (def.ctr) return { ok: false, why: 'Carta de REAÇÃO: só no turno do oponente, com energia reservada.' };
    const cost = this.costOf(M, f, def);
    if (cost > f.energy) return { ok: false, why: `Energia insuficiente (custa ${cost}).` };
    const r = def.req || {};
    if (def.momCost && f.momentum < def.momCost) return { ok: false, why: `Precisa de ${def.momCost} de momentum.` };
    if (r.mom && f.momentum < r.mom) return { ok: false, why: `Precisa de ${r.mom} de momentum.` };
    const hasClimb = (def.fx || []).some(([k]) => k === 'climb');
    if ((f.pos === 'ladder' || f.pos === 'cage') && !hasClimb) return { ok: false, why: 'Você está escalando: continue subindo ou desça (Ações).' };
    if (f.pos === 'top' && def.t !== 'aerial' && !((def.t === 'sig' || def.t === 'fin') && def.kind === 'aerial')) return { ok: false, why: 'No topo do corner só dá para usar Aéreos. Desça em Ações.' };
    if (r.sp && !r.sp.includes(f.pos)) return { ok: false, why: 'Você precisa estar ' + (r.sp.includes('top') ? 'no topo do corner' : r.sp.includes('outside') ? 'fora do ringue' : r.sp.length > 1 ? 'dentro do ringue' : 'nas ' + POS_N[r.sp[0]]) + '.' };
    if (this.needsTarget(def)) {
      if (!tgt || !this.isActive(M, tgt)) return { ok: false, why: 'Escolha um alvo.' };
      if (r.op && !r.op.includes(tgt.pos)) return { ok: false, why: 'O oponente precisa estar ' + r.op.map(p => (p === 'outside' ? 'fora do ringue' : 'no ' + POS_N[p])).join(' ou ') + '.' };
      if (r.os === 'down' && !tgt.st.down) return { ok: false, why: 'O oponente precisa estar Caído.' };
      const reachOk = (r.op && r.op.includes('outside')) || def.t === 'taunt' || this.zone(f.pos) === this.zone(tgt.pos) || (tgt.pos === 'ropes' && f.pos === 'outside');
      if (!reachOk) return { ok: false, why: f.pos === 'outside' ? 'Você está fora do ringue: volte (Ações) ou use cartas de fora.' : 'O oponente está fora do ringue: mergulhe nele ou espere ele voltar.' };
      if ((def.t === 'pin' || def.pin != null) && tgt.pos === 'outside' && !this.noDQ(M)) return { ok: false, why: 'Pin só vale dentro do ringue.' };
    }
    if (r.hpBelow && f.hp >= r.hpBelow) return { ok: false, why: `Só com vida abaixo de ${r.hpBelow}.` };
    if (r.partner && !this.partnerAvail(M, f)) return { ok: false, why: 'Precisa de um parceiro disponível (luta de duplas/trios).' };
    if (r.partners && this.partners(M, f).length < r.partners) return { ok: false, why: 'Precisa de 2 parceiros (Trios).' };
    if (r.table && !M.props.table) return { ok: false, why: 'Monte uma mesa primeiro.' };
    if (r.ladder && !M.props.ladder) return { ok: false, why: 'Monte a escada primeiro.' };
    if (r.match === 'cage' && !M.mt.cage) return { ok: false, why: 'Só na luta de Jaula de Aço.' };
    if (def.env && !this.noDQ(M)) return { ok: false, why: 'Só em lutas sem desqualificação.' };
    if (hasClimb && !(M.mt.ladder || M.mt.ladderX || M.mt.cage)) return { ok: false, why: 'Não há o que escalar nesta luta.' };
    if (hasClimb && (f.climbs || 0) >= 2) return { ok: false, why: 'Máximo de 2 escaladas por turno.' };
    if ((def.t === 'pin' || (def.t === 'cheat' && def.pin != null)) && (M.mt.subOnly || (M.mt.noPin && !M.mt.lms))) return { ok: false, why: M.mt.subOnly ? 'Nesta luta só vale submissão.' : 'Pins não valem nesta luta.' };
    if (M.mt.lms && (def.t === 'pin' || def.pin != null) && !tgt.st.down) return { ok: false, why: 'No Last Man Standing, derrube o oponente (Caído) e peça a contagem.' };
    if (def.sub && M.mt.noSub) return { ok: false, why: 'Submissões não valem nesta luta.' };
    return { ok: true, cost };
  },
  /* ---------- Ações básicas (botão Ações) ---------- */
  actions(M, f) {
    const t = f.target, A = [];
    const mvCost = f.moved ? 1 : 0;
    const inR = this.zone(f.pos) === 'in';
    const add = (id, n, cost, ok, why = '', desc = '') => A.push({ id, n, cost, ok: ok && cost <= f.energy, why: !ok ? why : cost > f.energy ? 'Energia insuficiente' : '', desc });
    if (f.pos === 'top' || f.pos === 'ladder' || f.pos === 'cage') add('down', 'Descer', 0, true, '', 'Volta para o centro do ringue.');
    else if (inR) {
      if (f.pos !== 'center') add('center', 'Ir para o centro', mvCost, true);
      if (f.pos !== 'corner') add('corner', 'Ir para o corner', mvCost, true);
      if (f.pos !== 'ropes') add('ropes', 'Ir para as cordas', mvCost, true);
      add('top', 'Subir no topo do corner', mvCost, f.pos === 'corner', 'Vá para o corner primeiro.', 'Libera os golpes aéreos do topo.');
      add('out', 'Sair do ringue', mvCost, !M.mt.cage, 'Na jaula não dá para sair assim.', 'Cuidado com a contagem de 10.');
    } else if (f.pos === 'outside') add('in', 'Voltar ao ringue', mvCost, true, '', `Contagem atual: ${f.countout}`);
    if (M.mt.tag) add('tag', 'Fazer a troca (Tag)', 1, this.partnerAvail(M, f) && f.pos === 'corner', f.pos !== 'corner' ? 'Vá para o seu corner.' : 'Sem parceiro disponível.', 'O parceiro entra descansado.');
    const cl = (f.climbs || 0) < 2, clWhy = cl ? 'Fique dentro do ringue.' : 'Máximo de 2 escaladas por turno.';
    if (M.mt.ladder) {
      if (!M.props.ladder) add('setladder', 'Montar a escada', 1, inR, 'Fique dentro do ringue.');
      else add('climb', 'Subir na escada', 1, cl && (inR || f.pos === 'ladder') && f.stamina > 5, clWhy, `Progresso: ${Math.round(f.climb)}% (mais lento com o oponente de pé)`);
    }
    if (M.mt.ladderX) add('climb', 'Cruzar os cabos (X)', 1, cl && (inR || f.pos === 'ladder'), clWhy, `Progresso: ${Math.round(f.climb)}%`);
    if (M.mt.cage) add('climb', 'Escalar a jaula', 1, cl && (inR || f.pos === 'cage'), clWhy, `Progresso: ${Math.round(f.climb)}%`);
    if (this.noDQ(M) && !M.props.table && !M.mt.ladder) add('settable', 'Montar uma mesa', 1, true, '', M.mt.tables ? 'Mande o oponente através dela para vencer!' : 'Agarrões fortes e aéreos podem atravessar a mesa.');
    if (M.mt.elim && t) {
      add('push', 'Jogar nas cordas', 1, inR && this.zone(t.pos) === 'in' && t.pos !== 'ropes', 'O oponente já está nas cordas.');
      const can = t.pos === 'ropes' && (t.hp <= 55 || t.st.stun || t.st.down);
      add('elim', 'Jogar por cima da corda!', 1, can && inR, t.pos !== 'ropes' ? 'O alvo precisa estar nas cordas.' : 'O alvo ainda está forte demais (vida ≤ 55, Atordoado ou Caído).', 'Elimina o oponente da luta.');
    }
    return A;
  },
  async doAction(M, f, id, t) {
    const a = this.actions(M, f).find(x => x.id === id);
    if (!a || !a.ok) { M.ui.toast(M, a ? a.why : 'Ação indisponível'); return false; }
    f.energy -= a.cost;
    const mv = ['center', 'corner', 'ropes', 'top', 'out', 'in'].includes(id);
    if (mv) f.moved = true;
    f.stamina = Math.max(0, f.stamina - (mv ? 3 : 8));
    switch (id) {
      case 'center': case 'corner': case 'ropes': this.setPos(M, f, id); break;
      case 'top': this.setPos(M, f, 'top'); this.log(M, `${f.name} sobe no topo do corner!`); this.hype(M, f, 4); break;
      case 'down': f.climb = M.mt.cage || M.mt.ladder || M.mt.ladderX ? f.climb : 0; this.setPos(M, f, 'center'); break;
      case 'out': this.setPos(M, f, 'outside'); this.log(M, `${f.name} sai do ringue.`); break;
      case 'in': this.setPos(M, f, 'center'); this.log(M, `${f.name} volta para o ringue.`); break;
      case 'tag': await this.tagOut(M, f, 0, 10); break;
      case 'setladder': M.props.ladder = true; this.log(M, `${f.name} monta a escada no meio do ringue!`); this.hype(M, f, 8); Snd.chair(); break;
      case 'settable': M.props.table = true; this.log(M, `${f.name} monta uma mesa!`); this.hype(M, f, 10); Snd.chair(); break;
      case 'climb': await this.climb(M, f, 22); break;
      case 'push': this.setPos(M, t, 'ropes'); this.log(M, `${f.name} empurra ${t.name} contra as cordas!`); await M.ui.anim(M, f, t, 'grapple'); break;
      case 'elim': await this.eliminate(M, f, t); break;
    }
    M.ui.refresh(M);
    return true;
  },
  setPos(M, f, p) {
    if (!f) return;
    if (p === 'top' && this.zone(f.pos) !== 'in') return;
    f.pos = p;
    if (p !== 'outside') f.countout = 0;
  },
  setDown(M, t) {
    if (!t) return;
    if (t.st.brace) { this.log(M, `${t.name} firma a base e não cai!`); return; }
    if (t.pos === 'top' || t.pos === 'ladder' || t.pos === 'cage') { this.setPos(M, t, 'center'); }
    t.st.down = true;
  },
  hype(M, f, v) {
    f.hype = clamp(f.hype + v * (1 + (f.stats.cha - 50) / 200) * (f.skills.carisma ? 1.25 : 1), 0, 100);
  },
  gainMom(M, f, v) {
    if (v <= 0) return;
    const mult = (1 + f.hype / 200) * (1 + (f.stats.cha - 50) / 250);
    f.momentum = clamp(f.momentum + v * mult, 0, 100);
  },
  drawCards(f, n) {
    for (let i = 0; i < n; i++) {
      if (!f.draw.length) { if (!f.discard.length) break; f.draw = shuffle(f.discard); f.discard = []; }
      if (f.hand.length >= 10) break;
      f.hand.push(f.draw.pop());
    }
  },
  trackLead(M) {
    if (M.teams.length !== 2) return;
    const hp = M.teams.map(t => avg(t.members.map(m => m.hp / m.maxHp)));
    const diff = hp[0] - hp[1];
    const leader = diff > .08 ? 0 : diff < -.08 ? 1 : null;
    if (leader != null && M.rate.leader != null && leader !== M.rate.leader) M.rate.leadChanges++;
    if (leader != null) M.rate.leader = leader;
  },
  /* ---------- Loop principal ---------- */
  async run(M) {
    try {
      await M.ui.begin(M);
      while (!M.over) {
        const list = this.actors(M);
        for (let i = 0; i < list.length && !M.over; i++) {
          let f = list[i];
          if (!this.isActive(M, f)) { const tm = M.teams[f.team]; if (M.mt.tag && tm.legal && !tm.legal.elim) f = tm.legal; else continue; }
          await this.takeTurn(M, f, {});
          while (!M.over && M.pendingTag) { const pt = M.pendingTag; M.pendingTag = null; await this.takeTurn(M, pt.to, { energy: pt.en, mom: pt.mom }); }
        }
        if (!M.over) await this.endRound(M);
      }
    } catch (e) {
      console.error(e);
      if (!M.over) { M.over = true; M.result = M.result || { draw: true, method: 'erro', rating: 0 }; }
    }
    await M.ui.end(M);
    return M.result;
  },
  async takeTurn(M, f, bonus) {
    M.cur = f;
    await this.startTurn(M, f, bonus);
    if (M.over) return;
    if (!f.skip) {
      if (f.ctrl === 'cpu') await AI.turn(M, f);
      else await M.ui.humanTurn(M, f);
    }
    f.skip = false;
    if (M.over) return;
    this.endTurn(M, f);
    M.turns++;
  },
  async startTurn(M, f, bonus = {}) {
    f.turns++;
    f.reserved = 0; f.moved = false; f.climbs = 0;
    f.st.dodge = false; f.st.block = 0; f.st.brace = false; f.st.rope = false;
    M.ref.distracted = false;
    if (!f.target || !this.isActive(M, f.target)) f.target = this.opps(M, f)[0] || null;
    let en = f.maxEnergy + (bonus.energy || 0) - f.st.enPen;
    f.st.enPen = 0;
    if (f.turns === 1 && f.cons.iso) { en += 1; this.log(M, `${f.name} tomou isotônico: +1 de energia.`); }
    if (f.skills.gas && f.turns % 3 === 0) en += 1;
    if (bonus.mom) this.gainMom(M, f, bonus.mom);
    if (f.st.down) { en -= 1; f.st.down = false; this.log(M, `${f.name} se levanta (−1 energia).`); }
    f.energy = Math.max(0, en);
    f.stamina = Math.min(f.maxStamina, f.stamina + 11 + (f.stats.res - 50) / 8);
    if (f.st.exhausted && f.stamina >= 30) { f.st.exhausted = false; this.log(M, `${f.name} recupera o fôlego.`); }
    if (f.st.bleed > 0) {
      f.st.bleed--;
      await this.hit(M, null, f, 2, null, { kind: 'bleed' });
      this.hype(M, f, 2);
    }
    if (f.st.hold) { await this.holdCheck(M, f, false); if (M.over) return; }
    const n = 5 - (f.st.exhausted ? 1 : 0) + (f.turns === 1 && f.skills.general ? 1 : 0);
    this.drawCards(f, n);
    if (M.hooks && M.hooks.turnStart) { try { await M.hooks.turnStart(M, f); } catch (e) { console.error(e); } }
    if (f.ctrl === 'human') for (const o of this.opps(M, f)) if (o.ctrl === 'cpu') AI.predict(M, o);
    await M.ui.turnStart(M, f);
  },
  endTurn(M, f) {
    const keep = f.hand.filter(i => i.def.ctr).slice(0, 3);
    for (const i of f.hand) if (!keep.includes(i)) f.discard.push(i);
    f.hand = keep;
    f.reserved = Math.min(3, f.energy);
    f.energy = 0;
    if (f.st.stun > 0) f.st.stun--;
    if (f.st.fury > 0) f.st.fury--;
    f.heat = Math.max(0, f.heat - 4);
    f.hype = Math.max(0, f.hype - 2);
    f.intent = null;
    if (f.ctrl === 'cpu') AI.predict(M, f);
    M.ui.refresh(M);
  },
  async endRound(M) {
    M.round++;
    // amostra de hype para a nota
    const act = this.actors(M);
    const mh = Math.max(0, ...act.map(f => f.hype));
    M.rate.hypeSamples.push(mh);
    M.ui.crowd(M, mh / 100);
    if (M.ref.down > 0) { M.ref.down--; if (!M.ref.down) { this.log(M, 'O juiz se recupera!'); M.ui.banner(M, 'O juiz voltou!', '', '#22d3ee'); } }
    // parceiros descansando no apron
    if (M.mt.tag) for (const t of M.teams) for (const m of t.members) if (m !== t.legal && !m.elim) { m.hp = Math.min(m.maxHp, m.hp + 3); m.stamina = Math.min(m.maxStamina, m.stamina + 15); m.st.down = false; m.st.stun = 0; m.st.hold = null; }
    // contagem fora do ringue
    if (M.rules.countout && !this.noDQ(M)) {
      const outs = act.filter(f => f.pos === 'outside');
      for (const f of outs) { f.countout += 4; this.log(M, `Juiz conta ${f.name}: ${f.countout}!`); }
      if (outs.length) { M.ui.banner(M, 'Contagem: ' + Math.min(10, Math.max(...outs.map(f => f.countout))), outs.map(f => f.name).join(' e ') + ' fora do ringue', '#f59e0b'); Snd.countSlap(); }
      const counted = outs.filter(f => f.countout >= 10);
      if (counted.length) {
        const inRing = act.filter(f => f.pos !== 'outside');
        if (!inRing.length) { await this.drawMatch(M, 'Dupla contagem fora'); return; }
        const w = inRing.sort((a, b) => b.hp - a.hp)[0];
        await this.win(M, w, 'countout', counted[0]);
        if (M.over) return;
      }
    }
    // Rumble: novo participante entra
    if (M.mt.rumble && M.rumbleNext < M.fighters.length) {
      const f = M.fighters[M.rumbleNext++];
      f.entered = true; f.pos = 'center';
      f.target = this.opps(M, f)[0] || null;
      this.log(M, `#${M.rumbleNext}: ${f.name} entra no Rumble!`);
      await M.ui.banner(M, `#${M.rumbleNext} ${f.name}`, 'entra no Rumble!', '#f5c542');
      Snd.cheer(.8);
    }
    // limite de tempo / Iron Man
    if (M.iron && M.round > M.iron.limit) {
      const f0 = M.teams[0].members[0].falls, f1 = M.teams[1].members[0].falls;
      if (f0 === f1) await this.drawMatch(M, `Tempo esgotado: empate em ${f0} queda(s)`);
      else await this.win(M, M.teams[f0 > f1 ? 0 : 1].members[0], 'ironman', M.teams[f0 > f1 ? 1 : 0].members[0]);
      return;
    }
    if (M.rules.timeLimit && M.round > M.rules.timeLimit && !M.iron) { await this.drawMatch(M, 'Tempo esgotado'); return; }
    // limite de segurança: nenhuma luta dura para sempre
    const cap = M.mt.rumble ? 160 : M.mt.elim ? 90 : 60;
    if (M.round > cap) {
      const alive = this.actors(M).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp);
      if (alive.length >= 2 && alive[0].hp / alive[0].maxHp - alive[1].hp / alive[1].maxHp > .15) await this.win(M, alive[0], 'decision', alive[1]);
      else await this.drawMatch(M, 'Tempo esgotado');
      return;
    }
    M.ui.refresh(M);
  },
  /* ---------- Jogar carta ---------- */
  async play(M, f, inst, tgt) {
    const def = inst.def;
    const chk = this.canPlay(M, f, def, tgt);
    if (!chk.ok) { M.ui.toast(M, chk.why); return false; }
    f.energy -= chk.cost;
    const idx = f.hand.indexOf(inst);
    if (idx >= 0) f.hand.splice(idx, 1);
    f.discard.push(inst);
    await this.resolve(M, f, def, tgt);
    return true;
  },
  async playSpecial(M, f, slot, tgt) {
    const def = f[slot];
    const chk = this.canPlay(M, f, def, tgt);
    if (!chk.ok) { M.ui.toast(M, chk.why); return false; }
    f.stat.specials++;
    if (slot === 'fin') M.rate.finishers++;
    await this.resolve(M, f, def, tgt);
    return true;
  },
  async resolve(M, f, def, tgt) {
    if (def.t === 'aerial' || def.kind === 'aerial') f.usedAerial = true;
    const stc = def.t === 'sig' || def.t === 'fin' ? 10 : [4, 9, 16, 24][Math.min(def.c || 0, 3)];
    f.stamina -= stc * (f.st.fury ? .8 : 1);
    if (f.stamina <= 0) { f.stamina = 0; if (!f.st.exhausted) { f.st.exhausted = true; this.log(M, `${f.name} está EXAUSTO!`); } }
    if (def.momCost) f.momentum = Math.max(0, f.momentum - def.momCost);
    M.rate.played.push({ f: f.id, id: def.t === 'sig' || def.t === 'fin' ? def.t + ':' + def.n : def.id });
    f.stat.cards++;
    this.log(M, `${f.name}: ${def.n}${def.plus ? '+' : ''}`);
    await M.ui.cardPlayed(M, f, def, tgt);
    const isPin = def.t === 'pin' || (def.t === 'cheat' && def.pin != null);
    if (def.heat && !(await this.cheatCheck(M, f, def))) return;
    if (isPin) {
      const R = await this.react(M, f, tgt, def, 'pin');
      if (R.cancel || M.over) return;
      await this.pin(M, f, tgt, def.pin || 0);
    } else if (def.sub) {
      const R = await this.react(M, f, tgt, def, 'sub');
      if (R.cancel || M.over) { M.ui.refresh(M); return; }
      if (def.t === 'sig' || def.t === 'fin') this.hype(M, f, def.hype || 15);
      this.gainMom(M, f, def.t === 'fin' || def.t === 'sig' ? 0 : 6);
      await this.applyFx(M, f, tgt, def);
      await this.applyHold(M, f, tgt, def);
    } else if (this.isAttack(def)) {
      await this.attack(M, f, tgt, def);
    } else {
      // provocação, defesa, movimentação, tag, ambiente
      if (def.t === 'taunt') {
        if (f.align === 'heel') { Snd.boo(.8); this.log(M, 'A torcida vaia, mas o momentum sobe!'); } else Snd.cheer(.7);
        let mom = def.mom || 10;
        if (f.skills.lingua) mom *= 1.5;
        this.gainMom(M, f, mom);
      } else if (def.mom) this.gainMom(M, f, def.mom);
      if (def.hype) this.hype(M, f, def.hype);
      await this.applyFx(M, f, tgt, def);
    }
    await this.checkDQ(M, f, tgt);
    M.ui.refresh(M);
  },
  /* trapaça: o juiz viu? */
  async cheatCheck(M, f, def) {
    if (!def.heat) return true;
    const unseen = M.ref.down > 0 || M.ref.distracted;
    const seeP = unseen ? 0 : (.78 - (f.skills.malandro ? .25 : 0));
    if (chance(seeP)) {
      f.heat += def.heat;
      this.log(M, `O juiz viu! Atenção do juiz: ${Math.round(Math.min(100, f.heat))}`);
      Snd.boo(.6);
      M.ui.float(M, f, 'JUIZ VIU!', 'info');
    } else { this.log(M, 'O juiz não viu!'); this.hype(M, f, 5); M.ui.float(M, f, 'NÃO VIU!', 'info'); }
    return true;
  },
  async checkDQ(M, f, tgt) {
    if (M.over || !M.rules.dq) return;
    if (f.heat >= 100) {
      const w = (tgt && this.isActive(M, tgt) ? tgt : this.opps(M, f)[0]);
      if (w) { M.ui.banner(M, 'DESQUALIFICADO!', f.name, '#ef4444'); await this.win(M, w, 'dq', f); }
    }
  },
  /* ---------- Ataque ---------- */
  async attack(M, f, tgt, def) {
    const kind = cardKind(def) === 'outside' ? 'strike' : cardKind(def) === 'tag' ? 'grapple' : cardKind(def) === 'cheat' ? 'strike' : cardKind(def);
    // arma com DQ ligado
    if (def.wpn && M.rules.dq) {
      const unseen = M.ref.down > 0 || M.ref.distracted;
      if (!unseen && chance(.75)) {
        await M.ui.anim(M, f, tgt, 'weapon');
        await this.hit(M, f, tgt, def.d, def.p, { kind: 'weapon', def });
        Snd.chair();
        this.log(M, 'O juiz viu a arma!');
        M.ui.banner(M, 'DESQUALIFICAÇÃO!', `${f.name} usou ${def.n}`, '#ef4444');
        await this.win(M, tgt, 'dq', f);
        return;
      }
      f.heat += 20; this.log(M, 'O juiz não viu a arma!');
    }
    const R = await this.react(M, f, tgt, def, kind);
    if (M.over) return;
    if (R.cancel) { this.afterAttackPos(M, f, def, true); M.ui.refresh(M); return; }
    // chances de errar
    let missed = '';
    if (f.st.blind > 0) { f.st.blind--; if (chance(.5)) missed = `${f.name} está cego e erra!`; }
    if (!missed && tgt.st.dodge) { tgt.st.dodge = false; missed = `${tgt.name} desvia!`; }
    if (!missed && (kind === 'aerial' || def.miss)) {
      let mc = (def.miss || .05) + f.parts.legs / 220 - (f.stats.spd - 50) / 250 + (tgt.st.down || tgt.st.stun ? 0 : .06) + (f.injured.legs ? .15 : 0);
      if (chance(clamp(mc, .02, .7))) missed = `${f.name} erra o ${def.n}!`;
    }
    if (missed) {
      this.log(M, missed); M.rate.botches++;
      await M.ui.miss(M, f, tgt, def);
      if (def.mdmg) await this.hit(M, null, f, def.mdmg, 'torso', { kind: 'self' });
      f.momentum = Math.max(0, f.momentum - 8);
      this.afterAttackPos(M, f, def, true);
      if (kind === 'aerial' && def.mdmg >= 5) this.setDown(M, f);
      return;
    }
    await M.ui.anim(M, f, tgt, kind, def);
    let base = def.d || 0;
    for (const b of def.bon || []) if (this.cond(M, f, tgt, b.if)) base += b.d;
    const hits = def.hits || 1;
    let total = 0;
    for (let h = 0; h < hits && !M.over; h++) total += await this.hit(M, f, tgt, base, def.p, { kind, def, mult: R.mult, multi: hits > 1 });
    // mesa!
    const weak = M.mt.tables ? tgt.hp <= tgt.maxHp * .5 : (tgt.hp <= tgt.maxHp * .5 || ((tgt.st.down || tgt.st.stun) && tgt.hp <= tgt.maxHp * .72));
    const tableSpot = M.props.table && weak && ((def.fx || []).some(([k]) => k === 'breakTable') || (((kind === 'grapple' && base >= 10) || kind === 'aerial' || def.t === 'fin' || def.t === 'sig') && chance(.45)));
    // momentum, hype, nota
    const mom = def.mom != null ? def.mom : Math.round(total * .7 + 2);
    this.gainMom(M, f, mom);
    let hy = def.hype != null ? def.hype : (total >= 12 ? 6 : 2) + (kind === 'aerial' ? 6 : 0);
    if (hy > 0) this.hype(M, f, hy);
    if (kind === 'aerial' || def.t === 'fin' || total >= 16) M.rate.highspots++;
    if (def.t === 'fin') { Snd.cheer(1.5); M.ui.banner(M, def.n + '!', f.name, '#fbbf24'); }
    else if (def.t === 'sig') { Snd.cheer(1); }
    else if (f.align === 'heel' && total >= 12) Snd.boo(.4);
    else if (total >= 12) Snd.cheer(.5);
    await this.applyFx(M, f, tgt, def);
    if (tableSpot && M.props.table) await this.tableSpot(M, f, tgt);
    this.afterAttackPos(M, f, def, false);
  },
  afterAttackPos(M, f, def, missed) {
    if (f.pos === 'top' && (def.t === 'aerial' || def.kind === 'aerial') && !(def.fx || []).some(([k, a]) => k === 'selfPos' && a === 'top')) this.setPos(M, f, 'center');
    if (missed && def.fx && def.fx.some(([k, a]) => k === 'selfPos' && a === 'outside')) this.setPos(M, f, 'outside');
  },
  async tableSpot(M, f, tgt) {
    M.props.table = false;
    this.log(M, `ATRAVÉS DA MESA! ${tgt.name} destrói a mesa!`);
    Snd.table(); FX.shake(14, .5);
    M.ui.banner(M, 'ATRAVÉS DA MESA!', '', '#f97316');
    await this.hit(M, f, tgt, 8, 'torso', { kind: 'weapon' });
    this.setDown(M, tgt); this.hype(M, f, 25); M.rate.highspots += 2;
    if (M.mt.tables) await this.win(M, f, 'tables', tgt);
  },
  /* ---------- Dano ---------- */
  async hit(M, att, tgt, base, part, o = {}) {
    if (!tgt) return 0;
    let d = base;
    const k = o.kind;
    if (att) {
      const s = att.stats;
      if (k === 'strike' || k === 'counter') d *= (1 + (s.str - 50) / 250) * (att.skills.mao && k === 'strike' ? 1.1 : 1);
      else if (k === 'grapple') d *= (1 + (s.str - 50) / 200) * (1 - att.parts.arms / 250) * (att.injured.arms ? .8 : 1);
      else if (k === 'aerial') d *= 1 + (s.spd - 50) / 250;
      else if (k === 'sub') d *= 1 + (s.tec - 50) / 250;
      else if (k === 'weapon') d *= 1 + (s.str - 50) / 300;
      if (att.st.fury > 0) d *= 1.3;
      if (k !== 'counter') d *= .55 + .45 * clamp(att.stamina / att.maxStamina, 0, 1);
      if (att.ctrl === 'cpu' && M.vsHuman && tgt.ctrl === 'human') d *= (DIFFS[M.diff] || DIFFS.pro).cpuDmg;
    }
    if (tgt.st.stun > 0 && k === 'strike') d *= 1.25;
    if (o.mult != null) d *= o.mult;
    d = Math.round(d);
    if (tgt.st.block > 0 && k !== 'bleed' && k !== 'sub' && k !== 'self') {
      const ab = Math.min(tgt.st.block, d); tgt.st.block -= ab; d -= ab;
      if (ab) this.log(M, `${tgt.name} bloqueia ${ab} de dano.`);
    }
    d = Math.max(0, d);
    tgt.hp = Math.max(0, tgt.hp - d);
    if (part && d > 0) {
      let pm = 1;
      if (part === 'arms' && tgt.cons.tape) pm = .7;
      if (part === 'legs' && tgt.cons.knee) pm = .7;
      tgt.parts[part] = Math.min(100, tgt.parts[part] + Math.round(d * pm));
      if (tgt.parts[part] >= 60 && !tgt.injured[part]) { tgt.injured[part] = true; this.log(M, `${tgt.name}: ${PART_N[part]} LESIONADO(A)!`); M.ui.float(M, tgt, 'LESÃO!', 'crit'); }
      if (part === 'head' && att && k !== 'sub' && chance(tgt.parts.head / 300)) tgt.st.stun = Math.max(tgt.st.stun, 1);
    }
    if (att && d > 0) { att.stat.dmg += d; tgt.momentum = Math.min(100, tgt.momentum + Math.floor(d * .3)); }
    // derrubado da escada / da jaula
    if (att && tgt.climb > 0 && (tgt.pos === 'ladder' || tgt.pos === 'cage')) {
      this.log(M, `${tgt.name} é derrubado(a) lá de cima!`);
      const keep = Math.max(0, tgt.climb - 25);
      this.setPos(M, tgt, 'center'); tgt.climb = keep; tgt.st.down = true; M.rate.highspots++;
      tgt.hp = Math.max(0, tgt.hp - 4);
    }
    this.trackLead(M);
    await M.ui.hit(M, att, tgt, d, part, o);
    if (att && d >= 14 && M.rules.dq && !M.ref.down && !M.mt.tag && chance(.025)) await this.refBump(M);
    return d;
  },
  async refBump(M) {
    M.ref.down = 2;
    this.log(M, 'O JUIZ FOI NOCAUTEADO!');
    Snd.gasp(); M.ui.banner(M, 'Juiz nocauteado!', 'Ninguém conta pin por 2 rodadas', '#f59e0b');
  },
  /* ---------- Efeitos ---------- */
  async applyFx(M, f, tgt, def) {
    for (const fx of def.fx || []) {
      const [k, a, b] = fx;
      switch (k) {
        case 'down': if (tgt && chance(a ?? 1)) { this.setDown(M, tgt); } break;
        case 'stun': if (tgt && chance(a ?? 1)) { tgt.st.stun = Math.max(1, tgt.st.stun); this.log(M, `${tgt.name} está Atordoado(a)!`); } break;
        case 'bleed': if (tgt && chance(a ?? 1)) { tgt.st.bleed = Math.max(tgt.st.bleed, b || 3); this.log(M, `${tgt.name} ${Settings.d.blood ? 'está sangrando' : 'sofreu um corte'}!`); M.ui.fx(M, tgt, 'blood'); this.hype(M, f, 8); } break;
        case 'blind': if (tgt) { tgt.st.blind = Math.max(tgt.st.blind, a || 1); this.log(M, `${tgt.name} está Cego(a)!`); } break;
        case 'fury': f.st.fury = Math.max(f.st.fury, (a || 1) + 1); this.log(M, `${f.name} fica FURIOSO(A)!`); break;
        case 'opPos': if (tgt) this.setPos(M, tgt, a); break;
        case 'selfPos': this.setPos(M, f, a); break;
        case 'bothPos': this.setPos(M, f, a); if (tgt) this.setPos(M, tgt, a); break;
        case 'draw': this.drawCards(f, a); break;
        case 'energy': f.energy += a; break;
        case 'opEnergy': if (tgt) tgt.st.enPen += -a; break;
        case 'heal': f.hp = Math.min(f.maxHp, f.hp + a); M.ui.float(M, f, '+' + a, 'heal'); break;
        case 'stam': f.stamina = Math.min(f.maxStamina, f.stamina + a); if (f.st.exhausted && f.stamina >= 30) f.st.exhausted = false; break;
        case 'opStam': if (tgt) { tgt.stamina = Math.max(0, tgt.stamina + a); if (tgt.stamina <= 0 && !tgt.st.exhausted) { tgt.st.exhausted = true; this.log(M, `${tgt.name} está EXAUSTO(A)!`); } } break;
        case 'block': f.st.block += a; break;
        case 'dodge': f.st.dodge = true; break;
        case 'rope': f.st.rope = true; break;
        case 'brace': f.st.brace = true; break;
        case 'pinBoost': if (tgt) tgt.st.pinBoost = Math.max(tgt.st.pinBoost, a); break;
        case 'opMom': if (tgt) tgt.momentum = Math.max(0, tgt.momentum + a); break;
        case 'mom': this.gainMom(M, f, a); break;
        case 'chaMom': this.gainMom(M, f, f.stats.cha / 3); break;
        case 'distract': M.ref.distracted = true; this.log(M, 'O juiz está distraído!'); break;
        case 'table': M.props.table = true; this.log(M, `${f.name} monta uma mesa!`); Snd.chair(); break;
        case 'ladder': M.props.ladder = true; this.log(M, `${f.name} monta a escada!`); Snd.chair(); break;
        case 'climb': await this.climb(M, f, a); break;
        case 'tag': await this.tagOut(M, f, a, b); break;
        case 'clearEx': f.st.exhausted = false; break;
        case 'clearStun': f.st.stun = 0; break;
        case 'selfDmg': await this.hit(M, null, f, a, 'head', { kind: 'self' }); break;
        case 'fixPart': { const p = Object.keys(f.parts).sort((x, y) => f.parts[y] - f.parts[x])[0]; f.parts[p] = Math.max(0, f.parts[p] - a); if (f.parts[p] < 60) f.injured[p] = false; this.log(M, `${f.name} enfaixa o(a) ${PART_N[p]}.`); break; }
        case 'refBump': await this.refBump(M); break;
        case 'breakTable': break;
      }
      if (M.over) return;
    }
  },
  async climb(M, f, amt) {
    if (!(M.mt.ladder || M.mt.ladderX || M.mt.cage)) return;
    if (M.mt.ladder && !M.props.ladder) { this.log(M, 'Não há escada montada!'); return; }
    if (f.st.down) return;
    f.climbs = (f.climbs || 0) + 1;
    const oppUp = this.opps(M, f).some(o => !o.st.down && !o.st.stun && o.pos !== 'outside');
    f.climb = Math.min(100, f.climb + amt * (1 + (f.stats.spd - 50) / 200) * (f.st.stun ? .6 : 1) * (oppUp ? .6 : 1));
    f.pos = M.mt.cage ? 'cage' : 'ladder';
    this.log(M, `${f.name} ${M.mt.cage ? 'escala a jaula' : M.mt.ladderX ? 'atravessa os cabos' : 'sobe na escada'}: ${Math.round(f.climb)}%`);
    this.hype(M, f, 6);
    M.ui.refresh(M);
    if (f.climb >= 100) {
      M.rate.highspots += 2;
      await this.win(M, f, M.mt.cage ? 'escape' : M.mt.ladderX ? 'ultimatex' : 'ladder', this.opps(M, f)[0]);
    }
  },
  async tagOut(M, f, en, mom) {
    const ps = this.partners(M, f);
    if (!ps.length) return;
    const p = ps.sort((a, b) => b.hp - a.hp)[0];
    const team = M.teams[f.team];
    team.legal = p;
    f.pos = 'apron'; f.st.hold = null;
    p.pos = 'center'; p.st.down = false; p.st.stun = 0;
    for (const o of M.fighters) if (o.target === f) o.target = p;
    p.target = this.opps(M, p)[0] || null;
    const hot = en >= 1;
    this.log(M, hot ? `HOT TAG! ${p.name} entra pegando fogo!` : `${f.name} faz a troca com ${p.name}.`);
    if (hot) { Snd.cheer(1.3); M.ui.banner(M, 'HOT TAG!', p.name, '#06b6d4'); this.hype(M, p, 20); }
    M.pendingTag = { to: p, en, mom };
    M.ui.endTurnNow(M, f);
  },
  async eliminate(M, f, t) {
    let p = .3 + (1 - t.hp / t.maxHp) * .5 + (f.stats.str - t.stats.str) / 200 + (t.st.down || t.st.stun ? .15 : 0);
    if (M.mt.rumble) p += Math.max(0, this.actors(M).length - 2) * .03;
    if (t.st.rope) p -= .3;
    p = clamp(p, .08, .9);
    await M.ui.anim(M, f, t, 'grapple');
    if (chance(p)) {
      t.elim = true; t.pos = 'outside'; t.st.hold = null;
      this.log(M, `${t.name} foi ELIMINADO(A) por ${f.name}!`);
      Snd.slam(1); Snd.cheer(1.1); M.rate.highspots++;
      await M.ui.banner(M, 'ELIMINADO!', t.name, '#ef4444');
      for (const o of M.fighters) if (o.target === t) o.target = this.opps(M, o)[0] || null;
      await this.checkLastStanding(M);
    } else {
      this.log(M, `${t.name} se segura nas cordas!`); f.stamina = Math.max(0, f.stamina - 10);
      this.hype(M, t, 10); M.rate.nearFalls += .5; Snd.gasp();
      M.ui.float(M, t, 'SEGUROU!', 'info');
    }
  },
  async checkLastStanding(M) {
    const left = M.fighters.filter(f => !f.elim);
    const inRing = left.filter(f => f.entered);
    const waiting = left.filter(f => !f.entered);
    if (inRing.length === 1 && !waiting.length) await this.win(M, inRing[0], 'elim', null);
    if (inRing.length === 0 && waiting.length) { const f = waiting[0]; f.entered = true; f.pos = 'center'; }
  },
  /* ---------- Reações ---------- */
  async react(M, att, tgt, card, kind) {
    if (!tgt || tgt.ctrl == null) return {};
    const vs = [kind];
    if (card.t === 'sig' || card.t === 'fin') vs.push(card.t);
    if (card.t === 'cheat') vs.push('cheat');
    if (card.t === 'weapon') vs.push('weapon');
    if (card.t === 'outside') vs.push('strike');
    const stunned = tgt.st.stun > 0;
    const opts = tgt.hand.filter(i => i.def.ctr && i.def.ctr.vs.some(v => vs.includes(v)) && i.def.c <= tgt.reserved
      && (!stunned || i.def.ctr.vs.includes('pin')) && (!(i.def.req && i.def.req.partner) || this.partnerAvail(M, tgt)));
    if (!opts.length) return {};
    const choice = tgt.ctrl === 'cpu' ? AI.react(M, tgt, att, card, opts) : await M.ui.askReact(M, tgt, att, card, opts);
    if (!choice || M.over) return {};
    tgt.reserved -= choice.def.c;
    const i = tgt.hand.indexOf(choice); if (i >= 0) tgt.hand.splice(i, 1);
    tgt.discard.push(choice);
    const k = choice.def.ctr;
    this.log(M, `${tgt.name} reage com ${choice.def.n}!`);
    M.rate.played.push({ f: tgt.id, id: choice.def.id });
    await M.ui.reactFx(M, tgt, att, choice.def);
    if (k.chance && !chance(k.chance)) { this.log(M, '…mas não deu certo!'); M.ui.float(M, tgt, 'FALHOU', 'miss'); return {}; }
    M.rate.reversals++; this.hype(M, tgt, 8); this.hype(M, att, 3);
    this.gainMom(M, tgt, 8);
    Snd.cheer(.7);
    const out = {};
    if (k.cancel) out.cancel = true;
    if (k.reduce != null) out.mult = k.reduce;
    if (k.dmg) await this.hit(M, tgt, att, k.dmg, k.part || 'torso', { kind: 'counter' });
    if (k.self) await this.hit(M, null, att, k.self, 'torso', { kind: 'self' });
    if (k.down) this.setDown(M, att);
    if (k.heat) { att.heat += k.heat; this.log(M, `O juiz fica de olho em ${att.name}!`); await this.checkDQ(M, att, tgt); }
    if (k.draw) this.drawCards(tgt, k.draw);
    if (k.reflect && out.cancel) {
      const est = Math.round((card.d || 8) * (card.hits || 1) * k.reflect);
      await this.hit(M, tgt, att, est, card.p || 'torso', { kind: 'counter' });
    }
    if (k.pin != null && !M.over) {
      out.cancel = true;
      if (!M.mt.noPin && !M.mt.subOnly && !M.mt.lms) await this.pin(M, tgt, att, k.pin, { reversal: true });
    }
    M.ui.refresh(M);
    return out;
  },
  /* ---------- Pin ---------- */
  pinChance(M, att, tgt, bonus = 0) {
    const hpF = 1 - tgt.hp / tgt.maxHp;
    let P = Math.pow(hpF, 3) * .95;
    if (tgt.st.down) P += .1 * hpF;
    if (tgt.st.stun) P += .05;
    P += bonus + tgt.st.pinBoost;
    P -= (tgt.stats.resil - 50) / 300;
    if (tgt.skills.queixo) P -= .12;
    if (tgt.stamina <= 0) P += .05;
    if (tgt.hp <= 0) P = Math.max(P, .92);
    return clamp(P, .01, .97);
  },
  cpuKick(M, att, tgt, P) {
    const Pe = att.ctrl === 'human' ? clamp(P * (DIFFS[M.diff] || DIFFS.pro).kick, .01, .97) : P;
    const r = Math.random();
    if (r < Pe) return { kicked: false, count: 3 };
    return { kicked: true, count: (r - Pe < .18 || Pe > .3) ? 2 : 1 };
  },
  breakUp(M, att, tgt, what = 'pin') {
    if (M.mt.tag) {
      const ps = M.teams[tgt.team].members.filter(p => p !== tgt && !p.elim);
      const p = ps.find(() => chance(.5));
      return p || null;
    }
    const others = this.actors(M).filter(f => f !== att && f !== tgt && !f.st.down && f.pos !== 'outside');
    for (const o of others) if (chance(.45)) return o;
    return null;
  },
  async pin(M, att, tgt, bonus = 0, o = {}) {
    if (!tgt || M.over) return false;
    if (M.mt.lms) return this.tenCount(M, att, tgt, bonus);
    if (tgt.st.rope && !this.noDQ(M)) { tgt.st.rope = false; this.log(M, `Pé na corda! ${tgt.name} se salva.`); M.ui.float(M, tgt, 'CORDA!', 'info'); this.hype(M, tgt, 8); return false; }
    if (tgt.pos === 'ropes' && !this.noDQ(M) && chance(.35)) { this.log(M, `${tgt.name} coloca o pé na corda!`); M.ui.float(M, tgt, 'CORDA!', 'info'); return false; }
    if (M.ref.down > 0) { this.log(M, 'O juiz está nocauteado! Ninguém conta!'); M.ui.banner(M, 'Sem juiz!', 'Ninguém para contar', '#f59e0b'); this.hype(M, att, 6); M.rate.nearFalls += .5; return false; }
    const P = this.pinChance(M, att, tgt, bonus);
    let res = tgt.ctrl === 'human' ? await M.ui.pinGame(M, att, tgt, P, 'pin') : this.cpuKick(M, att, tgt, P);
    if (M.over) return false;
    if (!res.kicked) {
      const br = this.breakUp(M, att, tgt);
      if (br) { res = { kicked: true, count: 2, by: br }; }
    }
    if (tgt.ctrl !== 'human') await M.ui.pinShow(M, att, tgt, res);
    tgt.st.pinBoost = 0;
    if (res.by) { this.log(M, `${res.by.name} quebra a contagem!`); M.ui.banner(M, 'Contagem quebrada!', res.by.name, '#22d3ee'); }
    if (res.kicked) {
      if (res.count >= 2) {
        M.rate.nearFalls++; this.hype(M, tgt, 18); this.hype(M, att, 10); this.gainMom(M, tgt, 15);
        Snd.cheer(1.3); this.log(M, `NEAR FALL! ${tgt.name} escapa no 2!`);
      } else this.log(M, `${tgt.name} escapa no 1.`);
      M.ui.refresh(M);
      return false;
    }
    await this.win(M, att, 'pin', tgt);
    return true;
  },
  async tenCount(M, att, tgt, bonus) {
    if (!tgt.st.down) { this.log(M, 'O oponente precisa estar caído!'); return false; }
    const P = clamp(this.pinChance(M, att, tgt, bonus) * .95, .01, .95);
    const res = tgt.ctrl === 'human' ? await M.ui.pinGame(M, att, tgt, P, 'ten') : this.cpuKick(M, att, tgt, P);
    if (tgt.ctrl !== 'human') await M.ui.pinShow(M, att, tgt, res, 'ten');
    if (M.over) return false;
    if (res.kicked) { this.log(M, `${tgt.name} levanta antes do 10!`); M.rate.nearFalls++; this.hype(M, tgt, 15); Snd.cheer(1.1); tgt.st.down = false; tgt.st.pinBoost = 0; return false; }
    await this.win(M, att, 'ko', tgt);
    return true;
  },
  /* ---------- Submissão ---------- */
  tapChance(M, att, tgt, h, first) {
    let T = (tgt.parts[h.part] / 100) * .55 + (1 - tgt.hp / tgt.maxHp) * .4 + (h.power - 1) * .25 + (att.stats.tec - 50) / 300 - (tgt.stats.resil - 50) / 300;
    if (tgt.injured[h.part]) T += .1;
    if (first) T *= .6;
    if (tgt.skills.queixo) T -= .05;
    if (M.mt.subOnly) T += .03;
    return clamp(T, .02, .9);
  },
  async applyHold(M, att, tgt, def) {
    if (!tgt || M.over) return;
    if ((tgt.st.rope || tgt.pos === 'ropes') && !this.noDQ(M)) {
      tgt.st.rope = false;
      await this.hit(M, att, tgt, def.d, def.p, { kind: 'sub' });
      this.log(M, `${tgt.name} está nas cordas! O juiz obriga a soltar.`); M.ui.float(M, tgt, 'CORDA!', 'info');
      return;
    }
    tgt.st.hold = { by: att.id, part: def.p, d: def.d, turns: def.sub.turns, power: def.sub.power, n: def.n };
    await this.holdCheck(M, tgt, true);
  },
  async holdCheck(M, tgt, first) {
    const h = tgt.st.hold; if (!h) return;
    const att = M.fighters.find(x => x.id === h.by);
    if (!att || !this.isActive(M, att) || att.st.down) { tgt.st.hold = null; return; }
    await this.hit(M, att, tgt, h.d, h.part, { kind: 'sub' });
    const T = this.tapChance(M, att, tgt, h, first);
    let res;
    if (tgt.ctrl === 'human') res = await M.ui.subGame(M, att, tgt, T, h);
    else {
      const T2 = att.ctrl === 'human' ? clamp(T * (DIFFS[M.diff] || DIFFS.pro).kick, .02, .95) : T;
      const r = Math.random(); res = r < T2 ? 'tap' : r > T2 + .42 ? 'escape' : 'endure';
      await M.ui.subShow(M, att, tgt, res, h);
    }
    if (M.over) return;
    if (res === 'tap') { const br = this.breakUp(M, att, tgt, 'sub'); if (br) { this.log(M, `${br.name} invade e quebra a submissão!`); res = 'escape'; } }
    if (res === 'tap') { this.log(M, `${tgt.name} DESISTE!`); await this.win(M, att, 'sub', tgt); return; }
    h.turns--;
    if (res === 'escape') { tgt.st.hold = null; this.log(M, `${tgt.name} escapa da ${h.n}!`); this.hype(M, tgt, 12); M.rate.nearFalls += .5; Snd.cheer(.8); }
    else if (h.turns <= 0) { tgt.st.hold = null; this.log(M, `${tgt.name} aguenta e a ${h.n} se desfaz.`); M.rate.nearFalls += .25; }
    else { tgt.st.enPen += 1; this.log(M, `${tgt.name} aguenta firme na ${h.n}… (−1 energia)`); }
    M.ui.refresh(M);
  },
  /* ---------- Fim de luta ---------- */
  async win(M, w, method, loser) {
    if (M.over) return;
    if (M.iron && ['pin', 'sub', 'dq', 'countout', 'ko'].includes(method) && loser) {
      w.falls++;
      this.log(M, `QUEDA para ${w.name}! (${w.falls}×${loser.falls})`);
      await M.ui.banner(M, 'QUEDA!', `${w.name} ${w.falls} × ${loser.falls} ${loser.name}`, '#f5c542');
      Snd.bell(1);
      loser.hp = Math.min(loser.maxHp, loser.hp + 25);
      for (const f of [w, loser]) { f.st.down = false; f.st.stun = 0; f.st.hold = null; f.st.pinBoost = 0; this.setPos(M, f, 'center'); f.heat = 0; }
      w.momentum = Math.max(0, w.momentum - 40);
      return;
    }
    M.over = true;
    const r = { draw: false, winner: w, winnerTeam: w.team, loser, method, rounds: M.round };
    if (M.title) {
      const champTeam = M.title.champTeam;
      r.titleChange = champTeam != null && w.team !== champTeam && !(['dq', 'countout'].includes(method) && loser && loser.team !== champTeam);
      if (champTeam == null) r.titleChange = true;
      if (['dq', 'countout'].includes(method) && champTeam != null && w.team !== champTeam) r.titleChange = false;
    }
    M.result = r;
    r.rating = this.rate(M);
    this.log(M, `${w.name} vence por ${METHOD_N[method] || method}!`);
    M.ui.stopInput(M);
  },
  async drawMatch(M, reason) {
    if (M.over) return;
    M.over = true;
    M.result = { draw: true, method: reason, rounds: M.round };
    M.result.rating = this.rate(M);
    this.log(M, reason);
    M.ui.stopInput(M);
  },
  forfeit(M, f) {
    if (M.over) return;
    const w = this.opps(M, f)[0] || M.fighters.find(x => x.team !== f.team);
    M.over = true;
    M.result = { draw: false, winner: w, winnerTeam: w ? w.team : null, loser: f, method: 'forfeit', rounds: M.round, rating: 0, titleChange: !!(M.title && M.title.champTeam === f.team) };
    M.result.rating = Math.max(0, this.rate(M) - 1);
    M.ui.stopInput(M);
  },
  /* ---------- Nota da luta (0 a 5 estrelas) ---------- */
  rate(M) {
    const r = M.rate, played = Math.max(1, r.played.length);
    // variedade e repetição medidas por lutador
    const byF = {};
    for (const p of r.played) (byF[p.f] = byF[p.f] || []).push(p.id);
    const vs = [], reps = [];
    for (const k in byF) {
      const arr = byF[k], u = new Set(arr).size;
      vs.push(Math.min(1, u / Math.min(arr.length, 12)));
      const thr = Math.max(2, Math.ceil(arr.length / 8));
      const cnt = {}; arr.forEach(id => cnt[id] = (cnt[id] || 0) + 1);
      let rp = 0; for (const id in cnt) if (cnt[id] > thr) rp += cnt[id] - thr;
      reps.push(rp);
    }
    const variety = vs.length ? avg(vs) : .5;
    const repeats = reps.length ? Math.max(...reps) * .6 + avg(reps) * .4 : 0;
    const hypeAvg = avg(r.hypeSamples.length ? r.hypeSamples : [20]) / 100;
    const multi = M.fighters.length > 2;
    const ideal = M.mt.rumble ? [25, 120] : M.mt.elim ? [8, 60] : M.iron ? [12, 40] : multi ? [5, 16] : [5, 13];
    const R = M.round;
    const dur = R < ideal[0] ? -1.2 * (1 - R / ideal[0]) : R > ideal[1] ? -Math.min(.8, (R - ideal[1]) * .05) : .45;
    const lenK = Math.min(1, 12 / Math.max(12, R));
    const nf = (multi ? r.nearFalls / Math.sqrt(M.fighters.length / 2) : r.nearFalls) * lenK;
    let s = .75 + variety * 1.1 + Math.min(1.1, nf * .33) + Math.min(.7, r.reversals * .18 * lenK) + Math.min(.5, r.leadChanges * .15 * lenK)
      + hypeAvg * .9 + Math.min(.55, r.highspots * .07 * lenK) + dur - repeats * .12 - Math.min(.4, r.botches * .04);
    const m = M.result && M.result.method;
    if (m === 'dq' || m === 'countout' || m === 'forfeit' || m === 'decision') s -= .6;
    if (m === 'pin' && r.finishers) s += .2;
    if (M.iron) s -= .4;
    if (m === 'tables' || m === 'ladder' || m === 'escape' || m === 'ultimatex') s += .25;
    s += [0, .05, .1, .15, .2, .25][M.tier] || 0;
    if (played < 8) s -= .8;
    return clamp(Math.round(s * 4) / 4, 0, 5);
  }
};
const METHOD_N = { pin: 'pin', sub: 'submissão', countout: 'contagem fora', dq: 'desqualificação', ko: 'nocaute', ladder: 'pegar o objeto na escada', escape: 'escapar da jaula', tables: 'mesa', elim: 'última eliminação', ultimatex: 'pegar o X', ironman: 'mais quedas no Iron Man', forfeit: 'desistência', decision: 'decisão do juiz (tempo esgotado)' };
