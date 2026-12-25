// 1.25 — soccer and hockey by the score (stateExtras in pbpExtras, goalsOf, stateReadings): the score state of every shot, the
// checkpoints, every goal with its scorer, penalties; and the seven sections built from them — XG & COMEBACKS, TRAILING-SIDE PRESSURE,
// PENALTIES & SET-PIECE TAKERS, KEEPERS VS EXPECTED (soccer), SHOT VOLUME & SCORE STATE, SPECIAL TEAMS MATCHUP, LATE GOALS & EMPTY NETS
// (hockey). The feeds and momentum JSON below are made up but shaped like Real's (field names from real ones) and go through the
// script's own pbpSummary / flowSummary; every number checked was worked out by hand. Also: a play-by-play summary saved before 1.25
// is read once more for soccer / hockey (GET only, through the pool) — and, since 1.26, a football one saved before 1.26 (no pv) — never for
// other sports, never twice; the league pool of saved summaries; brief() builds the sections.
const { load, check, done } = require('./_script');
const S = load(['stateReadings', 'stateExtras', 'goalsOf', 'pbpSummary', 'flowSummary', 'periodSummary', 'pbpPool', 'cachePut', 'cacheIndex', 'STATE_CK', 'brief', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (id, name, o = {}) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), ...o });
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/undefined|NaN|\[object|Infinity/.test(txt);
const run = (d, sport, game, pools) => { const L = []; S.stateReadings(d, L, { tk, sport, solo: false, game, pools }); return L.join('\n'); };
const pbp = (feed, sport) => S.pbpSummary(feed, sport); // (the script's own summary — stateExtras runs inside it)
/** a momentum feed shaped like Real's (scrub frames, axis, events) → flowSummary, the script's own summary of it */
const momentum = (sport, id, away, home, goals, o = {}) => { // goals: [minute, 'a' | 'h'] in regulation; o.ot: 'a' | 'h' wins in overtime
  const REG = sport === 'soccer' ? 90 : 60, P2 = sport === 'soccer' ? 2 : 3;
  let a = 0, h = 0; const frames = [{ x: 0, awayScore: 0, homeScore: 0 }], ev = [];
  for (const [m, s] of goals) { if (s === 'a') a++; else h++; const x = m / REG; frames.push({ x, awayScore: a, homeScore: h }); ev.push({ type: 'Goal', x, teamId: s === 'a' ? away : home, period: Math.min(P2, Math.floor(m / (REG / P2)) + 1), totalTimeSec: m * 60 }); }
  frames.push({ x: 1, awayScore: a, homeScore: h });
  if (o.ot) { if (o.ot === 'a') a++; else h++; frames.push({ x: 1.05, awayScore: a, homeScore: h }); ev.push({ type: 'Goal', x: 1.05, teamId: o.ot === 'a' ? away : home, period: P2 + 1, totalTimeSec: (REG + 3) * 60 }); }
  const axis = sport === 'soccer' ? [{ label: 'HT', x: 50 }] : [{ label: '1st', x: 0 }, { label: '2nd', x: 33.333 }, { label: '3rd', x: 66.667 }, ...(o.ot ? [{ label: 'OT', x: 100 }] : [])];
  return S.flowSummary({ game: { id, awayTeamId: away, homeTeamId: home, awayTeamScore: a, homeTeamScore: h, status: 'final', isClosed: true, dateTime: days(o.ago || 1) }, momentumInfo: { scrubFrames: frames, momentumAxis: axis, momentum: [], momentumEvents: ev } });
};
let soccerD = null;
// Real's season-feed rows also carry its lines — never to be read by a reading (these numbers must never show up)
const withLines = games => games.map(x => ({ ...x, pointSpread: -55.5, overUnder: 987.5, homeMoneyline: -4321, awayMoneyline: 8765 }));
const noLines = txt => !/55\.5|987|4321|8765/.test(txt);

// ===================================================================== soccer
{
  const game = { id: 1, sport: 'soccer', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  // ATA's last 10, minute by minute: [goals as [minute, us/them]], home?
  const G10 = [
    [[[20, 0], [50, 1], [70, 1]], true],   // behind, came back with 2 → won 2-1
    [[[30, 0], [65, 0]], false],           // behind, nothing → 0-2
    [[[10, 1], [80, 1]], true],            // 2-0
    [[[55, 0], [75, 1]], false],           // behind at 60', levelled → 1-1
    [[], true],                            // 0-0
    [[[5, 0], [40, 1], [62, 0], [88, 1]], false], // behind early, 2 after → 2-2
    [[[15, 1], [70, 0], [85, 0]], true],   // ahead at 60', conceded twice → 1-2
    [[[30, 1]], false],                    // 1-0
    [[[44, 0], [50, 0], [61, 1]], true],   // behind 0-2 at 60', one back → 1-2
    [[[70, 1]], false],                    // 1-0
  ];
  const sums = {}, metas = [], deep = {}, perTeam = { [A]: [], [H]: [] };
  G10.forEach(([goals, home], k) => {
    const id = 100 + k, opp = 900 + k, me = home ? 'h' : 'a', them = home ? 'a' : 'h';
    sums[id] = momentum('soccer', id, home ? opp : A, home ? A : opp, goals.map(([m, us]) => [m, us ? me : them]), { ago: 3 + k * 4 });
    perTeam[A].unshift(id); // oldest first, as collect() keeps them
    const us = goals.filter(g => g[1]).length, th = goals.length - us;
    metas.push({ id, sport: 'soccer', season: 2026, status: 'final', isClosed: true, dateTime: days(3 + k * 4), homeTeamId: home ? A : opp, awayTeamId: home ? opp : A, homeTeamScore: home ? us : th, awayTeamScore: home ? th : us });
  });
  // seven of them read in full, with the team box's xG and the scorers' minutes; the keepers' lines (save, ga, xGOTA, dives) as Real gives them
  const XG = { 100: [1.8, 0.6], 101: [0.4, 1.5], 103: [1.2, 0.9], 105: [1.1, 1.6], 106: [0.7, 1.0], 108: [2.1, 0.8], 102: [1.5, 0.3] };
  const gk1 = pl(1101, 'Maduka Okoye', { position: 'G' }), gk2 = pl(1199, 'Backup Keeper', { position: 'G' });
  for (const [id, [xf, xa]] of Object.entries(XG)) {
    const k = +id - 100, [goals, home] = G10[k], opp = 900 + k, us = goals.filter(g => g[1]), th = goals.filter(g => !g[1]);
    const me = { teamId: A, statValues: sv({ goal: us.length, xG: xf.toFixed(2), sot: 5, chance: 12 }) }, op = { teamId: opp, statValues: sv({ goal: th.length, xG: xa.toFixed(2), sot: 4, chance: 10 }) };
    const keeper = +id === 106 ? gk2 : gk1, xgota = { 100: 1.4, 101: 1.1, 103: 0.9, 105: 2.6, 106: 0.8, 108: 1.0, 102: 0.2 }[id];
    deep[id] = { gameBoxScore: { teamBoxScores: home ? [op, me] : [me, op], periods: [] },
      playerBoxScores: [{ playerId: keeper.id, teamId: A, player: keeper, statValues: sv({ save: 3, ga: th.length, xGOTA: xgota.toFixed(2), dives: 2 }) }],
      metadata: { scorers: { goals: { [home ? 'home' : 'away']: us.map(g => ({ name: 'X', minutes: [`${g[0]}'`] })), [home ? 'away' : 'home']: th.map(g => ({ name: 'Y', minutes: [`${g[0]}'`] })) } } } };
  }
  // play by play: two ATA matches (shots with xG; Real's running score on every play; a penalty; a corner header)
  let seq = 0;
  const play = (team, type, min, o = {}) => ({ id: ++seq, sequence: seq, teamId: team, type, period: min <= 45 ? 1 : 2, timeRemainingMinutes: min, timeRemainingSeconds: 0, points: type === 'Goal' ? 1 : 0, distance: o.dist ?? 16, label: o.label || 'shot', tags: o.tags || [], primaryPlayerId: o.by || null,
    awayTeamScore: o.sc[0], homeTeamScore: o.sc[1], additionalInfo: { numPasses: 3, expectedValues: o.xg == null ? [] : [{ value: String(o.xg), statType: 23 }] } });
  const f1 = { game: { id: 100, awayTeamId: A, homeTeamId: 901, status: 'final', isClosed: true }, plays: [
    play(901, 'ShotOnGoal', 10, { xg: 0.1, sc: [0, 0] }), play(901, 'Goal', 20, { xg: 0.3, sc: [0, 1], by: 9001 }), play(A, 'ShotOffTarget', 25, { xg: 0.2, sc: [0, 1] }), play(A, 'ShotOnGoal', 30, { xg: 0.4, sc: [0, 1] }),
    play(A, 'ShotOnGoal', 40, { xg: 0.5, sc: [0, 1] }), play(A, 'Goal', 55, { xg: 0.78, dist: 12, label: 'Penalty scored', tags: [9070], by: 1110, sc: [1, 1] }), play(A, 'ShotOffTarget', 70, { xg: 0.1, sc: [1, 1] }),
    play(901, 'Goal', 80, { xg: 0.2, sc: [1, 2], by: 9002 }), play(A, 'ShotOnGoal', 88, { xg: 0.3, sc: [1, 2] })] };
  const f2 = { game: { id: 102, awayTeamId: 902, homeTeamId: A, status: 'final', isClosed: true }, plays: [
    play(A, 'Goal', 5, { xg: 0.4, label: 'header', tags: [9080], by: 1104, sc: [0, 1] }), play(902, 'ShotOffTarget', 30, { xg: 0.1, sc: [0, 1] }), play(A, 'Goal', 50, { xg: 0.35, tags: [9060, 9080], by: 1104, sc: [0, 2] }),
    play(902, 'ShotOnGoal', 60, { xg: 0.2, sc: [0, 2] }), play(902, 'Goal', 65, { xg: 0.76, dist: 12, label: 'goal', by: 9003, sc: [1, 2] }), play(902, 'ShotOffTarget', 75, { xg: 0.05, sc: [1, 2] }), play(A, 'ShotOnGoal', 85, { xg: 0.1, sc: [1, 2] })] };
  const v1 = pbp(f1, 'soccer'), v2 = pbp(f2, 'soccer');
  check('pbpSummary (soccer) carries the score states, marked as read with them (stv), next to what it had before', v1.stv === 1 && !!v1.st && !!v1.x && Array.isArray(v1.sc) && v1.sc.length === 3, Object.keys(v1));
  check('stateExtras: minutes by ATA\'s score state in match 1 — 45\' behind by one, 45\' level', v1.st.a.m.join() === '0,45,45,0,0', v1.st.a.m);
  check('stateExtras: shots by state — 5 behind (4 on target, xG 2.18), 1 level; the goal counted in the state before it', v1.st.a.s.join() === '0,5,1,0,0' && v1.st.a.o.join() === '0,4,0,0,0' && Math.abs(v1.st.a.x[1] - 2.18) < 1e-9 && v1.st.a.g.join() === '0,1,0,0,0', v1.st.a);
  check('stateExtras: checkpoints carry the score and the xG so far (the 30\' shot after the 30\' checkpoint)', JSON.stringify(v1.sn) === '[[15,0,0,0,0.1],[30,0,1,0.2,0.4],[45,0,1,1.1,0.4],[60,1,1,1.88,0.4],[75,1,1,1.98,0.4]]', v1.sn);
  check('stateExtras: the penalty — taker, scored, minute; the opponent\'s 12-yard 0.76 counts as one too', JSON.stringify(v1.pk) === '[["a",1110,1,55]]' && JSON.stringify(v2.pk) === '[["a",9003,1,65]]', [v1.pk, v2.pk]);
  check('stateExtras: every goal with its scorer and tags; regulation score and xG', v1.gl.length === 3 && v1.gl[1][2] === 1110 && v1.rf.join() === '1,2' && v1.cf.join() === '2.28,0.6' && v1.tn === 90, { gl: v1.gl, rf: v1.rf, cf: v1.cf, tn: v1.tn });
  // an own goal: the play is the defending side's, Real's running score says who it counts for
  const og = pbp({ game: { awayTeamId: A, homeTeamId: 903, status: 'final', isClosed: true }, plays: [play(A, 'Goal', 30, { xg: 0.05, label: 'own goal', sc: [0, 1], by: 1102 })] }, 'soccer');
  check('stateExtras: an own goal lands on the side Real\'s score gives it to, with no scorer and no shot', og.rf.join() === '0,1' && og.gl[0][1] === 'h' && og.gl[0][2] === null && og.st.a.s.join() === '0,0,0,0,0', og.gl);
  // no running score on the plays: the goal's own points; extra time and a shoot-out are not regulation
  const nos = pbp({ game: { awayTeamId: A, homeTeamId: 904, status: 'final', isClosed: true }, plays: [{ ...play(A, 'Goal', 33, { xg: 0.3, sc: [0, 0], by: 1105 }), awayTeamScore: null, homeTeamScore: null }, { ...play(904, 'Goal', 100, { xg: 0.3, sc: [1, 1] }), period: 3 }, { ...play(904, 'Goal', 121, { xg: 0.79, dist: 12, label: 'Penalty shoot-out', sc: [1, 2] }), period: 5 }] }, 'soccer');
  check('stateExtras: no score carried — the play\'s points count; extra time and the shoot-out are left out (regulation 1-0, no penalty)', nos.rf.join() === '1,0' && nos.gl.length === 1 && nos.gl[0][2] === 1105 && nos.pk.length === 0, { rf: nos.rf, gl: nos.gl, pk: nos.pk });

  // a league pool of matches on file (play by play): 9 where a side was behind at 45' with 2x+ the xG (6 scored again, 2 twice), 8 out-created (2)
  const poolGame = (k, big, more) => { seq = 0; const ps = [play(990 + k, 'Goal', 20, { xg: 0.15, sc: [0, 1] })];
    if (big) ps.push(play(980 + k, 'ShotOnGoal', 30, { xg: 0.6, sc: [0, 1] }), play(980 + k, 'ShotOnGoal', 40, { xg: 0.5, sc: [0, 1] })); else ps.push(play(990 + k, 'ShotOnGoal', 35, { xg: 0.5, sc: [0, 1] }), play(980 + k, 'ShotOffTarget', 40, { xg: 0.1, sc: [0, 1] }));
    for (let j = 0; j < more; j++) ps.push(play(980 + k, 'Goal', 60 + j * 10, { xg: 0.3, sc: [1 + j, 1] }));
    return pbp({ game: { awayTeamId: 980 + k, homeTeamId: 990 + k, status: 'final', isClosed: true }, plays: ps }, 'soccer'); };
  const poolPbp = [...[2, 2, 1, 1, 1, 1, 0, 0, 0].map((m, k) => poolGame(k, true, m)), ...[1, 1, 0, 0, 0, 0, 0, 0].map((m, k) => poolGame(20 + k, false, m))];
  // LEC: two matches play by play
  const f3 = { game: { id: 200, awayTeamId: H, homeTeamId: 911, status: 'final', isClosed: true }, plays: [play(911, 'Goal', 10, { xg: 0.2, sc: [0, 1] }), play(H, 'ShotOnGoal', 20, { xg: 0.3, sc: [0, 1] }), play(H, 'ShotOnGoal', 50, { xg: 0.4, sc: [0, 1] }), play(H, 'ShotOffTarget', 80, { xg: 0.1, sc: [0, 1] })] };
  const f4 = { game: { id: 201, awayTeamId: 912, homeTeamId: H, status: 'final', isClosed: true }, plays: [play(H, 'ShotOnGoal', 10, { xg: 0.2, sc: [0, 0] }), play(H, 'Goal', 70, { xg: 0.79, dist: 12, label: 'Penalty', by: 2210, sc: [0, 1] })] };
  const key = [{ ...gk1, teamId: A }, { ...pl(1110, 'Pen Taker', { position: 'F' }), teamId: A }];
  const feeds = [{ playerBoxScores: [...Array.from({ length: 6 }, (_, k) => ({ played: true, statValues: sv({ save: 4, ga: k % 2, xGOTA: '1.10', dives: 2 }) })), { ls: 1, played: true, statValues: sv({ save: 1, ga: 5, xGOTA: '1.10', dives: 2 }) }] /* (1.84.45: ls — a match of last season collect() filled in: not in his season) */ }, { playerBoxScores: [], statsInfo: { stats: [{ label: 'goal', value: 7 }, { label: 'pkg', value: 3 }] } }];
  const tonightXI = Object.fromEntries([gk1, ...Array.from({ length: 10 }, (_, k) => pl(1102 + k, `ATA Starter${k + 2}`))].map((p, k) => [String(k + 1), p]));
  const d = { game, live: false, stats: { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: tonightXI, statValues: [] }, { teamId: H, lineup: {}, statValues: [] }] } },
    players: { players: [{ ...gk1, teamId: A }, { ...pl(1110, 'Pen Taker'), teamId: A }, { ...pl(1104, 'Big Header'), teamId: A }, { ...pl(2210, 'LEC Taker'), teamId: H }] }, teamIds: [A, H], deep, key, feeds,
    teamData: [null, { games: metas }, null, null, { games: [] }, null], teamFeeds: [{ games: withLines(metas) }, { games: [] }], flow: { perTeam, sums, sched: {} },
    extra: { pbp: { 100: v1, 102: v2, 200: pbp(f3, 'soccer'), 201: pbp(f4, 'soccer') }, tags: { 9060: ['cornerkick', 'Corner kick', 5000], 9070: ['penalty', 'Penalty', 800], 9080: ['header', 'Header', 4000] } } };
  soccerD = d;
  const txt = run(d, 'soccer', game, { pbp: poolPbp });
  check('soccer: the four sections, nothing undefined / NaN anywhere', ['XG & COMEBACKS', 'TRAILING-SIDE PRESSURE', 'PENALTIES & SET-PIECE TAKERS', 'KEEPERS VS EXPECTED'].every(n => sec(txt, n)) && clean(txt), txt.split('\n').filter(l => /^# /.test(l)).map(l => l.slice(2, 30)));
  check('soccer: no hockey section', !/SHOT VOLUME & SCORE STATE|SPECIAL TEAMS MATCHUP|LATE GOALS & EMPTY NETS/.test(txt));
  check('soccer: no line from the season feed\'s rows (spread, total, moneylines) anywhere — no odds, no prices', noLines(txt));
  const xc = sec(txt, 'XG & COMEBACKS');
  check('xG & comebacks: behind in 6 of 10 — scored again in 4, 2+ in 2, levelled 3, won 1, drew 2', /ATA \(last 10, minute by minute\): went behind in 6 — scored again in 4 of 6 \(67%\), 2\+ after going behind in 2 of 6 \(33%\), levelled in 3, won 1, drew 2/.test(xc), (xc.match(/ATA \(last 10[^\n]*/) || [''])[0]);
  check('xG & comebacks: behind at 60\' in 3 (scored again 2, a point 1); ahead at 60\' in 3 (conceded again 1, won 2)', /behind at 60' in 3 — scored again in 2 of 3 \(67%\) \(0\.7 goals a match after 60'\), took a point or more in 1 · ahead at 60' in 3 — conceded again in 1 of 3 \(33%\), won 2/.test(xc));
  check('xG & comebacks: the 7 read in full — 1.26 xG for, 0.96 against; ahead on xG when behind: 3 (scored again 3, avoided defeat 2); behind on xG: 3 (1)', /xG \(last 7 read in full\): 1\.26 a match for, 0\.96 against; out-created the opponent in 4 · of the 6 it went behind in: ahead on xG over the match in 3 — scored again in 3 \(2\+ in 1\), avoided defeat in 2; behind on xG in 3 — scored again in 1 \(2\+ in 1\), avoided defeat in 1/.test(xc), (xc.match(/ {2}xG \(last[^\n]*/) || [''])[0]);
  check('xG gap: the pool — behind with 2x+ the xG scored again 6 of 9, 2+ in 2; out-created (at some checkpoint — a match can be in both) 8 of 17', /All soccer matches on file played by play \(17, every league\): behind with 2x\+ the leader's xG \(0\.5\+\) — scored again in 6 of 9 \(67%\), 2\+ more in 2, level or better at the end in \d+, won in \d+ [^·]*· behind and out-created — scored again in 8 of 17 \(47%\), 2\+ more in 2/ /* (1.59 adds how often it ended level or better and won, and the 3x+ rows: v159_unit.js) */.test(xc), (xc.match(/All soccer[^\n]*/) || [''])[0]);
  check('xG gap: a pool under 15 matches is not quoted as the league', !/All soccer matches on file played by play/.test(run(d, 'soccer', game, { pbp: poolPbp.slice(0, 14) })));
  const tp = sec(txt, 'TRAILING-SIDE PRESSURE');
  check('trailing pressure: ATA behind by one 45\' (match 1) — 5 shots → 1.7 per 15\'; level 1 in 90\'', /ATA \(last 2, every shot; [^)]*45' behind by 1[^)]*\): per 15 minutes — behind by 1 1\.7 shots, 1\.3 on target, xG 0\.73 · level /.test(tp), (tp.match(/ATA \(last 2[^\n]*/) || [''])[0].slice(0, 260));
  check('trailing pressure: the lift when behind, and what each side allows by its own state', /→ behind, it shoots \d+\.\d\dx as often as when level/.test(tp) && /what it allows, by its own score state: /.test(tp) && /LEC \(last 2, every shot/.test(tp), tp.trim().split('\n').slice(1, 3).join(' / ').slice(0, 300));
  check('trailing pressure: the pool of matches on file, per 15 minutes by state', /All soccer matches on file play by play \(17\) — per 15 minutes: /.test(tp));
  const pk = sec(txt, 'PENALTIES & SET-PIECE TAKERS');
  check('penalties: ATA took 1 (Pen Taker scored), conceded 1; Big Header\'s goals from a corner and headers', /ATA \(last 2, every play\): penalties taken 1, scored 1 — by Pen Taker 1 \(scored 1\) · conceded 1 \(opponents scored 1\)/.test(pk) && /Big Header header 2, corner 1|Big Header corner 1, header 2/.test(pk) && /Pen Taker[^\n]*penalty 1/.test(pk), pk.trim().split('\n').slice(1).join(' / '));
  check('penalties: LEC\'s taker named from the player list', /LEC \(last 2, every play\): penalties taken 1, scored 1 — by LEC Taker 1 \(scored 1\)/.test(pk));
  check('penalties: a season column Real lists that says penalty (pkg) is passed on', /Season penalty numbers Real lists: Pen Taker \(ATA\): pkg 3/.test(pk));
  const kp = sec(txt, 'KEEPERS VS EXPECTED');
  // Okoye: 6 games — ga 1+2+1+2+2+0 = 8 (games 100,101,103,105,108,102 → them 1,2,1,2,2,0), xGOTA 1.4+1.1+0.9+2.6+1.0+0.2 = 7.2, saves 18 (faced 26)
  check('keepers: Okoye conceded 8 from 7.2 xGOT (-0.8 prevented), saved 18 of 26; the backup listed; his season log; tonight\'s keeper', /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 from 7\.2 xGOT faced → -0\.8 goals prevented \(-0\.13 a match\) · saved 18 of 26 \(69%\) on target · faces 4\.3 on target a match/.test(kp) && /Backup Keeper \(1 of the last 7/.test(kp) && /season \(his game log, 6 matches\): conceded 3 from 6\.6 xGOT \(\+3\.6\)/.test(kp) && /tonight's keeper \(posted XI\): Maduka Okoye$/m.test(kp), kp.trim().split('\n').slice(1).join(' / ').slice(0, 400));
  // live: tonight's xG gap and state rates
  const live = { ...d, live: true, game: { ...game, status: 'inprogress', awayTeamScore: 0, homeTeamScore: 1 }, extra: { ...d.extra, pbpNow: pbp({ game: { awayTeamId: A, homeTeamId: H, status: 'inprogress' }, plays: [play(H, 'Goal', 12, { xg: 0.2, sc: [0, 1] }), play(A, 'ShotOnGoal', 30, { xg: 0.7, sc: [0, 1] }), play(A, 'ShotOnGoal', 50, { xg: 0.6, sc: [0, 1] }), play(A, 'ShotOffTarget', 58, { xg: 0.1, sc: [0, 1] })] }, 'soccer') } };
  const lt = run(live, 'soccer', live.game, { pbp: poolPbp });
  check('live: tonight\'s score, xG and the side behind\'s xG multiple; the rate in tonight\'s state', /TONIGHT so far \(58\.0'\): ATA 0-1 LEC, xG 1\.40-0\.20 — the side behind has 7\.0x the leader's xG/.test(sec(lt, 'XG & COMEBACKS')) && /TONIGHT — ATA is behind by 1 \(0-1\); in that state tonight: 3 shots, 2 on target, xG 1\.40 in 46'/.test(sec(lt, 'TRAILING-SIDE PRESSURE')) && clean(lt), (lt.match(/TONIGHT[^\n]*/g) || []).join(' / '));
  check('pre-game: no TONIGHT line', !/TONIGHT/.test(txt));
  // the all-plays feed was read before a goal LIVE NOW already has (1-1 now, the feed's summary still 0-1): no TONIGHT line names a score state that's gone
  const moved = run({ ...live, game: { ...live.game, awayTeamScore: 1, homeTeamScore: 1 } }, 'soccer', { ...live.game, awayTeamScore: 1, homeTeamScore: 1 }, { pbp: poolPbp });
  check('live: tonight\'s feed summary behind the game\'s own score (0-1 against 1-1 now) gives no TONIGHT line — the sections stay', !/TONIGHT/.test(moved) && !!sec(moved, 'XG & COMEBACKS') && !!sec(moved, 'TRAILING-SIDE PRESSURE') && clean(moved), (moved.match(/TONIGHT[^\n]*/g) || []).join(' / '));

  // Real's xGOTA 0 where the league has no xGOT (Liga MX: "ga 2, save 1, xGOTA 0"): a goal or a save always carries xGOT, so 0 beside one is missing
  const zero = sv0 => sv0.map(x => (x.label === 'xGOTA' ? { ...x, value: 0 } : x)), deepZ = {};
  for (const [id, full] of Object.entries(d.deep)) deepZ[id] = { ...full, playerBoxScores: full.playerBoxScores.map(b => ({ ...b, statValues: zero(b.statValues) })) };
  const kz = sec(run({ ...d, deep: deepZ, feeds: [{ playerBoxScores: d.feeds[0].playerBoxScores.map(b => ({ ...b, statValues: zero(b.statValues) })) }, d.feeds[1]] }, 'soccer', game, {}), 'KEEPERS VS EXPECTED');
  check('keepers: Real\'s xGOTA 0 beside goals or saves is missing, not a number — no goals prevented, no bounce-back, no season xGOT line', /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 · saved 18 of 26 \(69%\) on target · faces 4\.3 on target a match/.test(kz) && !/xGOT|prevented|bounce|season \(his game log/.test(kz.trim().split('\n').slice(1).join('\n')) && clean(kz), kz.trim().split('\n').slice(1).join(' / ').slice(0, 300));
  // (1.25 review) a goalless, save-less match in that same league is a placeholder 0 too: his other matches show the league gives no xGOT,
  // so no "0.0 xGOT faced" set against the goals of every match (this used to read "conceded 8 from 0.0 xGOT faced (xGOT in 1)")
  const nil = id => ({ ...d.deep[id], playerBoxScores: d.deep[id].playerBoxScores.map(b => ({ ...b, statValues: sv({ save: 0, ga: 0, xGOTA: 0, dives: 0 }) })) });
  { const ok0 = { ...deepZ, 102: nil(102) };
    const k0 = sec(run({ ...d, deep: ok0 }, 'soccer', game, {}), 'KEEPERS VS EXPECTED');
    check('keepers: in a league without xGOT, a 0 with nothing faced (no goal, no save) is a placeholder as well — no xGOT clause at all', /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 · saved 15 of 23 \(65%\) on target/.test(k0) && !/xGOT faced|goals prevented|bounce/.test(k0.trim().split('\n').slice(1).join('\n')) && clean(k0), (k0.match(/Okoye[^\n]*/) || [''])[0].slice(0, 200)); }
  { // …while in a league that has xGOT (his other matches carry real values) the 0/0/0 match is a real 0: 1.4+1.1+0.9+2.6+1.0+0 = 7.0 against 8
    const k1 = sec(run({ ...d, deep: { ...d.deep, 102: nil(102) } }, 'soccer', game, {}), 'KEEPERS VS EXPECTED');
    check('keepers: in an xGOT league a match with nothing faced counts as a real 0 — conceded 8 from 7.0 xGOT, -1.0 prevented over all 6', /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 from 7\.0 xGOT faced → -1\.0 goals prevented \(-0\.17 a match\) · saved 15 of 23/.test(k1), (k1.match(/Okoye[^\n]*/) || [''])[0].slice(0, 200)); }
  { // one box without xGOTA (game 105: 2 conceded, 2.6 xGOT): the goals set against the xGOT are those of the 5 matches with it — 6, not 8
    const noX = { ...d.deep, 105: { ...d.deep[105], playerBoxScores: d.deep[105].playerBoxScores.map(b => ({ ...b, statValues: b.statValues.filter(x => x.label !== 'xGOTA') })) } };
    const k2 = sec(run({ ...d, deep: noX }, 'soccer', game, {}), 'KEEPERS VS EXPECTED');
    check('keepers: with xGOT in 5 of his 6 matches — conceded 8 in all, and 6 from 4.6 xGOT in those 5 (-1.4 prevented, -0.28 a match)', /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 · in the 5 with xGOT: 6 from 4\.6 xGOT faced → -1\.4 goals prevented \(-0\.28 a match\) · saved 18 of 26/.test(k2), (k2.match(/Okoye[^\n]*/) || [''])[0].slice(0, 220)); }
  { // his season log: one placeholder row (a goal beside xGOTA 0) and five goalless, save-less ones — all placeholders, no season xGOT line
    const log = [{ played: true, statValues: sv({ save: 4, ga: 1, xGOTA: 0, dives: 2 }) }, ...Array.from({ length: 5 }, () => ({ played: true, statValues: sv({ save: 0, ga: 0, xGOTA: 0, dives: 0 }) }))];
    const k3 = sec(run({ ...d, feeds: [{ playerBoxScores: log }, d.feeds[1]] }, 'soccer', game, {}), 'KEEPERS VS EXPECTED');
    check('keepers: a season log whose league gives no xGOT says nothing about xGOT over the season (it used to read "5 matches: conceded 0 from 0.0 xGOT")', !/season \(his game log/.test(k3) && /Maduka Okoye \(6 of the last 7 read in full\): conceded 8 from 7\.2 xGOT faced/.test(k3), (k3.match(/Okoye[^\n]*/) || [''])[0].slice(0, 300)); }

  // a blocked shot: Real types it ShotOnGoal ("28-yd shot blocked"), but its own sot leaves it out — a shot, not one on target
  { seq = 0;
    const bl = pbp({ game: { awayTeamId: A, homeTeamId: 905, status: 'final', isClosed: true }, plays: [play(A, 'Goal', 10, { xg: 0.3, sc: [1, 0], by: 1105 }), play(A, 'ShotOnGoal', 20, { xg: 0.1, label: 'shot on target diving save', sc: [1, 0] }), play(A, 'ShotOnGoal', 30, { xg: 0.05, label: '25-yd free-kick shot blocked', sc: [1, 0] })] }, 'soccer');
    check('blocked shots: counted as shots, not on target — in the score states (the goal level, the save and the block 1-0 up: on target 1 and 1) and SHOTS IN DETAIL (3 shots, 2 on target, as Real\'s sot)', bl.st.a.s.join() === '0,0,1,2,0' && bl.st.a.o.join() === '0,0,1,1,0' && bl.x.a.sh[0] === 3 && bl.x.a.sh[1] === 2, { s: bl.st.a.s, o: bl.st.a.o, sh: bl.x.a.sh }); }

  // Real tags where a shot went in too: #bottomcorner on an open-play goal is no corner kick
  { seq = 0;
    const f5 = { game: { id: 105, awayTeamId: A, homeTeamId: 906, status: 'final', isClosed: true }, plays: [play(A, 'Goal', 15, { xg: 0.2, label: 'Game-winning 16-yd bottom-corner top-class goal', tags: [9410], by: 1104, sc: [1, 0] }), play(A, 'Goal', 70, { xg: 0.3, label: 'goal', tags: [9060], by: 1110, sc: [2, 0] })] };
    const pc = sec(run({ ...d, extra: { ...d.extra, pbp: { 100: v1, 105: pbp(f5, 'soccer') }, tags: { ...d.extra.tags, 9410: ['bottomcorner', 'Bottom-corner', 1200] } } }, 'soccer', game, {}), 'PENALTIES & SET-PIECE TAKERS');
    check('set pieces: a #bottomcorner goal is not a corner (Big Header listed for nothing), a #cornerkick one still is', !/Big Header/.test(pc) && /Pen Taker [^\n]*corner 1/.test(pc), (pc.match(/by scorer: [^\n]*/) || ['(no scorer line)'])[0]); }

  // added time: Real's clock stops at 45' / 90' and its "seconds" are the added minute — credited to the state it was played in (the halves'
  // last added minutes from Real's 'Period' plays, which carry them)
  { seq = 0;
    const per = (m, add, sc) => ({ ...play(null, 'Period', m, { sc }), teamId: null, timeRemainingSeconds: add, label: 'End' });
    const plays = [play(A, 'ShotOnGoal', 40, { xg: 0.1, sc: [0, 0] }), { ...play(H, 'Goal', 45, { xg: 0.3, sc: [0, 1] }), timeRemainingSeconds: 2 }, per(45, 5, [0, 1]),
      play(A, 'ShotOnGoal', 50, { xg: 0.2, sc: [0, 1] }), { ...play(A, 'Goal', 90, { xg: 0.4, sc: [1, 1] }), timeRemainingSeconds: 3 }, per(90, 6, [1, 1])];
    const at = pbp({ game: { awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays }, 'soccer');
    // ATA level 0–45 and the first 2 added minutes (47), behind from 45+2 to 45+5 (3), 45–90 (45) and 90+3 (3) = 51, level again to 90+6 (3) = 50
    check('added time: real minutes by the score — level 50, behind by one 51 (101 in all: 90 + 5 + 6), the shot at 90+3 in the state it came in', at.st.a.m.join() === '0,51,50,0,0' && at.st.h.m.join() === '0,0,50,51,0' && at.st.a.s.join() === '0,2,1,0,0' && at.rf.join() === '1,1' && at.tn === 90, { a: at.st.a.m, h: at.st.h.m, s: at.st.a.s });
    const noSeq = pbp({ game: { awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays: plays.map(p => (p.type === 'Period' ? { ...p, sequence: undefined } : p)) }, 'soccer');
    check('added time: a Period play with no place in the order is left out (the added minutes the plays themselves carry still count)', noSeq.st.a.m.join() === '0,48,47,0,0', noSeq.st.a.m); }
}

// ===================================================================== hockey
let nhlD = null;
{
  const game = { id: 1, sport: 'nhl', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const G10 = [
    [[[5, 1], [25, 0], [45, 1], [58, 0]], 'us'], [[[10, 1], [30, 1], [50, 0], [59, 1]]], [[[15, 0], [42, 0], [56, 1]]], [[[52, 1]]], [[[3, 0], [20, 1], [41, 1], [44, 0], [57, 1]]],
    [[], 'them'], [[[8, 1], [12, 0], [35, 0], [57, 0]]], [[[18, 1], [28, 1], [38, 1]]], [[[47, 0], [54, 1], [59, 0]]], [[[6, 1], [33, 0], [51, 1]]],
  ];
  const sums = {}, perTeam = { [A]: [], [H]: [] };
  G10.forEach(([goals, ot], k) => { const id = 300 + k, opp = 930 + k; sums[id] = momentum('nhl', id, A, opp, goals.map(([m, us]) => [m, us ? 'a' : 'h']), { ago: 2 + k * 2, ot: ot === 'us' ? 'a' : ot === 'them' ? 'h' : null }); perTeam[A].unshift(id); });
  const g1 = S.goalsOf(sums[300], 'nhl'), g6 = S.goalsOf(sums[305], 'nhl');
  check('goalsOf: regulation goals in order from Real\'s events (game 1: 2-2 after 60\', the overtime winner not among them)', g1 && g1.reg.join() === '2,2' && g1.goals.map(x => `${Math.round(x.m)}${x.s}`).join() === '5a,25h,45a,58h' && !g1.coarse, g1);
  check('goalsOf: a 0-0 that went to overtime is 0-0 in regulation', g6 && g6.reg.join() === '0,0' && g6.goals.length === 0, g6);
  // six games read in full: shots on goal, blocks, power plays
  const metas = [], deep = {};
  const box = (id, ago, [sf, sa], [bf, ba], [ppo, pp], [oppo, opp], [us, them]) => {
    const o = 940 + id; deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sog: sf, blks: bf, ppo, 'pp%': pp, pim: 6 }) }, { teamId: o, statValues: sv({ sog: sa, blks: ba, ppo: oppo, 'pp%': opp, pim: 8 }) }], periods: [] }, playerBoxScores: [], metadata: {} };
    metas.push({ id, sport: 'nhl', status: 'final', isClosed: true, dateTime: days(ago), awayTeamId: A, homeTeamId: o, awayTeamScore: us, homeTeamScore: them }); };
  box(400, 1, [35, 22], [15, 10], [4, 25], [3, 0], [3, 1]); box(401, 3, [28, 38], [20, 8], [2, 50], [5, 40], [2, 4]); box(402, 5, [30, 30], [12, 12], [3, 0], [2, 50], [1, 2]);
  box(403, 7, [40, 25], [9, 14], [5, 40], [2, 0], [5, 2]); box(404, 9, [33, 29], [14, 11], [3, '33.3'], [4, 25], [4, 3]); box(405, 11, [25, 36], [18, 9], [1, 0], [4, 25], [1, 3]);
  const lmetas = [];
  for (const [k, id] of [500, 501, 502].entries()) { const o = 960 + k; deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ sog: 30, blks: 12, ppo: 3, 'pp%': '33.3' }) }, { teamId: o, statValues: sv({ sog: 28, blks: 13, ppo: 4, 'pp%': 25 }) }] }, playerBoxScores: [], metadata: {} }; lmetas.push({ id, status: 'final', isClosed: true, dateTime: days(2 + k * 2), homeTeamId: H, awayTeamId: o, homeTeamScore: 3, awayTeamScore: 2 }); }
  // play by play: two ATA games, Real's running score on every play
  let seq = 0;
  const play = (team, type, min, sc, o = {}) => { const per = Math.floor(min / 20) + 1; return { id: ++seq, sequence: seq, teamId: team, type, period: per, timeRemainingMinutes: Math.floor(per * 20 - min), timeRemainingSeconds: 0, points: type === 'Goal' ? 1 : 0, label: 'wrist', detail: 'wrist', distance: 30, tags: o.tags || [], awayTeamScore: sc[0], homeTeamScore: sc[1], additionalInfo: { x: 60, y: 5 } }; };
  const n1 = { game: { awayTeamId: A, homeTeamId: 951, status: 'final', isClosed: true }, plays: [play(A, 'ShotOnGoal', 5, [0, 0]), play(951, 'Goal', 10, [0, 1]), play(A, 'ShotOnGoal', 15, [0, 1]), play(A, 'ShotOnGoal', 25, [0, 1]), play(A, 'Goal', 30, [1, 1]), play(951, 'ShotOnGoal', 35, [1, 1]), play(951, 'ShotOnGoal', 50, [1, 1]), play(A, 'Goal', 55, [2, 1]), play(951, 'ShotOnGoal', 59, [2, 1])] };
  const n2 = { game: { awayTeamId: 952, homeTeamId: A, status: 'final', isClosed: true }, plays: [play(A, 'Goal', 5, [0, 1]), play(A, 'ShotOnGoal', 10, [0, 1]), play(952, 'ShotOnGoal', 15, [0, 1]), play(952, 'ShotOnGoal', 25, [0, 1]), play(A, 'Goal', 30, [0, 2], { tags: [7100] }), play(952, 'Goal', 45, [1, 2]), play(952, 'ShotOnGoal', 50, [1, 2]), play(A, 'ShotOnGoal', 58, [1, 2]), play(A, 'Goal', 59, [1, 3], { tags: [7200] })] };
  const v1 = pbp(n1, 'nhl'), v2 = pbp(n2, 'nhl');
  check('nhl stateExtras: minutes by ATA\'s state in game 1 — 20 behind by one, 35 level, 5 ahead by one', v1.st.a.m.join() === '0,20,35,5,0' && v1.st.a.s.join() === '0,3,2,0,0' && v1.st.a.g.join() === '0,1,1,0,0' && v1.st.h.s.join() === '0,1,3,0,0', [v1.st.a, v1.st.h.s]);
  check('nhl stateExtras: checkpoints at 20/40/50/55 with shots on goal so far; no penalty list for hockey', JSON.stringify(v1.sn) === '[[20,0,1,2,1],[40,1,1,4,2],[50,1,1,4,2],[55,1,1,4,3]]' && v1.pk === undefined && v1.stv === 1, v1.sn);
  const d = { game, live: false, stats: {}, players: { players: [] }, teamIds: [A, H], deep, key: [], feeds: [],
    teamData: [null, { games: metas }, null, null, { games: lmetas }, null], teamFeeds: [{ games: withLines(metas), statsInfo: { stats: [{ label: 'pp%', value: '22.4', rank: 9 }, { label: 'pk%', value: '80.1', rank: 14 }] } }, { games: withLines(lmetas) }],
    flow: { perTeam, sums, sched: {} }, extra: { pbp: { 600: v1, 601: v2 }, tags: { 7100: ['powerplay', 'Power play', 900], 7200: ['emptynet', 'Empty net', 300] } } };
  nhlD = d;
  const txt = run(d, 'nhl', game, { flow: Object.values(sums) });
  check('nhl: the three sections, nothing undefined / NaN anywhere, no soccer section', ['SHOT VOLUME & SCORE STATE', 'SPECIAL TEAMS MATCHUP', 'LATE GOALS & EMPTY NETS'].every(n => sec(txt, n)) && clean(txt) && !/XG & COMEBACKS|KEEPERS VS EXPECTED|TRAILING-SIDE PRESSURE|PENALTIES & SET-PIECE/.test(txt), txt.split('\n').filter(l => /^# /.test(l)).map(l => l.slice(2, 30)));
  check('nhl: no line from the season feed\'s rows (spread, total, moneylines) anywhere — no odds, no prices', noLines(txt));
  const sv2 = sec(txt, 'SHOT VOLUME & SCORE STATE');
  check('shot volume: 31.8 for, 30.0 against (51%), outshot by 10+ twice (0-2, 1.5 goals), outshooting by 10+ twice (2-0), blocks 14.7', /ATA \(last 6 read in full\): shots on goal 31\.8 for, 30\.0 against \(51% of the shots; for ranges 25–40, against 22–38\) · last 3: 31\.0-30\.0 · outshot by 10\+ in 2 \(went 0-2, scored 1\.5 a game\) · outshot the opponent by 10\+ in 2 \(went 2-0\) · blocked 14\.7 of the opponents' attempts a game \(9–20\), had 10\.7 of its own blocked/.test(sv2), (sv2.match(/ATA \(last 6[^\n]*/) || [''])[0]);
  check('shot volume by the score (the 59th-minute empty-netter makes it 44\' ahead by one): behind by one 9.0 for / 0.0 against — thin (1.26: 20 minutes, under 40); level 4.5 / 4.5; ahead by one 5.5 / 5.5', /by the score \(last 2, every shot; 20' behind by 1, 40' level, 44' ahead by 1, 16' ahead by 2\+\): shots on goal per 60 — behind by 1 9\.0 for \/ 0\.0 against \(100%\) \(thin\) · level 4\.5 for \/ 4\.5 against \(50%\) · ahead by 1 5\.5 for \/ 5\.5 against \(50%\) · goals per 60: behind by 1 3\.0, level 3\.0, ahead by 1 2\.7/.test(sv2), (sv2.match(/ {2}by the score[^\n]*/) || [''])[0]);
  const stt = sec(txt, 'SPECIAL TEAMS MATCHUP');
  check('special teams: ATA 5 on 18 (28%), 3.0 chances, 0.83 a game, in 4 of 6; killed 15 of 20 (75%); the season from Real', /ATA power play \(last 6\): 5 goals on 18 chances \(28%\), 3\.0 chances and 0\.83 power-play goals a game, scored on the power play in 4 of 6 · season: pp% 22\.4 \(#9\)/.test(stt) && /ATA penalty kill \(last 6\): killed 15 of 20 \(75%\), short-handed 3\.3 times a game · season: pk% 80\.1 \(#14\)/.test(stt), stt.trim().split('\n').slice(1, 3).join(' / '));
  check('special teams matchup: ~3.5 chances at ~22% → ~0.76 power-play goals, at least one in ~53%', /Tonight — ATA's power play against LEC's kill: about 3\.5 chances \(ATA draws 3\.0 a game, LEC is short-handed 4\.0\) at ~22% \(ATA converts 28%, LEC allows 25%[^)]*\) → ~0\.76 power-play goals, at least one in ~53%/.test(stt), (stt.match(/Tonight — ATA[^\n]*/) || [''])[0]);
  check('special teams: the short-handed line absent without such tags', !/short-handed goals/.test(stt));
  const lg = sec(txt, 'LATE GOALS & EMPTY NETS');
  check('late goals: 3rd periods 0.80-0.70, last 10 6-3, last 5 3-3, 1.5 still to come after two (none 2, 2+ 5), level after 60 in 2 (won 1)', /ATA \(last 10, minute by minute\): 3rd periods 0\.80-0\.70 a game · last 10 minutes of regulation 6-3 in all, last 5 3-3 · goals still to come after two periods \(both teams\): 1\.5 a game — none in 2, 2\+ in 5 · level after 60' in 2 \(won 1 in overtime \/ the shoot-out\)/.test(lg), (lg.match(/ATA \(last 10[^\n]*/) || [''])[0]);
  check('late goals with 5 left: within a goal 8 (another goal 5); behind by one 1 (tied 0); ahead by one 4 (added 1, let in the tie 1)', /with 5 minutes left: within a goal in 8 — another goal came in 5 of 8 \(63%\) · behind by one in 1: tied it \(or better\) in 0 · ahead by one in 4: added one in 1 \([^)]*\), let in the tying goal in 1/.test(lg), (lg.match(/with 5 minutes left[^\n]*/) || [''])[0]);
  check('late goals: empty nets from Real\'s tags; no league line with fewer than 15 games on file', /ATA empty-net goals \(last 2 play by play, Real's tags\): scored 1, allowed 0/.test(lg) && !/All NHL games on file/.test(lg));
  // a pool of NHL games on file (the same ten twice over, under other ids) and a live game at 48', 2-1
  const pool = [...Object.values(sums), ...G10.map(([goals, ot], k) => momentum('nhl', 700 + k, A, 970 + k, goals.map(([m, us]) => [m, us ? 'a' : 'h']), { ot: ot === 'us' ? 'a' : ot === 'them' ? 'h' : null }))];
  const lv = { ...d, live: true, game: { ...game, status: 'inprogress', awayTeamScore: 2, homeTeamScore: 1 }, flow: { ...d.flow, now: { xNow: 0.8 } } };
  const lt = sec(run(lv, 'nhl', lv.game, { flow: pool }), 'LATE GOALS & EMPTY NETS');
  // within one at 55': 8 of 10 games (5 saw another goal); the side ahead by one: ATA in g1, g2, g4, g10, the opponent in g7 → added 2 of 5, let in the tie 1 of 5
  check('late goals pool: within a goal with 5 left in 16 (another goal 63%); the side ahead by one added one 40%, let in the tie 20%', /All NHL games on file \(20\): within a goal with 5 minutes left in 16 — another goal came in 63%; the side ahead by one added one in 40%, let in the tying goal in 20% · goals still to come after two periods 1\.5 a game/.test(lt), (lt.match(/All NHL[^\n]*/) || [''])[0]);
  // after 48': g1 58; g2 50, 59; g3 56; g4 52; g5 57; g7 57; g9 54, 59; g10 51 → 10 goals in 10 games, none in g6, g8; 7 games within one at 48'
  check('late goals live: goals still to come from 48\' — 1.0 a game in ATA\'s, none in 2 of 10, 2+ in 2; 1.0 in the 7 within a goal', /RIGHT NOW \(48' played, 2-1\): goals still to come in regulation from this minute — ATA's games: 1\.0 more \(none in 2 of 10, 2\+ in 2\) — in the 7 that stood within the same margin: 1\.0/.test(lt), (lt.match(/RIGHT NOW[^\n]*/) || [''])[0]);
  // overtime: Real's momentum axis names it P4 and puts it inside the axis (0.954 early in OT), but regulation is over — the next goal ends it
  const ot = { ...lv, game: { ...lv.game, period: 4, periodName: 'OT', awayTeamScore: 2, homeTeamScore: 2 }, flow: { ...d.flow, now: { xNow: 0.954 } } };
  const lo = sec(run(ot, 'nhl', ot.game, { flow: pool }), 'LATE GOALS & EMPTY NETS');
  check('late goals in overtime: no "goals still to come in regulation" line (the section itself stays)', !!lo && !/RIGHT NOW/.test(lo), (lo.match(/RIGHT NOW[^\n]*/) || [''])[0]);

  // 1.25 review: a game Real has no momentum feed for gets a timeline from its period scores (periodSummary, coarse) — each period's goals
  // spread evenly, so a lone 3rd-period goal always "comes" at 50.6'. Those minutes are made up: LATE GOALS leaves such games out of every
  // count (each side's, RIGHT NOW's, the league's). Six 2-1 games, period by period 1-0, 0-1, 1-0, used to read "last 10 minutes 6-0, last
  // 5 0-0 … ahead by one in 6"
  const coarse = k => S.periodSummary({ gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 1, homeTeamScore: 0 }] } },
    { id: 800 + k, awayTeamId: A, homeTeamId: 980 + k, awayTeamScore: 2, homeTeamScore: 1, status: 'final', isClosed: true, dateTime: days(1 + k) }, 'nhl');
  const cs = Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => [800 + k, coarse(k)]));
  check('(periodSummary builds these as coarse timelines with the 3rd period\'s goal spread into its middle)', Object.values(cs).every(x => x && x.coarse && x.tl[16].join() === '2,1'), cs[800]);
  const onlyC = { ...d, flow: { perTeam: { [A]: Object.keys(cs).map(Number), [H]: [] }, sums: cs, sched: {} }, extra: { pbp: {}, tags: {} } };
  const lc = sec(run(onlyC, 'nhl', game, { flow: Object.values(cs) }), 'LATE GOALS & EMPTY NETS');
  check('late goals: six games built from period scores give no "minute by minute" line (and no made-up "last 10 minutes 6-0")', !/ATA \(last \d+, minute by minute\)|last 10 minutes of regulation 6-0/.test(lc), lc.trim().split('\n').slice(1).join(' / '));
  // five of the ten minute-by-minute games above (g1–g5) and two coarse ones: the counts are the five's alone
  const mix = { ...d, flow: { perTeam: { [A]: [800, 801, 300, 301, 302, 303, 304] }, sums: { ...sums, 800: cs[800], 801: cs[801] }, sched: {} } };
  const lm = sec(run(mix, 'nhl', game, {}), 'LATE GOALS & EMPTY NETS');
  // g1–g5 after 50': 58 h; 59 a (and a 50 is not after 50); 56 a; 52 a; 57 a → last 10 4-1 (ATA 4), last 5: 58 h, 59 a, 56 a, 57 a → 3-1
  check('late goals: two coarse games beside five minute-by-minute ones — "last 5" and its counts from the five alone (last 10 4-1, last 5 3-1)', /ATA \(last 5, minute by minute\): [^\n]*last 10 minutes of regulation 4-1 in all, last 5 3-1/.test(lm), (lm.match(/ATA \(last[^\n]*/) || [''])[0]);
  // the league: twenty coarse games on file are no base rate; fifteen minute-by-minute ones beside ten coarse are fifteen
  const lp = sec(run(d, 'nhl', game, { flow: [...Object.values(cs), ...Object.values(cs), ...Object.values(cs), ...Object.values(cs)] }), 'LATE GOALS & EMPTY NETS');
  const lq = sec(run(d, 'nhl', game, { flow: [...pool.slice(0, 15), ...Object.values(cs), ...Object.values(cs).slice(0, 4)] }), 'LATE GOALS & EMPTY NETS');
  check('late goals: the league line counts only minute-by-minute games — none from 24 coarse ones, 15 from 15 beside 10 coarse', !/All NHL games on file/.test(lp) && /All NHL games on file \(15\)/.test(lq), [(lp.match(/All NHL[^\n]*/) || [''])[0], (lq.match(/All NHL[^\n]*/) || [''])[0].slice(0, 60)]);
  // live at 48': the same two coarse games add nothing to RIGHT NOW (five minute-by-minute games: still to come after 48' — g1 58; g2 50, 59; g3 56; g4 52; g5 57 = 6 in 5)
  const lvm = { ...mix, live: true, game: lv.game, flow: { ...mix.flow, now: { xNow: 0.8 } } };
  const lr = sec(run(lvm, 'nhl', lvm.game, {}), 'LATE GOALS & EMPTY NETS');
  check('late goals live: RIGHT NOW from the five minute-by-minute games only — 1.2 a game, none in 0 of 5', /RIGHT NOW \(48' played, 2-1\): goals still to come in regulation from this minute — ATA's games: 1\.2 more \(none in 0 of 5, 2\+ in 1\)/.test(lr), (lr.match(/RIGHT NOW[^\n]*/) || [''])[0]);
}

// ===================================================================== thin games never crash, never print
for (const sport of ['soccer', 'nhl']) {
  const game = { id: 1, sport, awayTeamId: A, homeTeamId: H, dateTime: NOW.toISOString() };
  let txt = null, err = null;
  try { txt = run({ game, live: true, teamIds: [A, H], teamData: [], deep: {}, stats: null, players: null, flow: null, extra: { pbp: {}, tags: {} } }, sport, game, {}); } catch (e) { err = e; }
  check(`${sport}: a game with nothing to read gives no section and no crash`, !err && txt === '', err ? String(err.stack).split('\n').slice(0, 2).join(' ') : txt.slice(0, 80));
  // a cached summary from before 1.25 (no st / sn / gl) is simply skipped
  try { txt = run({ game, live: false, teamIds: [A, H], teamData: [], deep: {}, flow: { perTeam: {}, sums: {} }, extra: { pbp: { 1: { a: A, h: 99, sc: [], tg: {}, x: { a: {}, h: {} } }, 2: { a: A, h: 98, sc: [], tg: {}, x: { a: {}, h: {} } } }, tags: {} } }, sport, game, {}); } catch (e) { err = e; }
  check(`${sport}: an old cached play-by-play summary (no score states) gives no section and no crash`, !err && txt === '', err ? String(err.stack).split('\n').slice(0, 2).join(' ') : txt.slice(0, 120));
}
for (const sport of ['nba', 'mlb', 'nfl']) {
  const L = []; S.stateReadings({ ...soccerD, game: { ...soccerD.game, sport } }, L, { tk, sport, solo: false, game: soccerD.game, pools: {} });
  check(`${sport}: none of these sections (soccer and hockey only)`, !L.length, L.join('').slice(0, 80));
}
check('other sports\' play-by-play summaries carry no score states, no stv; a sport without a version (PBP_V: baseball — basketball has one since 1.84.45) no pv, so its saved summaries are never read again', (() => { const v = S.pbpSummary({ game: { awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays: [{ sequence: 1, teamId: A, type: 'Single', period: 1, timeRemainingMinutes: 10, points: 0 }] }, 'mlb'), b = S.pbpSummary({ game: { awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays: [{ sequence: 1, teamId: A, type: 'FieldGoalMade', period: 1, timeRemainingMinutes: 10, points: 2 }] }, 'nba'); return v && !v.st && !v.stv && v.pv === undefined && b && !b.st && !b.stv && b.pv === 1 && !S.STATE_CK.nba; })());

// ===================================================================== the league pool of saved summaries (pbpPool)
{
  const store = S.store;
  store.flowidx = '[]'; // (Tampermonkey hands back the default for a value never stored; the stand-in store needs it said)
  const keep = id => ({ a: 1, h: 2, pv: 2 /* (1.84.45: soccer's pool takes its summaries of version 2 alone) */, st: { a: {}, h: {} }, sn: [], rf: [0, 0], id });
  for (let i = 0; i < 12; i++) S.cachePut(`pbp2:soccer:${5000 + i}`, keep(5000 + i));
  S.cachePut('pbp2:soccer:6000', { a: 1, h: 2, sc: [] }); // (saved before 1.25: no score states)
  S.cachePut('pbp2:nhl:7000', keep(7000));
  S.cachePut('pbp2:soccer:5003', keep(5003)); // (the same game saved again)
  const idx = S.cacheIndex().map(e => e[0]); // (1.28: the index is flowidx2 — [key, size] — written once a second; cacheIndex is what the tab sees, its puts not yet written included)
  check('cachePut: a key saved again moves to the end of the index, never listed twice', idx.filter(k => k === 'pbp2:soccer:5003').length === 1 && idx[idx.length - 1] === 'pbp2:soccer:5003', idx.slice(-3));
  const p = S.pbpPool('soccer', { 1: keep(1), 2: { a: 1 } });
  check('pbpPool: the saved soccer summaries with score states, plus the ones given — not hockey\'s, not one saved before 1.25', p.length === 13 && !p.some(v => v.id === 7000) && p.some(v => v.id === 1), p.map(v => v.id));
  check('pbpPool: only the most recent saved ones (the last 5 keys: 5009, 5010, 5011, 6000 — before 1.25 — and 5003 saved again)', S.pbpPool('soccer', null, 5).map(v => v.id).join() === '5009,5010,5011,5003', S.pbpPool('soccer', null, 5).map(v => v.id));
}

// ===================================================================== brief() builds them, each in its own try
{
  let txt = '', err = null;
  try { txt = S.brief({ ...soccerD, teamData: [null, soccerD.teamData[1], null, null, soccerD.teamData[4], null] }); } catch (e) { err = e; }
  check('brief() (soccer) builds the four sections', !err && ['XG & COMEBACKS', 'TRAILING-SIDE PRESSURE', 'PENALTIES & SET-PIECE TAKERS', 'KEEPERS VS EXPECTED'].every(n => txt.includes('\n# ' + n)), err ? String(err.stack).split('\n').slice(0, 3).join(' ') : txt.split('\n').filter(l => /^# /.test(l)).map(l => l.slice(2, 26)).join(' | '));
  try { txt = S.brief(nhlD); } catch (e) { err = e; }
  check('brief() (hockey) builds the three', !err && ['SHOT VOLUME & SCORE STATE', 'SPECIAL TEAMS MATCHUP', 'LATE GOALS & EMPTY NETS'].every(n => txt.includes('\n# ' + n)), err ? String(err.stack).split('\n').slice(0, 3).join(' ') : '');
  // one section that trips over an odd box is noted and the rest are kept
  const bad = { ...nhlD, deep: { ...nhlD.deep, 404: { ...nhlD.deep[404], gameBoxScore: { teamBoxScores: [{ teamId: A, get statValues() { throw new Error('odd box'); } }, nhlD.deep[404].gameBoxScore.teamBoxScores[1]] } } } };
  const L = []; let thrown = null;
  try { S.stateReadings(bad, L, { tk, sport: 'nhl', solo: false, game: nhlD.game, pools: {} }); } catch (e) { thrown = e; }
  const notes = Object.values(S.diag.items || {}).filter(it => /reading section crashed/i.test(it.kind)).map(it => it.detail);
  check('a section that crashes is noted by name and the others are kept', !thrown && notes.some(n => /^SHOT VOLUME & SCORE STATE: .*odd box/.test(n)) && /\n# LATE GOALS & EMPTY NETS/.test(L.join('\n')), { notes, sections: L.map(x => x.slice(1, 30)) });
  for (const k of Object.keys(S.diag.items || {})) if (/reading section crashed/i.test(S.diag.items[k].kind)) delete S.diag.items[k];
}

// ===================================================================== collect(): a summary saved before 1.25 is read once more (soccer, hockey), GET only
const realNow = Date.now;
let skew = 0; // (each request to the stand-in Real takes a quarter of a second of the clock, so the pacing between reads never piles up)
Date.now = () => realNow() + skew;
(async () => {
  for (const sport of ['soccer', 'nhl', 'mlb', 'nfl']) { // (1.26: football's summary version is 1 — a football summary saved before 1.26 is read once more too)
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
    let failFeed = false;
    const old = { a: A, h: 901, P: 2, S: {}, pl: {}, ended: true, sc: [], tg: {}, x: { a: {}, h: {} } };
    const feedOf = id => ({ game: { id, awayTeamId: A, homeTeamId: 901, status: 'final', isClosed: true }, plays: [{ id: 1, sequence: 1, teamId: A, type: 'Goal', period: 1, timeRemainingMinutes: sport === 'soccer' ? 20 : 10, timeRemainingSeconds: 0, points: 1, awayTeamScore: 1, homeTeamScore: 0, label: 'goal' }] });
    const fetch = async (url, init = {}) => {
      skew += 250;
      methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; asked.push(p + u.search);
      let body = {};
      if (p === `/games/1/sport/${sport}/light`) body = { game: { id: 1, sport, season: 2026, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H } };
      else if (p === `/teams/${A}/sport/${sport}/recentgames`) body = { games: [101, 102].map((id, k) => ({ id, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - (k + 1) * 864e5).toISOString(), awayTeamId: A, homeTeamId: 901, awayTeamScore: 1, homeTeamScore: 0 })) };
      else if (p === `/teams/${H}/sport/${sport}/recentgames`) body = { games: [{ id: 201, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - 864e5).toISOString(), awayTeamId: H, homeTeamId: 902, awayTeamScore: 0, homeTeamScore: 0 }] };
      else if (/^\/games\/\d+\/sport\/[a-z]+\/feed$/.test(p) && u.searchParams.get('view') === 'all') { if (failFeed) return { status: 503, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; body = feedOf(+p.split('/')[2]); }
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const R = load(['collect', 'wrappedFetch', 'cacheIndex'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    store[`pbp2:${sport}:101`] = JSON.stringify(old);                                           // saved before 1.25
    store[`pbp2:${sport}:102`] = JSON.stringify(sport === 'nfl' ? { ...old, pv: 2 } : { ...old, stv: 1, ...(sport === 'soccer' ? { pv: 2 } : {}), st: { a: {}, h: {} }, x: { a: {}, h: {} } }); // saved with the score states and the version now (1.84.45: football and soccer 2)
    store[`pbp2:${sport}:201`] = JSON.stringify(old);
    store.flowidx = JSON.stringify([`pbp2:${sport}:101`, `pbp2:${sport}:102`, `pbp2:${sport}:201`]);
    const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x)).map(x => +x.split('/')[2]).sort();
    failFeed = true;
    const d0 = await R.collect(1, sport, () => {});
    const n0 = feeds();
    const keptOld = (sport === 'nhl' ? d0?.extra?.pbp?.[101] && !d0.extra.pbp[101].stv && !d0.extra.pbp[101].pv : d0 && !d0.extra?.pbp?.[101]) /* (1.84.45: football's and soccer's old count was wrong: kept, in no reading) */ && JSON.parse(store[`pbp2:${sport}:101`]).stv === undefined && JSON.parse(store[`pbp2:${sport}:101`]).pv === undefined;
    asked.length = 0; failFeed = false;
    const d1 = await R.collect(1, sport, () => {});
    const n1 = feeds(), saved = JSON.parse(store[`pbp2:${sport}:101`]);
    asked.length = 0;
    await R.collect(1, sport, () => {});
    const n2 = feeds(), idx = R.cacheIndex().map(e => e[0]); // (1.28: the index as the tab sees it — flowidx2 with the 1.27 list taken in)
    if (sport === 'mlb') {
      check('mlb: a summary saved before 1.25 is used as it is — never read again', !n0.length && !n1.length && !n2.length && !!d1?.extra?.pbp?.[101], { n0, n1, n2 });
    } else if (sport === 'nfl') {
      check('nfl: the two summaries saved before 1.26 (no pv) are read once more — one feed GET each (101, 201), not 102 (saved with pv 2) — and saved with pv 2', n1.join() === '101,201' && saved.pv === 2 && d1?.extra?.pbp?.[101]?.pv === 2, { n1, pv: saved.pv });
      check('nfl: Real not answering keeps the old summary, in no reading (1.84.45: its yards were counted wrong), and tries again next time', n0.join() === '101,201' && !!keptOld, { n0, keptOld: !!keptOld });
      check('nfl: the next reading asks for none of them again (saved once, listed once)', !n2.length && idx.filter(k => k === `pbp2:${sport}:101`).length === 1, { n2, idx });
    } else {
      check(`${sport}: the two summaries saved before 1.25 are read once more (games 101, 201 — not 102, saved with them)`, n1.join() === '101,201' && saved.stv === 1 && !!saved.st && !!d1?.extra?.pbp?.[101]?.st, { n1, stv: saved.stv });
      check(`${sport}: Real not answering keeps the old summary${sport === 'nhl' ? ' for the reading' : ', in no reading (1.84.45: its count was wrong),'} and tries again next time`, n0.join() === '101,201' && !!keptOld, { n0, keptOld: !!keptOld });
      check(`${sport}: the next reading asks for none of them again (saved once, listed once)`, !n2.length && idx.filter(k => k === `pbp2:${sport}:101`).length === 1, { n2, idx });
    }
    check(`${sport}: GET only`, methods.size === 1 && methods.has('GET'), [...methods]);
  }
  // (1.26 review) football: the one-time re-read must never put a thinner summary in place of a full one — a feed of Real's top plays only
  // (what a signed-out read may get) keeps the saved summary (130 plays). 1.27: and marks it thin — the next reading the same day doesn't ask
  // again (it did on every reading: up to 12 GETs a reading), a day later it asks once more, and after a second thin answer never again
  {
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set(), sport = 'nfl';
    const full = { a: A, h: 901, P: 4, S: { a: { c: {}, pts: [7, 7, 0, 7], v: { Rush: [70, 0], PassCompleted: [60, 0] } }, h: { c: {}, pts: [0, 3, 7, 7], v: { Rush: [55, 0], PassCompleted: [50, 0] } } }, pl: {}, ended: true, sc: [], tg: {}, x: { a: {}, h: {} } };
    const thin = id => ({ game: { id, awayTeamId: A, homeTeamId: 901, status: 'final', isClosed: true }, plays: [1, 2, 3, 4].map(k => ({ id: k, sequence: k, teamId: k % 2 ? A : 901, type: 'PassCompleted', period: k, timeRemainingMinutes: 5, timeRemainingSeconds: 0, points: 7, label: 'touchdown' })) });
    const fetch = async (url, init = {}) => {
      skew += 250; methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; asked.push(p + u.search);
      let body = {};
      if (p === `/games/1/sport/${sport}/light`) body = { game: { id: 1, sport, season: 2026, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H } };
      else if (p === `/teams/${A}/sport/${sport}/recentgames`) body = { games: [{ id: 101, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - 864e5).toISOString(), awayTeamId: A, homeTeamId: 901, awayTeamScore: 21, homeTeamScore: 17 }] };
      else if (/^\/games\/\d+\/sport\/[a-z]+\/feed$/.test(p) && u.searchParams.get('view') === 'all') body = thin(+p.split('/')[2]);
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const R = load(['collect', 'wrappedFetch', 'diag'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    store[`pbp2:${sport}:101`] = JSON.stringify(full); store.flowidx = JSON.stringify([`pbp2:${sport}:101`]);
    const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x) && /\/games\/101\//.test(x)).length;
    const d1 = await R.collect(1, sport, () => {}), n1 = feeds(), kept = JSON.parse(store[`pbp2:${sport}:101`]);
    asked.length = 0; const d2 = await R.collect(1, sport, () => {}); const n2 = feeds();
    check('nfl: a re-read of a full saved summary (235 plays) that comes back with Real\'s top plays only (4) keeps the saved one in storage — no pv (it lacks the newer fields), marked thin once (1.27) —, in no reading (1.84.45)',
      n1 === 1 && kept.pv === undefined && kept.thin === 1 && kept.thinAt > 0 && kept.S.a.v.Rush[0] === 70 && d1 && !d1.extra?.pbp?.[101], { n1, pv: kept.pv, thin: kept.thin, used: d1?.extra?.pbp?.[101]?.S?.a?.v });
    check('…(1.27) the next reading the same day asks for none of it again (it did on every reading); the problem log says so once', n2 === 0 && d2 && !d2.extra?.pbp?.[101] && Object.values(R.diag.items || {}).filter(it => /re-read was thinner than the one saved/.test(it.kind) && /nfl game 101: 4 plays against 235/.test(it.detail)).length === 1, { n2, kinds: Object.values(R.diag.items || {}).map(it => it.kind) });
    const dayLater = () => { const c = JSON.parse(store[`pbp2:${sport}:101`]); c.thinAt -= 864e5 + 60000; store[`pbp2:${sport}:101`] = JSON.stringify(c); };
    dayLater(); asked.length = 0; await R.collect(1, sport, () => {}); const n3 = feeds(), kept3 = JSON.parse(store[`pbp2:${sport}:101`]);
    check('…a day later it is asked for once more (one GET) — still thin: kept, marked a second time, still no pv', n3 === 1 && kept3.thin === 2 && kept3.pv === undefined && kept3.S.a.v.Rush[0] === 70, { n3, thin: kept3.thin });
    dayLater(); asked.length = 0; const d4 = await R.collect(1, sport, () => {}); const n4 = feeds();
    asked.length = 0; await R.collect(1, sport, () => {}); const n5 = feeds();
    check('…after two thin answers it is kept for good: no GET a day later, nor after', n4 === 0 && n5 === 0 && d4 && !d4.extra?.pbp?.[101], { n4, n5 });
    check('nfl (thin re-read): GET only', methods.size === 1 && methods.has('GET'), [...methods]);
  }
  // run(): with the score, box, plays and flow read again before Claude reads, a soccer / hockey game's all-plays feed is read once more too
  // (one GET), so tonight's score-state lines start from now; when that read fails, the summary gathered earlier is behind the score and
  // the TONIGHT lines are left out — every one of them, playReadings' too (SHOTS IN DETAIL's "TONIGHT so far"). Real answers each read a
  // little later here, so the reads that overlap show: the refresh's five go through the pool, never more than 2 at once (1.25 review).
  for (const failRefresh of [false, true]) {
    const st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } }, methods2 = new Set();
    let lights = 0, feedsAll = 0, firstBrief = '', inflight = 0, maxAll = 0;
    const order = [];
    const teams = { awayTeam: { id: A, key: 'ATA', name: 'Atalanta' }, homeTeam: { id: H, key: 'LEC', name: 'Lecce' } };
    const g0 = { id: 7, sport: 'soccer', season: 2026, status: 'inprogress', period: 2, periodName: '2nd Half', timeRemainingMinutes: 55, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 0, homeTeamScore: 1, dateTime: new Date(Date.now() - 65 * 60000).toISOString(), ...teams };
    const g1 = { ...g0, timeRemainingMinutes: 60, awayTeamScore: 1 };
    let sq = 0;
    const pp = (team, type, min, sc, xg) => ({ id: ++sq, sequence: sq, teamId: team, type, period: min <= 45 ? 1 : 2, timeRemainingMinutes: min, timeRemainingSeconds: 0, points: type === 'Goal' ? 1 : 0, label: 'shot', tags: [], awayTeamScore: sc[0], homeTeamScore: sc[1], additionalInfo: { expectedValues: [{ value: String(xg), statType: 23 }] } });
    const early = [pp(H, 'Goal', 12, [0, 1], 0.2), pp(A, 'ShotOnGoal', 30, [0, 1], 0.7), pp(A, 'ShotOffTarget', 50, [0, 1], 0.1)], later = [...early, pp(A, 'Goal', 59, [1, 1], 0.5)];
    const f = async (url, init = {}) => {
      methods2.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; let body = {};
      inflight++; maxAll = Math.max(maxAll, inflight); order.push({ p: p.replace('/games/7/sport/soccer', '') + (u.searchParams.get('view') ? `?view=${u.searchParams.get('view')}` : ''), n: inflight });
      try {
        await new Promise(r => setTimeout(r, 12)); // (Real takes a moment to answer)
        if (p === '/games/7/sport/soccer/light') { lights++; body = { game: lights >= 3 ? g1 : g0 }; }
        else if (p === '/games/7/sport/soccer/stats') body = { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } };
        else if (p === '/games/7/sport/soccer/feed' && u.searchParams.get('view') === 'all') { feedsAll++; if (feedsAll >= 2 && failRefresh) return { status: 503, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; body = { game: feedsAll >= 2 ? g1 : g0, plays: (feedsAll >= 2 ? later : early).slice().reverse() }; }
        else if (/\/players$/.test(p)) { skew += 20000; body = { players: [] }; } // (collect only: the gathering "takes" 20 s)
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
      } finally { inflight--; }
    };
    const read = { summary: 's', winner: { team: 'x', win_probability: 60, projected_score: '1-1' }, projected_points: { away: 1, home: 2 }, team_picks: [], player_props: [], player_projections: [], key_factors: [], risks: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
    const R = load(['run', 'cur', 'wrappedFetch'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { if (!firstBrief) firstBrief = JSON.parse(JSON.stringify(body.messages)).map(m => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content))).join('\n'); return read; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(R.cur, { key: 'soccer:7', gameId: 7, sport: 'soccer', watch: { id: 7, sport: 'soccer' }, preds: { pre: null, live: null, half: null, live2: null } });
    await R.run(true);
    const tl = (firstBrief.match(/TONIGHT[^\n]*/g) || []);
    if (!failRefresh) check('run(): a soccer reading reads the all-plays feed once more with the score (2 in all) — its TONIGHT lines start from 1-1, not the 0-1 it was gathered at (SHOTS IN DETAIL\'s too: 3 shots, xG 1.30); GET only',
      feedsAll === 2 && tl.some(x => /^TONIGHT so far \(59\.0'\): .+ 1-1 .+, xG 1\.30-0\.20/.test(x)) && tl.some(x => /^TONIGHT — .+ is level \(1-1\)/.test(x)) && !tl.some(x => /^TONIGHT (so far \(|— ).*0-1/.test(x))
        && tl.some(x => /^TONIGHT so far — .*3\.0 shots, 2\.0 on target, xG 1\.30/.test(x)) && methods2.size === 1 && methods2.has('GET'), { feedsAll, lights, tl });
    else check('run(): …when that read fails, the summary gathered at 0-1 is behind the 1-1 the reading starts from — no TONIGHT line from it at all (the score-state ones nor SHOTS IN DETAIL\'s)', feedsAll === 2 && !!firstBrief && /# LIVE NOW[^\n]*\n?[^#]*1 - 1|1-1/.test(firstBrief) && !tl.some(x => /^TONIGHT so far|^TONIGHT — /.test(x)) && methods2.size === 1, { feedsAll, tl });
    const refresh = order.filter(x => /^\/(light|stats|plays|momentum|feed\?view=all)$/.test(x.p)).slice(-5); // (the last five game reads: the refresh's)
    check(`run()${failRefresh ? ' (the feed failing)' : ''}: the refresh's five reads (light, stats, plays, momentum, the all-plays feed) go through the pool — never more than 2 at once, nor anywhere in the reading`,
      refresh.map(x => x.p).join() === '/light,/stats,/plays,/momentum,/feed?view=all' && refresh.every(x => x.n <= 2) && refresh.some(x => x.n === 2) && maxAll <= 2, { refresh, maxAll });
  }

  // each new section runs in its own try (a crash is noted, never thrown) — none of the games above may have left such a note
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed|Play-by-play detail could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
  check('no section crashed and no play-by-play detail went unread on any game in this file', !crashed.length, crashed);
  Date.now = realNow;
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
