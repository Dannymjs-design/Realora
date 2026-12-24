// 1.64.5 — what the replay of the helper browser's STO @ LSU file found (a signed-in tab, no key): Claude's own part picks priced from the
// reading's own rows (stampRowPts). Made-up numbers throughout.
'use strict';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const blk = async (what, fn) => { try { await fn(); } catch (e) { check(`${what} ran`, false, String(e && e.message || e)); } };
const S = load(['trackPick', 'cur', 'momentGame', 'stampRowPts', 'rowParts'], { settings: { minConf: 60 } });

const names = { a: ['AWY', 'Away Hawks'], h: ['HOM', 'Home Tigers'] };
const mk = () => ({ sport: 'ncaaw', names, live: null, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 50.2, home: 96.8 }, winner: { team: 'HOM', win_probability: 97 },
    period_points: [{ period: 'Q1', away: 11.6, home: 23.4 }, { period: 'Q2', away: 12.4, home: 25.2 }, { period: 'Q3', away: 13.0, home: 25.0 }, { period: 'Q4', away: 13.2, home: 23.2 }],
    team_picks: [
      { market: '1st Half Spread (own line)', pick: 'HOM -20.5', team: 'HOM', counts: 'score', confidence: 66 },
      { market: '2nd Half Total', pick: 'Over 70.5', team: 'game', counts: 'score', confidence: 62 },
      { market: 'Spread', pick: 'HOM -40.5', team: 'HOM', counts: 'score', confidence: 64 },
      { market: '1st Half Corners', pick: 'Over 4.5', team: 'game', counts: 'corners', confidence: 61 },
      { gen: 1, market: '1st Quarter HOM Team Total', pick: 'Over 19.5', team: 'HOM', counts: 'score', confidence: 70 }],
    player_props: [] } });
const g0 = { id: 9001, sport: 'ncaaw', season: 2027, status: 'scheduled', awayTeamId: 501, homeTeamId: 502, awayTeamScore: 0, homeTeamScore: 0 };
Object.assign(S.cur, { game: g0, sport: 'ncaaw', key: 'ncaaw:9001' });
const atOf = (rec, G) => pts => ({ track: t => S.trackPick(t, false, { ...rec, pred: { ...rec.pred, projected_points: pts } }, G, []) });

(async () => {
// ── D7: a pre-game reading's "1st Half Spread HOM -20.5" is priced from its own 1st-half rows (+24.6), not the whole game's margin by time ──
await blk('D7 pre-game', () => {
  const rec = mk(), G = S.momentGame(rec, g0), before = S.trackPick({ ...rec.pred.team_picks[0] }, false, rec, G, []);
  const n = S.stampRowPts(rec.pred, 'ncaaw', names, null, 1, atOf(rec, G));
  const [h1, h2, whole, corners, gen] = rec.pred.team_picks;
  check('stampRowPts: the 1st half\'s spread and the 2nd half\'s total are stamped (2), each with the projected score it was priced at', n === 2 && h1.rowp === 1 && h1.rowpts && h2.rowp === 1 && h2.rowpts, [n, h1.rowpts, h2.rowpts]);
  check('…never the whole game\'s line, a count that is not the score, or the panel\'s own line (it has its own)', !whole.rowp && !corners.rowp && !gen.rowpts, [whole.rowp, corners.rowp, gen.rowpts]);
  const after = S.trackPick(h1, false, rec, G, []);
  console.log(`   1st Half Spread HOM -20.5 at the tip: ${(before.p * 100).toFixed(1)}% by time → ${(after.p * 100).toFixed(1)}% from its rows`);
  check('…the tracker then prices it from the reading\'s own half (+24.6 against -20.5), well above the whole game\'s share by time (+23.3)', after && before && after.p > before.p + 0.03, [before && before.p, after && after.p]);
  check('…and its projected margin for the half is the rows\' (about 24.6)', after && after.nums && Math.abs(+after.nums.more - 24.6) < 0.8, after && after.nums);
  const rows = S.rowParts(rec.pred, 'ncaaw');
  check('rowParts: four quarters and the two halves made from them', rows.length === 6 && rows.some(z => z.kind === 'h' && z.k === 1 && Math.abs(z.a - 24) < 1e-9 && Math.abs(z.h - 48.6) < 1e-9), rows);
});
// ── D7: a live reading never stamps a part already begun ────────────────────────────────────────────────────────────────────────────
await blk('D7 live', () => {
  const rec = mk(); rec.live = { away: 6, home: 14, period: '2nd', pnum: 2, clock: '5:00' }; rec.frac = rec.fracRaw = 0.625; // (the share of the game left)
  const g = { ...g0, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 6, homeTeamScore: 14 };
  Object.assign(S.cur, { game: g });
  const n = S.stampRowPts(rec.pred, 'ncaaw', names, rec.live, 0.625, atOf(rec, g));
  const [h1, h2] = rec.pred.team_picks;
  check('in the 2nd quarter: the 1st half (begun) is left to the tracker as before; the 2nd half (not begun) is stamped', !h1.rowp && h2.rowp === 1 && n === 1, [n, h1.rowp, h2.rowp]);
  Object.assign(S.cur, { game: g0 });
});
// ── a reading with no rows stamps nothing ───────────────────────────────────────────────────────────────────────────────────────────
await blk('D7 no rows', () => {
  const rec = mk(); rec.pred.period_points = [];
  check('no rows: nothing stamped', S.stampRowPts(rec.pred, 'ncaaw', names, null, 1, atOf(rec, S.momentGame(rec, g0))) === 0 && !rec.pred.team_picks[0].rowp);
});

// ── D2, D6, B1: an in-play reading's briefing never counts tonight's own game as a past one; Real's "0 (#1)" placeholders left out ──────
await blk('D2/D6/B1 briefing', async () => {
  const A = 31, H = 32, GID = 7001, SP = 'ncaaw', t0 = Date.now(), iso = ms => new Date(ms).toISOString(), day = iso(t0).slice(0, 10);
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), team = (id, key) => ({ id, key, name: key });
  const game = { id: GID, sport: SP, season: 2027, seasonType: 'regularseason', status: 'inprogress', dateTime: iso(t0 - 20 * 60000), day, awayTeamId: A, homeTeamId: H, awayTeam: team(A, 'AWY'), homeTeam: team(H, 'HOM'), period: 1, periodName: '1st', timeRemainingMinutes: 4, timeRemainingSeconds: 10, awayTeamScore: 5, homeTeamScore: 16 };
  const player = { id: 7, teamId: H, firstName: 'Jordan', lastName: 'Testa', displayName: 'Jordan Testa', position: 'G', seasonAverages: { minutes: 30 } };
  const row = (gid, st, dy, min, pts) => ({ gameId: gid, gameStatus: st, day: dy, dateTime: dy + 'T17:00:00Z', teamId: H, homeTeamId: H, awayTeamId: 500 + (gid % 50), started: 0, played: true, minutes: min, gameResultLabel: st === 'final' ? 'W' : undefined, statValues: sv({ min, pts, reb: 4, ast: 3 }) });
  const logRows = [{ ...row(GID, 'inprogress', day, 5, 3), awayTeamId: A }];
  for (let k = 1; k <= 10; k++) logRows.push(row(GID - k, 'final', iso(t0 - k * 3 * 864e5).slice(0, 10), 32, 20));
  let ROUTE = null;
  const body = p => {
    if (p === `/games/${GID}/sport/${SP}/light`) return { game };
    if (p === `/games/${GID}/sport/${SP}/players`) return { players: [player, { id: 8, teamId: A, firstName: 'Casey', lastName: 'Morrow', position: 'G', seasonAverages: { minutes: 25 } }] };
    if (p === `/players/7/sport/${SP}/seasonfeed`) return { playerBoxScores: logRows, statsInfo: { stats: [{ label: 'pts', value: '21.4', rank: 16 }, { label: '+/-', value: '0.0', rank: 1 }, { label: 'ts%', value: '.0', rank: 1 }] } };
    if (p === `/teams/${H}/sport/${SP}/seasonfeed`) return { diffData: { data: [{ title: '', data: [{ value: 45, displayValue: '+45', primaryLabel: '@', subLabel: 'XYZ', path: '/AAAAAAAAAA' }, { value: 11, displayValue: '+11', primaryLabel: 'vs', subLabel: 'AWY', path: ROUTE }] }] }, statsInfo: { games: 12, season: 2027, stats: [{ label: 'ppg', value: '101.8', rank: 1 }] } };
    if (p === `/teams/${H}/sport/${SP}`) return { team: team(H, 'HOM') };
    if (p === `/teams/${A}/sport/${SP}`) return { team: team(A, 'AWY') };
    if (p === `/teams/sport/${SP}/compare`) return { comparisonStats: [{ stat: 'ppg', displayLabel: 'Points per game' }, { stat: 'ofgp', displayLabel: 'Field goal % allowed' }, { stat: 'fan', displayLabel: 'Fantasy points' }], firstTeamCompareStats: [{ stat: 'ppg', value: 57.9, rank: 307 }, { stat: 'ofgp', value: '.0', rank: 1 }, { stat: 'fan', value: '0.0', rank: 1 }], secondTeamCompareStats: [{ stat: 'ppg', value: 101.8, rank: 1 }, { stat: 'ofgp', value: '.0', rank: 1 }, { stat: 'fan', value: '0', rank: 1 }] };
    return {};
  };
  const fetch = async url => { const u = new URL(url), b = body(u.pathname); return { status: 200, ok: true, headers: { get: () => null }, json: async () => b, text: async () => JSON.stringify(b) }; };
  const R = load(['collect', 'brief', 'wrappedFetch', 'realGamePath', 'ownHitRates', 'logsTable'], { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 60000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
  ROUTE = R.realGamePath(`${SP}:${GID}`);
  await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const d = await R.collect(GID, SP, () => {});
  const b = R.brief(d), txt = typeof b === 'string' ? b : String(b?.text || ''), keyBlock = txt.split('# KEY PLAYERS')[1] || '';
  check('D2: KEY PLAYERS never lists tonight\'s game, in play, as one of his last games', keyBlock && !new RegExp(`${day} vs`).test(keyBlock), (keyBlock.match(/^\d{4}-\d\d-\d\d.*$/m) || [''])[0]);
  const mrt = (txt.match(/^Jordan Testa \(HOM\): last 3 .*$/m) || [''])[0];
  check('D2: MINUTES & ROLE TREND: his last 3 are his last 3 finished games (32 each), not tonight\'s 5 minutes', /last 3 32\.0/.test(mrt), mrt);
  const lt = R.logsTable(d);
  check('D2: the picks step\'s LAST GAMES starts at his last finished game, not tonight\'s 5 minutes', !/min 5\//.test(lt), String(lt).slice(0, 120));
  const pred = { player_props: [{ player: 'Jordan Testa', market: 'Points', line: '14.5', pick: 'over' }] };
  R.ownHitRates(pred, d);
  check('D2: a hit rate counts his finished games only ("10/10", not "9/10" off tonight\'s 3 points)', pred.player_props[0].hit_rate === '10/10', pred.player_props[0].hit_rate);
  const diff = (txt.match(/^HOM recent point differentials: .*$/m) || [''])[0];
  check('D6: recent point differentials leave out tonight\'s margin so far', diff && !/AWY/.test(diff), diff);
  check('B1: TEAM STRENGTH leaves out a row Real keeps as 0 (#1) for both, keeps a real one', !/Field goal % allowed|Fantasy points/.test(txt) && /Points per game: AWY 57\.9/.test(txt), (txt.match(/^(Field goal % allowed|Fantasy points|Points per game).*$/gm) || []).join(' | '));
  const seasonL = (keyBlock.split('## Jordan Testa')[1] || '').split('\n').find(l => /^season: /.test(l)) || '';
  check('B1: his season line leaves out "+/- 0.0 (#1)" and "ts% .0 (#1)"', seasonL && !/ts% \.0|\+\/- 0\.0/.test(seasonL) && /pts 21\.4/.test(seasonL), seasonL);
  check('B2: a game whose box marks no starter is not tagged "(bench)"', !/\(bench\)/.test(keyBlock), (keyBlock.match(/^.*\(bench\).*$/m) || [''])[0]);
});

// ── D4: a reading in percentages keeps its sub-1% chances ───────────────────────────────────────────────────────────────────────────────
await blk('D4 fixPercents', () => {
  const R = load(['fixPercents'], {});
  const p = R.fixPercents({ winner: { team: 'HOM', win_probability: 99.9 }, market_reads: [{ market: 'Overtime', team: 'game', probability: 0.1 }, { market: 'Game decided by 5 or fewer', team: 'game', probability: 0.2 }] });
  check('D4: a reading in percentages (win 99.9) keeps Overtime 0.1% and 0.2% (not 10%, 20%)', p.market_reads[0].probability === 0.1 && p.market_reads[1].probability === 0.2, p.market_reads.map(x => x.probability).join(', '));
  const q = R.fixPercents({ winner: { team: 'HOM', win_probability: 0.97 }, market_reads: [{ market: 'Overtime', probability: 0.06 }, { market: 'HOM to lead at the half', probability: 0.9 }] });
  check('D4: …a reading in decimals throughout is still read as decimals (0.06 → 6%)', q.market_reads[0].probability === 6 && q.market_reads[1].probability === 90, q.market_reads.map(x => x.probability).join(', '));
});

// ── D3: "Moneyline & Total (own line)" · "HOM & Under 157.5" is followed as its two legs ───────────────────────────────────────────────
await blk('D3 combo own line', () => {
  const T = load(['trackPick', 'cur'], { settings: { minConf: 60 } });
  const NM = { a: ['AWY', 'Away', 'Hawks'], h: ['HOM', 'Home', 'Tigers'] };
  const g = { id: 7002, sport: 'ncaaw', season: 2027, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 22, homeTeamScore: 53, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Hawks' }, homeTeam: { key: 'HOM', name: 'Tigers' }, dateTime: new Date(Date.now() - 4500e3).toISOString() };
  const rec = { sport: 'ncaaw', label: 'AWY @ HOM', kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names: NM, pred: { projected_points: { away: 46, home: 93 }, team_picks: [], player_props: [] } };
  const tp = t => { Object.assign(T.cur, { game: g, sport: 'ncaaw', key: `ncaaw:${g.id}`, livePeriods: null, liveBox: [], liveTeamBox: [], liveInjuries: [], liveStats: null }); return T.trackPick({ confidence: 95, reason: '', team: 'HOM', counts: 'score', ...t }, false, rec, g, []); };
  const a = tp({ market: 'Moneyline & Total', pick: 'HOM & Under 157.5' }), b = tp({ market: 'Moneyline & Total (own line)', pick: 'HOM & Under 157.5' });
  check('D3: with "(own line)" in its market it is priced as its two legs, the same as without', !!a && !!b && /to win/.test(b.txt || '') && Math.abs(b.p - a.p) < 1e-9, b && b.txt);
});

// ── D8: a missed prop's range said in round numbers ─────────────────────────────────────────────────────────────────────────────────────
await blk('D8 autopsy range', () => {
  const R = load(['autopsyOf'], {});
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const stats = { playerBoxScores: [{ playerId: 7, player: { id: 7, firstName: 'Jordan', lastName: 'Testa', displayName: 'Jordan Testa' }, teamId: 32, statValues: sv({ min: 28, pts: 3, fg: '1/9' }) }], gameBoxScore: { periods: [] }, stats: {} };
  const t = { player: 'Jordan Testa', market: 'Points', line: '14.5', pick: 'over', projection: 10.5, range_low: 5.4996098, range_high: 15.5003901 };
  const a = R.autopsyOf(t, { sport: 'ncaaw', pred: { player_projections: [] } }, stats, { awayTeamScore: 30, homeTeamScore: 79, period: 4 }, 'ncaaw');
  const txt = a ? a.tags.map(x => x.txt).join(' · ') : String(a);
  check('D8: "outside his range (5.5–15.5)", never 5.4996098–15.5003901', !!a && /range \(5\.5–15\.5\)/.test(txt) && !/\d\.\d{3,}/.test(txt), txt);
});

// ── D1: a carried part prop never takes the newer reading's whole-game projection (nor the reverse) ─────────────────────────────────────
await blk('D1 carry proj', () => {
  const src = fs.readFileSync(SRC, 'utf8'), a = src.indexOf('        const famOf = mk => PROP_STATS'), b = src.indexOf('        const at0 = (row, isProp) => { try {', a);
  if (a < 0 || b < 0) throw new Error('run()\'s carry block not found');
  const C = load(['samePl', 'ownProj', 'PROP_STATS', 'countsOf', 'teamOf', 'sideIn', 'teamStatAlts', ...(/function partMk\(/.test(src) ? ['partMk'] : []), 'PART_MARKET', 'cur'], { settings: { minConf: 60 } });
  const NM = { a: ['AWY', 'Away Hawks'], h: ['HOM', 'Home Tigers'] };
  const mkP = (P1, recNow) => new Function('S', 'P1', 'sport', 'names', 'recNow', `const { samePl, ownProj, PROP_STATS, countsOf, teamOf, sideIn, teamStatAlts, PART_MARKET, partMk } = S; /* (1.82.0: partMk) */ const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);\n${src.slice(a, b)}\n return proj;`)(C, P1, 'ncaaw', NM, recNow);
  const live = { away: 30, home: 60, period: '3rd', pnum: 3, clock: '6:00' };
  const P1 = { projected_points: { away: 48, home: 92 }, team_picks: [], player_props: [], player_projections: [{ player: 'Jordan Testa', team: 'HOM', stats: [{ stat: 'MIN', value: 31 }, { stat: 'PTS', value: 17.2, low: 12, high: 22 }] }] };
  const rn = { sport: 'ncaaw', pred: P1, frac: 0.35, fracRaw: 0.35, names: NM, live };
  const got = mkP(P1, rn)({ player: 'Jordan Testa', market: '3rd Quarter Points', line: '4.5', pick: 'over', projection: 5.5 }, true);
  check('D1: a carried "3rd Quarter Points" row is not handed the whole-game 17.2', !(got && Math.abs(+got.projection - 17.2) < 0.01), got);
  const P2 = { ...P1, player_props: [{ player: 'Jordan Testa', market: '4th Quarter Points', line: '2.5', pick: 'over', projection: 3, range_low: 1, range_high: 6 }] };
  const g2 = mkP(P2, { ...rn, pred: P2 })({ player: 'Jordan Testa', market: 'Points', line: '14.5', pick: 'over', projection: 17 }, true);
  check('D1: …nor a carried whole-game "Points" row the 4th quarter\'s 3', !(g2 && +g2.projection === 3), g2);
  const P3 = { ...P1, player_props: [{ player: 'Jordan Testa', market: '3rd Quarter Points', line: '4.5', pick: 'over', projection: 5.1, range_low: 2, range_high: 9 }] };
  const g3 = mkP(P3, { ...rn, pred: P3 })({ player: 'Jordan Testa', market: '3rd Quarter Points (own line)', line: '4.5', pick: 'over', projection: 5.5 }, true);
  check('D1: …a part row takes the newer reading\'s own number for that same part (5.1)', g3 && +g3.projection === 5.1, g3);
});
done();
})();
