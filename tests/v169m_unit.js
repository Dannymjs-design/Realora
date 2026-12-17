// 1.69.0 — the merge's own fixes, each with a check that fails on the groups' code joined as each group wrote it:
//    1. (c) × (f): basketball's made field goals ('hoops', ahead in TEAM_STATS) took football's place — FG_ALTS, found by the first entry
//       that reads "field goals", became basketball's, so a football side's field goals were read from a team box column it doesn't have
//       (never its kickers' lines) and basketball's went to footballFgs (null for its box). FG_ALTS is football's own entry; a caller that
//       doesn't know the sport gets basketball's entry, counted by the box it is given (fgEither); the stop point and the live check's
//       "wait for the players' box" ask by the sport.
//    2. (h1) × (h2): the Live board's won / lost memory (h1's lbDoneMem) was keyed by the game, the tab and your bar, and h2 builds the
//       other line mode's board for the switch's count (lmCount) — its won lines came onto the board drawn. The memory is kept by mode too.
// Run: node tests/v169m_unit.js   (RP_FILE=<another copy of the script> runs it on that one)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

// ── 1. field goals: football's kicks and basketball's baskets ──
{
  const S = load(['countsOf', 'teamCount', 'FG_ALTS', 'teamStatAlts', 'TEAM_STATS']);
  // KC @ DEN: KC's kicker made 2 of 3, DEN's 1 of 1; neither team box has a field-goal column (Real's football team box has none)
  const pb = [
    { teamId: 10, playerId: 1, player: { id: 1, firstName: 'Pat', lastName: 'Quarter' }, statValues: sv({ 'c/att': '20/30', pyds: 250, ptd: 2 }) },
    { teamId: 10, playerId: 2, player: { id: 2, firstName: 'Kai', lastName: 'Kicker' }, statValues: sv({ fg: '2/3', xp: '2/2', lng: 48 }) },
    { teamId: 20, playerId: 3, player: { id: 3, firstName: 'Bo', lastName: 'Runner' }, statValues: sv({ ruyds: 80, rutd: 1 }) },
    { teamId: 20, playerId: 4, player: { id: 4, firstName: 'Lee', lastName: 'Boot' }, statValues: sv({ fg: '1/1', xp: '1/1', lng: 33 }) },
  ];
  const tb = [{ teamId: 10, statValues: sv({ yds: 340, to: 1, sack: 2 }) }, { teamId: 20, statValues: sv({ yds: 290, to: 2, sack: 3 }) }];
  const fb = { market: 'KC Field Goals Made', team: 'KC', counts: 'field goals', pick: 'Over 1.5', confidence: 70 };
  T('1a. a football side\'s field goals with the sport known are its kickers\' made field goals (KC 2)', () => { const a = S.countsOf(fb, 'nfl'); const v = a ? S.teamCount(tb, pb, 10, a) : null; return [a === S.FG_ALTS && v === 2, { isFg: a === S.FG_ALTS, v }]; });
  T('1b. …and with a caller that doesn\'t know the sport (the stop point, the props\' window checks) the same 2, never a team box column', () => { const a = S.countsOf(fb); const v = a ? S.teamCount(tb, pb, 10, a) : null; return [v === 2, { v }]; });
  T('1c. both sides\' field goals (the game\'s) are 3', () => { const a = S.countsOf({ ...fb, team: 'game', market: 'Total Field Goals Made' }, 'nfl'); const v = a ? S.teamCount(tb, pb, null, a) : null; return [v === 3, { v }]; });
  // DSU @ WIS (women's college): WIS's team box has fg 25/60
  const hb = [{ teamId: 2, playerId: 11, player: { id: 11, firstName: 'Ann', lastName: 'Volker' }, statValues: sv({ pts: 12, fg: '5/9', min: 20 }) }];
  const htb = [{ teamId: 1, statValues: sv({ fg: '18/55', reb: 30 }) }, { teamId: 2, statValues: sv({ fg: '25/60', reb: 38 }) }];
  const bk = { market: 'WIS Field Goals Made', team: 'WIS', counts: 'other', pick: 'Over 22.5', confidence: 70 };
  T('1d. a basketball side\'s field goals are its team box\'s made field goals (WIS 25), never footballFgs\' null', () => { const a = S.countsOf(bk, 'ncaaw'); const v = a ? S.teamCount(htb, hb, 2, a) : null; return [v === 25 && a !== S.FG_ALTS, { v, isFootball: a === S.FG_ALTS }]; });
  T('(guard) "Field Goals Attempted" in football is no count (football\'s entry leaves the tries out)', () => [S.countsOf({ ...fb, market: 'KC Field Goals Attempted', counts: 'other' }, 'nfl') == null, S.countsOf({ ...fb, market: 'KC Field Goals Attempted', counts: 'other' }, 'nfl')]);
  T('(source) the stop point\'s team count and the live check\'s players\'-box wait ask by the sport', () => [/const alts = countsOf\(t, sp\) \|\| \(isTeamStatMarket\(t\.market, sp\) \? teamStatAlts\(t\.market, sp\) : null\);/.test(SRC) && /countsOf\(t, sport\) === FG_ALTS \? box : cur\.liveTeamBox/.test(SRC) && /countsOf\(t, sport\) !== FG_ALTS && !\(cur\.liveTeamBox/.test(SRC), '']);
}

// ── 2. the Live board's won lines by line mode ──
{
  const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
  const S = load(['lmCount', 'lbBuild', 'tagBets', 'cur', 'view', 'settings', 'boardOn'], { settings: { minConf: 60 } });
  const G = (a, h) => ({ id: 5, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' } });
  const brow = (pid, tid, first, last, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: first, lastName: last }, minutes: 20, seconds: 0, didNotPlay: false, statValues: sv({ min: 20, ...o }) });
  // Bea Stone Points Over 9.5 (main line, 80%) with its safer line Over 5.5 (92%): she has 12 — both won; Cat Moss open
  const pp = (player, line, proj, conf, alt) => ({ player, team: 'WIS', market: 'Points', line: String(line), pick: 'over', projection: proj, range_low: proj - 6, range_high: proj + 6, confidence: conf, reason: 'r', against: 'a', ...(alt ? { alt_line: String(alt), alt_pick: `Over ${alt}`, alt_confidence: 92 } : {}) });
  const rec = { at: Date.now() - 1800e3, kind: 'live', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60, frac: 0.6, fracRaw: 0.6, live: { away: 40, home: 46, period: '2nd', pnum: 2, clock: '5:00' },
    pred: { projected_points: { away: 52, home: 80 }, team_picks: [], player_props: [pp('Bea Stone', 9.5, 13, 80, 5.5), pp('Cat Moss', 14.5, 19, 80, 10.5)] } };
  S.tagBets(rec.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', gameId: 5, game: G(44, 70), gameAt: Date.now(), liveBox: [brow(12, 2, 'Bea', 'Stone', { pts: 12 }), brow(13, 2, 'Cat', 'Moss', { pts: 6 }), brow(14, 1, 'Dee', 'Lane', { pts: 4 })], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
  const lines = B => (B.hit || []).map(x => `${x.t.player} ${x.alt ? x.t.alt_pick : x.t.pick} ${x.alt ? x.t.alt_line : x.t.line}`);
  T('2. the board drawn (Main lines) lists only its own won lines after the Alt lines board was built for the switch\'s count', () => {
    const B0 = S.lbBuild(true), h0 = lines(B0);
    S.lmCount(rec, 'alt');
    if (S.lbMemo !== undefined) S.lbMemo = null;
    S.cur.boxAt = Date.now() + 1; // (a new box read: the board is built again)
    const B1 = S.lbBuild(true), h1 = lines(B1);
    return [h0.length >= 1 && h1.length === h0.length, { before: h0, after: h1 }];
  });
}
done();
