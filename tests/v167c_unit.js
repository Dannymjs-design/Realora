// 1.67.0 (c) — NBA, WNBA and live basketball for every league (the user, Dec 17 2026: "have agents go through each sport and add features
// that benefit the user"; tonight's NBA games watched in Real's own answers — the shapes below are Real's, the teams, players and numbers
// made up): the LIVE line's bonus, timeouts and clutch time (lgs*), the Spread tile's foul trouble (ftr*) and overtime chance now (otc*), the
// Total tile's quarters against the reading (bq*) and shooting against its usual (shl*, the reading's `sh`), a prop card's shots against
// his usual (shv*, the reading's `sv`) and the rest badge (rst*, the reading's `rn` from REST & SCHEDULE's rest nights).
//   node tests/v167c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.66.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── the made-up game: AWY @ HOM, NBA (four 12-minute quarters), as Real's /light and the store send it ──
const GID = 24901, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = '2026-12-17T01:00:00.000Z';
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 5, homeTimeoutsLeft: 5, numTimeoutsTotal: 7, display: { primary: `${mm}:${ss}`, secondary: String(per), isClutchTime: false }, ...x });
// a box row as Real's /stats has it: [id, team, display name, seconds played, on the floor?, fouls, started, fg, 3fg, fts]
const STAMP = Date.parse('2026-12-17T02:10:00.000Z');
const sv = (min, pf, fg, t3, ft, pts) => [{ type: 8, label: 'min', value: min }, { label: 'pts', value: pts }, { label: 'reb', value: 3 }, { label: 'ast', value: 2 }, { label: 'fg', value: fg }, { label: '3fg', value: t3 }, { label: 'fts', value: ft }, { label: 'to', value: 1 }, { label: 'pf', value: pf }];
const row = (id, tid, nm, secs, on, pf, st, fg = '3/7', t3 = '1/3', ft = '1/2', pts = 8) => ({ id: 9000 + id, sport: 'nba', season: 2027, playerId: id, teamId: tid, position: 'G', started: st ? 1 : 0, minutes: Math.floor(secs / 60), seconds: secs % 60,
  onCourtAt: new Date(on ? STAMP : STAMP - 400000).toISOString(), gameStatus: 'inprogress', dateTime: DT, didNotPlay: false, statValues: sv(Math.round(secs / 60), pf, fg, t3, ft, pts),
  player: { id, sport: 'nba', teamId: tid, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1], displayName: `${nm[0]}. ${nm.split(' ')[1]}` }, team: { id: tid, key: tid === H ? 'HOM' : 'AWY' } });
const HOM_P = [[1, 'Kai Starr'], [2, 'Lou Moss'], [3, 'Ari Reyes'], [4, 'Bo Lund'], [5, 'Cy Hart'], [6, 'Dex Vale'], [7, 'Eli Cole'], [8, 'Fin Ross']];
const AWY_P = [[11, 'Ike Knox'], [12, 'Jon Webb'], [13, 'Kit Lam'], [14, 'Lev Ng'], [15, 'Max Ott'], [16, 'Ned Pratt'], [17, 'Oz Quin'], [18, 'Pat Rudd']];
// 2nd quarter, 3:00 left (21:00 played: 105 minutes a side): HOM's starter 1 with 3 fouls on the floor, 2 with 5 on the bench; AWY's 11 with 2 (fine in the 2nd)
const BOX_Q2 = [...HOM_P.map((p, i) => row(p[0], H, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, [0, 2, 3, 4, 5].includes(i), [3, 5, 1, 0, 2, 1, 4, 0][i], i < 5, i === 0 ? '2/9' : '3/7', i === 0 ? '0/4' : '1/3', '1/2', i === 0 ? 5 : 8)),
  ...AWY_P.map((p, i) => row(p[0], A, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, [0, 1, 2, 3, 4].includes(i), [2, 1, 1, 0, 1, 1, 0, 1][i], i < 5))];
const PERIODS = (q1, q2, q3, q4) => [{ sequence: 1, label: '1st', awayTeamScore: q1[0], homeTeamScore: q1[1] }, { sequence: 2, label: '2nd', awayTeamScore: q2[0], homeTeamScore: q2[1] }, { sequence: 3, label: '3rd', awayTeamScore: q3[0], homeTeamScore: q3[1] }, { sequence: 4, label: '4th', awayTeamScore: q4[0], homeTeamScore: q4[1] }];
const TEAMBOX = (aw, hm) => [{ teamId: A, sport: 'nba', statValues: Object.entries(aw).map(([label, value]) => ({ label, value })), team: { id: A, key: 'AWY' } }, { teamId: H, sport: 'nba', statValues: Object.entries(hm).map(([label, value]) => ({ label, value })), team: { id: H, key: 'HOM' } }];
const PP = (player, market, pick, line, c = 70) => ({ player, market, pick, line, confidence: c, projection: line + 2, range_low: line - 8, range_high: line + 8, reason: 'r' });
const rec0 = (x = {}) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 60, projected_score: 'AWY 112 - HOM 116' }, projected_points: { away: 112, home: 116 },
    team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62, reason: 'r', against: 'a' }],
    player_props: [PP('Kai Starr', 'Points', 'over', 21.5), PP('Kai Starr', 'Made Threes', 'over', 2.5), PP('Kai Starr', 'Rebounds', 'over', 5.5)], player_projections: [], poll_picks: [],
    period_points: [{ period: 'Q1', away: 28, home: 29.2 }, { period: 'Q2', away: 28, home: 29 }, { period: 'Q3', away: 28.4, home: 28.5 }, { period: 'Q4', away: 27.6, home: 28.4 }], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'lgsOf', 'lgsHtml', 'lgsSee', 'lgsMem', 'pickGame', 'clockSig', 'STOP_FIELDS', 'pageAgent', 'ftrHtml', 'otcOf', 'otcHtml', 'bqHtml', 'bqProj', 'shlHtml', 'shvHtml', 'shKeep', 'svKeep',
  'rstKeep', 'rstTagHtml', 'restNights', 'liveBase', 'floorOf', 'trackHtml', 'liveOf', 'tagBets', 'ladTot', 'ladSpread', 'propRow'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const F = n => (typeof S[n] === 'function' ? S[n] : () => null); // (a call outside a check: a name the copy lacks gives null, never a stop)
const setGame = (g, x = {}) => { Object.assign(S.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: g, gameAt: Date.now(), liveBox: BOX_Q2, livePeriods: PERIODS([25, 26], [20, 21], [0, 0], [0, 0]), liveTeamBox: TEAMBOX({ fg: '15/39', '3fg': '3/14', fts: '6/9' }, { fg: '16/36', '3fg': '4/11', fts: '2/4' }), liveInjuries: [], boxAt: Date.now(), phase: 'done', ...x }); };

// ── 1. the LIVE line's late game: the bonus, the timeouts, clutch time (lgs*) ──
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  S.lgsMem && S.lgsMem.clear && S.lgsMem.clear();
  setGame(game(2, 4, 32, 38, 39, { homeInBonus: true }));
  T('1. the LIVE line says who is in the bonus while the period is under way: "HOM in the bonus" (Real\'s homeInBonus)', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/HOM in the bonus/.test(h) && !/AWY/.test(h) && !/clutch/i.test(h), h]; });
  F('lgsSee')(game(2, 4, 32, 38, 39, { homeInBonus: true })); // (the live check's /light, in the 2nd)
  setGame(game(3, 11, 40, 52, 50, { homeInBonus: true })); // (a push moved the game into the 3rd; the flag is still the 2nd's)
  T('…a flag read in an earlier period says nothing once a new one is under way (the bonus starts again each period)', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [!/bonus/.test(h), h]; });
  setGame(game(3, 11, 40, 52, 50, { homeInBonus: false, awayInBonus: true })); // (the store's push moved the flags: of now)
  T('…flags a push moved are of now: "AWY in the bonus"', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/AWY in the bonus/.test(h) && !/HOM in the bonus/.test(h), h]; });
  setGame(game(2, 0, 0, 40, 41, { periodName: 'Half', homeInBonus: true }));
  T('…nothing at a break (the next period starts the bonus again)', () => { const h = S.lgsHtml(S.cur.game, rec); return [h === '', h]; });
  F('lgsSee')(game(4, 3, 10, 101, 103, { homeInBonus: true, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  setGame(game(4, 3, 10, 101, 103, { homeInBonus: true, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('…the last 5 minutes within 5: "clutch time · AWY 2 timeouts left · HOM 1 timeout left, in the bonus"', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/clutch time/.test(h) && /AWY 2 timeouts left/.test(h) && /HOM 1 timeout left, in the bonus/.test(h), h]; });
  setGame(game(4, 7, 10, 101, 103, { display: { isClutchTime: true }, awayTimeoutsLeft: 3, homeTimeoutsLeft: 4 }));
  T('…Real\'s own clutch-time flag counts too (no "the last 5 minutes" in its words)', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/^clutch time · AWY 3 timeouts left · HOM 4 timeouts left$/.test(h), h]; });
  setGame(game(4, 3, 10, 90, 113, { awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('…late but not close: no timeouts (nothing to say)', () => { const h = S.lgsHtml(S.cur.game, rec); return [h === '', h]; });
  T('…another sport: nothing (the NHL\'s own notice says its state)', () => { const h = S.lgsHtml({ ...game(3, 3, 0, 2, 2, { homeInBonus: true }), sport: 'nhl' }, { ...rec, sport: 'nhl' }); return [h === '', h]; });
  T('…the store\'s push carries both flags (STOP_FIELDS — pickGame), never as a clock sighting (clockSig), and the listener in the page sends them', () => {
    const o = S.pickGame(game(2, 4, 32, 38, 39, { homeInBonus: true, awayInBonus: false })), c1 = S.clockSig(o), c2 = S.clockSig({ ...o, homeInBonus: false }), pa = Function.prototype.toString.call(S.pageAgent);
    return [o.homeInBonus === true && o.awayInBonus === false && c1 === c2 && /'awayInBonus', 'homeInBonus'/.test(pa), { o, same: c1 === c2 }]; });
  T('(source) the LIVE line draws it, the live check marks its /light (lgsSee), and a push that moves only a bonus flag redraws (storeGame)', () => [/\$\{lgsHtml\(g0, /.test(SRC) && /pushLight\(game, watch\.sport, askedAt\);[^\n]*\n\s*lgsSee\(game\);/.test(SRC) && /\|\| lgsBon\(was0\) !== lgsBon\(g0\)\) && host/.test(SRC), 'source']);
}

// ── 2. the Spread tile's foul trouble (ftr*) ──
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(2, 3, 0, 40, 47));
  T('2. foul trouble by MINUTES FROM HERE\'s rules: "HOM: L. Moss 5 fouls, one from out, on the bench · K. Starr 3 fouls in the 1st half, on the floor"', () => {
    const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [/^Foul trouble — HOM : L\. Moss 5 fouls, one from out, on the bench · K\. Starr 3 fouls in the 1st half, on the floor$/.test(h), h]; });
  T('…a bench player with few minutes is left out (E. Cole, 4 fouls, 10 min), and so is 2 fouls in the 2nd quarter (AWY\'s I. Knox)', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [!/Cole/.test(h) && !/Knox/.test(h) && !/AWY/.test(h), h]; });
  T('…an old box (2+ minutes) says nothing', () => { S.cur.boxAt = Date.now() - 200000; const h = S.ftrHtml(rec, S.cur.game, 'nba', NM); S.cur.boxAt = Date.now(); return [h === '', h]; });
  setGame(game(3, 8, 0, 60, 66));
  T('…in the 3rd, 3 fouls is no longer trouble (the rule is of the 1st half); 5 still is', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'nba', NM)); return [/L\. Moss 5 fouls, one from out/.test(h) && !/Starr/.test(h), h]; });
}

// ── 3. the Spread tile's overtime chance now (otc*) ──
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(4, 2, 0, 104, 104));
  T('3. level with 2:00 left: "overtime chance now: N%" — the chance regulation ends level, as the tracker takes it', () => { const x = S.otcOf(rec, S.cur.game, 'nba'), h = txt(S.otcHtml(rec, S.cur.game, 'nba')); return [x && x.p > 0.08 && x.p < 0.3 && /^overtime chance now: \d+% \(about 1 in [\d½]+\)$/.test(h), { p: x && x.p, h }]; });
  setGame(game(4, 2, 0, 96, 108));
  T('…12 down with 2:00 left: none (under 3%)', () => { const h = S.otcHtml(rec, S.cur.game, 'nba'); return [h === '', h]; });
  setGame(game(3, 2, 0, 80, 80));
  T('…in the 3rd: none (only the last eighth of regulation)', () => { const h = S.otcHtml(rec, S.cur.game, 'nba'); return [h === '', h]; });
  setGame(game(4, 0, 0, 104, 104, { periodName: 'End 4th' }));
  T('…level at the end of the 4th: none (an overtime is next, not a chance)', () => { const h = S.otcHtml(rec, S.cur.game, 'nba'); return [h === '', h]; });
  setGame(game(4, 1, 0, 70, 71, { sport: 'wnba' }));
  T('…the WNBA (four 10-minute quarters) the same', () => { const r2 = { ...rec, sport: 'wnba', pred: { ...rec.pred, projected_points: { away: 80, home: 82 } } }; const x = S.otcOf(r2, { ...S.cur.game, sport: 'wnba' }, 'wnba'); return [x && x.p > 0.05, x && x.p]; });
}

// ── 4. the Total tile's quarters against the reading (bq*) ──
{
  const pre = rec0(), half = rec0({ at: Date.now() - 1800e3, kind: 'half', live: { away: 45, home: 47, period: '2', pnum: 2, clock: '0:00' }, frac: 0.5, fracRaw: 0.5,
    pred: { ...rec0().pred, period_points: [{ period: 'Q3', away: 30, home: 31 }, { period: 'Q4', away: 29, home: 30 }] } });
  S.cur.preds = { pre, live: null, half, live2: null }; S.cur.data = half;
  setGame(game(3, 6, 0, 62, 65), { livePeriods: PERIODS([27, 28], [20, 21], [15, 16], [0, 0]) });
  T('4. "By quarter (the reading\'s in brackets): Q1 55 (57.2) · Q2 41 (57.0) ▼ · Q3 31 so far (61.0) · Q4 (59.0)" — each part against the newest reading before it began', () => {
    const h = txt(S.bqHtml(S.cur.game, 'nba')); return [/^By quarter \(the reading's in brackets\): Q1 55 \(57\.2\) · Q2 41 \(57\.0\) ▼ · Q3 31 so far \(61\.0\) · Q4 \(59\.0\)$/.test(h), h]; });
  T('…Q2 far under its row is marked (the under class), Q1 within 8% is not', () => { const h = S.bqHtml(S.cur.game, 'nba'); return [/class="under">Q2 <b>41<\/b>/.test(h) && /class="">Q1 <b>55<\/b>/.test(h), h]; });
  T('…no reading with period rows: nothing', () => { const r2 = rec0(); r2.pred = { ...r2.pred, period_points: [] }; S.cur.preds = { pre: r2, live: null, half: null, live2: null }; const h = S.bqHtml(S.cur.game, 'nba'); S.cur.preds = { pre, live: null, half, live2: null }; return [h === '', h]; });
  T('…men\'s college: halves ("By half … H1 …")', () => { const r2 = rec0({ sport: 'ncaam', pred: { ...rec0().pred, period_points: [{ period: 'H1', away: 35, home: 36 }, { period: 'H2', away: 38, home: 39 }] } }); S.cur.preds = { pre: r2, live: null, half: null, live2: null };
    const h = txt(S.bqHtml({ ...game(2, 10, 0, 50, 55), sport: 'ncaam' }, 'ncaam')); S.cur.preds = { pre, live: null, half, live2: null }; return [/^By half \(the reading's in brackets\): H1 \d+ \(71\.0\)/.test(h), h]; });
}

// ── 5. the Total tile's shooting against its usual (shl*, `sh` from shKeep) ──
{
  const deep = {}; for (let i = 0; i < 6; i++) deep[900 + i] = { playerBoxScores: [], gameBoxScore: { teamBoxScores: TEAMBOX({ fg: '40/88', '3fg': '13/35', fts: '17/22' }, { fg: '42/86', '3fg': '14/36', fts: '15/20' }).map(t => ({ ...t, dateTime: new Date(Date.parse(DT) - (i + 1) * 864e5).toISOString() })) } };
  const sh = F('shKeep')({ game: { id: GID }, teamIds: [A, H], deep }, 'nba');
  T('5. the reading keeps each side\'s shooting in its last games read in full (shKeep → `sh`: FG, 3P, FT made / tried, games)', () => [sh && JSON.stringify(sh[String(A)]) === JSON.stringify([240, 528, 78, 210, 102, 132, 6]) && sh[String(H)][6] === 6, sh]);
  const rec = rec0({ sh }); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(2, 3, 0, 40, 47), { liveTeamBox: TEAMBOX({ fg: '17/39', '3fg': '2/20', fts: '6/9' }, { fg: '16/36', '3fg': '4/11', fts: '2/4' }) });
  T('…the Total tile says what is far off on enough tries: "AWY 3P 2/20 (10%) usual 37% ▼" (review: 2 standard errors at the usual rate — 3/14 was inside them)', () => { const h = txt(S.shlHtml(rec, S.cur.game, 'nba', NM)); return [/^Shooting against its usual: AWY 3P 2\/20 \(10%\) usual 37% ▼$/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47), { liveTeamBox: TEAMBOX({ fg: '17/39', '3fg': '1/5', fts: '6/9' }, { fg: '16/36', '3fg': '4/11', fts: '2/4' }) });
  T('…too few tries (5 threes) says nothing', () => { const h = S.shlHtml(rec, S.cur.game, 'nba', NM); return [h === '', h]; });
  T('…no `sh` on the reading (before 1.67.0): nothing', () => { const r2 = rec0(); S.cur.preds = { pre: r2, live: null, half: null, live2: null }; const h = S.shlHtml(r2, S.cur.game, 'nba', NM); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; return [h === '', h]; });
}

// ── 6. a prop card's shots against his usual (shv*, `sv` from svKeep) ──
{
  const log = Array.from({ length: 8 }, (_, i) => ({ gameId: 800 + i, dateTime: new Date(Date.parse(DT) - (i + 1) * 864e5).toISOString(), played: true, didNotPlay: false, statValues: sv(32, 2, '8/18', '3/8', '4/5', 23) }));
  const svk = F('svKeep')({ key: [{ id: 1, teamId: H }], feeds: [{ playerBoxScores: log }] }, 'nba');
  T('6. the reading keeps each key player\'s shots a minute (svKeep → `sv`: FGA, 3PA, FTA a minute, games)', () => [svk && JSON.stringify(svk['1']) === JSON.stringify([0.563, 0.25, 0.156, 8]), svk]);
  const rec = rec0({ sv: svk }); S.tagBets(rec.pred, rec.names, 'nba'); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(2, 3, 0, 40, 47));
  T('…a points card: "shots tonight: FGA 9 (usual ~9.0 by 16 min) · 3PA 4 (~4.0) · FTA 2 (~2.5)"', () => { const h = txt(S.shvHtml(rec.pred.player_props[0], rec)); return [/^shots tonight: FGA 9 \(usual ~9\.0 by 16 min\) · 3PA 4 \(~4\.0\) · FTA 2 \(~2\.5\)$/.test(h), h]; });
  T('…a threes card: the 3PA alone', () => { const h = txt(S.shvHtml(rec.pred.player_props[1], rec)); return [/^shots tonight: 3PA 4 \(usual ~4\.0 by 16 min\)$/.test(h), h]; });
  T('…a rebounds card: nothing', () => { const h = S.shvHtml(rec.pred.player_props[2], rec); return [h === '', h]; });
  const few = BOX_Q2.map(b => (b.playerId === 1 ? { ...b, statValues: sv(16, 3, '1/3', '0/1', '0/0', 2) } : b));
  setGame(game(2, 3, 0, 40, 47), { liveBox: few });
  T('…few shots for his minutes is marked ▼ (FGA 3 against ~9.0)', () => { const h = S.shvHtml(rec.pred.player_props[0], rec); return [/class="under">FGA 3<\/span> \(usual ~9\.0 by 16 min\) ▼/.test(h), h]; });
  setGame(game(2, 3, 0, 40, 47));
  T('…the live card draws it (trackHtml)', () => { let h = ''; try { h = S.trackHtml(rec.pred.player_props[0], true, rec); } catch (e) { h = `threw ${e.message}`; } return [/shots tonight: /.test(txt(h)), txt(h)]; });
}

// ── 7. the rest badge (rst*, `rn` from REST & SCHEDULE's rest nights) ──
{
  // HOM played last night (the 2nd night of a back-to-back tonight); its key player sat 2 of 3 earlier back-to-backs' second nights, unhurt
  const when = new Date('2026-12-17T01:00:00.000Z'), day = k => new Date(when.getTime() - k * 864e5).toISOString();
  const g = (id, k) => ({ id, dateTime: day(k), status: 'closed', isClosed: true, season: 2027, homeTeamId: H, awayTeamId: 99, homeTeamScore: 100, awayTeamScore: 90 });
  const games = [g(701, 1), g(702, 9), g(703, 10), g(704, 20), g(705, 21), g(706, 30), g(707, 31), g(708, 40)];
  const b = (gid, k, mn) => ({ gameId: gid, dateTime: day(k), played: mn > 0, didNotPlay: !(mn > 0), statValues: [{ label: 'min', value: mn }, { label: 'pts', value: mn ? 20 : 0 }, { label: 'fg', value: mn ? '8/16' : '0/0' }] });
  const d = { game: { id: GID, season: 2027 }, teamIds: [A, H], teamData: [null, { games: [] }, null, null, { games }], teamFeeds: [], key: [{ id: 1, teamId: H, firstName: 'Kai', lastName: 'Starr', birthDate: '1990-01-01' }],
    feeds: [{ playerBoxScores: [b(701, 1, 34), b(702, 9, 0), b(703, 10, 33), b(704, 20, 0), b(705, 21, 35), b(706, 30, 33), b(707, 31, 30), b(708, 40, 34)] }], players: { players: [] }, deep: {} };
  for (let i = 0; i < 12; i++) d.feeds[0].playerBoxScores.push(b(600 + i, 50 + i * 2, 33));
  const keep = { t: {}, p: {} }; let lines = []; try { lines = S.restNights(d, 'nba', when, t => (t === H ? 'HOM' : 'AWY'), keep); } catch (e) { lines = [`threw ${e.message}`]; }
  T('7. REST & SCHEDULE\'s rest nights keep what they say (restNights\' keep: the side\'s night, the player\'s risk and record)', () => [keep.t[String(H)] === 'b2b' && Array.isArray(keep.p['1']) && keep.p['1'][1] === 'H' && keep.p['1'][2] === String(H), { keep, lines }]);
  T('(guard) …and the briefing\'s line is as before', () => [lines.length === 1 && /^HOM — 2nd night of a back-to-back tonight: Kai Starr .*rest risk HIGH: check INJURIES \/ STATUS$/.test(lines[0]), lines]);
  const rn = F('rstKeep')({ rnKeep: keep });
  const rec = rec0({ rn }); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame({ ...game(1, 12, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() }, { liveBox: null });
  T('…his prop cards say it before the game: "back-to-back · rest risk high" (amber), the record in its title', () => { const h = S.rstTagHtml('Kai Starr', rec); return [/badge2 newsb hard rstb/.test(h) && txt(h) === 'back-to-back · rest risk high' && /played 1 of 3, sat 2 with no injury listed/.test(h), h]; });
  T('…someone else: nothing', () => { const h = S.rstTagHtml('Lou Moss', rec); return [h === '', h]; });
  setGame(game(1, 6, 0, 12, 14));
  T('…once Real\'s box has him playing: gone', () => { const h = S.rstTagHtml('Kai Starr', rec); return [h === '', h]; });
  T('…the WNBA\'s in her words', () => { const r2 = { ...rec, sport: 'wnba' }; S.cur.game = { ...S.cur.game, status: 'scheduled' }; S.cur.liveBox = null; const h = S.rstTagHtml('Kai Starr', r2); return [/she played 1 of 3/.test(h), h]; });
  T('(source) the reading keeps `sh`, `sv` and `rn` at its save, the briefing keeps the rest nights, and the prop card draws the badge', () => [/recNow\.sh = sh;[^\n]*recNow\.sv = sv;[^\n]*recNow\.rn = rn;/.test(SRC) && /restNights\(d, sport, when, tk, \(d\.rnKeep = \{ t: \{\}, p: \{\} \}\)\)/.test(SRC) && /qsTagHtml\(t\.player, cur\.data, true\)\}\$\{rstTagHtml\(t\.player, cur\.data\)\}/.test(SRC), 'source']);
}

// ── 8. the tiles draw them (ladTot, ladSpread) ──
{
  const rec = rec0(); S.tagBets(rec.pred, rec.names, 'nba'); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(3, 6, 0, 60, 62), { livePeriods: PERIODS([25, 26], [20, 21], [12, 13], [0, 0]) });
  T('8. the Total tile in play carries the quarters against the reading', () => { let x = null; try { x = S.ladTot(rec); } catch (e) { return [false, `threw ${e.message}`]; } return [x && /By quarter \(the reading's in brackets\)/.test(txt(x.html)), x && txt(x.html)]; });
  setGame(game(4, 2, 0, 104, 104));
  T('…the Spread tile late and level carries the overtime chance now', () => { let x = null; try { x = S.ladSpread(rec); } catch (e) { return [false, `threw ${e.message}`]; } return [x && /overtime chance now: \d+%/.test(txt(x.html)), x && txt(x.html)]; });
  setGame(game(2, 3, 0, 40, 47));
  T('…and its foul trouble', () => { let x = null; try { x = S.ladSpread(rec); } catch (e) { return [false, `threw ${e.message}`]; } return [x && /Foul trouble — HOM : L\. Moss 5 fouls, one from out/.test(txt(x.html)), x && txt(x.html)]; });
  T('(guard) nothing of it is stored', () => [!JSON.stringify(S.store).includes('clutch') && !JSON.stringify(S.store).includes('bonus'), Object.keys(S.store)]);
}

// ── 9. the WNBA (out of season: made up) — four 10-minute quarters, 6 fouls to foul out ──
{
  const rec = { ...rec0(), sport: 'wnba', pred: { ...rec0().pred, projected_points: { away: 80, home: 82 } } }; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  const W = (g, x = {}) => setGame({ ...g, sport: 'wnba' }, { sport: 'wnba', key: `wnba:${GID}`, watch: { sport: 'wnba', id: GID }, liveBox: BOX_Q2.map(b => ({ ...b, sport: 'wnba' })), ...x });
  W(game(4, 4, 30, 70, 73, { awayInBonus: true, awayTimeoutsLeft: 1, homeTimeoutsLeft: 2 }));
  T('9. the WNBA: the last 5 minutes of the 4th within 5 — "clutch time · AWY 1 timeout left, in the bonus · HOM 2 timeouts left"', () => { const h = txt(S.lgsHtml(S.cur.game, rec)); return [/^clutch time \(the last 5 minutes, within 5\) · AWY 1 timeout left, in the bonus · HOM 2 timeouts left$/.test(h), h]; });
  W(game(4, 7, 30, 70, 73));
  T('…7:30 left in a 10-minute quarter is not clutch time yet', () => { const h = S.lgsHtml(S.cur.game, rec); return [h === '', h]; });
  W(game(4, 4, 30, 70, 73));
  T('…foul trouble at the league\'s 6: 5 fouls is one from out', () => { const h = txt(S.ftrHtml(rec, S.cur.game, 'wnba', NM)); return [/L\. Moss 5 fouls, one from out, on the bench/.test(h), h]; });
  W(game(2, 4, 0, 30, 30), { livePeriods: PERIODS([14, 15], [0, 0], [0, 0], [0, 0]) });
  T('…the quarters against the reading in 10-minute quarters ("Q1 29 (57.2) ▼ · Q2 31 so far")', () => { const h = txt(S.bqHtml(S.cur.game, 'wnba')); return [/^By quarter \(the reading's in brackets\): Q1 29 \(57\.2\) ▼ · Q2 31 so far \(57\.0\)/.test(h), h]; });
}

done();
