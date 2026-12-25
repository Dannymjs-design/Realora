# step 3, part 4: the parts on the Projections tab (and their cards) add up to the Final
import os; P=os.environ.get('WT','/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one')+'/real-predictor.user.js'
s=open(P,encoding='utf-8').read(); n0=len(s.encode())
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:160]); s=s.replace(a,b)
# 1. partRows: what is left of the Final shared out by the rows, wherever the game stands
rep("""  function partRows(rec, B, game, p = rec?.pred) {""","""  function partRows(rec, B, game, p = rec?.pred, told = false) { // (told: as Claude has always been told of it — an earlier pick's line in an update)""")
i=s.index("""    // (1.79.0, review B-6) Where the game has moved the rest (liveBase's gl"""); j=s.index("""    const fgE = B.cs && B.cs.fg && !B.inOT ?""",i)
s=s[:i]+"""    // (NEXT, one rule: the Final stands, and what is still to come of it is shared out over the parts by the reading's own rows, each side's fitted to its rest — so the parts add up to the Final beside them and say what their cards say. Before, only where the game had moved the rest in college basketball or by
    //  football's clock: the NBA and the WNBA kept the rows as read beside a Final that had moved. Rows of one length that cover the rest of regulation, else those that together do (baseball's F5 and L4); where none do, each part's share of the rest by the clock, as soccer's)
    const on = !B.wE && sport !== 'soccer' && !over && (!told || !!B.gl || (!!B.gd && B.k < 1 - 1e-9));
"""+s[j:]
rep("""      if (!K) {
        const L = rows().filter(([, v]) => Math.round((v[1] - v[0]) * 1e4) === len && v[1] > eNow + 1e-6);
        const cov = L.reduce((t, [, v]) => t + v[1] - Math.max(eNow, v[0]), 0), sum = [0, 1].map(i => { let t = 0; for (const [y, v] of L) { const r = row(y, v, i); if (r == null) return null; t += r; } return t; });
        K = { f: Math.abs(cov - (1 - eNow)) < 1e-4 ? sum.map((t, i) => (t > 0 ? all[i] / t : null)) : [null, null] }; glMemo.set(len, K);
      }""","""      if (!K) {
        const Z = rows().filter(([, v]) => v[1] > eNow + 1e-6), l = v => v[1] - v[0], G = [Z.filter(([, v]) => Math.round(l(v) * 1e4) === len), ...(told ? [] : [Z.filter(([, v]) => !Z.some(([, u]) => l(u) > l(v) + 1e-6 && u[0] <= v[0] + 1e-6 && u[1] >= v[1] - 1e-6))])].find(L => Math.abs(L.reduce((t, [, v]) => t + v[1] - Math.max(eNow, v[0]), 0) - (1 - eNow)) < 1e-4);
        K = { f: [0, 1].map(i => { let t = 0; for (const [y, v] of G || []) { const r = row(y, v, i); if (r == null) return null; t += r; } return t > 0 ? all[i] / t : null; }) }; glMemo.set(len, K);
      }""")
rep("""const R = partRows(rec, B, game), W = [w.s0, w.s1]; let r = R.of(W);""","""const R = partRows(rec, B, game, rec.pred, bO.noNote), W = [w.s0, w.s1]; let r = R.of(W);""")
# 2. projLive's own parts
rep("""{ out = { state: 'next' }; if (nwOn) { try { const v = nwPart(s0, s1); out.proj = [x.away, x.home].map((r, i) => (num(r) == null ? null : v[i])); } catch { /* the reading's own number, as before */ } } else if (PR && (PR.on || B.mv || (s1 >= 1 - 1e-6 && (PR.fgE[0] || PR.fgE[1])))) { try { const v = PR.rest([x.away, x.home], w); if (PR.on || [x.away, x.home].some((r, i) => num(r) != null && Math.abs(v[i] - +r) >= 0.05)) { out.proj = [x.away, x.home].map((r, i) => (num(r) == null ? null : v[i])); if (!PR.on && B.mv) out.mv = 1; } } catch { /* the same */ } } } // (1.84.0: a move of the moment, the foul game to come — as the part's card has them)""",
"""{ out = { state: 'next' }; try { const v = left(x, w); out.proj = [x.away, x.home].map((r, i) => (num(r) == null ? null : v[i])); } catch { /* the reading's own number */ } }""")
i=s.index("""            const inside = eAt > s0 + 1e-6 && eAt < s1 - 1e-6, had = inside ?"""); j=s.index("""            out = { state: 'live', have: [B.a - Z[0], B.h - Z[1]], more,""",i)
s=s[:i]+"""            let v = [null, null]; try { v = left(x, w); } catch { /* as read */ } const more = [x.away, x.home].map((r, i) => (num(r) == null ? null : v[i])), fg = PR && s1 >= 1 - 1e-6 && (PR.fgE[0] || PR.fgE[1]);
"""+s[j:]
rep("""    const part = x => {
      if (parts.has(x)) return parts.get(x);""","""    /** What is still to come of a part, each side's (x: its row, w: its stretch): the walk's own goals in it in the NHL, soccer's share of the Final's rest by its goal curve, else the row's share of that rest (partRows — the foul game, a drive's worth and a power play in it, as the part's card has them). */
    const left = (x, w) => { if (nwOn) return nwPart(w[0], w[1]); if (PR) return PR.rest([x.away, x.home], w); const q = Math.max(0, C(w[1]) - C(Math.max(eNow, w[0]))) / Math.max(1e-6, 1 - C(eNow)); return [B.ra * q, B.rh * q]; };
    const part = x => {
      if (parts.has(x)) return parts.get(x);""")
# 3. the words of the tab
rep("""...(nwOn ? { nw: flS ? 2 : 1 } : {}) }; // (1.65.0 b: on: the dot beside a player on the floor now) (1.70.1 (n), N2a: nw — the NHL's parts are the walk's own, so they add up to the Final)""","""...(!final && (nwOn || (fresh && partTiling(p.period_points, sport))) ? { nw: flS ? 2 : 1 } : {}) }; // (1.65.0 b: on: the dot beside a player on the floor now) (nw: the parts add up to the Final — NEXT: in every sport, where the reading's rows cover the game)""")
rep("""return `<td title="${esc(`the reading: ${read} — from here, ${v.mv ? 'with what may be left of the drive being played now' : "its share of the Final's rest"}`)}">${esc(r1(v.proj[i]))}</td>`; // (1.70.1 (n), N2: the NHL's part to come by its own walk)""","""return `<td title="${esc(`the reading: ${read} — from here, its share of the Final's rest`)}">${esc(r1(v.proj[i]))}</td>`; // (1.70.1 (n), N2; NEXT: every sport's)""")
open(P,'w',encoding='utf-8').write(s); print('bytes',len(s.encode())-n0)
