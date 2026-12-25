# step 3, part 2: the side's stat page
import os; P=os.environ.get('WT','/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one')+'/real-predictor.user.js'
s=open(P,encoding='utf-8').read(); n0=len(s.encode())
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:160]); s=s.replace(a,b)
# 0. the helper: a side to win is said of one side or the other, or of neither (a draw is neither's)
i=s.index("""      const g = cur.game, sp = cur.sport, nm = namesOf(rl), us = tkOf(nm, hm ? 'h' : 'a'), k = s.key; let z = null;"""); j=s.index("""const c = ladPct(z); return numOk(c) ? c / 100 : null; };""",i)+len("""const c = ladPct(z); return numOk(c) ? c / 100 : null; };""")
s=s[:i]+"""      const g = cur.game, sp = cur.sport, nm = namesOf(rl), [us, th] = (hm ? ['h', 'a'] : ['a', 'h']).map(x => tkOf(nm, x)), k = s.key, pc = z => { if (!z || z.done) return z ? { won: 1, lost: 0, push: 0.5 }[z.done] ?? null : null; const c = ladPct(z); return numOk(c) ? c / 100 : null; }, tp = (market, pick, team = 'game') => pc(trackPick({ market, pick, team, counts: 'score', confidence: 50, reason: '' }, false, rl, g, cur.liveBox));
      if (k === 'win' || k === 'wrg' || (k === 'mar' && !L)) { const W = k === 'wrg' ? null : winNowCore0(rl.sxm ? { ...rl, pred: { ...rl.pred, winner: null } } : rl, g, cur.liveBox, sp), [u, t] = k === 'wrg' ? [us, th].map(x => tp(s.mk, x, x)) : W ? (hm ? [W.H, W.A] : [W.A, W.H]).map(pc) : []; return u == null ? null : u >= SX_E_LEAN ? u : t >= SX_E_LEAN ? 1 - t : 0.5; } // (who wins: a side only from 55 in 100 of its own; a draw is neither's)
      const of = lens === 'against' ? th : us; return k === 'tot' ? tp('Total', `Over ${L}`) : k === 'mar' ? tp('Spread', `${us} ${L > 0 ? '+' : ''}${L}`, us) : s.kind === 'bin' ? tp(s.mk, 'Yes', k === 'cs' ? us : 'game') : tp(`${of} Team Total`, `Over ${L}`, of); };"""+s[j:]
# 1. the two scores of a page keep the chances they came with
rep("""let M = null, w = null, fin = null, by = 'est'; try { M = hmMdl(g); }""","""let M = null, w = null, fin = null, pr = null, by = 'est'; try { M = hmMdl(g); }""")
rep("""if (M.now) { fin = two(M.tot, M.mar); const t = of('tot', 'game')""","""if (M.now) { fin = two(M.tot, M.mar); pr = M.p; const t = of('tot', 'game')""")
rep("""const L = C ? hmMdlNow(g, M) : null; if (L) fin = two(L.tot, L.mar); } }""","""const L = C ? hmMdlNow(g, M) : null; if (L) { fin = two(L.tot, L.mar); pr = L.p; } } }""")
rep("""w = mv(w, P.v); if (fin && P.live != null && !P.over) fin = mv(fin, P.live); } }""","""w = mv(w, P.v); const z = fin && P.live != null && !P.over ? mv(fin, P.live) : null; if (z && Math.abs(z[0] - fin[0]) + Math.abs(z[1] - fin[1]) > 0.02) { fin = z; pr = null; } } }""")
rep("""by: 'model' }); if (L) fin = two(L.tot, L.mar); } /* (soccer's own clock""","""by: 'model' }); if (L) { fin = two(L.tot, L.mar); pr = L.p; } } /* (soccer's own clock""")
rep("""return { g, h, scr, C, w, r, now, by, M };
  }""","""return { g, h, scr, C, w, r, now, by, M, pr };
  }""")
rep("""r: what each still has to come (null: not on), now, by, M } | null: no projection of it.""","""r: what each still has to come (null: not on), now, by, M, pr: the chances that go with it (sxTrk's p) } | null: no projection of it.""")
# 2. the page's whole game: the tracker's own chance where it has one
rep("""const u = us('for'), th = us('against'); if (u == null || th == null) return null; const m = u - th + r[0] - r[1];""","""const u = us('for'), th = us('against'); if (u == null || th == null) return null; const m = u - th + r[0] - r[1], ch = p => (whole && X.pr ? X.pr(h, s, lens, s.kind === 'spread' ? -line : line) : null) ?? p; /* (NEXT: the whole game's chance is the tiles' own; the sums here are a part's, and a game's the tracker has no number of) */""")
rep("""line == null ? null : a > line ? 1 : sxEPhi((v - line) / sd)); }
    if (s.key === 'tot')""","""line == null ? null : a > line ? 1 : ch(sxEPhi((v - line) / sd))); }
    if (s.key === 'tot')""")
rep("""line == null ? null : a > line ? 1 : sxEPhi((v - line) / sdT)); }""","""line == null ? null : a > line ? 1 : ch(sxEPhi((v - line) / sdT))); }""")
rep("""line == null ? null : sxEPhi((m - line) / sdM));
    if (/^(?:win|wrg)$/.test(s.key)) { if (s.key === 'wrg' && C.ot) return null; const z = pub({ by, v: m, v0: w[0] - w[1], win: 1, sd: sdM }, sxEPhi(m / sdM)); return z; }""","""line == null ? null : ch(sxEPhi((m - line) / sdM)));
    if (/^(?:win|wrg)$/.test(s.key)) return s.key === 'wrg' && C.ot ? null : pub({ by, v: m, v0: w[0] - w[1], win: 1, sd: sdM }, ch(sxEPhi(m / sdM)));""")
rep("""    if (p == null) return null; e = sxEstL(sel, { ...q, line: null }, 1); return pub({ by, v: +p.toFixed(3), yn: 1,""","""    if (p == null) return null; p = ch(p); e = sxEstL(sel, { ...q, line: null }, 1); return pub({ by, v: +p.toFixed(3), yn: 1,""")
rep("""lean: sxLnSd(p, z.yn || !numOk(z.v) ? null : z.v - line)""","""lean: sxLnSd(p, z.yn || !numOk(z.v) ? null : z.win ? z.v : z.v - line)""")
# 3. a side to win, the game on screen: in play the same answer as from anywhere else (sxEstSd), below
rep("""if (e && e.nx != null) M = { v: e.v0 ?? e.v, ...(e.live != null ? { live: e.live, f: e.f } : {}), src: e.by, nx: e.nx }; } } catch { M = null; } const lv = M && M.live != null && !M.over, v = M && !M.over ? +(lv ? M.live : M.v) : null; if (v != null) { const z = lv ? Math.sqrt(M.f != null ? Math.max(0.01, 1 - M.f) : sxEFr(m.sp)) : 1, p = 100 * sxEPhi(v / ((SX_ESD[m.sp] || 1) * z)); a = { k: lv ? 'live' : on ? 'old' : 'pre', v, by: M.src === 'model' ? 'model' : 'reading', win: 1, ...(M.nx ? { nx: M.nx } : {}), ...(on && !lv && M.nx != null ? { b4: 1 } : {}), ...(M.f != null ? { askT: [sel, { stat: 'mar', lens: 'game', part: m.part }] } : {}), lean: on && !lv ? '' : L(p), ...(lv ? { was: M.v } : {}) }; }""",
"""if (e && e.nx != null) M = { v: e.v, src: e.by, nx: e.nx }; } } catch { M = null; } if (M && !M.over) a = { k: on ? 'old' : 'pre', v: +M.v, by: M.src === 'model' ? 'model' : 'reading', win: 1, ...(M.nx ? { nx: M.nx } : {}), ...(on && M.nx != null ? { b4: 1 } : {}), lean: on ? '' : L(100 * sxEPhi(+M.v / (SX_ESD[m.sp] || 1))) };""")
# 4. a side's number away from its game is no longer worked out a second time here: sxEstSd has it (this: from before the game, and our own line's ground)
rep("""    let W = null; if (at) try { W = hmMdlNow(g, M); } catch { W = null; } const lv = W ? val(W) : null; if (numOk(lv)) { const r = z => Math.round(z * 10) / 10, dn = line == null ? null : r(r(lv) + (mar ? line : -line)), F = Math.max(0.05, 0.126 * (mar ? SX_ESD[sp] || 10 : TOTAL_SD[sp] || 15) * Math.sqrt(Math.max(0.01, 1 - W.f))) /* (hmPj's own: an arrow from 55 in 100, by how much of the game still swings) */; return { v: +lv.toFixed(3), live: +lv.toFixed(3), v0: +v.toFixed(3), lean: !dn || Math.abs(lv + (mar ? line : -line)) < F ? '' : dn > 0 ? 'o' : 'u', by: M.by, n: null, on: 1, f: W.f, s: SX_ESD[sp] || 1, nx: '' }; }
""","")
rep("""nx: 'vs LKP' ('' the game on screen, or one that is on), on: 1 (a game that is on: live, where it is on track to end, with v0, the number from before it, and f, the share played; none of those: v is from before it) } | null. Nothing is read. */""","""nx: 'vs LKP' ('' the game on screen, or one that is on), on: 1 (a game that is on: from before it; where it is on track to end is sxEstSd's) } | null. Nothing is read. */""")
rep("""/* (their game is on and isn't the one on screen: where the row has it on track to end — hmMdlNow —, and where that says nothing yet what it was projected to before the start, said so; it said "No projection · Open their game") */ ""","")
rep("""e.nx != null ? { ...e, k: e.live != null ? 'live' : e.on ? 'old' : 'pre', ...(e.live != null ? { was: e.v0, askT: [sel, q] } : e.on ? { b4: 1 } : {}) } : e.by""","""e.nx != null ? { ...e, k: e.on ? 'old' : 'pre', ...(e.on ? { b4: 1 } : {}) } : e.by""")
rep("""const K = M && M.A && (M.A.ask || M.A.askT), t = K && sxTonight(q.sel, qe), z = !K ? null : M.A.ask ? sxEstTn(K[0], K[1], t && t.s === 'on' ? t.v : null) : sxEst(K[0], K[1]);""","""const K = M && M.A && M.A.ask, t = K && sxTonight(q.sel, qe), z = K ? sxEstTn(K[0], K[1], t && t.s === 'on' ? t.v : null) : null;""")
open(P,'w',encoding='utf-8').write(s); print('bytes',len(s.encode())-n0)
