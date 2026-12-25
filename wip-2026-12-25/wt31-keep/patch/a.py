import io,sys
p='real-predictor.user.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (s.count(a), a[:120])
    s=s.replace(a,b)
# 1. the neutral block's marks: not a line of it moves
rep("  const SX_EK = {\n", "  /* ==== shared: the player estimate — its own maths and tables, asked by the explorer, the main screen and the readings' side alike (ownNum). It reads nothing, writes nothing, names no price; tests/_sx.js leaves it in where it takes the explorer out. */\n  const SX_EK = {\n")
rep("  /* …and what it reads in the panel: the box rows the main screen holds (hmB), Real's injury notes in its lists, and tonight's game */\n", "  /* ==== shared: the player estimate (end) */\n  /* …and what it reads in the panel: the box rows the main screen holds (hmB), Real's injury notes in its lists, and tonight's game */\n")
# 2. the reason's own short code beside its words
rep(" : ''].filter(Boolean); return { t, l: [k === 'opp' ? '' : t, ...L].filter(Boolean).join(', '), up: up ? 1 : 0 };", "XX") if False else None
rep("return { t, l: [k === 'opp' ? '' : t, ...L].filter(Boolean).join(', '), up: up ? 1 : 0 };", "return { t, l: [k === 'opp' ? '' : t, ...L].filter(Boolean).join(', '), up: up ? 1 : 0, k };")
rep("up: d > 0 ? 1 : 0 }))(sxTsW(sp, ts.z, u, d > 0))", "up: d > 0 ? 1 : 0, k: 'ts' }))(sxTsW(sp, ts.z, u, d > 0))")
open(p,'w',encoding='utf-8').write(s)
