// 1.70.0 (e), R3 of the CAR @ UTA report — the user's "Do all" to the four NHL changes, R3 being "Tell Claude about an ejection in the live
// reading's notes. This sends one new thing to Claude.": an NHL player Real's plays show thrown out of the game (1.70.0 (d)'s ejMem / ejOf)
// is named in the in-game briefing's LIVE NOW — "Out of the game: Seth Jarvis (CAR) — ejected — game misconduct at P2 16:11" — so the
// in-game reading (and through it the picks step) knows he plays no more. The briefing is written before Claude is asked (readingSteps,
// under asBg only) — outside nhlQuiet, which mutes run()'s lend / lendMoment after Claude answers; the line reads the ejection at the game the
// reading gathered (ejBriefOf → ejOf, `save` passed all the same, so a mute never takes it away), and nothing else of the briefing reads an
// ejection. His name, his side, the kind and Real's clock — never the play's own words, never an id. READING_SYSTEM's hockey bullet says
// what the line is for: he plays no more, his lines settled at what he has (never void).
// Its third round (a check that fails on c278687, the build of R3): READING_SYSTEM's words — "settled at what he has, never void", and the
// kinds the line names (a gross misconduct, the aggressor's game misconduct).
// Every game below is made up in Real's shapes (the play is Real's own feed's, as its final answer for that game had it).
//   node tests/v170e_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — on f2914a7, 1.70.0 (d) as its
//   re-review left it, every check fails but the "(guard)"s; on c278687 only the "(third round)"; a name the copy lacks makes its checks
//   fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const safe = f => { try { return f(); } catch { return undefined; } };
const uncomment = c => String(c).replace(/\/\*[^]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const fnBody = head => { const i = SRC.indexOf(head); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const H1 = 3600e3;

const GID = 2026020558, CAR = { id: 12, sport: 'nhl', key: 'CAR', name: 'Hurricanes' }, UTA = { id: 59, sport: 'nhl', key: 'UTA', name: 'Mammoth' };
const G = (period, min, sec, x = {}) => ({ id: GID, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period, periodName: ['', '1st', '2nd', '3rd', 'OT'][period] || 'OT', timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 12, homeTeamId: 59, awayTeam: CAR, homeTeam: UTA, dateTime: new Date(Date.now() - 1.5 * H1).toISOString(), ...x });
const row = (id, first, last, tid, o, x = {}) => ({ playerId: id, teamId: tid, position: 'RW', player: { id, sport: 'nhl', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, statValues: sv(o), ...x });
const J = (toi = '07:22') => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, '+/-': 0, pim: 15, sog: 0, hits: 1, toi });
const AHO = () => row(8478427, 'Sebastian', 'Aho', 12, { pts: 0, goal: 0, ast: 0, pim: 0, sog: 2, toi: '15:10' }, { position: 'C' });
const COOLEY = () => row(8483431, 'Logan', 'Cooley', 59, { pts: 1, goal: 1, ast: 0, pim: 2, sog: 3, toi: '14:02' }, { position: 'C' });
const PEN = (label, mins, pid = 8482093, first = 'Seth', last = 'Jarvis', tid = 12, period = 2, min = 16, sec = 11) => ({ id: 2036496483 + period * 7 + min, gameId: GID, sport: 'nhl', points: 0, primaryPlayerId: pid, secondaryPlayerId: 8479369, teamId: tid, opponentTeamId: tid === 12 ? 59 : 12,
  type: 'Penalty', subType: null, detail: label, label, metricLabel: label, description: null, context: null, period, timeRemainingMinutes: min, timeRemainingSeconds: sec, homeTeamScore: 0, awayTeamScore: 0, additionalInfo: { penaltyMinutes: mins },
  primaryPlayer: { id: pid, sport: 'nhl', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, display: { clock: { period: `P${period}`, time: `${min}:${String(sec).padStart(2, '0')}`, isClutchTime: false } } });
const EJ = () => PEN('Boarding + Game-misconduct', 15);

const NAMES = ['brief', 'cur', 'settings', 'diag', 'ejHear', 'ejOf', 'ejMem', 'nhlQuiet', '~ejBriefOf', 'READING_SYSTEM', 'boxReadSet'];
const mk = () => load(NAMES, { settings: { minConf: 60 } });
/** an in-game reading's data, as collect() gathers it (only what LIVE NOW reads, every other section with nothing to read) */
const mkD = (game, box) => ({ game, live: true, stats: { playerBoxScores: box, gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 12, statValues: sv({ sog: 20, pim: 19 }) }, { teamId: 59, statValues: sv({ sog: 18, pim: 4 }) }] }, stats: { injuries: [] } },
  teamIds: [12, 59], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
  teamData: [{ team: CAR }, { games: [] }, CAR, { team: UTA }, { games: [] }, UTA], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] });
const liveNow = txt => { const i = String(txt || '').indexOf('\n# LIVE NOW'); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const outLine = txt => (String(txt || '').match(/^Out of the game:.*$/m) || [''])[0];
const onScreen = (S, g, box, boxAt = Date.now() + 1000) => { Object.assign(S.cur, { sport: 'nhl', key: `nhl:${GID}`, gameId: GID, watch: { sport: 'nhl', id: GID }, game: g, liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt, finalBox: null }); safe(() => S.boxReadSet && S.boxReadSet(box, boxAt)); return S.cur; }; // (the box on screen as its read put it there — 1.70.0 (d)'s third round: boxReadAt)
const briefQ = (S, d) => S.nhlQuiet(() => S.brief(d)); // (the briefing under the mute of run()'s lend: the line must not hang on it — the briefing itself is written outside it)

{ // the ejection named, at the reading's own moment
  const S = mk(), g = G(2, 14, 0), box = [J(), AHO(), COOLEY()], d = mkD(g, box);
  onScreen(S, g, box, Date.now() - 1000); const before = safe(() => briefQ(S, d));
  safe(() => S.ejHear(GID, { game: g, plays: [EJ()] })); onScreen(S, g, box);
  const b = safe(() => briefQ(S, d)), ln = outLine(liveNow(b));
  T('R3. an ejected player is named in LIVE NOW: "Out of the game: Seth Jarvis (CAR) — ejected — game misconduct at P2 16:11"', () => [ln === 'Out of the game: Seth Jarvis (CAR) — ejected — game misconduct at P2 16:11', [ln, liveNow(b).slice(0, 400)]]);
  T('R3. …the same outside nhlQuiet, where readingSteps writes the briefing, as inside it (run()\'s lend\'s mute — the line never hangs on it)', () => { const o = outLine(liveNow(safe(() => S.brief(d)))); return [!!ln && o === ln, o]; });
  T('R3. …nothing else of the play goes: the one line is all the briefing gains — never "Boarding", its minutes, a play or player id', () => {
    const a = String(before || '').split('\n'), z = String(b || '').split('\n'), add = z.filter(x => !a.includes(x)), gone = a.filter(x => !z.includes(x));
    return [!!before && add.length === 1 && add[0] === ln && !gone.length && !/Boarding|2036496|8482093|15 min|penaltyMinutes/.test(add.join('\n')), { add, gone }]; });
  T('R3. (guard) …and nothing stored by it', () => [Object.keys(S.store || {}).every(k => k === 'settings' || !/ej|eject/i.test(k)), Object.keys(S.store || {})]);
}
{ // never a 10-minute misconduct, a minor, a player his box takes back, a moment before the play, a final
  const S = mk(), g = G(2, 14, 0), box = [J(), AHO(), COOLEY()];
  safe(() => S.ejHear(GID, { game: g, plays: [PEN('Misconduct', 10), PEN('Boarding', 2, 8483431, 'Logan', 'Cooley', 59, 2, 15, 0)] })); onScreen(S, g, box);
  const a = outLine(liveNow(safe(() => briefQ(S, mkD(g, box)))));
  T('R3. (guard) a 10-minute misconduct and a minor: no "Out of the game" line', () => [a === '' && !!liveNow(safe(() => briefQ(S, mkD(g, box)))), a]);
  const S2 = mk(), b7 = [J('07:22'), AHO(), COOLEY()];
  safe(() => S2.ejHear(GID, { game: g, plays: [EJ()] })); onScreen(S2, g, b7);
  const l7 = outLine(liveNow(safe(() => briefQ(S2, mkD(g, b7))))), g3 = G(3, 10, 0), b9 = [J('09:40'), AHO(), COOLEY()]; onScreen(S2, g3, b9, Date.now() + 2000);
  const l9 = outLine(liveNow(safe(() => briefQ(S2, mkD(g3, b9)))));
  T('R3. a player his box takes back (7:22 on ice after the play, then 9:40): named while ejected, then not', () => [/Seth Jarvis \(CAR\) — ejected/.test(l7) && l9 === '', [l7, l9]]);
  const S3 = mk(); safe(() => S3.ejHear(GID, { game: g, plays: [EJ()] })); const g0 = G(2, 17, 0); onScreen(S3, g0, box);
  const b0 = liveNow(safe(() => briefQ(S3, mkD(g0, box)))), l0 = outLine(b0);
  T('R3. (guard) a reading of a moment before the play (P2 17:00): no line', () => [!!b0 && l0 === '', l0]);
  const gF = G(3, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final', homeTeamScore: 1 }); onScreen(S3, gF, box);
  const bF = safe(() => S3.nhlQuiet(() => S3.brief(mkD(gF, box)))), lF = outLine(bF);
  T('R3. (guard) at a final: no line', () => [typeof bF === 'string' && bF.length > 200 && lF === '', lF]);
  const S4 = mk(), gn = { ...G(2, 14, 0), sport: 'nba' }; safe(() => S4.ejHear(GID, { game: g, plays: [EJ()] }));
  const b4 = safe(() => S4.brief({ ...mkD(gn, box) })), ln4 = outLine(b4);
  T('R3. (guard) another sport\'s briefing: no line', () => [!!liveNow(b4) && ln4 === '', ln4]);
}
{ // two of them, both sides
  const S = mk(), g = G(3, 5, 0), box = [J(), AHO(), COOLEY()];
  safe(() => S.ejHear(GID, { game: g, plays: [EJ(), PEN('Cross-checking + Match-penalty', 25, 8483431, 'Logan', 'Cooley', 59, 3, 8, 30)] })); onScreen(S, g, box);
  const ln = outLine(liveNow(safe(() => briefQ(S, mkD(g, box)))));
  T('R3. two ejected (one a side): one line, each with his side — "Seth Jarvis (CAR) — ejected — game misconduct at P2 16:11 · Logan Cooley (UTA) — ejected — match penalty at P3 8:30"', () => [ln === 'Out of the game: Seth Jarvis (CAR) — ejected — game misconduct at P2 16:11 · Logan Cooley (UTA) — ejected — match penalty at P3 8:30', ln]);
}
{ // the source: what the line reads, and what READING_SYSTEM says it is for
  const b = uncomment(fnBody('  function ejBriefOf('));
  T('R3. (source) ejBriefOf reads ejOf with its save (the reading\'s own moment) and nothing else of Real\'s: no read, storage, note or Claude call', () => [/ejOf\(b, game, true\)/.test(b) && !/realGet|bgGet|\bgs\(|gsOk\(|GM_setValue|\bnote\(|noteOnce|askClaude|edgeSend|fetch\(|\.label\b|\.detail\b|primaryPlayerId/.test(b), b.length]);
  T('R3. (source) LIVE NOW pushes it after the box\'s leaders, the NHL only', () => [/for \(const b of leaders\) L\.push\([^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n\s*if \(sport === 'nhl'\) \{ try \{ const ej = ejBriefOf\(d\.stats\?\.playerBoxScores, game, tk\); if \(ej\.length\) L\.push\(`Out of the game: \$\{ej\.join\(' · '\)\}`\)/.test(SRC), '']);
  const S = mk(), RS = String(safe(() => S.READING_SYSTEM) || '');
  const hkOf = () => { const i = RS.indexOf('· Hockey —'), j = RS.indexOf('\n', i); return i < 0 ? '' : RS.slice(i, j < 0 ? undefined : j); }, hk = hkOf();
  T('R3. READING_SYSTEM\'s hockey bullet says what the line is for: he plays no more — his lines end at what he has, his ice time to his teammates', () => [/Also \(1\.70\.0\): LIVE NOW's "Out of the game" line names a player thrown out tonight/.test(hk) && /he plays no more/.test(hk) && /his ice time, his power-play time and his shots to his teammates/.test(hk), hk.slice(-460)]);
  T('R3. (third round) …in the words that are true: his lines settled at what he has, never void; the kinds the line names — a game misconduct (the aggressor\'s among them), a match penalty, a gross misconduct', () => { const a = hk.slice(hk.indexOf('Also (1.70.0)'));
    return [/settled at what he has, never void/.test(a) && !/settled or void/.test(a) && /gross misconduct/.test(a) && /aggressor/.test(a) && /match penalty/.test(a) && /game misconduct/.test(a), a]; });
}
done();
