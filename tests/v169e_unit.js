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
const S = load(['askedReadings', 'stateReadings', 'moreReadings', 'READING_SYSTEM', 'FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'readingKey', 'diag', 'pname', 'trackPick', 'betOf', 'cur', 'propValue'], {}, FILE ? { file: FILE } : {});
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
  const pre = asked(mkD({ deep, metas, flow, stats: tonight, extra: { pbp } }), { pbp: lg });

  // ===================================================================== STARTER CONFIRMATION
  {
    const sc = sec(pre, 'STARTER CONFIRMATION');
    check('STARTER CONFIRMATION: a section of its own, ATA\'s last 5 read in full, tonight\'s eleven posted', has(sc, "\nATA (last 5 read in full, newest first; tonight's eleven posted):\n"), sc.slice(0, 600));
    check("…P n712: B67' · u · B70' · S90 · S90 — started 0 of the last 3 (2 of 5) — ROTATED … · TONIGHT: starts (the ask: Phillips over 44.5 passes)",
      has(sc, "  P n712 (midfielder): B67' · u · B70' · S90 · S90 — started 0 of the last 3 (2 of 5) — ROTATED: out of the eleven in his recent matches after starting the ones before · TONIGHT: starts"), sc);
    check('…P n708: S67 · S90 · S70 · u · u — started 3 of the last 3 (3 of 5) · TONIGHT: on the bench', has(sc, '  P n708 (midfielder): S67 · S90 · S70 · u · u — started 3 of the last 3 (3 of 5) · TONIGHT: on the bench'), sc);
    check("…the keepers: P n701 '-' in the newest (not in the squad: the bench lists 5) — not in the eleven last time; P n720 'u' on the bench, started last time — his first start in these",
      has(sc, '  P n701 (keeper): - · S90 · S90 · S90 · S90 — started 2 of the last 3 (4 of 5) — not in the eleven last time · TONIGHT: starts') && has(sc, '  P n720 (keeper): S90 · u · u · u · u — started 1 of the last 3 (1 of 5) — started last time, his first start in these · TONIGHT: not in the squad'), sc);
    const short = { gameBoxScore: { teamBoxScores: [{ ...tonight.gameBoxScore.teamBoxScores[0], bench: [{ ...P(708), position: 'M' }] }, tonight.gameBoxScore.teamBoxScores[1]] } };
    const scS = sec(asked(mkD({ deep, metas, flow, stats: short })), 'STARTER CONFIRMATION');
    check('…a bench Real lists short (1 name): P n711 "not in the eleven" — never "not in the squad"', has(scS, '  P n711 (forward): S75 · S75 · S75 · S75 · S75 — started 3 of the last 3 (5 of 5) · TONIGHT: not in the eleven') && !/TONIGHT: not in the squad/.test(scS), scS);
    check("…P n711 left out tonight: TONIGHT: not in the squad; P n713 a substitute (on 4 times in these 5)", has(sc, '  P n711 (forward): S75 · S75 · S75 · S75 · S75 — started 3 of the last 3 (5 of 5) · TONIGHT: not in the squad') && has(sc, "  P n713 (forward): B80' · B75' · B85' · B60' · B80' — started 0 of the last 3 (0 of 5) — a substitute · TONIGHT: on the bench"), sc);
    const sc0 = sec(asked(mkD({ deep, metas, flow })), 'STARTER CONFIRMATION');
    check("…before the line-ups: \"tonight's eleven not posted yet\", no TONIGHT marks", has(sc0, "ATA (last 5 read in full, newest first; tonight's eleven not posted yet)") && !/TONIGHT/.test(sc0) && clean(sc0), sc0.slice(0, 300));
  }

  // ===================================================================== TACKLE RATE BY GAME STATE
  {
    const tr = sec(pre, 'TACKLE RATE BY GAME STATE');
    // 706: 1 2 1 0 3 1 — 1+ in 5 of 6, 2+ in 2, 3+ in 1; a 2nd in 2 of 5 = 40%; 8 in 540' = 1.3 a 90; under 45% of the ball (i 0, 2, 5) 1, 1, 1 →
    // 1.0 (3), 55%+ (i 1, 4) 2, 3 → 2.5 (2); ahead at half-time (i 0, 1) 1.5, level (i 2, 3) 0.5, behind (i 4, 5) 2.0
    check('TACKLE RATE BY GAME STATE (the ask: Himad Abdelli Tackles over 1.5): P n706 1 2 1 0 3 1 — of the matches with 1, a 2nd in 40% · 1.3 a 90 · by the ball and the score at half-time',
      has(tr, "  P n706 (midfielder): 1 2 1 0 3 1 — 1+ in 5 of 6, 2+ in 2, 3+ in 1; of the matches with 1, a 2nd in 40% · 1.3 a 90 · by his side's share of the ball: under 45% of the ball 1.0 (3), 55%+ 2.5 (2) · by the score at half-time: ahead at half-time 1.5 (2), level at half-time 0.5 (2), behind at half-time 2.0 (2) · TONIGHT: starts"), tr);
    // live, 60' in: Real's box has P n706 on 2 tackles in 60', and ATA's chances created so far 1 + 2 = 3
    const lst = { ...tonight, playerBoxScores: [row(706, 'M', { min: 60, tkl: 2, cc: 1 }), row(709, 'F', { min: 60, tkl: 0, cc: 2 })] };
    const LV = asked(mkD({ deep, metas, flow, stats: lst, extra: { pbp }, live: true, period: 2, periodName: '2nd Half', trm: 60, score: [1, 1] }), { pbp: lg });
    check("…live: P n706 · TONIGHT: starts · TONIGHT 2 in 60'; CREATOR SPLIT's ATA line · TONIGHT 3 so far", has(sec(LV, 'TACKLE RATE BY GAME STATE'), "behind at half-time 2.0 (2) · TONIGHT: starts · TONIGHT 2 in 60'") && has(sec(LV, 'CREATOR SPLIT'), 'forwards 52% · TONIGHT 3 so far\n'), [sec(LV, 'TACKLE RATE BY GAME STATE').slice(0, 900), sec(LV, 'CREATOR SPLIT').slice(0, 900)]);
    check('…P n702 two every match first (2.0 a 90); no keeper, nobody with no tackle', /\nATA \(last 6 read in full, matches of 45'\+, newest first\):\n {2}P n702 \(defender\): 2 2 2 2 2 2 — 1\+ in 6 of 6, 2\+ in 6, 3\+ in 0; of the matches with 1, a 2nd in 100% · 2\.0 a 90/.test(tr) && !/keeper|P n709/.test(tr) && clean(tr), tr);
  }

  // ===================================================================== CREATOR SPLIT
  {
    const cs = sec(pre, 'CREATOR SPLIT');
    // T = 709 12 + 706 6 + 703 3 + 712 4 + 713 2 = 27 in 6 matches (4.5): defenders 3 (11%), midfielders 10 (37%), forwards 14 (52%)
    check('CREATOR SPLIT (the ask: Morgan over 1.5 chances created): ATA 4.5 chances created a match — defenders 11%, midfielders 37%, forwards 52%', has(cs, '\nATA (last 6 read in full): 4.5 chances created a match — defenders 11%, midfielders 37%, forwards 52%\n'), cs);
    check('…P n709 first: 2.0 a 90, 44% of the side\'s — as a starter (6) 2.0 a 90, 1+ in 6 of 6, 2+ in 6 · big chances created 6, xA 0.20 a 90 · TONIGHT: starts',
      has(cs, "\n  P n709 (forward): 2.0 a 90, 44% of the side's — as a starter (6) 2.0 a 90, 1+ in 6 of 6, 2+ in 6 · big chances created 6, xA 0.20 a 90 · TONIGHT: starts\n"), cs);
    // 712: 4 in 313' (1.2 a 90), 15%; as a starter (3) 3 in 270' = 1.0, 1+ in 2 of 3, 2+ in 1; off the bench (2) 1 in 43'
    check("…P n712 second: 1.2 a 90, 15% — as a starter (3) 1.0 a 90, 1+ in 2 of 3, 2+ in 1; off the bench (2) 1 in 43'", has(cs, "\n  P n712 (midfielder): 1.2 a 90, 15% of the side's — as a starter (3) 1.0 a 90, 1+ in 2 of 3, 2+ in 1; off the bench (2) 1 in 43' · big chances created 0, xA 0.00 a 90 · TONIGHT: starts\n"), cs);
    check('…then P n706 (1.0) and P n703 (0.5); 713 (70 minutes) is no row', /P n706 \(midfielder\): 1\.0 a 90, 22% of the side's[^\n]*\n {2}P n703 \(defender\): 0\.5 a 90, 11% of the side's — as a starter \(6\) 0\.5 a 90, 1\+ in 3 of 6, 2\+ in 0/.test(cs) && !/P n713/.test(cs) && clean(cs), cs);
  }

  // ===================================================================== LATE SHOT-ON-TARGET SURGE
  {
    const ls = sec(pre, 'LATE SHOT-ON-TARGET SURGE');
    check("LATE SHOT-ON-TARGET SURGE (the ask: Meyer under 2.5 saves): the league's 20 level at 75' — 1.00 on target after it (40 sides)", has(ls, "\nAll soccer matches on file played by play (20): a side's shots on target from 75' (added time in) by its score then — level 1.00 (40)"), ls);
    check("…ATA by its score at 75': 2+ down (2) 3.00 on target, 7.00 shots — faced 1.00 · level · 1 up · 2+ up (faced 3.00); its usual 1.40, faced 1.60",
      has(ls, "\nATA (last 5 play by play; its usual from 75': 1.40 on target, faced 1.60): 2+ down (2) 3.00 on target, 7.00 shots — faced 1.00 · level (1) 1.00 on target, 3.00 shots — faced 1.00 · 1 up (1) 0.00 on target, 2.00 shots — faced 2.00 · 2+ up (1) 0.00 on target, 1.00 shots — faced 3.00"), ls);
    check('…its keepers: P n701 the usual (5 starts) faced 4.0, 3.0 saves · P n720 a stand-in (1 start) faced 6.0, 4.0 saves · TONIGHT in goal: P n701, the usual',
      has(ls, '\n  its keepers (last 6 read in full): P n701 the usual (5 starts): faced 4.0 on target a match, 3.0 saves · P n720 a stand-in (1 start): faced 6.0 on target a match, 4.0 saves · TONIGHT in goal: P n701, the usual') && clean(ls), ls);
    const live = sec(asked(mkD({ deep, metas, flow, stats: tonight, extra: { pbp }, live: true, period: 2, periodName: '2nd Half', trm: 70, score: [0, 2] }), { pbp: lg }), 'LATE SHOT-ON-TARGET SURGE');
    check("…live at 70', ATA (away tonight) 0-2: TONIGHT at 70': ATA 2 down", has(live, "\nTONIGHT at 70': ATA 2 down"), live.slice(-200));
    const l59 = sec(asked(mkD({ deep, metas, flow, extra: { pbp }, live: true, period: 2, periodName: '2nd Half', trm: 59, score: [0, 2] }), { pbp: lg }), 'LATE SHOT-ON-TARGET SURGE');
    check("…at 59': no TONIGHT line yet", !!l59 && !/TONIGHT at/.test(l59), l59.slice(-200));
    const l19 = sec(asked(mkD({ deep, metas, flow, extra: { pbp } }), { pbp: lg.slice(0, 19) }), 'LATE SHOT-ON-TARGET SURGE');
    check('…19 league matches: no league line (ATA\'s own rows still)', has(l19, "\nATA (last 5 play by play;") && !/All soccer matches on file/.test(l19), l19.slice(0, 300));
  }

  // ===================================================================== PLAYER COUNTS BY START & ROLE
  {
    const pc = sec(pre, 'PLAYER COUNTS BY START & ROLE');
    // 712 in his 3 starts: shots 2, 1, 3 → 2 (2–3), 3 of 3 with 1+, 2 with 2+ · on target 1, 0, 2 → 1 (1–2) · passes 50, 44, 60 → 50 (47–55) ·
    // tackles 1, 2, 0 → 1 (1–2) · chances created 2, 1, 0 → 1 (1–2); off the bench (2, 23' and 20' → ~22'): shots 0.5, passes 9.0, tackles 0.5, chances created 0.5
    check('PLAYER COUNTS BY START & ROLE (SHOTS IN DETAIL and POSSESSION & PASSES per player): P n712 as a starter (3, ~90\') and off the bench (2, ~22\')',
      has(pc, "\n  P n712 (midfielder) — as a starter (3, ~90'): shots 2 (2–3), 1+ in 3 of 3, 2+ in 2 · on target 1 (1–2), 1+ in 2 of 3, 2+ in 1 · passes 50 (47–55) · tackles 1 (1–2) · chances created 1 (1–2), 1+ in 2 of 3, 2+ in 1 · off the bench (2, ~22'): shots 0.5, passes 9.0, tackles 0.5, chances created 0.5 a match · TONIGHT: starts"), pc);
    check('…P n709 every start the same: shots 1 (1–1), passes 40 (40–40), chances created 2 (2–2); no keeper; P n708 (227 starter minutes) the 11th: no row',
      has(pc, "\n  P n709 (forward) — as a starter (6, ~90'): shots 1 (1–1), 1+ in 6 of 6, 2+ in 0 · passes 40 (40–40) · chances created 2 (2–2), 1+ in 6 of 6, 2+ in 6 · TONIGHT: starts") && !/keeper|P n701|P n708/.test(pc) && clean(pc), pc);
  }
  check('the five new sections are there; no odds field read, nothing crashed, clean', ['STARTER CONFIRMATION', 'TACKLE RATE BY GAME STATE', 'CREATOR SPLIT', 'LATE SHOT-ON-TARGET SURGE', 'PLAYER COUNTS BY START & ROLE'].every(n => sec(pre, n)) && oddsRead.size === 0 && !crashed().length && clean(pre), [...oddsRead, ...crashed()]);

  // ===================================================================== SUBSTITUTIONS (deepened): 2nd-half subs, bench scorers
  {
    const sb = sec(more(mkD({ deep, metas, flow })), 'SUBSTITUTIONS');
    // the five matches with changes: 2nd-half subs 2, 1 (714's 45'+2 is the 1st half's), 2, 1, 1 → 1.4 a match; goals 1, 0, 1, 0, 0 → 0.40;
    // assists 0, 0, 0, 1, 0 → 0.20; on target 1, 1, 2, 0, 0 → 0.8; chances created 1, 0, 0, 2, 0 → 0.6; scored in 2 of 5, scored or set up in 3
    check("SUBSTITUTIONS (the ask: REN 2nd Half Goals Under 1.5): ATA's 2nd-half subs 1.4 a match — 0.40 goals, 0.20 assists, 0.8 on target, 0.6 chances created; one scored in 2 of 5, scored or set one up in 3",
      has(sb, "\n  ATA's 2nd-half subs (on at 46' or later, last 5 with substitution minutes): 1.4 a match — between them 0.40 goals, 0.20 assists, 0.8 shots on target, 0.6 chances created a match; one of them scored in 2 of 5, scored or set one up in 3"), sb);
    check('…SUB SCORERS (the ask: B. Dia goals under 0.5): P n713 F scored in 2 of 5 off the bench (2 goals, 4 on target) · P n712 M scored in 0 of 2; nothing crashed', has(sb, '\n  ATA off the bench, scoring: P n713 F scored in 2 of 5 off the bench (2 goals, 4 on target) · P n712 M scored in 0 of 2 off the bench (0 goals, 0 on target)') && clean(sb) && !crashed().length, [sb, crashed()]);
  }

  // ===================================================================== PENALTIES & SET-PIECE TAKERS (deepened): given / gave away, up to 20
  {
    const pk = (sm, s) => ({ a: 990, h: A, P: 2, rf: [0, 0], pk: sm, gl: [], s });
    const own = [pk([['h', 709, 1, 30]]), pk([['h', 709, 0, 50], ['a', 0, 1, 70]]), pk([]), pk([['a', 0, 1, 20]]), pk([]), pk([]), pk([]), pk([])];
    const pen = sec(states(mkD({ deep, metas }), { pbp: own }), 'PENALTIES & SET-PIECE TAKERS');
    check('PENALTIES (the ask: ROM to win — PENALTY WON RATE): ATA in its 8 matches on file: given a penalty in 2 (25%) — 2 taken, 1 scored · gave one away in 2 (25%) — 2 taken against it, 2 scored',
      has(pen, '\nATA in its 8 matches on file play by play: given a penalty in 2 (25%) — 2 taken, 1 scored · gave one away in 2 (25%) — 2 taken against it, 2 scored') && !/LEC in its/.test(pen) && clean(pen)
      && !/ATA in its/.test(states(mkD({ deep, metas }), { pbp: own.slice(0, 4) })), pen); // (4 matches: no such line)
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
    const rr = sec(asked(mkD({ deep: deep2, metas: mk2(i => AGO[i]), stats: tn2 })), 'SHORT REST & ROTATION');
    check("SHORT REST & ROTATION's ATTACK REFRESH (the ask: WAT Under 4.5 shots on target): with 2+ forwards new (3) 1.0 goals, 3.0 on target, 9.0 shots · unchanged (3) 2.0, 6.0, 14.0 · TONIGHT 1 forward new (609 against the newest's 621–623)",
      has(rr, `ATA (last 6 read in full): after under 5 days' rest (3) 1.0 goals, 3.0 on target, 9.0 shots, 3.0 changes to the eleven · after 5½+ days (3) 2.0 goals, 6.0 on target, 14.0 shots, 0.0 changes to the eleven · TONIGHT 1.0 days since its last listed match — a quick turnaround${ATT} · TONIGHT 1 forward new to the eleven against its last match`), rr);
    const rw = sec(asked(mkD({ deep: deep2, metas: mk2(i => 7 * i + 1) })), 'SHORT REST & ROTATION');
    check('…a week apart every time (no rest split): the attack line alone; no eleven tonight, no TONIGHT', has(rw, `\nATA (last 7 read in full)${ATT}`) && !/TONIGHT/.test(rw) && clean(rw), rw);
    const metasM = mk2(i => AGO[i]); for (const g of Object.values(deep2)) for (const b of g.playerBoxScores) b.position = 'M';
    const rm = sec(asked(mkD({ deep: deep2, metas: metasM })), 'SHORT REST & ROTATION');
    check('…no forward listed in the boxes: no ATTACK REFRESH, the rest line as before (its header names ATTACK REFRESH)', has(rm, "after under 5 days' rest (3) 1.0 goals") && !/ATTACK REFRESH: with/.test(rm) && /; ATTACK REFRESH: its matches with 2\+ forwards new/.test(rm), rm);
  }

  // ===================================================================== READING_SYSTEM, FIX_BUILT: the asks filed under the sections
  {
    const RS = S.READING_SYSTEM, soc = (RS.split('\n').find(l => /^\s*· Soccer/.test(l)) || '');
    const NEW = ['STARTER CONFIRMATION', 'PLAYER COUNTS BY START & ROLE', 'TACKLE RATE BY GAME STATE', 'CREATOR SPLIT', 'LATE SHOT-ON-TARGET SURGE'];
    const miss = [...NEW, 'SUBSTITUTIONS also', 'PENALTIES also', 'ATTACK REFRESH'].filter(n => !soc.includes('Also (1.69):') || !soc.slice(soc.indexOf('Also (1.69):')).includes(n));
    check("READING_SYSTEM's soccer bullet: an \"Also (1.69):\" clause names each new and deepened section", !miss.length, miss);
    const k = a => S.readingKey(a, []);
    // the report's asks (v1.68.0 → a record marked 12) and the take-deeper asks it named
    const ASKS = [['STARTER CONFIRMATION', 'STARTER CONFIRMATION'], ['STARTING CONFIRMATION', 'STARTER CONFIRMATION'], ['ROTATION RISK', 'STARTER CONFIRMATION'], ['TACKLE RATE BY GAME STATE', 'TACKLE RATE BY GAME STATE'],
      ['CREATOR SPLIT', 'CREATOR SPLIT'], ['LATE SHOT-ON-TARGET SURGE', 'LATE SHOT-ON-TARGET SURGE'], ['SUB SCORERS', 'SUBSTITUTIONS'], ['PENALTY WON RATE', 'PENALTIES & SET-PIECE TAKERS'], ['ATTACK REFRESH', 'SHORT REST & ROTATION'], ['PLAYER COUNTS BY START & ROLE', 'PLAYER COUNTS BY START & ROLE']];
    const bad = ASKS.filter(([a, to]) => S.fixCover(k(a), 'soccer', 12) !== to).map(([a, to]) => `${a} → ${S.fixCover(k(a), 'soccer', 12)} (not ${to})`);
    const leak = ASKS.flatMap(([a, to]) => ['nba', 'nhl', 'nfl', 'mlb', 'tennis', 'golf'].filter(o => S.fixCover(k(a), o, 12) === to).map(o => `${o} ${a}`));
    check(`the report's ${ASKS.length} soccer asks are filed under the sections that hold them (a record marked 12; FIX_BUILT_V 13 since the merge), in no other sport`, S.FIX_BUILT_V >= 13 /* (the merge bumped it once; 1.70.12 (p) made it 14 — PERIOD SHARES) */ && !bad.length && !leak.length, [...bad, ...leak]);
    const firstOf = a => (S.FIX_BUILT.find(b => b.sports.has('soccer') && b.re.test(k(a))) || {}).to || null;
    const shadow = ASKS.filter(([a, to]) => a !== to && firstOf(a) !== to).map(([a]) => `${a} → ${firstOf(a)}`);
    const OWN = ['SUBSTITUTIONS', 'SHOTS IN DETAIL', 'POSSESSION & PASSES'].filter(n => S.fixCover(n, 'soccer', 12) != null);
    check("…no earlier row takes any of the aliases, and the take-deeper asks under a section's own name (SUBSTITUTIONS, SHOTS IN DETAIL, POSSESSION & PASSES) stay one", !shadow.length && !OWN.length, [...shadow, ...OWN]);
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
