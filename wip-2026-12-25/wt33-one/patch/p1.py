# step 3, part 1: the helper beside sxProjOf, the main screen's rows
import os; P=os.environ.get('WT','/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one')+'/real-predictor.user.js'
s=open(P,encoding='utf-8').read(); n0=len(s.encode())
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:120]); s=s.replace(a,b)
# 1. the helper
rep("""  /** The panel's own projection of a player's or a team's stat → { v, live, rd, txt, over?, by? } | null. v: the newest reading's number for the whole game (or the part),
""","""  /* NEXT — a side's number in play is the tracker's, whichever game is open. The main screen's rows and a side's page had it for the game on screen; for any other they took the scoring models' bare step, the score and the clock alone: the NBA, 104-110 with 2:00 left, 223.6 beside the tile's 226.6. Both ask here now: the game on
   * screen as sxPjNow holds it, another lent to the panel's sums (bglLend) with its saved reading, or with what it was projected to in a reading's place, and the side boxes held of it. Every memory is lent (sxLend): nothing is read, kept or sent. */
  /** What those sums, and its players' numbers, take of a saved reading (hmRd). */
  const SX_TRKR = ['kind', 'at', 'names', 'label', 'live', 'frac', 'fracRaw', 'halfScore', 'xg0', 'reds', 'mk', 'px0'], sxTrkRec = (x, sp) => { const o = { sport: sp, pred: {} }; for (const k of SX_TRKR) if (x[k] != null) o[k] = x[k]; for (const k of ['projected_points', 'period_points', 'winner', 'player_props', 'player_projections']) o.pred[k] = x.pred[k]; return o; };
  /** A game in play as the tracker has it → { a, h: where each side is on track to end (the Projections tab's Final, the tiles' own number), by, p(hm, s, lens, L): the chance, as a tile says it, that this stat of the home side's (hm), or of the other's, ends over L (a spread: covers it), or comes in | null } | null: it has no number of it. at(f): f with that game in `cur`. */
  function sxTrk(rl, at, fin) {
    let F = null; try { F = at(fin); } catch { F = null; } if (!F || !F.more || !F.more.every(Number.isFinite)) return null; const M = new Map(), ask = (hm, s, lens, L) => {
      const g = cur.game, sp = cur.sport, nm = namesOf(rl), us = tkOf(nm, hm ? 'h' : 'a'), k = s.key; let z = null; if (k === 'win') { z = winNowCore0(rl.sxm ? { ...rl, pred: { ...rl.pred, winner: null } } : rl, g, cur.liveBox, sp); z = z && (hm ? z.H : z.A); }
      else { const t = k === 'tot' ? ['Total', `Over ${L}`] : k === 'mar' ? L ? ['Spread', `${us} ${L > 0 ? '+' : ''}${L}`, us] : ['To Win', us, us] : k === 'wrg' ? [s.mk, us, us] : s.kind === 'bin' ? [s.mk, 'Yes', k === 'cs' ? us : 0] : (of => [`${of} Team Total`, `Over ${L}`, of])(lens === 'against' ? tkOf(nm, hm ? 'a' : 'h') : us); z = trackPick({ market: t[0], pick: t[1], team: t[2] || 'game', counts: 'score', confidence: 50, reason: '' }, false, rl, g, cur.liveBox); }
      if (!z || z.done) return z ? { won: 1, lost: 0, push: 0.5 }[z.done] ?? null : null; const c = ladPct(z); return numOk(c) ? c / 100 : null; };
    return { a: F.have[0] + F.more[0], h: F.have[1] + F.more[1], by: rl.sxm ? 'model' : 'reading', p(hm, s, lens, L) { const k = [+!!hm, s.key, lens, L].join('|'); if (!M.has(k)) { let v = null; try { v = at(() => ask(hm, s, lens, L)); } catch { v = null; } M.set(k, v); } return M.get(k); } };
  }
  /** …the game on screen, kept while it stands; and another: rl its reading, or [away, home, the model's kept rates], what it was projected to; tb: its side boxes. */
  const sxTrkOn = sp => { const N = sxPjNow(sp); return !N || !N.live ? null : N.tk !== undefined ? N.tk : (N.tk = sxTrk(N.rl, f => sxPerLend(N, () => sxLend(sp, f)), () => (N.lv() || {}).fin)); };
  function sxTrkOf(sp, G, rl, tb) { if (Array.isArray(rl)) rl = { sxm: 1, sport: sp, kind: 'pre', at: 1, live: null, frac: 1, fracRaw: 1, names: { a: [G.awayTeam.key || 'A'], h: [G.homeTeam.key || 'H'] }, ...(rl[2] ? { mk: rl[2] } : {}), pred: { projected_points: { away: rl[0], home: rl[1] } } }; return sxTrk(rl, f => sxLend(sp, () => bglLend(`${sp}:${G.id}`, G, tb ? { gameBoxScore: { teamBoxScores: tb } } : null, {}, rl, f)), () => (projLive(rl) || {}).fin); }
  /** The panel's own projection of a player's or a team's stat → { v, live, rd, txt, over?, by? } | null. v: the newest reading's number for the whole game (or the part),
""")
# 2. the saved reading, as the tracker takes it
rep("""  /** The saved reading of a game, only what its players' projections are taken from (pnProj) → { sport, live, pred } | null. */""","""  /** The saved reading of a game: what its players' projections (pnProj) and the score's sums take of it (sxTrkRec) | null. */""")
rep("""r = { sport: g.sp, live: x.live, pred: { player_props: x.pred.player_props, player_projections: x.pred.player_projections } }; } catch { r = null; } if (hmRdM.size > 40)""","""r = sxTrkRec(x, g.sp); } catch { r = null; } if (hmRdM.size > 40)""")
# 3. what a game comes to: the one on screen, in play, from the tracker itself (no second rounding on the way); a model's kept rates go with its number
rep("""t = of('tot'), m = of('mar'); if (t && m) { const now = t.live != null && m.live != null; return { tot: now ? t.live : t.v, mar: now ? m.live : m.v, by: t.src === 'model' ? 'model' : 'reading', n: 0, ...(now ? { now: 1 } : {}) }; } }""",
"""K = sxTrkOn(sp), t = K ? null : of('tot'), m = K ? null : of('mar'); if (K) return { tot: K.a + K.h, mar: K.h - K.a, by: K.by, n: 0, now: 1, p: K.p }; if (t && m) return { tot: t.v, mar: m.v, by: t.src === 'model' ? 'model' : 'reading', n: 0 }; }""")
rep("""const ask = x => hmMdPre(sxLend(sp, () => flModel(sp, { x, ok: -1 }, { id: g.id, season: x.s, status: 'scheduled', awayTeamId: x.t[0], homeTeamId: x.t[1], awayTeam: { key: g.a.k }, homeTeam: { key: g.h.k } }))), own =""",
"""const ask = x => { const m = sxLend(sp, () => flModel(sp, { x, ok: -1 }, { id: g.id, season: x.s, status: 'scheduled', awayTeamId: x.t[0], homeTeamId: x.t[1], awayTeam: { key: g.a.k }, homeTeam: { key: g.h.k } })), p = hmMdPre(m); if (p) p.mk = mdlKeep(m, sp); return p; }, own =""")
rep("""...(p[2] > 0 ? { ot: p[2] } : {}) };""","""...(p[2] > 0 ? { ot: p[2] } : {}), ...(p.mk ? { mk: p.mk } : {}) };""")
# 4. the row's number in play
rep("""  /** (1.84.7) Where that is on track to end once the game is on: the score, and each side's points before it over what is left, by the panel's own scoring models' step in play (mdlHoops, mdlSoccer, mdlHockey, gridLive; no box: the score and the clock alone) → { tot, mar, was: what hmMdl has, f } | null. */""",
"""  /** (1.84.7) Where that is on track to end once the game is on → { tot, mar, was: what hmMdl has, f, p: sxTrk's } | null. The tracker's own number (NEXT, sxTrkOf); where it has none (a bare 0:00), the scoring models' step in play, from the score and the clock alone (mdlHoops, mdlSoccer, mdlHockey, gridLive). */""")
rep("""if (!C) return null; const k = `${sp}|${g.id}`, sig = [g.pn, g.per, g.mi, g.se, g.a.sc, g.h.sc, M.tot, M.mar].join('|'), was = hmMdlNM.get(k);""",
"""if (!C) return null; const rd = M.by === 'reading' ? hmRd(g) : null, X = hmLiveBox(g), B = X && X.tb && Date.now() - X.at < 2 * HM_BOX_GO ? X : null, k = `${sp}|${g.id}`, sig = [g.pn, g.per, g.mi, g.se, g.a.sc, g.h.sc, M.tot, M.mar, rd && rd.at, B && B.at].join('|'), was = hmMdlNM.get(k);""")
rep("""try { const brk = sp !== 'soccer' && BREAK_NAME.test(String(g.per || '')), ot = M.by === 'reading' ? (sp === 'nhl' ? 0.23 : 0) : M.ot || 0, mk = { v: MDL_V, a: (M.tot - M.mar - ot) / 2, h: (M.tot + M.mar - ot) / 2 }, G = { id: g.id, status:""",
"""try { const brk = sp !== 'soccer' && BREAK_NAME.test(String(g.per || '')), G = { id: g.id, sport: sp, status:""")
rep("""awayTeam: { key: g.a.k }, homeTeam: { key: g.h.k } };
      const m = sxLend(sp, () => (HOOPS.has(sp) ? mdlHoops(mk, G, sp)""","""awayTeam: { key: g.a.k }, homeTeam: { key: g.h.k } }, T = sxTrkOf(sp, G, rd || [(M.tot - M.mar) / 2, (M.tot + M.mar) / 2, M.mk], B && B.tb); if (T) v = { tot: T.a + T.h, mar: T.h - T.a, was: M, f: C.f, p: T.p };
      const ot = M.by === 'reading' ? (sp === 'nhl' ? 0.23 : 0) : M.ot || 0, mk = { v: MDL_V, a: (M.tot - M.mar - ot) / 2, h: (M.tot + M.mar - ot) / 2 }, m = v ? null : sxLend(sp, () => (HOOPS.has(sp) ? mdlHoops(mk, G, sp)""")
# 5. the side boxes the page's own reads bring, kept beside the players'
rep("""HM.X.set(g.id, { at: Date.now(), m, f, ...(sb ? { sb } : {}),""","""const tb = (j.gameBoxScore || {}).teamBoxScores; HM.X.set(g.id, { at: Date.now(), m, f, ...(sb ? { sb } : {}), ...(Array.isArray(tb) && tb.length ? { tb } : {}),""")
# 6. the row: the number now and its arrow, by the same sums whichever game is open
rep("""const mar = r.key === 'mar', W = beg ? hmMdlNow(g, M) : null; if (W) { const at = m => (mar ? (r.pid === g.h.id ? m.mar : -m.mar) : m.tot); return out(at(W), M.by, Math.max(0.05, 0.126 * (mar ? SX_ESD[r.sp] || 10 : TOTAL_SD[r.sp] || 15) * Math.sqrt(Math.max(0.01, 1 - W.f))), { now: 1, was: r1(at(M)), ...(!mar && L != null && g.a.sc + g.h.sc > L ? { past: 1 } : {}) }); } /* (1.84.7: on track for now; an arrow from 55 in 100, by how much of the game still swings) */""",
"""const mar = r.key === 'mar', hm = r.pid === g.h.id, at = m => (mar ? (hm ? m.mar : -m.mar) : m.tot), W = !beg ? null : M.now ? M : hmMdlNow(g, M); if (W) { const p = W.p && L != null ? W.p(hm, r.S, 'game', mar ? -L : L) : null; return out(at(W), M.by, p != null ? sxLnSd(p, at(W) - L) : Math.max(0.05, 0.126 * (mar ? SX_ESD[r.sp] || 10 : TOTAL_SD[r.sp] || 15) * Math.sqrt(Math.max(0.01, 1 - W.f))), { now: 1, ...(W === M ? {} : { was: r1(at(M)) }), ...(!mar && L != null && g.a.sc + g.h.sc > L ? { past: 1 } : {}) }); } /* (1.84.7: on track for now; NEXT: an arrow from 55 in 100 by the tracker's own chance, as the side's page has it) */""")
rep("""return out(mar ? (r.pid === g.h.id ? M.mar : -M.mar) : M.tot, M.by, (F || [1, 1])[mar ? 1 : 0], { ...(M.now ? { now: 1 } : {}), ...(M.tb""","""return out(at(M), M.by, (F || [1, 1])[mar ? 1 : 0], { ...(M.tb""")
open(P,'w',encoding='utf-8').write(s); print('bytes',len(s.encode())-n0)
