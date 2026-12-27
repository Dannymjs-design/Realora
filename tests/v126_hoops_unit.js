// 1.26 — Grok's basketball readings (Batch 1). Each new or deepened piece, with its numbers worked out by hand:
//  the college starters fix (startersOf), the SCORING MODEL's one-sided-game chance (blowChance → d.model.blow), WITH / WITHOUT's role split,
//  MINUTES FROM HERE (live), PACE & EFFICIENCY's schedule-adjusted ratings and MATCHUP line, MINUTES BY GAME SCRIPT after the 3rd and
//  "about N tonight", REBOUND & ASSIST CHANCES, SHOOTING VS VOLUME, THIN-SAMPLE PLAYERS, FOUL LOAD (and the norm in FOUL TROUBLE RIGHT NOW),
//  THREE-POINT VARIANCE's expected threes, HALVES & LEAD SWINGS' rout share and league line, REST & SCHEDULE's rest nights (NBA / WNBA),
//  SCORING BASELINE's conference rows (college). The boxes, logs, timelines and season-feed rows below are made up but shaped like Real's
//  (field names from real ones: statValues labels, position, started, minutes + seconds, didNotPlay, injuryStatus, conference on the team
//  objects of the season feed — whose lines are never read). Plain Node, no installs; the real script through tests/_script.js.
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const S = load(['brief', 'moreReadings', 'blowChance', 'minutesFromHere', 'restNights', 'startersOf', 'minLoad', 'lgHoops', 'teamSums', 'wholeTl', 'phi', 'diag']);
const A = 11, H = 22;
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/NaN|Infinity|\[object/.test(txt);
const NOW = new Date('2026-12-02T23:30:00Z');
const days = n => new Date(+NOW - n * 864e5).toISOString();
const NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C'];
const roster = t => NAMES.map((n, k) => ({ id: t * 100 + k, displayName: `${tk(t)} ${n}`, firstName: tk(t), lastName: n, position: POS[k] }));
const R = { [A]: roster(A), [H]: roster(H) };
/** a box row: o = { min, pts, reb, oreb, dreb, ast, fg, t3, ft, pf, st, dnp } */
const row = (t, p, o) => ({ playerId: p.id, teamId: t, player: p, position: o.pos ?? p.position, started: o.st ? 1 : 0, minutes: o.dnp ? 0 : o.min, seconds: 0, value: o.value ?? (o.min || 0) / 10, didNotPlay: !!o.dnp, injuryStatus: o.inj ?? null,
  statValues: o.dnp ? [] : sv({ min: o.min, pts: o.pts ?? 0, reb: o.reb ?? (o.oreb || 0) + (o.dreb || 0), oreb: o.oreb ?? 0, dreb: o.dreb ?? 0, ast: o.ast ?? 0, fg: o.fg ?? '0/0', '3fg': o.t3 ?? '0/0', fts: o.ft ?? '0/0', pf: o.pf ?? 0 }) });
/** one game read in full: its season-feed row (meta) and its stats (full) */
const mkGame = (id, t, home, us, them, ago, rows, tb = {}, otb = {}, periods = [], o = {}) => {
  const opp = o.opp ?? 900 + id;
  const mine = { teamId: t, statValues: sv(tb) }, theirs = { teamId: opp, statValues: sv(otb) };
  return { meta: { id, sport: o.sport || 'nba', season: 2027, status: 'final', isClosed: true, dateTime: o.at || days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us,
    homeTeam: home ? { ...T[t], conference: o.conf ?? null } : { id: opp, key: 'O' + opp, conference: o.oconf ?? null }, awayTeam: home ? { id: opp, key: 'O' + opp, conference: o.oconf ?? null } : { ...T[t], conference: o.conf ?? null }, pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555 },
  full: { gameBoxScore: { teamBoxScores: home ? [theirs, mine] : [mine, theirs], periods }, playerBoxScores: rows, metadata: {} } };
};
/** a d for moreReadings / brief */
const mkD = (sport, games, o = {}) => {
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: (o.at || NOW).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: { ...T[A], conference: o.confA ?? null }, homeTeam: { ...T[H], conference: o.confH ?? null }, ...(o.game || {}) };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, standings: o.standings, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [], ...(o.d || {}) };
};
const more = (d, sport = d.game.sport) => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport, solo: false, game: d.game }); return L.join('\n'); };
// a flow summary in flowSummary's shape from period scores [[for, against] × periods] (as in readings_unit.js)
const flowOf = (id, tid, home, parts, ago, labs, extra = {}) => {
  const P = parts.length, cumMe = [[0, 0]];
  for (const [f, a] of parts) { const l = cumMe[cumMe.length - 1]; cumMe.push([l[0] + f, l[1] + a]); }
  const toAH = x => (home ? [x[1], x[0]] : [x[0], x[1]]), cum = cumMe.map(toAH);
  const tl = Array.from({ length: 17 }, (_, k) => { const x = (k / 16) * P, i = Math.min(P - 1, Math.floor(x)), w = x - i; return toAH([cumMe[i][0] + (cumMe[i + 1][0] - cumMe[i][0]) * w, cumMe[i][1] + (cumMe[i + 1][1] - cumMe[i][1]) * w]); });
  return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: labs || parts.map((_, k) => ['1st', '2nd', '3rd', '4th'][k]), cum, fin: cum[P], tl, ...extra };
};
const r1 = v => Math.round(v * 10) / 10, f1 = v => v.toFixed(1);

// ===================================================================== startersOf: the college fix
{
  const rows = R[A].map((p, k) => row(A, p, { min: [30, 34, 22, 28, 36, 12, 18, 5][k] }));
  const st = S.startersOf(rows);
  check('startersOf: no row marked (college) → the top five by minutes', st.map(b => b.player.lastName).join() === 'Five,Two,One,Four,Three', st.map(b => b.player.lastName));
  const marked = rows.map((b, k) => ({ ...b, started: k === 7 ? 1 : 0 }));
  check('startersOf: rows Real marks are the starters, whatever their minutes', S.startersOf(marked).map(b => b.player.lastName).join() === 'Eight');
  // STARTERS, BENCH & ROTATION on college boxes with no starter marked: no more "bench … 100% of the scoring"
  const games = [0, 1, 2].map(k => mkGame(100 + k, A, false, 70, 65, k + 1, R[A].map((p, i) => row(A, p, { min: [34, 32, 30, 28, 26, 20, 18, 12][i], pts: 10 })), { fg: '25/60' }, { fg: '24/60' }, [], { sport: 'ncaam' }));
  const txt = more(mkD('ncaam', games));
  const bl = line(sec(txt, 'STARTERS, BENCH & ROTATION'), /ATA \(last[^\n]*/);
  check('STARTERS, BENCH & ROTATION (college, no starters marked): the top five by minutes start, said so — the bench is the other three', /Real marks no starters in these games — there the top five by minutes are taken as the starters/.test(bl) && /usual starters ATA One 3\/3 starts/.test(bl) && /bench 30\.0 points a game \(38% of the scoring, 25% of the minutes\)/.test(bl) && !/100%/.test(bl), bl);
}

// ===================================================================== the SCORING MODEL's one-sided-game chance (blowChance)
{
  const sd = 12 * Math.sqrt(0.75); // learnedSd before any graded game: MARGIN_SD 12 × √0.75 = 10.39
  const d0 = mkD('nba', []), B0 = S.blowChance(d0, 'nba', { pre: { margin: 0 } }), m0 = 2 * S.phi(-15 / sd);
  check('margin 0, no timelines: the model alone — 2·Φ(−15/10.39) ≈ 15%', Math.abs(B0.blow.p - m0) < 1e-9 && Math.round(100 * m0) === 15 && B0.blow.w === 1 && /^One-sided game: 15% chance one side leads by 15\+ after the 3rd quarter/.test(B0.lines[0]) && /the model alone/.test(B0.lines[0]), B0.lines[0]);
  const B20 = S.blowChance(d0, 'nba', { pre: { margin: 20 } });
  check('margin +20 (home): about 50% — the home side at +15 after three quarters is a coin flip to be 15+ up', Math.round(100 * B20.blow.p) === 50 && B20.blow.pH > 0.49 && B20.blow.pA < 0.01, B20.blow);
  // eight timelines a side: ATA (away tonight) led by 20 after three quarters in 3, LEC trailed by 20 there in 2; the rest level
  const sums = {}, perA = [], perH = [], q = m => [[25 + m / 3, 25], [25 + m / 3, 25], [25 + m / 3, 25], [25, 25]];
  for (let k = 0; k < 8; k++) { sums['a' + k] = flowOf(k, A, false, q(k < 3 ? 20 : 0), k + 1); perA.push('a' + k); sums['h' + k] = flowOf(50 + k, H, true, q(k < 2 ? -20 : 0), k + 1); perH.push('h' + k); }
  const d8 = mkD('nba', [], { flow: { sched: {}, perTeam: { [A]: perA, [H]: perH }, sums } }), B8 = S.blowChance(d8, 'nba', { pre: { margin: 0 } });
  // records: eH = (LEC led 0/8 + ATA trailed 0/8)/2 = 0; eA = (ATA led 3/8 + LEC trailed 2/8)/2 = 0.3125 → p = ½·0.1494 + ½·0.3125 = 0.231
  // (1.84.45, "Fix them all": ±12.5, the width the cards have for the margin at the ¾ mark; ±10.4 was the remaster's old one. The chance is as it was)
  check('8 timelines a side: the records (31%) blended half and half with the model (15%) → 23% (away 19%, home 4%; {0} / {1} are the keys brief() puts in)', B8.blow.w === 0.5 && Math.abs(B8.blow.emp - 0.3125) < 1e-9 && Math.abs(B8.blow.p - (0.5 * m0 + 0.5 * 0.3125)) < 1e-9 && /^One-sided game: 23% chance one side leads by 15\+ after the 3rd quarter \(\{0\} 19%, \{1\} 4%\) — the model's 15% \(projected margin \{1\} \+0\.0 → \+0\.0 at that point, ±(?:12\.5|10\.4) — this margin holds the league's home edge, \{1\} \+1\.5, which the Before tip points leave out\) blended with the records' 31% \(\{1\} led by 15\+ there in 0\/8 of its games and trailed by 15\+ in 2\/8; \{0\} led in 3\/8, trailed in 0\/8\)/.test(B8.lines[0]), B8.lines[0]); // (1.79.0, the owner's approved wording item 1: the NBA's margin holds its home edge, HOOPS_PRE.nba.home 1.5, which the Before tip points leave out — said beside it)
  { const Bm = S.blowChance(mkD('ncaam', [], { flow: { sched: {}, perTeam: { [A]: perA, [H]: perH }, sums } }), 'ncaam', { pre: { margin: 0 } }); // (1.79.0: men's college's points carry its home edge — HOOPS_PRE.ncaam.pts — so its margin clause names none)
    check('(1.79.0) men\'s college: the margin clause says nothing of the home edge (its points carry it)', !!Bm && /±\d+\.\d\) blended with the records'/.test(Bm.lines[0]) && !/home edge/.test(Bm.lines[0]), Bm && Bm.lines[0]); }
  const d3 = mkD('nba', [], { flow: { sched: {}, perTeam: { [A]: perA, [H]: perH.slice(0, 3) }, sums } }), B3 = S.blowChance(d3, 'nba', { pre: { margin: 0 } });
  check('fewer than 4 timelines on one side → the model alone', B3.blow.w === 1 && Math.abs(B3.blow.p - m0) < 1e-9 && B3.blow.emp == null, B3.blow);
  const d5 = mkD('nba', [], { flow: { sched: {}, perTeam: { [A]: perA.slice(0, 5), [H]: perH }, sums } });
  check('…4–7 on one side → a quarter on the records', S.blowChance(d5, 'nba', { pre: { margin: 0 } }).blow.w === 0.75);
  // live at half time: ATA 50-44, the model's final ATA 100 – LEC 98 → at the ¾ mark ATA by 4 → 15+ either way ≈ 12%
  // (1.84.0: ±8.4 — 12 × √¼ × the NBA's measured 1.4 —, a lead of 15 counted, the cut at 14.5: it was ±6.0 and 3%)
  const BL = S.blowChance(mkD('nba', [], { live: true }), 'nba', { pre: { margin: 0 }, live: { f: 0.5, sc: [50, 44], a: 100, h: 98, ot: false } });
  const exp = S.phi((-14.5 + 4) / 8.4) + 1 - S.phi((14.5 + 4) / 8.4);
  check('live, before the ¾ mark: a "from here" line — the margin now carried toward the projected final (ATA +4.0 after the 3rd, ±8.4) → 12%', Math.abs(BL.blow.live.p - exp) < 1e-9 && /^ {2}from here: 12% \(\{0\} 11%, \{1\} 1%\) — the margin now \{0\} \+6, heading for \{0\} \+4\.0 after the 3rd quarter \(±8\.4\)/.test(BL.lines[1]), BL.lines[1]);
  const BQ = S.blowChance(mkD('nba', [], { live: true }), 'nba', { pre: { margin: 0 }, live: { f: 0.8, sc: [80, 60], a: 100, h: 90, ot: false } });
  check('…from the ¾ mark on nothing live (LIVE NOW shows the margin)', BQ.lines.length === 1 && !BQ.blow.live);
  const Bm = S.blowChance(mkD('ncaam', []), 'ncaam', { pre: { margin: 0 } }), Bw = S.blowChance(mkD('ncaaw', []), 'ncaaw', { pre: { margin: 0 } });
  check('men\'s college: "with 10 minutes left"; women\'s college adds a 20+ figure', /leads by 15\+ with 10 minutes left/.test(Bm.lines[0]) && /^ {2}by 20\+ after the 3rd quarter: \d+%/.test(Bw.lines[1] || ''), [Bm.lines[0].slice(0, 80), Bw.lines[1]]);
  // through brief(): the line in SCORING MODEL, d.model.blow set (MINUTES BY GAME SCRIPT reads it); with no schedule nothing and no NaN
  const sched = { [A]: Array.from({ length: 8 }, () => ({ s: 2027, sc: '110-100', o: 'W' })), [H]: Array.from({ length: 8 }, () => ({ s: 2027, sc: '105-100', o: 'W' })) };
  const db = mkD('nba', [], { flow: { sched, perTeam: {}, sums: {} } }), tb = S.brief(db), sm = sec(tb, 'SCORING MODEL');
  check('brief(): the one-sided-game line sits in SCORING MODEL and d.model.blow is kept for the readings after it', /\nOne-sided game: \d+% chance one side leads by 15\+ after the 3rd quarter/.test(sm) && Number.isFinite(db.model?.blow?.p) && clean(sm), sm.split('\n').find(l => /One-sided/.test(l)));
  const dn = mkD('nba', []), tn = S.brief(dn);
  check('…no schedule: no SCORING MODEL, no one-sided line, nothing NaN', !/One-sided game/.test(tn) && clean(sec(tn, 'SCORING MODEL')) && !dn.model?.blow);
}

// ===================================================================== WITH / WITHOUT: the role split
{
  // six games read in full, newest first; ATA One (G, 35 min, 21 pts, 4 reb, 7 ast) played every one. Minutes by game for the others:
  // Two G 30 ×5 then 36 (usual 31, most 36: room 5) · Six G 20 ×5 then 26 (room 5) · Three F 32 ×5 then 35 (usual 32.5: room 2.5) ·
  // Four F 28 (room 0) · Five C 30 (room 0) · Seven F 16 ×5 then 24 (usual 17.3: room 6.7) · Eight C 10 (room 0)
  const MIN = { One: [35], Two: [30, 30, 30, 30, 30, 36], Six: [20, 20, 20, 20, 20, 26], Three: [32, 32, 32, 32, 32, 35], Four: [28], Five: [30], Seven: [16, 16, 16, 16, 16, 24], Eight: [10] };
  const mins = (n, k) => { const a = MIN[n]; return a.length === 1 ? a[0] : a[k]; };
  const games = (missOne = []) => [0, 1, 2, 3, 4, 5].map(k => mkGame(200 + k, A, k % 2 === 0, 110, 100, k + 1, R[A].map(p => (p.lastName === 'One' && missOne.includes(k) ? row(A, p, { dnp: true }) : row(A, p, { min: mins(p.lastName, k), pts: p.lastName === 'One' ? 21 : mins(p.lastName, k) / 2, reb: p.lastName === 'One' ? 4 : 3, ast: p.lastName === 'One' ? 7 : 2, value: p.lastName === 'One' ? 9 : mins(p.lastName, k) / 10, st: ['One', 'Two', 'Three', 'Four', 'Five'].includes(p.lastName) }))), { fg: '40/85' }, { fg: '38/85' }));
  const ww = (status, missOne, more = []) => sec(S.brief(mkD('nba', games(missOne), { players: [{ ...R[A][0], teamId: A, injuryStatus: status }, ...more] })), 'WITH / WITHOUT');
  const w1 = ww('Out', []), l1 = line(w1, /ATA without ATA One[^\n]*/);
  check('Out, no game without him on file: a role split of his 35.0 min — his own group first (Two and Six up to their most), then the forwards (Seven, Three)',
    /^ATA without ATA One \(Out tonight\): no game without him among the last 6 read in full — role split of his 35\.0 min \(G\): ATA Seven \+6\.7 min \(≈ \+3\.3 pts, \+1\.2 reb, \+0\.8 ast, F\), ATA Two \+5\.0 min \(≈ \+2\.5 pts, \+0\.5 reb, \+0\.3 ast, G\), ATA Six \+5\.0 min \(≈ \+2\.5 pts, \+0\.7 reb, \+0\.5 ast, G\), ATA Three \+2\.5 min \(≈ \+1\.3 pts, \+0\.2 reb, \+0\.2 ast, F\) · ≈15\.8 min to players outside the rotation/.test(l1), l1);
  { const given = [...l1.matchAll(/\+(\d+\.\d) min/g)].reduce((a, m) => a + +m[1], 0), left = +(/≈(\d+\.\d) min to players outside/.exec(l1) || [0, NaN])[1];
    check('…the minutes given out plus the leftover are his 35', Math.abs(given + left - 35) < 0.15, { given, left }); }
  check('…what he covers (each receiver\'s own per-minute numbers × the minutes he gets) and the tag', /covers 9\.6 of his 21\.0 pts, 2\.6 of 4\.0 reb, 1\.7 of 7\.0 ast — the rest goes to usage/.test(l1) && /\(estimated from roles \(no games without him on file\) — the coach may change the shape instead\)/.test(l1), (l1.match(/covers[^—]*/) || [''])[0]);
  const wd = ww('Doubtful', []), wq = ww('Questionable', []);
  check('Doubtful counts; Questionable does not (no role split)', /role split of his 35\.0 min/.test(wd) && !/role split of his \d/.test(wq), [line(wd, /ATA without[^\n]{0,80}/), line(wq, /ATA without[^\n]{0,80}/)]);
  const w2 = ww('Out', [0, 1]);
  check('a real stretch without him (2 of 6) keeps the old with / without line, no role split', /ATA without ATA One \(Out tonight\): missed 2 of the last 6 — team/.test(w2) && !/role split of his \d/.test(w2), line(w2, /ATA without[^\n]{0,100}/));
  const w3 = ww('Out', [0]);
  check('one game without him: the with / without line marked "one game — read loosely", and the role split under it', /ATA without ATA One \(Out tonight\): missed 1 of the last 6 \(one game — read loosely\) — team/.test(w3) && /\n {2}role split of his 35\.0 min \(G\)/.test(w3), w3.trim().split('\n').slice(1).map(x => x.slice(0, 90)));
  // two out: the one with the most minutes is shared out first — Two (31) gets nothing of Six's room, which One (35) took
  const w4 = ww('Out', [], [{ ...R[A][1], teamId: A, injuryStatus: 'Out' }]);
  const o4 = line(w4, /ATA without ATA One[^\n]*/), t4 = line(w4, /ATA without ATA Two[^\n]*/);
  check('two out: the bigger (One, 35 min) is shared out first; Two (31) then finds no room left', /role split of his 35\.0 min \(G\): ATA Seven \+6\.7 min[^\n]*ATA Six \+5\.0 min/.test(o4) && !/ATA Two \+/.test(o4) && /role split of his 31\.0 min \(G\): no teammate has the room · ≈31\.0 min to players outside the rotation/.test(t4), [o4.slice(0, 160), t4.slice(0, 160)]);
}

// ===================================================================== MINUTES FROM HERE (live)
{
  const logOf = (m, n = 10, o = {}) => ({ playerBoxScores: Array.from({ length: n }, (_, k) => ({ played: true, minutes: Array.isArray(m) ? m[k % m.length] : m, started: 1, gameResultLabel: o.lab || 'W 110-104', statValues: sv({ min: Array.isArray(m) ? m[k % m.length] : m }) })) });
  const live = (sport, per, mm, sc, rows, key, feeds, o = {}) => ({ live: true, game: { id: 1, sport, status: 'inprogress', period: per, timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: sc[0], homeTeamScore: sc[1] }, teamIds: [A, H], key, feeds, stats: { playerBoxScores: rows, stats: { injuries: o.inj || [] } } });
  const mf = d => S.minutesFromHere(d, { tk, sport: d.game.sport, game: d.game });
  const St = { ...R[A][0], teamId: A }, Bn = { ...R[A][5], teamId: A };
  // NBA, 2nd quarter 5:00: a starter with usual 34 (share 34/48 = 0.708), 16 min, 3 fouls → the rest of the half (5 min) at a quarter of his
  // share, the 2nd half (24) at his share: 5 × 0.708 × 0.25 + 24 × 0.708 = 17.9 → 33.9 → "about 34"
  const m1 = mf(live('nba', 2, 5, [50, 44], [row(A, St, { min: 16, pf: 3, st: 1 })], [St], [logOf(34)]));
  check('NBA Q2 5:00, 3 fouls, usual 34: about 34 total — he sits the rest of the half', m1[0] === 'LIVE 2nd quarter 5:00, ATA up 6 — 29.0 regulation minutes left' && m1[1] === 'ATA: ATA One 16.0 min, 3 PF → about 34 total (sits the rest of the half)', m1);
  // NBA, 4th quarter 8:00, ATA up 24: garbage time — the starter (usual 34, 28 min) ×0.35 on his 8 × 0.708 → about 30; the bench player
  // (usual 14, 8 min) ×1.6 on 8 × 0.292 = 3.7 → about 11.5
  const m2 = mf(live('nba', 4, 8, [100, 76], [row(A, St, { min: 28, pf: 2, st: 1 }), row(A, Bn, { min: 8, pf: 1 })], [St, Bn], [logOf(34), logOf(14)]));
  check('NBA Q4 8:00 up 24: garbage time — the starter ×0.35 (about 30), the bench lifted ×1.6 (about 11.5)', /a blowout: garbage time/.test(m2[0]) && m2[1] === 'ATA: ATA One 28.0 min, 2 PF → about 30 total (garbage time: the starters sit) · ATA Six (bench) 8.0 min, 1 PF → about 11.5 total (garbage time: the bench plays)', m2);
  // men's college, 1st half 10:00, 2 fouls, usual 30 (0.75 of 40): the rest of the half at a fifth → 10 × 0.75 × 0.2 + 20 × 0.75 = 16.5 → 25.5
  const m3 = mf(live('ncaam', 1, 10, [20, 18], [row(A, St, { min: 9, pf: 2, st: 1 })], [St], [logOf(30)]));
  check('men\'s college, 1st half 10:00 with 2 fouls (5 to foul out): about 25.5 — he sits the rest of the half', m3[0] === 'LIVE 1st half 10:00, ATA up 2 — 30.0 regulation minutes left' && m3[1] === 'ATA: ATA One 9.0 min, 2 PF → about 25.5 total (sits the rest of the half)', m3);
  const m4 = mf(live('nba', 3, 6, [70, 66], [row(A, St, { min: 30, pf: 6, st: 1 })], [St], [logOf(34)]));
  check('fouled out: the total is the minutes he has', m4[1] === 'ATA: ATA One 30.0 min, 6 PF → about 30 total (fouled out)', m4[1]);
  const nul = { ...row(A, St, { min: 16, st: 1 }), minutes: null, statValues: sv({ pts: 4 }) };
  check('a live box without minutes (Real\'s college boxes may carry none): no row, no section', mf(live('ncaaw', 2, 5, [30, 28], [nul], [St], [logOf(30)])).length === 0);
  const hurt = mf(live('nba', 2, 5, [50, 44], [row(A, St, { min: 12, st: 1 })], [St], [logOf(34)], { inj: [{ player: { id: St.id, teamId: A }, status: 'Out', boxScoreLabel: 'Ankle — out' }] }));
  check('hurt tonight and not back: nothing more', /ATA One 12\.0 min, 0 PF → about 12 total \(hurt tonight \(Ankle — out\)\)/.test(hurt[1] || ''), hurt[1]);
  check('before the game: no section', mf({ ...live('nba', 2, 5, [0, 0], [row(A, St, { min: 0 })], [St], [logOf(34)]), live: false }).length === 0);
  // through moreReadings: the section follows FOUL TROUBLE RIGHT NOW, which is still there
  const g6 = [0, 1, 2, 3, 4, 5].map(k => mkGame(300 + k, A, false, 100, 90, k + 1, [row(A, St, { min: 34, pf: 2, st: 1 })], { fg: '40/85' }, { fg: '38/85' }));
  const d = mkD('nba', g6, { live: true, key: [St], feeds: [logOf(34)], game: { period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 44 }, stats: { playerBoxScores: [row(A, St, { min: 16, pf: 3, st: 1 })], stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [], periods: [] } } });
  const txt = more(d), ft = sec(txt, 'FOUL TROUBLE RIGHT NOW'), mh = sec(txt, 'MINUTES FROM HERE');
  // (1.26 review) college boxes mark no starters (Real's captured ncaam / ncaaw live boxes: started 0 on every row) — the side's top five by
  // minutes start, as startersOf takes them: men's college, 2nd half 8:00, up 27, usual 26 (0.65 of 40), 22 min → garbage time, ×0.35 on
  // 8 × 0.65 = 5.2 → 23.8 → "about 24", and no "(bench)" on anyone (Real marks no one)
  { const C = R[A].slice(0, 7).map(p => ({ ...p, teamId: A })), mins = [22, 20, 18, 16, 14, 8, 6];
    const rows = C.map((p, k) => row(A, p, { min: mins[k] })), mc = mf(live('ncaam', 2, 8, [80, 53], rows, [C[0], C[6]], [logOf(26), logOf(12)]));
    check('college, no starters marked: a top-five-by-minutes player is a starter — garbage time cuts him (about 24, not 27), and nobody reads "(bench)"', /a blowout: garbage time/.test(mc[0]) && /^ATA: ATA One 22\.0 min, 0 PF → about 24 total \(garbage time: the starters sit\)/.test(mc[1]) && !/\(bench\)/.test(mc.join('\n')), mc);
    const mk = mf(live('ncaam', 2, 8, [80, 53], rows.map((b, k) => ({ ...b, started: k < 5 ? 1 : 0 })), [C[0], C[6]], [logOf(26), logOf(12)]));
    check('…the same game with Real marking the starters: the same 24, and a non-starter reads "(bench)"', /^ATA: ATA One 22\.0 min, 0 PF → about 24 total \(garbage time: the starters sit\) · ATA Seven \(bench\) 6\.0 min/.test(mk[1] || ''), mk); }
  // (1.26 review) the short-night rule stays out of a blowout: NBA 4th 10:00, up 30, a starter (usual 34, 20 min) → garbage time ×0.35 on
  // 10 × 0.708 = 7.08 → 22.5 (not 21.5 with "out of the rotation tonight?"); a bench player (usual 14, 5 min) → ×1.6 on 10 × 0.292 → 9.5
  { const m5 = mf(live('nba', 4, 10, [110, 80], [row(A, St, { min: 20, pf: 1, st: 1 }), row(A, Bn, { min: 5, pf: 0 })], [St, Bn], [logOf(34), logOf(14)]));
    check('blowout: no "short night — out of the rotation tonight?" on top of garbage time — the starter about 22.5, the bench player\'s lift not cut (about 9.5)', m5[1] === 'ATA: ATA One 20.0 min, 1 PF → about 22.5 total (garbage time: the starters sit) · ATA Six (bench) 5.0 min, 0 PF → about 9.5 total (garbage time: the bench plays)' && !/short night/.test(m5.join('\n')), m5);
    const m6 = mf(live('nba', 4, 10, [96, 80], [row(A, St, { min: 20, pf: 1, st: 1 })], [St], [logOf(34)]));
    check('…a blowout watch (up 16, 10:00 left) is no short night either; a close game with the same minutes still is', /blowout watch: starters' minutes trimmed\)$/.test(m6[1] || '') && !/short night/.test(m6[1] || '') && /short night — out of the rotation tonight\?/.test(mf(live('nba', 4, 10, [96, 92], [row(A, St, { min: 20, pf: 1, st: 1 })], [St], [logOf(34)]))[1] || ''), m6); }
  check('moreReadings: FOUL TROUBLE RIGHT NOW is still there, MINUTES FROM HERE right after it', !!ft && !!mh && txt.indexOf('# MINUTES FROM HERE') > txt.indexOf('# FOUL TROUBLE RIGHT NOW') && /ATA One 16\.0 min, 3 PF → about 34 total/.test(mh), mh.split('\n').slice(1));
}

// ===================================================================== PACE & EFFICIENCY: schedule-adjusted ratings and the MATCHUP line
{
  // ATA's 8 games all on the road at 103 possessions (85 shots, 25 free throws, 10 offensive boards, 17 turnovers each side), scoring 110
  // and allowing 104; LEC's 8 all at home at 95 (80, 25, 10, 14), scoring 102 and allowing 98
  const tb = (fg, t3, ft, to) => ({ fg, '3fg': t3, fts: ft, oreb: 10, dreb: 30, to, pot: 15 });
  const mkA = (k, o = {}) => mkGame(400 + k, A, false, 110, 104, k + 1, [], tb('40/85', '10/30', '20/25', 17), tb('38/85', '9/30', '19/25', 17), [], { opp: o.opp ?? 900 + k, sport: o.sport });
  const mkH = (k, o = {}) => mkGame(500 + k, H, true, 102, 98, k + 1, [], tb('37/80', '10/28', '18/25', 14), tb('36/80', '9/28', '17/25', 14), [], { opp: o.opp ?? 950 + k, sport: o.sport });
  const games = [...Array.from({ length: 8 }, (_, k) => mkA(k)), ...Array.from({ length: 8 }, (_, k) => mkH(k))];
  const d = mkD('nba', games), txt = sec(S.brief(d), 'PACE & EFFICIENCY'), lg = S.lgHoops('nba', d), mu = line(txt, /^MATCHUP tonight[^\n]*/m);
  const poss = (103 * 95) / lg.pace;
  // (1.26 review) the league is the constants: the 32 team-games read in full are tonight's two sides' own (pace 99.0), no league sample
  check('lgHoops: the league\'s constants (pace 99.5, 115 per 100), never pulled toward tonight\'s two sides\' own games (32 team-games read, pace 99.0)', lg.n === 32 && lg.pace === 99.5 && lg.rtg === 115 && lg.tor === 0.14 && lg.tries3 === 16 * 58, lg);
  check('MATCHUP: ATA\'s road pace 103 × LEC\'s home pace 95 ÷ the league\'s 99.5 → 98.3 possessions', new RegExp(`^MATCHUP tonight: pace ATA 103\\.0 \\(its road games\\) × LEC 95\\.0 \\(its home games\\) ÷ league 99\\.5 → ${f1(poss).replace('.', '\\.')} possessions`).test(mu) && Math.abs(poss - 98.34) < 0.01, mu.slice(0, 140));
  // ratings raw: ATA O 110/103 = 106.8, D 104/103 = 101.0; LEC O 102/95 = 107.4, D 98/95 = 103.2 · home edge 2.5 → ±1.25 per 100 at 98.5
  const RA = { O: 11000 / 103, D: 10400 / 103 }, RH = { O: 10200 / 95, D: 9800 / 95 }, hh = 125 / poss, oA = (RA.O * RH.D) / lg.rtg - hh, oH = (RH.O * RA.D) / lg.rtg + hh;
  check('…each offence against the other\'s defence over the league rating, the home edge split → each side\'s points and the total', mu.includes(`ATA offence ${f1(RA.O)} vs LEC's defence ${f1(RH.D)} → ${f1(oA)} (away −${f1(hh)}), LEC ${f1(RH.O)} vs ATA's ${f1(RA.D)} → ${f1(oH)} (home +${f1(hh)}) → ATA ${f1((poss * oA) / 100)} – LEC ${f1((poss * oH) / 100)}, total ${f1((poss * (oA + oH)) / 100)}`), mu.slice(130, 420));
  // turnovers: ATA 17/103 a possession × LEC forcing 14/95, over the league's rate, × possessions; points off them from pot / turnovers forced
  const tA = (((17 / 103) * (14 / 95)) / lg.tor) * poss, tH = (((14 / 95) * (17 / 103)) / lg.tor) * poss, ftA = (((25 / 103) * (25 / 95)) / lg.ftp) * poss;
  check('…turnovers and free throws expected (and points off turnovers from what each side scores per turnover it forces)', mu.includes(`turnovers ATA ${f1(tA)} (LEC forces ${((14 / 95) / lg.tor).toFixed(2)}× the league)`) && mu.includes(`LEC ${f1(tH)} (ATA forces`) && mu.includes(`→ points off turnovers ATA ${f1(tH * (15 / 17))}, LEC ${f1(tA * (15 / 14))}`) && mu.includes(`free throws tried ATA ${f1(ftA)}`), mu.slice(mu.indexOf('turnovers'), mu.indexOf('turnovers') + 260));
  check('…no records known for the opponents: "not adjusted", and the MATCHUP uses the raw ratings', /ATA — last 8: [^\n]*\(0 of 8 opponents' records known — not adjusted\)/.test(txt) && !/schedule-adjusted/.test(mu) && clean(txt));
  { // (1.26 review) two fast, high-scoring sides: the pair effect is all theirs — 110 × 110 ÷ the league's 99.5, offences over the league's 115
    const fa = k => mkGame(420 + k, A, false, 125, 119, k + 1, [], tb('47/92', '12/34', '19/25', 17), tb('45/92', '11/34', '18/25', 17), [], { opp: 920 + k });
    const fh = k => mkGame(520 + k, H, true, 124, 121, k + 1, [], tb('46/92', '12/34', '20/25', 17), tb('45/92', '12/34', '19/25', 17), [], { opp: 970 + k });
    const df = mkD('nba', [...Array.from({ length: 8 }, (_, k) => fa(k)), ...Array.from({ length: 8 }, (_, k) => fh(k))]), mf = line(sec(S.brief(df), 'PACE & EFFICIENCY'), /^MATCHUP tonight[^\n]*/m);
    const pf = (110 * 110) / 99.5, RAf = { O: 12500 / 110, D: 11900 / 110 }, RHf = { O: 12400 / 110, D: 12100 / 110 }, hf = 125 / pf, Tf = (pf * ((RAf.O * RHf.D) / 115 - hf + (RHf.O * RAf.D) / 115 + hf)) / 100;
    check('…two fast sides (110 possessions each): ÷ the league\'s 99.5 → 121.6 possessions and the total from the league\'s 115 — not cut back toward their own games (shrunk toward them it read about 255)', mf.includes(`÷ league 99.5 → ${f1(pf)} possessions`) && mf.includes(`total ${f1(Tf)}`) && Tf > 258, mf.slice(0, 420)); }
  const d3 = mkD('nba', [...games.slice(0, 3), ...games.slice(8)]);
  check('3 games on one side → no MATCHUP line', !/^MATCHUP tonight/m.test(sec(S.brief(d3), 'PACE & EFFICIENCY')));
  const noOreb = mkD('nba', games.map(g => ({ ...g, full: { ...g.full, gameBoxScore: { ...g.full.gameBoxScore, teamBoxScores: g.full.gameBoxScore.teamBoxScores.map(t => ({ ...t, statValues: t.statValues.filter(x => x.label !== 'oreb') })) } } })));
  check('boxes without offensive rebounds: no NaN anywhere in the section', clean(sec(S.brief(noOreb), 'PACE & EFFICIENCY')) && /^MATCHUP tonight/m.test(sec(S.brief(noOreb), 'PACE & EFFICIENCY')));
  const dm = mkD('ncaam', games.map(g => ({ ...g, meta: { ...g.meta, sport: 'ncaam' } }))), mm = line(sec(S.brief(dm), 'PACE & EFFICIENCY'), /^MATCHUP tonight[^\n]*/m), pm = (103 * 95) / S.lgHoops('ncaam', dm).pace;
  check('men\'s college: the home edge is HOOPS_MODEL\'s 3 points (±1.5 per 100 possessions)', mm.includes(`(home +${f1(150 / pm)})`), mm.slice(150, 330));
  // schedule-adjusted: 6+ opponents' records known. ATA's road games against .750 teams (15-5) → opponents' net +5.4 per 100 (regressed
  // (15+4)/(20+8) = .679), plus the road half of the home edge → adjusted net above raw
  const strong = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(k => [900 + k, 1]));
  const st = { tables: { c: { rows: [...Object.keys(strong).map(id => ({ id: +id, w: 15, l: 5, t: 0 })), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ id: 950 + k, w: 10, l: 10, t: 0 }))] } }, labels: {} };
  const da = mkD('nba', games, { standings: st }), ta = sec(S.brief(da), 'PACE & EFFICIENCY');
  const la = line(ta, /ATA — last 8[^\n]*/), mNet = /net ([+-]\d+\.\d) raw → ([+-]\d+\.\d) adjusted for opponents \(their win rate \.75 on average, 0 home games\)/.exec(la);
  const net = ((19 / 28 - 0.5) * 30), hv = g => 250 / 103; // (per game: + half the opponent's net on offence and defence each, + the road half of the edge on each)
  check('schedule-adjusted: wins over .750 teams on the road → the adjusted net is above the raw one (deflated by the schedule), the MATCHUP says it uses them', !!mNet && +mNet[2] > +mNet[1] && Math.abs(+mNet[2] - (+mNet[1] + net + hv())) < 0.11 && /schedule-deflated by \d/.test(la) && /^MATCHUP tonight \(schedule-adjusted ratings\)/.test(line(ta, /^MATCHUP tonight[^\n]*/m)), la.slice(la.indexOf('net '), la.indexOf('net ') + 160));
  const lh = line(ta, /LEC — last 8[^\n]*/), mH2 = /net ([+-]\d+\.\d) raw → ([+-]\d+\.\d) adjusted/.exec(lh);
  check('…home games against .500 teams: the home edge taken out → adjusted below raw (inflated by playing at home)', !!mH2 && +mH2[2] < +mH2[1] && /schedule-inflated by 2\.6/.test(lh), lh.slice(lh.indexOf('net '), lh.indexOf('net ') + 160));
  const st3 = { tables: { c: { rows: [900, 901, 902].map(id => ({ id, w: 15, l: 5, t: 0 })) } }, labels: {} };
  check('college with 3 opponents\' records known → "not adjusted"', /\(3 of 8 opponents' records known — not adjusted\)/.test(sec(S.brief(mkD('ncaam', dm.teamData[1].games.map(m => ({ meta: m, full: dm.deep[m.id] })).concat(dm.teamData[4].games.map(m => ({ meta: m, full: dm.deep[m.id] }))), { standings: st3 })), 'PACE & EFFICIENCY')));
}

// ===================================================================== MINUTES BY GAME SCRIPT: after the 3rd, and about N tonight
{
  // six NBA games read in full, ATA One's minutes and the margin after three quarters (from the period rows, ATA's view): two 15+ (+20,
  // −18: 26 and 28 min), three within 6 (36, 37, 35), one +10 (34); a seventh went to overtime (an OT row) and is left out
  const Q = [[20, 26], [-18, 28], [2, 36], [-4, 37], [5, 35], [10, 34], [3, 44]];
  const per = (m3, ot) => [{ label: '1st', awayTeamScore: 25 + m3, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 25 + m3 }, ...(ot ? [{ label: 'OT', awayTeamScore: 12, homeTeamScore: 8 }] : [])];
  const games = Q.map(([m3, min], k) => mkGame(600 + k, A, false, 100 + (k === 6 ? 4 : 0), 100, k + 1, R[A].map((p, i) => row(A, p, { min: i === 0 ? min : 20, st: i < 5 })), {}, {}, per(m3, k === 6)));
  const log = { playerBoxScores: Array.from({ length: 8 }, (_, k) => ({ played: true, minutes: 33, started: 1, gameResultLabel: k % 2 ? 'W 110-104' : 'L 100-103', statValues: sv({ min: 33 }) })) };
  const d = mkD('nba', games, { key: [{ ...R[A][0], teamId: A }], feeds: [log] });
  const t0 = sec(more(d), 'MINUTES BY GAME SCRIPT'), p0 = t0.split('\n').find(l => /^ {2}after the 3rd: /.test(l)) || '';
  check('after the 3rd (ATA One): within 6 36.0 (3 games) · 15+ either way 27.0 (2 games) — of the 6 with no overtime; no "tonight" without the SCORING MODEL', p0 === '  after the 3rd: within 6 36.0 (3 games) · 15+ either way 27.0 (2 games) (of 6 read in full, no overtime)', p0);
  d.model = { blow: { p: 0.3 } };
  const p1 = sec(more(d), 'MINUTES BY GAME SCRIPT').split('\n').find(l => /^ {2}after the 3rd: /.test(l)) || '';
  // Y = 27.0 (the 15+ games), Z = 35.5 (the four others) → E = 0.3 × 27 + 0.7 × 35.5 = 32.95; Z − Y = 8.5 ≥ 5 → blowout-sensitive
  check('with the SCORING MODEL\'s 30% one-sided-game chance: about 0.3·27.0 + 0.7·35.5 = 33.0 tonight, blowout-sensitive', /→ about (32\.9|33\.0) tonight at the SCORING MODEL's 30% one-sided-game chance \(blowout-sensitive\)$/.test(p1), p1);
  // (1.26 review) in-game: the chance from here (blow.live), never the pre-game one; past the ¾ mark (no blow.live) no "about N tonight"
  { const dl = mkD('nba', games, { key: [{ ...R[A][0], teamId: A }], feeds: [log], live: true }); dl.model = { blow: { p: 0.15, live: { p: 0.99 } } };
    const pl = sec(more(dl), 'MINUTES BY GAME SCRIPT').split('\n').find(l => /^ {2}after the 3rd: /.test(l)) || '';
    check('live: "about N tonight" at the from-here chance (99% → 0.99·27.0 + 0.01·35.5 = 27.1), not the pre-game 15%', /→ about 27\.1 tonight at the SCORING MODEL's from-here 99% one-sided-game chance/.test(pl) && !/15%/.test(pl), pl);
    dl.model = { blow: { p: 0.15 } };
    const pq = sec(more(dl), 'MINUTES BY GAME SCRIPT').split('\n').find(l => /^ {2}after the 3rd: /.test(l)) || '';
    check('…past the ¾ mark (no from-here chance): no "about N tonight" — MINUTES FROM HERE sets MIN then', !/tonight at the SCORING MODEL/.test(pq) && /^ {2}after the 3rd: within 6 36\.0/.test(pq), pq); }
  check('…the starters\' line gets the same split', /\n {2}after the 3rd, each: within 6 [\d.]+ \(3 games\) · 15\+ either way [\d.]+ \(2 games\)/.test(sec(more(d), 'MINUTES BY GAME SCRIPT')));
  // men's college: with 10 minutes left, from the timeline's tl[12] — never a coarse one (built from the period rows)
  const gm = [0, 1, 2, 3].map(k => mkGame(650 + k, A, false, 70, 60, k + 1, R[A].map((p, i) => row(A, p, { min: i === 0 ? 30 + k : 20, st: i < 5 })), {}, {}, [{ label: '1st', awayTeamScore: 35, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 35, homeTeamScore: 30 }], { sport: 'ncaam' }));
  const sums = Object.fromEntries(gm.map((g, k) => [g.meta.id, flowOf(650 + k, A, false, [[35, 30], [30, 35]], k + 1, ['1st', '2nd'])]));
  const dmc = mkD('ncaam', gm, { key: [{ ...R[A][0], teamId: A }], feeds: [log], flow: { sched: {}, perTeam: {}, sums } });
  const mcm = sec(more(dmc), 'MINUTES BY GAME SCRIPT');
  for (const v of Object.values(sums)) v.coarse = true;
  const mcc = sec(more(dmc), 'MINUTES BY GAME SCRIPT');
  check('men\'s college: "with 10 minutes left" from the timeline; a coarse timeline gives no such part', /\n {2}with 10 minutes left: within 6 31\.5 \(4 games\)/.test(mcm) && !/with 10 minutes left:/.test(mcc), [mcm.split('\n').find(l => /10 minutes left:/.test(l)), mcc.split('\n').find(l => /10 minutes left/.test(l))]);
}

// ===================================================================== REBOUND & ASSIST CHANCES
{
  // ATA: five games read in full; its big (ATA Five) plays 35 min with 10 defensive and 2 offensive boards and 8 assists; the players'
  // rows sum to 35 defensive / 10 offensive boards, 40 baskets, 24 assists and 240 minutes (the team box says 45 defensive boards — a
  // college-style team rebound count that a player's share must not use). ATA misses 48 a game (40/88), its opponents 45 (40/85);
  // LEC misses 52 (38/90), its opponents 45 (41/86)
  const pl = (p, i) => row(A, p, { min: [35, 35, 35, 35, 35, 30, 20, 15][i], dreb: i === 4 ? 10 : [5, 4, 4, 4, 0, 4, 2, 2][i], oreb: i === 4 ? 2 : [1, 1, 1, 1, 0, 2, 1, 1][i], ast: i === 4 ? 8 : [4, 3, 3, 2, 0, 2, 1, 1][i], fg: `${i === 4 ? 6 : 5}/12`, st: i < 5 });
  const ga = [0, 1, 2, 3, 4].map(k => mkGame(700 + k, A, false, 100, 95, k + 1, R[A].map(pl), { fg: '40/88', dreb: 45 }, { fg: '40/85' }, [], { sport: 'ncaaw' }));
  const gh = n => Array.from({ length: n }, (_, k) => mkGame(750 + k, H, true, 95, 92, k + 1, [], { fg: '38/90' }, { fg: '41/86' }, [], { sport: 'ncaaw' }));
  const ra = sec(more(mkD('ncaaw', [...ga, ...gh(5)])), 'REBOUND & ASSIST CHANCES'), a = line(ra, /ATA \(last 5 read in full\)[^\n]*/);
  check('tonight\'s defensive-rebound chances: (LEC\'s 52 misses + ATA\'s opponents\' 45) / 2 = 48.5 against its usual 45 → ×1.08; offensive (48 + 45) / 2 = 46.5 against its own 48 → ×0.97',
    a === 'ATA (last 5 read in full): defensive-rebound chances tonight ~48.5 (LEC miss 52.0 a game, ATA\'s opponents 45.0) against ATA\'s usual 45.0 → ×1.08 · offensive chances ~46.5 against its own 48.0 → ×0.97', a);
  // his share on the floor: (10 / 35) ÷ (35 / (240 / 5)) = 39%; offensive (2 / 35) ÷ (10 / 48) = 27% — from the players' sum, not the team box
  check('a player\'s share of the boards on the floor: 10 in 35 min, the players\' 35 in 240 → 39% (offensive 27%), 12 rebounds a game → 12.3 per 36 (under 250 minutes: a small sample)', /share of ATA's defensive \/ offensive boards: ATA Five 39% \/ 27% \(12\.3 reb per 36, small sample\)/.test(ra), line(ra, / {2}on the floor[^\n]*/));
  // baskets: ATA makes 40, LEC allows 41 → 40.5 (×1.01); 24 assists on the players' 41 made baskets = 59%; ATA Five per 100 baskets on the
  // floor: 100 × (8 / 35) ÷ (41 / 48) = 27
  check('assist chances: made baskets tonight against the usual, the share assisted, assists per 100 of his side\'s baskets on the floor', /ATA makes 40\.0 baskets a game, LEC allows 41\.0 → ~40\.5 tonight \(×1\.01\), 59% of them assisted · per 100 ATA baskets with him on the floor: ATA Five 27 assists \(8\.2 per 36, small sample\)/.test(ra), line(ra, / {2}ATA makes[^\n]*/));
  const r3 = sec(more(mkD('ncaaw', [...ga, ...gh(3)])), 'REBOUND & ASSIST CHANCES');
  check('a side with fewer than 4 games read in full: no factor for either side, its usual misses only', /ATA \(last 5 read in full\): misses 48\.0 a game, its opponents 45\.0 \(too few games read in full on one side for tonight's factor\)/.test(r3) && !/×/.test(line(r3, /ATA \(last[^\n]*/)), line(r3, /ATA \(last[^\n]*/));
}

// ===================================================================== FOUL LOAD and the norm in FOUL TROUBLE RIGHT NOW
{
  // ATA Five (a big): 5, 5, 2, 1 fouls in 22, 22, 28, 28 min → 13 in 100 min = 4.7 per 36; 5+ (one from the NBA's 6) in 2 of 4
  const F = [[5, 22], [5, 22], [2, 28], [1, 28]];
  const games = F.map(([pf, min], k) => mkGame(800 + k, A, false, 100, 95, k + 1, [row(A, R[A][4], { min, pf, st: 1 }), row(A, R[A][1], { min: 20, pf: 1, st: 1 }), row(A, R[A][2], { min: 30, pf: 2, st: 1 })], { fg: '40/85' }, { fg: '38/85' }));
  const fl = sec(more(mkD('nba', games)), 'FOUL LOAD');
  check('FOUL LOAD: 4.7 fouls per 36, 5+ in 2 of 4, 22.0 min in those against 28.0 otherwise; the low-foul starters are not listed', /^ATA \(last 4 read in full\): ATA Five 4\.7 fouls per 36 — 5\+ fouls in 2 of 4, 22\.0 min in those against 28\.0 otherwise$/m.test(fl) && !/ATA Two|ATA Three/.test(fl.split('\n').slice(2).join(' ')), fl.split('\n').slice(1));
  const short = F.map(([pf], k) => mkGame(850 + k, A, false, 100, 95, k + 1, [row(A, R[A][4], { min: 20, pf, st: 1 })], { fg: '40/85' }, { fg: '38/85' }));
  check('under 100 minutes on file: not listed', !/ATA Five/.test(sec(more(mkD('nba', short)), 'FOUL LOAD')));
  const fr = mkGame(890, A, false, 100, 95, 0, [], {}, {});
  const dl = mkD('nba', games, { live: true, game: { period: 2, timeRemainingMinutes: 6, awayTeamScore: 40, homeTeamScore: 38 }, stats: { playerBoxScores: [row(A, R[A][4], { min: 12, pf: 3, st: 1 })], gameBoxScore: { teamBoxScores: [], periods: [] }, stats: {} } });
  check('live: FOUL TROUBLE RIGHT NOW carries his norm beside his fouls', /ATA: ATA Five 3 fouls in 12 min \(usually 4\.7 per 36; 5\+ fouls in 2 of his last 4\)/.test(sec(more(dl), 'FOUL TROUBLE RIGHT NOW')), sec(more(dl), 'FOUL TROUBLE RIGHT NOW').split('\n')[2]);
}

// ===================================================================== SHOOTING VS VOLUME
{
  // ATA One's last 20 (newest first), 30 min a game: 15 shots (9 twos, 5 made; 6 threes), free throws 4/5. Threes: 18/30 over the last 5,
  // 22/90 over the 15 before — a season of 40/120. ATA Seven: 8 games of 15 min, 30 shots in all (one game 0/0) — thin.
  const t3 = [3, 4, 4, 3, 4, ...Array.from({ length: 15 }, (_, k) => (k % 2 ? 2 : 1))];
  const log1 = { playerBoxScores: t3.map(m => ({ played: true, minutes: 30, started: 1, gameResultLabel: 'W 110-104', statValues: sv({ min: 30, pts: 10 + 3 * m + 4, fg: `${5 + m}/15`, '3fg': `${m}/6`, fts: '4/5' }) })) };
  const fga7 = [0, 4, 4, 4, 4, 5, 5, 4], log7 = { playerBoxScores: fga7.map(a => ({ played: true, minutes: 15, started: 0, gameResultLabel: 'L 100-104', statValues: sv({ min: 15, pts: a, fg: `${Math.floor(a / 2)}/${a}`, '3fg': '0/0', fts: '0/0' }) })) };
  const gH = (otb) => [0, 1, 2, 3].map(k => mkGame(1100 + k, H, true, 100, 98, k + 1, [], { fg: '38/85', fts: '20/26' }, otb));
  const key = [{ ...R[A][0], teamId: A }, { ...R[A][6], teamId: A }];
  const d = mkD('nba', gH({ fg: '40/80' }), { key, feeds: [log1, log7] }), sv1 = sec(more(d), 'SHOOTING VS VOLUME'), lg = S.lgHoops('nba', d);
  const e2 = (100 + 150 * lg.p2) / 330, e3 = (40 + 250 * lg.p3) / 370, eF = (80 + 100 * lg.ft) / 200, x5 = (e2 * 45 + 1.5 * e3 * 30) / 75;
  const vol = 30 * (0.3 * e2 * 2 + 0.2 * e3 * 3 + (1 / 6) * 1 * eF), pc = v => (100 * v).toFixed(1) + '%';
  const l1 = line(sv1, /ATA: ATA One[^\n]*/);
  check('the last 5 at 18/30 from three against a season of 40/120 → "hot shooting — expect some cooling" (eFG 69.3% against the 5 games\' mix at the expected %)',
    l1.startsWith(`ATA: ATA One: last 5 24.8 pts on 18.0 FGA/36 (his last 20: 18.0), 3PA 6.0, FTA 5.0 a game · eFG 69.3% vs ${pc(x5)} expected (2P 55.6% → ${pc(e2)}, 3P 60.0% → ${pc(e3)}) → hot shooting — expect some cooling · volume line at 30.0 min: ${f1(vol)} pts (LEC concedes free throws at 1.00× the league's rate)`), l1);
  check('…an opponent with no free throws in its boxes leaves the factor at 1', /LEC concedes free throws at 1\.00× the league's rate/.test(l1));
  const l7 = line(sv1, / {2}ATA Seven[^\n]*/);
  check('8 games and 30 shots (one game 0/0): listed, "thin", nothing divided by zero', /thin: 30 shots logged/.test(l7) && clean(sv1), l7);
  // an opponent that concedes 30 free throws to 80 shots: ((30 / 80) / the league's rate) ^ 0.7, pulled in by its 4 games out of 10
  const d2 = mkD('nba', gH({ fg: '30/80', fts: '22/30' }), { key, feeds: [log1, log7] }), lg2 = S.lgHoops('nba', d2), raw = 30 / 80 / lg2.ftr, of = 1 + (Math.pow(raw, 0.7) - 1) * (4 / 10);
  check('…one that concedes many: its factor ((30/80) ÷ the league)^0.7, shrunk by 4 / (4 + 6)', line(sec(more(d2), 'SHOOTING VS VOLUME'), /ATA: ATA One[^\n]*/).includes(`(LEC concedes free throws at ${of.toFixed(2)}× the league's rate)`), of);
  for (const sp of ['soccer', 'tennis']) check(`${sp}: no SHOOTING VS VOLUME`, !/SHOOTING VS VOLUME/.test(more({ ...d, game: { ...d.game, sport: sp } }, sp)));
}

// ===================================================================== THIN-SAMPLE PLAYERS
{
  // ATA, six games read in full. Its centres: Five starts (30 min, 12 pts, 9 reb, 2 ast), Eight comes off the bench (10 min, 4 / 3 / 1).
  // A new centre (ATA Rook) played only the newest two (12 min, 6 pts, 5 reb each) and starts tonight. ATA Six (in the key players, with a
  // 6-game log) appears in two of the six; ATA Seven, Out tonight, only in the newest.
  const rook = { id: A * 100 + 9, displayName: 'ATA Rook', firstName: 'ATA', lastName: 'Rook', position: 'C' };
  const games = [0, 1, 2, 3, 4, 5].map(k => mkGame(1200 + k, A, false, 100, 95, k + 1, [
    ...R[A].slice(0, 4).map(p => row(A, p, { min: 32, pts: 15, reb: 4, ast: 4, st: 1 })),
    row(A, R[A][4], { min: 30, pts: 12, reb: 9, ast: 2, st: 1 }), row(A, R[A][7], { min: 10, pts: 4, reb: 3, ast: 1 }),
    ...(k < 2 ? [row(A, R[A][5], { min: 15, pts: 6 }), row(A, rook, { min: 12, pts: 6, reb: 5 })] : []), ...(k === 0 ? [row(A, R[A][6], { min: 8, pts: 2 })] : [])], { fg: '40/85' }, { fg: '38/85' }));
  const log6 = { playerBoxScores: Array.from({ length: 6 }, () => ({ played: true, minutes: 15, statValues: sv({ min: 15 }) })) };
  const d = mkD('nba', games, { key: [{ ...R[A][5], teamId: A }], feeds: [log6], players: [{ ...rook, teamId: A }, { ...R[A][6], teamId: A, injuryStatus: 'Out' }], stats: { playerBoxScores: [row(A, rook, { min: 0, st: 1 })], gameBoxScore: { teamBoxScores: [], periods: [] } } });
  const ts = sec(more(d), 'THIN-SAMPLE PLAYERS'), lr = line(ts, /ATA Rook[^\n]*/);
  // the C group (Five + Eight): 240 min, 96 pts, 72 reb, 18 ast → per 36 14.4 / 10.8 / 2.7 / 0.0; his own 18.0 / 15.0 / 0.0; w = 24 / 174
  const w = 24 / 174, bl = (own, g) => w * own + (1 - w) * g, at = v => f1((v * 27) / 36);
  check('the rookie (2 games, 24 min): his C group\'s per 36 blended with his own at w = 24/174 (14%); starting tonight → the starting C\'s 30.0 − 3 for a first start; the range kept wide',
    lr === `ATA Rook (C; 2 games, 24 min read in full): starting tonight — ATA's starting C plays 30.0 (his first start: −3) → ~27.0 min · per 36 (pts / reb / ast / threes): his own 18.0 / 15.0 / 0.0 / 0.0; ATA's C group 14.4 / 10.8 / 2.7 / 0.0 → blended (14% his own) ${f1(bl(18, 14.4))} / ${f1(bl(15, 10.8))} / ${f1(bl(0, 2.7))} / 0.0 → at 27.0 min about ${at(bl(18, 14.4))} pts, ${at(bl(15, 10.8))} reb, ${at(bl(0, 2.7))} ast (keep the range wide: half to one and a half times this covers the 20th–80th)`, lr);
  check('a key player with a 6-game log is not listed (MINUTES WATCH has him); an Out player is not listed', !/ATA Six/.test(ts) && !/ATA Seven/.test(ts), ts.split('\n').slice(1));
  check('a side with fewer than 5 games read in full: no section', !/THIN-SAMPLE/.test(more(mkD('nba', games.slice(0, 4), { players: [{ ...rook, teamId: A }], stats: d.stats }))));
  // (1.26 review) four mop-up players (24 min each in the newest game, none before) listed ahead of him on /players: the cap of 4 a side
  // still takes the one starting tonight first, then by minutes in the newest game
  { const deep = [1, 2, 3, 4].map(k => ({ id: A * 100 + 20 + k, displayName: `ATA Deep${k}`, firstName: 'ATA', lastName: `Deep${k}`, position: 'F' }));
    const g2 = games.map((g, k) => (k === 0 ? { ...g, full: { ...g.full, playerBoxScores: [...g.full.playerBoxScores, ...deep.map(p => row(A, p, { min: 24, pts: 8 }))] } } : g));
    const d2 = mkD('nba', g2, { key: [{ ...R[A][5], teamId: A }], feeds: [log6], players: [...deep.map(p => ({ ...p, teamId: A })), { ...rook, teamId: A }], stats: d.stats });
    const t2 = sec(more(d2), 'THIN-SAMPLE PLAYERS'), names = (t2.match(/ATA (Rook|Deep\d) \(/g) || []).map(x => x.slice(4, -2));
    check('the 4-a-side cap ranks before it cuts: ATA Rook (starting tonight) first, then three of the mop-up players — never roster order', names.length === 4 && names[0] === 'Rook' && names.slice(1).every(n => /^Deep\d$/.test(n)), names); }
}

// ===================================================================== THREE-POINT VARIANCE: tonight's expected threes
{
  const gA = [0, 1, 2, 3, 4].map(k => mkGame(1300 + k, A, false, 100, 95, k + 1, [], { '3fg': '12/35', fg: '40/85', fts: '15/20' }, { '3fg': '11/33', fg: '38/85', fts: '15/20' }));
  const gH = n => Array.from({ length: n }, (_, k) => mkGame(1350 + k, H, true, 100, 95, k + 1, [], { '3fg': '10/30', fg: '38/84', fts: '15/20' }, { '3fg': '12/34', fg: '40/85', fts: '15/20' }));
  const d = mkD('nba', [...gA, ...gH(4)]), tf = sec(more(d), 'THREE-POINT VARIANCE & FREE THROWS'), L = S.lgHoops('nba', d).p3;
  // ATA: tries 0.6 × 35 + 0.4 × LEC's 34 allowed = 34.6; its own 60/175 pulled toward the league (250 tries), LEC's 48/136 allowed (750)
  const tries = 0.6 * 35 + 0.4 * 34, pOwn = (60 + 250 * L) / 425, pDef = (48 + 750 * L) / 886, p3 = pOwn + (pDef - L), E = tries * p3, sd = Math.sqrt(tries * p3 * (1 - p3));
  const la = line(tf, /^ATA tonight:[^\n]*/m);
  check('expected threes: tries from both sides, his own % shrunk (250) plus what LEC allows over the league (750), the 10th–90th of makes',
    la === `ATA tonight: ~${f1(E)} threes on ~${f1(tries)} tries (${f1(100 * p3)}% — its own 34.3% on 175 tries pulled toward the league's ${f1(100 * L)}%; LEC allows 35.3%, which counts for little) · 10th–90th percentile ${Math.round(E - 1.2816 * sd)}–${Math.round(E + 1.2816 * sd)} made: threes alone move ATA's points by about ±${Math.round(3 * 1.2816 * sd)}`, la);
  const l0 = S.lgHoops('nba', { deep: {}, game: { id: 1 } });
  check('the league\'s 3P% is the constant (NBA .36), with no games read in full and with them (those are tonight\'s two sides\' own — no league sample)', l0.p3 === 0.36 && l0.n === 0 && S.lgHoops('nba', d).n === 18 && L === 0.36 && S.lgHoops('nba', d).tries3 === 596, { L, n: S.lgHoops('nba', d).n }); // (the pool: 175 + 165 + 120 + 136 = 596 tries, 18 team-games)
  check('a side with fewer than 4 games read in full: no "tonight" line for either side', !/tonight: ~/.test(sec(more(mkD('nba', [...gA, ...gH(3)])), 'THREE-POINT VARIANCE & FREE THROWS')));
}

// ===================================================================== HALVES & LEAD SWINGS: the rout share and the league line
{
  // 64 NBA games on file, home team's view: 20 like (+6, +6, +4, −6) → +12 at the half, +16 after the 3rd, +10 at the end; 20 like (−5, −5,
  // −5, −5) → −10, −15, −20; 24 like (0, 0, +2, +2) → 0, +2, +4
  const G1 = [[30, 24], [28, 22], [26, 22], [20, 26]], G2 = [[20, 25], [20, 25], [20, 25], [20, 25]], G3 = [[25, 25], [25, 25], [27, 25], [27, 25]];
  const sums = {}; let n = 0;
  for (const [parts, k] of [[G1, 20], [G2, 20], [G3, 24]]) for (let i = 0; i < k; i++) { n++; sums['L' + n] = flowOf(2000 + n, 3000 + n, true, parts, 3); }
  const run = (sp, sm, perTeam = {}) => sec(more(mkD(sp, [], { flow: { sched: {}, perTeam, sums: sm } })), 'HALVES & LEAD SWINGS');
  const hs = run('nba', sums), ll = line(hs, /All NBA games[^\n]*/);
  // 10+ at the half (40): the leader's 2nd half −2 (20) and +10 (20) → +4.0; won all, none under 5 ahead · 15+ after the 3rd (40): the 4th
  // −6 and +5 → −0.5, won all · Σ(mH·mR) / Σ(mR²) = (20·120 + 20·200) / (20·100 + 20·400 + 24·16) = 6400 / 10384 = 0.62; in games decided by
  // 15+ (the 20 of −20) mH / mR = 0.50; the 1st quarter: (20·6·10 + 20·(−5)·(−20)) / 10384 = 0.31
  check('the league line: a 10+ lead at the half (40) → the 2nd half +4.0 for the leader, won 100%, under 5 ahead in 0% · a 15+ lead after the 3rd (40) → the 4th −0.5, won 100% · half-time margin 0.62 of the final (0.50 in games decided by 15+; the 1st quarter alone 0.31)',
    ll === 'All NBA games on file (64): a 10+ lead at the half (40) → the 2nd half went +4.0 for the leader on average; the leader won 100% and finished under 5 ahead (or lost) in 0% · a 15+ lead after the 3rd quarter (40) → the 4th quarter -0.5, won 100% · the half-time margin is 0.62 of the final margin on average (0.50 in games decided by 15+; the 1st quarter alone 0.31)', ll);
  const s59 = Object.fromEntries(Object.entries(sums).slice(0, 59));
  check('fewer than 60 games on file: no league line', !/All NBA games/.test(run('nba', s59)));
  // men's college, coarse timelines (from period rows): nothing exact with 10 minutes left — that part stays out
  const sc = {}; let m = 0;
  for (let i = 0; i < 60; i++) { m++; sc['C' + m] = flowOf(4000 + m, 5000 + m, true, i < 30 ? [[45, 30], [30, 40]] : [[30, 40], [40, 25]], 3, ['1st', '2nd'], { coarse: true }); }
  const lc = line(run('ncaam', sc), /All NCAAM games[^\n]*/);
  check('men\'s college with coarse timelines: the league line without the "with 10 minutes left" part, and no 1st-quarter share', /^All NCAAM games on file \(60\): a 10\+ lead at the half/.test(lc) && !/10 minutes left/.test(lc) && !/1st quarter/.test(lc), lc);
  // a side's rout share: ATA's four wins by 15+ led by 10, 12, 8, 14 at the half (finals +20, +18, +16, +22) → 44 / 76 = 58%; after the 1st
  // quarter 5, 6, 4, 7 → 22 / 76 = 29%
  const W = [[5, 5, 5, 5], [6, 6, 3, 3], [4, 4, 4, 4], [7, 7, 4, 4]].map(q => q.map(x => [25 + x, 25]));
  const ss = {}, per = [];
  W.forEach((q, k) => { ss['w' + k] = flowOf(6000 + k, A, false, q, k + 1); per.push('w' + k); });
  for (let k = 0; k < 2; k++) { ss['x' + k] = flowOf(6100 + k, A, false, [[25, 25], [25, 25], [25, 27], [25, 26]], k + 5); per.push('x' + k); }
  const rs = line(run('nba', ss, { [A]: per }), / {2}in its wins by 15\+[^\n]*/);
  check('a side\'s rout share: in its 4 wins by 15+ it led by 11.0 at the half — 58% of the final margin (after the 1st quarter 29%)', rs === '  in its wins by 15+ (4) it led by 11.0 at the half — 58% of the final margin (after the 1st quarter 29%)', rs);
  const two = Object.fromEntries(Object.entries(ss).filter(([k]) => k !== 'w2' && k !== 'w3'));
  check('fewer than 3 wins by 15+: no such clause', !/in its wins by 15\+/.test(run('nba', two, { [A]: Object.keys(two) })));
}

// ===================================================================== REST & SCHEDULE: rest nights (NBA / WNBA)
{
  // tonight Dec 2 after a game on Dec 1 (a back-to-back's second night). Earlier back-to-backs: Nov 1/2, Nov 9/10, Nov 20/21 (evening games,
  // 23:30 UTC). ATA One (born 1991): Nov 2 not played (no injury), Nov 10 did not play (no injury), Nov 21 played 29 min — played the night
  // before each time and wasn't listed hurt the next game → he rested twice → HIGH
  const dates = ['2026-11-01', '2026-11-02', '2026-11-09', '2026-11-10', '2026-11-20', '2026-11-21', '2026-12-01'];
  const at = s => `${s}T23:30:00.000Z`;
  const gA = dates.map((s, k) => mkGame(3000 + k, A, k % 2 === 0, 110, 100, 0, [], {}, {}, [], { at: at(s) }));
  const gH = ['2026-11-26', '2026-11-30'].map((s, k) => mkGame(3100 + k, H, true, 100, 98, 0, [], {}, {}, [], { at: at(s) }));
  const st = { '2026-11-02': { played: false }, '2026-11-10': { didNotPlay: true, injuryStatus: null }, '2026-11-21': { min: 29 } };
  const logOf = o => ({ playerBoxScores: dates.map((s, k) => { const x = { ...(o[s] || { min: [30, 0, 32, 0, 33, 0, 34][k] }) }; return { gameId: 3000 + k, dateTime: at(s), played: x.played ?? !x.didNotPlay, didNotPlay: !!x.didNotPlay, injuryStatus: x.injuryStatus ?? null, minutes: x.min || 0, statValues: x.min ? sv({ min: x.min, pts: 15, fg: '6/14' }) : [] }; }).reverse() });
  const key = [{ ...R[A][0], teamId: A, birthDate: '1991-05-01' }];
  const mk = (sport, o = st) => mkD(sport, [...gA, ...gH], { key, feeds: [logOf(o)], game: { dateTime: at('2026-12-02') }, at: new Date(at('2026-12-02')) });
  const rl = sec(S.brief(mk('nba')), 'REST & SCHEDULE'), la = line(rl, /ATA — [^\n]*/);
  check('the 2nd night of a back-to-back: ATA One (35) played 1 of 3 such nights (sat 2, no injury listed) → rest risk HIGH, check INJURIES / STATUS',
    la === 'ATA — 2nd night of a back-to-back tonight: ATA One (age 35) on 0 rest this season played 1 of 3 (sat 2, 2 with no injury listed each time), 29.0 min vs 32.3 on 1+ rest (1 game — thin) → rest risk HIGH: check INJURIES / STATUS', la);
  check('…the other side (two days\' rest) gets no such line', !/LEC — /.test(rl));
  const hurt = line(sec(S.brief(mk('nba', { ...st, '2026-11-10': { didNotPlay: true, injuryStatus: 'Out' } })), 'REST & SCHEDULE'), /ATA — [^\n]*/);
  check('an "Out" DNP counts as hurt, not rest (sat 2: 1 with no injury listed, 1 hurt)', /played 1 of 3 \(sat 2, 1 with no injury listed, 1 hurt\)/.test(hurt) && /rest risk HIGH/.test(hurt), hurt); // (35 and rested once: still HIGH)
  check('men\'s college: no rest-night lines', !/on 0 rest this season/.test(S.brief(mk('ncaam'))));
}

// ===================================================================== SCORING BASELINE: conference rows (college)
{
  // ATA's season: 9 non-conference games at +20 (one against a non-D1 side with no conference), 5 Big 12 games at +3; tonight both sides are Big 12
  const non = Array.from({ length: 9 }, (_, k) => mkGame(4000 + k, A, true, 85, 65, 20 + k, [], {}, {}, [], { sport: 'ncaam', conf: 'Big 12', oconf: k === 0 ? null : 'Patriot' }));
  const conf = Array.from({ length: 5 }, (_, k) => mkGame(4100 + k, A, k % 2 === 0, 73, 70, 2 + k, [], {}, {}, [], { sport: 'ncaam', conf: 'Big 12', oconf: 'Big 12' }));
  const d = mkD('ncaam', [...non, ...conf], { confA: 'Big 12', confH: 'Big 12' }), bl = sec(S.brief(d), 'SCORING BASELINE');
  const lc = line(bl, /ATA — non-conference[^\n]*/);
  check('college: non-conference (9) 85.0-65.0 (+20.0) against Big 12 (5) 73.0-70.0 (+3.0) → tonight is a Big 12 game: lean on the conference row (a null-conference opponent counted as non-conference)',
    lc === 'ATA — non-conference (9): 85.0-65.0 (+20.0, total 150.0) · Big 12 (5): 73.0-70.0 (+3.0, total 143.0) → tonight is a Big 12 game: lean on the conference row', lc);
  check('…the season-feed rows\' lines never reach the briefing', !/13\.25|333\.25|555|moneyline|spread/i.test(bl));
  const few = mkD('ncaam', [...non, ...conf.slice(0, 2)], { confA: 'Big 12', confH: 'Big 12' });
  check('fewer than 4 conference games: one line, "not enough yet"', /ATA — conference play: 2 games so far — not enough yet to set apart from its 9 non-conference games/.test(sec(S.brief(few), 'SCORING BASELINE')));
  // (1.26 review) late in the season the season feed's page (newest ~20) holds 18 conference games and only 2 non-conference ones: the
  // conference row still stands (no "not enough yet" beside 18 games), without a non-conference part
  { const c18 = Array.from({ length: 18 }, (_, k) => mkGame(4200 + k, A, k % 2 === 0, 73, 70, 2 + k, [], {}, {}, [], { sport: 'ncaam', conf: 'Big 12', oconf: 'Big 12' }));
    const late = sec(S.brief(mkD('ncaam', [...non.slice(0, 2), ...c18], { confA: 'Big 12', confH: 'Big 12' })), 'SCORING BASELINE'), ll = line(late, /ATA — (Big 12|non-conference|conference play)[^\n]*/);
    check('18 conference games, 2 non-conference: "ATA — Big 12 (18): …" with no non-conference part and no "not enough yet"', ll === 'ATA — Big 12 (18): 73.0-70.0 (+3.0, total 143.0) → tonight is a Big 12 game: lean on the conference row' && !/not enough yet/.test(late), ll); }
  check('NBA: no conference rows', !/conference/i.test(sec(S.brief(mkD('nba', [...non, ...conf].map(g => ({ ...g, meta: { ...g.meta, sport: 'nba' } })), { confA: 'East', confH: 'East' })), 'SCORING BASELINE')));
}

// ===================================================================== nothing crashed
{
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed/i.test(it.kind)).map(it => it.detail);
  check('no reading section crashed anywhere in this file', !crashed.length, crashed);
}

done();
