// The readings added in 1.19 (moreReadings + playReadings): each section is built from data the script already reads, and each
// must say the right thing. The games below are made up but shaped like Real's responses (field names from real ones): team boxes
// with line-ups, benches and substitution minutes, scorers' minutes, game details, season feeds, play-by-play summaries.
// 1.25 adds basketball's and football's HALVES & LEAD SWINGS, MINUTES BY GAME SCRIPT, THREE-POINT VARIANCE & FREE THROWS, STEALS & ASSISTS
// SPREAD, TARGET & CARRY SHARE and SCORING BURSTS (their numbers worked out by hand), on timelines shaped like flowSummary's.
const { load, check, done } = require('./_script');
const S = load(['moreReadings', 'playReadings', 'pbpSummary', 'tennisSummary', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (id, name, position) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), ...(position ? { position } : {}) });
const run = (d, sport, game, solo = false) => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport, solo, game }); S.playReadings(d, L, { tk, sport, solo, game }); return L.join('\n'); };
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/undefined|NaN|\[object|Infinity/.test(txt);

// ======================================================= soccer
{
  const game = { id: 1, sport: 'soccer', season: 2026, seasonType: 'regularseason', status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, conference: 'SERA', context: 'Agg 2-1', channel: 'Paramount+' };
  const XI = t => Array.from({ length: 11 }, (_, k) => pl(t * 100 + k + 1, `${tk(t)} Starter${k + 1}`)), BENCH = t => Array.from({ length: 5 }, (_, k) => pl(t * 100 + 50 + k, `${tk(t)} Sub${k + 1}`));
  const metas = [], deep = {};
  // six matches each: the same eleven every time, in a 4-2-3-1 (once a 3-5-2); two changes a match at 60' and 75'; goals at set minutes
  const mk = (id, tid, home, us, them, ago, conf, o = {}) => {
    const opp = 900 + id, xi = XI(tid), bench = BENCH(tid).map((p, k) => (k < 2 ? { ...p, subOnMinute: k === 0 ? "60'" : "75'" } : p));
    const lineup = Object.fromEntries(xi.map((p, k) => [String(k + 1), p]));
    const me = { teamId: tid, statValues: sv({ pos: 55, goal: us, xG: (us * 0.8 + 0.3).toFixed(2), sot: 5, chance: 13, yellow: o.yellow ?? 2, red: o.red ?? 0, tkl: 16, cor: 6 }), lineup, formationUsed: o.form || '4231', bench, subMinutes: { [xi[9].id]: { subOffMinute: "60'" }, [xi[10].id]: { subOffMinute: "75'" }, [bench[0].id]: { subOnMinute: "60'" }, [bench[1].id]: { subOnMinute: "75'" } } };
    const op = { teamId: opp, statValues: sv({ pos: 45, goal: them, xG: (them * 0.9 + 0.2).toFixed(2), sot: 3, chance: 9, yellow: 3, red: 0, tkl: 18, cor: 4 }), lineup: {}, bench: [] };
    const mins = (n, base) => Array.from({ length: n }, (_, k) => ({ name: 'X', minutes: [`${base[k % base.length]}'`] }));
    deep[id] = { gameBoxScore: { teamBoxScores: home ? [op, me] : [me, op], periods: [] }, playerBoxScores: [], metadata: { details: [{ label: 'Stadio' }], stageName: 'Regular Season', scorers: { goals: { [home ? 'home' : 'away']: mins(us, o.mine || [12, 80, 85]), [home ? 'away' : 'home']: mins(them, o.theirs || [30, 50]) }, redCards: { away: [], home: [] } } } };
    metas.push({ id, sport: 'soccer', season: 2026, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, conference: conf });
  };
  // ATA: W2-0 W3-1 D1-1 L0-1 W2-1 W1-0 (newest first by days ago)
  [[2, 0, 4, 'UEL'], [3, 1, 8, 'SERA'], [1, 1, 12, 'SERA'], [0, 1, 17, 'UEL'], [2, 1, 22, 'SERA'], [1, 0, 27, 'SERA']].forEach(([us, them, ago, conf], k) => mk(100 + k, A, k % 2 === 0, us, them, ago, conf, k === 5 ? { form: '352' } : {}));
  [[0, 0, 6, 'SERA'], [1, 2, 13, 'SERA'], [0, 3, 20, 'SERA'], [1, 1, 27, 'SERA'], [2, 2, 34, 'SERA'], [0, 1, 41, 'SERA']].forEach(([us, them, ago, conf], k) => mk(200 + k, H, k % 2 === 1, us, them, ago, conf, k === 1 ? { red: 1, yellow: 4 } : {}));
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const sched = t => of(t).map(m => { const home = m.homeTeamId === t, us = home ? m.homeTeamScore : m.awayTeamScore, them = home ? m.awayTeamScore : m.homeTeamScore; return { g: m.id, s: 2026, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'D', v: home ? 'vs' : '@' }; });
  // tonight: ATA's eleven is posted without its usual number 10 (he is on the bench) and in a new shape; LEC's is not posted yet
  const xiA = XI(A), tonightA = [...xiA.slice(0, 9), xiA[10], BENCH(A)[4]];
  const stats = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: Object.fromEntries(tonightA.map((p, k) => [String(k + 1), p])), formationUsed: '433', bench: [xiA[9], ...BENCH(A).slice(0, 4)], statValues: [] }, { teamId: H, lineup: {}, bench: [], statValues: [] }] },
    metadata: { details: [{ label: 'Stadio Via del Mare' }, { label: 'Regular Season' }, { label: 'Main Official - Marco Di Bello' }, { label: '12C, light rain' }], stageName: 'Regular Season', scorers: { goals: { away: [], home: [] } } } };
  const next = { id: 999, dateTime: new Date(+NOW + 3 * 864e5).toISOString(), status: 'scheduled', homeTeamId: 950, awayTeamId: A, conference: 'UEL' };
  // play by play of two ATA matches: goals tagged as corner kicks; shots with xG
  const shot = (team, type, min, xg, o = {}) => ({ id: Math.random(), sequence: min, teamId: team, type, period: min < 45 ? 1 : 2, timeRemainingMinutes: min, timeRemainingSeconds: 0, points: type === 'Goal' ? 1 : 0, distance: o.dist ?? 14, label: o.label || 'shot', tags: o.tags || [], additionalInfo: { numPasses: o.passes ?? 4, expectedValues: [{ value: String(xg), statType: 23 }] } });
  const feed = opp => ({ game: { awayTeamId: A, homeTeamId: opp, status: 'final', isClosed: true }, plays: [shot(A, 'Goal', 12, 0.3, { tags: [9060, 9010] }), shot(A, 'ShotOnGoal', 40, 0.1), shot(A, 'Goal', 80, 0.5, { tags: [9060] }), shot(A, 'ShotOffTarget', 85, 0.05, { dist: 25 }), shot(opp, 'ShotOnGoal', 30, 0.2), shot(opp, 'Goal', 50, 0.15, { tags: [9070] }),
    { id: 1, sequence: 39, teamId: A, type: 'Card', period: 1, timeRemainingMinutes: 39, label: 'Yellow card', tags: [] }] });
  const pbp = { 100: S.pbpSummary(feed(900), 'soccer'), 101: S.pbpSummary(feed(901), 'soccer') };
  // player cards (age, size, foot) and season numbers split by competition, as Real's player and team feeds carry them
  const key = [{ ...xiA[9], teamId: A, position: 'F', birthDate: '1999-03-10', height: 73, weight: 172, additionalInfo: { foot: 'right', details: ['Right footed'] } }, { ...xiA[0], teamId: A, position: 'G', birthDate: '1993-04-04', height: 76, weight: 183, additionalInfo: { foot: 'left' } }];
  const comp = (conference, games, goal, rank) => ({ conference, statsInfo: { conference, games, total: 20, stats: { Offense: [{ label: 'goal', value: goal, rank }, { label: 'xG', value: '20.86', rank: 7 }, { label: 'cor', value: 32, display: '32', rank: 20 }], Defense: [{ label: 'ga', value: '14', rank: 4 }] } } });
  const pcomp = (conference, g, goal) => ({ conference, statsInfo: { stats: [{ label: 'g', value: g }, { label: 'goal', value: goal }, { label: 'sot', value: g * 2 }] } });
  const d = { game, live: false, stats, players: { players: [{ ...xiA[9], teamId: A, injuryStatus: 'Active' }] }, teamIds: [A, H], deep, key, feeds: [{ playerBoxScores: [], statsInfoByConference: [pcomp('SERA', 12, 7), pcomp('UEL', 4, 0)] }, { playerBoxScores: [] }],
    teamData: [null, { games: of(A) }, null, null, { games: of(H) }, null], teamFeeds: [{ games: [...of(A), next], statsInfoByConference: [comp('SERA', 12, 28, 4), comp('UEL', 5, 9, 11)] }, { games: of(H) }],
    flow: { sched: { [A]: sched(A), [H]: sched(H) }, perTeam: {}, sums: {} }, extra: { pbp, tags: { 9060: ['cornerkick', 'Corner kick', 5000], 9010: ['rightfooted', 'Right-footed', 90000], 9070: ['penalty', 'Penalty', 800] } } };
  const txt = run(d, 'soccer', game);
  check('soccer: nothing undefined / NaN anywhere', clean(txt));
  const wx = sec(txt, 'WEATHER, VENUE & OFFICIALS');
  check('soccer: the weather, the referee and the ground each land on their own line', /Weather[^\n]*12C, light rain/.test(wx) && /Officials: Main Official - Marco Di Bello/.test(wx) && /Venue[^\n]*Stadio Via del Mare/.test(wx), wx.trim().split('\n').slice(1).join(' / '));
  const rp = sec(txt, 'RESULTS PROFILE');
  check('soccer results profile: ATA 6 games (W2 D1 L0 at home), both teams scored in 3 of 6, 2 clean sheets, 1 failure to score', /ATA: 6 games[^\n]*at home 1\.7-0\.7 \(W2 D1 L0\)/.test(rp) && /both teams scored 50%/.test(rp) && /clean sheets 33%/.test(rp) && /failed to score 17%/.test(rp) && /draws 17%/.test(rp), (rp.match(/ATA: [^\n]*/) || [''])[0].slice(0, 330));
  check('soccer results profile: LEC over 2.5 in 3 of 6, goalless once', /LEC: 6 games[^\n]*over 1\.5 \/ 2\.5 \/ 3\.5 goals 67% \/ 50% \/ 17%[^\n]*0-0 17%/.test(rp), (rp.match(/LEC: [^\n]*/) || [''])[0].slice(-150));
  const tr = sec(txt, 'TRAVEL & SCHEDULE SQUEEZE');
  check('soccer congestion: ATA played 4 days ago in Europe, plays again in 3 days (rotation flagged), two competitions', /ATA:[^\n]*last played 4 day\(s\) ago[^\n]*\(UEL\)[^\n]*next in 3 day\(s\) away \(UEL\)[^\n]*quick turnaround[^\n]*2 competitions \(SERA, UEL\)|ATA:[^\n]*2 competitions \(UEL, SERA\)/.test(tr), (tr.match(/ATA: [^\n]*/) || [''])[0]);
  const lu = sec(txt, 'LINE-UPS, FORMATION & BENCH');
  check('soccer line-up: the confirmed eleven in a 4-3-3, each man with his recent starts', /ATA — CONFIRMED XI \(4-3-3\): ATA Starter1 6\/6/.test(lu), (lu.match(/ATA — CONFIRMED[^\n]*/) || [''])[0].slice(0, 120));
  check('soccer line-up: the regular who is missing is named, and why (on the bench)', /usual starters NOT starting: ATA Starter10 \(6\/6 starts — on the bench\)/.test(lu), (lu.match(/usual starters NOT[^\n]*/) || [''])[0]);
  check('soccer line-up: the man starting who rarely does is named; the new shape is called a change', /starting tonight but rarely lately: ATA Sub5 \(0\/6\)/.test(lu) && /formations lately: 4-2-3-1 ×5, 3-5-2 ×1 — tonight's is a change of shape/.test(lu), (lu.match(/formations lately[^\n]*/) || [''])[0]);
  check('soccer line-up: LEC\'s is not posted, so its usual eleven is listed instead', /LEC — line-up not posted yet\. Usual eleven \(starts in the last 6\): LEC Starter1 6/.test(lu));
  const sb = sec(txt, 'SUBSTITUTIONS');
  check('soccer substitutions: 2 a match, first around 60\', who comes off and on', /ATA \(last 6\): 2\.0 subs a match, first one around 60' \(earliest 60'\), 1\.0 made by the hour · usually come off: ATA Starter10 ×6 \(~60'\), ATA Starter11 ×6 \(~75'\) · usually come on: ATA Sub1 ×6 \(~60'\), ATA Sub2 ×6 \(~75'\)/.test(sb), (sb.match(/ATA \(last[^\n]*/) || [''])[0].slice(0, 260));
  const gw = sec(txt, 'GOALS: WHEN THEY COME');
  // ATA scored 9: goal k of a match comes at 12', 80', 85' → by match 2,3,1,0,2,1 goals
  check('soccer goal timing: ATA\'s 9 goals — 5 in the first quarter-hour, 4 from the 76th minute; first halves 5, second 4', /ATA \(last 6\): scored 9, conceded 4 · by quarter-hour 1-15' 5–0, 16-30' 0–4,[^\n]*76-90\+' 4–0 \(for–against\) · first halves 5–4, second halves 4–0 · from the 76th minute on 4–0/.test(gw), (gw.match(/ATA \(last 6[^\n]*/) || [''])[0]);
  check('soccer goal timing: who scored first, and what happened then', /first goal of the match: ATA got it in 5\/6 \(won 4 of those\), conceded it in 1\/6 \(still won 0, drew 0\), 0 goalless · its own first goal comes around 12'/.test(gw), (gw.match(/first goal of the match: ATA[^\n]*/) || [''])[0]);
  check('soccer goal timing: a goalless match is counted as goalless (LEC 0-0)', /LEC got it in \d\/6[^\n]*1 goalless/.test(gw), (gw.match(/first goal of the match: LEC[^\n]*/) || [''])[0]);
  const dc = sec(txt, 'DISCIPLINE');
  check('soccer discipline: yellows for and against, reds, cards per match, tonight\'s referee', /Tonight's referee: Marco Di Bello/.test(dc) && /ATA \(last 6\): 2\.0 yellows a match[^\n]*opponents 3\.0 · reds 0 for, 0 against · cards in its matches, both sides: 5\.0 \(4\+ in 6\/6, 6\+ in 0\/6\)/.test(dc) && /LEC \(last 6\): 2\.3 yellows[^\n]*reds 1 for/.test(dc), (dc.match(/ATA \(last 6[^\n]*/) || [''])[0]);
  const cp = sec(txt, 'COMPETITION');
  check('soccer competition: the two-legged tie is spelled out, and ATA\'s record is split league / Europe', /This match: SERA · Regular Season · Agg 2-1 — a two-legged tie/.test(cp) && /ATA by competition[^\n]*UEL W1 D0 L1, goals 2-1[^\n]*SERA W3 D1 L0, goals 7-3/.test(cp), cp.trim().split('\n').slice(1).join(' / '));
  check('soccer competition: each side\'s season numbers split by competition, with its rank in each', /ATA season numbers by competition \(rank within that competition in brackets\): SERA \(12 matches, 20 teams\): goal 28 \(#4\), xG 20\.86 \(#7\), cor 32 \(#20\), ga 14 \(#4\) \| UEL \(5 matches, 20 teams\): goal 9 \(#11\)/.test(cp), (cp.match(/ATA season numbers[^\n]*/) || [''])[0].slice(0, 200));
  check('soccer competition: a player\'s numbers by competition (7 league goals, none in Europe)', /Players by competition[^\n]*\n {2}ATA Starter10 \(ATA\): SERA — g 12, goal 7, sot 24 \| UEL — g 4, goal 0, sot 8/.test(cp), (cp.match(/ {2}ATA Starter10[^\n]*/) || [''])[0]);
  const pf = sec(txt, 'PLAYER PROFILES');
  check('player profiles: age, height, weight and stronger foot from Real\'s player cards', /ATA Starter10 \(ATA F\): age 27 · 6'1" · 172 lb · Right footed/.test(pf) && /ATA Starter1 \(ATA G\): age 33 · 6'4" · 183 lb · left-footed/.test(pf), pf.trim().split('\n').slice(1).join(' / '));
  const st = sec(txt, 'STAKES & SETTING');
  check('soccer setting: the channel is listed; no play-off or pre-season claims in a league game', /\nThis game: on Paramount\+$/.test(st.trimEnd()) && st.trim().split('\n').length === 2, st.trim().split('\n').slice(1).join(' / '));
  const sh = sec(txt, 'SHOTS IN DETAIL');
  check('soccer shots: 4 a match, 3 on target, xG 0.95 a match, 2 big chances, 75% from inside 18 yards', /ATA — last 2 matches, every shot:\n {2}takes: 4\.0 shots a match, 3\.0 on target, xG 0\.95 \(\.23[78] a shot\), 2\.0 big chances \(xG 0\.3\+\), 75% from 18 yards or closer/.test(sh), (sh.match(/takes: [^\n]*/) || [''])[0].slice(0, 200));
  check('soccer shots: what ATA allows, and its cards by minute', /allows: 2\.0 shots a match, 2\.0 on target, xG 0\.35/.test(sh) && /cards: 1\.0 a match \(opponents 0\.0\), 100% of its own before half-time/.test(sh), (sh.match(/cards: [^\n]*/) || [''])[0].slice(0, 160));
  const hs = sec(txt, 'HOW THE SCORES CAME');
  check('soccer set pieces: ATA\'s 4 goals — corner kick 4; 2 conceded from penalties; set-piece count 4 of 4', /ATA \(2 games played by play\): its 4 scores — corner kick 4, right-footed 2/.test(hs) && /the 2 it conceded — penalty 2/.test(hs) && /set pieces and penalties[^\n]*: 4 of its 4, 2 of the 2 conceded/.test(hs), hs.trim().split('\n').slice(1).join(' / ').slice(0, 300));
  { // Real tags where a shot went in too (#bottomcorner): that's an open-play finish, not a corner kick
    const feedB = opp => { const f = feed(opp); f.plays[2] = { ...f.plays[2], tags: [9410] }; return f; };
    const hb = sec(run({ ...d, extra: { ...d.extra, pbp: { 100: S.pbpSummary(feedB(900), 'soccer'), 101: S.pbpSummary(feedB(901), 'soccer') }, tags: { ...d.extra.tags, 9410: ['bottomcorner', 'Bottom-corner', 1200] } } }, 'soccer', game), 'HOW THE SCORES CAME');
    check('soccer set pieces: a #bottomcorner goal (where an open-play shot went in) is no set piece — 2 of its 4', /its 4 scores — [^\n]*bottom-corner 2/.test(hb) && /set pieces and penalties[^\n]*: 2 of its 4, 2 of the 2 conceded/.test(hb), hb.trim().split('\n').slice(1).join(' / ').slice(0, 300)); }
  const tg = sec(txt, "REAL'S PLAY TAGS");
  check('soccer tags: Real\'s own labels with how often those plays scored', /ATA per game over its last 2[^\n]*Corner kick 2\.0 \(100% scored\) \[opp 0\.0\]/.test(tg), (tg.match(/ATA per game[^\n]*/) || [''])[0].slice(0, 220));
  // live: tonight's changes show up, and the shots so far
  const liveStats = JSON.parse(JSON.stringify(stats)); liveStats.gameBoxScore.teamBoxScores[0].bench[0].subOnMinute = "58'";
  // (the live game stands where tonight's feed summary does — 2-1, its regulation score rf: a summary behind the score says nothing, below)
  const dl = { ...d, live: true, stats: liveStats, game: { ...game, status: 'inprogress', period: 2, awayTeamScore: 2, homeTeamScore: 1 }, extra: { ...d.extra, pbpNow: { ...S.pbpSummary(feed(H), 'soccer'), a: A, h: H } } };
  const lt = run(dl, 'soccer', dl.game);
  check('soccer live: tonight\'s substitution is listed', /TONIGHT so far: ATA Starter10 on 58'/.test(sec(lt, 'SUBSTITUTIONS')), (sec(lt, 'SUBSTITUTIONS').match(/TONIGHT[^\n·]*/) || [''])[0]);
  check('soccer live: tonight\'s shots and xG for each side, without "a match"', /TONIGHT so far — ATA: 4\.0 shots, 3\.0 on target, xG 0\.95/.test(sec(lt, 'SHOTS IN DETAIL')) && /TONIGHT so far — LEC: 2\.0 shots/.test(sec(lt, 'SHOTS IN DETAIL')) && clean(lt));
  // 1.25 review: a goal since tonight's feed was read (2-2 now, the summary still 2-1) leaves the summary behind LIVE NOW — no TONIGHT line
  // from it in SHOTS IN DETAIL, nor anywhere else; soccer's extra time the same (a goal in it is not in the regulation score rf)
  for (const [what, g2] of [['a goal since', { ...dl.game, homeTeamScore: 2 }], ['extra time', { ...dl.game, period: 3, awayTeamScore: 3 }]]) {
    const ls = run({ ...dl, game: g2 }, 'soccer', g2);
    check(`soccer live, ${what}: tonight's feed summary is behind the score — no TONIGHT line from it (SHOTS IN DETAIL, play tags), the substitution still listed`, !/TONIGHT so far — /.test(ls) && !/TONIGHT[^\n]*xG 0\.95/.test(ls) && /TONIGHT so far: ATA Starter10 on 58'/.test(sec(ls, 'SUBSTITUTIONS')) && clean(ls), (ls.match(/TONIGHT[^\n]*/g) || []).map(x => x.slice(0, 80)));
  }
}

// ======================================================= basketball
{
  const game = { id: 1, sport: 'nba', season: 2027, seasonType: 'postseason', seriesLeader: 'LEC', seriesWins: 3, seriesLosses: 2, seriesTotalGames: 7, status: 'inprogress', period: 3, dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const metas = [], deep = {}, roster = t => ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'].map((n, k) => pl(t * 100 + k, `${tk(t)} ${n}`));
  const box = (t, k) => roster(t).map((p, i) => ({ playerId: p.id, teamId: t, player: p, started: i < 5 ? 1 : 0, minutes: i < 5 ? 34 - i : 14 - (i - 5) * 3, didNotPlay: false, statValues: sv({ min: i < 5 ? 34 - i : 14 - (i - 5) * 3, pts: i < 5 ? 20 - i * 2 : 8 - (i - 5) * 2, pf: 2 }) }));
  const mk = (id, tid, home, us, them, ago, threes) => {
    const opp = 900 + id, tb = (t, pts, m3) => ({ teamId: t, statValues: [{ label: 'fg', value: `40/88` }, { label: '3fg', value: `${m3}/36` }, { label: 'fts', value: '18/24' }, { label: 'pf', value: 20 }, { label: 'pip', value: 48 }, { label: 'fbp', value: 14 }, { label: 'scp', value: 12 }, { label: 'pot', value: 17 }] });
    deep[id] = { gameBoxScore: { teamBoxScores: home ? [tb(opp, them, 11), tb(tid, us, threes)] : [tb(tid, us, threes), tb(opp, them, 11)], periods: [] }, playerBoxScores: box(tid, id), metadata: {} };
    metas.push({ id, sport: 'nba', season: 2027, seasonType: id % 100 === 3 ? 'preseason' : 'regularseason', status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us });
  };
  [[112, 104, 1, 9], [99, 110, 3, 18], [120, 118, 5, 12], [105, 101, 8, 15]].forEach(([us, them, ago, m3], k) => mk(100 + k, A, k % 2 === 0, us, them, ago, m3));
  [[108, 100, 2, 13], [101, 97, 4, 13], [95, 111, 6, 13], [118, 109, 9, 13]].forEach(([us, them, ago, m3], k) => mk(200 + k, H, true, us, them, ago, m3));
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  // tonight: ATA starts without its usual fourth starter; two players are in foul trouble, one has fouled out
  const tonight = [...box(A, 0).map((b, i) => ({ ...b, started: i < 3 || i === 4 || i === 5 ? 1 : 0, statValues: sv({ min: b.minutes, pts: 10, pf: i === 0 ? 6 : i === 1 ? 5 : i === 2 ? 4 : 1 }) })), ...box(H, 0)];
  // minutes watch: ATA One's last 14 — back two games ago after missing three, on 22 and 24 minutes against a usual 34
  const log = (mins, labels = []) => ({ playerBoxScores: mins.map((m, i) => ({ played: m > 0, minutes: m, started: 1, gameResultLabel: labels[i] || 'W 110-104', statValues: sv({ min: m }) })) });
  const key = [{ ...roster(A)[0], teamId: A }, { ...roster(H)[0], teamId: H }];
  const feeds = [log([22, 24, 0, 0, 0, 35, 36, 34, 37, 35, 36, 33]), log([38, 37, 26, 39, 38, 25, 37, 38, 26, 39], ['W 110-104', 'L 99-101', 'W 130-98', 'W 101-99', 'L 100-104', 'L 90-118', 'W 105-101', 'W 111-108', 'W 125-99', 'L 97-100'])];
  // clutch play-by-play for ATA's games, and the timelines for the close-games line
  const fg = (team, made, per, min, dist, pts, hs, as, by) => ({ id: Math.random(), sequence: per * 100 - min, teamId: team, type: made ? 'FieldGoalMade' : 'FieldGoalMissed', period: per, timeRemainingMinutes: min, timeRemainingSeconds: 0, distance: dist, points: made ? pts : 0, homeTeamScore: hs, awayTeamScore: as, primaryPlayerId: by, secondaryPlayerId: made ? 5 : null, tags: [] });
  const feed = opp => ({ game: { awayTeamId: A, homeTeamId: opp, status: 'final', isClosed: true }, plays: [fg(A, true, 1, 8, 2, 2, 0, 2, key[0].id), fg(A, true, 4, 3, 24, 3, 96, 98, key[0].id), fg(A, false, 4, 1, 25, 0, 98, 98, key[0].id), fg(opp, true, 4, 2, 3, 2, 98, 98, 77)] });
  const pbp = { 100: S.pbpSummary(feed(900), 'nba'), 101: S.pbpSummary(feed(901), 'nba') };
  const tl = (me, margins, fin) => ({ a: me === 'a' ? A : 950, h: me === 'h' ? A : 950, tl: margins.map(m => (me === 'h' ? [50, 50 + m] : [50 + m, 50])), fin: me === 'h' ? [100, 100 + fin] : [100 + fin, 100] });
  const flat = (m, last) => Array.from({ length: 17 }, (_, k) => (k === 15 ? last : m));
  const sums = { f1: tl('a', flat(2, 3), 5), f2: tl('h', flat(12, 12), 14), f3: tl('a', flat(-11, -4), -6), f4: tl('h', flat(1, -2), 3) };
  const d = { game, live: true, stats: { playerBoxScores: tonight, gameBoxScore: { teamBoxScores: [] }, metadata: {} }, players: { players: [] }, teamIds: [A, H], deep, key, feeds,
    teamData: [null, { games: of(A) }, null, null, { games: of(H) }, null], teamFeeds: [{ games: of(A) }, { games: of(H) }],
    flow: { sched: {}, perTeam: { [A]: ['f1', 'f2', 'f3', 'f4'] }, sums }, extra: { pbp, tags: {} } };
  const txt = run(d, 'nba', game);
  check('nba: nothing undefined / NaN anywhere', clean(txt));
  const st = sec(txt, 'STAKES & SETTING');
  check('nba setting: a play-off game, LEC lead the series 3-2 and can close it out', /a play-off \/ post-season game/.test(st) && /series \(best of 7\): LEC lead 3-2 — LEC can close it out; the other side faces elimination/.test(st), (st.match(/This game[^\n]*/) || [''])[0]);
  check('nba setting: one of the four games read for each side was pre-season', /ATA: of the 4 recent games read in full, 1 were pre-season/.test(st), (st.match(/ATA: of[^\n]*/) || [''])[0]);
  const tr = sec(txt, 'TRAVEL & SCHEDULE SQUEEZE');
  check('nba schedule: ATA played yesterday — its 3rd game in 4 nights; LEC is on a long home stand', /ATA:[^\n]*tonight is its 3rd game in 4 nights[^\n]*last played 1 day\(s\) ago/.test(tr) && /LEC: 5th straight home game/.test(tr), tr.trim().split('\n').slice(1).join(' / ').slice(0, 260));
  const sb = sec(txt, 'STARTERS, BENCH & ROTATION');
  check('nba starters: the usual five with starts and minutes, the bench\'s share of the scoring', /ATA \(last 4\): usual starters ATA One 4\/4 starts, 34\.0 min/.test(sb) && /bench 18\.0 points a game \(18% of the scoring, 17% of the minutes\) · 7\.0 players get 10\+ minutes/.test(sb), (sb.match(/ATA \(last 4\)[^\n]*/) || [''])[0].slice(0, 300));
  check('nba starters: tonight\'s five named, and the regular who is not starting', /TONIGHT's starters: ATA One, ATA Two, ATA Three, ATA Five, ATA Six — NOT starting: ATA Four/.test(sb), (sb.match(/TONIGHT's starters[^\n]*/) || [''])[0]);
  const th = sec(txt, 'THREES, FREE THROWS');
  check('nba threes: 13.5 made on 36 a game, swinging ±3.4 (9 to 18); free throws 18/24', /ATA \(last 4\): threes 13\.5\/36\.0 a game \(38%; 41% of its shots are threes\) — made threes swing ±3\.4 game to game \(9 to 18\)/.test(th) && /free throws 18\.0\/24\.0 \(27 tries per 100 shots\)/.test(th) && /points in the paint 48\.0/.test(th), (th.match(/ATA \(last 4\)[^\n]*/) || [''])[0].slice(0, 200));
  const cg = sec(txt, 'CLOSE GAMES');
  check('nba close games: within 5 late in 3 of 4, 2-1 in those; up 10+ after three quarters once, down 10+ once', /ATA \(last 4 on file\): within 5 with about 3 minutes left in 3 — went 2-1 in those/.test(cg) && /up 10\+ after three quarters of the game in 1 \(1-0\), down 10\+ in 1 \(0-1\)/.test(cg), (cg.match(/ATA \(last 4 on file[^\n]*/) || [''])[0]);
  const ft = sec(txt, 'FOUL TROUBLE RIGHT NOW');
  check('nba live fouls: the man with 6 has fouled out, the one with 5 is one away, 4 in the third quarter is listed too', /ATA: ATA One 6 fouls in 34 min \(FOULED OUT\)(?: \(usually [^)]*\))?, ATA Two 5 fouls in 33 min \(one from fouling out\)(?: \(usually [^)]*\))?, ATA Three 4 fouls/.test(ft) && !/LEC:/.test(ft), ft.trim().split('\n').slice(1).join(' / '));
  const mw = sec(txt, 'MINUTES WATCH');
  check('nba minutes: back two games after missing three, on 22 and 24 against a usual 32 — flagged as a likely limit', /ATA One \(ATA\): usual 32\.\d min · last 5: 22, 24, 35, 36, 34 · most in his last 9: 37 — back 2 game\(s\) after missing 3: 22, 24 min since — still short of his usual, likely a minutes limit/.test(mw), (mw.match(/ATA One[^\n]*/) || [''])[0]);
  check('nba minutes: 26 in one-sided games against 38 in close ones', /LEC One \(LEC\):[^\n]*25\.7 min in one-sided games \(3\) against 38\.0 in close ones/.test(mw), (mw.match(/LEC One[^\n]*/) || [''])[0]);
  const cl = sec(txt, 'CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE');
  check('nba clutch: 2 clutch games, shot 2/4 with 1 of 4 threes; who takes them', /clutch time[^\n]*in 2 of 2 games: shot 2\/4 \(50%\), threes 2\/4/.test(cl) && /who takes the clutch shots: ATA One 2\/4, 6 pts/.test(cl) && /100% of its baskets come off a pass/.test(cl), cl.trim().split('\n').slice(1, 4).join(' / ').slice(0, 330));
}

// ======================================================= football
{
  const game = { id: 1, sport: 'nfl', season: 2026, seasonType: 'regularseason', week: 13, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const metas = [], deep = {};
  const mk = (id, tid, us, them, ago, half, pa, ca) => {
    const opp = 900 + id, tb = (t, mine) => ({ teamId: t, statValues: sv(mine ? { yds: 350, top: 31.5, fd: 21, '3d%': 45, 'rz%': 60, to: 1, ruavg: 4.4, pavg: 7.1, pty: 6, ptyyds: 50, sack: 3, qbh: 7 } : { yds: 300, top: 28.5, fd: 17, '3d%': 35, 'rz%': 50, to: 2, ruavg: 3.9, pavg: 6.0, pty: 8, ptyyds: 70, sack: 1, qbh: 4 }) });
    deep[id] = { gameBoxScore: { teamBoxScores: [tb(tid, true), tb(opp, false)], periods: [{ label: '1st', awayTeamScore: half > 0 ? 10 : 0, homeTeamScore: half > 0 ? 0 : 10 }, { label: '2nd', awayTeamScore: 3, homeTeamScore: 3 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }] },
      playerBoxScores: [{ playerId: 1, teamId: tid, player: pl(1, 'QB One'), statValues: [{ label: 'c/att', value: `${Math.round(pa * 0.65)}/${pa}` }] }, { playerId: 2, teamId: tid, player: pl(2, 'RB One'), statValues: sv({ car: ca }) }], metadata: {} };
    metas.push({ id, sport: 'nfl', season: 2026, status: 'final', isClosed: true, dateTime: days(ago), awayTeamId: tid, homeTeamId: opp, awayTeamScore: us, homeTeamScore: them });
  };
  // ahead at the half → runs more; behind → throws more
  [[27, 13, 7, 1, 28, 34], [30, 20, 14, 1, 30, 32], [17, 24, 21, -1, 44, 18], [20, 31, 28, -1, 46, 16]].forEach(([us, them, ago, half, pa, ca], k) => mk(100 + k, A, us, them, ago, half, pa, ca));
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const d = { game, live: false, stats: { metadata: { details: [{ label: 'Lambeau Field' }, { label: '28F, wind 18 mph' }] } }, players: { players: [] }, teamIds: [A, H], deep, key: [], feeds: [],
    teamData: [null, { games: of(A) }, null, null, { games: [] }, null], teamFeeds: [{ games: of(A) }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, extra: {} };
  const txt = run(d, 'nfl', game);
  check('nfl: nothing undefined / NaN anywhere', clean(txt));
  check('nfl weather: when Real lists it, it is passed on with what it does to passing and kicking', /Weather \/ roof \(from Real\): 28F, wind 18 mph — wind and rain cut passing and long kicks/.test(sec(txt, 'WEATHER, VENUE & OFFICIALS')), sec(txt, 'WEATHER, VENUE & OFFICIALS').trim().split('\n')[1]);
  check('nfl setting: the week', /This game: week 13/.test(sec(txt, 'STAKES & SETTING')));
  const sf = sec(txt, 'SITUATIONAL FOOTBALL');
  check('nfl situational: third down 45% (allows 35%), red zone 60%, turnover margin +1, sacks 3 made / 1 allowed', /ATA \(last 4\): third down 45\.0% \(allows 35\.0%; last 3: 45\.0%\) · red zone 60\.0% \(allows 50\.0%\) · turnovers 1\.0 given away, 2\.0 taken \(margin \+1\.0 a game\) · sacks 3\.0 made, 1\.0 allowed/.test(sf), (sf.match(/ATA \(last 4\)[^\n]*/) || [''])[0].slice(0, 230));
  const gs = sec(txt, 'GAME SCRIPT');
  check('nfl game script: 46% pass when ahead at the half, 73% when behind', /ATA \(last 4\): overall 60% pass[^\n]*in wins 47% pass \(29\.0 throws, 33\.0 runs\) · in losses 73% pass \(45\.0 throws, 17\.0 runs\) · ahead at the half 47% pass[^\n]*behind at the half 73% pass/.test(gs), (gs.match(/ATA \(last 4\)[^\n]*/) || [''])[0]);
  const tcs = sec(txt, 'TARGET & CARRY SHARE');
  check('nfl carry share (1.25): boxes with carries but no rushing yards give the share without a made-up "0.0 yds a carry"', /ATA \(last 4\): carries 25\.0 a game — RB One 100% \(25\.0 a game in 4\)$/m.test(tcs) && !/yds a/.test(tcs), (tcs.match(/ATA \(last[^\n]*/) || [''])[0]);
}

// ======================================================= 1.25: basketball and football readings
// A flow summary in flowSummary's shape from period scores [[for, against] × periods]: cum per period (cum[0] = 0-0, the last = the final),
// and the 17-point timeline (tl[k] = the score at k/16 of regulation), straight-line inside each period.
const flowOf = (id, tid, home, parts, ago, labs) => {
  const P = parts.length, cumMe = [[0, 0]];
  for (const [f, a] of parts) { const l = cumMe[cumMe.length - 1]; cumMe.push([l[0] + f, l[1] + a]); }
  const toAH = x => (home ? [x[1], x[0]] : [x[0], x[1]]), cum = cumMe.map(toAH);
  const tl = Array.from({ length: 17 }, (_, k) => { const x = (k / 16) * P, i = Math.min(P - 1, Math.floor(x)), w = x - i; return toAH([cumMe[i][0] + (cumMe[i + 1][0] - cumMe[i][0]) * w, cumMe[i][1] + (cumMe[i + 1][1] - cumMe[i][1]) * w]); });
  return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: labs || parts.map((_, k) => ['1st', '2nd', '3rd', '4th'][k]), cum, fin: cum[P], tl };
};
const heads = txt => [...txt.matchAll(/\n# ([A-Z][^(\n]*?)(?: \(|\n)/g)].map(m => m[1].trim());

// ---- NBA: halves and lead swings (live, in the 3rd quarter), minutes by game script, threes and free throws, steals and assists
{
  const game = { id: 1, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', period: 3, dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeamScore: 68, homeTeamScore: 54 };
  // eight ATA timelines, newest first (quarter scores for-against); LEC has only three on file
  const Q = [[[30, 20], [30, 28], [25, 28], [20, 26]], [[28, 22], [27, 23], [30, 20], [25, 30]], [[20, 30], [22, 25], [30, 22], [28, 20]], [[25, 25], [25, 26], [24, 24], [26, 22]],
    [[22, 28], [20, 28], [25, 25], [25, 20]], [[35, 20], [30, 22], [30, 20], [20, 30]], [[26, 24], [24, 26], [25, 25], [25, 27]], [[30, 25], [28, 22], [22, 30], [20, 25]]];
  const sums = {}, perA = [], perH = [];
  Q.forEach((q, k) => { sums['a' + k] = flowOf(k, A, k % 2 === 1, q, k + 1); perA.push('a' + k); });
  for (let k = 0; k < 3; k++) { sums['h' + k] = flowOf(50 + k, H, true, Q[k], k + 1); perH.push('h' + k); }
  // six ATA games read in full, newest first: score, 3FG, free throws drawn / conceded, opponents' field-goal attempts, the half-time score
  const roster = t => ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'].map((n, k) => pl(t * 100 + k, `${tk(t)} ${n}`, k < 2 ? 'G' : k < 4 ? 'F' : 'C'));
  const STL = [2, 1, 1, 0, 3, 1, 0, 0], AST = [8, 5, 3, 2, 4, 2, 1, 0];
  const deep = {}, metas = [];
  const GM = [[120, 95, '18/40', '20/25', '10/14', 90, [62, 45]], [98, 104, '7/36', '15/20', '22/28', 85, [50, 52]], [110, 106, '12/35', '18/24', '20/26', 88, [55, 53], '6/30'], [90, 115, '8/34', '12/16', '30/36', 80, [40, 60]],
    [112, 108, '15/37', '22/30', '18/22', 86, [54, 56]], [101, 99, '11/33', '25/31', '15/19', 84, [52, 50]]];
  GM.forEach(([us, them, t3, ft, oft, ofga, [h1, h1o], o3], k) => {
    const id = 100 + k, opp = 900 + id, blow = Math.abs(us - them) >= 20;
    const mins = i => (i < 5 ? (blow ? 27 - i : 36 - i) : blow ? [20, 18, 16][i - 5] : [14, 11, 8][i - 5]);
    const box = roster(A).map((p, i) => ({ playerId: p.id, teamId: A, player: p, started: i < 5 ? 1 : 0, minutes: mins(i), didNotPlay: false, statValues: sv({ min: mins(i), pts: 10, stl: i === 0 && k === 0 ? 4 : STL[i], ast: AST[i], pf: 2 }) }));
    const tb = (t, m3, fts, fgA) => ({ teamId: t, statValues: sv({ fg: `40/${fgA}`, '3fg': m3, fts, pf: 20 }) });
    deep[id] = { gameBoxScore: { teamBoxScores: [tb(A, t3, ft, 88), tb(opp, o3 || '11/33', oft, ofga)], periods: [{ label: '1st', awayTeamScore: Math.ceil(h1 / 2), homeTeamScore: Math.ceil(h1o / 2) }, { label: '2nd', awayTeamScore: Math.floor(h1 / 2), homeTeamScore: Math.floor(h1o / 2) }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '4th', awayTeamScore: us - h1 - 25, homeTeamScore: them - h1o - 25 }] },
      playerBoxScores: box, metadata: {} };
    metas.push({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(k + 1), awayTeamId: A, homeTeamId: opp, awayTeamScore: us, homeTeamScore: them });
  });
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  // key players' season logs (newest first) with Real's "W 110-104" labels: ATA One starts; ATA Six comes off the bench (6 games: a small sample)
  const log = rows => ({ playerBoxScores: rows.map(([m, lab, st = 1]) => ({ played: m > 0, didNotPlay: m === 0, minutes: m, started: st, gameResultLabel: lab, statValues: sv({ min: m }) })) });
  const R1 = roster(A), key = [{ ...R1[0], teamId: A }, { ...R1[5], teamId: A }];
  const feeds = [log([[28, 'W 125-100'], [36, 'L 98-104'], [37, 'W 110-106'], [27, 'L 90-115'], [35, 'W 112-108'], [36, 'W 101-99'], [33, 'W 108-98'], [32, 'L 100-111'], [26, 'W 130-105'], [34, 'W 115-104'], [0, ''], [35, 'L 99-102']]),
    log([[22, 'W 125-100', 0], [12, 'L 98-104', 0], [10, 'W 110-106', 0], [20, 'L 90-115', 0], [11, 'W 112-108', 0], [13, 'W 101-99', 0]])];
  // tonight: ATA led 58-46 at the half, the 3rd quarter is on
  const stats = { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 22 }, { label: '2nd', awayTeamScore: 28, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 10, homeTeamScore: 8 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }] }, metadata: {} };
  const d = { game, live: true, stats, players: { players: [{ ...R1[4], teamId: A, injuryStatus: 'Out' }] }, teamIds: [A, H], deep, key, feeds,
    teamData: [null, { games: of(A) }, null, null, { games: of(H) }, null], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: { [A]: perA, [H]: perH }, sums }, extra: { pbp: {}, tags: {} } };
  const txt = run(d, 'nba', game);
  check('1.25 nba: nothing undefined / NaN anywhere', clean(txt));
  const hs = sec(txt, 'HALVES & LEAD SWINGS');
  check('halves: 1st half 52.8-49.3, 2nd 50.0-49.3, 51% of its points in the 1st half, totals 102.0 / 99.3 (2nd higher in 3/8), 2nd half won 4 lost 3 level 1',
    /ATA \(last 8\): 1st half 52\.8-49\.3, 2nd half 50\.0-49\.3 \(regulation\) · 51% of its points come in the 1st half · game total 102\.0 in the 1st half, 99\.3 in the 2nd \(the 2nd half higher in 3\/8\) · won the 2nd half 4, lost it 3, level 1/.test(hs), (hs.match(/ATA \(last[^\n]*/) || [''])[0]);
  check('halves: up 10+ at the half 4 times → won 3, 2nd half -4.3, shrank in 2/4 (by 11.0), given up once; down 10+ twice → won 1, +10.5, gained in 2/2',
    /at the half: up 10\+ in 4 → won 3, the 2nd half went -4\.3 on average, the lead shrank in 2\/4 \(by 11\.0 when it did\), given up entirely in 1 · down 10\+ in 2 → won 1, the 2nd half went \+10\.5 on average, gained ground in 2\/2/.test(hs), (hs.match(/ {2}at the half[^\n]*/) || [''])[0]);
  check('halves: ahead after the 3rd in 4 → 4th -6.5, shrank 4/4; up 15+ in 2 → -7.5, won 2; behind in 3 → +5.7',
    /after the 3rd quarter: ahead in 4 — the 4th quarter went -6\.5 on average, the lead shrank in 4\/4; up 15\+ in 2 → the 4th quarter -7\.5, shrank in 2\/2, won 2 · behind in 3 — the 4th quarter went \+5\.7/.test(hs), (hs.match(/ {2}after the 3rd[^\n]*/) || [''])[0]);
  check('halves: trailing at the half it scored 52.7 in the 2nd (total 97.0), leading 48.0 (100.3)', /trailing \(3\) it scored 52\.7 and the 2nd half totalled 97\.0 · leading \(4\) 48\.0 and 100\.3/.test(hs), (hs.match(/ {2}the 2nd half by[^\n]*/) || [''])[0]);
  check('halves live: ATA up 12 at the half tonight; 3 games within 4 of that → won 2, the 2nd half went -5.7', /TONIGHT: up 12 at the half — in these 8 games it stood within 4 of that at the half 3 time\(s\): won 2, the 2nd half went -5\.7/.test(hs), (hs.match(/TONIGHT[^\n]*/) || [''])[0]);
  check('halves: LEC has only 3 games on file → no line; basketball gets no quarter bursts', !/LEC \(last/.test(hs) && !/# SCORING BURSTS/.test(txt));
  const ms = sec(txt, 'MINUTES BY GAME SCRIPT');
  check('minutes: ATA starters 34.0 each in close games (4), 25.0 in blowouts (2) — 9.0 fewer, bench +21.0', /ATA starters \(last 6 read in full\): 34\.0 min each in games within 6 at the end \(4 games\) · 25\.0 in games decided by 20\+ \(2 games\) — 9\.0 fewer each in a blowout; the bench plays 21\.0 more minutes/.test(ms), (ms.match(/ATA starters[^\n]*/) || [''])[0]);
  check('minutes: ATA One usual 32.6 over 11 · won by 20+ 27.0 (2, -5.6) · lost by 20+ 27.0 (1 — small sample) · within 6 35.8 (5, +3.2) · at the half 36.0 (4 of 6) · 15+ at the half 27.0 — blowout costs 8.8 (25%)',
    /ATA One \(ATA, started 11\/11\): usual 32\.6 min over his last 11 · won by 20\+ 27\.0 \(2 games, -5\.6\) · lost by 20\+ 27\.0 \(1 game — small sample, -5\.6\) · within 6 at the end 35\.8 \(5 games, \+3\.2\) · within 6 at the half 36\.0 \(4 of the last 6 read in full\) · 15\+ either way at the half 27\.0 \(2\) — a blowout costs him about 8\.8 minutes \(25% of his close-game load/.test(ms), (ms.match(/ATA One[^\n]*/) || [''])[0]);
  check('minutes: ATA Six off the bench (in the 6 read in full, whose boxes name the starters), 6 games (small sample), gains 9.5 minutes in blowouts', /ATA Six \(ATA, off the bench in the 6 read in full\): usual 14\.7 min over his last 6 \(few games logged — small sample\) · won by 20\+ 22\.0 \(1 game — small sample, \+7\.3\)[^\n]*within 6 at the end 11\.5 \(4 games, -3\.2\)[^\n]*— he gains about 9\.5 minutes in blowouts/.test(ms), (ms.match(/ATA Six[^\n]*/) || [''])[0]);
  { // 1.25 review: Real gives started 0 to every player where it doesn't fill the field (both men's college boxes on file, players' season
    // rows) — a log without a start says nothing about the role, and neither do boxes that name no starters
    const unSt = b => ({ ...b, started: 0 }), deep0 = Object.fromEntries(Object.entries(deep).map(([id, f]) => [id, { ...f, playerBoxScores: f.playerBoxScores.map(unSt) }]));
    const feeds0 = feeds.map(f => ({ playerBoxScores: f.playerBoxScores.map(unSt) }));
    const m0 = sec(run({ ...d, deep: deep0, feeds: feeds0 }, 'nba', game), 'MINUTES BY GAME SCRIPT');
    check('minutes, no starts recorded anywhere (college-shaped): a 33-minute starter is not called "off the bench" — no role said at all', /ATA One \(ATA\): usual 32\.6 min/.test(m0) && /ATA Six \(ATA\): usual 14\.7 min/.test(m0) && !/off the bench|started \d/.test(m0), (m0.match(/ATA (One|Six) \([^)]*\)/g) || []).join(' / '));
    // (1.26: startersOf — where Real marks no starter the game's top five by minutes are the starters, so the starters line is still there, said so)
    check('…and the starters line is built from each game\'s top five by minutes, said so (the same numbers as with the starts marked)', /ATA starters \(last 6 read in full; Real marks none — the top five by minutes taken as the starters\): 34\.0 min each in games within 6 at the end \(4 games\) · 25\.0 in games decided by 20\+ \(2 games\)/.test(m0), (m0.match(/ATA starters[^\n]*/) || [''])[0]);
    const m1 = sec(run({ ...d, feeds: feeds0 }, 'nba', game), 'MINUTES BY GAME SCRIPT');
    check('minutes: a season log without starts, but boxes read in full that name the starters — his role from those boxes (started 6 of the 6; the 6th man off the bench in the 6)', /ATA One \(ATA, started 6 of the 6 read in full\)/.test(m1) && /ATA Six \(ATA, off the bench in the 6 read in full\)/.test(m1), (m1.match(/ATA (One|Six) \([^)]*\)/g) || []).join(' / ')); }
  const tf = sec(txt, 'THREE-POINT VARIANCE & FREE THROWS');
  check('threes: 45, 19, 34, 24, 41, 33 · under 25% in 2/6 (0-2, scoring 94.0 vs 110.8) · under 20% 1/6 (0-1) · 40%+ 2/6 (2-0) · 34% of points · opponents under 25% in 1/6',
    /ATA \(last 6\): 3P% game by game, newest first: 45, 19, 34, 24, 41, 33 · under 25% in 2\/6 \(0-2, scoring 94\.0 against 110\.8 otherwise\) · under 20% in 1\/6 \(0-1\) · 40%\+ in 2\/6 \(2-0\) · threes are 34% of its points · opponents under 25% in 1\/6/.test(tf), (tf.match(/ATA \(last[^\n]*/) || [''])[0]);
  check('free throws: drawn 25, 20, 24, 16, 30, 31 (24.3, 16–31; 1.27: made 18.7 a game, 77% beside them — team_stats\' free throws are the made ones) · conceded 14, 28, 26, 36, 22, 19 (24.2, 14–36; 0.28 per shot) · more in 3/6 (3-0)',
    /free-throw attempts drawn, newest first: 25, 20, 24, 16, 30, 31 \(avg 24\.3, 16–31; made 18\.7 a game, 77%\) · conceded: 14, 28, 26, 36, 22, 19 \(avg 24\.2, 14–36; 0\.28 per opponent shot\) · drew more than it conceded in 3\/6 \(3-0\)/.test(tf), (tf.match(/ {2}free-throw[^\n]*/) || [''])[0]);
  const sa = sec(txt, 'STEALS & ASSISTS SPREAD');
  check('steals: 8.3 a game (8–10) — Five 36% (out tonight), One 28%, then Two / Three / Six 12%', /steals 8\.3 a game \(8–10\) — ATA Five \[Out tonight\] 36% \(3\.0 a game in 6, 2\+ in 6\), ATA One 28% \(2\.3 a game in 6, 2\+ in 6\), ATA Two 12% \(1\.0 a game in 6\)/.test(sa), (sa.match(/steals[^\n]*/) || [''])[0]);
  check('assists: 25.0 a game — One 32%, Two 20%, Five 16%, Three 12%, Four and Six 8%; 4% spread over 1 other ("5+ in 0" left out)', /assists 25\.0 a game \(25–25\) — ATA One 32% \(8\.0 a game in 6, 5\+ in 6\), ATA Two 20%[^\n]*ATA Six 8% \(2\.0 a game in 6\) · 4% spread over 1 other/.test(sa) && !/\+ in 0\b/.test(sa), (sa.match(/assists[^\n]*/) || [''])[0]);
  { // a player back for only the newest 3 of the 6 (3 steals, 3 assists a game): his share is of the team's in those 3 games — not of all 6,
    // where he would read 15% of the steals and fall under 8% of the assists, out of the list
    const nu = pl(A * 100 + 8, 'ATA New', 'G'), deep2 = {};
    for (const [id, full] of Object.entries(deep)) deep2[id] = { ...full, playerBoxScores: [...full.playerBoxScores, ...(+id <= 102 ? [{ playerId: nu.id, teamId: A, player: nu, started: 0, minutes: 20, didNotPlay: false, statValues: sv({ min: 20, pts: 8, stl: 3, ast: 3, pf: 1 }) }] : [])] };
    const sa2 = sec(run({ ...d, deep: deep2 }, 'nba', game), 'STEALS & ASSISTS SPREAD');
    // steals: his 9 of the 35 in his 3 games (13, 11, 11) = 26%; assists: 9 of 84 (28 a game) = 11%
    check('steals & assists: a player who missed games is shared out of the team\'s numbers in the games he played (26% of the steals in his 3, listed for assists at 11%)',
      /steals 9\.8 a game \(8–13\) — [^\n]*ATA New 26% \(3\.0 a game in 3, 2\+ in 3\)/.test(sa2) && /assists 26\.5 a game \(25–28\) — [^\n]*ATA New 11% \(3\.0 a game in 3\)/.test(sa2), sa2.trim().split('\n').slice(1).join(' / '));
  }
  const hd = heads(txt);
  check('1.25 nba: no heading appears twice (the new ones sit beside the existing sections)', hd.length === new Set(hd).size && ['HALVES & LEAD SWINGS', 'MINUTES BY GAME SCRIPT', 'THREE-POINT VARIANCE & FREE THROWS', 'STEALS & ASSISTS SPREAD', 'MINUTES WATCH', 'THREES, FREE THROWS & WHERE POINTS COME FROM'].every(h => hd.includes(h)), hd);
}

// ---- men's college basketball: two halves — "with 10 minutes left" read from the timeline
{
  const game = { id: 1, sport: 'ncaam', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const sums = {}, per = [];
  [[[40, 30], [35, 40]], [[30, 35], [40, 30]], [[45, 30], [30, 30]], [[30, 30], [35, 37]]].forEach((q, k) => { sums['c' + k] = flowOf(k, A, false, q, k + 1, ['H1', 'H2']); per.push('c' + k); });
  const txt = run({ game, live: false, teamIds: [A, H], teamData: [], deep: {}, flow: { perTeam: { [A]: per }, sums }, extra: {} }, 'ncaam', game);
  const hs = sec(txt, 'HALVES & LEAD SWINGS');
  // with 10 minutes left = tl[12] (the timeline's 3/4 point), never cum[1.5]; at the half ATA led by 10 (W), -5 (W), 15 (W), 0 (L)
  check('ncaam: the halves read from H1 / H2, "with 10 minutes left" from the timeline, nothing undefined', clean(txt) && /ATA \(last 4 — few games on file, read loosely\): 1st half 36\.3-31\.3, 2nd half 35\.0-34\.3/.test(hs) && /with 10 minutes left: ahead in 2/.test(hs) && /the last 10 minutes/.test(hs), hs.trim().split('\n').slice(1, 4).join(' / '));
}

// ---- NFL and college football: target and carry share, scoring bursts, halves
{
  const game = { id: 1, sport: 'nfl', season: 2026, seasonType: 'regularseason', week: 13, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const P = { qb: pl(1, 'QB One', 'QB'), rb1: pl(2, 'RB One', 'RB'), rb2: pl(3, 'RB Two', 'RB'), wr1: pl(4, 'WR One', 'WR'), wr2: pl(5, 'WR Two', 'WR'), te: pl(6, 'TE One', 'TE') };
  const line = (p, o) => ({ playerId: p.id, teamId: A, position: p.position, player: p, statValues: sv(o) });
  const deep = {}, metas = [];
  for (let k = 0; k < 6; k++) { // newest first; WR Two misses game 2 and WR One takes 12 targets in it; game 6 is past the last five
    const id = 100 + k, opp = 900 + id;
    const rows = [line(P.qb, { 'c/att': '22/33', car: 3, ruyds: 12 }), line(P.rb1, { car: 18, ruyds: 80, tgt: 4, rec: 3, reyds: 20 }), line(P.rb2, { car: 7, ruyds: 28, tgt: 1, rec: 1, reyds: 5 }),
      line(P.wr1, k === 1 ? { tgt: 12, rec: 8, reyds: 110 } : { tgt: k === 5 ? 1 : 10, rec: 7, reyds: 95 }), ...(k === 1 ? [] : [line(P.wr2, { tgt: 6, rec: 4, reyds: 50 })]), line(P.te, { tgt: 5, rec: 4, reyds: 40 })];
    deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ yds: 350 }) }, { teamId: opp, statValues: sv({ yds: 300 }) }], periods: [] }, playerBoxScores: rows, metadata: {} };
    metas.push({ id, sport: 'nfl', season: 2026, status: 'final', isClosed: true, dateTime: days(7 * (k + 1)), awayTeamId: A, homeTeamId: opp, awayTeamScore: 24, homeTeamScore: 20 });
  }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const QB = [[[7, 0], [14, 3], [0, 7], [3, 10]], [[0, 7], [7, 14], [17, 3], [7, 0]], [[3, 3], [10, 7], [7, 7], [0, 3]], [[14, 0], [14, 7], [0, 0], [0, 3]], [[0, 14], [3, 7], [7, 0], [3, 3]], [[7, 7], [3, 0], [0, 3], [21, 7]]];
  const sums = {}, per = [];
  QB.forEach((q, k) => { sums['n' + k] = flowOf(k, A, k % 2 === 0, q, 7 * (k + 1)); per.push('n' + k); });
  const d = { game, live: false, stats: { metadata: {} }, players: { players: [{ ...P.wr2, teamId: A, injuryStatus: 'Doubtful' }] }, teamIds: [A, H], deep, key: [], feeds: [],
    teamData: [null, { games: of(A) }, null, null, { games: [] }, null], teamFeeds: [{ games: of(A) }, { games: [] }], flow: { sched: {}, perTeam: { [A]: per }, sums }, extra: {} };
  const txt = run(d, 'nfl', game);
  check('1.25 nfl: nothing undefined / NaN anywhere', clean(txt));
  const tc = sec(txt, 'TARGET & CARRY SHARE');
  check('targets: 25.2 a game — WR One 41% (10.4, caught 69%, 9.4 a target, 46% in the last 2), WR Two 23% in his 4 (doubtful tonight), TE One 20%, RB One 16%, RB Two 4%',
    /ATA \(last 5\): targets 25\.2 a game — WR One WR 41% \(10\.4 a game in 5, caught 69%, 9\.4 yds a target, 46% in the last 2\), WR Two WR \[Doubtful tonight\] 23% \(6\.0 a game in 4, caught 67%, 8\.3 yds a target, 23% in the last 2\), TE One TE 20% \(5\.0 a game in 5, caught 80%, 8\.0 yds a target[^\n]*RB One RB 16% \(4\.0 a game in 5, caught 75%, 5\.0 yds a target[^\n]*RB Two RB 4%/.test(tc), (tc.match(/ATA \(last[^\n]*/) || [''])[0]);
  check('carries: 28.0 a game — RB One 64% (4.4 a carry), RB Two 25%, QB One 11%', /carries 28\.0 a game — RB One RB 64% \(18\.0 a game in 5, 4\.4 yds a carry\), RB Two RB 25% \(7\.0 a game in 5, 4\.0 yds a carry\), QB One QB 11% \(3\.0 a game in 5, 4\.0 yds a carry\)/.test(tc), (tc.match(/ {2}carries[^\n]*/) || [''])[0]);
  const sb = sec(txt, 'SCORING BURSTS');
  check('bursts: 14+ for 5 times in 4/6 (1st 1, 2nd 2, 3rd 1, 4th 1) · against 2 in 2/6 · either way 5/6 · swings 3 / 1 · scoreless 7 of 24 (1st 2, 2nd 0, 3rd 3, 4th 2)',
    /ATA \(last 6 — few games on file\): scored 14\+ in a quarter 5 time\(s\) in 4\/6 games \(1st 1, 2nd 2, 3rd 1, 4th 1\) · allowed 14\+ 2 time\(s\) in 2\/6 · a 14\+ quarter either way in 5\/6 games · won a quarter by 14\+ 3 time\(s\), lost one by 14\+ 1 · scoreless in 7 of 24 quarters \(1st 2, 2nd 0, 3rd 3, 4th 2\)/.test(sb), (sb.match(/ATA \(last[^\n]*/) || [''])[0]);
  check('nfl: halves are read for football too (two-score leads: up 10+ at the half, up 14+ after the 3rd)', /# HALVES & LEAD SWINGS/.test(txt) && /up 10\+ in/.test(sec(txt, 'HALVES & LEAD SWINGS')), (sec(txt, 'HALVES & LEAD SWINGS').match(/ {2}at the half[^\n]*/) || [''])[0]);
  check('nfl: no basketball section', !/MINUTES BY GAME SCRIPT|THREE-POINT VARIANCE|STEALS & ASSISTS/.test(txt));
  // college football: no targets in the box → the share of the catches, and said so
  const dc = JSON.parse(JSON.stringify(d)); for (const g of Object.values(dc.deep)) for (const b of g.playerBoxScores) b.statValues = b.statValues.filter(s => s.label !== 'tgt');
  const tcc = sec(run(dc, 'ncaaf', { ...game, sport: 'ncaaf' }), 'TARGET & CARRY SHARE');
  check('ncaaf: without targets the share of the catches is used and said so', /catches 18\.4 a game \(no targets in this box: share of the catches\) — WR One WR 39% \(7\.2 a game in 5, 13\.6 yds a catch\)/.test(tcc), (tcc.match(/ATA \(last[^\n]*/) || [''])[0]);
}

// ---- the 1.25 sections with nothing to read: an empty flow, timelines that aren't whole, a one-on-one sport
{
  const t = run({ game: { id: 1, sport: 'tennis', awayTeamId: A, homeTeamId: H, dateTime: NOW.toISOString() }, live: true, teamIds: [A, H], teamData: [], deep: {}, key: [], feeds: [], flow: { perTeam: { [A]: ['x'] }, sums: { x: { none: 1 } } }, extra: { pbp: {}, tags: {}, tennis: {} } }, 'tennis', { id: 1, sport: 'tennis', awayTeamId: A, homeTeamId: H }, true);
  const g2 = { id: 1, sport: 'nba', awayTeamId: A, homeTeamId: H, dateTime: NOW.toISOString() };
  const n = run({ game: g2, live: true, teamIds: [A, H], teamData: [], deep: {}, flow: { perTeam: { [A]: ['x', 'y', 'z', 'w'] }, sums: { x: { none: 1 }, y: { a: A, h: 9, tl: [] }, z: null, w: { a: A, h: 9 } } }, extra: { pbp: {}, tags: {} } }, 'nba', g2);
  // four timelines cut off at the half (nothing scored after it): never read as a scoreless 2nd half
  const cut = {}; for (let k = 0; k < 4; k++) { const sm = flowOf(k, A, false, [[25, 20], [25, 20], [0, 0], [0, 0]], k + 1); cut['c' + k] = sm; }
  const c = run({ game: g2, live: false, teamIds: [A, H], teamData: [], deep: {}, flow: { perTeam: { [A]: Object.keys(cut) }, sums: cut }, extra: { pbp: {}, tags: {} } }, 'nba', g2);
  check('1.25: tennis is never read; NBA flows with no timeline, or cut off at the half, give nothing', t === '' && n === '' && !/# HALVES/.test(c), [t, n, c.slice(0, 80)]);
}

// ======================================================= hockey
{
  const game = { id: 1, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const metas = [], deep = {};
  const mk = (id, tid, us, them, ago, goalie, stars) => {
    const opp = 900 + id, tb = (t, mine) => ({ teamId: t, statValues: sv(mine ? { sog: 33, hits: 22, 'fo%': 54, pim: 6, 'pp%': 25, ppo: 4, blks: 14, tka: 6, gva: 9 } : { sog: 27, hits: 25, 'fo%': 46, pim: 8, 'pp%': 20, ppo: 3, blks: 11, tka: 5, gva: 12 }) });
    deep[id] = { gameBoxScore: { teamBoxScores: [tb(tid, true), tb(opp, false)], periods: [] }, playerBoxScores: [{ playerId: goalie.id, teamId: tid, position: 'G', player: goalie, minutes: 60, statValues: [{ label: 'sv/s', value: `${27 - them}/27` }, { label: 'toi', value: '60:00' }] }], metadata: { threeStars: stars } };
    metas.push({ id, sport: 'nhl', season: 2026, status: 'final', isClosed: true, dateTime: days(ago), awayTeamId: tid, homeTeamId: opp, awayTeamScore: us, homeTeamScore: them });
  };
  const g1 = pl(31, 'A Starter'), g2 = pl(35, 'B Backup'), star = (n, last, t) => ({ star: n, firstName: 'S', lastName: last, teamId: t });
  mk(100, A, 4, 2, 1, g1, [star(1, 'Hot', A), star(2, 'Other', 900), star(3, 'Warm', A)]); mk(101, A, 1, 3, 3, g1, [star(1, 'X', 901)]); mk(102, A, 5, 1, 5, g2, [star(1, 'Hot', A), star(2, 'Warm', A)]);
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const shot = (team, type, detail, dist, y) => ({ id: Math.random(), sequence: 1, teamId: team, type, detail, period: 1, timeRemainingMinutes: 10, timeRemainingSeconds: 0, points: type === 'Goal' ? 1 : 0, distance: dist, label: `${dist}' ${detail}`, tags: [], additionalInfo: { x: -70, y } });
  const feed = opp => ({ game: { awayTeamId: A, homeTeamId: opp, status: 'final', isClosed: true }, plays: [shot(A, 'ShotOnGoal', 'wrist', 45, 30), shot(A, 'ShotOnGoal', 'wrist', 38, 25), shot(A, 'Goal', 'tip-in', 8, 3), shot(A, 'ShotOnGoal', 'snap', 18, -10), shot(opp, 'ShotOnGoal', 'slap', 55, 0),
    { id: 1, sequence: 9, teamId: A, type: 'Penalty', detail: 'Tripping', period: 2, timeRemainingMinutes: 5, label: 'Tripping', tags: [], additionalInfo: { penaltyMinutes: 2 } }] });
  const d = { game, live: false, stats: { metadata: {} }, players: { players: [] }, teamIds: [A, H], deep, key: [], feeds: [], teamData: [null, { games: of(A) }, null, null, { games: [] }, null], teamFeeds: [{ games: of(A) }, { games: [] }],
    flow: { sched: {}, perTeam: {}, sums: {} }, extra: { pbp: { 100: S.pbpSummary(feed(900), 'nhl'), 101: S.pbpSummary(feed(901), 'nhl') }, tags: {} } };
  const txt = run(d, 'nhl', game);
  check('nhl: nothing undefined / NaN anywhere', clean(txt));
  const hk = sec(txt, 'SHOTS, FACEOFFS & DISCIPLINE');
  // (1.84.45, told C: goals over chances, all the games together — the made-up 20% of 3 is one goal of three, so 66.7% killed)
  check('nhl shots: 33 for and 27 against (55% of the shots), faceoffs 54%, the power play and the kill', /ATA \(last 3\): shots on goal 33\.0 for, 27\.0 against \(55% of the shots\)/.test(hk) && /faceoffs 54\.0% · power plays 4\.0 a game at 25\.0%, short-handed 3\.0 times a game, killing 66\.7%/.test(hk), (hk.match(/ATA \(last 3\)[^\n]*/) || [''])[0].slice(0, 300));
  const gr = sec(txt, 'GOALIE REST');
  check('nhl goalie: who started when, with saves; yesterday\'s starter flagged for a back-to-back', /ATA in net lately: A Starter 1d ago \(25\/27\), A Starter 3d ago \(24\/27\), B Backup 5d ago \(26\/27\)/.test(gr) && /A Starter started 2\/3, save rate 91%/.test(gr) && /played yesterday with A Starter in net: on the second night of a back-to-back the other goalie usually starts/.test(gr), gr.trim().split('\n')[1]);
  check('nhl three stars: who Real named, and how often first', /ATA \(last 3\): S Hot ×2 \(first star 2\), S Warm ×2/.test(sec(txt, 'THREE STARS')), sec(txt, 'THREE STARS').trim().split('\n')[1]);
  const sq = sec(txt, 'SHOT QUALITY, ZONES & PENALTIES');
  check('nhl shot quality: types with goals, the average distance, the share from close in and from the slot', /shots on goal by type: wrist 2\.0 a game, tip-in 1\.0 a game \(2 goals, 100%\), snap 1\.0 a game · average shot from 27 ft; 50% from 20 ft or closer \(scoring on 50%\), 50% from the slot/.test(sq) && /penalties taken a game: tripping 1\.0 — 2\.0 minutes/.test(sq), sq.trim().split('\n').slice(2, 5).join(' / ').slice(0, 330));
  // live (1.25 review): tonight's hockey shot line comes from the all-plays summary only while its regulation score (1-0 here) is the game's
  // own — a goal since it was read leaves it behind LIVE NOW, and the line is left out (PLAY BY PLAY's TONIGHT too)
  { const nowS = { ...S.pbpSummary(feed(H), 'nhl'), a: A, h: H }, same = { ...game, status: 'inprogress', period: 2, awayTeamScore: 1, homeTeamScore: 0 }, moved = { ...same, homeTeamScore: 1 };
    const inStep = run({ ...d, live: true, game: same, extra: { ...d.extra, pbpNow: nowS } }, 'nhl', same), behind = run({ ...d, live: true, game: moved, extra: { ...d.extra, pbpNow: nowS } }, 'nhl', moved);
    check('nhl live: tonight\'s shots by type while the summary stands at the score (1-0); none once a goal has come since (1-1) — in no section', /TONIGHT so far — ATA: /.test(sec(inStep, 'SHOT QUALITY, ZONES & PENALTIES')) && !/TONIGHT so far/.test(behind) && clean(behind), [(sec(inStep, 'SHOT QUALITY, ZONES & PENALTIES').match(/TONIGHT[^\n]*/) || [''])[0].slice(0, 120), (behind.match(/TONIGHT[^\n]*/g) || []).join(' / ').slice(0, 160)]); }
}

// ======================================================= baseball
{
  const game = { id: 1, sport: 'mlb', season: 2026, seasonType: 'postseason', seriesLeader: null, seriesWins: 2, seriesLosses: 2, seriesTotalGames: 5, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const lineup = names => names.map((n, k) => [k + 1, 500 + k, n, 4]);
  const scorebook = { 100: { a: { team: A, lineup: lineup(['Lead', 'Two', 'Three', 'Clean', 'Five', 'Six', 'Seven', 'Eight', 'Nine']) }, h: { team: 900, lineup: [] } }, 101: { a: { team: 901, lineup: [] }, h: { team: A, lineup: lineup(['Lead', 'Three', 'Two', 'Clean', 'Five', 'Six', 'Seven', 'Eight', 'Nine']) } }, 102: { a: { team: A, lineup: lineup(['Lead', 'Two', 'Three', 'Clean', 'Five', 'Six', 'Seven', 'Eight', 'Nine']) }, h: { team: 902, lineup: [] } } };
  const pitch = (type, speed, label) => ({ type, speed, label });
  const pa = (team, batter, pitcher, type, batSide, pitchHand, n) => ({ id: Math.random(), sequence: n, teamId: team, type, primaryPlayerId: batter, secondaryPlayerId: pitcher, period: 1, points: 0, tags: [], additionalInfo: { batSide, pitchHand, isHit: /Single|HomeRun/.test(type) || undefined, hitData: /Strikeout|Walk/.test(type) ? undefined : { exitVelocity: type === 'HomeRun' ? 105 : 90, xba: '.300', trajectory: 'ground_ball' }, runners: [], pitches: [pitch('4S Fastball', 95, type === 'Strikeout' ? 'Swinging strike' : 'In play, out(s)'), pitch('Slider', 85, 'Ball')] } });
  const feed = (opp, n0) => ({ game: { awayTeamId: A, homeTeamId: opp, status: 'final', isClosed: true }, plays: [
    ...Array.from({ length: 6 }, (_, k) => pa(A, 500, 800, k < 3 ? 'Single' : 'FieldOut', 'L', 'R', n0 + k)),       // vs a right-hander: 3-for-6
    ...Array.from({ length: 4 }, (_, k) => pa(A, 500, 801, k < 1 ? 'Single' : 'Strikeout', 'L', 'L', n0 + 10 + k)), // vs a left-hander: 1-for-4, 3 K
    ...Array.from({ length: 5 }, (_, k) => pa(opp, 600 + k, 700, k === 0 ? 'HomeRun' : 'Strikeout', 'R', 'R', n0 + 20 + k))] }); // ATA's starter 700: 4 K of 5
  const d = { game, live: false, stats: { metadata: { details: [{ label: 'Tropicana Field' }, { label: 'Dome 72F' }, { label: '0 mph, None' }, { label: 'Home Plate - Vic Carapazza' }, { label: 'World Series Game 5' }] } }, players: { players: [{ ...pl(700, 'Ace Starter'), teamId: A }, { ...pl(500, 'Lead Hitter'), teamId: A }] }, teamIds: [A, H], deep: {}, key: [{ ...pl(500, 'Lead Hitter'), teamId: A }], feeds: [],
    teamData: [null, { games: [] }, null, null, { games: [] }, null], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} },
    extra: { scorebook, pbp: { 100: S.pbpSummary(feed(900, 0), 'mlb'), 102: S.pbpSummary(feed(902, 100), 'mlb') }, tags: {} } };
  const txt = run(d, 'mlb', game);
  check('mlb: nothing undefined / NaN anywhere', clean(txt));
  const wx = sec(txt, 'WEATHER, VENUE & OFFICIALS');
  check('mlb weather: roof, temperature and wind on one line; the umpire and the occasion on theirs', /Weather \/ roof \(from Real\): Dome 72F · 0 mph, None — wind and heat move run scoring/.test(wx) && /Officials: Home Plate - Vic Carapazza/.test(wx) && /Venue \/ occasion: Tropicana Field · World Series Game 5/.test(wx), wx.trim().split('\n').slice(1).join(' / '));
  check('mlb setting: a deciding game of a best-of-five', /series \(best of 5\): level 2-2 — either side can close it out \(a deciding game\)/.test(sec(txt, 'STAKES & SETTING')), sec(txt, 'STAKES & SETTING').trim().split('\n')[1]);
  check('mlb batting order: who usually hits where, with how often', /ATA batting order over the last 3: 1\. Lead 3\/3, 2\. Two 2\/3, 3\. Three 2\/3, 4\. Clean 3\/3/.test(sec(txt, 'BATTING ORDER')), sec(txt, 'BATTING ORDER').trim().split('\n')[1].slice(0, 120));
  const lr = sec(txt, 'LEFT / RIGHT SPLITS, PITCH MIX & CONTACT');
  check('mlb splits: .500 against right-handers (12 PA), .250 with 75% strikeouts against left-handers (8 PA)', /bats against right-handed pitching: \.500 avg \/ \.500 slg, strikeouts 0%, walks 0%, 0 HR in 12 PA · against left-handed: \.250 avg \/ \.250 slg, strikeouts 75%, walks 0%, 0 HR in 8 PA/.test(lr), (lr.match(/bats against[^\n]*/) || [''])[0]);
  check('mlb splits: what its own pitchers allow to right-handed batters', /its pitchers allow — to left-handed batters: - · to right-handed: \.200 avg \/ \.800 slg, strikeouts 80%, walks 0%, 2 HR in 10 PA/.test(lr), (lr.match(/its pitchers allow[^\n]*/) || [''])[0].slice(0, 160));
  check('mlb pitcher: named, his hand, starts, strikeout rate, pitch mix with speed and misses', /Ace Starter \(right-handed; started 2\): 10 batters, strikeouts 80%, walks 0%, 2 HR · 20 pitches, swings and misses 40%[^\n]*mix: 4S Fastball 50% 95\.0 mph, misses 80% · Slider 50% 85\.0 mph/.test(lr), (lr.match(/Ace Starter[^\n]*/) || [''])[0].slice(0, 260));
  check('mlb hitter against each hand: 6-for-12 against right-handers, 2-for-8 with 6 K against left-handers', /hitters against each hand \(these 2 games\): Lead Hitter: vs right-handers 6-for-12, 0 K, 0 BB · vs left-handers 2-for-8, 6 K, 0 BB/.test(lr), (lr.match(/hitters against each hand[^\n]*/) || [''])[0]);
}

// ======================================================= tennis
{
  const ai = (surface, round) => ({ tournamentName: 'ATP Finals', tournamentLevel: 'atp_finals', groupSubLabel: surface, bestOf: 3, roundDisplay: round, round, awaySeed: 3, homeSeed: 1 });
  const game = { id: 1, sport: 'tennis', season: 2026, status: 'inprogress', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, conference: 'ATP', additionalInfo: { ...ai('Hard', 'Final'), awayScoreInfo: { gameScore: '30', isServing: true, setScores: [{ games: 6, isWinner: true }, { games: 2 }] }, homeScoreInfo: { gameScore: '15', setScores: [{ games: 4 }, { games: 3 }] } } };
  const past = (id, ago, mine, theirs, surface, tb) => ({ id, status: 'final', isClosed: true, dateTime: days(ago), awayTeamId: A, homeTeamId: 900 + id, additionalInfo: { ...ai(surface, 'SF'), awayScoreInfo: { setScores: mine.map((g, k) => ({ games: g, isWinner: g > theirs[k], tiebreak: tb === k ? 7 : undefined })) }, homeScoreInfo: { setScores: theirs.map((g, k) => ({ games: g, isWinner: g > mine[k] })) } } });
  const games = [past(10, 2, [7, 6], [6, 3], 'Hard', 0), past(11, 5, [3, 6, 6], [6, 4, 2], 'Hard'), past(12, 20, [4, 6, 3], [6, 3, 6], 'Clay')];
  const pt = (server, winner, a, h, o = {}) => ({ server, winner, awayScore: a, homeScore: h, isAce: !!o.ace, isDoubleFault: false, firstServeFault: !!o.fault });
  const feed = () => ({ game: { awayTeamId: A, homeTeamId: 910, status: 'final', isClosed: true }, plays: [
    { id: 1, type: 'Game', additionalInfo: { server: 'away', isBreak: false, points: [pt('away', 'away', 1, 0, { ace: true }), pt('away', 'away', 2, 0), pt('away', 'away', 3, 0, { fault: true }), pt('away', 'away', 4, 0)] } },
    { id: 2, type: 'Game', additionalInfo: { server: 'home', isBreak: true, points: [pt('home', 'away', 1, 0), pt('home', 'away', 2, 0), pt('home', 'away', 3, 0), pt('home', 'away', 4, 0)] } },
    { id: 3, type: 'Set', additionalInfo: { setNumber: 1, setGamesAway: 7, setGamesHome: 6, isTiebreak: true, durationDisplay: '55m' } }] });
  const t = S.tennisSummary(feed());
  const d = { game, live: true, stats: { gameTeamComparison: { previousMeetings: [{ ...past(50, 200, [6, 6], [4, 4], 'Hard'), homeTeamId: H, day: '2026-05-14' }] } }, players: { players: [] }, teamIds: [A, H], deep: {}, key: [], feeds: [],
    teamData: [null, { games }, null, null, { games: [] }, null], teamFeeds: [], extra: { tennis: { 10: t, 11: t, 12: t }, tennisNow: { ...t, a: A, h: H } } };
  const txt = run(d, 'tennis', game, true);
  check('tennis: nothing undefined / NaN anywhere', clean(txt));
  const su = sec(txt, 'MATCH SET-UP, SETS & TIEBREAKS');
  check('tennis set-up: tournament, surface, best of 3, round and seeds', /ATP Finals · atp finals · ATP — surface Hard · best of 3 · round Final · seeds: ATA 3, LEC 1/.test(su), su.trim().split('\n')[1]);
  check('tennis live: the score right now with who is serving', /Right now: ATA 6 2 \(30\) serving \| LEC 4 3 \(15\)/.test(su), (su.match(/Right now[^\n]*/) || [''])[0]);
  check('tennis form: 2-1 in matches, sets 5-3, the tiebreak won, the decider split, 2-0 on hard courts', /ATA — last 3 matches 2-1 · sets 5-3 · games 41-36[^\n]*tiebreaks 1-0 · deciding sets 1-1 · straight-set wins 1, straight-set losses 0 · on Hard: 2-0 · first sets 1-2/.test(su), (su.match(/ATA — last 3[^\n]*/) || [''])[0]);
  check('tennis form: the recent matches set by set, tiebreaks starred', /recent: W 7-6\* 6-3 \(Hard, SF\) \| W 3-6 6-4 6-2 \(Hard, SF\) \| L 4-6 6-3 3-6 \(Clay, SF\)/.test(su), (su.match(/recent: [^\n]*/) || [''])[0]);
  check('tennis head to head set by set', /Head to head, set by set \(ATA first\): 2026-05-14 6-4 6-4 \(Hard\)/.test(su), (su.match(/Head to head[^\n]*/) || [''])[0]);
  const sr = sec(txt, 'SERVE & RETURN');
  check('tennis serve: first serve in 75%, all points won behind both serves, an ace a service game, 100% holds, no break point faced', /ATA — last 3 matches point by point: first serve in 75%, wins 100% of points behind it and 100% behind the second; 1\.00 aces and 0\.00 double faults a service game; holds 100% \(3 service games\); has faced no break point/.test(sr), (sr.match(/ATA — last 3[^\n]*/) || [''])[0].slice(0, 260));
  check('tennis return: wins every return point, breaks every return game, converts all 3 break points; tiebreaks 3-0', /returning: wins 100% of return points, breaks in 100% of return games, converts 100% of 3 break points · tiebreaks 3-0 in 3 sets/.test(sr), (sr.match(/returning: [^\n]*/) || [''])[0]);
  check('tennis live: tonight\'s serve numbers for both players and the sets so far', /TONIGHT so far — ATA: first serve in 75%/.test(sr) && /TONIGHT so far — LEC: first serve in 100%, wins 0% of points behind it/.test(sr) && /sets \(ATA–LEC\): 7-6 \(tiebreak\) in 55m/.test(sr), (sr.match(/sets \([^\n]*/) || [''])[0]);
}

// ======================================================= a thin game never crashes a section
{
  for (const sport of ['soccer', 'nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'tennis']) {
    const game = { id: 1, sport, awayTeamId: A, homeTeamId: H, dateTime: NOW.toISOString() }, solo = sport === 'tennis';
    let txt = null, err = null;
    try { txt = run({ game, live: true, teamIds: [A, H], teamData: [], deep: {}, stats: null, players: null, extra: { pbp: {}, tags: {}, tennis: {} } }, sport, game, solo); } catch (e) { err = e; }
    check(`${sport}: a game with nothing to read gives no section and no crash`, !err && txt === '', err ? String(err.stack).split('\n').slice(0, 2).join(' ') : txt.slice(0, 80));
  }
  // the same with the things the 1.25 sections read there but empty (no key players' logs, no timelines), golf and UFC too
  for (const sport of ['soccer', 'nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'tennis', 'golf', 'ufc']) {
    const game = { id: 1, sport, awayTeamId: A, homeTeamId: H, dateTime: NOW.toISOString() }, solo = ['tennis', 'golf', 'ufc'].includes(sport);
    let txt = null, err = null;
    try { txt = run({ game, live: true, teamIds: [A, H], teamData: [], deep: {}, stats: null, players: null, key: [], feeds: [], flow: { perTeam: {}, sums: {} }, extra: { pbp: {}, tags: {}, tennis: {} } }, sport, game, solo); } catch (e) { err = e; }
    check(`${sport}: empty logs and timelines give no section and no crash`, !err && txt === '', err ? String(err.stack).split('\n').slice(0, 2).join(' ') : txt.slice(0, 80));
  }
}
// each new section runs in its own try (a crash is noted, never thrown) — so none of the games above may have left such a note
{
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed/i.test(it.kind)).map(it => it.detail);
  check('no reading section crashed on any game in this file (the problem log has no "A reading section crashed")', !crashed.length, crashed);
}
done();
