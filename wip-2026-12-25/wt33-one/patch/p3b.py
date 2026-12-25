# step 3, part 4, continued: rows that don't cover the game go by how far the game has moved the whole
import os; P=os.environ.get('WT','/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one')+'/real-predictor.user.js'
s=open(P,encoding='utf-8').read(); n0=len(s.encode())
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:160]); s=s.replace(a,b)
rep("""K = { f: [0, 1].map(i => { let t = 0; for (const [y, v] of G || []) { const r = row(y, v, i); if (r == null) return null; t += r; } return t > 0 ? all[i] / t : null; }) }; glMemo.set(len, K);""",
"""K = { f: G || told ? [0, 1].map(i => { let t = 0; for (const [y, v] of G || []) { const r = row(y, v, i); if (r == null) return null; t += r; } return t > 0 ? all[i] / t : null; }) : moved }; glMemo.set(len, K);""")
rep("""    const row = (v2, w, i) => { // (a row's own points still to come""","""    const moved = [0, 1].map(i => { const u = Math.max(0, (i ? +p?.projected_points?.home : +p?.projected_points?.away) - (i ? B.h0 : B.a0)) * Math.max(0, 1 - C(eNow)) / Math.max(1e-6, 1 - C(eAt)); return u > 0.05 ? all[i] / u : null; }); // (how far the game has moved each side's rest from what the reading had for it: a row that isn't the reading's own, and rows that don't cover the game, go by it)
    const row = (v2, w, i) => { // (a row's own points still to come""")
rep("""      const s = Math.max(0, 1 - R.C(R.eNow)) / Math.max(1e-6, 1 - R.C(R.eAt)); r = R.rest(v, W, [+pp.away, +pp.home].map((x, i) => { const u = Math.max(0, x - had[i]) * s; return u > 0.05 ? R.all[i] / u : null; }));""","""      r = R.rest(v, W, R.moved);""")
rep("""const q = t.rowpts, pp = rec.pred.projected_points || {}, from = Math.max(R.eAt, w.s0)""","""const q = t.rowpts, from = Math.max(R.eAt, w.s0)""")
rep("""    return { eNow, eAt, C, fgE, on, all, row, rest, of };""","""    return { eNow, eAt, C, moved, rest, of, fgE };""")
rep("""where none do, each part's share of the rest by the clock, as soccer's)""","""where none do, each row moved as the game has moved the whole)""")
open(P,'w',encoding='utf-8').write(s); print('bytes',len(s.encode())-n0)
