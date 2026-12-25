// pre.js — the current script's own pre-game total, margin and home win chance for finished games, from results known before the start only
// (tools/replay/asof.js's leak rule: the sides' schedules, this season and last). No feed or box needed. The model's points and the price at
// the start are run3.js's own steps (scriptModel, mkRec, the kick-off state); checked against run3 on games both price.
//   WORK=… node pre.js <sport> <out.json> [--file=script] [--from=YYYY-MM-DD] [--to=YYYY-MM-DD] [--list=<json of {id:{t,a,h,as,hs,ss}}>]
'use strict';
const fs = require('fs'), path = require('path');
const T0 = Date.now(), TREE = '/tmp/claude-0/s/146292039528/scratchpad/r5/wt32-tier', REPL = process.env.REPL || TREE + '/tools/replay';
const [sport, outF] = process.argv.slice(2).filter(a => !a.startsWith('--')), A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const { load } = require(TREE + '/tests/_script.js'), { asOf } = require(REPL + '/asof'), { naivePrior } = require(REPL + '/naive');
const file = path.resolve(A.file || TREE + '/real-predictor.user.js'), src = fs.readFileSync(file, 'utf8'), VER = /@version\s+(\S+)/.exec(src)[1];
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']);
const S = load(['cur', 'liveBase', 'trackPick', 'flSlim', 'flModel', 'fracLeftRaw', 'mdlKeep', 'FL_SPORTS', 'saMem', 'isLive'], { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src, saver: true });
const AS = asOf(sport), CLK = { nba: [12, 0], wnba: [10, 0], ncaaw: [10, 0], ncaam: [20, 0], nhl: [20, 0], nfl: [15, 0], ncaaf: [15, 0], soccer: [0, 0] }[sport];
const list = JSON.parse(fs.readFileSync(A.list, 'utf8')), out = {}, why = {}, inc = k => { why[k] = (why[k] || 0) + 1; };
const etDay = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 10);
for (const [id, g] of Object.entries(list).sort((x, y) => (x[1].t < y[1].t ? -1 : 1))) {
  const at = Date.parse(g.t + ':00.000Z'), day = etDay(at); if ((A.from && day < A.from) || (A.to && day > A.to)) continue;
  if (day >= '2026-12-24') { inc('reserved'); continue; }
  const gm = { id: +id, at, a: g.a, h: g.h, s: g.ss }, dl = AS.games.get(String(id)), conf = dl ? dl.conf : g.conf || null;
  const st = { id: +id, sport, season: g.ss, dateTime: new Date(at).toISOString(), awayTeamId: g.a, homeTeamId: g.h, awayTeam: { id: g.a, key: g.ak || 'AWY', conference: g.ac || (dl && dl.aconf) || null }, homeTeam: { id: g.h, key: g.hk || 'HOM', conference: g.hc || (dl && dl.hconf) || null }, conference: conf, seasonType: g.ty };
  const rows = { a: AS.rows(g.a, gm), h: AS.rows(g.h, gm) }, G0 = { ...st, status: 'scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 1 };
  const d = { game: G0, teamIds: [g.a, g.h], flow: { sched: { [g.a]: AS.flRows(g.a, gm), [g.h]: AS.flRows(g.h, gm) } }, teamFeeds: [], extra: {} };
  if (HOOPS.has(sport)) d.teamFeeds = [g.a, g.h].map(t => { const v = AS.seasonAvg(t, gm); return v ? { statsInfo: { games: v.G, season: g.ss, stats: [{ label: 'ppg', value: v.ppg }, { label: 'oppg', value: v.oppg }] } } : null; });
  if (sport === 'soccer' && conf) d.extra.standings = { tables: { [conf]: { rows: AS.tableOf(conf, gm) } } };
  let m = null; try { const x = S.flSlim(d, sport); m = x ? S.flModel(sport, { x, ok: 1 }, G0) : null; } catch (e) { inc('throws ' + String(e.message).slice(0, 60)); }
  if (!m || !m.pre) { inc('no model'); continue; }
  const P = m.pre; let prior; if (sport === 'soccer') prior = { a: P.a, h: P.h }; else { const ot = P.final - (P.a + P.h); prior = { a: P.a + ot / 2, h: P.h + ot / 2 }; }
  const kA = st.awayTeam.key, kH = st.homeTeam.key, names = { a: [kA, kA], h: [kH, kH] };
  const rec = { sport, label: `${kA} @ ${kH}`, kind: 'pre', at: at - 3600000, ver: VER, om: { v: 1 }, names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: +prior.a.toFixed(2), home: +prior.h.toFixed(2) }, winner: { team: prior.h >= prior.a ? kH : kA, win_probability: 60 }, team_picks: [], player_props: [] } };
  try { const mk = S.mdlKeep(m, sport); if (mk) rec.mk = mk; } catch { /* none */ }
  const K = { ...st, status: 'inprogress', isClosed: false, period: 1, awayTeamScore: 0, homeTeamScore: 0, timeRemainingMinutes: CLK[0], timeRemainingSeconds: CLK[1], fracKnown: 1, kickoff: true };
  Object.assign(S.cur, { sport, key: `${sport}:${id}`, gameId: +id, game: K, gameAt: at, watch: { id: +id, sport }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: at, boxMom: { at, key: `${sport}:${id}`, where: null, rows: null } }); if (S.saMem) S.saMem.clear();
  const row = k => ({ market: 'Moneyline', pick: k, team: k, counts: 'score', confidence: 50, reason: '' }), pk = k => { try { const x = S.trackPick(row(k), false, rec, K, [], {}); return x && Number.isFinite(x.p) ? +x.p.toFixed(4) : null; } catch (e) { inc('price ' + String(e.message).slice(0, 50)); return null; } };
  const n = t => rows[t].filter(r => +r.s === +g.ss).length, nv = naivePrior(sport, { s: g.ss }, rows);
  out[id] = { t: g.t, T: +(prior.a + prior.h).toFixed(3), M: +(prior.h - prior.a).toFixed(3), Mm: P.margin != null ? +(+P.margin).toFixed(3) : null, pH: pk(kH), pA: pk(kA), ...(Number.isFinite(P.hw) ? { hw: +P.hw.toFixed(4), aw: +P.aw.toFixed(4), ...(Number.isFinite(P.dr) ? { dr: +P.dr.toFixed(4) } : {}) } : {}), n: [n('a'), n('h')], ...(nv ? { nT: +(nv.a + nv.h).toFixed(3), nM: +(nv.h - nv.a).toFixed(3) } : {}), fT: g.as + g.hs, fM: g.hs - g.as };
}
fs.writeFileSync(outF, JSON.stringify({ sport, version: VER, made: new Date().toISOString(), how: 'the script\'s own model (flSlim → flModel) on each side\'s results before the start; pH / pA the panel\'s price at the kick-off of a reading that says exactly that score', games: out }));
console.log(sport, VER, Object.keys(out).length, 'games', JSON.stringify(why), ((Date.now() - T0) / 1000).toFixed(1), 's');
