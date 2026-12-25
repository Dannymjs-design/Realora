p='real-predictor.user.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (s.count(a), a[:120])
    s=s.replace(a,b)
rep("e = s && s.kind === 'n' ? sxEst(sel, { stat: s.key, line: null, gm }, 1) : null; return e && numOk(e.v)","e = s && sxNbOk(sp, s) ? sxEst(sel, { stat: s.key, line: null, gm }, 1) : null; return e && numOk(e.v)")
open(p,'w',encoding='utf-8').write(s)
p='tests/_sx.js'; s=open(p,encoding='utf-8').read()
rep("""// own marks. The names of the two that the rest calls""","""// own marks. The names of the two that the rest calls""")
rep("""const HM = { hmHear: '() => {}', hmTrim: '() => 0',""","""const HM = { ownNum: '() => null' /* (NEXT: our own number for a player's stat, asked from the readings' side: with no main screen there are no rows for it) */, hmHear: '() => {}', hmTrim: '() => 0',""")
rep("""/** → { src, cut: the lines taken out, left:""","""// NEXT: the player estimate's own maths and tables are shared (the readings' side asks for our number too): they stand inside the explorer's engine between their own marks and are left in, with the few names of the two pages they call put back as nothing.
const N0 = '  /* ==== shared: the player estimate', N1 = '  /* ==== shared: the player estimate (end) */\\n', NEU = { sxGridPos: "() => ''", hmGames: '() => []', HM_AHEAD: '[]', hmB: '() => ({ va: new Map() })', hmTG: '() => []' };
const shared = eng => { const i = eng.indexOf(N0), j = eng.indexOf(N1); if (i < 0) return ''; if (j < i) throw new Error('the shared estimate was not found by its marks'); return eng.slice(i, j + N1.length); };
/** → { src, cut: the lines taken out, left:""")
rep("""const eng = src.slice(a0, a1 + A1.length), page = src.slice(b0, b1), names = new Set(h.names);
  for (const m of `${eng}\\n${page}`.matchAll""","""const eng = src.slice(a0, a1 + A1.length), page = src.slice(b0, b1), names = new Set(h.names), neu = shared(eng);
  for (const m of `${eng.replace(neu, () => '')}\\n${page}`.matchAll""")
rep("""const all = { ...OUT, ...(h.cut ? HM : {}) }, stub""","""const all = { ...OUT, ...(h.cut ? HM : {}), ...(neu ? NEU : {}) }, stub""")
rep("""const rest = src.slice(0, a0) + stub + src.slice(a1 + A1.length, b0) + src.slice(b1);""","""const rest = src.slice(0, a0) + stub + neu + src.slice(a1 + A1.length, b0) + src.slice(b1);""")
rep("""return { src: rest, cut: eng.split('\\n').length + page.split('\\n').length + h.cut, left };""","""return { src: rest, cut: eng.split('\\n').length + page.split('\\n').length + h.cut, left, neu };""")
open(p,'w',encoding='utf-8').write(s)
