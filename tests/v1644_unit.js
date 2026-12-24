// 1.64.4 — what the watch of Stonehill @ LSU (ncaaw, Dec 15) found. Made-up fixtures in the shape of that game; every check fails on 1.64.3.
//   node tests/v1644_unit.js
'use strict';
const { load, check, done } = require('./_script');
const NAMES = ['WIN_COMBO', 'betOf', 'trackPick', 'cur', 'minutesFromHere', 'genLines', 'h1Lean', 'hoopsModel', 'seasonOf', 'brief', 'CSS'];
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
  const a = tot(gm(3, 5, 22, 46), 18), b = tot(gm(3, 5, 22, 47), 18);
  check('one point more of lead (24 → 25 up, 15 minutes left) moves a starter\'s night by 3 minutes at most (it was 29.5 → 22)', a != null && b != null && Math.abs(a - b) <= 3, [a, b]);
  const c = tot(gm(3, 5, 22, 53), 18);
  check('31 up, 15 left: a starter who played her usual 30 in her 10 blowouts on file is not cut to a third of her rest (22)', c != null && c >= 26, c);
  // a starter who sits in blowouts: his own 10 blowouts at 20 minutes, his usual 30 → still cut hard
  const sitLog = id => ({ playerBoxScores: [...Array.from({ length: 8 }, (_, k) => ({ ...row(id, 99, 20), awayTeamScore: 50 + k, homeTeamScore: 95 })), ...Array.from({ length: 8 }, () => ({ ...row(id, 99, 40), awayTeamScore: 90, homeTeamScore: 95 }))] });
  const s0 = tot(gm(3, 5, 22, 53), 18, sitLog);
  check('…one who sits in his own blowouts (20 a blowout, 30 usual) is still cut — to under 25 at 31 up', s0 != null && s0 < 25, s0);
  const l0 = tot(gm(3, 5, 40, 46), 18);
  check('…a close game (6 up) has no cut at all', l0 != null && l0 >= 29, l0);
}

// ── D4 + D5: a side whose list on Real holds under half its games; a percentage Real keeps as 0 ─────────────────────────────────────
{
  const { mkLive } = require('./_cc146');
  const d = mkLive(2, 8, [40, 36], 0.4), sched = n => Array.from({ length: n }, (_, k) => ({ g: 9000 + k, s: 2027, sc: '80-70', o: 'W' }));
  d.teamFeeds[0].statsInfo = { games: 30, season: 2027, stats: [{ label: 'ppg', value: '57.9', rank: 307 }, { label: 'oppg', value: '74.3', rank: 324 }, { label: 'ofg%', value: '.0', rank: 1 }, { label: 'fg%', value: '38.6', rank: 255 }] };
  d.flow.sched = { 11: sched(12), 22: sched(12) }; // (ATA: 12 of 30 on Real's schedule; LEC: no season count of its own)
  const b = S.brief(d), txt = typeof b === 'string' ? b : String(b?.text || '');
  check('its rest is said not known — never "N day(s) since last game" off a list that lacks most of its games', /ATA: rest not known — Real lists only 12 of its 30 games this season/.test(txt) && !/ATA: \d+ day\(s\) since last game/.test(txt), (txt.match(/^ATA: .*$/m) || [''])[0]);
  check('…⚠ DATA COVERAGE says so, with its season\'s numbers', /⚠ DATA COVERAGE: Real lists only 12 of ATA's 30 games this season[^\n]*57\.9 scored and 74\.3 allowed/.test(txt), (txt.match(/⚠ DATA COVERAGE.*$/m) || [''])[0]);
  check('…the other side, whose list holds its season, is said as before', /^LEC: \d+ day\(s\) since last game/m.test(txt) && !/Real lists only \d+ of LEC/.test(txt));
  check('D5: "ofg% .0 (#1)" is left out; "fg% 38.6 (#255)" stays', !/ofg% \.0/.test(txt) && /fg% 38\.6 \(#255\)/.test(txt), (txt.match(/^ATA season.*$/m) || [''])[0]);
  // (review) a side whose schedule holds its season — 52 of 52 — whatever the recent-games list's few: no warning, its rest as before;
  // a side 12 of 14: not under half — its rest as before
  const d2 = mkLive(2, 8, [40, 36], 0.4);
  d2.teamFeeds[1].statsInfo = { games: 52, season: 2027, stats: [{ label: 'ppg', value: '110' }, { label: 'oppg', value: '108' }] }; d2.teamFeeds[0].statsInfo = { games: 14, season: 2027, stats: [] };
  d2.flow.sched = { 11: sched(12), 22: sched(52) };
  const t2 = (() => { const b2 = S.brief(d2); return typeof b2 === 'string' ? b2 : String(b2?.text || ''); })();
  check('…a side whose schedule holds all 52 of its games (the recent-games list holds 12): no ⚠ DATA COVERAGE, its rest as before', !/DATA COVERAGE: Real lists only/.test(t2) && /^LEC: \d+ day\(s\) since last game/m.test(t2), (t2.match(/DATA COVERAGE.*$/m) || [''])[0]);
  check('…a side with 12 of its 14 listed is not "under half": its rest as before', /^ATA: \d+ day\(s\) since last game/m.test(t2), (t2.match(/^ATA: .*$/m) || [''])[0]);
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
  const g = S.genLines(pred, { sport: 'ncaaw', names, T: 60, h1: n => h1[n] || null });
  const p = (g?.props || []).find(x => /^1st Half Points/.test(x.market));
  check('a starter who scores 59% of her points in 1st halves (12 games): her 1st Half Points from more than her side\'s 50% (10.7)', p && +p.projection >= 12, p && [p.projection, p.reason]);
  check('…its reason says so', p && /her own lean to 1st halves \(59% of her points in 12 games/.test(p.reason), p && p.reason);
  const g0 = S.genLines(pred, { sport: 'ncaaw', names, T: 60 });
  const p0 = (g0?.props || []).find(x => /^1st Half Points/.test(x.market));
  check('…with no lean on file, the side\'s share as before (10.7)', p0 && Math.abs(+p0.projection - 10.7) < 0.05, p0 && p0.projection);
  // h1Lean from the play-by-play summaries' ph: [side, 1st-half pts, makes, shots, 2nd-half pts, makes, shots]
  const pbp = {}; for (let k = 0; k < 12; k++) pbp[1000 + k] = { a: 284, h: 99, ph: { 7: ['h', 13, 5, 9, 8, 3, 7], 8: ['h', 30, 0, 0, 40, 0, 0], 9: ['a', 20, 0, 0, 30, 0, 0] } };
  const L = S.h1Lean({ extra: { pbp }, players: { players: [{ id: 7, firstName: 'Mikaylah', lastName: 'Williams' }, { id: 8, firstName: 'Bench', lastName: 'Player' }] } }, { id: 401912975 });
  const w = L.get('Mikaylah Williams');
  check('h1Lean: 13 of her 21 in 1st halves against her side\'s 43 of 91 — a lean above 1, shrunk by her 12 games', w && w.n === 12 && w.r > 1.15 && w.r < 1.35 && Math.abs(w.own - 13 / 21) < 1e-9, w);
  check('…a player under her side\'s split leans under 1', L.get('Bench Player') && L.get('Bench Player').r < 1, L.get('Bench Player'));
}

// ── (hardening) at the break, a player Real's box has scoring more than tonight's play by play counted is never "cold" ──────────────
{
  const Z = load(['askedReadings'], {});
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
  const Sx = () => ({ pts: [20, 20, 20, 20], fgm: [8, 8, 8, 8], fga: [15, 15, 15, 15], tpm: [2, 2, 2, 2], tpa: [5, 5, 5, 5] }), pbp = {};
  for (let i = 0; i < 6; i++) pbp[301 + i] = { a: A, h: 900 + i, ended: true, S: { a: Sx(), h: Sx() }, ph: { 101: ['a', 10, 4, 8, 8, 3, 8], 102: ['a', 6, 3, 6, 6, 3, 6] } };
  const hp = (pid, nm, o) => ({ teamId: A, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: 'G', started: 1, statValues: sv(o) });
  const mk = box => ({ game: { id: 1, sport: 'ncaaw', season: 2027, status: 'inprogress', dateTime: new Date().toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: 2, periodName: '', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 30 },
    live: true, stats: { playerBoxScores: box }, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [{ id: 101, firstName: 'P', lastName: 'Cold' }, { id: 102, firstName: 'P', lastName: 'Steady' }] },
    extra: { pastTalk: {}, pbp, pbpNow: { a: A, h: H, ph: { 101: ['a', 1, 0, 1, 0, 0, 0] } } }, teamData: [{ team: T[A] }, { games: [] }, T[A], { team: T[H] }, { games: [] }, T[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] });
  const txt = d => { const L = []; Z.askedReadings(d, L, { tk, sport: 'ncaaw', solo: false, game: d.game, pools: {} }); return (L.join('\n').match(/TONIGHT cold[^\n]*/) || [''])[0]; };
  const short = txt(mk([hp(101, 'Cold', { min: 14, pts: 9, fg: '3/5' }), hp(102, 'Steady', { min: 12, pts: 7, fg: '3/6' })]));
  check('at the break, Real\'s box has P Cold on 9 and P Steady on 7: neither is "cold" off a play by play that holds 1 and none of them', !/P Cold|P Steady/.test(short), short);
  const real = txt(mk([hp(101, 'Cold', { min: 14, pts: 1, fg: '0/1' }), hp(102, 'Steady', { min: 12, pts: 0, fg: '0/0' })]));
  check('…when the box agrees (1 and 0), both are cold as before', /P Cold 1 on 0\/1/.test(real) && /P Steady 0 on 0\/0/.test(real), real);
}

// ── D8: the LIVE line wraps rather than clip Real's notice to a sliver (the stylesheet; the browser check is tests/v1644.js) ────────
{
  check('the LIVE line may wrap (rows 4px apart — review: a row-gap before the gap shorthand was reset to 8px); the score and the period never wrap inside; the notice is never held to 42%', /\n    \.live\{(?![^}]*(?:nowrap|flex|overflow))[^}]*\}/.test(S.CSS) /* (1.82.0, the look: one quiet line of text, which wraps by itself — no box, no gaps to set) */ && /\.live \.sc ?\{[^}]*white-space: ?nowrap/.test(S.CSS) && /\.live \.per ?\{[^}]*white-space: ?nowrap/.test(S.CSS) && !/\.stpw \{[^}]*max-width: 42%/.test(S.CSS));
}
done();
