// 1.69.0 (e) — soccer: the readings the v1.68.0 report's misses asked for (STARTER CONFIRMATION, TACKLE RATE BY GAME STATE, CREATOR
// SPLIT, LATE SHOT-ON-TARGET SURGE, PLAYER COUNTS BY START & ROLE — SHOTS IN DETAIL and POSSESSION & PASSES taken per player —, and three
// deepened: SUBSTITUTIONS' 2nd-half subs and bench scorers, PENALTIES & SET-PIECE TAKERS' given / gave away in up to 20, SHORT REST &
// ROTATION's ATTACK REFRESH), the asks filed under them, and the soccer markets the tracker and the bet keys read wrongly or not at all:
// the half-time result, "Both Teams To Score & Over 2.5", first / last team to score, a corner handicap and "most corners", booking points,
// offsides / passes / possession taken for goals, "Goal or Assist", first / last goalscorer, "Shots Assisted", shots outside the box and xG
// in play. Each section's numbers worked out by hand from made-up data in Real's shapes (the listed games carry odds fields in a Proxy that
// records any read). Plain Node, the real script through tests/_script.js. RP_FILE=<another copy of the script>: run against it (a base
// without these reports what it lacks rather than crashing).
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE;
const S = load(['FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'diag', 'pname', 'trackPick', 'betOf', 'cur', 'propValue'], {}, FILE ? { file: FILE } : {});
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const has = (txt, s) => txt.includes(s);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);

const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-17T19:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, opp = 900 + id) => watch({ id, sport: 'soccer', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -0.5, overUnder: 2.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport: 'soccer', season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools }); return L.join('\n'); };
const states = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools }); return L.join('\n'); };
const more = d => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport: 'soccer', solo: false, game: d.game }); return L.join('\n'); };
const P = id => ({ id, firstName: 'P', lastName: 'n' + id });
const XI = (ids, pos) => Object.fromEntries(ids.map((id, k) => [String(k + 1), { ...P(id), position: pos[id] }]));
const row = (id, pos, o) => ({ teamId: A, playerId: id, player: P(id), position: pos, statValues: sv(o) });

(async () => {
  // ===================================================================== ATA's last 6 matches read in full (newest first, 1–6 days ago)
  // the eleven: keeper 701 (720 stands in, in the newest), defenders 702–705, midfielders 706–708, forwards 709–711. 712 (M) started the
  // three oldest (708 an unused sub then) and came on in the newest three: 67', unused, 70' (for 708). 713 (F) on from the bench at 80', 75',
  // 85', 60', 80' — scored at 80' and 85' —; 714 on at 45'+2 once (a 1st-half change). Ball 40, 60, 40, 50, 60, 40%; score at half-time
  // ahead, ahead, level, level, behind, behind. Tackles: 702 two every match, 706 1 2 1 0 3 1. Chances created: 709 two a match, 706 one, 703
  // one in the newest three, 712 2 1 0 in his starts and 1, 0 off the bench, 713 two at 60'. Opponents' shots on target 4 a match (6 in the newest).
  const POS = { 701: 'G', 720: 'G', 702: 'D', 703: 'D', 704: 'D', 705: 'D', 706: 'M', 707: 'M', 708: 'M', 712: 'M', 709: 'F', 710: 'F', 711: 'F', 713: 'F', 714: 'M', 715: 'D', 716: 'F' };
  const BALL = [40, 60, 40, 50, 60, 40], RES = [[1, 0], [2, 0], [0, 0], [1, 0], [0, 1], [1, 1]];
  const EV = [[[20, 'h', 1]], [[30, 'h', 1], [60, 'h', 2]], [], [[70, 'h', 2]], [[10, 'a', 1]], [[40, 'a', 1], [80, 'h', 2]]]; // (ATA at home: 'h')
  const TK706 = [1, 2, 1, 0, 3, 1], CC712S = { 3: 2, 4: 1, 5: 0 };
  const deep = {}, metas = [], sums = {}, perA = [];
  for (let i = 0; i < 6; i++) {
    const id = 700 + i, gk = i === 0 ? 720 : 701, newest3 = i < 3;
    const ids = [gk, 702, 703, 704, 705, 706, 707, newest3 ? 708 : 712, 709, 710, 711];
    const on = { 0: [[712, "67'"], [713, "80'"]], 1: [[713, "75'"], [714, "45'+2"]], 2: [[712, "70'"], [713, "85'"]], 3: [[713, "60'"]], 4: [[713, "80'"]], 5: [] }[i];
    const benchIds = [newest3 ? 712 : 708, 713, 714, 715, 716, ...(i === 0 ? [] : [720])].filter(x => x !== gk);
    const bench = benchIds.map(b => { const e = on.find(x => x[0] === b); return { ...P(b), position: POS[b], ...(e ? { subOnMinute: e[1] } : {}) }; });
    const rows = [];
    for (const pid of ids) {
      const m = { min: 90, chance: 1, sot: 0, pass: 40, tkl: 0, cc: 0, goal: 0, ast: 0 };
      if (pid === 720 || pid === 701) { rows.push(row(pid, 'G', { min: 90, save: pid === 720 ? 4 : 3, ga: 0 })); continue; }
      if (pid === 702) m.tkl = 2;
      if (pid === 706) { m.tkl = TK706[i]; m.cc = 1; }
      if (pid === 709) { m.cc = 2; m.bcc = 1; m.xA = 0.2; }
      if (pid === 703 && newest3) m.cc = 1;
      if (pid === 708) m.min = i === 0 ? 67 : i === 2 ? 70 : 90;
      if (pid === 711) m.min = 75;
      if (pid === 712) Object.assign(m, { chance: [2, 1, 3][i - 3], sot: [1, 0, 2][i - 3], pass: [50, 44, 60][i - 3], tkl: [1, 2, 0][i - 3], cc: CC712S[i] });
      rows.push(row(pid, POS[pid], m));
    }
    if (i === 0) rows.push(row(712, 'M', { min: 23, chance: 1, sot: 0, pass: 10, tkl: 0, cc: 1 }), row(713, 'F', { min: 10, chance: 1, sot: 1, goal: 1, cc: 0 }));
    if (i === 1) rows.push(row(713, 'F', { min: 15, chance: 2, sot: 1, cc: 0 }), row(714, 'M', { min: 43, chance: 0, cc: 0 }));
    if (i === 2) rows.push(row(712, 'M', { min: 20, chance: 0, sot: 0, pass: 8, tkl: 1, cc: 0 }), row(713, 'F', { min: 5, chance: 2, sot: 2, goal: 1, cc: 0 }));
    if (i === 3) rows.push(row(713, 'F', { min: 30, chance: 1, sot: 0, ast: 1, cc: 2 }));
    if (i === 4) rows.push(row(713, 'F', { min: 10, chance: 0, sot: 0, cc: 0 }));
    for (let k = 0; k < 11; k++) rows.push({ teamId: 900 + id, playerId: 5000 + 20 * i + k, player: P(5000 + 20 * i + k), position: k ? 'M' : 'G', statValues: sv({ min: 90, chance: 1, tkl: 1, cc: 0 }) });
    const subMinutes = {}; for (const [b] of on) { const offFor = b === 712 ? 708 : null; if (offFor) subMinutes[offFor] = { subOffMinute: on.find(x => x[0] === b)[1] }; }
    metas.push(metaRow(id, A, true, RES[i][0], RES[i][1], i + 1));
    deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, formationUsed: '433', lineup: XI(ids, POS), bench, subMinutes, statValues: sv({ pos: BALL[i], chance: 12, sot: 4, tkl: 15, pass: 400, cor: 5, goal: RES[i][0] }) },
      { teamId: 900 + id, lineup: {}, statValues: sv({ pos: 100 - BALL[i], chance: 9, sot: i === 0 ? 6 : 4, tkl: 14, pass: 300, cor: 4, goal: RES[i][1] }) }] }, playerBoxScores: rows, metadata: {} };
    sums[id] = { a: 900 + id, h: A, t: days(i + 1), lab: ['1st', '2nd'], cum: [], fin: [RES[i][1], RES[i][0]], ev: EV[i].map(([m, s, p]) => [m, s, p]), fv: 1 };
    perA.unshift(String(id)); // (perTeam is oldest first)
  }
  // tonight's eleven, once Real posts it: 712 back in for 708 (on the bench), 717 in for 711 (not in the squad), 701 in goal
  const tonight = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: XI([701, 702, 703, 704, 705, 706, 707, 712, 709, 710, 717], { ...POS, 717: 'F' }), bench: [708, 713, 714, 715, 716].map(x => ({ ...P(x), position: POS[x] })), statValues: [] }, { teamId: H, lineup: {}, statValues: [] }] } };
  const flow = { sched: {}, perTeam: { [A]: perA }, sums };
  // play by play: ATA (home) by its score at 75' — 2 down twice (4 and 2 on target after it, 8 and 6 shots; faced 1 each), level (1, 3;
  // faced 1), 1 up (0, 2; faced 2), 2 up (0, 1; faced 3) — and 20 league matches level at 75' with 1 on target a side after it
  const q5 = (sot, sh) => ({ q: [1, 1, 1, 1, 1, sh], qo: [0, 0, 0, 0, 0, sot], qx: [0, 0, 0, 0, 0, 0], cd: [] });
  const st0 = { m: [10, 10, 50, 10, 10], s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] };
  const SURGE = [[[2, 0], 4, 8, 1], [[2, 0], 2, 6, 1], [[1, 1], 1, 3, 1], [[0, 1], 0, 2, 2], [[0, 2], 0, 1, 3]];
  const pbp = {};
  SURGE.forEach(([[a75, h75], sot, sh, f], k) => { pbp[800 + k] = { a: 950 + k, h: A, P: 2, rf: [a75, h75], sn: [[75, a75, h75, 0.5, 0.5]], st: { a: st0, h: st0 }, x: { h: q5(sot, sh), a: q5(f, 3) }, pk: [], gl: [] }; });
  const lg = Array.from({ length: 20 }, (_, k) => ({ a: 3000 + 2 * k, h: 3001 + 2 * k, P: 2, rf: [0, 0], sn: [[75, 0, 0, 0.4, 0.4]], st: { a: st0, h: st0 }, x: { a: q5(1, 3), h: q5(1, 3) }, pk: [], gl: [] }));
  oddsRead.clear();

  // ===================================================================== STARTER CONFIRMATION
  {
    const short = { gameBoxScore: { teamBoxScores: [{ ...tonight.gameBoxScore.teamBoxScores[0], bench: [{ ...P(708), position: 'M' }] }, tonight.gameBoxScore.teamBoxScores[1]] } };
  }

  // ===================================================================== TACKLE RATE BY GAME STATE
  {
    // 706: 1 2 1 0 3 1 — 1+ in 5 of 6, 2+ in 2, 3+ in 1; a 2nd in 2 of 5 = 40%; 8 in 540' = 1.3 a 90; under 45% of the ball (i 0, 2, 5) 1, 1, 1 →
    // 1.0 (3), 55%+ (i 1, 4) 2, 3 → 2.5 (2); ahead at half-time (i 0, 1) 1.5, level (i 2, 3) 0.5, behind (i 4, 5) 2.0
    // live, 60' in: Real's box has P n706 on 2 tackles in 60', and ATA's chances created so far 1 + 2 = 3
    const lst = { ...tonight, playerBoxScores: [row(706, 'M', { min: 60, tkl: 2, cc: 1 }), row(709, 'F', { min: 60, tkl: 0, cc: 2 })] };
  }

  // ===================================================================== CREATOR SPLIT

  // ===================================================================== LATE SHOT-ON-TARGET SURGE

  // ===================================================================== PLAYER COUNTS BY START & ROLE

  // ===================================================================== SUBSTITUTIONS (deepened): 2nd-half subs, bench scorers

  // ===================================================================== PENALTIES & SET-PIECE TAKERS (deepened): given / gave away, up to 20
  {
    const pk = (sm, s) => ({ a: 990, h: A, P: 2, rf: [0, 0], pk: sm, gl: [], s });
    const own = [pk([['h', 709, 1, 30]]), pk([['h', 709, 0, 50], ['a', 0, 1, 70]]), pk([]), pk([['a', 0, 1, 20]]), pk([]), pk([]), pk([]), pk([])];
  }

  // ===================================================================== SHORT REST & ROTATION (deepened): ATTACK REFRESH
  {
    // 7 matches 1, 4, 11, 14, 21, 24, 31 days ago, the attack newest first F1 F0 F0 F1 F1 F0 F0: changed (3 forwards new) in the 1st, 3rd and
    // 5th — each after 3 days' rest, with 1 goal, 3 on target, 9 shots —, the same as the match before in the 2nd, 4th and 6th (2, 6, 14)
    const deep2 = {}, AGO = [1, 4, 11, 14, 21, 24, 31], base = [601, 602, 603, 604, 605, 606, 607, 608], F0 = [609, 610, 611], F1 = [621, 622, 623], XS = [F1, F0, F0, F1, F1, F0, F0];
    const POS2 = Object.fromEntries([...base.map(x => [x, x === 601 ? 'G' : 'M']), ...[...F0, ...F1].map(x => [x, 'F'])]);
    const mk2 = ago => { const metas2 = []; AGO.forEach((_, i) => { const id = 560 + i, rot = i % 2 === 0 && i < 6, ids = [...base, ...XS[i]];
      metas2.push(metaRow(id, A, true, rot ? 1 : 2, 0, ago(i)));
      deep2[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: XI(ids, POS2), statValues: sv({ sot: rot ? 3 : 6, chance: rot ? 9 : 14 }) }, { teamId: 900 + id, lineup: {}, statValues: sv({ sot: 3, chance: 9 }) }] },
        playerBoxScores: ids.map(x => ({ teamId: A, playerId: x, player: P(x), position: POS2[x], statValues: sv({ min: 90 }) })), metadata: {} }; }); return metas2; };
    const tn2 = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: XI([...base, 609, 622, 623], POS2), statValues: [] }, { teamId: H, lineup: {}, statValues: [] }] } };
    const ATT = ' · ATTACK REFRESH: with 2+ forwards new to the eleven (3) 1.0 goals, 3.0 on target, 9.0 shots · with its forwards unchanged (3) 2.0 goals, 6.0 on target, 14.0 shots';
    const metasM = mk2(i => AGO[i]); for (const g of Object.values(deep2)) for (const b of g.playerBoxScores) b.position = 'M';
  }

  // ===================================================================== READING_SYSTEM, FIX_BUILT: the asks filed under the sections
  {
    const NEW = ['STARTER CONFIRMATION', 'PLAYER COUNTS BY START & ROLE', 'TACKLE RATE BY GAME STATE', 'CREATOR SPLIT', 'LATE SHOT-ON-TARGET SURGE'];
    const k = a => S.readingKey(a, []);
    // the report's asks (v1.68.0 → a record marked 12) and the take-deeper asks it named
    const ASKS = [['STARTER CONFIRMATION', 'STARTER CONFIRMATION'], ['STARTING CONFIRMATION', 'STARTER CONFIRMATION'], ['ROTATION RISK', 'STARTER CONFIRMATION'], ['TACKLE RATE BY GAME STATE', 'TACKLE RATE BY GAME STATE'],
      ['CREATOR SPLIT', 'CREATOR SPLIT'], ['LATE SHOT-ON-TARGET SURGE', 'LATE SHOT-ON-TARGET SURGE'], ['SUB SCORERS', 'SUBSTITUTIONS'], ['PENALTY WON RATE', 'PENALTIES & SET-PIECE TAKERS'], ['ATTACK REFRESH', 'SHORT REST & ROTATION'], ['PLAYER COUNTS BY START & ROLE', 'PLAYER COUNTS BY START & ROLE']];
    const firstOf = a => (S.FIX_BUILT.find(b => b.sports.has('soccer') && b.re.test(k(a))) || {}).to || null;
    const OWN = ['SUBSTITUTIONS', 'SHOTS IN DETAIL', 'POSSESSION & PASSES'].filter(n => S.fixCover(n, 'soccer', 12) != null);
    const nb = NEW.filter(n => S.fixCover(n, 'soccer', 12) !== n || S.fixCover(n, 'soccer', 13) != null);
    check("…a new section's own name moves a record marked 12, never one marked 13", !nb.length, nb);
  }

  // ===================================================================== the markets: the tracker and the bet keys
  {
    const TM = [{ id: 1, key: 'FUL', name: 'Fulham' }, { id: 2, key: 'TOT', name: 'Tottenham' }], names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
    const G = (a, h, period, min, more = {}) => ({ id: 77, sport: 'soccer', status: more.status || 'inprogress', isClosed: !!more.closed, period, periodName: period === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: TM[0], homeTeam: TM[1], season: 2026, ...more });
    const rec = { sport: 'soccer', at: Date.now() - 3600e3, label: 'FUL @ TOT', names, frac: 1, fracRaw: 1,
      pred: { projected_points: { away: 1.1, home: 1.5 }, period_points: [{ period: 'H1', away: 0.5, home: 0.7 }, { period: 'H2', away: 0.6, home: 0.8 }], winner: { team: 'TOT', win_probability: 50 },
        team_stats: [{ team: 'FUL', stat: 'corners', value: 4.5 }, { team: 'TOT', stat: 'corners', value: 5.5 }, { team: 'FUL', stat: 'cards', value: 2 }, { team: 'TOT', stat: 'cards', value: 2 }], player_projections: [] } };
    const pl = (id, tid, nm, pos, o) => ({ playerId: id, teamId: tid, position: pos, player: { id, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1] }, statValues: sv(o) });
    const box = (g1, g2) => [pl(11, 1, 'Alex Iwobi', 'M', { min: 60, goal: g1, ast: 0, xG: 0.4, xA: 0.1, pass: '30/36', chance: 2, sot: 1, cc: 1, bcc: 0, tkl: 1, yellow: 0, red: 0, touch: 40 }),
      pl(12, 1, 'Raul Jimenez', 'F', { min: 60, goal: 0, ast: 1, xG: 0.2, xA: 0.3, pass: '10/14', chance: 3, sot: 0, cc: 2, bcc: 1, tkl: 0, yellow: 1, red: 0, touch: 25 }),
      pl(13, 1, 'Bernd Leno', 'G', { min: 60, save: 2, ga: g2 }), pl(21, 2, 'Son Heungmin', 'F', { min: 60, goal: g2, ast: 0, xG: 0.5, chance: 2, sot: 2, cc: 0, tkl: 0, yellow: 0, red: 0 }), pl(22, 2, 'Guglielmo Vicario', 'G', { min: 60, save: 1, ga: g1 })];
    const tbox = [{ teamId: 1, statValues: sv({ pos: 45, goal: 1, xG: 0.9, sot: 2, chance: 6, pass: '200/250', yellow: 1, red: 0, tkl: 9, cor: 3 }) }, { teamId: 2, statValues: sv({ pos: 55, goal: 1, xG: 1.1, sot: 3, chance: 8, pass: '260/300', yellow: 0, red: 0, tkl: 8, cor: 4 }) }];
    const go = (g, rows, bx) => { S.cur.game = g; S.cur.livePeriods = rows; S.cur.liveBox = bx; S.cur.liveTeamBox = tbox; S.cur.boxAt = Date.now(); S.cur.key = 'soccer:77'; S.cur.finalBox = null; S.cur.sport = 'soccer'; };
    const TP = (market, pick, team = 'game', counts = 'score') => ({ market, pick, team, counts, confidence: 70, reason: 'r', projection: 2 });
    const PP = (player, market, line, pick = 'over', projection = 1.5) => ({ player, market, line: String(line), pick, projection, confidence: 70 });
    const R = (f1, t1, f2, t2) => [{ label: '1st', sequence: 1, awayTeamScore: f1, homeTeamScore: t1 }, { label: '2nd', sequence: 2, awayTeamScore: f2, homeTeamScore: t2 }];
    const tr = (t, prop, g, rows, bx) => { go(g, rows, bx); try { return S.trackPick(t, prop, rec, g, bx); } catch (e) { return { done: 'ERR ' + e.message }; } };
    const live = G(1, 1, 2, 60), fin = G(1, 1, 2, 90, { status: 'final', closed: true });
    // FUL 1-0 at half-time, 1-1 at 60' — the half-time result is the 1st half's, settled at the break (it was priced as the whole match)
    const ht = tr(TP('Half-Time Result', 'FUL', 'FUL'), false, live, R(1, 0, 0, 1), box(1, 1));
    const htft = tr(TP('Half Time / Full Time', 'FUL / Draw'), false, live, R(1, 0, 0, 1), box(1, 1));
    check('Half-Time Result FUL, 1-0 at the break, 1-1 at 60\': won — "1st half: finished up 1" (was the whole match, level with ~30 min left); Half Time / Full Time not followed', ht && ht.done === 'won' && /1st half: finished up 1/.test(ht.txt || '') && htft == null, [ht, htft]);
    // TOT first (1st half 0-1), FUL then (2nd half 1-0): FUL "to score first" lost, TOT "to score last" lost — not "has scored"
    const ft = tr(TP('First Team to Score', 'FUL', 'FUL'), false, live, R(0, 1, 1, 0), box(1, 1));
    check('First Team to Score FUL, TOT first in the 1st half and FUL in the 2nd: lost (it was "FUL have scored" — won)', ft && ft.done === 'lost', ft);
    const ftT = tr(TP('First Team to Score', 'TOT', 'TOT'), false, live, R(0, 1, 1, 0), box(1, 1));
    check('…TOT: won — "TOT scored first"', ftT && ftT.done === 'won' && /TOT scored first/.test(ftT.txt || ''), ftT);
    const lt = tr(TP('Last Team to Score', 'TOT', 'TOT'), false, live, R(0, 1, 1, 0), box(1, 1));
    check('Last Team to Score TOT in play: not settled by a goal it scored (it was won at its first goal)', !(lt && lt.done === 'won'), lt);
    const ltF = tr(TP('Last Team to Score', 'TOT', 'TOT'), false, fin, R(0, 1, 1, 0), box(1, 1));
    check('…at the final, FUL scored last: lost', ltF && ltF.done === 'lost', ltF);
    const ft0 = tr(TP('First Team to Score', 'FUL', 'FUL'), false, G(0, 0, 1, 30), R(0, 0, null, null), box(0, 0));
    check('…0-0 at 30\': priced from both sides\' rest (an open chance, under 50% for the side with the lower rate)', ft0 && !ft0.done && ft0.p > 0.1 && ft0.p < 0.5, ft0);
    // the count duel on a team count: a corner handicap and "most corners" priced on corners (FUL 3, TOT 4) — not on the goals
    const ch = tr(TP('Corner Handicap', 'TOT -1.5', 'TOT', 'corners'), false, live, R(1, 0, 0, 1), box(1, 1));
    check('Corner Handicap TOT -1.5 at FUL 3 – TOT 4 corners: priced on the corners ("FUL 3 – TOT 4 corners so far") — it was the goals spread', ch && !ch.done && /FUL 3 – TOT 4 corners so far/.test(ch.txt || '') && ch.p > 0.25 && ch.p < 0.7, ch);
    const mc = tr(TP('Most Corners', 'TOT', 'TOT', 'corners'), false, live, R(1, 0, 0, 1), box(1, 1)), mcF = tr(TP('Most Corners', 'TOT', 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1));
    check('…Most Corners TOT: followed (TOT ahead 4-3, over 50%) and won at the final (it was not followed)', mc && !mc.done && mc.p > 0.5 && mcF && mcF.done === 'won', [mc, mcF]);
    // a count Real's team box has no column for is no goals line
    const nil = [TP('Total Booking Points', 'Over 35.5', 'game', 'cards'), TP('FUL Offsides', 'Over 1.5', 'FUL', 'other'), TP('TOT Passes', 'Over 450.5', 'TOT', 'other'), TP('TOT Possession', 'Over 55.5', 'TOT', 'other')]
      .map(t => [t.market, tr(t, false, live, R(1, 0, 0, 1), box(1, 1))]).filter(([, r]) => r != null).map(([m, r]) => `${m}: ${r.done || r.p} ${r.txt || ''}`);
    check('Booking points, offsides, passes and possession: not followed (they were read as the cards and the goals: "1 so far, needs 450 more")', !nil.length, nil);
    const bk = S.betOf(TP('Both Teams To Score & Over 2.5', 'No'), false, false, names, 'soccer');
    check('"Both Teams To Score & Over 2.5" · No: no bet key (it was keyed as both teams 3+)', bk == null, bk);
    // props
    const bx = box(1, 1), iw = bx[0];
    check('"Goal or Assist" counts his goals and assists (1); "Shots Assisted" his chances created (1), not his shots (2); "Shots Outside the Box": no column', S.propValue(iw, 'Goal or Assist') === 1 && S.propValue(iw, 'To Score or Assist') === 1 && S.propValue(iw, 'Shots Assisted') === 1 && S.propValue(iw, 'Shots Outside the Box') == null,
      [S.propValue(iw, 'Goal or Assist'), S.propValue(iw, 'To Score or Assist'), S.propValue(iw, 'Shots Assisted'), S.propValue(iw, 'Shots Outside the Box')]);
    const fg = tr(PP('Alex Iwobi', 'First Goalscorer', 0.5), true, live, R(1, 0, 0, 1), bx), fg1 = tr(PP('Alex Iwobi', 'First Goalscorer', 0.5), true, G(1, 0, 2, 60), R(1, 0, 0, 0), box(1, 0));
    check('First Goalscorer with 1 of the 2 goals: not "has 1, past 0.5" (the order is not known); with the only goal: won', !(fg && fg.done === 'won') && fg1 && fg1.done === 'won', [fg, fg1]);
    const fgS = tr(PP('Alex Iwobi', 'First Goalscorer', 0.5), true, G(0, 1, 2, 60), R(0, 1, 0, 0), box(0, 1));
    check('…none of his and Son the only scorer: lost', fgS && fgS.done === 'lost', fgS);
    const fg0 = tr(PP('Alex Iwobi', 'First Goalscorer', 0.5, 'over', 0.35), true, G(0, 0, 1, 30), R(0, 0, null, null), box(0, 0));
    check('…0-0 at 30\': his share of the first goal, an open chance ("no goal yet")', fg0 && !fg0.done && fg0.p > 0 && fg0.p < 0.3 && /no goal yet/.test(fg0.txt || ''), fg0);
    const lg2 = tr(PP('Alex Iwobi', 'Last Goalscorer', 0.5), true, G(1, 0, 2, 60), R(1, 0, 0, 0), box(1, 0));
    check('Last Goalscorer with the only goal in play: not settled yet', !(lg2 && lg2.done), lg2);
    const xg = tr(PP('Alex Iwobi', 'Expected Goals', 0.45), true, live, R(1, 0, 0, 1), bx);
    check('Expected goals in play: not followed (it was "needs 1 more")', xg == null, xg);
  }

  done();
})();
