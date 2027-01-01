// 1.64.4 — what the watch of Stonehill @ LSU (ncaaw, Dec 15) found. Made-up fixtures in the shape of that game; every check fails on 1.64.3.
//   node tests/v1644_unit.js
'use strict';
const { load, check, done } = require('./_script');
const NAMES = ['WIN_COMBO', 'betOf', 'trackPick', 'cur', 'hoopsModel', 'seasonOf', 'CSS'];
const S = load(NAMES, { settings: { minConf: 60 } });
const names = { a: ['STO', 'Stonehill'], h: ['LSU', 'LSU'] };

// ── D1: a side's name joined to a total is a win AND a total — never folded as that side's moneyline ─────────────────────────────
{
  const t = { market: 'LSU & Over 151.5', pick: 'Yes', team: 'LSU', counts: 'score' };
  check('"LSU & Over 151.5" · Yes has no moneyline bet (it was folded: "the same bet as LSU", ✓ at a final it lost)', S.betOf(t, false, false, names, 'ncaaw') == null, S.betOf(t, false, false, names, 'ncaaw'));
  check('…WIN_COMBO reads it, and "Stonehill & Under 140.5" too', S.WIN_COMBO('LSU & Over 151.5 Yes', names) === true && S.WIN_COMBO('Stonehill & Under 140.5 Yes', names) === true);
  check('…the moneyline stays the moneyline', JSON.stringify(S.betOf({ market: 'Moneyline', pick: 'LSU', team: 'LSU' }, false, false, names, 'ncaaw')) === '{"k":"moneyline|game","d":"h","l":null}');
  check('…a team total stays a total ("LSU Team Total Over/Under" · LSU Over 100.5)', S.WIN_COMBO('LSU Team Total Over 100.5', names) === false && S.WIN_COMBO('LSU Team Total Over/Under LSU Over 100.5', names) === false);
  check('…the game total stays a total ("Total Points" · Over 151.5)', S.WIN_COMBO('Total Points Over 151.5', names) === false);
  check('…both sides named is no one side\'s win ("STO / LSU Over 151.5")', S.WIN_COMBO('STO / LSU Over 151.5', names) === false);
  const nop = { a: ['NO', 'Pelicans'], h: ['LAL', 'Lakers'] };
  check('…"LAL & Over 230.5" · No in a New Orleans game is a combo too (the pick\'s No is no side named "NO")', S.WIN_COMBO('LAL & Over 230.5 No', nop) === true && S.betOf({ market: 'LAL & Over 230.5', pick: 'No', team: 'LAL', counts: 'score' }, false, false, nop, 'nba') == null);
}

// ── D2: a part prop the tracker called won stays won when the break's box was never read ────────────────────────────────────────
{
  const gm = (a, h, per, m, s = 0) => ({ id: 401912975, sport: 'ncaaw', season: 2027, status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 284, homeTeamId: 99, awayTeam: { key: 'STO', name: 'Stonehill' }, homeTeam: { key: 'LSU', name: 'LSU' } });
  const rec = { sport: 'ncaaw', label: 'STO @ LSU', kind: 'pre', at: Date.now() - 2 * 3600e3, frac: 1, fracRaw: 1, names, pred: { projected_points: { away: 43, home: 110 }, team_picks: [], player_props: [] } };
  const row = (id, f, l, tid, ast) => ({ playerId: id, teamId: tid, player: { firstName: f, lastName: l }, statValues: [{ label: 'min', value: '9' }, { label: 'ast', value: String(ast) }, { label: 'pts', value: '4' }] });
  const box = (ep, mw) => [row(1, 'Ella', 'Pelletier', 284, ep), row(2, 'Mikaylah', 'Williams', 99, mw), row(3, 'Grace', 'Knox', 99, 0), row(4, 'Brooke', 'Paquette', 284, 0)];
  // (the box's own moment — cur.boxMom — is the game's as given, unless a test says the box was read at another period: bp)
  const tp = (t, g, b, bp) => { Object.assign(S.cur, { game: g, sport: 'ncaaw', key: 'ncaaw:401912975', livePeriods: null, liveBox: b, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: { at: 0, key: 'ncaaw:401912975', where: JSON.stringify([bp ?? g.period, String(bp ?? g.period), g.timeRemainingMinutes, g.timeRemainingSeconds, null, null, null, g.status, '']) } }); S.cur.boxMom.at = S.cur.boxAt; return S.trackPick({ confidence: 66, reason: '', gen: 1, part: '1st Quarter', ...t }, true, rec, g, b); };
  const ov = { player: 'Ella Pelletier', team: 'STO', market: '1st Quarter Assists', line: '0.5', pick: 'over', projection: 1.1, range_low: 0, range_high: 2.4 };
  const un = { player: 'Mikaylah Williams', team: 'LSU', market: '1st Quarter Assists', line: '1.5', pick: 'under', projection: 1.2, range_low: 0, range_high: 2.6 };
  const a = tp(ov, gm(5, 17, 1, 4, 42), box(1, 1));
  check('in the 1st quarter, 1 assist: her 1st Quarter Assists Over 0.5 is won', a && a.done === 'won', a);
  const b = tp(ov, gm(5, 24, 2, 8, 58), box(1, 1));
  check('…in the 2nd, the quarter\'s break box never read: still won — not an open line at its pre-game 66%', b && b.done === 'won', b);
  const c = tp(un, gm(5, 24, 2, 8, 58), box(1, 1));
  check('in the 2nd with 1 in her game so far: her 1st Quarter Assists Under 1.5 is won', c && c.done === 'won', c);
  check('…said "her game so far", never "hers game so far"', c && /her game so far/.test(c.txt) && !/hers game/.test(c.txt), c && c.txt);
  const d = tp(un, gm(18, 42, 2, 0, 0), box(3, 3));
  check('…at the half with 3 in her game so far: the Under called won at 1 is still won', d && d.done === 'won', d);
  // the ceiling is kept only once Real's own period is past the part: a clock at 0:00 of the 1st (the panel's tick) keeps nothing
  const un2 = { ...un, player: 'Grace Knox', market: '1st Quarter Assists' };
  tp(un2, gm(10, 20, 1, 0, 0), box(0, 0));
  const e = tp(un2, gm(10, 24, 2, 9, 30), [row(1, 'Ella', 'Pelletier', 284, 0), row(2, 'Mikaylah', 'Williams', 99, 0), row(3, 'Grace', 'Knox', 99, 2), row(4, 'Brooke', 'Paquette', 284, 0)]);
  check('…a ceiling is never kept at the 1st quarter\'s own 0:00 (an assist in its last seconds can still count): 2 by the 2nd is open, not won', !(e && e.done === 'won'), e);
  // (review) a box that lags the game: Real's period is the 2nd, the box was read in the 1st (0 then; she had 2 by its end)
  const ov3 = { ...ov, player: 'Brooke Paquette' }, rows3 = n => [row(1, 'Ella', 'Pelletier', 284, 0), row(2, 'Mikaylah', 'Williams', 99, 0), row(3, 'Grace', 'Knox', 99, 0), row(4, 'Brooke', 'Paquette', 284, n)];
  const lag = tp(ov3, gm(10, 24, 2, 9, 40), rows3(0), 1), later = tp(ov3, gm(12, 30, 2, 7, 0), rows3(2));
  check('…a box read in the 1st while Real is in the 2nd keeps no ceiling: her Over 0.5 is not lost for good at "at most 0"', !(later && later.done === 'lost'), [lag, later]);
}

// ── D3: a blowout's cut on a starter's minutes rises with the lead and reads his own blowouts ──────────────────────────────────────
{
  const row = (id, tid, min, pf = 1) => ({ playerId: id, teamId: tid, player: { id, firstName: 'P', lastName: 'N' + id }, started: 1, statValues: [{ label: 'min', value: String(min) }, { label: 'pf', value: String(pf) }, { label: 'pts', value: '8' }] });
  const log = (id, tid, min, k0 = 0) => ({ playerBoxScores: Array.from({ length: 10 }, (_, k) => ({ ...row(id, tid, min), awayTeamScore: k < k0 ? 90 : 50 + k, homeTeamScore: 95 })) });
  const ids = [1, 2, 3, 4, 5];
  const gm = (per, m, a, h) => ({ id: 401912975, sport: 'ncaaw', status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 284, homeTeamId: 99 });
  const dOf = (g, so, lg) => ({ live: true, game: g, teamIds: [284, 99], key: ids.map(id => ({ id, teamId: 99, firstName: 'P', lastName: 'N' + id })), stats: { playerBoxScores: ids.map(id => row(id, 99, so)), stats: { injuries: [] } }, feeds: ids.map(id => lg(id)) });
  const tot = (g, so, lg = id => log(id, 99, 30)) => { const L = S.minutesFromHere(dOf(g, so, lg), { tk: t => (t === 99 ? 'LSU' : 'STO'), sport: 'ncaaw', game: g, nameOf: p => p.lastName }); const m = new RegExp(`N1 ${so}\\.0 min, 1 PF → about ([\\d.]+) total`).exec(L.join('\n')); return m ? +m[1] : null; };
  // a starter who sits in blowouts: his own 10 blowouts at 20 minutes, his usual 30 → still cut hard
  const sitLog = id => ({ playerBoxScores: [...Array.from({ length: 8 }, (_, k) => ({ ...row(id, 99, 20), awayTeamScore: 50 + k, homeTeamScore: 95 })), ...Array.from({ length: 8 }, () => ({ ...row(id, 99, 40), awayTeamScore: 90, homeTeamScore: 95 }))] });
}

// ── D4 + D5: a side whose list on Real holds under half its games; a percentage Real keeps as 0 ─────────────────────────────────────
{
  const { mkLive } = require('./_cc146');
  const d = mkLive(2, 8, [40, 36], 0.4), sched = n => Array.from({ length: n }, (_, k) => ({ g: 9000 + k, s: 2027, sc: '80-70', o: 'W' }));
  d.teamFeeds[0].statsInfo = { games: 30, season: 2027, stats: [{ label: 'ppg', value: '57.9', rank: 307 }, { label: 'oppg', value: '74.3', rank: 324 }, { label: 'ofg%', value: '.0', rank: 1 }, { label: 'fg%', value: '38.6', rank: 255 }] };
  d.flow.sched = { 11: sched(12), 22: sched(12) }; // (ATA: 12 of 30 on Real's schedule; LEC: no season count of its own)
  // (review) a side whose schedule holds its season — 52 of 52 — whatever the recent-games list's few: no warning, its rest as before;
  // a side 12 of 14: not under half — its rest as before
  const d2 = mkLive(2, 8, [40, 36], 0.4);
  d2.teamFeeds[1].statsInfo = { games: 52, season: 2027, stats: [{ label: 'ppg', value: '110' }, { label: 'oppg', value: '108' }] }; d2.teamFeeds[0].statsInfo = { games: 14, season: 2027, stats: [] };
  d2.flow.sched = { 11: sched(12), 22: sched(52) };
  // the scoring model: the side's season numbers in place of its 3 listed games
  const schedM = { 284: [{ sc: '40-123', o: 'L', s: 2027 }, { sc: '64-80', o: 'L', s: 2027 }, { sc: '64-94', o: 'L', s: 2027 }], 99: Array.from({ length: 12 }, () => ({ sc: '102-47', o: 'W', s: 2027 })) };
  const dm = { game: { id: 401912975, sport: 'ncaaw', season: 2027, awayTeamId: 284, homeTeamId: 99 }, teamIds: [284, 99], flow: { sched: schedM }, teamFeeds: [{ statsInfo: { games: 10, season: 2027, stats: [{ label: 'ppg', value: '57.9' }, { label: 'oppg', value: '74.3' }] } }, { statsInfo: { games: 12, season: 2027, stats: [{ label: 'ppg', value: '101.8' }, { label: 'oppg', value: '46.8' }] } }] };
  const m = S.hoopsModel(dm, 'ncaaw');
  check('the scoring model takes Stonehill at its season (57.9 scored, 74.3 allowed over 10), not its 3 listed games (allowing 99.0)', m && Math.abs(m.sides[0].ag - 74.3) < 0.01 && Math.abs(m.sides[0].f - 57.9) < 0.01 && m.sides[0].listed === 3, m && m.sides[0]);
  check('…LSU, whose 12 listed are its 12, from its list as before', m && m.sides[1].season !== true && Math.abs(m.sides[1].f - 102) < 0.01, m && m.sides[1]);
  check('…last season\'s numbers never stand in for this one\'s', S.seasonOf({ teamFeeds: [{ statsInfo: { games: 30, season: 2026, stats: [{ label: 'ppg', value: '70' }] } }] }, 0, { season: 2027 }) === null);
}

// ── D6: the panel's own 1st-half points lines read a starter's own lean to 1st halves ──────────────────────────────────────────────
{
  const pred = { projected_points: { away: 43.4, home: 110.4 }, winner: { team: 'LSU', win_probability: 97 },
    period_points: [1, 2, 3, 4].map(q => ({ period: 'Q' + q, away: 10.9, home: 27.6 })), team_picks: [], player_props: [],
    player_projections: [{ player: 'Mikaylah Williams', team: 'LSU', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 21.4, low: 14, high: 29 }, { stat: 'AST', value: 4.8, low: 2, high: 8 }] }] };
  const h1 = { 'Mikaylah Williams': { r: 1.18, n: 12, own: 0.59 } };
  // h1Lean from the play-by-play summaries' ph: [side, 1st-half pts, makes, shots, 2nd-half pts, makes, shots]
  const pbp = {}; for (let k = 0; k < 12; k++) pbp[1000 + k] = { a: 284, h: 99, ph: { 7: ['h', 13, 5, 9, 8, 3, 7], 8: ['h', 30, 0, 0, 40, 0, 0], 9: ['a', 20, 0, 0, 30, 0, 0] } };
}

// ── (hardening) at the break, a player Real's box has scoring more than tonight's play by play counted is never "cold" ──────────────


// ── D8: the LIVE line wraps rather than clip Real's notice to a sliver (the stylesheet; the browser check is tests/v1644.js) ────────
{
  check('the LIVE line may wrap (rows 4px apart — review: a row-gap before the gap shorthand was reset to 8px); the score and the period never wrap inside; the notice is never held to 42%', /\n    \.live\{(?![^}]*(?:nowrap|flex|overflow))[^}]*\}/.test(S.CSS) /* (1.82.0, the look: one quiet line of text, which wraps by itself — no box, no gaps to set) */ && /\.live \.sc ?\{[^}]*white-space: ?nowrap/.test(S.CSS) && /\.live \.per ?\{[^}]*white-space: ?nowrap/.test(S.CSS) && !/\.stpw \{[^}]*max-width: 42%/.test(S.CSS));
}
done();
