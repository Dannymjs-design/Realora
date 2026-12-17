// 1.31 — the readings the misses asked for (the 🔧 report's READINGS THE MISSES ASKED FOR after 1.30), each with its numbers worked out
// by hand: basketball (SECOND HALF AFTER THE FIRST, RUNS & BIG QUARTERS, FRONTCOURT, BOARDS & ROTATION, FOULS & FREE THROWS FOR AND
// AGAINST, WHO SCORES WHEN THE TEAM SHOOTS WELL, SCORING FLOOR, RETURN FROM TIME OFF, SHOT SHARE TONIGHT), hockey (SHOT SHARE, SHOT
// TOTALS & BIG LEADS, HITS, PACE & SCORE STATE, PERIOD ENDS), soccer (LEADS & HOW EACH SIDE HOLDS THEM, LATE IN A LEVEL MATCH, HALF-TIME
// CHANGES, CARDS BY PLAYER); the two new summary fields (bn — basketball's biggest swing in a few minutes; qo — soccer's shots on target
// by quarter of an hour); every sport with nothing on file says nothing and crashes nothing; the season-feed rows' lines are never read;
// the learner's asks are filed under the sections that now cover them; both prompts name every section.
// The boxes, logs, timelines and summaries below are made up but shaped like Real's. Plain Node, no installs; the real script through
// tests/_script.js.
const { load, check, done } = require('./_script');
const S = load(['askedReadings', 'brief', 'pbpSummary', 'pbpExtras', 'diag', 'READING_SYSTEM', 'FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'fixBuilt', 'noteFix', 'getLearn']);
const A = 11, H = 22;
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const NOW = new Date('2026-12-02T23:30:00Z');
const days = n => new Date(+NOW - n * 864e5).toISOString();
const NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
// every season-feed row carries Real's lines; a Proxy records any read of them (the readings must never touch one)
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });
const metaRow = (id, t, home, us, them, ago, o = {}) => watch({ id, sport: o.sport || 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : o.opp ?? 900 + id, awayTeamId: home ? o.opp ?? 900 + id : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: o.opp ?? 900 + id, key: 'O' + (o.opp ?? 900 + id) }, awayTeam: home ? { id: o.opp ?? 900 + id, key: 'O' + (o.opp ?? 900 + id) } : T[t],
  awayTeamRank: home ? o.rank ?? null : null, homeTeamRank: home ? null : o.rank ?? null, pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => {
  const metas = o.metas || [];
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), avg = a => a.reduce((x, y) => x + y, 0) / a.length;

// ===================================================================== basketball
// a flow summary in flowSummary's shape from period scores [[for, against] × periods]
const flowOf = (id, tid, home, parts, ago, extra = {}) => {
  const P = parts.length, cumMe = [[0, 0]];
  for (const [f, a] of parts) { const l = cumMe[cumMe.length - 1]; cumMe.push([l[0] + f, l[1] + a]); }
  const toAH = x => (home ? [x[1], x[0]] : [x[0], x[1]]), cum = cumMe.map(toAH);
  const tl = Array.from({ length: 17 }, (_, k) => { const x = (k / 16) * P, i = Math.min(P - 1, Math.floor(x)), w = x - i; return toAH([cumMe[i][0] + (cumMe[i + 1][0] - cumMe[i][0]) * w, cumMe[i][1] + (cumMe[i + 1][1] - cumMe[i][1]) * w]); });
  return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: parts.map((_, k) => ['1st', '2nd', '3rd', '4th'][k]), cum, fin: cum[P], tl, ...extra };
};
{
  // ATA's last 10 timelines (away in all): two 15+ leads at the half, three slow starts, five even games
  const parts = [
    [[30, 20], [30, 20], [20, 30], [25, 25]], // up 20 at the half; 2nd half 45-55 (−10); 4th quarter 25-25 at +10
    [[30, 22], [28, 20], [25, 25], [25, 25]], // up 16; 2nd half 50-50
    ...[0, 1, 2].map(() => [[18, 25], [20, 25], [29, 25], [29, 25]]), // slow: 38 in the 1st half, 58 in the 2nd; 4th quarter 29-25 trailing by 8
    ...[0, 1, 2, 3, 4].map(() => [[25, 25], [25, 25], [25, 25], [25, 25]]),
  ];
  const sums = {}, per = [];
  parts.forEach((p, k) => { sums['a' + k] = flowOf(k, A, false, p, k + 1); per.push('a' + k); });
  const d = mkD('nba', { flow: { sched: {}, perTeam: { [A]: per, [H]: [] }, sums } });
  const txt = asked(d), s2 = sec(txt, 'SECOND HALF AFTER THE FIRST');
  // usual 1st half (60+58+38·3+50·5)/10 = 48.2, 2nd (45+50+58·3+50·5)/10 = 51.9; the game's 1st half (100+100+88·3+100·5)/10 = 96.4, 2nd (100+100+108·3+100·5)/10 = 102.4
  check('SECOND HALF AFTER THE FIRST: the usual halves — its own 48.2 / 51.9, the game\'s 96.4 / 102.4', /ATA \(last 10\): its own points 48\.2 in the 1st half, 51\.9 in the 2nd · the game's 1st half 96\.4, 2nd half 102\.4/.test(s2), line(s2, /ATA \(last[^\n]*/));
  // slow: 6+ under 48.2 → the three 38s; their 2nd half 58.0 = +6.1 on 51.9, above it in all three
  check('…slow starts (its 1st half 6+ under its usual — 3 games): the 2nd half 58.0, +6.1 on its usual, above it in 3/3', /slow starts \(its 1st half 6\+ under its 48\.2 — 3 games\): the 2nd half 58\.0 \(\+6\.1 on its usual 2nd half\), above its usual in 3\/3/.test(s2), s2);
  // up 15+ at the half: +20 (2nd half −10) and +16 (0) → outscored by 5+ once, within 4 once, average −5.0
  check('…up 15+ at the half (2): outscored the other side by 5+ in 0, within 4 in 1, outscored by 5+ in 1 (−5.0 on average)', /up 15\+ at the half \(2\): the 2nd half — it outscored the other side by 5\+ in 0, within 4 either way in 1, was outscored by 5\+ in 1 \(-5\.0 on average\)/.test(s2), s2);
  // the 4th quarter: usual (25·7 + 29·3)/10 = 26.2 for, 25.0 against; trailing by 1–8 going in: the three slow starts 29-25; within 3: the five even games
  check('…the 4th quarter by the score going in: usual 26.2-25.0, trailing by 1–8 (3) 29.0-25.0, within 3 (5) 25.0-25.0', /the 4th quarter by the score going into the 4th \(its usual 26\.2-25\.0, its points first\): trailing by 1–8 \(3\) 29\.0-25\.0 · within 3 \(5\) 25\.0-25\.0/.test(s2), s2);
  check('…no low-scoring 1st-half line (none of the 1st halves is 10+ under the usual 96.4)', !/after a low-scoring 1st half/.test(s2));
  check('…no league line with 10 games on file (it needs 60)', !/All NBA games on file/.test(s2) && clean(s2));
  // RUNS & BIG QUARTERS: the +20 game won the 1st and 2nd by 10 and lost the 3rd by 10; nothing else reaches 10
  const rq = sec(txt, 'RUNS & BIG QUARTERS');
  // biggest quarter margin a game: 10, 8, 7, 7, 7, 0×5 → 3.9
  check('RUNS & BIG QUARTERS: won a quarter by 10+ in 1 game (1st 1, 2nd 1), lost one in 1 (3rd 1), 1/10 either way; biggest quarter margin 3.9 a game', /ATA \(last 10\): won a quarter by 10\+ in 1\/10 games \(2 in all: 1st 1, 2nd 1, 3rd 0, 4th 0\), lost one by 10\+ in 1 \(1 in all: 1st 0, 2nd 0, 3rd 1, 4th 0\) · a 10\+ quarter either way in 1\/10 · its biggest quarter margin either way 3\.9 a game/.test(rq), rq);
  // play by play: three summaries with runs (ATA away), two with bn
  const pbp = { 101: { a: A, h: 900, run: { a: 12, h: 6 }, bn: { a: [14, 20, 6, 10], h: [8, 12, 4, 30] } }, 102: { a: A, h: 901, run: { a: 8, h: 10 }, bn: { a: [18, 22, 4, 40], h: [6, 10, 4, 3] } }, 103: { a: A, h: 902, run: { a: 16, h: 9 } } };
  const t2 = asked(mkD('nba', { flow: { sched: {}, perTeam: { [A]: per, [H]: [] }, sums }, extra: { pbp } })), rq2 = sec(t2, 'RUNS & BIG QUARTERS');
  // runs: (12+8+16)/3 = 12.0 made, (6+10+9)/3 = 8.3 allowed; 10+ made 2/3, allowed 1/3; 15+ made 1, allowed 0; the 6-minute swing: (14+18)/2 = 16.0 for, (8+6)/2 = 7.0 against; 15+ for 1/2, against 0/2
  check('…play by play: biggest unanswered run 12.0 (other side 8.3), 10+ made 2/3, allowed 1/3, 15+ 1 and 0; the 6-minute swing +16.0 for, +7.0 against (15+ for 1/2)', /play by play \(last 3\): its biggest unanswered run 12\.0 a game \(the other side's 8\.3\) — 10\+ made in 2\/3, allowed in 1\/3; 15\+ made 1, allowed 0 · its biggest 6-minute swing \(2 games with it\): \+16\.0 for, \+7\.0 against — 15\+ for in 1\/2, against in 0\/2/.test(rq2), rq2);
  check('…the three sections read clean', clean(s2) && clean(rq) && clean(rq2));
}

// the games read in full: 8 a side's roster (G, G, F, F, C, G, F, C), the opponent five
const POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C'];
const roster = t => NAMES.map((n, k) => ({ id: t * 100 + k, displayName: `${tk(t)} ${n}`, firstName: tk(t), lastName: n, position: POS[k] }));
const R = { [A]: roster(A), [H]: roster(H) };
const BASE = { min: [34, 32, 30, 28, 32, 20, 18, 16], reb: [4, 3, 6, 7, 10, 2, 3, 5], oreb: [0, 0, 0, 0, 3, 0, 0, 2], pf: [2, 3, 2, 4, 3, 1, 2, 3] };
const prow = (t, p, k, o = {}) => ({ playerId: p.id, teamId: t, player: p, position: p.position, started: k < 5 ? 1 : 0, minutes: o.min ?? BASE.min[k], seconds: 0, didNotPlay: false,
  statValues: sv({ min: o.min ?? BASE.min[k], pts: o.pts ?? 10, reb: o.reb ?? BASE.reb[k], oreb: BASE.oreb[k], dreb: (o.reb ?? BASE.reb[k]) - BASE.oreb[k], ast: 2, fg: o.fg ?? '4/9', '3fg': o.t3 ?? '1/3', fts: '2/2', pf: o.pf ?? BASE.pf[k] }) });
const hoopsGame = (id, t, home, us, them, ago, hot) => {
  const opp = 900 + id, rows = R[t].map((p, k) => prow(t, p, k, k === 0 ? { pts: hot ? 30 : 18, fg: hot ? '12/18' : '7/20' } : { fg: hot ? '4/9' : '4/10' }));
  const orows = [0, 1, 2, 3, 4].map(k => ({ playerId: opp * 10 + k, teamId: opp, player: { id: opp * 10 + k, displayName: `Opp ${k}` }, position: 'G', started: 1, minutes: 30, didNotPlay: false, statValues: sv({ min: 30, pts: 18, reb: 7, pf: [4, 4, 4, 3, 3][k] }) }));
  const fgm = hot ? 40 : 35, fga = hot ? 81 : 90;
  const mine = { teamId: t, statValues: sv({ fg: `${fgm}/${fga}`, fts: '15/20', oreb: 5 }) }, theirs = { teamId: opp, statValues: sv({ fg: '38/85', fts: '12/16', oreb: 6 }) };
  return { meta: metaRow(id, t, home, us, them, ago), full: { gameBoxScore: { teamBoxScores: home ? [theirs, mine] : [mine, theirs] }, playerBoxScores: [...rows, ...orows], metadata: {} } };
};
{
  const games = [hoopsGame(201, A, false, 100, 90, 1, true), hoopsGame(202, A, true, 100, 90, 3, true), hoopsGame(203, A, false, 88, 86, 5, false), hoopsGame(204, A, true, 88, 86, 7, false), hoopsGame(205, A, false, 88, 95, 9, false), hoopsGame(206, A, true, 88, 95, 11, false),
    ...[0, 1, 2, 3].map(k => hoopsGame(301 + k, H, k % 2 === 0, 90, 92, 2 + 2 * k, false))];
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  // six more of ATA's results with no box (SCORING FLOOR reads the scores only), two against ranked sides
  metas.push(metaRow(401, A, true, 95, 90, 13), metaRow(402, A, false, 102, 99, 15, { rank: 5 }), metaRow(403, A, true, 76, 90, 17, { rank: 12 }), metaRow(404, A, false, 110, 100, 19), metaRow(405, A, true, 91, 93, 21), metaRow(406, A, false, 84, 98, 23));
  const players = [{ id: A * 100 + 4, injuryStatus: 'Out' }];
  const d = mkD('nba', { deep, metas, players });
  const txt = asked(d);
  // FRONTCOURT: 40 boards a game (offensive 5 — Five's 3 and Eight's 2), the other side's 35; available: 41 + 47 missed shots, 0.44 × (5 + 4) missed free throws → 6 games, 4 with the cold 35/90: (49·2... see below)
  const fc = sec(txt, 'FRONTCOURT, BOARDS & ROTATION');
  // missed: hot (81−40) + (85−38) = 88, cold (90−35) + 47 = 102; + 0.44·9 = 3.96 → (2·91.96 + 4·105.96)/6 = 101.29
  check('FRONTCOURT: 40.0 rebounds a game (offensive 5.0), the other side\'s 35.0, the game\'s total 75.0, rebounds there to take 101.3', /ATA \(last 6 read in full\): rebounds 40\.0 a game \(offensive 5\.0\), the other side's 35\.0 · the game's total 75\.0 \(P25–P75 75–75\) · rebounds there to take \(both sides' missed shots \+ 0\.44 × missed free throws\) 101\.3 a game/.test(fc), line(fc, /ATA \(last[^\n]*/));
  // bigs: Five (C) 10 of 40 = 25%, 3 of 5 offensive = 60%; Eight (C) 5 of 40 = 12.5% → 13%, 2 of 5 = 40%
  check('…the bigs: Five C 32.0 min, 10.0 reb (25%, 60% of the offensive), Eight C 16.0 min, 5.0 reb (13%, 40%)', /bigs: ATA Five C 32\.0 min, 10\.0 reb \(25% of the team's boards in his games, 60% of the offensive\) in 6 · ATA Eight C 16\.0 min, 5\.0 reb \(13% of the team's boards in his games, 40% of the offensive\) in 6/.test(fc), fc);
  // guards One, Two, Six: 4 + 3 + 2 = 9 of 40 = 22.5% → 23% (rounded); it won the boards in all six, so no split
  check('…the guards\' share 23% (9 of 40), no won / lost split (it won the boards every game)', /the guards' share of the boards 23%(?! \()/.test(fc), fc);
  check('…the backup big: Eight in each of the last 5 — 1 different player', /the backup big each game \(the big off the bench with the most minutes; last 5\): ATA Eight ×5 — 1 different player\(s\)/.test(fc), fc);
  check('…tonight Five is listed Out — no game without him on file, said so', /TONIGHT ATA Five is listed Out — 10\.0 boards a game to share out \(0 game\(s\) without him in these, too few to show where they went\)/.test(fc), fc);
  // FOULS: ATA's players 2+3+2+4+3+1+2+3 = 20, the opponents' 18; tries 20, allowed 16; per shot 120/(2·81 + 4·90) = 0.23, allowed 96/510 = 0.19
  const fl = sec(txt, 'FOULS & FREE THROWS FOR AND AGAINST');
  check('FOULS & FREE THROWS: fouls 20.0, drawn 18.0, tries 20.0 (made 15.0), allowed 16.0, tries a shot 0.23 (allowed 0.19)', /ATA \(last 6 read in full\): fouls 20\.0 a game, drawn 18\.0 · free throws tried 20\.0 \(made 15\.0\), allowed 16\.0 · tries a shot 0\.23 \(allowed 0\.19\) · free throws tried, newest first: 20, 20, 20, 20, 20, 20/.test(fl), line(fl, /ATA \(last[^\n]*/));
  check('…by the margin: decided by 10+ (2) and closer (4), no 10+ free-throw edge (none said), the game\'s total fouls 38.0', /decided by 10\+ \(2\) 20\.0 fouls and 20\.0 free throws tried, closer \(4\) 20\.0 and 20\.0 · the game's total fouls 38\.0 \(P25–P75 38–38\)/.test(fl), fl);
  // MATCHUP: ATA (20 + LEC allows 16)/2 = 18.0; LEC (20 + 16)/2 = 18.0; fouls ATA (20 + LEC draws 18)/2 = 19.0
  check('…MATCHUP: tries ≈ 18.0 a side, fouls ≈ 19.0 a side', /MATCHUP: ATA free throws tried ≈ \(its 20\.0 \+ LEC allows 16\.0\) \/ 2 = 18\.0; LEC ≈ 18\.0 · fouls ≈ ATA 19\.0, LEC 19\.0/.test(fl), fl);
  // WHO SCORES: the best-shooting 2 are the 40/81 games (49%), the rest 35/90 (39%); team points 100 against 88 (players' sum: One 30 / 18 + 7 × 10)
  const ws = sec(txt, 'WHO SCORES WHEN THE TEAM SHOOTS WELL');
  check('WHO SCORES WHEN THE TEAM SHOOTS WELL: best 2 at 49%, the rest 39%; team 100.0 vs 88.0; One 30.0 vs 18.0 (share 30% vs 20%), Two 10.0 vs 10.0 (10% vs 11%)', /ATA \(last 6 read in full; its best-shooting 2 49% from the field, the rest 39%\): team points 100\.0 vs 88\.0 · ATA One 30\.0 vs 18\.0 \(share 30% vs 20%\) · ATA Two 10\.0 vs 10\.0 \(share 10% vs 11%\)/.test(ws), ws);
  check('…LEC (4 games) has too few for thirds: no line', !/LEC \(last/.test(ws));
  // SCORING FLOOR: ATA's 12 results 100, 100, 88×4, 95, 102, 76, 110, 91, 84 → mean 92.5; 10th percentile 84.4 → 84, 25th 88; lowest 76, 84, 88
  const sf = sec(txt, 'SCORING FLOOR');
  check('SCORING FLOOR: 92.5 on average, 10th percentile 84, 25th 88, lowest 76 / 84 / 88', /ATA \(last 12\): scored 92\.5 on average · its floor: 10th percentile 84, 25th 88 · lowest: 76 v O1303 \(2026-11-15\), 84 v O1306 \(2026-11-09\), 88 v O1\d\d\d/.test(sf), line(sf, /ATA \(last[^\n]*/));
  check('…against ranked sides (2): 89.0, lowest 76', /against ranked sides \(Real's rank on the game; 2\): 89\.0, lowest 76/.test(sf), sf);
  check('…the season-feed rows\' lines were never read (pointSpread, overUnder, moneylines)', oddsRead.size === 0, [...oddsRead]);
  check('…every section reads clean', clean(txt), txt.slice(0, 300));

  // RETURN FROM TIME OFF: One came back after missing 2 — 20, 28, 30 against 32.0 before; Two has missed the last 2 and is Questionable
  const dnp = { didNotPlay: true, minutes: 0, statValues: [] }, lg = m => ({ minutes: m, seconds: 0, statValues: sv({ min: m }) });
  const one = [30, 30, 28, 20, null, null, 32, 34, 33, 31, 32, 30].map(m => (m == null ? dnp : lg(m))), two = [null, null, 30, 30, 30, 30, 30, 30].map(m => (m == null ? dnp : lg(m)));
  const dk = mkD('nba', { key: [{ ...R[A][0], teamId: A }, { ...R[A][1], teamId: A }], feeds: [{ playerBoxScores: one }, { playerBoxScores: two }], players: [{ id: A * 100 + 1, injuryStatus: 'Questionable' }] });
  const rt = sec(asked(dk), 'RETURN FROM TIME OFF');
  // before: the six games before the absence 32, 34, 33, 31, 32, 30... oldest first 30, 32, 31, 33, 34, 32 → 32.0; back 20 / 28 / 30 → 62.5% (63), 87.5% (88), 93.75% (94)
  check('RETURN FROM TIME OFF: one return — the first game back 63% of the minutes before, the second 88%, the third 94% (few returns)', /Returns in the key players' logs \(2\+ games missed, then back; 1\): the first game back ran 63% of his minutes before the absence, the second 88%, the third 94% — few returns, read loosely/.test(rt), rt);
  check('…One\'s own: after missing 2: 20, 28, 30 min (usual 32.0)', /ATA One \(ATA\): 1 return\(s\) — after missing 2: 20, 28, 30 min \(usual 32\.0\)/.test(rt), rt);
  // Two: usual 30 → 0.625 × 30 = 18.75 → about 19
  check('…tonight Two has missed his last 2, listed Questionable — about 19 min if he plays (63% of 30.0)', /TONIGHT ATA Two \(ATA\) has missed his last 2 — listed Questionable; if he plays, a first game back has run 63% of the usual 30\.0 → about 19 min/.test(rt), rt);
  check('…One (back three games) gets no TONIGHT line', !/TONIGHT ATA One/.test(rt) && clean(rt));

  // SHOT SHARE TONIGHT (live): One 2/12 (usual share 22%, 45% from the field) is cold; Two and Three take more of the shots
  const now = [[2, 12], [6, 10], [4, 6], [2, 4], [3, 5]].map(([m, a], k) => prow(A, R[A][k], k, { fg: `${m}/${a}`, t3: '0/2' }));
  const dl = mkD('nba', { deep, metas, live: true, period: 2, trm: 3, stats: { playerBoxScores: now, gameBoxScore: { teamBoxScores: [], periods: [] } } });
  const ss = sec(asked(dl), 'SHOT SHARE TONIGHT');
  // 37 shots: One 12/37 = 32% (usual (18/81 + 20/90)/... = 22%), Two 10/37 = 27% (usual 11%: +16), Three 6/37 = 16% (+5)
  check('SHOT SHARE TONIGHT: 37 shots — One 2/12 (32%; usual 22%, 45% from the field)', /ATA tonight \(37 shots\): ATA One 2\/12, 0\/2 from three \(32% of the shots; usual 22%, 45% from the field/.test(ss), ss);
  check('…cold: One — taking more of the shots: Two (+16), Three (+5); One himself not in that list', /cold: ATA One — taking more of the shots: ATA Two \(\+16 points of share\), ATA Three \(\+5 points of share\)$/m.test(ss), ss);
  check('…not live: no SHOT SHARE TONIGHT', !/SHOT SHARE TONIGHT/.test(txt));
}

// ===================================================================== hockey
{
  // the league's play-by-play summaries: 40 games. The side with the shots after 20' keeps part of the share
  const pool = [];
  for (let i = 0; i < 40; i++) {
    const a20 = 6 + (i % 7), h20 = 12 - (i % 7), aR = 14 + (i % 7), hR = 22 - (i % 7); // after the 1st 6..12 v 12..6; the rest 14..20 v 22..16
    const two = i < 12, glA = two ? [[5, 'a', 1, []], [12, 'a', 2, []]] : [[30, 'h', 3, []]];
    const rf = two ? [i < 6 ? 5 : 3, i < 9 ? 0 : 1] : [0, 1];
    pool.push({ a: 900 + i, h: 950 + i, st: { a: {}, h: {} }, sn: [[20, two ? 2 : 0, 0, a20, h20], [40, two ? 2 : 0, two ? 0 : 1, a20 + aR / 2, h20 + hR / 2], [50, 0, 0, 0, 0], [55, 0, 0, 0, 0]], cf: [a20 + aR, h20 + hR], rf, gl: glA });
  }
  // what the test expects, worked the same way the section says: pairs (share after 20', share of the rest), the slope of the second on the first
  const pts = pool.map(sm => { const [, , , a20, h20] = sm.sn[0]; return [a20 / (a20 + h20), (sm.cf[0] - a20) / (sm.cf[0] + sm.cf[1] - a20 - h20)]; });
  const mx = avg(pts.map(p => p[0])), my = avg(pts.map(p => p[1])), k = avg(pts.map(p => (p[0] - mx) * (p[1] - my))) / avg(pts.map(p => (p[0] - mx) ** 2));
  const dom = pts.filter(p => p[0] >= 0.6 || p[0] <= 0.4).map(p => (p[0] >= 0.6 ? p : [1 - p[0], 1 - p[1]])), domRest = Math.round(100 * avg(dom.map(p => p[1])));
  // up 2-0 (12): 5+ goals in 6 (50%), by 4+: 5-0 (6) → 50%... 3-0 / 3-1 not; won in regulation all 12 (100%)
  const nhlGames = [0, 1, 2, 3].map(k2 => ({ meta: metaRow(501 + k2, A, k2 % 2 === 0, 3, 2, k2 + 1, { sport: 'nhl' }), full: { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sog: 30 + k2, hits: [25, 20, 30, 22][k2] }) }, { teamId: 900 + 501 + k2, statValues: sv({ sog: 25, hits: 18 }) }] },
    playerBoxScores: [{ playerId: 1101, teamId: A, player: { id: 1101, displayName: 'ATA Hitter' }, position: 'D', minutes: 20, statValues: sv({ toi: '20:00', hits: [4, 3, 5, 0][k2] }) }, { playerId: 1102, teamId: A, player: { id: 1102, displayName: 'ATA Light' }, position: 'C', minutes: 15, statValues: sv({ toi: '15:00', hits: 1 }) }], metadata: {} } }));
  const deep = {}, metas = [];
  for (const g of nhlGames) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  // timelines with every goal (ev: [minute, side, period, type, share of the period]) for PERIOD ENDS and the after-two lead (cum[2])
  const ev = (side, p, q) => [null, side, p, 'G', q];
  const nf = (id, home, evs, cum) => { const fin = cum[3]; return { a: home ? 900 + id : A, h: home ? A : 900 + id, t: days(1), lab: ['1st', '2nd', '3rd'], cum, fin, ev: evs, tl: Array.from({ length: 17 }, () => [0, 0]) }; };
  const sums = {
    501: nf(501, true, [ev('h', 1, 0.8), ev('a', 2, 0.5), ev('h', 3, 0.9)], [[0, 0], [0, 1], [1, 1], [1, 2]]), // ATA home: a goal at 16' (last 6 of the 1st), conceded 30', scored 58'
    502: nf(502, false, [ev('a', 1, 0.75), ev('h', 2, 0.85), ev('a', 3, 0.2)], [[0, 0], [1, 0], [1, 1], [2, 1]]),
    503: nf(503, true, [ev('a', 1, 0.2), ev('h', 2, 0.9)], [[0, 0], [1, 0], [1, 1], [1, 1]]),
    504: nf(504, false, [ev('a', 1, 0.5)], [[0, 0], [1, 0], [1, 0], [1, 0]]),
    505: nf(505, true, [ev('h', 2, 0.1)], [[0, 0], [0, 0], [0, 1], [0, 1]]),
    506: nf(506, false, [], [[0, 0], [0, 0], [0, 0], [0, 0]]),
  };
  const d = mkD('nhl', { deep, metas, flow: { sched: {}, perTeam: { [A]: Object.keys(sums), [H]: [] }, sums } });
  const txt = asked(d, { pbp: pool }), sh = sec(txt, 'SHOT SHARE, SHOT TOTALS & BIG LEADS');
  check(`SHOT SHARE: the league line — a side with 60%+ after the 1st took ${domRest}% of the rest; the share carries over ×${f2(k)}`, sh.includes(`a side with 60%+ of the shots after the 1st (${dom.length}) took ${domRest}% of the rest of regulation's — the share carries over about ×${f2(k)}`), line(sh, /All NHL[^\n]*/));
  // 2-0 up: 12 games: rf [5,0]×6, [3,0]×3, [3,1]×3 → 5+ 50%, by 4+ 50%, won 100%
  check('…a side up 2-0 (12): 5+ in 50%, won by 4+ in 50%, won in regulation 100%', /a side up 2-0 \(12\): scored 5\+ in 50%, won by 4\+ in 50%, won in regulation 100%/.test(sh), sh);
  // ATA's shots: 30, 31, 32, 33 for, 25 against → total 55, 56, 57, 58: over 55.5 in 3, over 50.5 in 4, over 60.5 in 0
  check('…ATA\'s shots: 31.5 for, 25.0 against, the game\'s total 56.5 — over 50.5 in 4/4, 55.5 in 3, 60.5 in 0', /ATA \(last 4 read in full\): shots on goal 31\.5 for, 25\.0 against · the game's total 56\.5 \(P25–P75 56–57\): over 50\.5 in 4\/4, over 55\.5 in 3, over 60\.5 in 0/.test(sh), sh);
  // HITS: 25, 20, 30, 22 → 24.3; the other side 18; total 42.3. After two: 501 level (1-1), 502 +0... ATA away 502: cum[2] [1,1] level; 503 home [1,1] level; 504 away [1,0] +1 → led 1, trailed 0 → wins / losses split instead (all 3-2 wins → no split)
  const hi = sec(txt, 'HITS, PACE & SCORE STATE');
  check('HITS: 24.3 a game, the other side\'s 18.0, the game\'s 42.3', /ATA \(last 4 read in full\): hits 24\.3 a game, the other side's 18\.0 · the game's total 42\.3/.test(hi), hi);
  // Hitter: 4, 3, 5, 0 → 3.0 a game; 12 in 80 min → 9.0 per 60; 1+ in 3/4
  check('…top hitters: Hitter 3.0 a game (9.0 per 60; 1+ in 3/4), then Light 1.0', /top hitters: ATA Hitter 3\.0 a game \(9\.0 per 60; 1\+ in 3\/4, newest first 4, 3, 5, 0\) · ATA Light 1\.0 a game/.test(hi), hi);
  // PERIOD ENDS (6 timelines): ATA's goals in a period's last 6 minutes: 501 home 'h' 1st q.8 (16') ✓, 3rd q.9 (58') ✓; 502 away 'a' 1st q.75 (15') ✓; → 3 for / 6 = 0.50; against: 502 'h' 2nd q.85 (37') ✓; 503 'h' (ATA home) — ATA scored 2nd q.9 → for ✓ … recount: for 501 ×2, 502 ×1, 503 ×1 = 4 → 0.67; against 502 ×1 = 0.17
  const pe = sec(txt, 'PERIOD ENDS');
  check('PERIOD ENDS: 0.67 a game for in a period\'s last 6 minutes, 0.17 against', /ATA \(last 6 minute by minute\): goals in a period's last 6 minutes — 0\.67 a game for, 0\.17 against \(1st 0\.33\/0\.00, 2nd 0\.17\/0\.17, 3rd 0\.17\/0\.00/.test(pe), pe);
  // leading with 6 minutes left in the 1st (14'): 503 (a 4' goal by the away side — ATA home: against) no; 504 (ATA away, 10') yes → still leading at the break
  check('…leading with 6 minutes left in the 1st: 1, still leading at the break 1', /leading with 6 minutes left in the 1st: 1, still leading at the break 1/.test(pe), pe);
  check('…clean', clean(txt));
}

// ===================================================================== soccer
{
  // timelines with every goal (soccer: ev [minute, side, period, …])
  const sev = (m, side) => [m, side, m <= 45 ? 1 : 2, 'G', null];
  const sf = (id, home, goals, ago) => { const reg = [goals.filter(g => g[1] === 'a').length, goals.filter(g => g[1] === 'h').length]; return { a: home ? 900 + id : A, h: home ? A : 900 + id, t: days(ago), lab: ['1st', '2nd'], cum: [[0, 0], reg, reg], fin: reg, ev: goals, tl: Array.from({ length: 17 }, () => [0, 0]) }; };
  const us = home => (home ? 'h' : 'a'), them = home => (home ? 'a' : 'h');
  const sums = {
    601: sf(601, true, [sev(20, us(true)), sev(70, us(true))], 1),          // 1 up at HT, scored again, won 2-0
    602: sf(602, false, [sev(30, us(false)), sev(80, them(false))], 2),     // 1 up at HT, conceded, drew 1-1
    603: sf(603, true, [sev(10, us(true)), sev(40, us(true)), sev(60, us(true))], 3), // 2 up at HT (40'), won 3-0 — 50' two up from 40' to 90 = 50 min ahead by 2
    604: sf(604, false, [sev(50, them(false))], 4),                          // never led, lost 0-1
    605: sf(605, true, [sev(15, us(true))], 5),                               // 1 up at HT, kept it 1-0
    606: sf(606, false, [], 6),                                               // 0-0
  };
  const ids = Object.keys(sums);
  // the boxes: passes and corners, line-ups with substitution minutes, cards
  const SX = ['GK', 'D', 'D', 'D', 'D', 'M', 'M', 'M', 'F', 'F', 'F'];
  const pl = k => ({ id: A * 100 + k, displayName: `ATA P${k}`, position: SX[k] });
  const socGame = (id, home, o) => {
    const opp = 900 + id, lineup = Object.fromEntries(SX.map((_, k) => [String(k + 1), pl(k)]));
    const rows = SX.map((_, k) => ({ playerId: A * 100 + k, teamId: A, player: pl(k), position: SX[k], minutes: 90, statValues: sv({ min: o.min?.[k] ?? 90, pass: o.pass?.[k] ?? 40, yellow: o.y?.[k] ?? 0, red: o.r?.[k] ?? 0 }) }));
    return { meta: metaRow(+id, A, home, sums[id].fin[home ? 1 : 0], sums[id].fin[home ? 0 : 1], 1, { sport: 'soccer' }), full: { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup, subMinutes: o.sub || {}, bench: [], statValues: sv({ pass: o.tp, cor: o.cor ?? 6, chance: o.ch ?? 12 }) }, { teamId: opp, statValues: sv({ cor: 4, chance: 10 }) }] }, playerBoxScores: rows, metadata: {} } };
  };
  const ht = { [A * 100 + 9]: { subOffMinute: "46'" } }, late = { [A * 100 + 9]: { subOffMinute: "70'" } };
  const sg = [socGame(601, true, { tp: 400, sub: late, y: { 5: 1 } }), socGame(602, false, { tp: 420, sub: ht }), socGame(603, true, { tp: 350, sub: late, y: { 5: 1, 6: 1 } }), socGame(604, false, { tp: 450, sub: ht, r: { 2: 1 } }), socGame(605, true, { tp: 430, sub: late }), socGame(606, false, { tp: 440, sub: ht, y: { 5: 1 } })];
  const deep = {}, metas = [];
  for (const g of sg) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  // play by play for three of them (ATA's view): minutes and shots by the score; ATA (away in 602, 604, 606)
  const st5 = (m, s, o) => ({ m, s, o, x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] });
  const pbp = {
    602: { a: A, h: 1502, st: { a: st5([0, 0, 50, 40, 0], [0, 0, 8, 4, 0], [0, 0, 3, 1, 0]), h: st5([0, 40, 50, 0, 0], [0, 6, 7, 0, 0], [0, 2, 3, 0, 0]) }, sn: [[75, 1, 0, 0.9, 0.7]], cf: [1.2, 1.4], rf: [1, 1], x: { a: { q: [2, 2, 2, 2, 2, 3], qo: [1, 1, 1, 1, 1, 1], cd: [[20, 'Y'], [80, 'Y']] }, h: { q: [2, 2, 2, 2, 2, 4], qo: [1, 1, 1, 1, 1, 2] } } },
    604: { a: A, h: 1504, st: { a: st5([0, 40, 50, 0, 0], [0, 5, 6, 0, 0], [0, 2, 2, 0, 0]), h: st5([0, 0, 50, 40, 0], [0, 0, 6, 3, 0], [0, 0, 2, 1, 0]) }, sn: [[75, 0, 1, 0.6, 1.0]], cf: [0.9, 1.3], rf: [0, 1], x: { a: { q: [1, 1, 1, 1, 1, 4], cd: [[85, 'R']] }, h: { q: [1, 1, 1, 1, 1, 1] } } },
    606: { a: A, h: 1506, st: { a: st5([0, 0, 90, 0, 0], [0, 0, 10, 0, 0], [0, 0, 4, 0, 0]), h: st5([0, 0, 90, 0, 0], [0, 0, 9, 0, 0], [0, 0, 3, 0, 0]) }, sn: [[75, 0, 0, 0.8, 0.7]], cf: [1.0, 0.9], rf: [0, 0], x: { a: { q: [2, 2, 2, 2, 1, 1], qo: [1, 1, 1, 0, 0, 0], cd: [[30, 'Y']] }, h: { q: [2, 2, 2, 2, 1, 1], qo: [1, 1, 0, 0, 0, 0] } } },
  };
  const d = mkD('soccer', { deep, metas, flow: { sched: {}, perTeam: { [A]: ids, [H]: [] }, sums }, extra: { pbp } });
  const txt = asked(d, { pbp: Object.values(pbp) }), ld = sec(txt, 'LEADS & HOW EACH SIDE HOLDS THEM');
  // 1 up at HT: 601 (2nd half 1-0, won), 602 (0-1, drew), 605 (0-0, won) → conceded none in 2, scored again in 1, 0.3-0.3; won 2, drew 1, lost 0
  check('LEADS: 1 up at half-time in 3 — conceded none in 2, scored again in 1, 0.3-0.3; won 2, drew 1, lost 0', /1 up at half-time in 3: the 2nd half — conceded none in 2, scored again in 1, 0\.3-0\.3 on average; won 2, drew 1, lost 0/.test(ld), ld);
  // 2+ up: 603 → 2nd half 1-0, 2+ goals in it 0/1, conceded 0
  check('…2+ up at half-time in 1: the 2nd half 1.0-0.0, 2+ goals in it 0/1, conceded in 0', /2\+ up at half-time in 1: the 2nd half 1\.0-0\.0, 2\+ goals in it in 0\/1, conceded in 0/.test(ld), ld);
  // led by one at some point: 601, 602, 603, 605 → won 601, 603, 605 = 3
  check('…led by one at some point in 4: won 3', /led 1-0 or by one at some point in 4: won 3/.test(ld), ld);
  // by the score, the three summaries (ATA away): ahead by 1: ATA 40' (602) → the other side's shots when behind by 1 (index 1) there: 602 h 6 + 604 … ATA ahead only in 602 (40') → 6 shots in 40' → 2.25 per 15; on target 2 → 0.75; ATA's own 4 → 1.50
  check('…by the score: ahead by 1 (40\'): allows 2.25 shots, 0.75 on target per 15, takes 1.50', /ahead by 1: allows 2\.25 shots, 0\.75 on target per 15, takes 1\.50/.test(ld), ld);
  // level: ATA 50 + 50 + 90 = 190'; the other side's shots level 7 + 6 + 9 = 22 → 1.74 per 15; on target 3 + 2 + 3 = 8 → 0.63; ATA's 8 + 6 + 10 = 24 → 1.89
  check('…level (190\'): allows 1.74, 0.63 on target, takes 1.89', /level: allows 1\.74 shots, 0\.63 on target per 15, takes 1\.89/.test(ld), ld);
  // corners: ATA 6 a match from 12 shots (0.50 a shot), allowed 4 from 10 (0.40); level 1.89 × 0.50 = 0.95 for, 1.74 × 0.40 = 0.69 against; ahead by 1 1.50 × 0.50 = 0.75, 2.25 × 0.40 = 0.90
  check('…corners per 15 by the score: level 0.95 for, 0.69 against · ahead by 1 0.75 for, 0.90 against', /corners per 15 by the score \(its corners a shot 0\.50, allowed 0\.40 — Real's feed has no corner plays, these follow the shots\): level 0\.95 for, 0\.69 against · ahead by 1 0\.75 for, 0\.90 against/.test(ld), ld);
  // passes: two goals up 25'+ only in 603 (50') — 350; never two up: the other five 400, 420, 450, 430, 440 → 428.0
  check('…passes: 350.0 in the 1 match two up 25+ minutes — no, it needs 2 such matches: no passes line', !/passes:/.test(ld), ld);
  // LATE IN A LEVEL MATCH: the pool (3 summaries) is under 20 → no league line; ATA's own (3, needs 4) → nothing
  const lv = sec(txt, 'LATE IN A LEVEL MATCH');
  check('LATE IN A LEVEL MATCH: under 20 summaries in the pool and under 4 of ATA\'s own → nothing', lv === '');
  // a pool of 20 (the three ×7): level at 75' — 602 (1-0? no: 1-0 at 75' is not level), 606 (0-0) ×7 → 7; every match: last 15' shots 602 3+4 = 7, 604 4+1 = 5, 606 1+1 = 2 → (7+5+2)/3 = 4.7
  const pool21 = []; for (let i = 0; i < 7; i++) pool21.push(...Object.values(pbp));
  const lv2 = sec(asked(d, { pbp: pool21 }), 'LATE IN A LEVEL MATCH');
  // xG after 75': 602 (1.2 − 0.9) + (1.4 − 0.7) = 1.0, 604 (0.9 − 0.6) + (1.3 − 1.0) = 0.6, 606 (1.0 − 0.8) + (0.9 − 0.7) = 0.4 → 0.67; goals after 75': 602 1 (1-0 → 1-1), 604 0, 606 0 → 33%
  check('LATE IN A LEVEL MATCH (21 on file): every match — 4.7 shots in the last 15\', 1.5 on target where the summary has it (604 has none: 14 of 21; 602 2 + 606 1 → 1.5, under 2 in 7/14), xG 0.67, a goal in 33%', /every match \(21\): the last 15' — 4\.7 shots, 1\.5 on target \(under 2 in 7\/14\), xG 0\.67, a goal in 33%/.test(lv2), lv2);
  // 0-0 at 75': 606 ×7 → 2.0 shots, on target 0 + 0 → 0.0, under 2 in 7/7, xG 0.40, a goal in 0%
  check('…0-0 at 75\' (7): 2.0 shots, 0.0 on target (under 2 in 7/7), xG 0.40, a goal in 0%', /0-0 at 75' \(7\): the last 15' — 2\.0 shots, 0\.0 on target \(under 2 in 7\/7\), xG 0\.40, a goal in 0%/.test(lv2), lv2);
  // HALF-TIME CHANGES: at the break (46') in 602 (1-0 up), 604 (0-0 level at 45'), 606 (0-0 level) → ahead 1/3 (601, 602, 605: 602), level 2/2 (604, 606), behind 0; F P9 off at the break 3 of 6 starts; forwards behind or level: 604, 606 → 3 forwards × 2 = 6 starts, P9 off in 2
  const hc = sec(txt, 'HALF-TIME CHANGES');
  check('HALF-TIME CHANGES: a change at the break in 3/6 — level 2/2, ahead 1/4; forwards off at the break when behind or level 2 of 6 starts; P9 off at the break in 3 of 6 starts', /ATA \(last 6 read in full\): a change at half-time in 3\/6 — by the score at the break: level 2\/2, ahead 1\/4 · forwards taken off at the break when behind or level: 2 of 6 starts · starters taken off at the break: ATA P9 3 of 6 starts/.test(hc), hc);
  // CARDS BY PLAYER: P5 3 yellow in 6 (540') → 0.50 a 90; P6 1 yellow; P2 1 red → (0 + 1)/540·90 = 0.17 — ordered by (y + 2r) a minute: P5 (3), P2 (2), P6 (1)
  const cb = sec(txt, 'CARDS BY PLAYER');
  check('CARDS BY PLAYER: P5 3 yellow in 6 (540\') — 0.50 a 90, then P2 (a red), then P6', /ATA \(last 6 read in full\): ATA P5 3 yellow in 6 \(540'\) — 0\.50 a 90 · ATA P2 0 yellow, 1 red in 6 \(540'\) — 0\.17 a 90 · ATA P6 1 yellow in 6 \(540'\) — 0\.17 a 90/.test(cb), cb);
  check('…its cards by minute from the play by play (4 cards): from the 70th 2 of 4, red 1', /its cards by minute \(every card of its matches read play by play\): from the 70th 2 of 4, red 1/.test(cb), cb);
  check('…soccer reads clean, no odds field read', clean(txt) && oddsRead.size === 0, [...oddsRead]);
}

// ===================================================================== the new summary fields
{
  // basketball: a 14-0 run from 10:00 to 15:00 of the 1st half (game minutes 10–15) — bn: ATA's biggest 6-minute swing
  const g = { id: 9, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true };
  const play = (seq, per, mLeft, team, pts, type = 'FieldGoalMade') => ({ sequence: seq, period: per, timeRemainingMinutes: mLeft, timeRemainingSeconds: 0, teamId: team, type, points: pts });
  const plays = [play(1, 1, 10, H, 2), play(2, 1, 2, A, 3), play(3, 1, 1, A, 2), play(4, 2, 12, A, 3), play(5, 2, 10, A, 2), play(6, 2, 9, A, 2), play(7, 2, 8, H, 2), play(8, 4, 1, H, 3)];
  const sm = S.pbpSummary({ game: g, plays }, 'nba');
  // ATA's plays at 10', 11', 12', 14', 15' (2-minute marks: 12 − 2 = 10, 11, 12 + 0 = 12, 12 + 2 = 14, 15); LEC at 2', 16', 47'
  // the window from 10': 3 + 2 + 3 + 2 (14') = 10 … within 6 minutes (to 16'): + 2 (15') = 12 for; LEC 0 (its 16' is at the edge — the window is [10, 16)) → net 12 at 10'
  check('pbpSummary (basketball): bn — ATA\'s biggest 6-minute swing +12 (12 for, 0 against, from the 10th minute); LEC\'s +3', sm && sm.bn && sm.bn.a.join() === '12,12,0,10' && sm.bn.h[0] === 3, sm && sm.bn);
  // soccer: on target by quarter of an hour (qo) beside the shots (q)
  const sg2 = { id: 8, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true };
  const sp = (seq, per, m, team, type, label = 'shot') => ({ sequence: seq, period: per, timeRemainingMinutes: m, timeRemainingSeconds: 0, teamId: team, type, label });
  const sm2 = S.pbpSummary({ game: sg2, plays: [sp(1, 1, 5, A, 'ShotOnGoal'), sp(2, 1, 20, A, 'ShotOffTarget'), sp(3, 2, 80, A, 'Goal', 'goal'), sp(4, 2, 82, A, 'ShotOnGoal', '28-yd shot blocked'), sp(5, 2, 85, H, 'ShotOnGoal')] }, 'soccer');
  check('pbpSummary (soccer): qo — on target by quarter of an hour, a blocked shot not on target (ATA 1 in the first quarter, 1 in the last; LEC 1 in the last)', sm2?.x?.a?.qo?.join() === '1,0,0,0,0,1' && sm2?.x?.a?.q?.join() === '1,1,0,0,0,2' && sm2?.x?.h?.qo?.join() === '0,0,0,0,0,1', sm2?.x);
}

// ===================================================================== the report's asks: each one now a built section
{
  // every "add / take deeper" ask of the v1.29.1 report, by sport, and the section that covers it now
  const ASKS = [
    ['soccer', 'LEAD-PROTECTION RATE', 'LEADS & HOW EACH SIDE HOLDS THEM'], ['soccer', 'LEAD MANAGEMENT', 'LEADS & HOW EACH SIDE HOLDS THEM'],
    ['soccer', 'LATE-GAME STALL RATE', 'LATE IN A LEVEL MATCH'], ['soccer', 'LEAD-PROTECTION TEMPO', 'LEADS & HOW EACH SIDE HOLDS THEM'],
    ['soccer', 'LEAD-STATE CORNER RATE', 'LEADS & HOW EACH SIDE HOLDS THEM'], ['soccer', 'HALF-TIME SWAP RATE', 'HALF-TIME CHANGES'],
    ['soccer', 'RED-CARD RISK BY PLAYER', 'CARDS BY PLAYER'], ['soccer', 'HALF-TIME CHANGE RATE', 'HALF-TIME CHANGES'],
    ['ncaaw', 'OFFENSE FLOOR', 'SCORING FLOOR'], ['ncaaw', 'SECOND-HALF MARGIN AFTER BIG LEADS', 'SECOND HALF AFTER THE FIRST'],
    ['ncaaw', 'FREE-THROW RATE', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaaw', 'FINAL-QUARTER SCORING', 'SECOND HALF AFTER THE FIRST'],
    ['ncaaw', 'REBOUND SHARE BY LINEUP', 'FRONTCOURT, BOARDS & ROTATION'], ['ncaaw', 'HOT-HALF FADE', 'SHOT SHARE TONIGHT'],
    ['ncaaw', 'SHOT SHARE REALLOCATION', 'SHOT SHARE TONIGHT'], ['ncaaw', 'FRONTCOURT BOARD SHARE', 'FRONTCOURT, BOARDS & ROTATION'],
    ['ncaam', 'REBOUND SPREAD', 'FRONTCOURT, BOARDS & ROTATION'], ['ncaam', 'REBOUND PACE', 'FRONTCOURT, BOARDS & ROTATION'],
    ['ncaam', 'FT-ATTEMPT GAP', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaam', 'FOUL PACE', 'FOULS & FREE THROWS FOR AND AGAINST'],
    ['ncaam', 'FOULS COMMITTED VS DRAWN', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaam', 'FRONTCOURT DEPTH', 'FRONTCOURT, BOARDS & ROTATION'],
    ['ncaam', 'TEAM EFFICIENCY SPREAD', 'WHO SCORES WHEN THE TEAM SHOOTS WELL'],
    ['nba', 'SECOND-HALF BOUNCE-BACK', 'SECOND HALF AFTER THE FIRST'], ['nba', 'QUARTER RUNS', 'RUNS & BIG QUARTERS'],
    ['nba', 'ROTATION CHURN', 'FRONTCOURT, BOARDS & ROTATION'], ['nba', 'RETURN MINUTES', 'RETURN FROM TIME OFF'],
    ['nba', 'MINUTES PROJECTION', 'MINUTES BY GAME SCRIPT'], ['nba', 'INJURY-ADJUSTED MINUTES', 'FRONTCOURT, BOARDS & ROTATION'],
    ['nba', 'SMALL-SAMPLE MINUTES', 'THIN-SAMPLE PLAYERS'], ['nba', 'HALF-TO-HALF TOTAL SWING', 'SECOND HALF AFTER THE FIRST'],
    ['nhl', 'SCORE-STATE HITS', 'HITS, PACE & SCORE STATE'], ['nhl', 'LIVE SHOT SHARE CARRYOVER', 'SHOT SHARE, SHOT TOTALS & BIG LEADS'],
    ['nhl', 'BLOWOUT TAIL', 'SHOT SHARE, SHOT TOTALS & BIG LEADS'], ['nhl', 'TEAM GOAL TAIL', 'SHOT SHARE, SHOT TOTALS & BIG LEADS'],
    ['nhl', 'LIVE SHOT-SHARE EXTRAPOLATION', 'SHOT SHARE, SHOT TOTALS & BIG LEADS'], ['nhl', 'GAME HIT PACE', 'HITS, PACE & SCORE STATE'],
    ['nhl', 'TEAM SHOT PACE', 'SHOT SHARE, SHOT TOTALS & BIG LEADS'], ['nhl', 'PERIOD-END LEAD HOLD', 'PERIOD ENDS'],
    ['nfl', 'TARGET LEADER VS TOP DEFENSE', 'TARGET & CARRY SHARE'],
  ];
  const bad = ASKS.filter(([sp, ask, to]) => S.fixCover(ask, sp, 2) !== to).map(([sp, ask, to]) => `${sp} ${ask} → ${S.fixCover(ask, sp, 2)} (not ${to})`);
  check(`fixCover: every one of the report's ${ASKS.length} asks is covered by its section now (a record marked under 1.27 too)`, !bad.length, bad);
  const wrong = [['nba', 'LEAD-PROTECTION RATE'], ['soccer', 'QUARTER RUNS'], ['nhl', 'OFFENSE FLOOR'], ['nba', 'SCORE-STATE HITS'], ['nba', 'TARGET LEADER VS TOP DEFENSE']].filter(([sp, a]) => S.fixCover(a, sp, 2)).map(x => x.join(' '));
  check('…and never in another sport (a soccer ask in basketball, a hoops one in soccer, a football one in basketball)', !wrong.length, wrong);
  const old = ['ZONE DEFENSE', 'BENCH LAPSES', 'ZONE COVERAGE TARGETS', 'MINUTES PROJECTION FOR TWO-WAY PLAYERS'].filter(a => S.fixCover(a, 'nba', 2) || S.fixCover(a, 'nfl', 2));
  check('…an ask nothing built covers stays an ask (the names are whole: "MINUTES PROJECTION FOR TWO-WAY PLAYERS" is not "MINUTES PROJECTION"; 1.68.0 (j) built the asks this list held before: TRANSITION DEFENSE, BENCH RUNS, MINUTES PROJECTION FOR RETURNING STARTERS)', !old.length, old);
  check('…a record marked under 1.31 (3) still moves an alias (they are moved whenever they turn up) but never a section\'s own name again', S.fixCover('QUARTER RUNS', 'nba', 3) === 'RUNS & BIG QUARTERS' && S.fixCover('RUNS & BIG QUARTERS', 'nba', 3) === null && S.fixCover('RUNS & BIG QUARTERS', 'nba', 2) === 'RUNS & BIG QUARTERS' && S.FIX_BUILT_V >= 3);
  // fixBuilt on the report's own records: ncaam's IS IT SUSTAINABLE (a part only live briefings have, filed as "not in that briefing" before
  // 1.26.1) moves to "would have warned" under its own name; nhl's SCORE-STATE HITS to HITS, PACE & SCORE STATE
  const Lm = { fix: { misses: 9, v: 2, built: 2, warned: { 'MINUTES & ROLE TREND': { n: 13, last: 'J. Mustaf Over 3.5 reb', at: 5 } },
    add: { 'IS IT SUSTAINABLE': { n: 2, what: 'named as the reading that would have warned — not in that briefing', last: 'ARMY turnovers under 12.5', at: 7 },
      'REBOUND SPREAD': { n: 2, what: 'share of team boards that go to guards', last: 'M. Brown Under 3.5 reb', at: 8 }, 'TRANSITION DEFENSE': { n: 1, what: 'x', last: 'y', at: 9 } } } };
  const moved = S.fixBuilt(Lm, 'ncaam');
  check('fixBuilt (ncaam): IS IT SUSTAINABLE ×2 → "would have warned" under its own name, REBOUND SPREAD ×2 → FRONTCOURT, BOARDS & ROTATION, TRANSITION DEFENSE stays an ask; the mark goes to FIX_BUILT_V',
    moved.length === 2 && Lm.fix.warned['IS IT SUSTAINABLE']?.n === 2 && Lm.fix.warned['FRONTCOURT, BOARDS & ROTATION']?.n === 2 && JSON.stringify(Object.keys(Lm.fix.add)) === '["TRANSITION DEFENSE"]' && Lm.fix.v === S.FIX_BUILT_V && Lm.fix.built === S.FIX_BUILT_V, Lm.fix);
  const Ln = { fix: { misses: 3, v: 2, built: 2, warned: {}, add: { 'SCORE-STATE HITS': { n: 2, what: 'named as the reading that would have warned — not in that briefing', last: 'McDonagh under 0.5 hits', at: 3 }, 'IS IT SUSTAINABLE': { n: 1, what: 'how long a shooting streak lasts', last: 'z', at: 4 } } } };
  S.fixBuilt(Ln, 'nhl');
  check('fixBuilt (nhl): SCORE-STATE HITS → HITS, PACE & SCORE STATE; an IS IT SUSTAINABLE asked as a take-deeper (its own words, not "not in that briefing") stays an ask',
    Ln.fix.warned['HITS, PACE & SCORE STATE']?.n === 2 && !!Ln.fix.add['IS IT SUSTAINABLE'] && !Ln.fix.add['SCORE-STATE HITS'], Ln.fix);
}

// ===================================================================== nothing on file: every sport, no section, no crash
{
  for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'soccer', 'mlb', 'ncaabb', 'tennis', 'ufc', 'golf']) {
    const d = mkD(sp), L = [];
    S.askedReadings(d, L, { tk, sport: sp, solo: ['tennis', 'ufc', 'golf'].includes(sp), game: d.game, pools: {} });
    if (L.length) check(`${sp}: nothing on file → no section`, false, L);
    const dl = mkD(sp, { live: true, period: 2, trm: 5, stats: { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } } }), L2 = [];
    S.askedReadings(dl, L2, { tk, sport: sp, solo: ['tennis', 'ufc', 'golf'].includes(sp), game: dl.game, pools: {} });
    if (L2.length) check(`${sp} (live): nothing on file → no section`, false, L2);
  }
  check('every sport with nothing on file, pre-game and live: no section', true);
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed/i.test(it.kind)).map(it => it.detail);
  check('no reading section crashed anywhere in this file', !crashed.length, crashed);
}

done();
