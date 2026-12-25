p='real-predictor.user.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (s.count(a), a[:120])
    s=s.replace(a,b)
A="""    try { return sxEst(hmSel(sp, pid), { stat: key, line, gm }, 1); } catch { return null; }
  }
"""
B=A+"""  /** (NEXT) The door for the readings' side, which names nothing else of the explorer's or of this screen: our own number for a player's stat before a game (gm: its id) — what the pages show, from the box rows the panel holds, nothing asked of Real — → { key: the explorer's stat, v, s: how far it swings, n: games, k: what it stands off the average by (ownWhy), a: the season's plain average } | null: no rows held, no such count, too few games. stat: the explorer's key, or Real's own label. */
  function ownNum(sp, pid, stat, gm) {
    try { const sel = hmSel(sp, String(pid)), r = hmStat(sp, stat) ? { stat } : sxStatOf(sp, 'p', stat, { pos: sel.pos }), s = r && (r.part || 'full') === 'full' && r.line == null && !r.flip && !r.np && !r.cw ? hmStat(sp, r.stat) : null, e = s && s.kind === 'n' ? sxEst(sel, { stat: s.key, line: null, gm }, 1) : null; return e && numOk(e.v) ? { key: s.key, v: e.v, s: e.s, n: e.n, k: ownWhy(e), a: ownAvg(sel, s) } : null; } catch { return null; }
  }
  /** Why a number stands where it does, as a short code: sxVrWhy's own ('out' a teammate, 'late' the last games' minutes, 'st' starts or not, 'opp', 'mar' the stronger side, 'ts' the time of the season, 'home'), 'few' games behind it, 'last' season's among them, '' nothing to say. */
  const ownWhy = e => (e.wy && e.wy.k) || (e.by !== 'est' ? '' : e.lg || (e.n < 10 && !e.nl) ? 'few' : e.nl ? 'last' : '');
  /** The plain average of the same games the estimate stands on (this season's, the part's own) → number | null. */
  const ownAvg = (sel, s, lens = null, part = 'full', cw = null, mn = 0) => { const D = sxEData(sel, { mn }, s, lens, part, cw); return D && D.all.length ? sxEAv(D.all.map(x => x.v)) : null; };
"""
rep(A,B)
open(p,'w',encoding='utf-8').write(s)
