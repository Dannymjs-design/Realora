  /* Hold, watch or exit (feedback batch, Dec 27 2026): what a saved line says while its game is on, by the chance that goes with the number its row and its page already show (sxSvZ; no second engine, no price, no read).
   * EXIT costs more too early than too late: under SX_HX.c (half of what the line had before the game, where that is less) for T seconds of play, or gone for good; taken back only at .back. Settled on finished games: tools/replay/hold.js.
   * This tab's memory alone (sxHxM); nothing of it is kept, sent or read by anything else. */
  const SX_HX = { c: 0.2, back: 0.4, deep: 0.08, T: 120, w1: 0.45, w2: 0.55, Tw: 60 }, sxHxM = new Map();
  /** The panel's own number for a kept line (sxEst's answer, p: its chance to end over) | null. */
  function sxSvZ(e, on) {
    const q = e.q || {}, S = { k: e.k, sp: e.sp, id: String(e.id), n: e.n, key: e.key, tid: e.tid, ...(e.pos ? { pos: e.pos } : {}) }; let z = null;
    try { z = sxEst(S, { ...sxBlank(), ...q, mn: q.mng || q.mnp }); if (on && z && !z.live && (z.on || (z.v == null && z.why !== 'sq'))) z = sxEstTn(S, { ...q, mn: q.mng || q.mnp }) || z; /* (1.84.7) */ } catch { z = null; } return z;
  }
  /** One look at a line. m: its memory; p: its chance now; t: seconds of play (null: none known, then by the wall, at); p0: its chance before the game | null; gone: nothing more can come → 'h' | 'w' | 'e'. */
  function sxHxStep(m, p, t, at, p0 = null, gone = false) {
    const K = SX_HX, c = p0 > 0 ? Math.min(K.c, p0 / 2) : K.c, now = { t, at }, held = (k, on, T) => { if (!on) { m[k] = null; return false; } const x = m[k]; if (!x || (t != null && x.t != null && t < x.t)) { m[k] = now; return false; } return (t != null && x.t != null ? t - x.t : (at - x.at) / 1000) >= T; };
    const low = held('lo', p < c, K.T), out = p < c && (low || gone || !m.w || p < Math.min(K.deep, c)); if (m.w === 'e') { if (p >= Math.max(K.back * c / K.c, c + 0.05)) { m.w = p < 0.5 ? 'w' : 'h'; m.mv = null; } return m.w; }
    if (out) m.w = 'e'; else if (!m.w) m.w = p < 0.5 ? 'w' : 'h'; else if (held('mv', m.w === 'h' ? p < K.w1 : p >= K.w2, K.Tw)) { m.w = m.w === 'h' ? 'w' : 'h'; m.mv = null; } return m.w;
  }
  /** What one more of a number is made of, by sport: the panel's own count of it still to come → "in 14 min", "on 7 targets" | ''. */
  function sxHxOpp(S, q, x) {
    if (S.k !== 'p') return ''; const F = sxFam(S.sp), k = F === 'hoops' || F === 'soccer' ? 'min' : F === 'nhl' ? (/^(?:sv|sa|ga|svp)$/.test(q.stat) ? 'sa' : 'toi') : F === 'grid' ? (S.sp === 'ncaaf' && (RO_U[q.stat] || [])[0] === 'tgt' ? '' : (RO_U[q.stat] || [])[0]) : F === 'bb' ? (/P$/.test(String(S.pos || '')) ? 'outs' : 'ab') : ''; if (!k || k === q.stat) return '';
    const s = sxStatBy(S.sp, 'p', null, k, S.pos || ''); if (!s || s.key !== k) return ''; let u = null; try { u = sxEst(S, { ...sxBlank(), stat: k, part: q.part, cw: q.cw, mn: q.mng || q.mnp }); } catch { u = null; } const r = u && u.live && !u.over && numOk(u.v) ? +u.v - (+u.has || 0) : null; if (r == null) return '';
    const n = Math.round(r), W = { min: 'min', toi: 'min on the ice', sa: 'shot', patt: 'throw', car: 'carry', tgt: 'target', outs: 'out', ab: 'at-bat' }[k]; return n < 1 ? '' : /^(?:min|toi)$/.test(k) ? `in ${n} ${W}` : `on ${n} ${n === 1 ? W : W === 'carry' ? 'carries' : `${W}s`}`;
  }
  /** The clock left in what a line is about, in words. */
  function sxHxLeft(sp, q, C) {
    if (!C) return ''; if (C.ot || C.f >= 1) return 'in overtime'; const R = REG_PERIODS[sp] || 0, W = sxEnWin(sp, q.part, q.cw, q.mng || q.mnp); if (!R || !W || W.x) return ''; const u = Math.max(0, W.b - Math.max(W.a, C.f)) * R; if (sxFam(sp) === 'bb') { const n = Math.ceil(u - 1e-6); return n ? `${n} inning${n === 1 ? '' : 's'} left` : ''; } const m = u * PERIOD_MIN[sp]; return m < 1 ? 'under a minute left' : `${Math.round(m)} min left`;
  }
  /** What moved it, where the panel knows: out of the game, someone else in their place, fouls, a one-sided game, the bench. y: their row of the box. */
  function sxHxWhy(S, z, y, C, sc) {
    if (S.k !== 'p') return ''; if (z.sw) return z.sw; if (sxFam(S.sp) !== 'hoops' || !y) return ''; const pf = sxEnV(S.sp, 'pf', y, S.pos), lim = FOUL_LIMIT[S.sp] || 9, d = sc ? Math.abs(sc[0] - sc[1]) : 0; let f = []; try { f = foulRulesOf(S.sp, C.per, pf, (REG_PERIODS[S.sp] * PERIOD_MIN[S.sp]) * (1 - C.f)); } catch { f = []; }
    return pf === lim - 1 ? 'one foul from out' : f.length ? `${pf} fouls` : C.f >= 0.7 && d >= 20 ? `a ${d}-point game` : y.fl === 0 ? 'on the bench now' : '';
  }
  /** A kept line in a game that is on → { w: 'h' | 'w' | 'e' | '' (nothing to call), L: its reason, longest words first } | null: a page with no side. */
  function sxHxOf(e, now = Date.now()) {
    const q = e.q || {}, sp = e.sp, T = e.k === 't', say = (...L) => ({ w: '', L }); if (e.sd == null || q.pg || q.lh || !e.gm || e.gm.f) return null; const S = { k: e.k, sp, id: String(e.id), n: e.n, key: e.key, tid: e.tid, ...(e.pos ? { pos: e.pos } : {}) }, own = e.sd === String(e.id), tid = T ? S.id : String(e.tid || hmSide(sp, S.id) || '');
    let g = null; try { g = sxNbG(S, tid, { gm: e.gm.id }); } catch { g = null; } const z = sxSvZ(e, true); if (z && z.no) return say('Ruled out, not playing'); if (z && z.over) return say('That part is over'); const other = e.kd === 'win3' && !own;
    let p = z && z.live && numOk(z.p) ? +z.p : null; if (e.kd === 'fin' || e.sd === 'd') p = null; else if (other) { const o = e.op && e.op.id ? sxSvZ({ ...e, id: e.op.id, tid: e.op.id, key: e.op.key, n: e.op.n }, true) : null; p = o && o.live && numOk(o.p) ? +o.p : null; } else if (p != null && (e.sd === 'u' || e.sd === 'n' || (/^(?:spread|win)$/.test(e.kd) && !own))) p = 1 - p;
    const X = g ? hmLiveBox(g) : null, y = !T && X ? X.m.get(S.id) : null, C = g ? sxEnClk(sp, g) : null, sc = g && numOk(g.a.sc) && numOk(g.h.sc) ? (tid === g.h.id ? [+g.h.sc, +g.a.sc] : [+g.a.sc, +g.h.sc]) : null, ln = numOk(q.line) ? +q.line : null, has = z && numOk(z.has) ? +z.has : null, cnt = e.kd === 'n' && ln != null && has != null, up = e.sd === 'o';
    if (z && z.live && cnt && has > ln) return say(up ? 'Over the line already' : 'Past the line already'); if (z && z.live && z.yn && +z.v >= 1) return say(e.sd === 'y' ? 'It is in already' : 'It has happened already');
    if (p == null) return say(SX_SOLO.has(sp) && (!cur.game || String(cur.game.id) !== String(e.gm.id)) ? 'Open it to follow this line' : z && z.v == null && /^(?:few|none|mn|score|opp)$/.test(z.why) ? 'No number of ours for it to go by' : e.kd === 'fin' || e.sd === 'd' ? 'Nothing here to call it by' : z && z.live ? 'On the line now' : 'Waiting for its box score');
    const k = `${sp}|${S.id}|${q.stat}|${q.lens || ''}|${q.part || ''}|${q.cw || ''}|${ln}|${e.sd}|${e.gm.id}`, m = sxHxM.get(k) || {}; sxHxM.delete(k); sxHxM.set(k, m); while (sxHxM.size > 200) sxHxM.delete(sxHxM.keys().next().value);
    const v0 = other || !numOk(z.v0) ? null : z.yn ? +z.v0 : ln == null || !(z.s > 0) ? null : sxEPhi(((e.kd === 'spread' ? +z.v0 + ln : +z.v0 - ln)) / z.s), p0 = z.live && v0 != null && (z.yn || e.kd === 'n') ? (up || e.sd === 'y' ? v0 : 1 - v0) : null;
    const gone = !!(y && y.out) || !!z.off || /\bsince\b|\bnow$/.test(z.sw || ''), t = !C || C.ot ? null : C.el * (sxFam(sp) === 'bb' ? 240 : 60), w = sxHxStep(m, p, t, now, p0, gone), left = sxHxLeft(sp, q, C), J = (a, b) => (b ? `${a}, ${b}` : a), sum = v => (v >= 3 ? String(Math.round(v)) : String(Math.round(v * 2) / 2));
    if (e.kd === 'n' && cnt) {
      const r = Math.max(0, +z.v - has), n = up ? Math.floor(ln) + 1 - has : Math.ceil(ln) - 1 - has, a = up ? `needs ${hmFmt2(n)}` : n < 0 ? 'on the line' : n < 1 ? 'no room left' : `room for ${hmFmt2(n)}`; if ((y && y.out) || (z.off && !T)) return { w, L: [`out of the game, stays at ${hmFmt2(has)}`] };
      const come = r < 0.25 ? 'almost none to come' : `about ${sum(r)} to come`, o = sxHxOpp(S, q, z), c = up === (w !== 'h') ? sxHxWhy(S, z, y, C, sc) : '', b = J(a, come); return { w, L: [...(c ? [`${c}: ${o ? `${b} ${o}` : b}`, `${c}: ${b}`, `${c}: ${a}`] : []), o ? `${b} ${o}` : J(b, left), b] }; }
    if (e.kd === 'spread' && sc) { const d = own ? sc[0] - sc[1] + ln : -(sc[0] - sc[1] + ln); if (q.part === 'full' || !q.part) return { w, L: [J(d > 0 ? `covering by ${hmFmt2(d)}` : d < 0 ? `short by ${hmFmt2(-d)}` : 'on it', left)] }; }
    if (/^win/.test(e.kd) && sc && (q.part === 'full' || !q.part)) { const d = own ? sc[0] - sc[1] : sc[1] - sc[0]; return { w, L: [J(d > 0 ? `up ${d}` : d < 0 ? `down ${-d}` : 'level', left)] }; }
    const c = e.sd === 'y' && w !== 'h' ? sxHxWhy(S, z, y, C, sc) : ''; return { w, L: [...(c ? [J(c, left)] : []), z.yn ? J(+z.has > 0 ? `${hmFmt2(+z.has)} so far` : 'not yet', left) : left || 'by the panel\'s own number'] };
  }
  const SX_HXW = { h: ['HOLD', 't-ok', 'more likely in than not'], w: ['WATCH', 't-mid', 'it could go either way, or is a little behind'], e: ['EXIT', 't-bad', 'it needs far more than is still to come'] };
  /** …as it is drawn: the word in its colour, and the longest reason that fits in so many pixels. */
  const sxHxH = (x, wd) => { const W = SX_HXW[x.w], r = wd - (W ? sxTw(W[0], 12) + 8 : 0), t = x.L.find(s => sxTw(s, 12) <= r) || x.L[x.L.length - 1] || ''; return W ? `<b class="${W[1]}">${W[0]}</b> ${esc(t)}` : esc(t); };
  /** Under a saved row whose game is on: always one line there, so nothing moves when it is known. */
  function sxHxRow(e) { let x = null; try { x = sxHxOf(e); } catch (err) { noteOnce('A saved line could not be followed', errLine(err)); } return e.sd == null ? '' : `<small class="hx nolog">${x ? sxHxH(x, sxW() - 58) : '&nbsp;'}</small>`; }
  /** The main screen's saved row: the same in its third line. */
  function sxHxSub(e, g) { if (!g || g.st !== 1) return undefined; let x = null; try { x = sxHxOf(e); } catch { x = null; } return x && x.w ? `<span class="hx nolog">${sxHxH(x, hmRoom(1) + 10)}</span>` : undefined; }
  /** The page of a saved line: the word at the end of the strip's big line, where there is room (used: what stands in it). */
  function sxHxPg(m, a, used) {
    if (!a || a.k !== 'live' || !sxSaved().length) return ''; let x = null, e = null; try { const o = sxSvOf(m); e = o ? sxSvFor(o).at : null; x = e && e.sd != null ? sxHxOf(e) : null; } catch { x = null; } if (!x || !x.w) return ''; const W = SX_HXW[x.w], s = [`${e.sw}: `, ''].find(s => used + sxTw(s, 12) + sxTw(W[0], 13) + 24 <= sxW()); return s == null ? '' : `<span class="rg hx nolog" title="${esc(`Your saved line: ${x.L[0]}`)}"><small>${esc(s)}</small><b class="${W[1]}">${W[0]}</b></span>`;
  }
  /** What the words mean, at the foot of the list while one is said. */
  const sxHxFoot = B => (B.on.some(x => x.e.sd != null) ? ' HOLD, WATCH and EXIT go by the panel\'s own chance for the line, never a price. EXIT: under 1 in 5 for two minutes of play, or out of the game. On HXN it was right HXP times in 100.' : '');
