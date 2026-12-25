# step 3, the list's own fixes: what still came from two rules
import os; P=os.environ.get('WT','/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one')+'/real-predictor.user.js'
s=open(P,encoding='utf-8').read(); n0=len(s.encode())
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:160]); s=s.replace(a,b)
# (a) an NHL side's own total, level in the 3rd: its share of the goal the game still holds, as the Projections tab has it
i=s.index("      let flr = 0; if (!playOn && !team && !win && !regOnly && !settled && !inOT) { flr = nhlLvlFloor(sport, game, a, h, rest); rest += flr; } /*"); j=s.index("\n",i)
s=s[:i]+"""      let flr = 0; if (!playOn && !win && !regOnly && !settled && !inOT && !(team && o.noNote)) { flr = nhlLvlFloor(sport, game, a, h, wra + wrh); if (team) flr = nhlFloorSplit(flr, wra, wrh)[+(team === 'h')]; rest += flr; } // (the NHL level in the 3rd: nhlLvlFloor, the game's and — NEXT, as on the Projections tab — a side's share of it; only "on track for" and "expected ~N more" move, held by the tickers, `kp`: its price is otMix's, untouched. A whole chance of a level end overshot with 10–20 min left, so the floor alone)"""+s[j:]
# (b) the games list's row: baseball level from the 9th on by the game its totals read
rep("""    let B = null;
    try { const f = () => liveBase({ ...rec, sport: rec.sport || g.sport }, gm, { stop: et => et }); B = lv.here""","""    let B = null, X = null;
    try { const f = () => { const r = { ...rec, sport: rec.sport || g.sport }, b = liveBase(r, gm, { stop: et => et }); X = b && !b.otNext ? xiGame(r, gm, b, false) : null; return b; }; B = lv.here""")
rep("""? { a: B.a + B.ra + fs[0], h: B.h + B.rh + fs[1], sc: [B.a, B.h] } : null;""","""? { a: B.a + (X ? X.ea : B.ra + fs[0]), h: B.h + (X ? X.eh : B.rh + fs[1]), sc: [B.a, B.h] } : null; // (X, NEXT: baseball level from the 9th on, as the Projections tab's Final)""")
# (c) who wins a part still to come: on track now, as its margin is
rep("""      let M = null; try { M = cut ? null : sxProjOf(sel, { stat: 'mar', lens: 'game', part: m.part });""","""      const on2 = on || !!(T && T.s === 'next'); let M = null; try { M = cut ? null : sxProjOf(sel, { stat: 'mar', lens: 'game', part: m.part });""")
rep("""if (M && !M.over) a = { k: on ? 'old' : 'pre', v: +M.v, by: M.src === 'model' ? 'model' : 'reading', win: 1, ...(M.nx ? { nx: M.nx } : {}), ...(on && M.nx != null ? { b4: 1 } : {}), lean: on ? '' :""","""if (M && !M.over) a = { k: on2 ? 'old' : 'pre', v: +M.v, by: M.src === 'model' ? 'model' : 'reading', win: 1, ...(M.nx ? { nx: M.nx } : {}), ...(on2 && M.nx != null ? { b4: 1 } : {}), lean: on2 ? '' :""")
open(P,'w',encoding='utf-8').write(s); print('bytes',len(s.encode())-n0)
