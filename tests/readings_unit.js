// The readings added in 1.19 (moreReadings + playReadings): each section is built from data the script already reads, and each
// must say the right thing. The games below are made up but shaped like Real's responses (field names from real ones): team boxes
// with line-ups, benches and substitution minutes, scorers' minutes, game details, season feeds, play-by-play summaries.
const { load, check, done } = require('./_script');
const S = load(['moreReadings', 'playReadings', 'pbpSummary', 'tennisSummary']);
const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (id, name) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' ') });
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
  const tg = sec(txt, "REAL'S PLAY TAGS");
  check('soccer tags: Real\'s own labels with how often those plays scored', /ATA per game over its last 2[^\n]*Corner kick 2\.0 \(100% scored\) \[opp 0\.0\]/.test(tg), (tg.match(/ATA per game[^\n]*/) || [''])[0].slice(0, 220));
  // live: tonight's changes show up, and the shots so far
  const liveStats = JSON.parse(JSON.stringify(stats)); liveStats.gameBoxScore.teamBoxScores[0].bench[0].subOnMinute = "58'";
  const dl = { ...d, live: true, stats: liveStats, game: { ...game, status: 'inprogress', period: 2 }, extra: { ...d.extra, pbpNow: { ...S.pbpSummary(feed(H), 'soccer'), a: A, h: H } } };
  const lt = run(dl, 'soccer', dl.game);
  check('soccer live: tonight\'s substitution is listed', /TONIGHT so far: ATA Starter10 on 58'/.test(sec(lt, 'SUBSTITUTIONS')), (sec(lt, 'SUBSTITUTIONS').match(/TONIGHT[^\n·]*/) || [''])[0]);
  check('soccer live: tonight\'s shots and xG for each side, without "a match"', /TONIGHT so far — ATA: 4\.0 shots, 3\.0 on target, xG 0\.95/.test(sec(lt, 'SHOTS IN DETAIL')) && /TONIGHT so far — LEC: 2\.0 shots/.test(sec(lt, 'SHOTS IN DETAIL')) && clean(lt));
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
  check('nba live fouls: the man with 6 has fouled out, the one with 5 is one away, 4 in the third quarter is listed too', /ATA: ATA One 6 fouls in 34 min \(FOULED OUT\), ATA Two 5 fouls in 33 min \(one from fouling out\), ATA Three 4 fouls/.test(ft) && !/LEC:/.test(ft), ft.trim().split('\n').slice(1).join(' / '));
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
  check('nhl shots: 33 for and 27 against (55% of the shots), faceoffs 54%, the power play and the kill', /ATA \(last 3\): shots on goal 33\.0 for, 27\.0 against \(55% of the shots\)/.test(hk) && /faceoffs 54\.0% · power plays 4\.0 a game at 25\.0%, short-handed 3\.0 times a game, killing 80\.0%/.test(hk), (hk.match(/ATA \(last 3\)[^\n]*/) || [''])[0].slice(0, 300));
  const gr = sec(txt, 'GOALIE REST');
  check('nhl goalie: who started when, with saves; yesterday\'s starter flagged for a back-to-back', /ATA in net lately: A Starter 1d ago \(25\/27\), A Starter 3d ago \(24\/27\), B Backup 5d ago \(26\/27\)/.test(gr) && /A Starter started 2\/3, save rate 91%/.test(gr) && /played yesterday with A Starter in net: on the second night of a back-to-back the other goalie usually starts/.test(gr), gr.trim().split('\n')[1]);
  check('nhl three stars: who Real named, and how often first', /ATA \(last 3\): S Hot ×2 \(first star 2\), S Warm ×2/.test(sec(txt, 'THREE STARS')), sec(txt, 'THREE STARS').trim().split('\n')[1]);
  const sq = sec(txt, 'SHOT QUALITY, ZONES & PENALTIES');
  check('nhl shot quality: types with goals, the average distance, the share from close in and from the slot', /shots on goal by type: wrist 2\.0 a game, tip-in 1\.0 a game \(2 goals, 100%\), snap 1\.0 a game · average shot from 27 ft; 50% from 20 ft or closer \(scoring on 50%\), 50% from the slot/.test(sq) && /penalties taken a game: tripping 1\.0 — 2\.0 minutes/.test(sq), sq.trim().split('\n').slice(2, 5).join(' / ').slice(0, 330));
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
}
done();
