const path = require('path'), R = process.cwd(); const { World, run, clock } = require(path.join(R, 'tests/_hm_world')); const C = clock(Date.parse('2026-12-23T21:00:00Z'));
(async () => {
  const NM = ['hmReset', 'sxBlank', 'sxEst', 'hmTG', 'hmB', 'ownNum', 'hmStat', 'sxStatOf', 'sxStats', 'hmVals', 'hmGames', 'setUi(v) { ui = v; }'];
  const st = () => ({ display: 'none' }), b = { _h: '', scrollTop: 0, style: {}, clientHeight: 800, innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  for (const sp of ['nba', 'nhl', 'soccer', 'nfl', 'mlb']) {
    const W = World({ sports: { [sp]: { games: 3, sides: 12, per: 4, days: 40 } } }), S = await run(W, NM, { clock: C }); S.setUi({ head: { innerHTML: '', querySelector: () => null }, body: b, gl: { style: st() }, wbar: { style: st() }, sxBar: { style: st() }, sxIn: { value: '', blur() {} }, find: null }); S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmReset(S.view.sx.back); S.hmOpen(); S.hmPump(); await S.rest(60000);
    const g = W.sp[sp].G.find(x => x.day === '2026-12-23'), rows = W.rows(sp, W.sp[sp].G.find(x => x.st === 'final')); const L = new Map(); for (const r of rows) for (const q of r.statValues) L.set(`${r.position}|${q.label}`, 1);
    const out = {}; for (const p of g.a.players) { const rr = W.sp[sp].G.filter(x => x.st === 'final' && (x.a === g.a || x.h === g.a)).map(x => W.rows(sp, x).find(r => r.playerId === p.id)).find(Boolean); if (!rr) continue; for (const q of rr.statValues) { const o = S.ownNum(sp, p.id, q.label, String(g.id)); (out[q.label] ||= new Set()).add(o ? `${o.key}:${o.v.toFixed(2)}±${o.s} avg ${o.a && o.a.toFixed(2)} n${o.n} ${o.k}` : '-'); } }
    console.log(sp, S.calls ? S.calls.length : ''); for (const [k, v] of Object.entries(out)) console.log('   ', k.padEnd(8), [...v].slice(0, 2).join('  |  '));
  }
  process.exit(0);
})();
