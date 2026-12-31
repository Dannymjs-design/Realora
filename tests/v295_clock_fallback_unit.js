// 1.95.0 — the timer's fallback: BALLDONTLIE's live scores as the last outside clock (source `bd`), through his Edge. The owner, Dec 31 2026: "Run both timers side by side on the same live games. For each sport, use the
// one that's faster and correct, with the other as fallback", "If one source stalls or goes down, switch to the other automatically". Measured that night: theirs loses everywhere, so it only stands behind the others.
// Made-up games and answers; every check is wrong on 1.93.0 (RP_FILE=<a copy without it>: its names are not there).
//  1 where it stands  2 their rows read: period, clock, break, score  3 never asked while another clock answers  4 the others down: one look in 20 s, dated by Edge  5 Real standing still  6 what a sighting may do: only down,
//  only when clearly wrong, only a clock that runs as a clock  7 period or score disagree: set aside  8 a stuck clock does nothing  9 its words  10 off, plan, no answer
'use strict';
const fs = require('fs'), path = require('path'), { check, done } = require('./_script'), { feed, tab } = require('./_feed');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), has = n => new RegExp(`\\b${n}\\b`).test(SRC);
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String(e && e.stack || e).slice(0, 500); } check(name, !!ok, d); };
const NAMES = ['EXT_SPORTS', 'EXT_WHO', 'extObs', 'extState', 'extGame', 'extTick', 'extReport', 'clockWho', 'extPull', 'extDead', '~sbySee', '~sbyClkTick', '~sbyClkDue', '~sbyPull', '~SBY', '~sbyReport', '~SBY_LOOK', '~SBY_PULL', 'bdAt', 'diagReport'];
const T0 = Date.parse('2026-12-31T01:30:00Z'), DAY = '2026-12-30';
/** Real's game on screen: Harbor City Gulls at Stonebridge Owls, women's college, 3rd quarter, 6:00 left, 41-38. */
const RG = (o = {}) => ({ id: 601, sport: 'ncaaw', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 41, homeTeamScore: 38, dateTime: '2026-12-31T00:00:00Z', awayTeamId: 11, homeTeamId: 12, awayTeam: { id: 11, key: 'HCG', name: 'Gulls', city: 'Harbor City' }, homeTeam: { id: 12, key: 'STB', name: 'Owls', city: 'Stonebridge' }, ...o });
const TM = (id, col, nick, ab) => ({ id, name: nick, full_name: `${col} ${nick}`, college: col, abbreviation: ab });
/** Their row of it (and a decoy of the same night). */
const BG = (o = {}) => ({ id: 6990001, date: '2026-12-31T00:00:00.000Z', season: 2026, status: 'in', status_state: 'in_progress', period_detail: '5:40 - 3rd Quarter', period: 3, home_team: TM(72, 'Stonebridge', 'Owls', 'STB'), visitor_team: TM(71, 'Harbor City', 'Gulls', 'HCG'), home_score: 38, away_score: 41, ...o });
const DECOY = { id: 6990002, date: '2026-12-31T00:00:00.000Z', season: 2026, status: 'in', status_state: 'in_progress', period_detail: '1:00 - 3rd Quarter', period: 3, home_team: TM(74, 'Stonebridge State', 'Hawks', 'STBS'), visitor_team: TM(73, 'Harbor', 'Seals', 'HAR'), home_score: 30, away_score: 29 };
let now = T0;
function world(o = {}) {
  let row = BG(o.row || {}); const F = feed({ 're:^/ncaaw/v1/games\\?': () => ({ data: [DECOY, row], meta: { per_page: 100 } }), 're:^/ncaaw/v1/games/6990001$': () => ({ data: row }) });
  const gm = req => { setTimeout(() => req.onerror({ status: 0 }), 0); return { abort() {} }; }; // every other outside host: no answer
  const S = tab(NAMES, F, { t0: (now = o.t0 || T0), load: { gm }, settings: { kalshiClock: false }, ...(o.tab || {}) }), g = RG(o.real || {});
  Object.assign(S.cur, { key: 'ncaaw:601', sport: 'ncaaw', watch: { id: 601, sport: 'ncaaw' }, gameId: 601, game: g, gameAt: now, data: { sport: 'ncaaw', label: 'HCG @ STB', names: { a: ['HCG', 'Gulls', 'Harbor City', 'Harbor City Gulls'], h: ['STB', 'Owls', 'Stonebridge', 'Stonebridge Owls'] } } });
  const G = S.extGame(), st = G.srcs.bd, others = v => { for (const x of Object.values(G.srcs)) if (x.name !== 'bd') { x.phase = v ? 'none' : 'poll'; x.next = now + 9e9; } };
  /** Time passes: the outside clocks' own turn every 600 ms (as extTick has it), Real's game kept "just read". */
  const run = async ms => { for (let t = 0; t < ms; t += 600) { S.cur.gameAt = now; S.extTick(now, () => true); await S.go(600); now += 600; } };
  return { S, F, G, st, others, run, set: r => { row = BG(r); }, obs: () => S.extObs.bd.filter(x => x.key === 'ncaaw:601') };
}

(async () => {
  if (!has('sbyClkTick')) { for (const n of ['1a', '2a', '3a', '4a', '5a', '6a', '7a', '8a', '9a', '10a']) check(`${n} (this copy has no fallback clock)`, false); return done(); }
  /* ---- 1 */
  { const { S } = world(), E = S.EXT_SPORTS;
    await T('1a `bd` is the last source of the NBA, the WNBA, both colleges, the NFL, college football and the NHL, and of no other sport; the others stand in the order they had', () => [['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl'].every(s => E[s][E[s].length - 1] === 'bd' && E[s].indexOf('bd') === E[s].length - 1) && !E.mlb.includes('bd') && !E.ncaabb.includes('bd') && JSON.stringify(E.nba) === '["nba","nbap","kalshi","espn","bd"]' && JSON.stringify(E.nfl) === '["kalshi","espn","bd"]', E]);
    await T('1b its block: no request of its own, no storage, nothing logged but a crash: it asks through the feed alone', () => { const a = SRC.indexOf('  /* ---- 1.95.0 — the other source stands by (sby*) */'), b = SRC.indexOf('  /* ---- 1.95.0 — the other source stands by (end) */'), code = SRC.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"])\/\/ .*$/gm, '$1'), bad = code.match(/\b(?:gs|gsOk|GM_setValue|GM_getValue|GM_xmlhttpRequest|realGet\w*|bgGet|extGet|fetch|askClaude|claudeJson|edgeSend|elPost|alertSend|note|pgNote|stcSee|hmLiveLand|hmPutL|hmKeep|sxPut)\(/g); return [a > 0 && b > a && !bad && !/api\.balldontlie/.test(SRC.slice(a, b)), bad]; });
  }
  /* ---- 2 */
  { const { S } = world(), see = (sp, r) => { const x = S.sbySee(sp, r); return x && [x.st, x.pn, x.left, x.brk ? 1 : 0, x.sc[0], x.sc[1]].join(); }, L = [
    ['nba', { status_state: 'in_progress', period: 4, time: 'Q4 9:55', home_team_score: 90, visitor_team_score: 75 }, '1,4,595,0,75,90'], ['nba', { status_state: 'in_progress', period: 2, time: 'Q2 :43.4', home_team_score: 50, visitor_team_score: 51 }, '1,2,43.4,0,51,50'],
    ['nba', { status_state: 'in_progress', period: 2, time: 'Half', home_team_score: 50, visitor_team_score: 51 }, '1,2,0,1,51,50'], ['nba', { status_state: 'final', period: 4, time: 'Final', home_team_score: 101, visitor_team_score: 99 }, '2,,,1,99,101'], ['nba', { status_state: 'scheduled', period: 0, time: null, status: '2026-12-31T02:00:00Z' }, '0,,,1,,'],
    ['ncaam', { status: 'in', status_state: 'in_progress', period: 2, period_detail: '5:17 - 2nd Half', home_score: 60, away_score: 58 }, '1,2,317,0,58,60'], ['ncaam', { status: 'in', status_state: 'in_progress', period: 1, period_detail: 'Halftime', home_score: 30, away_score: 28 }, '1,1,0,1,28,30'],
    ['ncaaw', { status: 'in', status_state: 'in_progress', period: 3, period_detail: 'End of 3rd Quarter', home_score: 44, away_score: 40 }, '1,3,0,1,40,44'], ['ncaam', { status: 'in', status_state: 'in_progress', period: 2, period_detail: 'End of 2nd Half', home_score: 70, away_score: 70 }, '1,2,0,1,70,70'],
    ['ncaam', { status: 'pre', status_state: 'scheduled', period: 0, period_detail: 'Wed, December 30th at 10:00 PM EST' }, '0,,,1,,'], ['ncaaf', { status: 'in', status_state: 'in_progress', period: 3, time: '3:17', home_score: 14, away_score: 10 }, '1,3,197,0,10,14'],
    ['nhl', { status_state: 'in_progress', game_state: 'LIVE', period: 3, time_remaining: '14:52', in_intermission: false, home_score: 3, away_score: 3 }, '1,3,892,0,3,3'], ['nhl', { status_state: 'in_progress', game_state: 'LIVE', period: 2, time_remaining: '00:00', in_intermission: true, home_score: 1, away_score: 0 }, '1,2,0,1,0,1'], ['nhl', { status_state: 'in_progress', game_state: 'LIVE', period: 1, time_remaining: '12:34', in_intermission: true, home_score: 2, away_score: 0 }, '1,1,0,1,0,2'] /* (measured Dec 31: in a break their clock is the break's own countdown, the period still the one just played: 0:00 of it, a break, never a clock) */,
    ['nfl', { status: '4:32 - 3rd Quarter', status_state: 'in_progress', home_team_score: 17, visitor_team_score: 13 }, '1,3,272,0,13,17'], ['nfl', { status: '12/31 - 8:15 PM EST', status_state: 'scheduled', home_team_score: null, visitor_team_score: null }, '0,,,1,,']], bad = L.filter(([sp, r, w]) => see(sp, r) !== w).map(([sp, r, w]) => [sp, r.time || r.period_detail || r.time_remaining || r.status, see(sp, r), w]);
    await T('2a their rows of seven leagues read as: on / over / to come, the period, the seconds left, a break, the score (16 made-up rows, each as their feeds write it)', () => [!bad.length, bad]);
  }
  /* ---- 3 */
  { const W = world(); W.others(false); await W.run(90e3);
    await T('3a while another outside clock of the game is asked and has not failed twice running, theirs is not asked at all: 90 s, 0 addresses', () => [W.F.asked.length === 0 && W.st.asked === 0 && /standing by/.test(W.st.why), [W.F.asked.length, W.st.asked, W.st.why]]);
  }
  /* ---- 4 */
  { const W = world(); W.others(true); await W.run(100e3); const ask = W.F.asked.filter(p => /games\/6990001$/.test(p)), o = W.obs();
    await T('4a the others not found, resting or off: the game is found on their day\'s list (both sides, never the decoy) and then looked at by its own address', () => [W.st.id === '6990001' && /^HCG @ STB/.test(W.st.label) && ask.length >= 3 && W.F.asked.some(p => /^\/ncaaw\/v1\/games\?dates\[\]=2026-12-30/.test(p)), [W.st.id, W.st.label, W.F.asked.slice(0, 3)]]);
    await T('4b one look in 20 s at most: in 100 s no more than six', () => [ask.length <= 6 && W.st.asked <= 6, [ask.length, W.st.asked]]);
    await T('4c a sighting: Real\'s period, their clock (5:40 = 340 s), dated by when Edge read it, not by when it came here', () => [o.length === 1 && o[0].period === 3 && o[0].left === 340 && o[0].at >= T0 && o[0].at <= T0 + 30e3 && W.S.bdAt('/ncaaw/v1/games/6990001') >= o[0].at, o]);
    W.set({ period_detail: '5:10 - 3rd Quarter' }); await W.run(45e3); const o2 = W.obs();
    await T('4d …and the next one as their clock moves', () => [o2.length === 2 && o2[1].left === 310 && o2[1].at > o2[0].at, o2.map(x => x.left)]);
    await T('4e as soon as another clock is back it is left alone again', async () => { W.others(false); const n = W.F.asked.length; await W.run(60e3); return [W.F.asked.length === n && W.st.due === false, [W.F.asked.length - n, W.st.due]]; });
  }
  /* ---- 5 */
  { const W = world(); await T('5a "the others are down" is: every one of them off for the session, resting, not found, or failing twice running; one failure is not', () => { const G = W.G, D = () => W.S.sbyClkDue(G, now), r = []; r.push(D()); G.srcs.espn.fails = 1; G.srcs.ncaa.fails = 1; r.push(D()); G.srcs.espn.fails = 2; G.srcs.ncaa.offUntil = now + 60e3; r.push(D()); G.srcs.ncaa.offUntil = 0; r.push(D()); G.srcs.ncaa.phase = 'none'; r.push(D()); return [r.join() === 'false,false,true,false,true', r]; }); }
  /* ---- 6 */
  { const W = world(); W.others(true); await W.run(30e3); W.set({ period_detail: '5:20 - 3rd Quarter' }); await W.run(25e3); const o = W.obs(), P = (left, o2 = {}) => W.S.sbyPull({ left, from: 'real', running: true, ...o2 }, now, 'ncaaw:601', 3), c = P(360);
    await T('6a two sightings that run as a clock does (5:40, then 5:20 some 20 s later): a clock shown at 6:00 is 40 s over the ceiling and comes down, by 20 s at most', () => [o.length === 2 && c.pulled && c.from === 'bd' && c.left === 340 && Math.round(c.down) === 20, [o.map(x => x.left), c]]);
    await T('6b …one at 5:35 comes down to 5:20', () => { const x = P(335); return [x.pulled && x.left === 320, x]; });
    await T('6c a clock within 8 s over it is a good clock: left alone (5:27, 5:20, 5:00 unchanged, the very same object)', () => { const a = { left: 327, from: 'real' }, b = { left: 320, from: 'espn' }, d = { left: 300, from: 'real' }; return [[a, b, d].every(x => W.S.sbyPull(x, now, 'ncaaw:601', 3) === x), 0]; });
    await T('6d never up: a clock under theirs is never touched, and extPull with theirs alone gives what it was given', () => { const a = { left: 120, from: 'real', running: true }; return [W.S.extPull(a, now, 'ncaaw:601', 3) === a, W.S.extPull(a, now, 'ncaaw:601', 3)]; });
    await T('6e another period\'s sightings are no ceiling, nor a sighting 90 s old', () => { const a = { left: 600, from: 'real' }; return [W.S.sbyPull(a, now, 'ncaaw:601', 4) === a && W.S.sbyPull(a, now + 100e3, 'ncaaw:601', 3) === a, 0]; });
    await T('6f with the others back it is no ceiling any more', () => { W.st.due = false; const a = { left: 600, from: 'real' }, same = W.S.sbyPull(a, now, 'ncaaw:601', 3) === a; W.st.due = true; return [same, 0]; });
    const W1 = world(); W1.others(true); await W1.run(30e3);
    await T('6g one sighting alone is no ceiling (it may be anything)', () => { const a = { left: 600, from: 'real' }; return [W1.obs().length === 1 && W1.S.sbyPull(a, now, 'ncaaw:601', 3) === a, W1.obs().length]; });
    const W2 = world(); W2.others(true); await W2.run(30e3); W2.set({ period_detail: '2:00 - 3rd Quarter' }); await W2.run(25e3);
    await T('6h a clock that fell 220 s in 20 s is no clock: no ceiling', () => { const a = { left: 360, from: 'real' }; return [W2.obs().length === 2 && W2.S.sbyPull(a, now, 'ncaaw:601', 3) === a, W2.obs().map(x => x.left)]; });
    const W3 = world({ row: { period_detail: '5:00 - 3rd Quarter' } }); W3.others(true); await W3.run(30e3); W3.set({ period_detail: '5:30 - 3rd Quarter' }); await W3.run(25e3);
    await T('6i …nor one that went up', () => { const a = { left: 360, from: 'real' }; return [W3.obs().length === 2 && W3.S.sbyPull(a, now, 'ncaaw:601', 3) === a, W3.obs().map(x => x.left)]; });
  }
  /* ---- 7 */
  { const W = world({ row: { period: 4, period_detail: '9:40 - 4th Quarter' } }); W.others(true); await W.run(50e3);
    await T('7a their period is not Real\'s: set aside, no sighting', () => [W.obs().length === 0 && W.st.ignored >= 1 && W.st.used === 0, [W.obs().length, W.st.ignored, W.st.used]]);
    const V = world({ row: { home_score: 47, away_score: 41 } }); V.others(true); await V.run(50e3);
    await T('7b their score is not Real\'s (nine points apart): set aside', () => [V.obs().length === 0 && V.st.ignored >= 1, [V.obs().length, V.st.ignored]]);
    const U = world({ row: { period_detail: 'End of 3rd Quarter' } }); U.others(true); await U.run(50e3);
    await T('7c a break of theirs is no clock', () => [U.obs().length === 0 && U.st.brk >= 1, [U.obs().length, U.st.brk]]);
  }
  /* ---- 8 */
  { const W = world({ row: { period_detail: '9:00 - 3rd Quarter' } }); W.others(true); await W.run(130e3); const a = { left: 200, from: 'real', running: true };
    await T('8a a clock of theirs that sticks (9:00 for two minutes while Real\'s runs from 6:00 down): set aside (more than a minute over the one Real has), and were it taken it is a high ceiling: the clock shown is never moved by it', () => [W.obs().length === 0 && W.st.ignored >= 1 && W.S.sbyPull(a, now, 'ncaaw:601', 3) === a && W.S.extPull(a, now, 'ncaaw:601', 3) === a, [W.obs().map(x => x.left), W.st.ignored]]);
    const V = world({ row: { period_detail: '6:30 - 3rd Quarter' } }); V.others(true); await V.run(30e3); V.set({ period_detail: '6:29 - 3rd Quarter' }); await V.run(100e3); const b = { left: 200, from: 'real', running: true };
    await T('8b …and one stuck half a minute over Real\'s is taken twice and does nothing either', () => [V.obs().length === 2 && V.S.sbyPull(b, now, 'ncaaw:601', 3) === b, V.obs().map(x => x.left)]);
  }
  /* ---- 9 */
  { const W = world(); W.others(true); await W.run(30e3); W.set({ period_detail: '5:20 - 3rd Quarter' }); await W.run(25e3); const c = W.S.sbyPull({ left: 345, from: 'real', running: true }, now, 'ncaaw:601', 3), w = W.S.clockWho(c), rep = W.S.extReport().join('\n');
    await T('9a clockWho names it as it names the others: "the clock from BALLDONTLIE\'s live scores, taken down ~N s to its last look"', () => [w === "the clock from BALLDONTLIE's live scores, taken down ~20 s to its last look", w]);
    await T('9b …and the NBA\'s play-by-play keeps its own words', () => { const x = W.S.clockWho({ from: 'nbap', pulled: true, down: 3 }); return [x === "the clock from the NBA's play-by-play, taken down ~3 s to its newest play", x]; });
    await T('9c 🔧\'s report of the outside clocks has its line with counts: matched, asked, answered, failed, sightings taken and set aside', () => [/BALLDONTLIE: matched HCG @ STB — asked \d+, answered \d+, failed \d+; sightings taken 2, set aside as a mismatch 0/.test(rep), rep.slice(0, 600)]);
    await T('9d …and the block\'s own line counts its looks', () => [/^The other source standing by: clock looks \d+, /.test(W.S.sbyReport()), W.S.sbyReport()]);
  }
  /* ---- 10 */
  { const W = world({ tab: { key: false } }); W.others(true); await W.run(60e3);
    await T('10a no Edge key: nothing asked, nothing said wrong, the others go on as they are', () => [W.F.asked.length === 0 && W.obs().length === 0 && W.st.asked === 0, [W.F.asked.length, W.st.why]]);
    const V = world(); V.others(true); V.F.plan(/ncaaw/); await V.run(120e3); const a = { left: 600, from: 'real' };
    await T('10b their plan has not got the league: no sighting, no ceiling, the clock as 1.93.0 has it', () => [V.obs().length === 0 && V.S.sbyPull(a, now, 'ncaaw:601', 3) === a, [V.obs().length, V.st.why]]);
    const U = world(); U.others(true); U.F.mode('silent'); await U.run(120e3);
    await T('10c Edge never answers: counted as failed, nothing else happens', () => [U.obs().length === 0 && U.st.failed >= 1 && U.S.sbyPull(a, now, 'ncaaw:601', 3) === a, [U.st.asked, U.st.failed]]);
  }
  done();
})();
