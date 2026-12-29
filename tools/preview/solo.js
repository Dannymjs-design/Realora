// (1.88.0) Those who play alone, played out once and told twice: a tennis match point by point, a fight round by round, a golf tournament hole by hole — Real's own row of it (his box, no parts in it), Real's feed of the match or the fight, and ESPN's board of the tournament.
// Nothing here was captured: names, ids and numbers are invented. The board holds betting lines under ESPN's own field names on purpose, and a fight's feed the judges' own guess, with a mark in them (ODDS): a test looks that none of it is ever read.
// Off by default: fixtures.js answers for these three as ever unless a game is made with `solos` (or a test asks world() itself). See tests/v263_solo_pieces_unit.js.
'use strict';
const ODDS = 'NEVER-READ-7702', rng = seed => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }, day = t => new Date(t).toISOString().slice(0, 10), sv = o => o.map(([label, value]) => ({ label, value: String(value) })), DAY = 864e5;
const ME = { tennis: { id: 9602, f: 'Marek', l: 'Holub', side: 9692 }, ufc: { id: 9603, key: 'FEN', name: 'Dario Fenwick' }, golf: { id: 9601, f: 'Anders', l: 'Lindqvist', side: 9691 } };
const FOE = [['Jannik', 'Voss'], ['Taro', 'Ishii'], ['Felix', 'Auer'], ['Diego', 'Paz'], ['Luca', 'Ferrand']];

/** One match, point by point. → { log: [{ set, game, sv: who serves (0 away, 1 home), w: who wins it, ace, df, tb, a, h: the game's points before it, end: it ended the game }], sets: [[away, home, a tiebreak], …], win }. live: stop after so many points. */
function match(seed, bo, o = {}) {
  const r = rng(seed), log = [], sets = [], need = Math.ceil(bo / 2), S = [0, 0]; let sv = r() < 0.5 ? 0 : 1; const p = [0.6 + r() * 0.08, 0.6 + r() * 0.08];
  while (Math.max(...S) < need) {
    const G = [0, 0], set = sets.length + 1; sets.push([0, 0, 0]); let n = 0, over = false;
    while (!over) {
      const tb = G[0] === 6 && G[1] === 6, first = sv, P = [0, 0], to = tb ? 7 : 4; n++; let k = 0;
      for (;;) { const s = tb ? (Math.floor((k + 1) / 2) % 2 ? 1 - first : first) : sv, won = r() < p[s], w = won ? s : 1 - s, q = r(), e = { set, game: n, sv: s, w, ace: won && q < 0.13, df: !won && q < 0.11, tb, a: P[0], h: P[1], end: false }; P[w]++; k++; log.push(e); if (P[w] >= to && P[w] - P[1 - w] >= 2) { e.end = true; G[w]++; sets[set - 1] = [...G, tb ? 1 : 0]; if (tb || (G[w] >= 6 && G[w] - G[1 - w] >= 2)) { over = true; S[w]++; } break; } if (o.stop && log.length >= o.stop) return { log, sets, S, live: { set, G, P: tb ? P : null }, over: false }; }
      sv = 1 - first; if (o.stop && log.length >= o.stop && Math.max(...S) < need) return { log, sets, S, live: { set, G }, over: false };
    }
  }
  return { log, sets, S, win: S[0] > S[1] ? 0 : 1, over: true };
}
/** What one of the two had in some of its points, by the teller: from the points themselves, never from what the feed says of them. */
function tenCount(L, i) {
  const c = { hold: 0, brk: 0, bph: 0, svw: 0, rtw: 0, pw: 0, tbw: 0, ace: 0, df: 0, sp: 0, rp: 0 };
  for (const e of L) { const mine = e.w === i, me = e.sv === i, up = [e.a, e.h], his = up[1 - e.sv], srv = up[e.sv]; if (mine) c.pw++; if (me) { c.sp++; if (mine) c.svw++; if (e.ace) c.ace++; if (e.df) c.df++; } else { c.rp++; if (mine) c.rtw++; } if (e.tb) { if (e.end && mine) c.tbw++; continue; } if (!me && his >= 3 && his > srv) { c.bph++; if (mine) c.brk++; } if (e.end && me && mine) c.hold++; }
  return c;
}
const PTS = [0, 15, 30, 40], pt = (x, y) => (x >= 3 && y >= 3 ? (x > y ? 'A' : '40') : String(PTS[Math.min(x, 3)]));
/** Real's feed of it. all: every game's own play (else the few it calls notable). drop: a point left out of the 1st set. */
function tennisFeed(g, all, o = {}) {
  const M = g.M, q = i => (i ? 'home' : 'away'), plays = [], by = (f, s) => M.log.filter(e => e.set === s && f(e)), nG = s => Math.max(0, ...by(() => true, s).map(e => e.game)); let id = g.id * 1000;
  M.sets.forEach((st, k) => {
    const s = k + 1, G = [0, 0], hist = []; for (const e of by(() => true, s)) { const P = [e.a, e.h]; P[e.w]++; if (e.end) G[e.w]++; const z = e.end ? ['0', '0'] : e.tb ? P.map(String) : [pt(P[0], P[1]), pt(P[1], P[0])]; hist.push({ isGameWon: e.end, gameTarget: 6, awaySetScore: G[0], homeSetScore: G[1], awayGameScore: z[0], homeGameScore: z[1], serverQualifier: q(e.sv), winningQualifier: q(e.w) }); }
    if (o.drop && !k) hist.splice(3, 1); const g0 = [0, 0];
    for (let n = 1; n <= nG(s); n++) { const L = by(e => e.game === n, s), z = L[L.length - 1], tb = z.tb, sc = (x, y) => (tb ? x : x >= 3 && y >= 3 ? (x > y ? 50 : 40) : PTS[Math.min(x, 3)]); if (z.end) g0[z.w]++; if (!z.end || !(all || (n + s) % 6 === 1)) continue;
      plays.push({ id: ++id, type: 'Game', period: s, sequence: s * 1000 + n, additionalInfo: { setNumber: s, gameNumber: n, server: q(L[0].sv), winnerQualifier: q(z.w), isBreak: !tb && z.w !== z.sv, isTiebreak: !!tb, gamesAway: g0[0], gamesHome: g0[1], aceCount: L.filter(e => e.ace).length, doubleFaultCount: L.filter(e => e.df).length, points: L.slice(0, -1).map(e => { const P = [e.a, e.h]; P[e.w]++; return { server: q(e.sv), winner: q(e.w), isAce: e.ace, isDoubleFault: e.df, firstServeFault: e.df, awayScore: sc(P[0], P[1]), homeScore: sc(P[1], P[0]) }; }) } }); }
    if (M.over || k < M.sets.length - 1 || hist.length) plays.push({ id: ++id, type: 'Set', period: s, sequence: s * 1000 + 999, additionalInfo: { setNumber: s, setGamesAway: G[0], setGamesHome: G[1], isTiebreak: !!st[2], pointHistory: hist } });
  });
  return { game: tennisGame(g), plays: plays.reverse() };
}
const tenRow = (g, i) => { const c = tenCount(g.M.log, i), tb = g.M.sets.filter((s, k) => s[2] && (g.M.over || k < g.M.sets.length - 1)); return sv([['aces', c.ace], ['df', c.df], ['1st%', '61.0%'], ['1st won', '70.0%'], ['2nd won', '51.0%'], ['bp', `${c.brk}/${c.bph}`], ['sp', '20'], ['mp', '1'], ['SVGW', c.hold], ['SVPW', `${c.svw}/${c.sp}`], ['ret', `${c.rtw}/${c.rp}`], ['pts', c.pw], ['tb', tb.length ? c.tbw : 0]]); };
function tennisGame(g) {
  const M = g.M, st = j => ({ gameScore: null, isServing: false, setScores: M.sets.map(s => ({ games: s[j], isWinner: (M.over || s !== M.sets[M.sets.length - 1]) && s[j] > s[1 - j], tiebreak: s[2] ? 7 : null })) }), pl = i => (i === g.me ? { id: ME.tennis.id, firstName: ME.tennis.f, lastName: ME.tennis.l } : { id: 9650 + g.foe, firstName: FOE[g.foe][0], lastName: FOE[g.foe][1] });
  return { id: g.id, sport: 'tennis', season: g.season, status: M.over ? 'final' : 'inprogress', isLive: !M.over, isClosed: M.over, dateTime: g.dateTime, day: g.day, period: M.sets.length, awayPlayerId: pl(0).id, homePlayerId: pl(1).id, awayPlayer: pl(0), homePlayer: pl(1), awayTeamId: g.me === 0 ? ME.tennis.side : 9693, homeTeamId: g.me === 1 ? ME.tennis.side : 9693, awayTeam: { id: 1, key: 'CZE', name: 'CZE' }, homeTeam: { id: 2, key: 'GER', name: 'GER' }, awayTeamScore: M.S[0], homeTeamScore: M.S[1], tournamentName: 'Preview Open', additionalInfo: { bestOf: g.bo, roundDisplay: ['F', 'SF', 'QF', 'R16', 'R32'][g.i % 5], groupSubLabel: 'Hard', awayScoreInfo: st(0), homeScoreInfo: st(1), ...(M.over ? { winnerQualifier: M.win ? 'home' : 'away' } : {}) } };
}
const tenBox = (g, i) => { const G = tennisGame(g), me = i ? G.homePlayer : G.awayPlayer; return { gameId: g.id, playerId: me.id, player: me, teamId: i ? G.homeTeamId : G.awayTeamId, ...G, id: undefined, gameStatus: G.status, seasonType: 'Regular Season', gameResultLabel: G.isClosed ? (g.M.win === i ? 'W' : 'L') : '', statValues: tenRow(g, i) }; };

/** One fight: each round's numbers of the two. */
function fight(seed, n, end) { const r = rng(seed); return Array.from({ length: n }, (_, k) => [0, 1].map(() => { const short = end && k === n - 1 ? 0.5 : 1, x = m => Math.floor(r() * m * short), head = x(22), body = x(9), legs = x(8), str = head + body + legs; return { str, try: str + x(40), head, body, legs, kd: r() < 0.16 ? 1 : 0, td: r() < 0.4 ? 1 + x(3) : 0, sba: r() < 0.2 ? 1 : 0, ctl: r() < 0.6 ? Math.floor(r() * 200 * short) : 0 }; })); }
const mss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function ufcFeed(g, o = {}) {
  const R = g.R, stats = k => { const [a, h] = R[k], row = (id, label, f, d) => { const x = [f(a), f(h)]; return x[0] || x[1] || label === 'TOTAL' ? [{ id, label, awayValue: label === 'CONTROL' ? mss(x[0]) : String(x[0]), homeValue: label === 'CONTROL' ? mss(x[1]) : String(x[1]), ...(d ? { awayDetail: String(d(a)), homeDetail: String(d(h)) } : {}), type: 'x' }] : []; };
    return [...row(80, 'TOTAL', x => x.str, x => x.try), ...row(87, 'HEAD', x => x.head), ...row(88, 'BODY', x => x.body), ...row(89, 'LEGS', x => x.legs), ...row(1, 'KD', x => x.kd), ...row(86, 'TD', x => x.td, x => x.td + 1), ...row(52, 'SUB ATT', x => x.sba), ...row(58, 'CONTROL', x => x.ctl), { id: 99, label: 'PREDICTION', awayValue: ODDS, homeValue: ODDS, type: 'x' }]; };
  const plays = R.map((_, k) => ({ id: g.id * 10 + k, type: 'Round', period: k + 1, sequence: (k + 1) * 100, additionalInfo: { roundStats: stats(k) } })); if (o.drop === 'round') plays.splice(0, 1); if (o.drop === 'head') { const e = plays[0].additionalInfo.roundStats.find(x => x.label === 'HEAD'); e.awayValue = String(+e.awayValue + 1); e.homeValue = String(+e.homeValue + 1); } return { game: ufcGame(g), plays: plays.reverse() };
}
function ufcGame(g) { const s = { id: ME.ufc.id, key: ME.ufc.key, name: 'Fenwick' }, o = { id: 9660 + g.i, key: g.foe.toUpperCase().slice(0, 3), name: g.foe }, home = g.me === 1, w = g.win; return { id: g.id, sport: 'ufc', status: 'final', isClosed: true, season: 2026, homeTeamId: home ? s.id : o.id, awayTeamId: home ? o.id : s.id, homeTeam: home ? s : o, awayTeam: home ? o : s, homeTeamScore: home === w ? 1 : 0, awayTeamScore: home === w ? 0 : 1, homeResult: home === w ? g.how : 'L', awayResult: home === w ? 'L' : g.how, day: g.day, dateTime: g.dateTime, context: g.ctx, display: { homeScoreDisplay: home === w ? g.how : 'L', awayScoreDisplay: home === w ? 'L' : g.how } }; }

/** A tournament: each man's strokes on every hole of a par 72. → { men: [{ id, n, real: his number on Real | null, R: [[18 strokes less par], a round] }], par } */
const PAR = [4, 5, 4, 3, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5]; const FIELD = ['Colm Rafferty', 'Søren Dahl Jr.', 'Mateo Quirós', 'Ben Attwood', 'Hugo Lindgren', 'Ty Mercer', 'Will Prentice'];
function tour(seed, cut) { const r = rng(seed), card = () => Array.from({ length: 18 }, () => { const q = r(); return q < 0.012 ? -2 : q < 0.2 ? -1 : q < 0.82 ? 0 : q < 0.965 ? 1 : q < 0.99 ? 2 : 3; }), four = n => Array.from({ length: n }, card); return { men: [{ id: '7001', n: `${ME.golf.f} ${ME.golf.l}`, real: ME.golf.id, R: four(cut ? 2 : 4) }, ...FIELD.map((n, i) => ({ id: String(7100 + i), n, R: four(i > 4 ? 2 : 4) }))] }; }
/** What a man had in some rounds, by the teller. */
const golfCount = (m, rounds) => { const H = rounds.flatMap(k => m.R[k] || []), n = f => H.filter(f).length; return { bird: n(x => x === -1), eag: n(x => x <= -2), par: n(x => x === 0), bog: n(x => x === 1), dbl: n(x => x === 2) }; };
const strokes = R => R.reduce((t, x, i) => t + x + PAR[i], 0);
function golfRow(g) { const m = g.X.men[0], c = golfCount(m, [0, 1, 2, 3]), rs = m.R.map(strokes), par = rs.reduce((a, x) => a + x - 72, 0), f = g.pos; return { gameId: g.id, playerId: ME.golf.id, teamId: ME.golf.side, position: f, positionDisplay: f, label: f, tournamentName: g.name, roundScores: rs, currentRound: rs.length, thru: 18, gameStatus: 'final', season: 2026, seasonType: 'Regular Season', day: g.day, dateTime: g.dateTime, statValues: sv([['+/-', par > 0 ? `+${par}` : par ? par : 'E'], ['thru', 18], ['bird', c.bird], ['eag', c.eag], ['par', c.par], ['bog', c.bog], ['dbl', c.dbl]]) }; }
/** ESPN's board of the day's tournaments. o: twin (his name on another man too), short (his 2nd round has 17 holes), other (one stroke more in his 1st round), on (not over yet) */
function board(L, o = {}) {
  const word = x => (x ? (x > 0 ? `+${x}` : String(x)) : 'E'), one = (g, z) => { const men = [...g.X.men]; if (z.twin) men.push({ ...men[0], id: '7999' }); return { id: String(g.id % 1e6 + 4e8), date: g.dateTime, endDate: g.day, name: g.name, odds: [{ details: ODDS }], status: { type: { completed: !z.on, state: z.on ? 'in' : 'post' } }, competitions: [{ id: '1', odds: [{ details: ODDS, moneyline: ODDS }], competitors: men.map((m, k) => ({ id: m.id, athlete: { id: m.id, fullName: m.n, displayName: m.n }, odds: ODDS, linescores: [...m.R.map((R, i) => { const H = R.map((x, h) => ({ value: x + PAR[h], displayValue: String(x + PAR[h]), period: h + 1, scoreType: { displayValue: word(x) } })); let v = strokes(R); if (z.short && !k && i === 1) H.pop(); if (z.other && !k && !i) v++; return { value: v, displayValue: word(v - 72), period: i + 1, linescores: H }; }), ...(k === 1 ? [{ value: 4, displayValue: '-1', period: 5, linescores: [{ value: 3, period: 18, scoreType: { displayValue: '-1' } }] }] : [])] })) }] }; };
  return { leagues: [{ odds: ODDS }], events: L.map(g => one(g, o)) };
}

/** Everything the two say of these three. T0: the day the fixtures stand on. o: { live: a tennis match that is on (stopped after so many points) } → { answer(path) → Real's body | undefined, get(url) → the board's text | null, ten, ufc, golf (the games: what was played), drop / twin / short / other / on (by a game's number), all: whether Real's whole list of a match's games is given (else it asks for a sign-in: 401), asked } */
function world(T0, o = {}) {
  const ten = Array.from({ length: 16 }, (_, i) => { const me = i % 2, bo = i === 6 ? 5 : 3, t = T0 - (3 + i * 9) * DAY; return { id: 960200 + i, i, me, foe: i % 5, bo, day: day(t), dateTime: `${day(t)}T18:00:00Z`, season: 2026, M: match(1201 + i * 37, bo) }; });
  const W5 = [['Okada', 'KO/TKO', true, 2, 'Main · R2, 3:41\nPunches'], ['Marsh', 'UD', true, 3, 'Main · R3\n30-27, 29-28, 29-28'], ['Stane', 'Sub', false, 3, 'Main · R3, 1:12\nRear naked choke'], ['Whitlock', 'Sub', true, 1, 'Prelims · R1, 2:05\nArmbar'], ['Rowe', 'UD', true, 5, 'Main · R5\n49-46, 48-47, 49-46'], ['Calder', 'KO/TKO', true, 3, 'Prelims · R3, 4:20\nHead kick'], ['Yates', 'UD', false, 3, 'Prelims · R3\n30-27, 30-27, 29-28'], ['Vance', 'KO/TKO', true, 1, 'Prelims · R1, 0:48\nPunch'],
    ['Brandt', 'UD', true, 3, 'Prelims · R3\n29-28, 29-28, 29-28'], ['Kowal', 'Sub', true, 2, 'Prelims · R2, 0:33\nGuillotine'], ['Nilsen', 'UD', false, 3, 'Prelims · R3\n29-28, 29-28, 30-27'], ['Ortega', 'KO/TKO', true, 1, 'Prelims · R1, 1:10\nPunches'], ['Pires', 'UD', true, 3, 'Prelims · R3\n30-27, 30-27, 30-27']];
  const ufc = W5.map(([foe, how, win, n, ctx], i) => { const t = T0 - (60 + i * 118) * DAY; return { id: 960300 + i, i, me: i % 2, foe, how, win, ctx, day: day(t), dateTime: `${day(t)}T03:00:00Z`, R: fight(3100 + i * 41, n, !/^UD$/.test(how)) }; });
  const EV = [['The Genesis Invitational', 'T12'], ['WM Phoenix Open', 'T31'], ['THE PLAYERS Championship', 'CUT'], ['Masters Tournament', 'T7'], ['RBC Heritage', 'T18'], ['PGA Championship', '4'], ['the Memorial Tournament presented by Workday', 'T24'], ['U.S. Open', 'CUT'], ['Travelers Championship', 'T9'], ['The Open Championship', 'T15'], ['FedEx St. Jude Championship', '2'], ['BMW Championship', 'T21'], ['TOUR Championship', 'T11'], ['Butterfield Bermuda Championship', '1']];
  const golf = EV.map(([name, pos], i) => { const t = T0 - (20 + i * 17) * DAY; return { id: 960100 + i, i, name, pos, day: day(t), dateTime: `${day(t - 3 * DAY)}T13:15:00Z`, X: tour(5200 + i * 29, pos === 'CUT') }; });
  const W = { ten, ufc, golf, drop: {}, board: {}, all: true, asked: [], fail: false, live: null, tenCount, golfCount }; if (o.live) W.live = { id: 960299, i: 0, me: 0, foe: 1, bo: 3, day: day(o.now || T0), dateTime: new Date((o.now || T0) - 36e5).toISOString(), season: 2026, M: match(o.seed || 777, 3, { stop: o.live }) };
  const card = (sp, x) => ({ player: { id: x.id, firstName: x.f, lastName: x.l, position: sp === 'golf' ? '18' : '26', teamId: x.side }, team: { id: x.side, key: sp === 'golf' ? 'SWE' : 'CZE', name: 'x' }, seasonInfo: [{ id: 2026 }, { id: 2025 }], currentSeason: 2026 });
  W.answer = full => {
    const pth = full.split('?')[0], q = new URLSearchParams(full.split('?')[1] || ''); let m;
    if ((m = /^\/players\/(\d+)\/sport\/(golf|tennis)(\/seasonfeed)?$/.exec(pth)) && +m[1] === ME[m[2]].id) return !m[3] ? card(m[2], ME[m[2]]) : { statsInfo: { season: +q.get('season') }, playerBoxScores: q.get('season') && q.get('season') !== '2026' ? [] : m[2] === 'golf' ? golf.map(golfRow) : ten.map(g => tenBox(g, g.me)) };
    if (pth === `/teams/${ME.ufc.id}/sport/ufc/seasonfeed`) return { statsInfo: { season: 'All-time', games: ufc.length }, games: ufc.map(ufcGame) };
    if (W.live && pth === '/home/tennis/day/next') return { content: { games: [tennisGame(W.live)] } };
    if ((m = /^\/games\/(\d+)\/sport\/(tennis|ufc)\/(feed|stats|light)$/.exec(pth))) { const g = (m[2] === 'ufc' ? ufc : [...ten, W.live].filter(Boolean)).find(x => x.id === +m[1]); if (!g) return undefined; if (m[2] === 'ufc') return m[3] === 'feed' ? ufcFeed(g, { drop: W.drop[g.id] }) : { game: ufcGame(g) }; return m[3] === 'light' ? { game: tennisGame(g) } : m[3] === 'stats' ? { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [0, 1].map(i => tenBox(g, i)), stats: {} } : tennisFeed(g, q.get('view') === 'all' && W.all, { drop: W.drop[g.id] }); }
    return undefined;
  };
  W.get = url => { W.asked.push(url); const m = /^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/golf\/pga\/scoreboard\?dates=(\d{8})$/.exec(url); if (!m || W.fail) return null; const L = golf.filter(g => g.day.replace(/-/g, '') === m[1]); return JSON.stringify(board(L, W.board[(L[0] || {}).id] || {})); };
  return W;
}
module.exports = { ODDS, world, match, tenCount, golfCount, tennisGame, ME };
