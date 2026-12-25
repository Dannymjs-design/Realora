// 1.64.5 — the review of the change: one check a finding, each failing on the build before its fix. Made-up fixtures.
//   node tests/v1645_review_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const load = (names, store = {}, opts = {}) => load0(names, store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const SRC = fs.readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

{ // F1: the minutes left at a break between periods are not a "short night" (the 1st half's 0:00 read as the 2nd half begun)
  const M = load(['minutesFromHere']);
  const A = 11, H = 22, tk = t => (t === A ? 'ATA' : 'LEC');
  const St = { id: 1100, displayName: 'ATA One', firstName: 'ATA', lastName: 'One', position: 'G', teamId: A };
  const row = (min, pf) => ({ playerId: St.id, teamId: A, player: St, position: 'G', started: 1, minutes: min, seconds: 0, didNotPlay: false, statValues: sv({ min, pts: 4, pf }) });
  const logOf = m => ({ playerBoxScores: Array.from({ length: 10 }, () => ({ played: true, minutes: m, started: 1, gameResultLabel: 'W 70-64', statValues: sv({ min: m }) })) });
  const at = (per, mm, so, pf, sport) => { const d = { live: true, game: { id: 1, sport, status: 'inprogress', period: per, timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 35, homeTeamScore: 33 }, teamIds: [A, H], key: [St], feeds: [logOf(32)], stats: { playerBoxScores: [row(so, pf)], stats: { injuries: [] } } }; return M.minutesFromHere(d, { tk, sport, game: d.game }).join(' | '); };
  const brk = at(1, 0, 8, 2, 'ncaam'), nba = at(2, 0, 10, 3, 'nba'), h2 = at(2, 19, 9, 2, 'ncaam');
  check('at the half (1st half 0:00), 8 minutes of a usual 32 with 2 fouls: about 24, no "short night"', /about 24 total/.test(brk) && !/short night/.test(brk), brk);
  check('…the NBA at the half (2nd quarter 0:00) the same', !/short night/.test(nba), nba);
  check('…the 2nd half begun with him still on 9 minutes: a short night, as before', /short night/.test(h2), h2);
}

{ // F2: PER-PLAY EFFICIENCY's "tonight it faces" grades tonight's opponent as SCORING BASELINE does (its record in the game row)
  const S = load(['brief', 'moreReadings', 'playReadings', 'fixCover', 'READING_SYSTEM', 'diag']);
  const A = 11, H = 22, NOW = new Date('2026-12-02T23:30:00Z');
  const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
  const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
  const days = n => new Date(+NOW - n * 864e5).toISOString();
  const P = (id, name, position) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: A });
  const row = (p, tid, o) => ({ playerId: p.id, teamId: tid, player: p, position: p.position, started: null, statValues: sv(o) });
  const mkGame = (id, tid, o) => {
    const opp = o.opp, us = 24, them = 20;
    const mine = { teamId: tid, statValues: sv(o.tb) }, theirs = { teamId: opp, statValues: sv(o.otb) };
    return { meta: { id, sport: 'ncaaf', season: 2026, status: 'final', isClosed: true, dateTime: days(o.ago), homeTeamId: opp, awayTeamId: tid, homeTeamScore: them, awayTeamScore: us, homeWins: o.rec[0], homeLosses: o.rec[1], awayWins: 5, awayLosses: 5 },
      full: { gameBoxScore: { teamBoxScores: [mine, theirs], periods: [] }, playerBoxScores: [...o.rows, ...o.orows].map(r => (r.teamId === 'opp' ? { ...r, teamId: opp } : r)), metadata: {} } };
  };
  const qb = P(1, 'QB One', 'QB'), rb = P(2, 'RB One', 'RB'), oq = P(91, 'Opp Qb', 'QB'), ob = P(92, 'Opp Back', 'RB');
  const rows = [row(qb, A, { 'c/att': '20/30' }), row(rb, A, { car: 30 })], orows = [{ ...row(oq, 0, { 'c/att': '20/30' }), teamId: 'opp' }, { ...row(ob, 0, { car: 30 }), teamId: 'opp' }];
  const Y = { strong: [300, 360], mid: [390, 300] }, kinds = ['strong', 'strong', 'strong', 'mid', 'mid', 'mid'];
  const games = kinds.map((k, i) => mkGame(400 + i, A, { ago: 7 * (i + 1), opp: 700 + i, rec: k === 'strong' ? [8, 2] : [3, 7], tb: { yds: Y[k][0] }, otb: { yds: Y[k][1] }, rows, orows }));
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport: 'ncaaf', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], homeWins: 9, homeLosses: 2, awayWins: 6, awayLosses: 5 };
  const d = { game, live: false, stats: null, teamIds: [A, H], deep, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {} },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
  const br = S.brief(d), sb = sec(br, 'SCORING BASELINE'), pe = sec(br, 'PER-PLAY EFFICIENCY');
  const base = (sb.match(/ATA faces an? ([a-z ]+?) opponent/) || [])[1], tn = (pe.match(/tonight it faces (?:an? )?([a-z ]+)/) || [])[1] || '';
  check('LEC 9-2 tonight: SCORING BASELINE and PER-PLAY EFFICIENCY both call it strong', base === 'strong' && /^strong/.test(tn), { base, tn });
}

{ // NHL: a who-wins question that counts overtime and the shoot-out is the winner, never "is there a shoot-out"
  const Q = load(['trackPick', 'cur']);
  const T = [{ id: 1, key: 'NYR', name: 'Rangers' }, { id: 2, key: 'NJD', name: 'Devils' }];
  const g = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const rec = { sport: 'nhl', at: Date.now() - 3600e3, names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.9, home: 3.2 }, period_points: [], winner: { team: 'NJD', win_probability: 55 }, team_picks: [], player_props: [] } };
  Object.assign(Q.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nhl' });
  const tr = (market, pick) => Q.trackPick({ market, pick, team: 'game', counts: 'score', confidence: 70, reason: 'r' }, false, rec, g, []);
  const w = tr('NJD to Win (incl. OT and Shootout)', 'Yes'), so = tr('Game Decided by Shootout', 'No');
  // (1.70.1 (n)'s first build: regulation's margin from the pull walk — the extra attacker ties some one-goal games late: NJD to win 75% → 74%, the
  //  shoot-out 8% → 10%; a side up 1 with 30:00 left won 74% / 71% of two seasons' games, 8.5% / 11.2% of them went to a shoot-out)
  // (1.70.1 (n): the 3rd walked by the game's state — a level game colder late, more of them reach overtime: NJD to win 74% → 73%, the
  //  shoot-out 10% → 11%, inside the two seasons' figures above)
  check('"NJD to Win (incl. OT and Shootout) · Yes", NJD up 1: priced as the winner (73% — 75% before 1.70.1 (n)\'s first build, 74% in it), not as a shoot-out', w && Math.round(w.p * 100) === 73 && !/shoot-out/.test(w.txt || ''), w && [w.p, w.txt]);
  // (1.70.1 (n), N3 of its re-review: the regular season's overtime measured — 64 in 100 level overtimes decided in it on two seasons, not
  //  1.29's 57 —, so fewer reach the shoot-out: No 88.8% → 90.5%)
  check('…"Game Decided by Shootout · No" is still the shoot-out (90–91% — 92% before 1.70.1 (n)\'s first build, 90% in it, 89% before the overtime was measured)', so && so.p > 0.9 && so.p < 0.912 && /shoot-out/.test(so.txt || ''), so && [so.p, so.txt]);
}

{ // dropSettled at the half: a question comparing parts or joining one to the whole game stays; a part that is over goes
  const Q = load(['dropSettled', 'cur']);
  const T = [{ id: 1, key: 'SAS', name: 'Spurs' }, { id: 2, key: 'CLE', name: 'Cavaliers' }];
  const names = { a: ['SAS', 'Spurs'], h: ['CLE', 'Cavaliers'] };
  const g = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: 'Halftime', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 60, homeTeamScore: 55, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  Object.assign(Q.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], sport: 'nba' });
  const mk = (m, p) => ({ market: m, pick: p, confidence: 70, team: 'game', counts: 'score', reason: '' });
  const pred = { team_picks: [mk('Highest Scoring Half', '1st Half'), mk('Highest Scoring Quarter', '2nd Quarter'), mk('1st Half / Full Time', 'SAS / SAS'), mk('1st Half Moneyline', 'SAS'), mk('Total Points', 'Over 220.5')], player_props: [] };
  Q.dropSettled(pred, g, names, 'nba', 0.5);
  const kept = pred.team_picks.map(t => t.market);
  check('the highest-scoring half and quarter and HT / FT stay; the 1st half\'s moneyline goes', kept.join('|') === 'Highest Scoring Half|Highest Scoring Quarter|1st Half / Full Time|Total Points' && pred.removed === 1, kept);
}

{ // a combo's yes / no is folded with its total only when it is a side and a total and nothing else
  const Q = load(['tagBets', 'cur', 'settings'], { settings: { minConf: 60 } });
  const mk = (m, p, c) => ({ market: m, pick: p, confidence: c, team: 'game', counts: 'score', reason: '' });
  const soc = { team_picks: [mk('Double Chance & Total Goals', 'LIV or Draw & Over 2.5', 92), mk('Result & Total Goals', 'LIV & Over 2.5', 88), mk('LIV & BTTS & Over 2.5', 'Yes', 87), mk('LIV to Win to Nil & Over 2.5', 'Yes', 86)], player_props: [] };
  Q.tagBets(soc, { a: ['LIV', 'Liverpool'], h: ['LEE', 'Leeds'] }, 'soccer');
  const bb = { team_picks: [mk('Moneyline & Total', 'DUKE & Over 147.5', 90), mk('DUKE by 20+ & Over 147.5', 'Yes', 87)], player_props: [] };
  Q.tagBets(bb, { a: ['CAMP', 'Campbell'], h: ['DUKE', 'Blue Devils'] }, 'ncaam');
  const k = t => (t.yn_bet && t.yn_bet.k) || null;
  check('double chance, both to score and to nil joined to a total: no combo key of their own', !k(soc.team_picks[0]) && !k(soc.team_picks[2]) && !k(soc.team_picks[3]), soc.team_picks.map(k));
  check('…"LIV & Over 2.5" keeps its key', k(soc.team_picks[1]) === 'combo|a|over|2.5', k(soc.team_picks[1]));
  check('…"DUKE by 20+ & Over 147.5" has none; "Moneyline & Total · DUKE & Over 147.5" keeps its', !k(bb.team_picks[1]) && k(bb.team_picks[0]) === 'combo|h|over|147.5', bb.team_picks.map(k));
}

{ // NHL: an empty-net goal is settled for the game; a side's empty-net goal is never settled by the other side's
  const Q = load(['trackPick', 'cur']);
  const T = [{ id: 1, key: 'NYR', name: 'Rangers' }, { id: 2, key: 'NJD', name: 'Devils' }];
  const g = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 30, awayTeamScore: 2, homeTeamScore: 4, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const rec = { sport: 'nhl', at: Date.now() - 3600e3, names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.9, home: 3.2 }, period_points: [], winner: { team: 'NJD', win_probability: 55 }, team_picks: [], player_props: [] } };
  const sk = (tid, id, n) => ({ playerId: id, teamId: tid, position: 'C', player: { firstName: 'A', lastName: 'P' + id }, statValues: sv({ g: String(n), a: '0' }) });
  const gk = (tid, id, s) => ({ playerId: id, teamId: tid, position: 'G', player: { firstName: 'G', lastName: 'K' + id }, statValues: sv({ 'sv/s': s }) });
  const box = [sk(1, 11, 1), sk(1, 12, 1), gk(1, 13, '25/28'), sk(2, 21, 2), sk(2, 22, 2), gk(2, 23, '28/30')]; // NJD's 4th goal into the empty net
  Object.assign(Q.cur, { game: g, livePeriods: [], liveBox: box, liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nhl' });
  const tr = (market, team) => Q.trackPick({ market, pick: 'Yes', team, counts: 'other', confidence: 70, reason: 'r' }, false, rec, g, box);
  const any = tr('Empty Net Goal Scored', 'game'), nyr = tr('NYR Empty Net Goal', 'NYR'), nyr2 = tr('Rangers to Score an Empty Net Goal', 'NYR');
  check('"Empty Net Goal Scored · Yes" after NJD\'s empty-netter: won', any && any.done === 'won', any && [any.p, any.done]);
  check('…"NYR Empty Net Goal · Yes" / "Rangers to Score an Empty Net Goal · Yes" are not won by NJD\'s', !(nyr && nyr.done === 'won') && !(nyr2 && nyr2.done === 'won'), [nyr && nyr.done, nyr2 && nyr2.done]);
}

{ // the blowout's rest for a starter never goes above his own minutes as the lead shrinks (no "the bench plays" on a starter)
  const Q = load(['blowRest', 'blowTxt']);
  const A = 11, H = 22;
  const mkRow = (id, tid, st, min) => ({ playerId: id, teamId: tid, player: { id, displayName: 'P' + id }, started: st, statValues: sv({ min, pts: 10 }) });
  const box = [1, 2, 3, 4, 5].map(i => mkRow(100 + i, A, 1, 20)).concat([6, 7, 8].map(i => mkRow(100 + i, A, 0, 8))).concat([1, 2, 3, 4, 5].map(i => mkRow(200 + i, H, 1, 20)));
  const rec = { sport: 'ncaam', live: { away: 60, home: 33 }, fracRaw: 0.5, frac: 0.5 };
  const fs2 = [[27, 20], [25, 14], [22, 14], [20, 14], [19, 14], [17, 12], [15, 12]].map(([lead, m]) => {
    const g = { id: 1, sport: 'ncaam', period: 2, timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 33 + lead, homeTeamScore: 33 };
    const f = Q.blowRest(rec, g, box, box[0], 'ncaam'); return { lead, f: +f.toFixed(2), t: Q.blowTxt(f) };
  });
  check('a starter read at a 27-point lead: never over ×1 as it shrinks, never "the bench plays"', fs2.every(x => x.f <= 1 && !/bench plays/.test(x.t)), fs2);
}

{ // watching lines: two players with one surname, and both teams' counts, are never folded into one
  const Q = load(['watchHtml', 'tagBets', 'cur', 'settings'], { settings: { minConf: 60 } });
  const names = { a: ['SAS', 'Spurs'], h: ['CLE', 'Cavaliers'] };
  Q.cur.data = { sport: 'nba', names, at: Date.now(), pred: {} }; Q.cur.sport = 'nba';
  const props = [
    { player: 'Devin Vassell', market: 'Threes', pick: 'over', line: '2.5', confidence: 55, reason: '' },
    { player: 'Devin Vassell', market: '3+ Threes', pick: 'over', line: '3+', confidence: 52, reason: '' },
    { player: 'Jalen Williams', market: 'Rebounds', pick: 'over', line: '5.5', confidence: 55, reason: '' },
    { player: 'Jaylin Williams', market: 'Rebounds', pick: 'over', line: '5.5', confidence: 52, reason: '' },
  ];
  const team = [
    { market: 'SAS Rebounds', pick: 'Over 44.5', confidence: 55, team: 'SAS', counts: 'rebounds', reason: '' },
    { market: 'CLE Rebounds', pick: 'Over 44.5', confidence: 52, team: 'CLE', counts: 'rebounds', reason: '' },
  ];
  const pred = { team_picks: team, player_props: props }; Q.cur.data.pred = pred; Q.tagBets(pred, names, 'nba');
  const P = strip(Q.watchHtml(props, true, '')), Tm = strip(Q.watchHtml(team, false, ''));
  check('Jalen and Jaylin Williams both listed; Vassell\'s two rungs of threes one line', /Jalen Williams/.test(P) && /Jaylin Williams/.test(P) && (P.match(/Devin Vassell/g) || []).length === 1, P);
  check('…SAS\'s and CLE\'s rebounds both listed', /SAS Rebounds/.test(Tm) && /CLE Rebounds/.test(Tm), Tm);
}

{ // "Wait for the drop": a card that is also a pick names the card drawn above it (its safer line), not the line it came from
  const S = load(['cur', 'lbBuild', 'tagBets', 'lbSeenOf'], { settings: { minConf: 60, learn: true } });
  const nm = { a: ['NYR', 'New York Rangers', 'New York', 'Rangers'], h: ['NJD', 'New Jersey Devils', 'New Jersey', 'Devils'] };
  const now = Date.now();
  const pp = (a, h) => ({ projected_points: { away: a, home: h }, period_points: [1, 2, 3].map(i => ({ period: 'P' + i, away: +(a / 3).toFixed(2), home: +(h / 3).toFixed(2) })), player_props: [] });
  const pred = { ...pp(2.5, 3.0), team_picks: [
    { market: 'Total Goals', pick: 'Under 7.5', team: 'game', counts: 'score', confidence: 88, projection: 5.5, alt_pick: 'Under 9.5', alt_confidence: 95, alt_auto: true, reason: 'r' },
    { market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', projection: 5.5, confidence: 90, reason: 'r', alt_pick: '', alt_confidence: 0 }] };
  S.tagBets(pred, nm, 'nhl');
  const live = { sport: 'nhl', label: 'NYR @ NJD', kind: 'live', at: now - 5 * 60000, names: nm, tb: 85, frac: 0.95, fracRaw: 0.95, live: { away: 0, home: 0, period: '1', pnum: 1, clock: '17:00' }, pred };
  const g = { id: 2026020539, sport: 'nhl', season: 2027, seasonType: 'regularseason', status: 'inprogress', awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' }, dateTime: new Date(now - 30 * 60000).toISOString(), period: 1, periodName: '1st', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
  Object.assign(S.cur, { key: 'nhl:2026020539', gameId: 2026020539, sport: 'nhl', game: g, preds: { pre: null, live, half: null, live2: null }, data: live, liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }], boxAt: Date.now(), boxMom: null });
  S.lbSeenOf(S.cur.key).clear();
  const B = S.lbBuild(false), show = B.show.map(x => (x.t.promoted ? x.t.alt_pick : x.t.pick)), mid = B.wait.find(x => x.midOf);
  const nmOf = x => (x.t.promoted ? x.t.alt_pick : x.t.pick);
  // (1.84.24, the owner, Dec 25 2026, one line everywhere: the reading's two sides of the game's total are the tile's two calls, a card each, so neither waits "beside" the other)
  check('the Over and the Under of the game\'s total, a pick of the reading on both sides: the tile\'s two lines, a card each, none waiting', show.filter(x => /^Over \d/.test(x)).length === 1 && show.filter(x => /^Under \d/.test(x)).length === 1 && !mid && !B.wait.some(x => x.pct >= 85), { show, mid: mid && nmOf(mid.midOf) });
}

{ // late news: "not in net" is the NHL's goalies only — a college guard's "Confirmed starter" is no goalie
  const S = load(['lnSnap', 'lnDiff']);
  const g = { id: 1, awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'CAMP', name: 'Campbell' }, homeTeam: { key: 'DUKE', name: 'Duke' } };
  const pl = (id, f, l, det) => ({ id, teamId: 20, firstName: f, lastName: l, displayName: `${f} ${l}`, position: 'G', details: [{ text: det }] });
  const n0 = S.lnSnap({ game: g, players: { players: [pl(1, 'Tyrese', 'Proctor', 'Expected starter'), pl(2, 'Caleb', 'Foster', 'Expected starter')] } }, 'ncaam');
  const n1 = S.lnSnap({ game: g, players: { players: [pl(1, 'Tyrese', 'Proctor', 'Expected starter'), pl(2, 'Caleb', 'Foster', 'Confirmed starter')] } }, 'ncaam');
  const rec = { pred: { player_projections: [{ player: 'Tyrese Proctor', team: 'DUKE', stats: [{ stat: 'PTS', value: 15 }] }], player_props: [{ player: 'Tyrese Proctor', market: 'Points', pick: 'over', line: 13.5, confidence: 80 }] } };
  const diff = S.lnDiff(n0, n1, rec);
  check('a college guard confirmed as a starter takes no one "out of net"', !(diff || []).some(x => /not in net/.test(x.now || '')), diff);
}

{ // the games list: a void leg says why — the game not played; a prop the review left with no bet
  const S = load(['multiLegHtml', 'multiLegDone']);
  const pred = { player_props: [{ player: 'Tyrese Proctor', market: 'Points', pick: 'over', line: 13.5, confidence: 80 }], team_picks: [] };
  const l = { gi: 0, ref: 'P1', isProp: true, t: pred.player_props[0], c: 80 };
  const g1 = [{ rec: { sport: 'ncaam', pred, names: { a: 'CAMP', h: 'DUKE' }, graded: { at: 1, void: true, summary: 'Game was not played.' } }, label: 'CAMP @ DUKE', sport: 'ncaam' }];
  const g2 = [{ rec: { sport: 'ncaam', pred, names: { a: 'CAMP', h: 'DUKE' }, graded: { at: 1, picks: [{ ref: 'P1', result: 'void', actual: 'not in data' }] } }, label: 'CAMP @ DUKE', sport: 'ncaam' }];
  const a = strip(S.multiLegHtml(l, g1, 0)), b = strip(S.multiLegHtml(l, g2, 0));
  check('a game not played: "the game wasn\'t played", not "he didn\'t play"', /the game wasn't played/.test(a) && !/he didn't play/.test(a), a);
  check('…a prop the review graded void: "no bet", not "he didn\'t play"', /no bet/.test(b) && !/he didn't play/.test(b), b);
}

{ // the games list's picker: what the readings will be, said by why — the saver, or deep readings off in ⚙
  const i = SRC.indexOf("(${pickDeep() ? 'deep readings 90+");
  let seg = '';
  if (i >= 0) { let j = i + 2, depth = 1; while (j < SRC.length && depth) { j++; if (SRC[j] === '{') depth++; else if (SRC[j] === '}') depth--; } seg = SRC.slice(i + 3, j); }
  const say = (deep, saver) => { try { return new Function('pickDeep', 'saverOn', `return (${seg});`)(() => deep, () => saver); } catch (e) { return String(e); } };
  check('deep off with the saver off: "deep readings are off in ⚙"', /deep readings are off in ⚙/.test(say(false, false)), say(false, false));
  check('…with the saver on: "⚙ Cost saver"; deep on: deep readings', /Cost saver/.test(say(false, true)) && /^deep readings/.test(say(true, false)), [say(false, true), say(true, false)]);
}


// ===== the second review (the first review's fixes and DEN @ POR's)
{ // G1: a ★ line on a player who fouls out is settled at once in play — it alerts (1.64.4 alerted it at 2% "slipping")
  const sent = []; const gn = global.GM_notification; global.GM_notification = o => sent.push(String(o.text || ''));
  const recAt = Date.now() - 15 * 60e3, names = { a: ['DEN', 'Denver Nuggets', 'Denver', 'Nuggets'], h: ['POR', 'Portland Trail Blazers', 'Portland', 'Trail Blazers'] };
  const row = (id, first, last, tid, o) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last }, statValues: Object.entries(o).map(([label, value]) => ({ label, value: String(value) })) });
  const prop = { player: 'Donovan Clingan', team: 'POR', market: 'Points', line: '15.5', pick: 'over', projection: 17, range_low: 12, range_high: 22, confidence: 70, reason: '' };
  const rec = { sport: 'nba', label: 'DEN @ POR', kind: 'live2', live: { away: 96, home: 75 }, at: recAt, frac: 0.78, fracRaw: 0.78, names, pred: { projected_points: { away: 122, home: 99 }, team_picks: [], player_props: [] } };
  const store = { settings: { minConf: 60, alerts: true }, 'mine:nba:24244': { l: [{ r: recAt, ref: 'P1', p: 1, a: 0, t: prop, x: 'Donovan Clingan Points Over 15.5', c: 70, at: recAt }], rs: { [recAt]: rec }, at: Date.now() } };
  const S = load(['mbTick', 'cur', 'liveOf'], store, { doc: { hidden: true } });
  const g = { id: 24244, sport: 'nba', season: 2027, status: 'inprogress', isClosed: false, period: 4, periodName: '4', timeRemainingMinutes: 5, timeRemainingSeconds: 32, awayTeamScore: 107, homeTeamScore: 92, awayTeamId: 20, homeTeamId: 19, awayTeam: { key: 'DEN', name: 'Nuggets' }, homeTeam: { key: 'POR', name: 'Trail Blazers' }, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() };
  const box = [row(9, 'Donovan', 'Clingan', 19, { min: 27, pts: 13, reb: 8, ast: 3, pf: 6 }), row(1, 'A', 'B', 19, { min: 20, pts: 5 }), row(2, 'C', 'D', 20, { min: 20, pts: 5 }), row(3, 'E', 'F', 20, { min: 20, pts: 5 })];
  Object.assign(S.cur, { game: g, sport: 'nba', key: 'nba:24244', preds: {}, liveBox: box, liveTeamBox: [], livePeriods: null, liveInjuries: [], data: null });
  S.mbTick(); const first = sent.length; S.mbTick();
  check('G1: a ★ Over on a player who fouled out sends one alert in play, in its own words', first === 1 && sent.length === 1 && /Clingan Points Over 15\.5 — lost now \(fouled out — ends with 13\)/.test(sent[0] || ''), sent);
  global.GM_notification = gn;
}

{ // ds-most-which: "most" / "which" compare parts only when the market names none — a question wholly about one part ends with it
  const D = load(['dropSettled']);
  const mk = (m, p) => ({ market: m, pick: p, confidence: 70, team: 'game', counts: 'score', reason: '' });
  const T = [{ id: 1, key: 'SAS', name: 'Spurs' }, { id: 2, key: 'CLE', name: 'Cavaliers' }], names = { a: ['SAS', 'Spurs'], h: ['CLE', 'Cavaliers'] };
  const g = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 35, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const pred = { team_picks: [mk('Team with Most Points in 1st Quarter', 'SAS'), mk('Which team wins the 1st quarter', 'SAS'), mk('Team to Score Most 3-Pointers in 1st Quarter', 'SAS'), mk('Highest Scoring Quarter', '1st Quarter'), mk('Which quarter has the most points', '3rd Quarter')], player_props: [] };
  D.dropSettled(pred, g, names, 'nba', 30 / 48);
  const kept = pred.team_picks.map(t => t.market);
  check('the 2nd quarter: the 1st quarter\'s "most" / "which" questions are dropped, the quarters compared are kept', kept.length === 2 && kept.includes('Highest Scoring Quarter') && kept.includes('Which quarter has the most points'), kept);
  const T2 = [{ id: 1, key: 'LIV', name: 'Liverpool' }, { id: 2, key: 'LEE', name: 'Leeds' }], n2 = { a: ['LIV', 'Liverpool'], h: ['LEE', 'Leeds'] };
  const g2 = { id: 9, sport: 'soccer', status: 'inprogress', isClosed: false, period: 2, periodName: '2', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: T2[0], homeTeam: T2[1], season: 2026 };
  const p2 = { team_picks: [mk('1st Half Most Corners', 'LIV'), mk('Highest Scoring Half', '2nd Half')], player_props: [] };
  D.dropSettled(p2, g2, n2, 'soccer', 30 / 90);
  check('…soccer at 60\': "1st Half Most Corners" is dropped, "Highest Scoring Half" kept', p2.team_picks.length === 1 && p2.team_picks[0].market === 'Highest Scoring Half', p2.team_picks.map(t => t.market));
}

{ // so-guard: the shoot-out branch takes the shoot-out's question only — "Overtime/Shootout" and "OT or Shootout" are the overtime's (1.64.4)
  const T = [{ id: 1, key: 'NYR', name: 'Rangers' }, { id: 2, key: 'NJD', name: 'Devils' }], names = { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] };
  const at = st => { const Q = load(['trackPick', 'cur']); const g = { id: 77, sport: 'nhl', awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular', ...st };
    const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: 1, homeTeamScore: 0 }, { label: 'OT', sequence: 4, awayTeamScore: 1, homeTeamScore: 0 }];
    Object.assign(Q.cur, { game: g, livePeriods: per, liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nhl' });
    const rec = { sport: 'nhl', at: Date.now() - 3600e3, names, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.9, home: 3.2 }, period_points: [], winner: { team: 'NJD', win_probability: 55 }, team_picks: [], player_props: [] } };
    return (m, p) => { const r = Q.trackPick({ market: m, pick: p, team: 'game', counts: 'score', confidence: 70, reason: 'r' }, false, rec, g, []); return r ? [Math.round(r.p * 100), r.done || ''] : null; }; };
  const fot = at({ period: 4, periodName: 'Final/OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2, status: 'final', isClosed: true });
  const a = fot('Overtime/Shootout', 'Yes'), b = fot('Game goes to OT or Shootout', 'Yes'), c = fot('Game Includes Shootout', 'No'), d = fot('Game Decided by Shootout', 'No');
  check('a final in overtime: "Overtime/Shootout" and "OT or Shootout" · Yes won; "Game Includes Shootout" and "Decided by Shootout" · No won', a?.[1] === 'won' && b?.[1] === 'won' && c?.[1] === 'won' && d?.[1] === 'won', [a, b, c, d]);
}

done();
