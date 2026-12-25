// 1.84.27 — a college margin's own width (1.84.25: how far apart the two sides were before the game, and how old the season is — marWho) is the same wherever that
// margin is priced: on the card, on the safer line made while the reading is made, in the check of its winner's chance; for the game on screen and for one read in the
// background (a games list), whose date was taken from the game on screen or not at all. The lead, Dec 25 2026: "the same state, the same number, wherever it stands".
//   node tests/v1845_same_width_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), J = JSON.stringify;
// every width asked for is written down with whose it was: { mu — how far apart before the game —, day }, or null for nobody's
let SEEN = src => src; { const M = '  function marSpreadK(sport, fLeft, ot = false, who = null, pre = false) {', T = '  function totSpreadK(sport, which, fLeft, ot = false, who = null, pre = false) {'; SEEN = src => (src.includes(M) && src.includes(T) ? src.replace(M, () => `  const WHOS = [];\n${M} WHOS.push(who);`).replace(T, () => `${T} if (which === 'team') WHOS.push(who);`) : src); }
const RealDate = Date, T0 = RealDate.parse('2026-12-02T20:00:00Z'); class StillDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } } global.Date = StillDate;
const A = 11, H = 22, TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' } }, HOOP = { ncaam: [2, 20, 70, 76], ncaaw: [4, 10, 62, 66] };
let gid = 5000; const rows = (n, s, f) => Array.from({ length: n }, (_, i) => { const [u, t] = f(i); return { g: gid++, s, sc: `${Math.max(u, t)}-${Math.min(u, t)}`, o: u > t ? 'W' : 'L', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1' }; }), gen = (a, b) => i => { const u = a + (i % 5) * 3, t = b + (i % 3) * 4; return u === t ? [u + 1, t] : [u, t]; };
const mkD = (sport, g) => { const [, , a, h] = HOOP[sport], S = { [A]: [...rows(30, 2026, gen(a, a - 4)), ...rows(15, 2027, gen(a, a - 4))], [H]: [...rows(30, 2026, gen(h, a - 6)), ...rows(15, 2027, gen(h, a - 6))] };
  const game = { id: 1, sport, season: 2027, seasonType: 'regularseason', status: g.period ? 'inprogress' : 'scheduled', dateTime: '2026-12-02T23:30:00Z', awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...g };
  return { game, live: !!g.period, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: S, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] }; };
const pk = (market, pick, team, confidence) => ({ market, pick, team, counts: 'score', confidence, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 });
/** a reading made by run()'s own steps; o.bg: in the background, another game (or none) on screen */
async function read(sport, g, pa, ph, o = {}) {
  const store = { settings: { apiKey: 'sk-ant-test', minConf: 60, saver: true, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } }, fav = ph >= pa ? 'HOM' : 'AWY', M = Math.abs(ph - pa);
  const claude = b => (JSON.stringify(b).includes('# THE READING (fixed)') ? { team_picks: [pk('Moneyline', fav, fav, 66), pk('Spread', `${fav} -${Math.floor(Math.max(1, M - 1)) + 0.5}`, fav, 55)], player_props: [] }
    : { summary: 's', winner: { team: fav === 'HOM' ? 'Homes' : 'Aways', win_probability: 66, projected_score: `AWY ${Math.round(pa)} - HOM ${Math.round(ph)}` }, projected_points: { away: pa, home: ph }, team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] });
  const S = load(['askClaude', 'wrappedFetch', 'cur', 'readingSteps', 'trackPick', 'marWho', 'marSpreadK', 'marginChance', 'fracLeftRaw', 'tableCheck', 'zOf', 'WHOS'], store, { src: SEEN(SRC), claude, fetch: async () => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); const d = mkD(sport, g);
  if (!o.bg) Object.assign(S.cur, { game: d.game, sport, key: `${sport}:1`, gameId: '1', watch: { sport, id: '1' } });
  await S.readingSteps({ target: { id: 1, sport }, kind: g.period ? 'live' : 'pre', game: d.game, data: d, predsThen: {}, opts: {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sport}:1`, readAt: T0, atHalf: false, bg: !!o.bg, label: 'AWY @ HOM' });
  const k = Object.keys(store).find(x => /^pred:/.test(x) && store[x] && store[x].pred); return { S, rec: store[k], game: d.game };
}
const alt = r => { const t = r.rec.pred.team_picks.find(x => x.market === 'Spread'); return { t, l: t.alt_pick || t.alt_line, c: +t.alt_confidence }; };
(async () => {
  for (const sport of ['ncaam', 'ncaaw']) { const [NP, PM, a0, h0] = HOOP[sport], R = a0 + h0, bad = [], ev = []; let n = 0;
    for (const f of [0.2, 0.5, 0.8]) for (const lead of [3, 18]) { const play = f * NP * PM, per = Math.min(NP, Math.floor(play / PM) + 1), T = R * f, pm = lead + (1 - f) * 4;
      const x = await read(sport, { period: per, periodName: ['1st', '2nd', '3rd', '4th'][per - 1], timeRemainingMinutes: Math.round(per * PM - play), timeRemainingSeconds: 0, awayTeamScore: Math.round((T - lead) / 2), homeTeamScore: Math.round((T + lead) / 2) }, +((R - pm) / 2).toFixed(1), +((R + pm) / 2).toFixed(1)), key = w => (w ? `${(+w.mu).toFixed(2)} apart, day ${Math.round(w.day)}` : 'nobody\'s'), all = [...new Set(x.S.WHOS.map(key))], own = key(x.S.marWho(x.rec, x.game, sport)); n += x.S.WHOS.length; ev.push(own); if (all.length !== 1 || all[0] !== own) bad.push([f, lead, own, all]); }
    check(`1 ${sport}: every width asked for while a reading in play is made (its picks' prices, the safer lines, the panel's own lines, the check of its winner) is the one its saved reading's cards will ask for`, n > 60 && !bad.length, bad.length ? bad : `${n} asked: ${J(ev.slice(0, 3))}`);
    { const g = {}, on = await read(sport, g, a0, h0), bg = await read(sport, g, a0, h0, { bg: true }), x = alt(on), y = alt(bg); check(`2 ${sport}: before the game, the same reading made in the background (a games list, no game on screen) has the same safer line as one made for the game on screen`, !!x.l && x.l === y.l && x.c === y.c, [[x.l, x.c], [y.l, y.c]]); }
    { const g = { period: NP / 2 + 1, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 45, dateTime: '2026-11-05T23:30:00Z' }, x = await read(sport, g, a0, h0), S = x.S, w = S.marWho(x.rec, x.game, sport), L = S.fracLeftRaw(x.game, sport), k = S.marSpreadK(sport, L, false, w) / S.marSpreadK(sport, L, false, null);
      const q0 = S.marginChance('h', a0, h0, sport, x.game), q = S.marginChance('h', a0, h0, sport, x.game, w); check(`3 ${sport}: the check of a winner's chance in play takes the same width (the projected lead over its spread, ${k.toFixed(3)} times what nobody's would be)`, Math.abs(S.zOf(q0) / S.zOf(q) - k) < 0.002 && Math.abs(k - 1) > 0.01, [q0, q, k]);
      const near = { ...x.rec.pred, projected_points: { away: 62, home: 70 }, winner: { team: 'HOM', win_probability: 55 } }, say = o => ((S.tableCheck(near, { sport, names: x.rec.names, game: x.game, live: true, ...o }).find(i => i.k === 'winner %') || {}).txt || ''), has = +(/gives about (\d+)%/.exec(say({ mk: x.rec.mk })) || [])[1], want = Math.round(100 * S.marginChance('h', 62, 70, sport, x.game, S.marWho({ ...x.rec, pred: near }, x.game, sport)));
      check(`4 ${sport}: …and says that figure`, Number.isFinite(has) && has === want && want !== Math.round(100 * S.marginChance('h', 62, 70, sport, x.game)), [say({ mk: x.rec.mk }), want, S.marginChance('h', 62, 70, sport, x.game)]); }
  }
  done();
})();
