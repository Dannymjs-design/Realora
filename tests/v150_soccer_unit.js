// 1.50 — the soccer readings the misses asked for in the report after 1.49: RED CARDS & TEN MEN, BOOKED STARTERS & EARLY EXITS and
// END-OF-HALF GOALS (new); CARDS BY SCORE & POSSESSION, REFEREE & LATE CARDS, SHOTS ON TARGET & SAVES and TRAILING-SIDE PRESSURE
// (deepened); the play-by-play fields they read (each sending-off's minute and the score at it — rc —, the man state — mx —, the carded
// player beside each card — cd); the asks filed under them. Each section's numbers are worked out by hand from made-up data shaped like
// Real's (the listed games carry odds fields in a Proxy that records any read). Plain Node, the real script through tests/_script.js.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

// the FIX_BUILT rows this build proposes (the caller adds them to the script with FIX_BUILT_V 6): checked here as data, through the
// script's own row reading (inserted into a copy of its text) and fixCover
const ROWS = [
  "    ['soccer', 'RED CARDS & TEN MEN', 'RED-CARD (SCENARIO|IMPACT|SPLITS?|EFFECT)S? | TEN-MAN (SPLITS?|SCENARIOS?|EFFECT|OUTPUT) | (MAN|PLAYER) (ADVANTAGE|DOWN|UP)( SPLITS?| EFFECT)? | SENDING-OFF (IMPACT|EFFECT|SPLITS?)', 6],",
  "    ['soccer', 'CARDS BY SCORE & POSSESSION', 'CARDS BY POSSESSION AND MAN ADVANTAGE | CARDS BY (MAN ADVANTAGE|MEN ON THE PITCH|MAN STATE)', 5],",
  "    ['soccer', 'BOOKED STARTERS & EARLY EXITS', 'EARLY-EXIT (RISK|RATE) | EARLY (EXIT|HOOK)S?( RISK| RATE)? | BOOKED-PLAYER (EXITS?|SUBSTITUTIONS?|MINUTES) | BOOKED STARTERS?( MINUTES| EXITS?)?', 6],",
  "    ['soccer', 'SHOTS ON TARGET & SAVES', 'SHOT-ON-TARGET (RATE|SHARE|ACCURACY|PERCENTAGE) | SHOT ACCURACY | (SOT|ON-TARGET) (RATE|SHARE|ACCURACY) | BLOCKED-SHOT (SHARE|RATE)', 5],",
  "    ['soccer', 'END-OF-HALF GOALS', 'LATE-FIRST-HALF GOALS? | (GOALS?|SCORING|CONCEDING) BEFORE (THE BREAK|HALF-TIME|HALFTIME) | LAST N MINUTES OF THE 1ST HALF', 6],",
  "    ['soccer', 'TRAILING-SIDE PRESSURE', 'CORNERS (WHEN |WHILE )?(LEADING|TRAILING|BEHIND|AHEAD|LEVEL)( VS (LEADING|TRAILING|BEHIND|AHEAD|LEVEL))*', 1],",
];
const FILE = path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), AT = "    ['ufc', 'STRIKES & TAKEDOWNS PER MINUTE'";

const S = load(['askedReadings', 'stateReadings', 'pbpSummary', 'diag', 'RED_CARD'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, opp = 900 + id) => watch({ id, sport: 'soccer', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -0.5, overUnder: 2.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport: o.sport || 'soccer', season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const states = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);
// a team box (side `t`) with Real's columns, and a match read in full: A (away unless `home`) against `opp`
const tbox = (t, o) => ({ teamId: t, statValues: sv(o.sv || {}), lineup: o.lineup, bench: o.bench, subMinutes: o.subMinutes });
const full = (A0, B0, o = {}) => ({ gameBoxScore: { teamBoxScores: [A0, B0] }, playerBoxScores: o.players || [], metadata: { scorers: o.scorers || {}, details: o.details || [] } });
const st5 = (m, g = [0, 0, 0, 0, 0]) => ({ m, s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g });

(async () => {
  // ===================================================================== the play-by-play summary's new fields (the real pbpSummary)
  {
    const g = { id: 8, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true };
    const sp = (seq, per, m, team, type, label, extra = {}) => ({ sequence: seq, period: per, timeRemainingMinutes: m, timeRemainingSeconds: 0, teamId: team, type, label, ...extra });
    // ATA booked (501) at 20', ATA scores at 30' (1-0), LEC's 601 sent off at 40', ATA shoots at 50' (on target) and 60' (off), LEC at 70', ATA scores at 80' (2-0)
    const plays = [sp(1, 1, 20, A, 'Card', 'Yellow Card', { primaryPlayerId: 501 }), sp(2, 1, 30, A, 'Goal', 'goal', { points: 1, awayTeamScore: 1, homeTeamScore: 0 }), sp(3, 1, 40, H, 'Card', 'Red Card', { primaryPlayerId: 601 }),
      sp(4, 2, 50, A, 'ShotOnGoal', 'shot'), sp(5, 2, 60, A, 'ShotOffTarget', 'shot wide'), sp(6, 2, 70, H, 'ShotOnGoal', 'shot'), sp(7, 2, 80, A, 'Goal', 'goal', { points: 1, awayTeamScore: 2, homeTeamScore: 0 })];
    const sm = S.pbpSummary({ game: g, plays }, 'soccer');
    check('pbpSummary (soccer): cd keeps the carded player beside the minute and kind (ATA [20, Y, 501], LEC [40, R, 601])', sm?.x?.a?.cd?.[0]?.join() === '20,Y,501' && sm?.x?.h?.cd?.[0]?.join() === '40,R,601', sm?.x?.a?.cd);
    check('…rc: the sending-off\'s minute, side and the score at it — [40, h, 1, 0]', JSON.stringify(sm?.rc) === '[[40,"h",1,0]]', sm?.rc);
    // ATA's view: 11 v 11 0–40', a man up 40–90' · LEC's: a man down 40–90'
    check('…mx (ATA): minutes [40, 0, 50], shots [1, 0, 3], on target [1, 0, 2], goals [1, 0, 1], cards [1, 0, 0]', sm?.mx && sm.mx.a.m.join() === '40,0,50' && sm.mx.a.s.join() === '1,0,3' && sm.mx.a.o.join() === '1,0,2' && sm.mx.a.g.join() === '1,0,1' && sm.mx.a.c.join() === '1,0,0', sm?.mx?.a);
    check('…mx (LEC): minutes [40, 50, 0], a shot on target a man down, the red itself counted at 11 v 11', sm?.mx && sm.mx.h.m.join() === '40,50,0' && sm.mx.h.s.join() === '0,1,0' && sm.mx.h.o.join() === '0,1,0' && sm.mx.h.c.join() === '1,0,0', sm?.mx?.h);
    const sm0 = S.pbpSummary({ game: { ...g, id: 9 }, plays: [sp(1, 1, 30, A, 'Goal', 'goal', { points: 1, awayTeamScore: 1, homeTeamScore: 0 })] }, 'soccer');
    check('…a match with no red: rc is [] and no mx (the whole match at 11 v 11 — st\'s sums); pv soccer\'s own (2 since 1.84.45; the red cards moved it nowhere)', Array.isArray(sm0?.rc) && !sm0.rc.length && !sm0.mx && sm0.pv === 2, { rc: sm0?.rc, mx: sm0?.mx, pv: sm0?.pv });
    const nh = S.pbpSummary({ game: { ...g, id: 10 }, plays: [{ sequence: 1, period: 1, timeRemainingMinutes: 10, timeRemainingSeconds: 0, teamId: A, type: 'Goal', points: 1, awayTeamScore: 1, homeTeamScore: 0 }] }, 'nhl');
    check('…hockey\'s summary gets neither', nh && nh.rc === undefined && nh.mx === undefined, nh && Object.keys(nh));
  }

  // ===================================================================== RED CARDS & TEN MEN
  {
    // ATA (away) in 8 matches read in full: sent off at 34' (lost 0-2) and 50' (drew 1-1), the other side sent off at 67' (ATA won 2-0)
    const deep = {}, metas = [];
    const res = [[0, 2, { away: [{ name: 'X', minutes: ["34'"], playerId: 504 }] }, 1], [1, 1, { away: [{ name: 'Y', minutes: ["50'"] }] }, 1], [2, 0, { home: [{ name: 'Z', minutes: ["67'"] }] }, 0], [1, 0], [0, 0], [3, 1], [1, 2], [0, 1]];
    res.forEach(([us, them, rc, mineRed], k) => { const id = 200 + k; metas.push(metaRow(id, A, false, us, them, k + 1));
      deep[id] = full(tbox(A, { sv: { sot: 4, chance: 10, yellow: 2, red: mineRed || 0, pos: 50 } }), tbox(900 + id, { sv: { sot: 3, chance: 9, yellow: 1, red: rc?.home ? 1 : 0, pos: 50 } }), { scorers: { redCards: rc || {} } }); });
    // ATA play by play (summaries saved from 1.50 on): 4 matches with ATA a man down from 60' to 90'
    const pbp = {};
    for (let i = 0; i < 4; i++) pbp[300 + i] = { a: A, h: 900 + i, P: 2, rf: [1, 1], gl: [], x: { a: {}, h: {} }, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) }, rc: [[60, 'a', 0, 0]],
      mx: { a: { m: [60, 30, 0], s: [6, 3, 0], o: [2, 1, 0], x: [0.6, 0.3, 0], g: [1, 0, 0], c: [2, 2, 0] }, h: { m: [60, 0, 30], s: [5, 0, 6], o: [2, 0, 3], x: [0.5, 0, 0.9], g: [0, 0, 1], c: [1, 0, 0] } } };
    // LEC: one older summary (no rc): its 30' red placed from the cards, the quarter-hours shared out
    pbp[400] = { a: 950, h: H, P: 2, rf: [1, 0], gl: [[50, 'a', null, []]], st: { a: st5([0, 0, 50, 40, 0]), h: st5([0, 40, 50, 0, 0]) },
      x: { a: { q: [2, 2, 2, 2, 2, 2], qo: [1, 1, 1, 1, 1, 1], qx: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], cd: [[10, 'Y']] }, h: { q: [3, 3, 3, 3, 3, 3], qo: [1, 1, 1, 1, 1, 1], qx: [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], cd: [[30, 'R'], [70, 'Y']] } } };
    oddsRead.clear();
    const rd = sec(asked(mkD({ metas, deep, extra: { pbp } })), 'RED CARDS & TEN MEN');
    check('RED CARDS & TEN MEN (ATA): sent off in 2 (34\', 50\') — won 0, drew 1, lost 1 · the other side sent off in 1 (67\') — won 1, drew 0, lost 0',
      /ATA \(last 8 read in full\): sent off in 2 \(34', 50'\) — won 0, drew 1, lost 1 · the other side sent off in 1 \(67'\) — won 1, drew 0, lost 0/.test(rd), rd);
    // 4 × (60', 30'): 11 v 11 240' — 24 shots, 8 on target, 2.4 xG, 4 scored, 0 conceded; a man down 120' — 12, 4, 1.2, 0 scored, 4 conceded (LEC's goals a man up)
    check('…by the men on the pitch: 11 v 11 (240\') 1.50 shots, 0.50 on target, 0.15 xG per 15 — 1.5 scored, 0.0 conceded · a man down (120\') 1.50, 0.50, 0.15 — 0.0 scored, 3.0 conceded',
      /by the men on the pitch \(last 4 play by play\): 11 v 11 \(240'\): 1\.50 shots, 0\.50 on target, 0\.15 xG per 15 — 1\.5 scored, 0\.0 conceded per 90 · a man down \(120'\): 1\.50 shots, 0\.50 on target, 0\.15 xG per 15 — 0\.0 scored, 3\.0 conceded per 90/.test(rd), rd);
    // LEC's older summary, rebuilt: 11 v 11 0–30' (k = 90/90: the shots of two quarter-hours, 6), a man down 30–90' (12 shots, 4 on target, 1.2 xG; ATA's 50' goal conceded)
    check('…an older summary rebuilt from its cards\' minutes (LEC): 11 v 11 (30\') 3.00 shots · a man down (60\') 3.00 shots, 1.00 on target, 0.30 xG — 0.0 scored, 1.5 conceded, said to be an estimate',
      /LEC: by the men on the pitch \(last 1 play by play; 1 with a red rebuilt from the cards' minutes and the quarter-hours — an estimate\): 11 v 11 \(30'\): 3\.00 shots, 1\.00 on target, 0\.30 xG per 15 — 0\.0 scored, 0\.0 conceded per 90 · a man down \(60'\): 3\.00 shots, 1\.00 on target, 0\.30 xG per 15 — 0\.0 scored, 1\.5 conceded per 90/.test(rd), rd);
    check('…clean, no odds field of the listed games read', clean(rd) && oddsRead.size === 0, [...oddsRead]);

    // the league: 40 matches, 10 with a red (the away side at 60', level 0-0: five lost, five drew)
    const pool = [];
    for (let i = 0; i < 30; i++) pool.push({ a: 5000 + i, h: 6000 + i, P: 2, rf: [1, 1], rc: [], x: { a: {}, h: {} }, st: { a: { m: [0, 0, 90, 0, 0], s: [0, 0, 9, 0, 0], o: [0, 0, 3, 0, 0], x: [0, 0, 0.9, 0, 0], g: [0, 0, 1, 0, 0] }, h: { m: [0, 0, 90, 0, 0], s: [0, 0, 9, 0, 0], o: [0, 0, 3, 0, 0], x: [0, 0, 0.9, 0, 0], g: [0, 0, 1, 0, 0] } } });
    for (let i = 0; i < 10; i++) { const drew = i < 5; pool.push({ a: 7000 + i, h: 8000 + i, P: 2, rf: drew ? [1, 1] : [0, 1], rc: [[60, 'a', 0, 0]], x: { a: {}, h: {} }, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) },
      mx: { a: { m: [60, 30, 0], s: [6, 2, 0], o: [2, 1, 0], x: [0.6, 0.2, 0], g: [0, drew ? 1 : 0, 0], c: [1, 1, 0] }, h: { m: [60, 0, 30], s: [6, 0, 5], o: [2, 0, 2], x: [0.6, 0, 0.6], g: [0, 0, 1], c: [1, 0, 0] } } }); }
    const lg = sec(asked(mkD({ metas, deep, extra: { pbp } }), { pbp: pool }), 'RED CARDS & TEN MEN');
    // 11 v 11: 6600' (30·180 + 10·120), 660 shots, 220 on target, 66 xG, 60 goals each way · a man down 300': 20, 10, 2, 5 scored, 10 conceded · a man up: 50, 20, 6, 10 scored, 5 conceded
    check('…the league: a red in 10 of 40 (25%), the first at a median 60\'', /All soccer matches on file play by play \(40\): a red in 10 of 40 \(25%\), the first at a median 60'/.test(lg), lg);
    check('…11 v 11 (6600\') 1.50 shots, 0.50 on target, 0.15 xG — 0.8 / 0.8 · a man down (300\') 1.00, 0.50, 0.10 — 1.5 scored, 3.0 conceded · a man up (300\') 2.50, 1.00, 0.30 — 3.0, 1.5',
      /11 v 11 \(6600'\): 1\.50 shots, 0\.50 on target, 0\.15 xG per 15 — 0\.8 scored, 0\.8 conceded per 90 · a man down \(300'\): 1\.00 shots, 0\.50 on target, 0\.10 xG per 15 — 1\.5 scored, 3\.0 conceded per 90 · a man up \(300'\): 2\.50 shots, 1\.00 on target, 0\.30 xG per 15 — 3\.0 scored, 1\.5 conceded per 90/.test(lg), lg);
    // goals per 90: 11 v 11 60·90/6600 = 0.818, a man down 1.5 → 1.83x, a man up 3.0 → 3.67x; the model's own multipliers beside them
    check('…a man down 1.83x the 11 v 11 goals, a man up 3.67x (the goals model takes ' + S.RED_CARD.join('x and ') + 'x)', lg.includes(`→ a man down 1.83x the 11 v 11 goals, a man up 3.67x (the goals model takes ${S.RED_CARD[0]}x and ${S.RED_CARD[1]}x)`), lg);
    check('…the side sent off first: level at the red (10) avoided defeat in 5', /the side sent off first: level at the red \(10\) avoided defeat in 5/.test(lg), lg);
    // a match that went past 90 (extra time — sm.P 3) is no match for the man state; Real's all-zero boxes are no matches either
    const pbpX = { ...pbp, 310: { ...pbp[300], P: 3, h: 999 } };
    const rx = sec(asked(mkD({ metas, deep, extra: { pbp: pbpX } })), 'RED CARDS & TEN MEN');
    check('…a match past 90 minutes left out of the man state (still "last 4 play by play")', /ATA[^\n]*\n  by the men on the pitch \(last 4 play by play\)/.test(rx), rx.slice(0, 400));
    const zero = {}; for (const [id, f] of Object.entries(deep)) zero[id] = full(tbox(A, { sv: { sot: 0, red: 0, yellow: 0 } }), tbox(900 + +id, { sv: { sot: 0, red: 0, yellow: 0 } }), { scorers: f.metadata.scorers });
    const rz = sec(asked(mkD({ metas, deep: zero })), 'RED CARDS & TEN MEN');
    check('…all-zero boxes: no "read in full" line (and no section with nothing else on file)', rz === '', rz.slice(0, 300));

    // live: LEC sent off at 58', 1-0 at 70'; tonight's summary has the man state since
    const stats = { gameBoxScore: { teamBoxScores: [tbox(A, { sv: { red: 0, yellow: 1, sot: 3 } }), tbox(H, { sv: { red: 1, yellow: 2, sot: 1 } })], periods: [] }, playerBoxScores: [], metadata: { scorers: { redCards: { home: [{ name: 'Z', minutes: ["58'"] }] } } } };
    const pbpNow = { a: A, h: H, P: 2, rf: [1, 0], gl: [[20, 'a', null, []]], x: { a: {}, h: {} }, st: { a: st5([0, 0, 20, 50, 0]), h: st5([0, 50, 20, 0, 0]) }, rc: [[58, 'h', 1, 0]],
      mx: { a: { m: [58, 0, 12], s: [5, 0, 3], o: [2, 0, 1], x: [0.5, 0, 0.4], g: [1, 0, 0], c: [1, 0, 0] }, h: { m: [58, 12, 0], s: [4, 1, 0], o: [1, 0, 0], x: [0.3, 0.1, 0], g: [0, 0, 0], c: [1, 1, 0] } } };
    const lv = sec(asked(mkD({ metas, deep, extra: { pbp, pbpNow }, live: true, period: 2, periodName: '2nd', trm: 70, score: [1, 0], stats })), 'RED CARDS & TEN MEN');
    check('…live: "TONIGHT: LEC sent off (58\') — ATA 11 v 10 LEC at ~70\' · with a man more or less so far: ATA 3 shots, 1 on target, xG 0.40, 0 goals in 12\', LEC 1 shots, 0 on target, xG 0.10, 0 goals in 12\'"',
      /TONIGHT: LEC sent off \(58'\) — ATA 11 v 10 LEC at ~70' · with a man more or less so far: ATA 3 shots, 1 on target, xG 0\.40, 0 goals in 12', LEC 1 shots, 0 on target, xG 0\.10, 0 goals in 12' — the rest of the match from the man-down and man-up rows above/.test(lv), lv.slice(-500));
    check('…the live line beneath the rows', lv.indexOf('TONIGHT') > lv.indexOf('ATA (last 8'), lv.slice(0, 120));
    const lv0 = sec(asked(mkD({ metas, deep, extra: { pbp, pbpNow: { ...pbpNow, rc: [], mx: undefined } }, live: true, period: 2, periodName: '2nd', trm: 70, score: [1, 0], stats: { ...stats, gameBoxScore: { ...stats.gameBoxScore, teamBoxScores: [tbox(A, { sv: { red: 0 } }), tbox(H, { sv: { red: 0 } })] }, metadata: {} } })), 'RED CARDS & TEN MEN');
    check('…no red tonight: no TONIGHT line', lv0 && !/TONIGHT/.test(lv0), lv0.slice(-200));

    // CARDS BY SCORE & POSSESSION — deepened: its cards per 90 by the men on the pitch (4 × 11 v 11 2 cards in 60', a man down 2 in 30')
    const cs = sec(asked(mkD({ metas, deep, extra: { pbp } }), { pbp: pool }), 'CARDS BY SCORE & POSSESSION');
    check('CARDS BY SCORE & POSSESSION (deepened, ATA): cards per 90 by the men on the pitch — 11 v 11 3.00 (240\'), a man down 6.00 (120\')',
      /its cards per 90 by the men on the pitch \(last 4 play by play\) — 11 v 11 3\.00 \(240'\), a man down 6\.00 \(120'\)/.test(cs), cs);
    // the league: 11 v 11 20 cards in 6600' = 0.27, a man down 10 in 300' = 3.00, a man up 0 in 300'
    check('…the league by the men on the pitch: 11 v 11 0.27, a man down 3.00 (300\'), a man up 0.00 (300\')', /All soccer matches on file play by play \(40\): cards per 90 a side by the men on the pitch — 11 v 11 0\.27, a man down 3\.00 \(300'\), a man up 0\.00 \(300'\)/.test(cs), cs);
    // every side of both sides' matches read in full by its share of the ball: 8 matches at 50% — ATA 2 or 3 cards (2 yellow + a red in one), the other 1 or 2
    const deepP = JSON.parse(JSON.stringify(deep)); let k = 0;
    for (const id of Object.keys(deepP)) { const t = deepP[id].gameBoxScore.teamBoxScores, lo = k < 4; t[0].statValues = sv({ sot: 4, chance: 10, yellow: lo ? 3 : 1, red: 0, pos: lo ? 35 : 60 }); t[1].statValues = sv({ sot: 3, chance: 9, yellow: lo ? 1 : 2, red: 0, pos: lo ? 65 : 40 }); k++; }
    const cp = sec(asked(mkD({ metas, deep: deepP })), 'CARDS BY SCORE & POSSESSION');
    // views: under 40% — ATA's 4 at 35% (3 cards); 40–49% — the other side's 4 at 40% (2); 50%+ — ATA's 4 at 60% (1) and the other side's 4 at 65% (1)
    check('…both sides\' matches by the share of the ball: under 40% 3.00 (4), 40–49% 2.00 (4), 50%+ 1.00 (8) · the match\'s cards 3.5 a match',
      /Both sides' matches read in full \(8, each side in them\): a side's cards a match by its share of the ball — under 40% 3\.00 \(4\), 40–49% 2\.00 \(4\), 50%\+ 1\.00 \(8\) · the match's cards 3\.5 a match/.test(cp), cp);
    const csl = sec(asked(mkD({ metas, deep, extra: { pbp, pbpNow }, live: true, period: 2, periodName: '2nd', trm: 70, score: [1, 0], stats })), 'CARDS BY SCORE & POSSESSION');
    check('…live: the TONIGHT line names the side a man down since 58\'', /TONIGHT: 1-0 at ~70'.* · LEC a man down since 58' — its "a man down" rows/.test(csl), csl.slice(-300));
    check('…clean, no odds field read', clean(cs + cp + csl + lv + lg) && oddsRead.size === 0, [...oddsRead]);
  }

  // ===================================================================== BOOKED STARTERS & EARLY EXITS
  {
    const deep = {}, metas = [], pbp = {}, P = id => ({ id, firstName: 'X', lastName: 'P' + id });
    const lineup = Object.fromEntries([...Array(11)].map((_, i) => [String(i + 1), P(501 + i)]));
    // 5 matches: 502 booked in all (off 55', 55', 46', 80', on to the end); 503 booked in the first two (off 50' in the first; off 70' unbooked in the third);
    // 504 sent off at 38' in the fourth; 505 off at 30' unbooked in the fifth; the keeper (slot 1) never counted
    const off = [{ 502: 55, 503: 50 }, { 502: 55 }, { 502: 46, 503: 70 }, { 502: 80 }, { 505: 30 }];
    for (let k = 0; k < 5; k++) { const id = 600 + k; metas.push(metaRow(id, A, false, 1, 1, k + 1));
      const players = [...Array(11)].map((_, i) => { const pid = 501 + i, y = pid === 502 || (pid === 503 && k < 2) ? 1 : 0, r = pid === 504 && k === 3 ? 1 : 0; return { teamId: A, playerId: pid, player: P(pid), position: i === 0 ? 'G' : 'M', statValues: sv({ yellow: y, red: r, min: 90 }) }; });
      const subMinutes = Object.fromEntries(Object.entries(off[k]).map(([pid, m]) => [pid, { subOffMinute: `${m}'` }]));
      deep[id] = full(tbox(A, { sv: { sot: 4, chance: 10, yellow: 2, pos: 50 }, lineup, subMinutes, bench: [] }), tbox(900 + id, { sv: { sot: 3, chance: 9, yellow: 1, pos: 50 } }),
        { players, scorers: { redCards: k === 3 ? { away: [{ name: 'X P504', minutes: ["38'"], playerId: 504 }] } : {} } });
      if (k < 3) pbp[id] = { a: A, h: 900 + id, x: { a: { cd: [[19, 'Y', 502]] }, h: {} } }; // (1.50 summaries: 502 booked before the break in the first three)
    }
    oddsRead.clear();
    const bs = sec(asked(mkD({ metas, deep, extra: { pbp } })), 'BOOKED STARTERS & EARLY EXITS');
    // carded: 502 ×5, 503 ×2, 504 ×1 = 8 — off before 60' 502 ×3 (55, 55, 46), 503 ×1, 504 (38') = 5; at the break 1; sent off 1 · not carded 42, off before 60' 1 (505 at 30')
    check('BOOKED STARTERS & EARLY EXITS (ATA): carded in 8 — off before 60\' in 5 (63%; 1 at the break; 1 sent off) · not carded: off before 60\' in 1 of 42 (2%)',
      /ATA \(last 5 read in full, 50 outfield starts\): carded in 8 — off before 60' in 5 \(63%; 1 at the break; 1 sent off\) · not carded: off before 60' in 1 of 42 \(2%\)/.test(bs), bs);
    check('…booked before the break where the play by play gives the minute (3): off before 60\' in 3', /booked before the break \(the play by play's minute, 3\): off before 60' in 3/.test(bs), bs);
    check('…card-prone starters: X P502 carded in 5 of 5 — off before 60\' in 3 of those, in 0 of the other 0 · X P503 carded in 2 of 5 — 1 of those, 0 of the other 3',
      /card-prone starters: X P502 carded in 5 of 5 starts — off before 60' in 3 of those, in 0 of the other 0 · X P503 carded in 2 of 5 starts — off before 60' in 1 of those, in 0 of the other 3/.test(bs), bs);
    check('…the keeper never counted, clean, no odds field read', !/P501/.test(bs) && clean(bs) && oddsRead.size === 0, [...oddsRead]);
    // live at 30': 502 booked at 23' (tonight's play by play) and still on; 503 booked and subbed off; 506 not booked
    const stats = { gameBoxScore: { teamBoxScores: [tbox(A, { sv: { yellow: 2 }, lineup, subMinutes: { 503: { subOffMinute: "28'" } } }), tbox(H, { sv: { yellow: 0 } })], periods: [] },
      playerBoxScores: [...Array(11)].map((_, i) => ({ teamId: A, playerId: 501 + i, player: P(501 + i), position: i === 0 ? 'G' : 'M', statValues: sv({ yellow: 501 + i === 502 || 501 + i === 503 ? 1 : 0, red: 0 }) })), metadata: {} };
    const lv = sec(asked(mkD({ metas, deep, extra: { pbp, pbpNow: { a: A, h: H, rf: [0, 0], x: { a: { cd: [[22, 'Y', 502]] }, h: {} } } }, live: true, period: 1, periodName: '1st', trm: 30, score: [0, 0], stats })), 'BOOKED STARTERS & EARLY EXITS');
    check('…live: "TONIGHT booked and still on at ~30\': X P502 (ATA, booked ~23\')" — not the one subbed off', /TONIGHT booked and still on at ~30': X P502 \(ATA, booked ~23'\) — the carded rows above/.test(lv) && !/P503 \(ATA/.test(lv), lv.slice(-300));
    const late = sec(asked(mkD({ metas, deep, extra: { pbp }, live: true, period: 2, periodName: '2nd', trm: 80, score: [0, 0], stats })), 'BOOKED STARTERS & EARLY EXITS');
    check('…no live line from the 75th', late && !/TONIGHT/.test(late), late.slice(-200));
    // too few starts (3 matches) → nothing
    const few = sec(asked(mkD({ metas, deep: Object.fromEntries(Object.entries(deep).slice(0, 3)) })), 'BOOKED STARTERS & EARLY EXITS');
    check('…under 4 matches with a posted eleven: no section', few === '', few);
  }

  // ===================================================================== END-OF-HALF GOALS
  {
    const sums = {}, per = { [A]: [], [H]: [] }, metas = [];
    const ev = (side, min, p = min <= 45 ? 1 : 2) => [min, side, p, 'G', null];
    const add = (id, goals, ago) => { const a = goals.filter(g => g[1] === 'a').length, h = goals.filter(g => g[1] === 'h').length;
      sums[id] = { a: A, h: 900 + id, t: days(ago), lab: ['H1', 'H2'], cum: [], fin: [a, h], ev: goals }; per[A].push(String(id)); metas.push(metaRow(id, A, false, a, h, ago)); };
    add(1, [ev('a', 40)], 1); add(2, [ev('h', 44)], 2); add(3, [ev('a', 20), ev('h', 38)], 3); add(4, [ev('a', 20)], 4); add(5, [ev('h', 10)], 5); add(6, [ev('h', 10), ev('a', 42)], 6);
    add(7, [ev('a', 85)], 7); add(8, [ev('h', 88)], 8); add(9, [], 9); add(10, [], 10); add(11, [ev('h', 45, 1)], 11); add(12, [ev('a', 15), ev('a', 40)], 12); // (11: a goal in the 1st half's added time — 45'+2)
    oddsRead.clear();
    const eh = sec(asked(mkD({ flow: { sched: {}, perTeam: per, sums }, metas })), 'END-OF-HALF GOALS');
    check('END-OF-HALF GOALS (ATA): from 36\' to the break — scored in 3/12 (3 goals), conceded in 3/12 (3)', /ATA \(last 12 minute by minute\): from 36' to the break — scored in 3\/12 \(3 goals\), conceded in 3\/12 \(3\)/.test(eh), eh);
    check('…level at 35\' (7): conceded before the break in 2, scored in 1 · ahead at 35\' (3): conceded in 1, scored in 1 (behind at 35\', 2, left out)',
      /level at 35' \(7\): conceded before the break in 2, scored in 1 · ahead at 35' \(3\): conceded before the break in 1, scored in 1 · the half/.test(eh) && !/behind at 35'/.test(eh), eh);
    check('…the half-time result changed after 35\' in 5/12 · after 80\': scored in 1/12, conceded in 1/12', /the half-time result changed after 35' in 5\/12 · after 80': scored in 1\/12, conceded in 1\/12/.test(eh), eh);
    check('…clean, no odds field read', clean(eh) && oddsRead.size === 0, [...oddsRead]);
    // the league: 40 matches not of the two sides — 10 with a goal from 36' to the break (4 of them changing a level half-time), 8 after 80'
    const lg = {};
    for (let i = 0; i < 40; i++) { const g = i < 4 ? [ev('a', 40)] : i < 10 ? [ev('a', 20), ev('h', 39), ev('h', 41)] : i < 18 ? [ev('h', 85)] : []; lg[5000 + i] = { a: 3000 + i, h: 4000 + i, t: days(1), lab: ['H1', 'H2'], cum: [], tl: [...Array(17)].map(() => [0, 0]), fin: [g.filter(x => x[1] === 'a').length, g.filter(x => x[1] === 'h').length], ev: g }; }
    const el = sec(asked(mkD({ flow: { sched: {}, perTeam: {}, sums: lg } })), 'END-OF-HALF GOALS');
    // 36'–break: 4 + 6 = 10 (25%); the half-time result changed: the 4 (level → ahead) and the 6 (ahead 1-0 at 35' → behind 1-2) = 10 (25%); after 80' 8 (20%)
    check('…the league: a goal from 36\' to the break in 25%, the half-time result changed after 35\' in 25%, a goal after 80\' in 20%', /All soccer matches on file \(40\): a goal from 36' to the break in 25%, the half-time result changed after 35' in 25%, a goal after 80' in 20%/.test(el), el);
    const lv = sec(asked(mkD({ flow: { sched: {}, perTeam: per, sums }, metas, live: true, period: 1, periodName: '1st', trm: 38, score: [0, 0], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] } })), 'END-OF-HALF GOALS');
    check('…live at 38\' of the 1st half: "TONIGHT: 0-0 at ~38\' of the 1st half (level)", beneath the rows', /\nTONIGHT: 0-0 at ~38' of the 1st half \(level\) — the rows from 36' to the break above/.test(lv), lv.slice(-200));
    // a timeline built from the halves' scores (coarse) has no goal minutes: left out
    const coarse = {}, cper = { [A]: [], [H]: [] };
    for (let i = 0; i < 12; i++) { const tl = [...Array(17)].map((_, k) => [k >= 4 ? 1 : 0, 0]); coarse[700 + i] = { a: A, h: 900 + i, t: days(i + 1), lab: ['H1', 'H2'], cum: [], fin: [1, 0], tl, ev: [] }; cper[A].push(String(700 + i)); }
    const ec = sec(asked(mkD({ flow: { sched: {}, perTeam: cper, sums: coarse } })), 'END-OF-HALF GOALS');
    check('…timelines built from the halves\' scores (coarse) left out — no section', ec === '', ec.slice(0, 200));
  }

  // ===================================================================== REFEREE & LATE CARDS (deepened)
  {
    const deep = {}, metas = [], ref = [{ label: 'Main Official - M. Oliver' }];
    // ATA's 6: 3 with M. Oliver (3 + 3 = 6 cards), 3 others (2 + 2 = 4); LEC's 6: 2 + 1 = 3 cards each, none with him
    for (let k = 0; k < 6; k++) { const id = 800 + k, him = k < 3; metas.push(metaRow(id, A, false, 1, 0, k + 1)); deep[id] = full(tbox(A, { sv: { yellow: him ? 3 : 2, red: 0, sot: 4 } }), tbox(900 + id, { sv: { yellow: him ? 3 : 2, red: 0, sot: 3 } }), { details: him ? ref : [] }); }
    for (let k = 0; k < 6; k++) { const id = 850 + k; metas.push(metaRow(id, H, true, 1, 0, k + 1)); deep[id] = full(tbox(H, { sv: { yellow: 2, red: 0, sot: 4 } }), tbox(900 + id, { sv: { yellow: 1, red: 0, sot: 3 } })); }
    oddsRead.clear();
    const rf = sec(asked(mkD({ metas, deep, stats: { metadata: { details: ref } } })), 'REFEREE & LATE CARDS');
    check('REFEREE & LATE CARDS: the referee\'s line as before (3 of the two sides\' last 12: 6.0 against 4.0)', /Tonight's referee \(from Real\): M\. Oliver — 3 of the two sides' last 12 matches on file: 6\.0 cards a match \(6, 6, 6\), against 4\.0 in all 12/.test(rf), rf);
    // the two: ATA's 5.0 and LEC's 3.0 → 4.0; his shift (6.0 − 4.0) × 3/7 = +0.857 → 4.9
    check('…deepened: the two sides\' card totals ATA 5.0, LEC 3.0 → ~4.0 · M. Oliver\'s shift +0.9 (his 3 against all 12) → ~4.9, set against DISCIPLINE\'s total',
      /The two sides' card totals: ATA's matches 5\.0 a match \(last 6\), LEC's 3\.0 \(last 6\) → ~4\.0 from the two · M\. Oliver's shift \+0\.9 \(his 3 against all 12, pulled toward 0\) → ~4\.9 — a check on DISCIPLINE's card total, the referee's shift the one thing to add to it/.test(rf), rf);
    const rn = sec(asked(mkD({ metas, deep })), 'REFEREE & LATE CARDS');
    check('…no referee named: the two sides\' totals with no shift', /The two sides' card totals: ATA's matches 5\.0 a match \(last 6\), LEC's 3\.0 \(last 6\) → ~4\.0 from the two — a check on DISCIPLINE's card total\n?/.test(rn) && !/Oliver's shift|→ ~4\.9/.test(rn), rn);
    const lv = sec(asked(mkD({ metas, deep, live: true, period: 2, periodName: '2nd', trm: 60, score: [0, 0], stats: { metadata: { details: ref }, gameBoxScore: { teamBoxScores: [tbox(A, { sv: { yellow: 2, red: 1 } }), tbox(H, { sv: { yellow: 1, red: 0 } })], periods: [] }, playerBoxScores: [] } })), 'REFEREE & LATE CARDS');
    check('…live: "TONIGHT so far (~60\'): 4 cards (ATA 3, LEC 1)" beneath the rows', /\nTONIGHT so far \(~60'\): 4 cards \(ATA 3, LEC 1\)/.test(lv), lv.slice(-300));
    check('…clean, no odds field read', clean(rf + rn + lv) && oddsRead.size === 0, [...oddsRead]);
  }

  // ===================================================================== SHOTS ON TARGET & SAVES (deepened)
  {
    const deep = {}, metas = [], pbp = {};
    for (let k = 0; k < 5; k++) { const id = 900 + k; metas.push(metaRow(id, A, false, 1, 0, k + 2, 3000 + k)); deep[id] = full(tbox(A, { sv: { sot: 4, chance: 10 } }), tbox(3000 + k, { sv: { sot: 3, chance: 12 } })); }
    for (let k = 0; k < 5; k++) { const id = 950 + k; metas.push(metaRow(id, H, true, 1, 0, k + 2, 4000 + k)); deep[id] = full(tbox(H, { sv: { sot: 7, chance: 14 } }), tbox(4000 + k, { sv: { sot: 2, chance: 8 } })); }
    // the two met once (ATA away at LEC): ATA 3 on target of 9 shots, LEC 5 of 11
    metas.push(metaRow(990, A, false, 0, 1, 1, H)); deep[990] = full(tbox(A, { sv: { sot: 3, chance: 9 } }), tbox(H, { sv: { sot: 5, chance: 11 } }));
    // ATA play by play (3): 12 shots, 4 on target, 5 off target → 3 blocked; against it 10, 3, 4 off → 3 blocked
    for (let k = 0; k < 3; k++) pbp[1100 + k] = { a: A, h: 5000 + k, P: 2, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) }, x: { a: { sh: [12, 4, 1, 0, 0, 0, 0, 0, 0] }, h: { sh: [10, 3, 0, 0, 0, 0, 0, 0, 0] } },
      S: { a: { c: { ShotOffTarget: [3, 2] } }, h: { c: { ShotOffTarget: [2, 2] } } } };
    oddsRead.clear();
    const so = sec(asked(mkD({ metas, deep, extra: { pbp } })), 'SHOTS ON TARGET & SAVES');
    // ATA's 6 (the meeting the newest): 23 on target of 59 shots (39%), the other side 20 of 71 (28%)
    check('SHOTS ON TARGET & SAVES (deepened, ATA): on target 39% of its shots (23 of 59, last 6), the other side 28% (20 of 71)', /on target: 39% of its shots \(23 of 59, last 6\), the other side 28% \(20 of 71\)/.test(so), so);
    check('…play by play (last 3): its shots 33% on target, 25% blocked, 42% off target; against it 30%, 30%, 40%', /play by play \(last 3\): its shots 33% on target, 25% blocked, 42% off target; against it 30% on target, 30% blocked, 40% off target/.test(so), so);
    check('…against tonight\'s opponent: ATA 3-5 (of 9 shots); LEC 5-3 (of 11 shots)', /against LEC \(1 read in full, newest first\): shots on target 3-5 \(of 9 shots\)/.test(so) && /against ATA \(1 read in full, newest first\): shots on target 5-3 \(of 11 shots\)/.test(so), so);
    // ATA 59/6 shots, LEC allows 49/6 → 9.0 × (23/59 + 13/49)/2 = 33% → 2.9 · LEC 81/6, ATA allows 71/6 → 12.7 × (40/81 + 20/71)/2 = 39% → 4.9
    check('…the cross-check from the shots × the share on target: ATA 9.0 × 33% ≈ 2.9, LEC 12.7 × 39% ≈ 4.9 — the MATCHUP stays the base',
      /cross-check from the shots × the share on target: ATA 9\.0 shots × 33% ≈ 2\.9 on target, LEC 12\.7 × 39% ≈ 4\.9 — the MATCHUP above stays the base/.test(so), so);
    check('…clean, no odds field read', clean(so) && oddsRead.size === 0, [...oddsRead]);
  }

  // ===================================================================== TRAILING-SIDE PRESSURE (deepened, stateReadings)
  {
    const deep = {}, metas = [];
    const add = (k, us, them, mins, cor, ca) => { const id = 1200 + k; metas.push(metaRow(id, A, false, us, them, k + 1));
      deep[id] = full(tbox(A, { sv: { cor, chance: 10, sot: 4 } }), tbox(900 + id, { sv: { cor: ca, chance: 9, sot: 3 } }), { scorers: { goals: { away: mins.filter(x => x[0] === 'a').map(x => ({ name: 'S', minutes: [`${x[1]}'`] })), home: mins.filter(x => x[0] === 'h').map(x => ({ name: 'S', minutes: [`${x[1]}'`] })) } } }); };
    for (let k = 0; k < 3; k++) add(k, 1, 0, [['a', 10]], 4, 7);
    for (let k = 3; k < 6; k++) add(k, 0, 1, [['h', 10]], 8, 3);
    for (let k = 6; k < 8; k++) add(k, 0, 0, [], 5, 5);
    add(8, 2, 0, [['a', 10]], 9, 9); // (the scorers' minutes don't add up to the score: left out)
    oddsRead.clear();
    const tp = sec(states(mkD({ metas, deep })), 'TRAILING-SIDE PRESSURE');
    check('TRAILING-SIDE PRESSURE (deepened, ATA): corners by the score it spent most of the match in — mostly ahead (3) 4.0, allowed 7.0 · mostly level (2) 5.0, 5.0 · mostly behind (3) 8.0, 3.0',
      /ATA corners a match by the score it spent most of the match in \(last 8 read in full, the scorers' minutes\): mostly ahead \(3\) 4\.0, allowed 7\.0 · mostly level \(2\) 5\.0, allowed 5\.0 · mostly behind \(3\) 8\.0, allowed 3\.0/.test(tp), tp);
    check('…every side of both sides\' matches (8): mostly ahead (6) 3.5, allowed 7.5 · mostly level (4) 5.0 · mostly behind (6) 7.5, allowed 3.5',
      /Both sides' matches read in full \(8, every side in them\): corners a match — mostly ahead \(6\) 3\.5, allowed 7\.5 · mostly level \(4\) 5\.0, allowed 5\.0 · mostly behind \(6\) 7\.5, allowed 3\.5/.test(tp), tp);
    check('…clean, no odds field read', clean(tp) && oddsRead.size === 0, [...oddsRead]);
    // Real's all-zero box is no match
    const z = {}; for (const [id, f] of Object.entries(deep)) z[id] = full(tbox(A, { sv: { cor: 0, chance: 0 } }), tbox(900 + +id, { sv: { cor: 0, chance: 0 } }), { scorers: {} });
    const tz = sec(states(mkD({ metas, deep: z })), 'TRAILING-SIDE PRESSURE');
    check('…all-zero boxes left out: no corners-by-the-score line', !/corners a match by the score/.test(tz), tz.slice(0, 200));
  }

  // ===================================================================== the learner: the proposed FIX_BUILT rows, as data
  {
    const src = SRC.replace(AT, ROWS.join('\n') + '\n' + AT);
    const F = load(['fixCover', 'FIX_BUILT', 'readingKey'], {}, { src });
    const ASKS = [['RED-CARD SCENARIO', 'RED CARDS & TEN MEN'], ['TEN-MAN SPLITS', 'RED CARDS & TEN MEN'], ['CARDS BY POSSESSION AND MAN ADVANTAGE', 'CARDS BY SCORE & POSSESSION'],
      ['EARLY-EXIT RISK', 'BOOKED STARTERS & EARLY EXITS'], ['SHOT-ON-TARGET RATE', 'SHOTS ON TARGET & SAVES'], ['END-OF-HALF GOALS', 'END-OF-HALF GOALS']];
    // the report's names as readingKey writes them (a name up to its first separator, digits → N)
    const keyOf = n => F.readingKey(`# ${n}: from the report`, []);
    for (const [ask, to] of ASKS) check(`"${ask}" (soccer, a record at mark 5) → ${to}`, F.fixCover(keyOf(ask), 'soccer', 5) === to, F.fixCover(keyOf(ask), 'soccer', 5));
    check('…the two asked under their own deepened names stay take-deeper asks (REFEREE & LATE CARDS, TRAILING-SIDE PRESSURE)', F.fixCover('REFEREE & LATE CARDS', 'soccer', 5) === null && F.fixCover('TRAILING-SIDE PRESSURE', 'soccer', 5) === null);
    check('…END-OF-HALF GOALS by its own name only for records before mark 6 (a later take-deeper ask stays one)', F.fixCover('END-OF-HALF GOALS', 'soccer', 6) === null);
    check('…the paraphrases: "MAN ADVANTAGE", "SENDING-OFF IMPACT", "EARLY HOOKS", "SHOT ACCURACY", "GOALS BEFORE THE BREAK", "LAST 10 MINUTES OF THE 1ST HALF", "CORNERS WHEN LEADING VS TRAILING"',
      F.fixCover('MAN ADVANTAGE', 'soccer', 5) === 'RED CARDS & TEN MEN' && F.fixCover('SENDING-OFF IMPACT', 'soccer', 5) === 'RED CARDS & TEN MEN' && F.fixCover('EARLY HOOKS', 'soccer', 5) === 'BOOKED STARTERS & EARLY EXITS'
      && F.fixCover('SHOT ACCURACY', 'soccer', 5) === 'SHOTS ON TARGET & SAVES' && F.fixCover('GOALS BEFORE THE BREAK', 'soccer', 5) === 'END-OF-HALF GOALS' && F.fixCover(keyOf('LAST 10 MINUTES OF THE 1ST HALF'), 'soccer', 5) === 'END-OF-HALF GOALS'
      && F.fixCover('CORNERS WHEN LEADING VS TRAILING', 'soccer', 5) === 'TRAILING-SIDE PRESSURE');
    check('…never in another sport', ['nba', 'nhl', 'nfl', 'mlb', 'ncaam'].every(sp => ASKS.every(([ask]) => !F.fixCover(keyOf(ask), sp, 5) || F.fixCover(keyOf(ask), sp, 5) !== F.fixCover(keyOf(ask), 'soccer', 5)) && !F.fixCover('MAN ADVANTAGE', sp, 5) && !F.fixCover('EARLY-EXIT RISK', sp, 5)));
    // no row takes an ask an earlier row already maps elsewhere (the first matching row wins)
    check('…the older asks keep their sections ("RED-CARD RISK BY PLAYER" → CARDS BY PLAYER, "CARDS BY POSSESSION" → CARDS BY SCORE & POSSESSION, "LATE CARDS" → REFEREE & LATE CARDS, "CORNERS BY SCORE STATE" → TRAILING-SIDE PRESSURE)',
      F.fixCover('RED-CARD RISK BY PLAYER', 'soccer', 5) === 'CARDS BY PLAYER' && F.fixCover('CARDS BY POSSESSION', 'soccer', 5) === 'CARDS BY SCORE & POSSESSION' && F.fixCover('LATE CARDS', 'soccer', 5) === 'REFEREE & LATE CARDS' && F.fixCover('CORNERS BY SCORE STATE', 'soccer', 5) === 'TRAILING-SIDE PRESSURE');
    check('…the rows read as rows (six more than the script holds)', F.FIX_BUILT.length === load(['FIX_BUILT'], {}).FIX_BUILT.length + ROWS.length, F.FIX_BUILT.length);
  }

  // ===================================================================== nothing on file, pre-game and live, in every sport: no section, no crash
  {
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'soccer', 'nhl', 'nfl', 'ncaaf', 'mlb', 'ncaabb', 'tennis', 'ufc', 'golf']) for (const live of [false, true]) {
      const d = mkD({ sport: sp, ...(live ? { live: true, period: 2, periodName: '2nd', trm: 60, score: [1, 1], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [], metadata: {} } } : {}) });
      const txt = asked(d) + states(d);
      check(`${sp} ${live ? 'live' : 'pre-game'}: nothing on file gives none of the 1.50 sections or lines`, !/# (RED CARDS & TEN MEN|BOOKED STARTERS|END-OF-HALF GOALS)|the men on the pitch|card totals|cross-check from the shots|corners a match by the score/.test(txt) && clean(txt), txt.slice(0, 300));
    }
    check('no reading section crashed anywhere in this test', !crashed().length, crashed());
  }
  done();
})();
