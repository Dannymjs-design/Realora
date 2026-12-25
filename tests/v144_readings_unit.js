// 1.44 — the readings the misses asked for in the report after 1.42 (v1.39.0) that nothing built yet: basketball's FIRST QUARTERS,
// HOT & COLD STARTS, LATE LEADS & OVERTIME, ROTATION LATELY, POINT SOURCES & SHOT SHARE, PLAYERS HOME & AWAY, TURNOVER BATTLE & SLOW FOES;
// soccer's LATE CHASE & COLLAPSE, CARDS BY SCORE & POSSESSION, SHOTS ON TARGET & SAVES; hockey's BIG NIGHTS & TOP-LINE POINTS, ONE-GOAL
// GAMES LATE, PENALTIES & POWER PLAYS; the sections they deepened; the asks filed under them. Each section's numbers are worked out by hand
// from made-up data shaped like Real's (the listed games carry odds fields in a Proxy that records any read). Plain Node, the real script
// through tests/_script.js.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'stateReadings', 'pbpSummary', 'READING_SYSTEM', 'FIX_BUILT_V', 'FIX_BUILT', 'fixCover', 'readingKey', 'diag'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);

// a basketball timeline in flowSummary's shape from each side's points in the 16 steps of regulation (`mine` / `theirs` for side `tid`)
const tlOf = (id, tid, home, mine, theirs, ago, o = {}) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
  const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])), fin = o.ot ? [tl[16][0] + o.ot[0], tl[16][1] + o.ot[1]] : tl[16];
  return { a: home ? o.opp ?? 900 + id : tid, h: home ? tid : o.opp ?? 900 + id, t: days(ago), lab: o.ot ? ['1st', '2nd', '3rd', '4th', 'OT'] : ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]).concat(o.ot ? [fin] : []), fin, tl, ...(o.ot ? { fv: 1 } : {}) }; }; // (fv: a summary made since 1.25's regulation fix — an older one with an overtime stays out of the league pool)
const q4 = parts => { const s = parts.flatMap(([f, a]) => [0, 1, 2, 3].map(() => [f / 4, a / 4])); return [s.map(x => x[0]), s.map(x => x[1])]; }; // quarters → 16 steps

(async () => {
  // ===================================================================== basketball: FIRST QUARTERS
  {
    const sums = {}, per = { [A]: [], [H]: [] }, add = (id, parts, ago) => { const [m, t] = q4(parts); sums[id] = tlOf(id, A, false, m, t, ago); per[A].push(String(id)); };
    // ATA (away), its last 10: two fast starts (36-24 = 60), two 28-22, one 20-30 it won, two slow ones (18-22 = 40), three level at 25
    add(1, [[36, 24], [25, 25], [25, 25], [25, 25]], 1); add(2, [[36, 24], [25, 25], [25, 25], [25, 25]], 2);
    add(3, [[28, 22], [25, 25], [25, 25], [25, 25]], 3); add(4, [[28, 22], [25, 25], [25, 25], [25, 25]], 4);
    add(5, [[20, 30], [35, 25], [25, 20], [25, 20]], 5);
    add(6, [[18, 22], [25, 25], [25, 25], [25, 25]], 6); add(7, [[18, 22], [25, 25], [25, 25], [25, 25]], 7);
    for (const i of [8, 9, 10]) add(i, [[25, 25], [25, 20], [25, 25], [25, 25]], i);
    oddsRead.clear();
    const fq = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums }, metas: Object.keys(sums).map((id, i) => metaRow(+id, A, false, 100, 100, i + 1, 'nba')) })), 'FIRST QUARTERS');
    // ahead after the 1st: 1–4; behind: 5, 6, 7 (won only 5); level 8–10 · the 1st quarter (36·2 + 28·2 + 20 + 18·2 + 25·3)/10 = 25.9 against 24.1
    check('FIRST QUARTERS (ATA): ahead in 4, level in 3, behind in 3 (6/10) · 25.9-24.1 · behind it still won 1 of 3, ahead it won 4 of 4',
      /ATA \(last 10 minute by minute\): after the 1st quarter — ahead in 4, level in 3, behind in 3 \(behind or level in 6\/10\) · the 1st quarter 25\.9-24\.1 on average · behind after the 1st quarter it still won 1 of 3, ahead after the 1st quarter it won 4 of 4/.test(fq), fq.slice(0, 400));
    // its 1st quarter usually totals 50: fast (60) twice — regulation 210 against 240; slow (40) twice — 190 against 160; all ten 198.5
    check('…after a fast start (2) regulation 210.0 against 240.0 at four times the pace (-30.0) · after a slow one (2) 190.0 against 160.0 (+30.0) · its regulation total 198.5',
      /after a fast start \(2; the 1st quarter 12%\+ over its usual 50\.0\) regulation came to 210\.0, against 240\.0 at four times that pace \(-30\.0\) · after a slow one \(2; 12%\+ under\) regulation came to 190\.0, against 160\.0 at four times that pace \(\+30\.0\) · its regulation total 198\.5 \(last 10\)/.test(fq), fq);
    check('…clean, no odds field read', clean(fq) && oddsRead.size === 0, [...oddsRead]);
    // men's college: the first 10 minutes (the 4th of 16 steps of 40 minutes), no quarters in its timelines
    const nc = sec(asked(mkD('ncaam', { flow: { sched: {}, perTeam: per, sums: Object.fromEntries(Object.entries(sums).map(([id, s]) => [id, { ...s, lab: ['H1', 'H2'], cum: [s.tl[0], s.tl[8], s.tl[16]] }])) } })), 'FIRST QUARTERS');
    check('…men\'s college reads the first 10 minutes', /after 10 minutes — ahead in 4, level in 3, behind in 3/.test(nc) && /fast or slow first 10 minutes/.test(nc), nc.slice(0, 300));
    // live: tonight's 1st quarter from Real's period rows
    const lv = sec(asked(mkD('nba', { live: true, period: 2, periodName: '2nd', trm: 6, score: [40, 30], flow: { sched: {}, perTeam: per, sums }, stats: { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 33, homeTeamScore: 25 }], teamBoxScores: [] }, playerBoxScores: [] } })), 'FIRST QUARTERS');
    check('…live: "TONIGHT after the 1st quarter: ATA 33-25 LEC — 58 points, four times that 232"', /TONIGHT after the 1st quarter: ATA 33-25 LEC — 58 points, four times that 232/.test(lv), lv.slice(-300));
  }

  // ===================================================================== basketball: LATE LEADS & OVERTIME
  {
    // LEC (home), its last 8: up 6 with 6 minutes left (step 14 of 16) in all — two level at the end (overtime), two lost 84-86, four held
    const sums = {}, per = { [A]: [], [H]: [] };
    const lateG = (id, tid, home, m6, endM, ago, ot) => { // the side `tid` m6 up at step 14, endM up at the end of regulation (6 a step for it)
      const mine = Array(16).fill(6), theirs = Array(16).fill(6); mine[14] = mine[15] = 3; theirs[0] = 6 - Math.min(6, m6); theirs[1] = 6 - Math.max(0, m6 - 6);
      const rest = 6 + (m6 - endM); theirs[14] = Math.floor(rest / 2); theirs[15] = rest - theirs[14]; return tlOf(id, tid, home, mine, theirs, ago, ot ? { ot } : {}); };
    for (let i = 0; i < 8; i++) { const id = 60 + i; sums[id] = lateG(id, H, true, 6, i < 2 ? 0 : i < 4 ? -2 : 6, i + 1, i < 2 ? [5, 7] : null); per[H].push(String(id)); }
    const ll = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums } })), 'LATE LEADS & OVERTIME');
    check('LATE LEADS & OVERTIME (LEC): up 5–7 with ~6.0\' left in 8: the lead gone by the end of regulation in 4 (level in 2) · to overtime in 2/8',
      /LEC \(last 8 minute by minute\): up 5–7 with ~6\.0' left in 8: the lead gone by the end of regulation in 4 \(level in 2\) · to overtime in 2\/8/.test(ll), ll);
    // the league (40 games, none of them the two sides'): 10 at each margin 1, 3, 6, 9 with ~6 minutes left; level at the end in 5, 2, 1, 0;
    // a 6-point lead gone in 3 (1 level, 2 lost); every overtime added 12
    const lg = {};
    const mk = (n, m6, ends) => ends.forEach((e, i) => { const id = 1000 + n + i; lg[id] = lateG(id, 3000 + id, true, m6, e, 1, e === 0 ? [5, 7] : null); });
    mk(0, 1, [0, 0, 0, 0, 0, 1, 1, 1, 1, 1]); mk(10, 3, [0, 0, 3, 3, 3, 3, 3, 3, 3, 3]); mk(20, 6, [0, -2, -2, 6, 6, 6, 6, 6, 6, 6]); mk(30, 9, Array(10).fill(9));
    const lgT = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: {}, sums: lg } })), 'LATE LEADS & OVERTIME');
    check('…the league: level at the end by the margin 0–2 50% (10), 3–4 20% (10), 5–7 10% (10), 8–10 0% (10) · a 5–7 lead gone in 30% · to overtime in 20% · an overtime adds ~12.0 (8 on file)',
      /All NBA games on file \(40\): level at the end of regulation by the margin with ~6\.0' left: 0–2 50% \(10\), 3–4 20% \(10\), 5–7 10% \(10\), 8–10 0% \(10\) · a 5–7 lead then was gone by the end of regulation in 30% \(10\) · to overtime in 20% · an overtime adds ~12\.0 points \(8 on file\)/.test(lgT), lgT);
    // live, a 1-point game with 4 minutes left (step 15): the games within a point of 1 then — the ten at 1 (level 5), two at 3 that end level
    // (2 then) and two 6-up that lost (2 then): 14, 7 level → 50%; the mix 50 / 50, ≈ 6.0 points on average
    const lv = sec(asked(mkD('nba', { live: true, period: 4, periodName: '4th', trm: 4, score: [99, 100], flow: { sched: {}, perTeam: {}, sums: lg } })), 'LATE LEADS & OVERTIME');
    check('…live: "a 1-point game with ~4.0\' of regulation left — … at ~45.0\' went to overtime in 50% (14); … regulation plus ~12.0 in ~50% (≈ 6.0 points on average)"',
      /TONIGHT: a 1-point game with ~4\.0' of regulation left — the league's games within a point of that margin at ~45\.0' went to overtime in 50% \(14\); the total is a mix — regulation alone in ~50%, regulation plus ~12\.0 in ~50% \(≈ 6\.0 points on average\)/.test(lv), lv.slice(-500));
    check('…clean', clean(ll + lgT + lv));
  }

  // ===================================================================== basketball: games read in full — ROTATION LATELY, POINT SOURCES & SHOT SHARE, TURNOVER BATTLE
  {
    // ATA's last 8 (dates: 1, 2, 3 days ago, then 12–16 — a 9-day break before the 3rd newest); P1–P4 start every game, P5 the older five
    // (not in the last three boxes), P6 the last three (30 min; off the bench for 8 before), P7 15 min off the bench in all
    const ago = [1, 2, 3, 12, 13, 14, 15, 16], deep = {}, metas = [];
    const pl = (id, nm, o) => ({ teamId: A, playerId: id, player: { id, firstName: 'P', lastName: nm }, position: o.pos || 'G', started: o.st ? 1 : 0, statValues: sv({ min: o.min, fg: o.fg, '3fg': o.t3 || '0/0', fts: o.ft || '0/0', pts: o.pts, reb: 4, ast: 3, stl: 1, pf: 2 }) });
    ago.forEach((a, i) => {
      const id = 200 + i, recent = i < 3, rows = [pl(501, '1', { st: 1, min: 34, fg: '10/20', t3: '2/6', ft: '6/8', pts: 28 }), pl(502, '2', { st: 1, min: 32, fg: '6/12', t3: '3/7', pts: 15 }),
        pl(503, '3', { st: 1, min: 32, fg: '4/10', pts: 8, pos: 'F' }), pl(504, '4', { st: 1, min: 32, fg: '4/10', pts: 8, pos: 'C' })];
      if (recent) rows.push(pl(506, '6', { st: 1, min: 30, fg: '4/8', pts: 8 })); else rows.push(pl(505, '5', { st: 1, min: 32, fg: '4/8', pts: 8 }), pl(506, '6', { min: 8, fg: '1/2', pts: 2 }));
      rows.push(pl(507, '7', { min: 15, fg: '2/5', pts: 4 }));
      const big = i < 2, us = big ? 120 : 100, them = big ? 100 : 98, tv = i < 4 ? { to: 12, oto: 15, pot: 20, opot: 14 } : { to: 16, oto: 10, pot: 12, opot: 18 };
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '31/65', '3fg': '5/15', fts: '6/8', to: tv.to, stl: 8, pot: tv.pot, reb: 42 }) }, { teamId: 900 + id, statValues: sv({ fg: '38/80', '3fg': '8/24', fts: '10/14', to: tv.oto, stl: 6, pot: tv.opot, reb: 38 }) }] }, playerBoxScores: rows, metadata: {} };
      metas.push(metaRow(id, A, false, us, them, a, 'nba'));
    });
    // slow foes: the opponents of the two newest games total 180 in their other games on file, the rest 220 (three each)
    const sums = {}; let sid = 7000;
    for (const [i] of ago.entries()) for (let k = 0; k < 3; k++) { const o = 900 + 200 + i, tot = i < 2 ? 180 : 220; sums[sid] = { a: o, h: 5000 + sid, t: days(20 + k), fin: [tot / 2, tot / 2], tl: [[0, 0]] }; sid++; }
    oddsRead.clear();
    const txt = asked(mkD('nba', { deep, metas, flow: { sched: {}, perTeam: {}, sums } })), ro = sec(txt, 'ROTATION LATELY'), ps = sec(txt, 'POINT SOURCES & SHOT SHARE'), tb = sec(txt, 'TURNOVER BATTLE & SLOW FOES');
    check('ROTATION LATELY: started all of the last 3: P 1, P 2, P 3, P 4, P 6 · new to the five: P 6 (3 of 3, 0 of the 5 before) · out of it: P 5 (5 of the 5 before, 0 of the last 3 — not playing)',
      /ATA \(last 8 read in full; starters as Real marks them\): started all of the last 3: P 1, P 2, P 3, P 4, P 6 · new to the five: P 6 \(3 of 3, 0 of the 5 before\) · out of it: P 5 \(5 of the 5 before, 0 of the last 3 — not playing\)/.test(ro), ro);
    // (1.84.45, "Fix them all": over the games he played — P 5 was in none of the last 3, no "0.0")
    check('…minutes, the last 3 against the 5 before: P 5 in none (32.0), P 6 30.0 (8.0)', /minutes, the last 3 against the 5 before \(the games he played\): P 5 in none \(32\.0\), P 6 30\.0 \(8\.0\)/.test(ro), ro);
    check('…after a break of 7+ days (1): 9 days off → 1 of the five changed, 6 played 10+ min (6 the game before)', /after a break of 7\+ days \(1\): 9 days off → 1 of the five changed, 6 played 10\+ min \(6 the game before\)/.test(ro), ro);
    // P1: 20 of the side's 65 shots in the newest three, 67 in the five before (P6's 2 off the bench) — 160 of 530 (30%), in its two
    // lowest-scoring games (the 3rd newest and the 4th: 100 each) 40 of 132 (30%); points 28 a game — 6 from free throws (21%), 6 from
    // threes (21%), his best two 56 of 224 (25%)
    check('POINT SOURCES & SHOT SHARE: P 1 30% (30%) of the shots · 28.0 a game — free throws 21%, threes 21%; best two nights 25% (median 28); 20.0 shots a game (±0.0)',
      /share of the side's shots \(in its 2 lowest-scoring games\): P 1 30% \(30%\)/.test(ps) && /P 1 28\.0 a game — free throws 21%, threes 21%; his best two nights 25% of his points \(median 28\); 20\.0 shots a game \(±0\.0\)/.test(ps), ps);
    check('…by the margin: its 15+ wins (2) against games within 6 (6)', /by the margin — its 15\+ wins \(2\) \/ games within 6 \(6\), points in minutes: P 1 28\.0 in 34\.0' \/ 28\.0 in 34\.0'/.test(ps), ps);
    // turnovers (12·4 + 16·4)/8 = 14.0 against (15·4 + 10·4)/8 = 12.5; lost the battle in the older 4 (won all), won it in the newer 4;
    // points off turnovers 16.0-16.0, behind in 4; of its 112 turnovers 48 were the other side's steals (43%)
    check('TURNOVER BATTLE: 14.0 a game against 12.5 · lost the battle in 4 (won 4 of them), won it in 4 (won 4) · points off turnovers 16.0-16.0, behind in 4/8 · 43% live-ball',
      /ATA \(last 8 read in full\): turnovers 14\.0 a game, the other side's 12\.5 · lost the turnover battle in 4 \(won 4 of them\), won it in 4 \(won 4\) · points off turnovers 16\.0-16\.0, behind on them in 4\/8 · of its turnovers 43% were the other side's steals/.test(tb), tb);
    check('…slow foes: against the slowest 2 (180.0) scored 120.0, the game 220.0 · against the rest (220.0): 100.0, 198.0',
      /ATA against the slowest 2 opponents it faced \(their games on file total 180\.0\): scored 120\.0, the game 220\.0 · against the rest \(220\.0\): 100\.0, 198\.0/.test(tb), tb);
    check('…clean, no odds field of the listed games read', clean(ro + ps + tb) && oddsRead.size === 0, [...oddsRead]);
    check('…FOULS & FREE THROWS: ATA made 15+ free throws in 0/8 · in its wins by 10+ (2) 6.0 made of 8.0 tried, within 9 (6) the same (no loss by 10+)', /made 15\+ free throws in 0\/8 · in its wins by 10\+ \(2\) 6\.0 made of 8\.0 tried, within 9 \(6\) 6\.0 made of 8\.0 tried$/m.test(sec(txt, 'FOULS & FREE THROWS FOR AND AGAINST')), sec(txt, 'FOULS & FREE THROWS FOR AND AGAINST'));

    // LEC (home), six games read in full: three losses by 12 with 18 of 24 from the line, three wins with 10 of 14; four players with 5 fouls
    // each, the other side's four with 4 (36 a game); rebounds 40 and 35; turnovers 13 (the other side's steals 9), its own steals 7
    const deepH = {}, metasH = [];
    for (let i = 0; i < 6; i++) { const id = 250 + i, lost = i < 3, pr = (t, pid, pf) => ({ teamId: t, playerId: pid, player: { id: pid, firstName: 'Q', lastName: String(pid) }, position: 'G', statValues: sv({ min: 30, fg: '5/10', pts: 12, reb: 5, pf }) });
      deepH[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ fg: '33/70', fts: lost ? '18/24' : '10/14', to: 13, stl: 7, reb: 40 }) }, { teamId: 900 + id, statValues: sv({ fg: '35/72', fts: '12/16', to: 14, stl: 9, reb: 35 }) }] },
        playerBoxScores: [0, 1, 2, 3].map(k => pr(H, 650 + k, 5)).concat([0, 1, 2, 3].map(k => pr(900 + id, 660 + k, 4))), metadata: i < 2 ? { details: [{ label: 'Referees: Scott Foster, Tony Brothers' }] } : {} };
      metasH.push(metaRow(id, H, true, lost ? 90 : 105, lost ? 102 : 95, i + 1, 'nba')); }
    const both = asked(mkD('nba', { deep: { ...deep, ...deepH }, metas: metas.concat(metasH), stats: { metadata: { details: [{ label: 'Referees: Scott Foster, Marc Davis' }] }, gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] } }));
    const fo = sec(both, 'FOULS & FREE THROWS FOR AND AGAINST');
    check('FOULS & FREE THROWS (deepened): LEC made 15+ free throws in 3/6 · in its losses by 10+ (3) 18.0 made of 24.0 tried, in its wins by 10+ (3) 10.0 of 14.0 (no game within 9)',
      /made 15\+ free throws in 3\/6 · in its losses by 10\+ \(3\) 18\.0 made of 24\.0 tried, in its wins by 10\+ \(3\) 10\.0 made of 14\.0 tried$/m.test(fo), fo);
    // the fouls of the games the named officials worked: Scott Foster the two with details — 36 each; all 14 games: ATA's eight 13.3 a game
    // (its own line above) and LEC's six 36 → (8·13.33 + 6·36)/14 = 23.0
    check('…"Tonight\'s officials (from Real): Scott Foster 36.0 in 2 (too few to lean on) · Marc Davis none on file — fouls a game … against 23.0 in all 14"',
      /Tonight's officials \(from Real\): Scott Foster 36\.0 in 2 \(too few to lean on\) · Marc Davis none on file — fouls a game in the two sides' games on file each worked, against 23\.0 in all 14/.test(fo), fo);
    // rebounds: ATA's team boxes 42 (the other side 38), LEC's 40 (35) → ATA ≈ (42 + 35)/2 = 38.5, LEC ≈ (40 + 38)/2 = 39.0 — about even
    check('FRONTCOURT, BOARDS & ROTATION (deepened): "MATCHUP — rebounds: ATA ≈ (its 42.0 + LEC allows 35.0) / 2 = 38.5 · LEC ≈ 39.0 — about even on the glass"',
      /MATCHUP — rebounds: ATA ≈ \(its 42\.0 \+ LEC allows 35\.0\) \/ 2 = 38\.5 · LEC ≈ 39\.0 — about even on the glass/.test(sec(both, 'FRONTCOURT, BOARDS & ROTATION')), sec(both, 'FRONTCOURT, BOARDS & ROTATION').slice(-400));
    // turnovers from the pressure: steals a game in all 28 team boxes (8·8 + 8·6 + 6·7 + 6·9)/28 = 7.43; ATA's live-ball min(14, 6) = 6 ×
    // LEC's 7 ÷ 7.43 + its dead-ball 8 = 13.7; LEC's min(13, 9) = 9 × 8 ÷ 7.43 + 4 = 13.7
    check('TURNOVER BATTLE (MATCHUP): "ATA ≈ 13.7 (its live-ball 6.0 × LEC\'s 7.0 steals a game ÷ 7.4 …, plus its dead-ball 8.0) · LEC ≈ 13.7"',
      /MATCHUP \(turnovers from the pressure each side meets\): ATA ≈ 13\.7 \(its live-ball 6\.0 × LEC's 7\.0 steals a game ÷ 7\.4 in all the games read in full, plus its dead-ball 8\.0\) · LEC ≈ 13\.7/.test(sec(both, 'TURNOVER BATTLE & SLOW FOES')), sec(both, 'TURNOVER BATTLE & SLOW FOES'));
    check('…clean', clean(both));
  }

  // ===================================================================== basketball: HOT & COLD STARTS (the play by play) and PLAYERS HOME & AWAY
  {
    // ATA as the away side of 6 summaries: 1st half 18/40 from the field and 5/14 from three in four, 22/40 and 9/14 in two; every 2nd half
    // 18/40 and 5/14. Its usual: 224/480 = 46.7% and 68/168 = 40.5%; the hot ones (2): 64% → 36% from three (−20% of the gap kept),
    // 55% → 45% from the field (−20%). Player 501's halves: 10 points on 4/6 then 3 in the hot two, 4 on 2/5 then 6 otherwise.
    const arr = (h1, h2) => [h1 / 2, h1 / 2, h2 / 2, h2 / 2];
    const summ = (id, hot) => ({ a: A, h: 900 + id, P: 4, ended: true, S: { a: { pts: arr(50, 50), fgm: arr(hot ? 22 : 18, 18), fga: arr(40, 40), tpm: arr(hot ? 9 : 5, 5), tpa: arr(14, 14) }, h: { pts: arr(50, 50), fgm: arr(18, 18), fga: arr(40, 40), tpm: arr(5, 5), tpa: arr(14, 14) } },
      ph: { 501: hot ? ['a', 10, 4, 6, 3, 1, 5] : ['a', 4, 2, 5, 6, 2, 5] } });
    const pbp = {}; for (let i = 0; i < 6; i++) pbp[300 + i] = summ(300 + i, i < 2);
    const players = [{ id: 501, teamId: A, firstName: 'Ray', lastName: 'Allen' }];
    const hc = sec(asked(mkD('nba', { extra: { pbp }, players })), 'HOT & COLD STARTS');
    check('HOT & COLD STARTS (ATA): 1st halves 48% / 45%, 2nd halves 45% / 36% · from three 10+ above (2): 64% → 36% (0% of the gap kept — its 2nd halves are 36% / 45% after an ordinary 1st half too) · from the field 7+ above (2): 55% → 45% (0%)',
      /ATA \(last 6 play by play\): 1st halves 48% from the field, 45% from three · 2nd halves 45%, 36%/.test(hc) && /a 1st half from three 10\+ points above \(2\): 64% → 36% after the break \(0% of the gap kept — against 36% after an ordinary 1st half\)/.test(hc) && /from the field 7\+ points above \(2\): 55% → 45% after the break \(0% of the gap kept — against 45% after an ordinary 1st half\)/.test(hc), hc);
    check('…hot 1st halves: Ray Allen 2× — his 2nd half then 3.0, in his other games 6.0', /hot 1st halves \(8\+ points on 60%\+\): Ray Allen 2× — his 2nd half then 3\.0, in his other games 6\.0/.test(hc), hc);
    // pbpSummary keeps each player's regulation halves: 2 + 3 in the 1st quarter, a miss in the 2nd, a free throw in the 3rd
    const play = (period, t, pts, pid, team) => ({ period, type: t, points: pts, primaryPlayerId: pid, teamId: team, timeRemainingMinutes: 5, timeRemainingSeconds: 0 });
    const j = { game: { id: 9, awayTeamId: A, homeTeamId: H, status: 'closed', isClosed: true, period: 4, periodName: 'Final' }, plays: [play(1, 'FieldGoalMade', 2, 501, A), play(1, 'FieldGoalMade', 3, 501, A), play(2, 'FieldGoalMissed', 0, 501, A), play(3, 'FreeThrowMade', 1, 501, A), play(4, 'FieldGoalMissed', 0, 501, A)] };
    const sm = S.pbpSummary(j, 'nba');
    check('pbpSummary keeps a player\'s halves: [side, 5 points on 2/3 in the 1st half, 1 point on 0/1 in the 2nd]', JSON.stringify(sm?.ph?.[501]) === JSON.stringify(['a', 5, 2, 3, 1, 0, 1]), sm?.ph);
    check('…and none for hockey', !S.pbpSummary({ ...j, plays: j.plays.map(p => ({ ...p, type: 'Goal' })) }, 'nhl')?.ph);
    // PLAYERS HOME & AWAY: five home games at 30 points, five away at 20
    const log = Array.from({ length: 10 }, (_, i) => ({ teamId: A, homeTeamId: i < 5 ? A : 900 + i, awayTeamId: i < 5 ? 900 + i : A, played: true, statValues: sv({ min: 34, pts: i < 5 ? 30 : 20, reb: i < 5 ? 5 : 7, ast: 4, '3fg': i < 5 ? '3/7' : '2/7' }) }));
    const ha = sec(asked(mkD('nba', { key: players, feeds: [{ playerBoxScores: log }] })), 'PLAYERS HOME & AWAY');
    check('PLAYERS HOME & AWAY: "Ray Allen (ATA, away tonight): home (5) 30.0 pts, 5.0 reb, 4.0 ast, 3.0 threes, 34.0 min · away (5) 20.0 pts, 7.0 reb, 4.0 ast, 2.0 threes, 34.0 min"',
      /Ray Allen \(ATA, away tonight\): home \(5\) 30\.0 pts, 5\.0 reb, 4\.0 ast, 3\.0 threes, 34\.0 min · away \(5\) 20\.0 pts, 7\.0 reb, 4\.0 ast, 2\.0 threes, 34\.0 min/.test(ha), ha);
    check('…clean', clean(hc + ha));
  }

  // ===================================================================== hockey
  {
    // goals in flowSummary's ev shape ([minute, side, period, kind, share of the period]); LEC (home) last 8:
    // down 0-1 at 35' in four — level by 60' in two (one won in overtime), still down in two; down 1-2 with 3 minutes left in two more —
    // an empty-netter in one (lost by 2), drew level in the other
    const ev = (side, min) => [null, side, Math.min(3, Math.floor(min / 20) + 1), 'G', (min % 20) / 20];
    const sums = {}, per = { [A]: [], [H]: [] }, add = (id, goals, fin, ago) => { sums[id] = { a: 900 + id, h: H, t: days(ago), lab: fin[0] + fin[1] > goals.length ? ['P1', 'P2', 'P3', 'OT'] : ['P1', 'P2', 'P3'], cum: [], fin, ev: goals }; if (fin[0] + fin[1] > goals.length) sums[id].cum = [[0, 0], [0, 0], [0, 0], [goals.filter(g => g[1] === 'a').length, goals.filter(g => g[1] === 'h').length]]; per[H].push(String(id)); };
    add(1, [ev('a', 30), ev('h', 50)], [1, 2], 1); // level at 50', won in overtime
    add(2, [ev('a', 30), ev('h', 50)], [1, 1].map((x, i) => x + (i ? 0 : 0)), 2); // level (a shoot-out loss left out: regulation 1-1)
    add(3, [ev('a', 30)], [1, 0], 3); add(4, [ev('a', 30), ev('a', 59)], [2, 0], 4);
    add(5, [ev('a', 10), ev('h', 20), ev('a', 50), ev('a', 59)], [3, 1], 5); add(6, [ev('a', 10), ev('h', 20), ev('a', 50), ev('h', 58)], [2, 2], 6);
    add(7, [ev('h', 10)], [0, 1], 7); add(8, [ev('h', 10), ev('a', 40)], [1, 1], 8);
    const metas = [], deep = {};
    for (let i = 0; i < 10; i++) { const id = 400 + i, us = i < 3 ? 6 : 2, them = i < 3 ? 2 : 3; metas.push(metaRow(id, H, true, us, them, i + 1, 'nhl'));
      const sk = (pid, nm, g, a2, sog, pp) => ({ teamId: H, playerId: pid, player: { id: pid, firstName: 'S', lastName: nm }, position: 'C', statValues: sv({ goal: g, ast: a2, pts: g + a2, sog, 'pp toi': pp, toi: '18:00' }) });
      const rows = [sk(601, 'One', i < 3 ? 2 : 1, i < 3 ? 1 : 0, i < 5 ? 6 : 2, '3:00'), sk(602, 'Two', i < 3 ? 1 : 0, i < 3 ? 1 : 1, 3, '2:30'), sk(603, 'Three', 0, i < 3 ? 1 : 0, 2, '0:00')];
      for (let k = 0; k < 4; k++) rows.push(sk(610 + k, 'D' + k, i < 3 ? (k < 2 ? 1 : 0) : 0, 0, 1, '0:00'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ sog: 30, pim: i < 5 ? 10 : 4, ppo: i < 5 ? 5 : 2, hits: i === 5 || i === 6 ? 12 : 20 }) }, { teamId: 900 + id, statValues: sv({ sog: i < 2 ? 22 : i >= 8 ? 38 : 28, pim: i < 5 ? 6 : 4, ppo: i < 5 ? 3 : 2, hits: 22 }) }] }, playerBoxScores: rows, metadata: {} }; }
    // the 6th and 7th newest: LEC 0-2 down after two periods (their timelines' period rows)
    for (const id of [405, 406]) sums[id] = { a: 900 + id, h: H, t: days(id - 399), lab: ['P1', 'P2', 'P3'], cum: [[0, 0], [1, 0], [2, 0], [3, 2]], fin: [3, 2], ev: [] };
    oddsRead.clear();
    const txt = asked(mkD('nhl', { flow: { sched: {}, perTeam: per, sums }, metas, deep })), og = sec(txt, 'ONE-GOAL GAMES LATE'), bn = sec(txt, 'BIG NIGHTS & TOP-LINE POINTS'), pp = sec(txt, 'PENALTIES & POWER PLAYS');
    // down one at 35': games 1–4 (0-1 at 30'), and 7–8? (1-0 up → no); level by 60' in 1 and 2; won 1 (game 1)
    check('ONE-GOAL GAMES LATE (LEC): down one with 25 minutes left in 4: level at the end of regulation (overtime) in 2, ahead by then in 0, won 1', /LEC \(last 8 minute by minute\): down one with 25 minutes left in 4: level at the end of regulation \(overtime\) in 2, ahead by then in 0, won 1/.test(og), og);
    // up one at 35': games 7 and 8 — held to the end in 7, not 8 (won 7); down one with 3 minutes left (57'): games 3 and 4 (0-1 since 30'),
    // 5 and 6 (1-2 after 50') — 2 down at the end in 4 and 5 (59'), level in 6; up one with 3 minutes left: game 7 (held 1-0)
    check('…up one then in 2: still ahead at the end of regulation in 1, won 1 · down one with 3 minutes left in 4: level at the end of regulation (overtime) in 1, lost by 2+ in 2 · up one with 3 minutes left in 1: let it go in 0, won by 2+ in 0',
      /up one then in 2: still ahead at the end of regulation in 1, won 1 · down one with 3 minutes left in 4: level at the end of regulation \(overtime\) in 1, lost by 2\+ in regulation in 2 \(the empty net\) · up one with 3 minutes left in 1: let it go in 0, won by 2\+ in 0/.test(og), og);
    // big nights: the last 10 results — 6-2 three times (5+ in 3, all won), 2-3 seven (none allowed 5+); 7+ in the game in 3
    check('BIG NIGHTS & TOP-LINE POINTS (LEC): scored 5+ in 3 (went 3-0), allowed 5+ in 0, 7+ goals in the game in 3 · goals 3.2 for, 2.7 against',
      /LEC \(last 10 results\): scored 5\+ in 3 \(went 3-0\), allowed 5\+ in 0, 7\+ goals in the game in 3 · goals 3\.2 for, 2\.7 against/.test(bn), bn);
    // the skaters' points: big nights One 3, Two 2, Three 1, D0/D1 1 → 8; else One 1, Two 1 → 2; ten games 3·8 + 7·2 = 38 (3.8 a game);
    // the top three One 3+7 = 1.60 a game, Two 1.30, Three 0.30 — 32 of 38 (84%); on its big nights 6.0 together, otherwise 2.0
    check('…the top three: S One 1.60 a game (2+ points in 3/10), S Two 1.30 (3/10), S Three 0.30 (0/10) — 84% of the side\'s points · on its 5+ goal nights (3) 6.0, otherwise 2.0',
      /its skaters' points in the last 10 read in full \(3\.8 a game\): the top three S One 1\.60 a game \(2\+ points in 3\/10\), S Two 1\.30 a game \(2\+ points in 3\/10\), S Three 0\.30 a game \(2\+ points in 0\/10\) — 84% of the side's points · on its 5\+ goal nights \(3\) the three had 6\.0 points together, 2\.0 otherwise/.test(bn), bn);
    // penalties: the 10 newest read in full — 10 / 4 taken, 6 / 4 drawn → 7.0 and 5.0, the game 16 five times then 8 → 12.0, P25–P75 8–16
    check('PENALTIES & POWER PLAYS (LEC): 7.0 taken, 5.0 drawn · 3.5 power plays a game, short-handed 2.5 · the game\'s total 12.0 (P25–P75 8–16), newest first 16, 16, 16, 16, 16, 8, 8, 8, 8, 8',
      /LEC \(last 10 read in full\): penalty minutes 7\.0 taken, 5\.0 drawn · 3\.5 power plays a game, short-handed 2\.5 · the game's total 12\.0 \(P25–P75 8–16\), newest first 16, 16, 16, 16, 16, 8, 8, 8, 8, 8/.test(pp), pp);
    // S One: 3:00 of power play, 6 shots in the 5 games with 5 power plays, 2 in the 5 with 2; S Two 2:30, 3 both ways
    check('…power-play regulars\' shots with 4+ / 2 or fewer: S One 6.0 (5) / 2.0 (5), S Two 3.0 (5) / 3.0 (5)', /power-play regulars' shots on goal with 4\+ power plays \/ 2 or fewer: S One 6\.0 \(5\) \/ 2\.0 \(5\), 3\.0 min of power play a game · S Two 3\.0 \(5\) \/ 3\.0 \(5\), 2\.5 min/.test(pp), pp);
    check('…clean, no odds field of the listed games read', clean(og + bn + pp) && oddsRead.size === 0, [...oddsRead]);
    // HITS, PACE & SCORE STATE (deepened): two games 0-2 down after two — 12 hits (18.4 in all ten); the game's total 34 in those, 42 else
    const hi = sec(txt, 'HITS, PACE & SCORE STATE');
    check('HITS, PACE & SCORE STATE (deepened): trailing by 2+ after two periods (2): 12.0 hits (18.4 in all) · the game\'s total hits newest first 42, 42, 42, 42, 42, 34, 34, 42, 42, 42 (8 of 10 at 40+, 0 under 30)',
      /trailing by 2\+ after two periods \(2\): 12\.0 hits \(18\.4 in all\) · the game's total hits newest first 42, 42, 42, 42, 42, 34, 34, 42, 42, 42 \(8 of 10 at 40\+, 0 under 30\)/.test(hi), hi);
    // SHOT VOLUME & SCORE STATE (stateReadings, deepened): the other side's shots 22, 22, then 28 ×6, 38, 38 — under 25 in the two newest (6-2
    // wins), 35+ in the two oldest (2-3 losses); 30 of 52 (58%) and 30 of 68 (44%) of the shots
    const L2 = []; S.stateReadings(mkD('nhl', { metas, deep }), L2, { tk, sport: 'nhl', solo: false, game: mkD('nhl').game, pools: {} }); const sv2 = sec(L2.join('\n'), 'SHOT VOLUME & SCORE STATE');
    check('SHOT VOLUME & SCORE STATE (deepened): last 10 — shots allowed newest first 22, 22, 28 … 38, 38: under 25 in 2 (went 2-0), 35+ in 2 (went 0-2) · 55%+ of the shots in 2 (went 2-0), under 45% in 2 (went 0-2)',
      /last 10: shots allowed newest first 22, 22, 28, 28, 28, 28, 28, 28, 38, 38 — held the other side under 25 in 2 \(went 2-0\), allowed 35\+ in 2 \(went 0-2\) · took 55%\+ of the shots in 2 \(went 2-0\), under 45% in 2 \(went 0-2\)/.test(sv2), sv2);
    // tonight's officials, where Real's details name them: the games on file each worked
    const deep2 = JSON.parse(JSON.stringify(deep)); deep2[400].metadata.details = [{ label: 'Referees - Wes McCauley, Chris Rooney' }]; deep2[401].metadata.details = [{ label: 'Referees - Wes McCauley, Kelly Sutherland' }];
    const pp2 = sec(asked(mkD('nhl', { metas, deep: deep2, stats: { metadata: { details: [{ label: 'Referees - Wes McCauley, Dan O\'Rourke' }] }, gameBoxScore: { teamBoxScores: [] }, playerBoxScores: [] } })), 'PENALTIES & POWER PLAYS');
    check('…"Tonight\'s officials (from Real): Wes McCauley 16.0 in 2 (too few to lean on) · Dan O\'Rourke none on file — penalty minutes a game … against 12.0 in all 10"',
      /Tonight's officials \(from Real\): Wes McCauley 16\.0 in 2 \(too few to lean on\) · Dan O'Rourke none on file — penalty minutes a game in the two sides' games on file each worked, against 12\.0 in all 10/.test(pp2), pp2);
    // live: penalty minutes so far, one-goal game late
    const live = sec(asked(mkD('nhl', { live: true, period: 3, periodName: '3rd', trm: 4, score: [2, 3], metas, deep, flow: { sched: {}, perTeam: per, sums }, stats: { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ pim: 8 }) }, { teamId: H, statValues: sv({ pim: 6 }) }] }, playerBoxScores: [] } })), 'ONE-GOAL GAMES LATE');
    check('…live: "TONIGHT: LEC up one with ~4.0 minutes of regulation left — the rows with 3 minutes left above are the nearest spot"', /TONIGHT: LEC up one with ~4\.0 minutes of regulation left — the rows with 3 minutes left above are the nearest spot/.test(live), live.slice(-300));
  }

  // ===================================================================== soccer
  {
    // ATA (away) last 8 minute by minute, regulation goals in order ([minute, side]): behind at 70' in four — scored late twice in two (one
    // with a forward on at 60'), once in one, none in one; ahead at 75' in two — conceded late in one (a draw); two level
    const sums = {}, per = { [A]: [], [H]: [] }, deep = {}, metas = [];
    const ev = (side, min) => [min, side, min <= 45 ? 1 : 2, 'G', null];
    const add = (id, goals, ago, fwdOn) => { const a = goals.filter(g => g[1] === 'a').length, h = goals.filter(g => g[1] === 'h').length;
      sums[id] = { a: A, h: 900 + id, t: days(ago), lab: ['H1', 'H2'], cum: [], fin: [a, h], ev: goals }; per[A].push(String(id)); metas.push(metaRow(id, A, false, a, h, ago, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, bench: fwdOn == null ? [{ id: 700 + id, firstName: 'B', lastName: 'Sub', position: 'D', subOnMinute: "80'" }] : [{ id: 700 + id, firstName: 'F', lastName: 'Wd', position: 'F', subOnMinute: `${fwdOn}'` }], subMinutes: { 1: {} }, statValues: sv({ sot: 4, yellow: 2, pos: 45 }) }, { teamId: 900 + id, statValues: sv({ sot: 5, yellow: 1, pos: 55 }) }] }, playerBoxScores: [], metadata: {} }; };
    add(11, [ev('h', 20), ev('a', 80), ev('a', 85)], 1, 60); add(12, [ev('h', 20), ev('a', 72), ev('a', 88)], 2, null); add(13, [ev('h', 20), ev('a', 80)], 3, null); add(14, [ev('h', 20)], 4, null);
    add(15, [ev('a', 30), ev('h', 80)], 5, null); add(16, [ev('a', 30)], 6, null); add(17, [], 7, null); add(18, [], 8, null);
    oddsRead.clear();
    const lc = sec(asked(mkD('soccer', { flow: { sched: {}, perTeam: per, sums }, metas, deep })), 'LATE CHASE & COLLAPSE');
    check('LATE CHASE & COLLAPSE (ATA): behind at 70\' in 4: scored after it in 3, 2+ in 2, took a point or more in 3 · with a forward on from the bench by 70\' it scored late in 1 of 1, without one 2 of 3',
      /ATA \(last 8 minute by minute\): behind at 70' in 4: scored after it in 3, 2\+ in 2, took a point or more in 3 · with a forward on from the bench by 70' it scored late in 1 of 1, without one 2 of 3/.test(lc), lc);
    check('…3+ goals after 70\' in 0, came back from 3 down in 0 · ahead at 75\' in 2: conceded after it in 1, dropped points in 1 (one goal up: 2, conceded in 1, dropped points in 1)',
      /3\+ goals after 70' in 0, came back from 3 down in 0 · ahead at 75' in 2: conceded after it in 1, dropped points in 1 \(one goal up: 2, conceded in 1, dropped points in 1\)/.test(lc), lc);
    // CARDS BY SCORE & POSSESSION: the play by play — 90 minutes each: ATA level 0–30 (a card at 20'), ahead 30–90 (cards at 60', 70')
    const st = m => ({ m, s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] });
    const pbp = {}; for (let i = 0; i < 4; i++) pbp[100 + i] = { a: A, h: 900 + i, P: 2, rf: [1, 0], cf: [1, 0.5], sn: [[15, 0, 0, 0, 0], [30, 0, 0, 0, 0], [45, 1, 0, 0, 0], [60, 1, 0, 0, 0], [75, 1, 0, 0, 0]], gl: [[30, 'a', null, []]],
      st: { a: st([0, 0, 30, 60, 0]), h: st([0, 60, 30, 0, 0]) }, x: { a: { cd: [[20, 'Y'], [60, 'Y'], [70, 'Y']] }, h: { cd: [[80, 'Y']] } } };
    const cs = sec(asked(mkD('soccer', { extra: { pbp }, metas, deep })), 'CARDS BY SCORE & POSSESSION');
    // per 90: ahead 8 cards in 240' = 3.00, level 4 in 120' = 3.00
    check('CARDS BY SCORE & POSSESSION (ATA): cards per 90 — ahead 3.00 (240\'), level 3.00 (120\')', /ATA \(last 4 play by play\): cards per 90 by the score when they came — ahead 3\.00 \(240'\), level 3\.00 \(120'\)/.test(cs), cs);
    // the boxes: 8 matches at 45% of the ball, 2 cards each
    check('…its cards a match (last 8 read in full) 2.0 at 45% of the ball', /its cards a match \(last 8 read in full\) 2\.0 at 45% of the ball/.test(cs), cs);
    // SHOTS ON TARGET & SAVES: ATA 4 on target, 5 against every match
    const so = sec(asked(mkD('soccer', { metas, deep })), 'SHOTS ON TARGET & SAVES');
    check('SHOTS ON TARGET & SAVES (ATA): 4.0 for, 5.0 against, newest first 4-5, …', /ATA \(last 8 read in full\): shots on target 4\.0 for, 5\.0 against, newest first 4-5, 4-5/.test(so), so);
    check('…clean, no odds field of the listed games read', clean(lc + cs + so) && oddsRead.size === 0, [...oddsRead]);
    // a keeper's saves by the other side's shots on target, a shooter's when his side had 5+
    const deep2 = JSON.parse(JSON.stringify(deep)); let i = 0;
    for (const id of Object.keys(deep2)) { const t = deep2[id].gameBoxScore.teamBoxScores; const many = i < 4; t[0].statValues = sv({ sot: many ? 6 : 3, yellow: 2, pos: 45 }); t[1].statValues = sv({ sot: many ? 7 : 2, yellow: 1, pos: 55 });
      deep2[id].playerBoxScores = [{ teamId: A, playerId: 801, player: { id: 801, firstName: 'K', lastName: 'Keeper' }, position: 'G', statValues: sv({ save: many ? 6 : 2, min: 90 }) }, { teamId: A, playerId: 802, player: { id: 802, firstName: 'S', lastName: 'Striker' }, position: 'F', statValues: sv({ sot: many ? 2 : 1, min: 90 }) }]; i++; }
    const so2 = sec(asked(mkD('soccer', { metas, deep: deep2 })), 'SHOTS ON TARGET & SAVES');
    check('…its keeper (K Keeper): 0–3 on target against (4) 2.0 saves, 6+ on target against (4) 6.0 saves — about 0.89 a shot on target', /its keeper \(K Keeper\): 0–3 on target against \(4\) 2\.0 saves, 6\+ on target against \(4\) 6\.0 saves — saves run about 0\.89 a shot on target/.test(so2), so2);
    // PENALTIES & SET-PIECE TAKERS (stateReadings, deepened): six matches play by play — a penalty conceded in each of the three newest
    const pk = {}; for (let k = 0; k < 6; k++) pk[11 + k] = { a: A, h: 900 + 11 + k, P: 2, rf: [0, 0], cf: [0, 0], sn: [], gl: [], st: { a: st([0, 0, 90, 0, 0]), h: st([0, 0, 90, 0, 0]) }, pk: k < 3 ? [['h', 3001, 1, 50]] : [] };
    const L3 = []; S.stateReadings(mkD('soccer', { metas, extra: { pbp: pk } }), L3, { tk, sport: 'soccer', solo: false, game: mkD('soccer').game, pools: {} }); const pe = sec(L3.join('\n'), 'PENALTIES & SET-PIECE TAKERS');
    check('PENALTIES & SET-PIECE TAKERS (deepened): conceded a match 0.50 over its last 6 (the newest 3 1.00, the 3 before 0.00)', /conceded 3 \(opponents scored 3\) · conceded a match 0\.50 over its last 6 \(the newest 3 1\.00, the 3 before 0\.00\)/.test(pe), pe);
    check('…shooters: S Striker 2.00 / 1.00 (1+ in 4/4 / 4/4)', /shooters' shots on target when the side had 5\+ on target \(4\) \/ fewer \(4\): S Striker 2\.00 \/ 1\.00 \(1\+ in 4\/4 \/ 4\/4\)/.test(so2), so2);
  }

  // ===================================================================== the prompt, the learner
  {
    const NEW = ['FIRST QUARTERS', 'HOT & COLD STARTS', 'LATE LEADS & OVERTIME', 'ROTATION LATELY', 'POINT SOURCES & SHOT SHARE', 'PLAYERS HOME & AWAY', 'TURNOVER BATTLE & SLOW FOES',
      'LATE CHASE & COLLAPSE', 'CARDS BY SCORE & POSSESSION', 'SHOTS ON TARGET & SAVES', 'BIG NIGHTS & TOP-LINE POINTS', 'ONE-GOAL GAMES LATE', 'PENALTIES & POWER PLAYS'];
    check('READING_SYSTEM names every new section (1.44)', NEW.every(n => S.READING_SYSTEM.includes(n)) && ['basketball', 'soccer', 'hockey'].every(w => S.READING_SYSTEM.includes(`Also in ${w} (1.44)`)), NEW.filter(n => !S.READING_SYSTEM.includes(n)));
    check('…the overtime clause never adds the SCORING MODEL\'s overtime points twice', /SCORING MODEL's total already holds the overtime's expected points — never add them again/.test(S.READING_SYSTEM));
    // every "add / take deeper" ask of the report, as readingKey files it, for a record marked under 1.44
    const ASKS = [['soccer', 'LATE-GAME BURST', 'LATE CHASE & COLLAPSE'], ['soccer', 'COMEBACK TAIL', 'LATE CHASE & COLLAPSE'], ['soccer', 'CARDS WHEN DEFENDING A LEAD', 'CARDS BY SCORE & POSSESSION'],
      ['soccer', 'LATE-GAME COLLAPSE', 'LATE CHASE & COLLAPSE'], ['soccer', 'PENALTIES CONCEDED TREND', 'PENALTIES & SET-PIECE TAKERS'], ['soccer', 'KEEPER SAVES VS OPPONENT SOT', 'SHOTS ON TARGET & SAVES'],
      ['soccer', 'CHASER RESOURCE', 'LATE CHASE & COLLAPSE'], ['soccer', 'TEAM-SOT SPILLOVER', 'SHOTS ON TARGET & SAVES'],
      ['ncaaw', 'FIRST-QUARTER STARTS', 'FIRST QUARTERS'], ['ncaaw', 'OPPONENT PRESSURE', 'TURNOVER BATTLE & SLOW FOES'], ['ncaaw', 'OPPONENT-ADJUSTED OUTPUT', 'TURNOVER BATTLE & SLOW FOES'],
      ['ncaaw', 'LINEUP CONFIRMATION', 'ROTATION LATELY'], ['ncaaw', 'PERIMETER HEAT', 'HOT & COLD STARTS'], ['ncaaw', 'OPPONENT OFFENSE FLOOR', 'SCORING FLOOR'], ['ncaaw', 'USAGE SHARE', 'POINT SOURCES & SHOT SHARE'],
      ['ncaaw', 'ROLE SHARE', 'POINT SOURCES & SHOT SHARE'], ['ncaam', 'LATE-GAME COLLAPSE RATE', 'LATE LEADS & OVERTIME'], ['ncaam', 'OT-ADJUSTED TOTAL', 'LATE LEADS & OVERTIME'],
      ['ncaam', 'LEADER BIG-MAN SHARE', 'POINT SOURCES & SHOT SHARE'], ['ncaam', 'TEAM BOARD SHARE', 'FRONTCOURT, BOARDS & ROTATION'], ['ncaam', 'ROTATION RESET', 'ROTATION LATELY'],
      ['ncaam', 'FT PIPELINE', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaam', 'FOUL RATE BY REFEREE CREW', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaam', 'HOT HAND CARRY', 'HOT & COLD STARTS'],
      ['nba', 'PACE FROM HERE', 'SECOND HALF AFTER THE FIRST'], ['nba', 'REGRESSION SIZE', 'HOT & COLD STARTS'], ['nba', 'TURNOVER MARGIN', 'TURNOVER BATTLE & SLOW FOES'], ['nba', 'WITH / WITHOUT GUARDS', 'WITH / WITHOUT'],
      ['nba', 'CENTER MINUTES SHARE', 'FRONTCOURT, BOARDS & ROTATION'], ['nba', 'HOME/AWAY PLAYER SPLITS', 'PLAYERS HOME & AWAY'], ['nba', 'USAGE WITH ABSENCES', 'WITH / WITHOUT'], ['nba', 'PACE REGRESSION', 'FIRST QUARTERS'],
      ['nhl', 'SCORE EXPLOSION', 'BIG NIGHTS & TOP-LINE POINTS'], ['nhl', 'COMEBACK PROFILE', 'ONE-GOAL GAMES LATE'],
      ['nhl', 'CREW PENALTY RATE', 'PENALTIES & POWER PLAYS'], ['nhl', 'HIT PACE FADE', 'HITS, PACE & SCORE STATE'], ['nhl', 'EMPTY-NET FLOW', 'ONE-GOAL GAMES LATE'], ['nhl', 'POWER-PLAY SHOT SHARE', 'PENALTIES & POWER PLAYS'],
      ['nhl', 'TOTAL HITS HISTORY', 'HITS, PACE & SCORE STATE'], ['ufc', 'TAKEDOWN ATTEMPT VOLUME', 'STRIKES & TAKEDOWNS PER MINUTE']];
    const bad = ASKS.filter(([sp, a, to]) => S.fixCover(S.readingKey(a, []), sp, 4) !== to).map(([sp, a, to]) => `${sp} ${a} → ${S.fixCover(S.readingKey(a, []), sp, 4)} (not ${to})`);
    check(`the report's ${ASKS.length} asks are covered (a record marked under 1.44)`, !bad.length && S.FIX_BUILT_V >= 5, bad);
    check('…never in another sport', !S.fixCover('FIRST-QUARTER STARTS', 'soccer', 4) && !S.fixCover('LATE-GAME BURST', 'nba', 4) && !S.fixCover('SCORE EXPLOSION', 'soccer', 4) && !S.fixCover('TAKEDOWN ATTEMPT VOLUME', 'nhl', 4));
    check('…a new section\'s own name is a take-deeper ask for a record marked 5, one to move for a record marked before', S.fixCover('ROTATION LATELY', 'nba', 5) === null && S.fixCover('ROTATION LATELY', 'nba', 4) === 'ROTATION LATELY'
      && S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', 5) === null);
  }

  // ===================================================================== the review's findings (each failing on the build before it, 6cd146a)
  {
    const RS = String(S.READING_SYSTEM), b44 = (RS.match(/Also in basketball \(1\.44\):[^\n]*/) || [''])[0];
    // one source for in-game MIN (1.27: MINUTES FROM HERE) — ROTATION LATELY sets it pre-game only, as RETURN FROM TIME OFF does since 1.31
    check('review: READING_SYSTEM — ROTATION LATELY sets MIN pre-game only (in-game MINUTES FROM HERE sets MIN)', /ROTATION LATELY \([^)]*\) — pre-game, MIN [^;]*\(in-game MINUTES FROM HERE sets MIN\);/.test(b44), b44.slice(b44.indexOf('ROTATION LATELY'), b44.indexOf('ROTATION LATELY') + 400));
    // one base for team_stats' turnovers (PACE & EFFICIENCY's MATCHUP) and one start for a scorer's points (SHOOTING VS VOLUME)
    check('review: …turnovers in team_stats stay on PACE & EFFICIENCY\'s MATCHUP, TURNOVER BATTLE\'s only moves them', /turnovers in team_stats: PACE & EFFICIENCY's MATCHUP stays the base/.test(b44) && !/turnovers in team_stats from its MATCHUP/.test(b44));
    check('review: …a scorer\'s points start from SHOOTING VS VOLUME\'s volume line, POINT SOURCES only moves them toward his median', /points props: SHOOTING VS VOLUME's volume line stays the start/.test(b44) && !/start from his median/.test(b44));
    check('review: …the reading sees no lines: PLAYERS HOME & AWAY nudges his projection, never "tonight\'s line"', !/tonight's line/.test(b44));
    // a deepened section keeps its own `since`: a take-deeper ask under its own name in a record marked before 1.44 is never moved
    check('review: SHOT VOLUME & SCORE STATE asked under its own name stays a take-deeper ask (marked 1–4), its new aliases are covered', [1, 2, 3, 4].every(m => S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', m) === null)
      && S.fixCover('SHOTS ALLOWED', 'nhl', 4) === 'SHOT VOLUME & SCORE STATE' && S.fixCover('SHOT CONTROL', 'nhl', 1) === 'SHOT VOLUME & SCORE STATE');
    // no dead alias: "SHOOTING REGRESSION" is SHOOTING VS VOLUME's (an earlier row), never written into HOT & COLD STARTS' row
    const hc = (S.FIX_BUILT || []).find(b => b.to === 'HOT & COLD STARTS');
    check('review: HOT & COLD STARTS\' row holds no alias an earlier row takes ("SHOOTING REGRESSION" → SHOOTING VS VOLUME)', !!hc && !hc.re.test('SHOOTING REGRESSION') && hc.re.test('3PT REGRESSION') && hc.re.test('COLD SHOOTING REGRESSION')
      && S.fixCover('SHOOTING REGRESSION', 'nba', 4) === 'SHOOTING VS VOLUME');
  }

  // ===================================================================== nothing on file, pre-game and live, in every sport: no section, no crash
  {
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'soccer', 'nhl', 'nfl', 'ncaaf', 'mlb', 'ncaabb', 'tennis', 'ufc', 'golf']) for (const live of [false, true]) {
      const txt = asked(mkD(sp, live ? { live: true, period: 2, periodName: '2nd', trm: 5, score: [1, 1], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] } } : {}));
      check(`${sp} ${live ? 'live' : 'pre-game'}: nothing on file gives none of the 1.44 sections`, !/# (FIRST QUARTERS|HOT & COLD STARTS|LATE LEADS & OVERTIME|ROTATION LATELY|POINT SOURCES|PLAYERS HOME & AWAY|TURNOVER BATTLE|LATE CHASE|CARDS BY SCORE|SHOTS ON TARGET & SAVES|BIG NIGHTS|ONE-GOAL GAMES LATE|PENALTIES & POWER PLAYS)/.test(txt), txt.slice(0, 300));
    }
    check('no reading section crashed anywhere in this test', !crashed().length, crashed());
  }
  done();
})();
