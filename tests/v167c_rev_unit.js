// 1.67.0 (c)'s review — a check for each finding fixed, each failing on the build before the fix (RP_FILE=<that copy> runs it against it):
//   c1 shooting "far off" by its standard error at the usual rate, a card's shots by the Poisson tail at the expected count (shlHtml, shvHtml)
//   c2 a "3-Point …" / "Three Point …" card is a threes card (shvHtml)
//   c3 at a break the part that just ended is done — marked, never "so far"; with Real's period already moved on, the next part is not under way (bqHtml)
//   c4 a reading made in a break after Real moved its period on is a reading before that part (bqProj)
//   c5 foul trouble at a break says no floor or bench, and leaves out a player ruled out or hurt (ftrHtml)
//   c6 foul trouble when Real's on-court stamps are out of step: the line stays, without the floor words (ftrHtml)
//   c7 the bonus and clutch time: every /light read marks its period (lgsSee), and Real's clutch flag only while the score and period are that read's (lgsOf)
//   c8 a key player's usual shots leave tonight's game and any game not final out (svKeep)
//   c9 the rest badge on the Live board's prop cards too (lbRowHtml)
//   node tests/v167c_rev_unit.js
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── the made-up game (v167c_unit.js's): AWY @ HOM, NBA, as Real's /light and the store send it ──
const GID = 24901, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = '2026-12-17T01:00:00.000Z';
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 5, homeTimeoutsLeft: 5, numTimeoutsTotal: 7, display: { primary: `${mm}:${ss}`, secondary: String(per), isClutchTime: false }, ...x });
const STAMP = Date.parse('2026-12-17T02:10:00.000Z');
const sv = (min, pf, fg, t3, ft, pts) => [{ type: 8, label: 'min', value: min }, { label: 'pts', value: pts }, { label: 'reb', value: 3 }, { label: 'ast', value: 2 }, { label: 'fg', value: fg }, { label: '3fg', value: t3 }, { label: 'fts', value: ft }, { label: 'to', value: 1 }, { label: 'pf', value: pf }];
const row = (id, tid, nm, secs, on, pf, st, fg = '3/7', t3 = '1/3', ft = '1/2', pts = 8, sport = 'nba') => ({ id: 9000 + id, sport, season: 2027, playerId: id, teamId: tid, position: 'G', started: st ? 1 : 0, minutes: Math.floor(secs / 60), seconds: secs % 60,
  onCourtAt: new Date(on ? STAMP : STAMP - 400000).toISOString(), gameStatus: 'inprogress', dateTime: DT, didNotPlay: false, statValues: sv(Math.round(secs / 60), pf, fg, t3, ft, pts),
  player: { id, sport, teamId: tid, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1], displayName: `${nm[0]}. ${nm.split(' ')[1]}` }, team: { id: tid, key: tid === H ? 'HOM' : 'AWY' } });
const HOM_P = [[1, 'Kai Starr'], [2, 'Lou Moss'], [3, 'Ari Reyes'], [4, 'Bo Lund'], [5, 'Cy Hart'], [6, 'Dex Vale'], [7, 'Eli Cole'], [8, 'Fin Ross']];
const AWY_P = [[11, 'Ike Knox'], [12, 'Jon Webb'], [13, 'Kit Lam'], [14, 'Lev Ng'], [15, 'Max Ott'], [16, 'Ned Pratt'], [17, 'Oz Quin'], [18, 'Pat Rudd']];
// 2nd quarter: HOM's starter 1 (Starr) with 3 fouls on the floor, 2 (Moss) with 5 on the bench — `onIdx`: who is stamped on the floor for HOM
const boxQ2 = (onIdx = [0, 2, 3, 4, 5], x = {}) => [...HOM_P.map((p, i) => row(p[0], H, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, onIdx.includes(i), [3, 5, 1, 0, 2, 1, 4, 0][i], i < 5, i === 0 ? (x.fg1 || '2/9') : '3/7', i === 0 ? (x.t31 || '0/4') : '1/3', i === 0 ? (x.ft1 || '1/2') : '1/2', i === 0 ? 5 : 8)),
  ...AWY_P.map((p, i) => row(p[0], A, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, [0, 1, 2, 3, 4].includes(i), [2, 1, 1, 0, 1, 1, 0, 1][i], i < 5))];
const PERIODS = (...q) => q.map((s, i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: s ? s[0] : null, homeTeamScore: s ? s[1] : null }));
const TEAMBOX = (aw, hm) => [{ teamId: A, sport: 'nba', statValues: Object.entries(aw).map(([label, value]) => ({ label, value })), team: { id: A, key: 'AWY' } }, { teamId: H, sport: 'nba', statValues: Object.entries(hm).map(([label, value]) => ({ label, value })), team: { id: H, key: 'HOM' } }];
const PP = (player, market, pick, line, c = 70) => ({ player, market, pick, line, confidence: c, projection: line + 2, range_low: line - 8, range_high: line + 8, reason: 'r' });
const rec0 = (x = {}) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 60, projected_score: 'AWY 112 - HOM 116' }, projected_points: { away: 112, home: 116 },
    team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62, reason: 'r', against: 'a' }],
    player_props: [PP('Kai Starr', 'Points', 'over', 21.5), PP('Kai Starr', '3-Point Field Goals Made', 'over', 2.5), PP('Kai Starr', 'Three Point Field Goals', 'over', 2.5), PP('Kai Starr', '3 Point FG Made', 'over', 2.5), PP('Kai Starr', 'Made Threes', 'over', 2.5), PP('Kai Starr', 'Field Goals Made', 'over', 7.5)], player_projections: [], poll_picks: [],
    period_points: [{ period: 'Q1', away: 28, home: 29 }, { period: 'Q2', away: 29, home: 29 }, { period: 'Q3', away: 28.4, home: 28.5 }, { period: 'Q4', away: 27.6, home: 28.4 }], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'lgsOf', 'lgsHtml', 'lgsSee', 'lgsMem', 'ftrHtml', 'bqHtml', 'bqProj', 'shlHtml', 'shvHtml', 'svKeep', 'rstKeep', 'rstTagHtml', 'restNights', 'floorOf', 'tagBets', 'lbRowHtml', 'poisCdf'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const setGame = (g, x = {}) => { Object.assign(S.cur, { sport: g.sport || 'nba', key: `${g.sport || 'nba'}:${GID}`, gameId: GID, watch: { sport: g.sport || 'nba', id: GID }, game: g, gameAt: Date.now(), liveBox: boxQ2(), livePeriods: PERIODS([25, 26], [20, 21], null, null), liveTeamBox: TEAMBOX({ fg: '15/39', '3fg': '3/14', fts: '6/9' }, { fg: '16/36', '3fg': '4/11', fts: '2/4' }), liveInjuries: [], boxAt: Date.now(), phase: 'done', ...x }); };
const preds = (pre, half = null) => { S.cur.preds = { pre, live: null, half, live2: null }; S.cur.data = half || pre; };

// ── c1: "far off" by the standard error (shooting) and by the Poisson tail (a card's shots) ──
{
  const sh = { [String(A)]: [460, 1000, 360, 1000, 770, 1000, 10], [String(H)]: [460, 1000, 360, 1000, 770, 1000, 10] }; // (each side's usual: FG 46%, 3P 36%, FT 77%)
  const rec = rec0({ sh }); preds(rec);
  setGame(game(2, 3, 0, 40, 47), { liveTeamBox: TEAMBOX({ fg: '8/20', '3fg': '2/8', fts: '6/8' }, { fg: '9/20', '3fg': '3/8', fts: '6/8' }) });
  T('c1. a side shooting its exact usual at 20 FG / 8 3P tries (FG 8/20 against 46%, 3P 2/8 against 36% — inside one standard error): no line', () => { const h = S.shlHtml(rec, S.cur.game, 'nba', NM); return [h === '', txt(h)]; });
  setGame(game(2, 3, 0, 40, 47), { liveTeamBox: TEAMBOX({ fg: '22/66', '3fg': '2/20', fts: '6/8' }, { fg: '30/66', '3fg': '7/20', fts: '6/8' }) });
  // (1.70.13 (R): the side's pace / luck tag stands before its figures — 66 tries in 21 minutes, 22 made —; none on an older copy: tests/v17013r_unit.js)
  T('(guard) …a miss of 2 standard errors and more is said: "AWY FG 22/66 (33%) usual 46% ▼ · 3P 2/20 (10%) usual 36% ▼", HOM (inside) not', () => { const h = txt(S.shlHtml(rec, S.cur.game, 'nba', NM)); return [/^Shooting against its usual: AWY (?:Fast · Cold )?FG 22\/66 \(33%\) usual 46% ▼ · 3P 2\/20 \(10%\) usual 36% ▼$/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveTeamBox: TEAMBOX({ fg: '9/20', '3fg': '2/7', fts: '6/8' }, { fg: '9/20', '3fg': '3/8', fts: '6/8' }) });
  T('(guard) …the fewest tries kept: 7 threes say nothing', () => { const h = S.shlHtml(rec, S.cur.game, 'nba', NM); return [h === '', txt(h)]; });
  // a card's shots: 16 minutes played; his usual a minute set so that 3.0 FGA are expected by now
  const rc = rec0({ sv: { 1: [0.1875, 0.0625, 0.0625, 8] } }); S.tagBets(rc.pred, rc.names, 'nba'); preds(rc);
  setGame(game(2, 3, 0, 40, 47), { liveBox: boxQ2(undefined, { fg1: '1/2', t31: '0/1', ft1: '0/1' }) });
  T('c1. a card\'s shots: FGA 2 at 3.0 expected is no ▼ (P(X ≤ 2) is 42% for a player shooting his exact usual)', () => { const h = S.shvHtml(rc.pred.player_props[0], rc); return [/FGA 2<\/span> \(usual ~3\.0 by 16 min\)/.test(h) && !/▼|▲/.test(h) && !/class="under"/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveBox: boxQ2(undefined, { fg1: '0/0', t31: '0/0', ft1: '0/0' }) });
  T('(guard) …FGA 0 at 3.0 expected is ▼ (5%)', () => { const h = S.shvHtml(rc.pred.player_props[0], rc); return [/class="under">FGA 0<\/span> \(usual ~3\.0 by 16 min\) ▼/.test(h), h]; });
  const rc2 = rec0({ sv: { 1: [0.5625, 0.0625, 0.0625, 8] } }); S.tagBets(rc2.pred, rc2.names, 'nba'); preds(rc2);
  setGame(game(2, 3, 0, 40, 47), { liveBox: boxQ2(undefined, { fg1: '5/12', t31: '0/1', ft1: '0/1' }) });
  T('c1. …FGA 12 at 9.0 expected is no ▲ (P(X ≥ 12) is 20%)', () => { const h = S.shvHtml(rc2.pred.player_props[0], rc2); return [/FGA 12<\/span> \(usual ~9\.0 by 16 min\)/.test(h) && !/▲|▼/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveBox: boxQ2(undefined, { fg1: '7/16', t31: '0/1', ft1: '0/1' }) });
  T('(guard) …FGA 16 at 9.0 expected is ▲ (2%)', () => { const h = S.shvHtml(rc2.pred.player_props[0], rc2); return [/class="over">FGA 16<\/span> \(usual ~9\.0 by 16 min\) ▲/.test(h), h]; });
}

// ── c2: a "3-Point …" card is a threes card ──
{
  const log = Array.from({ length: 8 }, (_, i) => ({ gameId: 800 + i, dateTime: new Date(Date.parse(DT) - (i + 1) * 864e5).toISOString(), played: true, didNotPlay: false, gameStatus: 'closed', statValues: sv(32, 2, '8/18', '3/8', '4/5', 23) }));
  const svk = S.svKeep({ game: { id: GID }, key: [{ id: 1, teamId: H }], feeds: [{ playerBoxScores: log }] }, 'nba');
  const rec = rec0({ sv: svk }); S.tagBets(rec.pred, rec.names, 'nba'); preds(rec);
  setGame(game(2, 3, 0, 40, 47));
  for (const [i, m] of [[1, '3-Point Field Goals Made'], [2, 'Three Point Field Goals'], [3, '3 Point FG Made']]) T(`c2. a "${m}" card shows the 3PA alone: "shots tonight: 3PA 4 (usual ~4.0 by 16 min)"`, () => { const h = txt(S.shvHtml(rec.pred.player_props[i], rec)); return [/^shots tonight: 3PA 4 \(usual ~4\.0 by 16 min\)$/.test(h), h]; });
  T('(guard) …"Made Threes" the same, "Points" all three, "Field Goals Made" the FGA alone', () => { const h4 = txt(S.shvHtml(rec.pred.player_props[4], rec)), h0 = txt(S.shvHtml(rec.pred.player_props[0], rec)), h5 = txt(S.shvHtml(rec.pred.player_props[5], rec));
    return [/^shots tonight: 3PA 4 \(usual ~4\.0 by 16 min\)$/.test(h4) && /^shots tonight: FGA 9 .* · 3PA 4 .* · FTA 2 /.test(h0) && /^shots tonight: FGA 9 \(usual ~9\.0 by 16 min\)$/.test(h5), { h4, h0, h5 }]; });
}

// ── c3 / c4: the parts at a break, and a reading made in one ──
{
  const pre = rec0(); preds(pre);
  setGame(game(2, 0, 0, 47, 56, { periodName: 'Half' }), { livePeriods: PERIODS([25, 26], [22, 30], null, null) });
  T('c3. NBA halftime ("2 · Half · 0:00"): the 2nd quarter is over — "Q2 52 (58.0) ▼", never "so far"', () => { const h = txt(S.bqHtml(S.cur.game, 'nba')); return [/^By quarter \(the reading's in brackets\): Q1 51 \(57\.0\) ▼ · Q2 52 \(58\.0\) ▼ · Q3 \(56\.9\) · Q4 \(56\.0\)$/.test(h), h]; });
  setGame(game(1, 0, 0, 30, 26, { periodName: 'End 1st' }), { livePeriods: PERIODS(null, null, null, null) });
  T('c3. …"End 1st" with Real\'s row not filled yet: the quarter from the score, over ("Q1 56 (57.0)", no "so far")', () => { const h = txt(S.bqHtml(S.cur.game, 'nba')); return [/^By quarter \(the reading's in brackets\): Q1 56 \(57\.0\) · Q2 \(58\.0\)/.test(h) && !/so far/.test(h), h]; });
  const cpre = rec0({ sport: 'ncaam', pred: { ...rec0().pred, period_points: [{ period: 'H1', away: 35, home: 36 }, { period: 'H2', away: 37, home: 37 }] } }); preds(cpre);
  const C = (per, mm, a, h, x = {}) => ({ ...game(per, mm, 0, a, h, x), sport: 'ncaam' });
  setGame(C(1, 0, 30, 33, { periodName: 'Half' }), { livePeriods: PERIODS([30, 33], null) });
  T('c3. men\'s college at "1 · Half": "H1 63 (71.0) ▼", never "so far"', () => { const h = txt(S.bqHtml(S.cur.game, 'ncaam')); return [/^By half \(the reading's in brackets\): H1 63 \(71\.0\) ▼ · H2 \(74\.0\)$/.test(h), h]; });
  setGame(C(2, 20, 30, 33, { periodName: 'Half' }), { livePeriods: PERIODS([30, 33], null) });
  T('c3. …at "2 · Half · 20:00" (Real moved its period on in the break): the 2nd half is not under way — no "H2 0 so far"', () => { const h = txt(S.bqHtml(S.cur.game, 'ncaam')); return [/^By half \(the reading's in brackets\): H1 63 \(71\.0\) ▼ · H2 \(74\.0\)$/.test(h), h]; });
  const half = rec0({ sport: 'ncaam', at: Date.now() - 1800e3, kind: 'half', live: { away: 30, home: 33, period: 'Half', pnum: 2, clock: '20:00' }, frac: 0.5, fracRaw: 0.5, pred: { ...rec0().pred, period_points: [{ period: 'H2', away: 29, home: 30 }] } });
  preds(cpre, half);
  setGame(C(2, 15, 38, 38), { livePeriods: PERIODS([30, 33], null) });
  T('c4. a halftime look made at "2 · Half · 20:00" answers for the 2nd half: "H2 13 so far (59.0)", not the pre-game\'s (74.0)', () => { const h = txt(S.bqHtml(S.cur.game, 'ncaam')); return [/^By half \(the reading's in brackets\): H1 63 \(71\.0\) ▼ · H2 13 so far \(59\.0\)$/.test(h), h]; });
  const half2 = { ...half, live: { away: 30, home: 33, period: 'Half', pnum: 2, clock: '0:00' }, fracRaw: 0.5 };
  preds(rec0(), { ...half2, sport: 'nba', pred: { ...half2.pred, period_points: [{ period: 'Q2', away: 40, home: 40 }, { period: 'Q3', away: 29, home: 30 }] } });
  setGame(game(3, 6, 0, 62, 65), { livePeriods: PERIODS([25, 26], [22, 30], null, null) });
  T('(guard) c4. …an NBA halftime look ("2 · Half · 0:00") is after the 2nd quarter: Q2 keeps the pre-game\'s (58.0), Q3 is the look\'s (59.0)', () => { const h = txt(S.bqHtml(S.cur.game, 'nba')); return [/Q2 52 \(58\.0\) ▼ · Q3 24 so far \(59\.0\)/.test(h), h]; });
}

// ── c5 / c6: foul trouble at a break, a player ruled out or hurt, and Real's stamps out of step ──
{
  const rec = rec0(); preds(rec);
  setGame(game(2, 0, 0, 40, 47, { periodName: 'Half' }));
  T('c5. at the half: "L. Moss 5 fouls, one from out" with no floor or bench (nobody is on the floor in a break)', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [/L\. Moss 5 fouls, one from out/.test(h) && !/on the (floor|bench)/.test(h), h]; });
  setGame(game(1, 0, 0, 20, 24, { periodName: 'End 1st' }), { liveBox: boxQ2([1, 2, 3, 4, 5]).map(b => (b.playerId === 1 ? { ...b, statValues: sv(10, 2, '2/9', '0/4', '1/2', 5) } : b)) });
  T('c5. …at "End 1st": "K. Starr 2 fouls in the 1st quarter" with no floor or bench', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [/K\. Starr 2 fouls in the 1st quarter/.test(h) && !/on the (floor|bench)/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveInjuries: [{ player: { id: 1, firstName: 'Kai', lastName: 'Starr', teamId: H }, status: 'Out', boxScoreLabel: 'Out (ankle)' }] });
  T('c5. a starter Real\'s injury list has out is left out (he sits hurt, not for fouls); L. Moss stays', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [!/Starr/.test(h) && /L\. Moss 5 fouls, one from out, on the bench/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveInjuries: [{ player: { id: 1, firstName: 'Kai', lastName: 'Starr', teamId: H }, status: 'Returned' }] });
  T('(guard) …one hurt and back stays', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [/K\. Starr 3 fouls in the 1st half, on the floor/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveBox: boxQ2().map(b => (b.playerId === 2 ? { ...b, didNotPlay: true, played: false, statValues: [], injuryStatus: 'Out' } : b)) });
  T('(guard) c5. …a player Real\'s box has ruled out is left out (his row carries no fouls)', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [!/Moss/.test(h), h]; });
  const skew = boxQ2([0, 1, 2, 3, 4, 5, 6]); // (HOM: 7 stamped on the floor — floorOf says nothing of this box)
  setGame(game(2, 3, 0, 40, 47), { liveBox: skew });
  T('c6. Real\'s stamps out of step (floorOf null): the foul trouble stays, without the floor words', () => { const F = S.floorOf ? S.floorOf(skew) : 'n/a', h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [F === null && /^Foul trouble — HOM : L\. Moss 5 fouls, one from out · K\. Starr 3 fouls in the 1st half$/.test(h), { F: F === null ? null : 'a floor', h }]; });
  setGame(game(2, 3, 0, 40, 47), { liveBox: skew, boxAt: Date.now() - 200000 });
  T('(guard) …an old box still says nothing', () => { const h = S.ftrHtml(rec, S.cur.game, 'nba', NM); return [h === '', h]; });
  setGame(game(2, 3, 0, 40, 47), { liveBox: skew.map(b => ({ ...b, gameStatus: 'closed' })) });
  T('(guard) …nor a final box', () => { const h = S.ftrHtml(rec, S.cur.game, 'nba', NM); return [h === '', h]; });
}

// ── c7: the bonus and clutch time kept up to date ──
{
  const rec = rec0(); preds(rec);
  S.lgsMem && S.lgsMem.clear && S.lgsMem.clear();
  S.lgsSee(game(4, 4, 40, 100, 104, { display: { isClutchTime: true }, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 })); // (the live check's /light: Real flags clutch time, up 4)
  setGame(game(4, 4, 40, 100, 104, { display: { isClutchTime: true }, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('(guard) c7. Real\'s clutch flag at the read\'s own score: "clutch time · AWY 2 timeouts left · HOM 1 timeout left"', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/^clutch time · AWY 2 timeouts left · HOM 1 timeout left$/.test(h), h]; });
  setGame(game(4, 4, 20, 100, 107, { display: { isClutchTime: true }, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 })); // (a three by the store's push: up 7 — the display is still the read's)
  T('c7. a push to up 7 after it: Real\'s flag is of an older score — the rule alone, nothing to say', () => { const h = S.lgsHtml(S.cur.game, rec); return [h === '', txt(h)]; });
  setGame(game(4, 4, 20, 102, 104, { display: { isClutchTime: true }, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('…a push to within 2: the rule says it ("the last 5 minutes, within 5")', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/^clutch time \(the last 5 minutes, within 5\)/.test(h), h]; });
  const calls = (SRC.match(/\blgsSee\((?!g\) =>)/g) || []).length;
  T('c7. every /light that sets the game marks its period: run()\'s read and its second read, the read\'s own game, the 9-second clock read and the live check (5 calls)', () => [calls >= 5
    && /cur\.game = game; cur\.gameAt = Date\.now\(\);\s*lgsSee\(game\);/.test(SRC) && /const g = j\?\.game; if \(!g\)[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*pickGame\(g\)[^\n]*\n(?:[^\n]*\n){0,3}[^\n]*lgsSee\(g[,)]/.test(SRC), calls]);
  S.lgsMem.clear();
  S.lgsSee(game(2, 6, 0, 40, 44, { homeInBonus: true, awayInBonus: true }));
  S.lgsSee(game(4, 1, 50, 100, 102, { homeInBonus: true, awayInBonus: true, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 })); // (run()'s read on coming back, in the 4th — as the fixed reads mark it)
  setGame(game(4, 1, 50, 100, 102, { homeInBonus: true, awayInBonus: true, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('(guard) …with the read marked: both in the bonus', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/AWY 2 timeouts left, in the bonus · HOM 1 timeout left, in the bonus/.test(h), h]; });
}

// ── c8: svKeep leaves tonight's game, and any not final, out ──
{
  const past = Array.from({ length: 10 }, (_, i) => ({ gameId: 800 + i, dateTime: new Date(Date.parse(DT) - (i + 1) * 864e5).toISOString(), played: true, didNotPlay: false, gameStatus: 'closed', statValues: sv(32, 2, '8/18', '3/8', '4/5', 23) }));
  const tonight = { gameId: GID, dateTime: DT, played: true, didNotPlay: false, gameStatus: 'inprogress', statValues: sv(18, 1, '1/3', '0/1', '0/0', 2) };
  const v = S.svKeep({ game: { id: GID }, key: [{ id: 1, teamId: H }], feeds: [{ playerBoxScores: [tonight, ...past] }] }, 'nba');
  T('c8. a halftime look\'s usual shots leave tonight\'s in-progress row out: [0.563, 0.25, 0.156, 10]', () => [v && JSON.stringify(v['1']) === JSON.stringify([0.563, 0.25, 0.156, 10]), v]);
  const v2 = S.svKeep({ game: { id: GID }, key: [{ id: 1, teamId: H }], feeds: [{ playerBoxScores: [{ ...tonight, gameId: 777 }, ...past] }] }, 'nba');
  T('c8. …and another game not final yet', () => [v2 && JSON.stringify(v2['1']) === JSON.stringify([0.563, 0.25, 0.156, 10]), v2]);
}

// ── c9: the rest badge on the Live board's prop cards ──
{
  const when = new Date('2026-12-17T01:00:00.000Z'), day = k => new Date(when.getTime() - k * 864e5).toISOString();
  const g = (id, k) => ({ id, dateTime: day(k), status: 'closed', isClosed: true, season: 2027, homeTeamId: H, awayTeamId: 99, homeTeamScore: 100, awayTeamScore: 90 });
  const games = [g(701, 1), g(702, 9), g(703, 10), g(704, 20), g(705, 21), g(706, 30), g(707, 31), g(708, 40)];
  const b = (gid, k, mn) => ({ gameId: gid, dateTime: day(k), played: mn > 0, didNotPlay: !(mn > 0), statValues: [{ label: 'min', value: mn }, { label: 'pts', value: mn ? 20 : 0 }, { label: 'fg', value: mn ? '8/16' : '0/0' }] });
  const d = { game: { id: GID, season: 2027 }, teamIds: [A, H], teamData: [null, { games: [] }, null, null, { games }], teamFeeds: [], key: [{ id: 1, teamId: H, firstName: 'Kai', lastName: 'Starr', birthDate: '1990-01-01' }],
    feeds: [{ playerBoxScores: [b(701, 1, 34), b(702, 9, 0), b(703, 10, 33), b(704, 20, 0), b(705, 21, 35), b(706, 30, 33), b(707, 31, 30), b(708, 40, 34)] }], players: { players: [] }, deep: {} };
  for (let i = 0; i < 12; i++) d.feeds[0].playerBoxScores.push(b(600 + i, 50 + i * 2, 33));
  const keep = { t: {}, p: {} }; S.restNights(d, 'nba', when, t => (t === H ? 'HOM' : 'AWY'), keep);
  const rec = rec0({ rn: S.rstKeep({ rnKeep: keep }) }); S.tagBets(rec.pred, rec.names, 'nba'); preds(rec);
  setGame(game(1, 10, 0, 4, 5), { liveBox: boxQ2().filter(x => x.playerId !== 1) }); // (Q1, 2:00 in: Kai Starr not in Real's box yet)
  T('c9. the Live board\'s card for him in play, before Real\'s box has him on: "back-to-back · rest risk high"', () => { let h = ''; try { h = S.lbRowHtml({ t: rec.pred.player_props[0], rec, isProp: true, pct: 70, c: 70, q: 'q1' }, 0, NM); } catch (e) { return [false, `threw ${e.message}`]; } return [/rstb/.test(h) && /back-to-back · rest risk high/.test(txt(h)), txt(h).slice(0, 200)]; });
  setGame(game(1, 6, 0, 12, 14));
  T('(guard) …gone once Real\'s box has him playing', () => { let h = ''; try { h = S.lbRowHtml({ t: rec.pred.player_props[0], rec, isProp: true, pct: 70, c: 70, q: 'q1' }, 0, NM); } catch (e) { return [false, `threw ${e.message}`]; } return [!/rstb/.test(h), txt(h).slice(0, 200)]; });
}

done();
