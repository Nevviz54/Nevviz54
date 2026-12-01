'use strict';
/* =========================================================
   31_ai.js — inteligência da CPU
   Pontua cada opção (carta, assinatura, finalizador, ação),
   aplica um "ruído" que depende da dificuldade e joga a melhor.
   Também prevê a intenção do próximo turno (ícone mostrado
   ao jogador) e decide quando reagir com contra-ataques.
   ========================================================= */
const AI = {
  noise(M) { return (DIFFS[M.diff] || DIFFS.pro).noise * (M.vsHuman ? 1 : .6); },
  pickTarget(M, f) {
    const opps = Combat.opps(M, f);
    if (!opps.length) { f.target = null; return null; }
    if (f.target && opps.includes(f.target) && chance(.7)) return f.target;
    // prefere o mais machucado, às vezes o humano (para dar emoção)
    const t = wpick(opps, o => (1.3 - o.hp / o.maxHp) + (o.ctrl === 'human' ? .3 : 0) + (o.pos === 'ropes' && M.mt.elim ? .6 : 0));
    f.target = t;
    return t;
  },
  options(M, f) {
    const t = f.target, list = [];
    for (const inst of f.hand) {
      if (inst.def.ctr) continue;
      const c = Combat.canPlay(M, f, inst.def, t);
      if (c.ok) list.push({ kind: 'card', inst, def: inst.def, cost: c.cost });
    }
    if (Combat.canPlay(M, f, f.fin, t).ok) list.push({ kind: 'fin', def: f.fin, cost: 0 });
    if (Combat.canPlay(M, f, f.sig, t).ok) list.push({ kind: 'sig', def: f.sig, cost: 0 });
    for (const a of Combat.actions(M, f)) if (a.ok) list.push({ kind: 'act', act: a, cost: a.cost });
    return list;
  },
  hasFollow(f) { return f.hand.some(i => (i.def.req && i.def.req.os === 'down') || i.def.t === 'pin'); },
  bestTopAerial(M, f, t) {
    let best = 0;
    for (const i of f.hand) {
      const d = i.def;
      if (d.t !== 'aerial' || !d.req || !d.req.sp || !d.req.sp.includes('top')) continue;
      if (d.req.os === 'down' && !(t && t.st.down)) continue;
      if (Combat.costOf(M, f, d) > f.energy - (f.moved ? 1 : 0)) continue;
      best = Math.max(best, (d.d || 0) * 1.1 + (d.hype || 0) / 4);
    }
    return best;
  },
  climbValue(M, f, t) {
    if (!t) return 15;
    const near = f.climb >= 55 ? 18 : 0;
    return (t.st.down || t.st.stun || t.pos === 'outside' ? 26 : 9) + near + f.climb / 5;
  },
  tagValue(M, f) {
    const ps = Combat.partners(M, f); if (!ps.length) return 0;
    const p = ps.sort((a, b) => b.hp - a.hp)[0];
    if (f.hp < 45 && p.hp > f.hp + 15) return 18 + (p.hp - f.hp) / 3;
    if (f.st.exhausted && p.hp > 50) return 14;
    return 0;
  },
  scoreAct(M, f, a, t) {
    switch (a.id) {
      case 'in': return f.countout >= 4 ? 45 : t && t.pos !== 'outside' ? 16 : 4;
      case 'out': return t && t.pos === 'outside' && f.hand.some(i => i.def.req && i.def.req.sp && i.def.req.sp.includes('outside')) ? 9 : -1;
      case 'down': return f.pos === 'top' ? (this.bestTopAerial(M, f, t) > 0 ? -5 : 12) : 3;
      case 'top': { const v = this.bestTopAerial(M, f, t); return v > 0 ? v * .75 : -2; }
      case 'corner': return f.hand.some(i => i.def.req && i.def.req.sp && i.def.req.sp.includes('top')) && t && t.st.down ? 6 : (M.mt.tag && this.tagValue(M, f) > 0 ? 10 : .5);
      case 'ropes': return f.hand.some(i => i.def.req && i.def.req.sp && i.def.req.sp.includes('ropes')) ? 5 : 0;
      case 'center': return f.pos === 'ropes' && M.mt.elim ? 6 : .2;
      case 'tag': return this.tagValue(M, f) + 4;
      case 'setladder': return 22;
      case 'settable': return M.mt.tables ? 20 : f.style === 'hardcore' ? 5 : 1;
      case 'climb': return this.climbValue(M, f, t);
      case 'push': return t && (t.hp <= 60 || t.st.stun || t.st.down) ? 11 : 4;
      case 'elim': {
        let p = .3 + (1 - t.hp / t.maxHp) * .5 + (f.stats.str - t.stats.str) / 200 + (t.st.down || t.st.stun ? .15 : 0);
        return clamp(p, .08, .9) * 45;
      }
    }
    return 0;
  },
  score(M, f, o) {
    const t = f.target;
    if (o.kind === 'act') return this.scoreAct(M, f, o.act, t);
    const def = o.def;
    if (o.kind === 'fin') return def.sub ? 40 + Combat.tapChance(M, f, t, { part: def.p, power: def.sub.power }, true) * 30 : 62;
    if (o.kind === 'sig') {
      if (f.momentum >= 85 && f.momentum < 100) return 6;
      return 30 + (t && t.hp < 50 ? 10 : 0);
    }
    let s = 0;
    const d = (def.d || 0) * (def.hits || 1);
    const hpF = t ? 1 - t.hp / t.maxHp : 0;
    if (d) s += d * (1 + hpF * .4);
    if (d && t && t.climb > 0 && (t.pos === 'ladder' || t.pos === 'cage')) s += 12 + t.climb / 2.5;
    for (const b of def.bon || []) if (Combat.cond(M, f, t, b.if)) s += b.d;
    for (const [k, a] of def.fx || []) {
      switch (k) {
        case 'down': if (t && !t.st.down) s += 5 * (a ?? 1) + (this.hasFollow(f) ? 6 : 0); break;
        case 'stun': if (t && !t.st.stun) s += 3 * (a ?? 1); break;
        case 'bleed': s += 4 * (a ?? 1); break;
        case 'blind': s += 5; break;
        case 'draw': s += 3 * a; break;
        case 'opPos': s += a === 'outside' ? (M.rules.countout && !Combat.noDQ(M) ? 6 : 3) : (a === 'ropes' && M.mt.elim ? 10 : 3); break;
        case 'selfPos':
          if (a === 'top') s += this.bestTopAerial(M, f, t) * .8;
          if (a === 'center' && f.pos === 'outside') s += f.countout >= 4 ? 40 : 14;
          if (a === 'outside' && M.rules.countout && !Combat.noDQ(M)) s -= 2;
          break;
        case 'opStam': s += -a / 4; break;
        case 'opEnergy': s += -a * 3; break;
        case 'block': s += (f.hp < 50 || (t && t.momentum >= 75)) ? a * .9 : a * .3; break;
        case 'dodge': s += t && t.momentum >= 80 ? 8 : 2; break;
        case 'heal': s += f.hp < 60 ? a : a * .2; break;
        case 'stam': s += f.stamina < 40 ? a / 3 : a / 12; break;
        case 'fury': s += 4; break;
        case 'table': case 'ladder': s += (M.mt.tables || M.mt.ladder) ? 16 : (Combat.noDQ(M) ? 3 : 0); break;
        case 'climb': s += this.climbValue(M, f, t); break;
        case 'tag': s += this.tagValue(M, f); break;
        case 'distract': s += f.hand.some(i => i.def.heat || i.def.wpn) ? 7 : 0; break;
        case 'opMom': s += t && t.momentum > 50 ? -a / 2 : 1; break;
        case 'pinBoost': s += 3; break;
        case 'rope': s += t && t.momentum >= 70 ? 6 : 2; break;
        case 'fixPart': s += Math.max(...Object.values(f.parts)) >= 40 ? 8 : 0; break;
        case 'refBump': s += f.align === 'heel' && f.hand.some(i => i.def.wpn || i.def.heat) ? 10 : -5; break;
      }
    }
    const mom = def.mom != null ? def.mom : d * .9 + 3;
    s += mom / 8 + (f.momentum < 50 && f.momentum + mom >= 50 ? 5 : 0) + (f.momentum < 100 && f.momentum + mom >= 100 ? 8 : 0);
    if (def.t === 'taunt') { s += 2; if (f.hp < 25) s -= 6; if (f.skills && f.skills.lingua) s += 3; }
    if (def.t === 'pin' || (def.t === 'cheat' && def.pin != null)) {
      if (!t) return 0;
      const P = Combat.pinChance(M, f, t, def.pin || 0);
      s = P >= .2 ? P * 60 : P * 10 - 4;
      if (M.mt.lms && !t.st.down) return 0;
    }
    if (def.sub && t) {
      const T = Combat.tapChance(M, f, t, { part: def.p, power: def.sub.power }, true);
      s = d * 1.2 + T * 40 + (def.sub.turns - 1) * 4;
      if (t.pos === 'ropes' && !Combat.noDQ(M)) s = 1;
    }
    if (def.heat) {
      if (M.rules.dq) {
        const risk = M.ref.distracted || M.ref.down ? 0 : .8;
        if (f.heat + def.heat * risk >= 92) return 0;
        s -= def.heat / 10 * risk;
      }
      s *= f.align === 'heel' ? 1.15 : .45;
    }
    if (def.wpn && M.rules.dq) s = (M.ref.distracted || M.ref.down) ? s : (f.align === 'heel' && f.hp < 25 && chance(.3) ? s * .3 : -10);
    if (def.miss) {
      const mc = clamp((def.miss || .05) + f.parts.legs / 220 - (f.stats.spd - 50) / 250 + (t && (t.st.down || t.st.stun) ? 0 : .06), .02, .7);
      s *= 1 - mc * .8;
    }
    if (def.t === 'defense' && s < 3) s = 1.6;
    return s;
  },
  async turn(M, f) {
    this.pickTarget(M, f);
    let guard = 0;
    const plan = f.intent;
    while (!M.over && !M.pendingTag && guard++ < 14 && Combat.isActive(M, f)) {
      if (!f.target || !Combat.isActive(M, f.target)) { if (!this.pickTarget(M, f)) break; }
      const opts = this.options(M, f);
      if (!opts.length) break;
      const nz = this.noise(M);
      let best = null, bs = -1e9;
      for (const o of opts) {
        let s = this.score(M, f, o);
        if (s > 0) s *= 1 + (Math.random() * 2 - 1) * nz;
        if (plan && o.inst && o.inst.uid === plan.uid && guard === 1) s += 12;
        if (s > bs) { bs = s; best = o; }
      }
      if (!best || bs < 1.5) break;
      const counters = f.hand.filter(i => i.def.ctr && i.def.c > 0).length;
      if (counters && f.energy - (best.cost || 0) < 1 && bs < 9 && Math.random() < .65 - nz * .4) break;
      if (best.kind === 'card') await Combat.play(M, f, best.inst, f.target);
      else if (best.kind === 'sig' || best.kind === 'fin') await Combat.playSpecial(M, f, best.kind, f.target);
      else await Combat.doAction(M, f, best.act.id, f.target);
      if (!M.over) await M.ui.wait(M, 280);
    }
  },
  /* reação da CPU */
  react(M, f, att, card, opts) {
    const p = att.ctrl === 'human' ? (DIFFS[M.diff] || DIFFS.pro).react : .7;
    const big = (card.d || 0) >= 12 || card.t === 'fin' || card.t === 'sig' || card.t === 'pin';
    if (!chance(big ? Math.min(1, p + .15) : p * .8)) return null;
    return opts.sort((a, b) => (b.def.ctr.cancel ? 2 : 0) + (b.def.ctr.dmg || 0) / 10 - ((a.def.ctr.cancel ? 2 : 0) + (a.def.ctr.dmg || 0) / 10))[0];
  },
  /* prevê a intenção do próximo turno (mostrada como ícone) */
  predict(M, f) {
    if (!Combat.isActive(M, f)) { f.intent = null; return; }
    if (f.draw.length < 5 && f.discard.length) { f.draw = shuffle(f.discard).concat(f.draw); f.discard = []; }
    const saved = { hand: f.hand, energy: f.energy, down: f.st.down, moved: f.moved };
    const next = f.draw.slice(-5).reverse();
    f.hand = saved.hand.concat(next); f.energy = f.maxEnergy - (f.st.down ? 1 : 0); f.st.down = false; f.moved = false;
    if (!f.target || !Combat.isActive(M, f.target)) this.pickTarget(M, f);
    let best = null, bs = -1e9;
    try {
      for (const o of this.options(M, f)) { const s = this.score(M, f, o); if (s > bs) { bs = s; best = o; } }
    } catch (e) { best = null; }
    f.hand = saved.hand; f.energy = saved.energy; f.st.down = saved.down; f.moved = saved.moved;
    if (!best) { f.intent = { type: 'defense', n: 'Defender' }; return; }
    if (best.kind === 'act') f.intent = { type: 'move', n: best.act.n };
    else f.intent = { type: best.def.t === 'sig' || best.def.t === 'fin' ? best.def.t : best.def.t, n: best.def.n, uid: best.inst ? best.inst.uid : null, kind: cardKind(best.def) };
  }
};
const INTENT_N = { strike: ['👊', 'Golpe'], grapple: ['🤼', 'Agarrão'], aerial: ['🦅', 'Aéreo'], sub: ['🔒', 'Submissão'], pin: ['📌', 'Pin'], cheat: ['😈', 'Trapaça'], weapon: ['🪑', 'Arma'], taunt: ['📣', 'Provocação'], defense: ['🛡️', 'Defesa'], tag: ['🤝', 'Tag'], outside: ['🚪', 'Fora do ringue'], sig: ['⭐', 'Assinatura'], fin: ['💥', 'FINALIZADOR'], move: ['🏃', 'Movimento'], counter: ['🔄', 'Reação'] };
