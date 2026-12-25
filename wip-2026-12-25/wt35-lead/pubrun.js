'use strict';
// Every public game at its three breaks, priced through a script's OWN functions (tests/_script.js): liveBase for where it is on track to end,
// trackPick for the winner, a ladder of spreads and one of totals. The reading is one that says the script's own pre-game points (pub_nba.json:
// hoopsModel as of the start, each side with half of the overtime's points, as tools/replay does).
//   node pubrun.js <script> <pub.json> <out.json> --seasons=2024[,2025…] [--from= --to=] [--margin: the model's own margin, home edge in it]
process.env.TZ = 'UTC';
const fs = require('fs'), crypto = require('crypto'), { load } = require((process.env.REPO || '/tmp/claude-0/s/146292039528/scratchpad/r5/wt35-lead') + '/tests/_script.js');
const [file, inF, outF] = process.argv.slice(2), A = Object.fromEntries(process.argv.slice(5).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const src = fs.readFileSync(file, 'utf8'), S = load(['cur', 'liveBase', 'trackPick', 'mdlHoops'], { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src, saver: true });
const WN = /wnba/.test(inF), sport = WN ? 'wnba' : 'nba', PM = WN ? 10 : 12, seas = new Set(String(A.seasons).split(',').map(Number)), ord = ['', '1st', '2nd', '3rd', '4th'];
const R = JSON.parse(fs.readFileSync(inF)).filter(r => seas.has(r.s) && (!A.from || r.day >= A.from) && (!A.to || r.day <= A.to)), out = [];
const MAR = Array.from({ length: 15 }, (_, i) => -20.5 + 3 * i), sg = v => (v > 0 ? `+${v}` : `${v}`);
for (const r of R) {
  const T0 = r.a + r.h, sd = WN ? 11 : 12, OT = WN ? 18 : 22, ot = (Math.exp(-(r.mg * r.mg) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI))) * OT, m = 'margin' in A ? r.mg : r.h - r.a;
  const pp = { away: +((T0 - m + ot) / 2).toFixed(2), home: +((T0 + m + ot) / 2).toFixed(2) }, iso = new Date(r.t).toISOString();
  const rec = { sport, kind: 'pre', at: r.t - 3.6e6, ver: '1.84.52', om: { v: 1 }, names: { a: ['AWY', 'Away'], h: ['HOM', 'Home'] }, tb: 85, frac: 1, fracRaw: 1, mk: { v: 1, s: 'h', a: r.a, h: r.h }, pred: { projected_points: pp, winner: { team: m >= 0 ? 'HOM' : 'AWY', win_probability: 60 }, team_picks: [], player_props: [] } };
  const row = { id: r.id, day: r.day, s: r.s, F: [r.fa, r.fh], ot: r.ot, pp: [pp.away, pp.home], b: [] };
  for (let q = 1; q <= 3; q++) {
    const a = r.qa.slice(0, q).reduce((x, y) => x + y, 0), h = r.qh.slice(0, q).reduce((x, y) => x + y, 0);
    const G = { id: +r.id, status: 'inprogress', isClosed: false, season: r.s, seasonType: 'regularseason', dateTime: iso, period: q + 1, periodName: `${ord[q + 1]} Quarter`, timeRemainingMinutes: PM, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'AWY', name: 'Away' }, homeTeam: { id: 2, key: 'HOM', name: 'Home' }, awayTeamScore: a, homeTeamScore: h };
    Object.assign(S.cur, { sport, key: `${sport}:${r.id}`, gameId: r.id, game: G, gameAt: Date.now(), watch: { id: r.id, sport }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: Date.now() });
    const B = S.liveBase(rec, G, {}), tp = t => { const x = S.trackPick({ counts: 'score', confidence: 50, reason: '', ...t }, false, rec, G, [], {}); return x && Number.isFinite(x.p) ? x : null; }; if (!B) throw new Error('no liveBase ' + r.id);
    const w = tp({ market: 'Moneyline', pick: 'HOM', team: 'HOM' }), sp = tp({ market: 'Spread', pick: 'HOM -0.5', team: 'HOM' }), md = S.mdlHoops(rec.mk, G, sport), Lt = Math.floor(pp.away + pp.home) + 0.5;
    row.b.push({ sc: [a, h], M: +(h + B.rh - a - B.ra).toFixed(4), T: +(a + h + B.ra + B.rh).toFixed(4), Mt: +(+sp.nums.have + +sp.nums.more).toFixed(4), sM: +(+sp.nums.spread.s).toFixed(3), w: +w.p.toFixed(5), mM: +(md.h - md.a).toFixed(4), mT: +md.final.toFixed(4),
      sp: MAR.map(L => +tp({ market: 'Spread', pick: `HOM ${sg(-L)}`, team: 'HOM' }).p.toFixed(4)), to: [-18, -12, -6, 0, 6, 12, 18].map(d => [Lt + d, +tp({ market: 'Total', pick: `Over ${Lt + d}`, team: 'game' }).p.toFixed(4)]) });
  }
  out.push(row);
}
fs.writeFileSync(outF, JSON.stringify({ file, md5: crypto.createHash('md5').update(src).digest('hex'), sport, seasons: [...seas], margin: 'margin' in A, MAR, games: out })); console.log(`${out.length} games priced by ${crypto.createHash('md5').update(src).digest('hex')} -> ${outF}`);
