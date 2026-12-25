/* pg_sketch.js — a SKETCH of parts (b) and (c), written down before the pause of Dec 25 2026. NOT RUN, not in the script, no syntax check in place. It says what was decided and which of the script's
 * functions it leans on; read it beside NOTES.md. Place: its own block, right before the line "  /* 1.84.13 — the day's recommended picks" (tests/_sx.js: cut it out there, with stubs for the names the rest calls). */

/* NEXT — our numbers from before a game, kept. Every number is worked out again from what the panel holds now, so once a game had begun nothing could say what it had said before it, nor how our numbers come out.
 * WHAT: each count, score and margin of ours that was on the screen before its game began (a stat page's, a row's on the main screen), of the whole game or a period, as it was shown last: none still being worked out, no yes / no, no stretch by the clock.
 * WHERE: `pg:{sport}:{game}`: { t: its start, a, h: its sides, r: { 'who|stat|part': [the number, its swing, 'r' the reading's | 'm' the model's | 'e' ours, why (ownWhy), the plain average, the minute, the version, what it came to ('x': no part in it)] }, f: 1 once graded by the evening rows }.
 *   who: a player's id, t{id} a side, g the game (its margin is the home side's). `pg:sum`: { v: 1, s: { sport: { 'stat|part|whose|why': [n, err, sq, abs, nAvg, our abs on those, the average's abs] } }, n: { sport: [not graded, no part in it] }, f: [last ~60 games folded] }. */
const PG_SUM = 'pg:sum', PG_N = 2000, PG_B = 250e3, PG_MS = 3 * 864e5, PG_SAY = 10, pgKey = (sp, id) => `pg:${sp}:${id}`;
const pgQ = new Map(), pgWas = new Map(), pgM = new Map(); let pgT = 0;

/** A number of ours on the screen, its game still to begin: written off the draw, 3 s later. x(): [precise number, swing, why, average]. */
function pgNote(g, k, v, by, x) {
  if (!g || g.st !== 0 || hmBegun(g) || document.hidden || !numOk(v) || !/^[rme]/.test(by)) return; const id = `${pgKey(g.sp, g.id)}|${k}`, s = `${v}|${by}`; if (pgWas.get(id) === s) return; // (what stands is never written twice: 1.84.50's quick taps stay)
  if (pgWas.size > 4000) pgWas.clear(); pgWas.set(id, s); pgQ.set(id, { g, k, by: by[0], v: +v, x }); pgT ||= setTimeout(pgPut, 3000);
}
/** From hmPjHtml's last path (a row not begun). A margin is kept as the home side's. */
const pgRow = (r, g, P) => {
  if (!g || P.now || P.pre || P.inG || P.yn) return; const T = r.k === 't', mar = T && r.key === 'mar', sg = mar && r.pid !== g.h.id ? -1 : 1;
  pgNote(g, `${T ? 'g' : r.pid}|${r.key}|full`, sg * P.v || 0, P.by, () => {
    if (T) { const M = hmMdl(g), V = t => hmTVals(g.sp, t, mar ? 'mar' : 'tot').map(x => x.v), a = V(g.a.id), h = V(g.h.id); return [mar ? M.mar : M.tot, mar ? SX_ESD[g.sp] : TOTAL_SD[g.sp], '', a.length && h.length ? (mar ? sxEAv(h) - sxEAv(a) : (sxEAv(h) + sxEAv(a)) / 2) : null]; }
    const e = sxEstB4(hmSel(r.sp, r.pid), { stat: r.key, line: null, gm: g.id, gr: g }), V = hmVals(r.sp, r.pid, r.key); return [e.v, e.s, ownWhy(e), V.length ? sxEAv(V.map(x => x.v)) : null]; // (the precise number is used only where it rounds to the one shown)
  });
};
/** The row a stat page's number is kept in, and its sign there. G: { a, h } the game's sides. */
const pgK = (m, G) => { const id = String(m.sel.id), k = m.st.key; if (m.k === 'p') return [`${id}|${k}|${m.part}`, 1]; const home = G.h === id; return /^(?:win|wrg|mar)$/.test(k) ? [`g|mar|${m.part}`, home ? 1 : -1] : [`${m.lens === 'game' ? 'g' : `t${m.lens === 'against' ? (home ? G.a : G.h) : id}`}|${k}|${m.part}`, 1]; };
/** Beside every sxInSee() in sxDraw (three places): the page's number before the start; what it came to once the part or the game is over. */
function pgPage() {
  const m0 = sxUi.m, m = m0 && (m0.pf ? m0.sm : m0), a = m && m.A; if (!a || !m.st || m.cw !== 'full' || m.part === 'g') return;
  try {
    const T = m.tonight; if (T && T.s === 'done' && T.gid && !T.wait && numOk(T.v)) { const R = pgRec(m.sp, T.gid), k = R && pgK(m, R), x = k && R.r[k[0]]; if (x && x[7] !== k[1] * T.v) setTimeout(() => pgCame(m.sp, T.gid, k[0], k[1] * T.v), 0); return; }
    if (a.k !== 'pre' || a.hold || a.yn) return; const g = sxNbG(m.sel, sxTidOf(m.sel), m.q); if (!g) return; const [k, s] = pgK(m, { a: g.a.id, h: g.h.id });
    pgNote(g, k, s * a.v || 0, a.by, () => { const av = ownAvg(m.sel, m.st, m.k === 't' ? m.lens : null, m.part); return [s * a.v, a.s ?? SX_ESD[m.sp], ownWhy(a), av == null ? null : s * av]; });
  } catch { /* the next draw */ }
}
/** What is kept of a game, read again after a write of this tab's (stVer), else after ten seconds. */
function pgRec(sp, id) { const k = pgKey(sp, id), v = stVer('pg:'), t = Date.now(), o = pgM.get(k); if (o && o.v === v && t - o.t < 1e4) return o.r; const r = gv(k, null); if (pgM.size > 60) pgM.clear(); const y = isRec(r) && isRec(r.r) ? r : null; pgM.set(k, { v, t, r: y }); return y; }
/** For the strip (k 'live', 'end', 'over', 'out': "before the game 24.6" in place of "had …"; 'old': the big number itself where whose it is matches). → { v, by } | null */
const pgB4 = m => { try { if (m.cw !== 'full' || m.part === 'g') return null; const T = m.tonight, id = (T && T.gid) || (sxNbG(m.sel, sxTidOf(m.sel), m.q) || {}).id, R = id && pgRec(m.sp, id); if (!R) return null; const [k, s] = pgK(m, R), x = R.r[k]; return x ? { v: s * x[0] || 0, by: { r: 'reading', m: 'model', e: 'est' }[x[2]] } : null; } catch { return null; } };
/** For a row of a game under way or over ("before 24.6", class nolog; a third small line at a final, line heights 20 + 13.5 + 13.5 so the 62 px row doesn't grow; the table row 20 + 14 + 14 in 50). */
const pgRowB4 = (r, g) => { const R = g && hmBegun(g) ? pgRec(g.sp, g.id) : null, T = r.k === 't', x = R && R.r[`${T ? 'g' : r.pid}|${r.key}|full`]; return x ? { v: T && r.key === 'mar' && r.pid !== R.h ? -x[0] : x[0], by: x[2] } : null; };

/** Off the draw: game by game, SLICE_MS a turn; read, changed only where something moved, written once. all: at once (the tab hidden, pagehide). */
function pgPut(all) {
  clearTimeout(pgT); pgT = 0; const t0 = Date.now(), G = new Map(); for (const [id, x] of pgQ) { const k = pgKey(x.g.sp, x.g.id); if (!G.has(k)) G.set(k, []); G.get(k).push([id, x]); }
  for (const [key, L] of G) {
    if (all !== true && Date.now() - t0 > SLICE_MS) { pgT = setTimeout(pgPut, 60); return; } const r = gvTry(key), g = L[0][1].g; if (!r.ok) continue; const v = isRec(r.v) && isRec(r.v.r) ? r.v : { r: {} }; Object.assign(v, { t: g.t, a: g.a.id, h: g.h.id }); let ch = 0;
    for (const [id, x] of L) { pgQ.delete(id); let e = null; try { e = x.x(); } catch { e = null; } const n = e && numOk(e[0]) && Math.abs(e[0] - x.v) < 0.051 ? e[0] : x.v, r4 = y => (numOk(y) ? Math.round(y * 1e4) / 1e4 : null), row = [r4(n), r4(e && e[1]), x.by, (e && e[2]) || '', r4(e && e[3])], o = v.r[x.k]; if (o && row.every((y, i) => y === o[i])) continue; /* (over PG_N rows a new one is refused, one that stands is still changed) */ v.r[x.k] = [...row, Math.round(Date.now() / 6e4), VER]; ch = 1; }
    if (ch) gsOk(key, v);
  }
}
/** GRADING. of(player's id, stat) → his number | 'x' no part in it | null not known; sc: the final score [away, home] | null; f: by the evening rows, for good. Whole games only; a period is graded by pgPage alone. */
function pgGot(sp, id, of, sc, f) { /* read the key; per row: a player's of(w, hmStat(sp, s)); 'g|mar' sc[1] − sc[0]; 'g|tot' sc[0] + sc[1]; t{id}|SX_FAMSC[sxFam(sp)] his side's score; x[7] = it; write where changed (v.f = 1 with f) */ }
/** One line in settleGame (after its INDIVIDUAL guard): the final box of a game the panel read. Row → 'x' where didNotPlay / played false / no statValues / sxSat; else sxValP(S, sp, { sv: sxSv(r.statValues), mins }); no row and boxWhole(rows): 'x'. */
function pgLand(sp, id, g, st) {}
/** Once a minute, off the draw, tab in front, no reading being made, only where HM.ver / HM.X / a write moved: games an hour past their start and not f: hmFin({ id }) then the evening rows (HM.B.get(sp).G.get(id), its day read after the day was over: hmIxS(hmIx(), sp).d[g.dy][0]), as dnCame has them — share one helper with dnCame, same answers.
 *  Three days after the start: folded into pg:sum (err = number − what it came to; the plain average's abs beside ours on the same rows; no result: "not graded"), the sums written before the game's key goes, sum.f checked so two tabs never fold one game twice. Over 2,000 rows or 0.25 MB (or storeRoom('pg')): the oldest over game first. */
function pgTurn(now = Date.now()) {}
/** 📈: exShut('pg', 'nolog …', table, 'Our numbers before the game'), after dnRecHtml(): sums + graded rows still held, a row a sport and stat (and period) from PG_SAY graded: how many, missed by (abs / n), runs high or low by (err / n), the average missed by; the smaller ones and those not graded said in one line. Nothing with none at ten. */
function pgHtml() {}
/* HOOKS: hmPjHtml (pgRow; pgRowB4 in play, pre and final), hmTbRow's final cell, sxPjStrip (words in a .nolog span; "before 24.6" where the long form doesn't fit; blank in play where it equals the number now), sxPjA's end ('old'), sxDraw ×3, settleGame, storeFam 'numbers before the game', storeTrimGen + storeRoom, recordHtml, visibilitychange / pagehide → pgPut(true), setInterval(pgTurn, 60000 + 29). */
