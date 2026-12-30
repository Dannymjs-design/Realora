/* 1.93.0 (item 4) — no number, line, lean or word that was there moves by a digit for the new ones: every stat of the pages of six sides and players, whole game and first part, beside the same script with the new answer cut out (RP_OLD=<another copy>: beside that one too). A page that had "No projection" is the only one that says something else. */
const fs = require('fs'), V = require('./_v271'), { G, T, world, answers, strip, words, side, man, done, SRC } = V;
const CUTS = [["{ const z = sxLdA(m, sel, q, a, T, on); if (z) a = z; }", ''], ['ld = (!e || e.v == null) && sxLdAsk(sel, ent.card);', 'ld = false;']], cut = s => CUTS.reduce((t, [a, b]) => { if (t.split(a).length !== 2) throw new Error(`not once: ${a}`); return t.replace(a, () => b); }, s);
(async () => {
  const OLD = [['the same script without it', (() => { try { return cut(SRC); } catch (e) { return null; } })()], ...(process.env.RP_OLD ? [['the older copy', fs.readFileSync(process.env.RP_OLD, 'utf8')]] : [])];
  await T('0 the new answer is asked in one place, and the reads for it in one', () => [!!OLD[0][1], OLD[0][1] ? 'yes' : 'no']); if (!OLD[0][1]) return done();
  const PAGES = [['an NBA side', side('nba'), {}], ['an NBA player', man('nba', 'G'), {}], ['a men\'s college side', side('ncaam'), { f: answers('ncaam') }], ['a men\'s college player', man('ncaam', 'F'), {}], ['a hockey side', side('nhl'), {}], ['an NFL passer', man('nfl', 'QB'), {}], ['a soccer side', side('soccer'), {}]];
  const seen = async (src, sel, o) => { const w = await world({ ...o, src, names: ['sxStats'] }), out = []; for (const l of sel.k === 't' ? ['for', 'against', 'game'] : [null]) for (const s of w.S.sxStats(sel.sp, sel.k === 't' ? 't' : 'p', l, sel.pos || '')) for (const part of ['full', (s.parts || [])[0]].filter(Boolean)) { let r = await w.open(sel, { stat: s.key, ...(l ? { lens: l } : {}), part }); for (let i = 0; i < 20 && r.m.hold; i++) r = await w.settle(); out.push([`${l || ''}.${s.key}/${part}`, r.m.A, { line: r.m.line, ours: r.m.ours, side: r.m.side, proj: r.m.proj, tiles: words(r.part('kp')) }, words(strip(r))]); } return out; };
  for (const [name, sel, o] of PAGES) {
    const now = await seen(SRC, sel, o); for (const [was, src] of OLD) { const b = await seen(src, sel, o), bad = []; let same = 0, more = 0;
      now.forEach(([k, a, m, t], i) => { const [k0, a0, m0, t0] = b[i] || []; if (k !== k0) return bad.push([k, k0]); if (a && a.ld) { more++; if (a0 && a0.v != null) bad.push([k, a.v, a0.v]); if (JSON.stringify({ ...m, proj: 0 }) !== JSON.stringify({ ...m0, proj: 0 })) bad.push([k, m, m0]); return; } same++; if (JSON.stringify([a, m, t]) !== JSON.stringify([a0, m0, t0])) bad.push([k, a, a0, t, t0]); });
      await T(`${name}, beside ${was}: ${same} pages to the letter as they were, ${more} that had none say one now`, () => [same + more === b.length && !bad.length && same > 0, [bad.length, bad.slice(0, 3)]]); }
  }
  done();
})();
