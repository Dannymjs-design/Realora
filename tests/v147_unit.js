// 1.47 — Kalshi's live game clock for football (NFL, college) and the NHL; the Live view's tiles switch when their pick falls under the bar.
//   §1 Kalshi beyond basketball (the user: "Hows the kalshi clock for games holding up? if doing well , can we add it for more sports?" — his
//      reports: both college games matched, every request answered, none set aside). Made-up answers in the shape of Kalshi's public API,
//      written here by hand (invented teams, ids f1c7…, stamps, clocks, scores — no Kalshi answer is kept in the project):
//      the sources per sport; the two addresses only (NFL / NCAAF / NHL lists; football_game / hockey_match on the older path); an NFL game
//      and an NHL game found by name and their clocks taken; the periods (quarters, hockey's periods, overtime, the shoot-out); a game whose
//      answers come in a shape the panel can't read (a period word, a status, in play with no time) while Real's clock runs let go after
//      KALSHI_UNREAD of them — never one read before, never while Real is at a break, never for Kalshi's delay flag or a game it still has
//      scheduled, never in basketball —, said in the 🔧 report with nothing of Kalshi's; a hockey match whose score keeps disagreeing
//      dropped from 2 goals; off by default — no request.
//   §2 the Live tiles (the user, a screenshot: "Winner RMA 45% now — read before the game: RMA or Draw 69%" — "they are also supposed to get
//      switched live when it goes below threshold which winner rma been supposed to be gone"): under the winner's bar the Winner tile takes
//      the Live card closest to a plain win (its number the card's), else "coin flip · leans …" with no number; a Spread / Total pick under
//      the bar or lost leaves its tile for the Live card of that question, else "nothing at your bar now"; the Pre-game view's tiles and a
//      reading's own cards as 1.46 drew them (git show 6f8f9fd).
//   node tests/v147_unit.js
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const path = require('path'), fs = require('fs');

let NOW = Date.UTC(2026, 11, 6, 19, 0, 0); const realNow = Date.now; Date.now = () => NOW;
const KHOST = 'api.elections.kalshi.com', KAPI = `https://${KHOST}/trade-api/v2`;
const ID_NFL = 'f1c70000-0000-4000-8000-000000000301', ID_NHL = 'f1c70000-0000-4000-8000-000000000401', ID_CFB = 'f1c70000-0000-4000-8000-000000000501';
const NAMES = ['extTick', 'extState', 'extObs', 'extSee', 'extScoreOk', 'cur', 'view', 'settings', 'setNow', 'diag', 'diagReport', 'kalshiPick', 'kalshiPeriod', 'kalshiReport', 'kalshiOn', 'kalshiGet',
  'KALSHI_URL', 'KALSHI_UNREAD', 'EXT_SPORTS', 'netFlush', 'netAll'];
const START = new Date(NOW - 3600e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
// ---- made-up lists (each with a decoy of another kind or league)
const LISTS = {
  NFL: [
    { id: ID_NFL, type: 'football_game', title: 'Harborview Gulls at Pinecrest Rams', start_date: START, details: { league: 'NFL' } },
    { id: 'f1c70000-0000-4000-8000-000000000302', type: 'basketball_game', title: 'Harborview Gulls at Pinecrest Rams', start_date: START, details: { league: 'NFL' } },
    { id: 'f1c70000-0000-4000-8000-000000000303', type: 'football_game', title: 'Lakeside Owls at Stonebridge Bears', start_date: START, details: { league: 'NFL' } },
  ],
  NCAAF: [{ id: ID_CFB, type: 'football_game', title: 'Harborview State at Pinecrest', start_date: START, details: { league: 'NCAAF' } }],
  NBA: [{ id: 'f1c70000-0000-4000-8000-000000000601', type: 'basketball_game', title: 'Harborview Gulls at Pinecrest Rams', start_date: START, details: { league: 'NBA' } }],
  NHL: [
    { id: ID_NHL, type: 'hockey_match', title: 'Northport Owls at Stonebridge Bears', start_date: START, details: { league: 'NHL' } },
    { id: 'f1c70000-0000-4000-8000-000000000402', type: 'football_game', title: 'Northport Owls at Stonebridge Bears', start_date: START, details: { league: 'NHL' } },
  ],
};
const live = (id, type, d) => ({ live_data: { type, milestone_id: id, details: { status: 'inprogress', widget_status: 'live', provider: 'txodds', live_data_delayed: false, last_event_is_timeout: false, last_event_created_ts: Math.floor(NOW / 1000) - 20, last_updated_ts: Math.floor(NOW / 1000) - 1, ...d } } });
/** A stand-in Kalshi: the lists above, live data from `next()` (a details patch), every other host refused. */
function gmOf(next) {
  const fn = req => {
    fn.urls.push(req.url);
    const done = (status, body) => req.onload({ status, responseHeaders: '', responseText: JSON.stringify(body), finalUrl: req.url });
    if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; }
    fn.kalshi.push(req.url);
    if (/\/milestones\?/.test(req.url)) { done(200, { cursor: '', milestones: LISTS[/competition=(\w+)/.exec(req.url)[1]] || [] }); return { abort() {} }; }
    const id = /milestone\/([0-9a-f-]+)$/.exec(req.url)[1], p = next(id);
    if (!p) { req.onerror({ status: 0 }); return { abort() {} }; }
    done(200, live(id, id === ID_NHL ? 'hockey_match' : 'football_game', p));
    return { abort() {} };
  };
  fn.urls = []; fn.kalshi = [];
  return fn;
}
const on = () => ({ settings: { totalsHigh: false, kalshiClock: true } });
function setGame(S, g, names) { Object.assign(S.cur, { key: `${g.sport}:${g.id}`, sport: g.sport, watch: { id: g.id, sport: g.sport }, gameId: g.id, game: g, gameAt: NOW, data: { sport: g.sport, label: 'game', names } }); S.view.open = true; }
const tick = (S, n = 1, step = 1000) => { for (let i = 0; i < n; i++) { S.extTick(NOW, () => true); NOW += step; } };
const nflGame = (o = {}) => ({ id: 901, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 12, awayTeamScore: 10, homeTeamScore: 7, dateTime: START, awayTeam: { key: 'HBR', name: 'Gulls' }, homeTeam: { key: 'PNC', name: 'Rams' }, ...o });
const NFL_NAMES = { a: ['HBR', 'Gulls', 'Harborview', 'Harborview Gulls'], h: ['PNC', 'Rams', 'Pinecrest', 'Pinecrest Rams'] };
const nhlGame = (o = {}) => ({ id: 902, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 12, timeRemainingSeconds: 30, awayTeamScore: 1, homeTeamScore: 1, dateTime: START, awayTeam: { key: 'NPT', name: 'Owls' }, homeTeam: { key: 'STB', name: 'Bears' }, ...o });
const NHL_NAMES = { a: ['NPT', 'Owls', 'Northport', 'Northport Owls'], h: ['STB', 'Bears', 'Stonebridge', 'Stonebridge Bears'] };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

(async () => {
  // ============ 1. Kalshi's clock for football and the NHL ============
  {
    const S = load(NAMES, {});
    check('the sources: football Kalshi\'s and ESPN; the NHL its own feed, Kalshi\'s, ESPN; basketball as 1.30.1; baseball unchanged (ESPN); soccer none',
      JSON.stringify(S.EXT_SPORTS) === JSON.stringify({ nhl: ['nhl', 'kalshi', 'espn', 'bd'], nba: ['nba', 'nbap', 'kalshi', 'espn', 'bd'], wnba: ['kalshi', 'espn', 'bd'], ncaam: ['ncaa', 'kalshi', 'espn', 'bd'], ncaaw: ['ncaa', 'kalshi', 'espn', 'bd'], nfl: ['kalshi', 'espn', 'bd'], ncaaf: ['kalshi', 'espn', 'bd'], mlb: ['espn'], ncaabb: ['espn'] }) /* (1.95.0: BALLDONTLIE's behind all of them, looked at only while the others are down) */ /* (1.69.0: only the two new sources — the NBA's play-by-play beside its scoreboard, NCAA.com's game feed for college basketball; the user, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in 1.69.0?": "Yes please") */, S.EXT_SPORTS);
    const U = S.KALSHI_URL, D = '2026-12-06T13:00:00Z', M = 'f1c70000-0000-4000-8000-000000000301';
    const ok = ['NFL', 'NCAAF', 'NHL', 'NBA'].map(c => `${KAPI}/milestones?competition=${c}&minimum_start_date=${D}&limit=200`).concat([`${KAPI}/live_data/milestone/${M}`, `${KAPI}/live_data/football_game/milestone/${M}`, `${KAPI}/live_data/hockey_match/milestone/${M}`, `${KAPI}/live_data/hockey_game/milestone/${M}`]);
    const bad = ['MLB', 'EPL', 'NCAAB', 'Pro%20Football'].map(c => `${KAPI}/milestones?competition=${c}&minimum_start_date=${D}&limit=200`).concat([`${KAPI}/live_data/baseball_game/milestone/${M}`, `${KAPI}/live_data/soccer_game/milestone/${M}`, `${KAPI}/milestones?type=football_game&minimum_start_date=${D}&limit=200`, `${KAPI}/milestones/${M}/game_stats`, `${KAPI}/markets?event_ticker=X`]);
    check('KALSHI_URL: the NFL, college football and the NHL lists; football\'s and hockey\'s older live-data path', ok.every(u => U.test(u)), ok.filter(u => !U.test(u)));
    check('…never baseball, soccer, another league, a type list, game stats, markets', bad.every(u => !U.test(u)), bad.filter(u => U.test(u)));
    const P = S.kalshiPeriod;
    check('the periods: football\'s quarters (2 → 2), its overtime (1 → 5, a 2nd → 6); hockey\'s periods (3 → 3; a 4th as a period → 4), its overtime (1 → 4); a shoot-out, or another sport\'s word, none',
      P(2, 'quarter', 'nfl') === 2 && P(1, 'overtime', 'nfl') === 5 && P(2, 'overtime', 'ncaaf') === 6 && P(3, 'period', 'nhl') === 3 && P(4, 'period', 'nhl') === 4 && P(1, 'overtime', 'nhl') === 4 && P(1, 'shootout', 'nhl') === null && P(2, 'half', 'nfl') === null && P(2, 'quarter', 'nhl') === null,
      [P(2, 'quarter', 'nfl'), P(1, 'overtime', 'nfl'), P(3, 'period', 'nhl'), P(1, 'overtime', 'nhl'), P(1, 'shootout', 'nhl')]);
  }
  {
    // off by default: an NFL game for ten minutes, not one request to Kalshi
    const gm = gmOf(() => ({ period: 2, period_type: 'quarter', period_remaining_time: '8:10', away_points: 10, home_points: 7 })), S = load(NAMES, {}, { gm });
    setGame(S, nflGame(), NFL_NAMES); tick(S, 600);
    check('off by default (⚙ unticked): ten minutes of a live NFL game, not one request to Kalshi', S.kalshiOn() === false && gm.kalshi.length === 0, gm.kalshi.slice(0, 3));
  }
  {
    // an NFL game found by name, its clock taken
    let left = 490;
    const gm = gmOf(() => ({ period: 2, period_type: 'quarter', period_remaining_time: mmss(left), away_points: 10, home_points: 7, last_updated_ts: Math.floor(NOW / 1000) - 1 })), S = load(NAMES, on(), { gm });
    setGame(S, nflGame(), NFL_NAMES); tick(S, 1, 0);
    const st = S.extState.get('nfl:901')?.srcs.kalshi;
    check('NFL, ⚙ ticked: one GET of the NFL\'s list (competition=NFL), then Harborview @ Pinecrest matched — the football game, never the decoy of another kind or the other game', gm.kalshi.length === 1 && /competition=NFL&/.test(gm.kalshi[0]) && st && st.phase === 'poll' && st.id === ID_NFL && st.label === 'matched', [gm.kalshi, st && [st.phase, st.id]]);
    for (let i = 0; i < 6; i++) { tick(S, 1, 2000); left -= 2; }
    const ks = S.extObs.kalshi.filter(x => x.key === 'nfl:901');
    check('…its live data from the documented path, every 2 s; each change of its clock a sighting in Real\'s quarter (2nd, 8:10 → down)', gm.kalshi.slice(1).every(u => u === `${KAPI}/live_data/milestone/${ID_NFL}`) && ks.length >= 4 && ks.every(x => x.period === 2) && ks[0].left === 490 && st.used >= 4 && st.ignored === 0, [gm.kalshi.length, ks.map(x => x.left)]);
    // college football: NCAAF, its own list
    const gm2 = gmOf(() => ({ period: 3, period_type: 'quarter', period_remaining_time: '11:00', away_points: 14, home_points: 21 })), S2 = load(NAMES, on(), { gm: gm2 });
    setGame(S2, nflGame({ id: 903, sport: 'ncaaf', period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 4, awayTeamScore: 14, homeTeamScore: 21, awayTeam: { key: 'HBS', name: 'Harborview State' }, homeTeam: { key: 'PNC', name: 'Pinecrest' } }), { a: ['HBS', 'Harborview State'], h: ['PNC', 'Pinecrest'] });
    tick(S2, 3, 2000);
    const st2 = S2.extState.get('ncaaf:903')?.srcs.kalshi;
    check('college football: its own list (competition=NCAAF), matched, its 3rd quarter taken', /competition=NCAAF&/.test(gm2.kalshi[0] || '') && st2?.id === ID_CFB && S2.extObs.kalshi.some(x => x.key === 'ncaaf:903' && x.period === 3 && x.left === 660), [gm2.kalshi, st2 && st2.phase]);
  }
  {
    // the NHL: hockey_match, its periods
    let left = 748;
    const gm = gmOf(() => ({ period: 2, period_type: 'period', period_remaining_time: mmss(left), away_points: 1, home_points: 1, last_updated_ts: Math.floor(NOW / 1000) - 1 })), S = load(NAMES, on(), { gm });
    setGame(S, nhlGame(), NHL_NAMES); tick(S, 1, 0);
    for (let i = 0; i < 5; i++) { tick(S, 1, 2000); left -= 2; }
    const st = S.extState.get('nhl:902')?.srcs.kalshi, ks = S.extObs.kalshi.filter(x => x.key === 'nhl:902');
    check('NHL: its list (competition=NHL), Northport @ Stonebridge matched as Kalshi\'s hockey_match (never the decoy listed as football), its 2nd period\'s clock taken', /competition=NHL&/.test(gm.kalshi[0] || '') && st?.id === ID_NHL && ks.length >= 3 && ks.every(x => x.period === 2) && ks[0].left === 748, [gm.kalshi[0], st && st.id, ks.map(x => x.left)]);
    check('…the NHL\'s own feed and ESPN still asked beside it (refused here) — Kalshi one more stream', gm.urls.some(u => /api-web\.nhle\.com/.test(u)) && gm.urls.some(u => /site\.api\.espn\.com/.test(u)), gm.urls.filter(u => !u.includes(KHOST)).slice(0, 3));
  }
  {
    // a hockey match whose score keeps disagreeing: dropped from 2 goals (a goal is a lot in hockey); at 1 goal never
    for (const [ra, rh, want] of [[1, 1, true], [1, 0, false]]) {
      let left = 700;
      const gm = gmOf(() => ({ period: 2, period_type: 'period', period_remaining_time: mmss(left), away_points: 4, home_points: 0, last_updated_ts: Math.floor(NOW / 1000) - 1 })), S = load(NAMES, on(), { gm });
      setGame(S, nhlGame({ awayTeamScore: ra, homeTeamScore: rh }), NHL_NAMES); tick(S, 1, 0);
      for (let i = 0; i < 40; i++) { tick(S, 1, 2000); left -= 2; }
      const st = S.extState.get('nhl:902').srcs.kalshi;
      check(`NHL at ${ra}-${rh}, Kalshi saying 4-0 every answer: ${want ? 'dropped after 34 in a row (Real\'s total 2 — 20 before 1.66 (c), the same time at its answers every 1.2 s)' : 'kept — Real\'s total 1 is too early to tell'}`, want ? st.phase === 'none' && /score kept disagreeing/.test(st.why) : st.phase === 'poll', [st.phase, st.why]);
    }
  }
  {
    // a sport whose live data the panel can't read: let go after KALSHI_UNREAD answers while Real's clock runs
    const gm = gmOf(() => ({ period: 2, period_type: 'Q', period_remaining_time: '8:10', away_points: 10, home_points: 7 })), store = on(), S = load(NAMES, store, { gm });
    setGame(S, nflGame(), NFL_NAMES); tick(S, 1, 0);
    const N = S.KALSHI_UNREAD;
    tick(S, (N + 5) * 2, 1000);
    const st = S.extState.get('nfl:901').srcs.kalshi, n1 = gm.kalshi.length;
    check(`answers whose period the panel can't read (another word for a quarter), Real's clock running: let go after ${N} — "its clock couldn't be read — stopped asking for this game"`, N === 50 && st.phase === 'none' && /clock couldn't be read — stopped asking/.test(st.why) && n1 === 1 + N, [st.phase, st.why, n1]);
    tick(S, 120, 1000);
    check('…not one more request in the next two minutes', gm.kalshi.length === n1, gm.kalshi.length);
    const rep = S.kalshiReport().join('\n'), log = JSON.stringify(S.diag.items);
    check('…the 🔧 report says it, with nothing of Kalshi\'s (no title, id, provider, clock, score)', new RegExp(`nfl .*: its clock couldn't be read — stopped asking for this game — asked ${1 + N}, answered ${1 + N}`).test(rep) && !/f1c7|Harborview Gulls at|txodds|8:10|\bQ\b/.test(rep), rep);
    check('…and the problem log once: "Kalshi\'s live game data had no clock the panel could read", the game as Real names it, nothing of Kalshi\'s', /Kalshi's live game data had no clock the panel could read/.test(log) && !/f1c7|txodds|(?<!\d)8:10(?!:\d\d| ?[AP]M)/.test(log) /* (1.63.2: the log's own time — 08:10:24 — is not Kalshi's clock; the check failed on a run at 8:10) */, log.slice(0, 400));
  }
  {
    // never let go once read; never counted while Real is at a break
    let n = 0;
    const gm = gmOf(() => (n++ === 0 ? { period: 2, period_type: 'quarter', period_remaining_time: '8:10', away_points: 10, home_points: 7 } : { period: 2, period_type: 'Q', period_remaining_time: '8:00', away_points: 10, home_points: 7 })), S = load(NAMES, on(), { gm });
    setGame(S, nflGame(), NFL_NAMES); tick(S, 1, 0); tick(S, 90, 1000);
    const st = S.extState.get('nfl:901').srcs.kalshi;
    check('a game whose clock was read once is never let go (40+ unreadable answers after it — set aside, asked on)', st.phase === 'poll' && gm.kalshi.length > 40, [st.phase, gm.kalshi.length]);
    const gm2 = gmOf(() => ({ period: 2, period_type: 'Q', period_remaining_time: '0:00', away_points: 10, home_points: 7 })), S2 = load(NAMES, on(), { gm: gm2 });
    setGame(S2, nflGame({ periodName: 'End 2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }), NFL_NAMES); tick(S2, 1, 0); tick(S2, 400, 1000);
    const st2 = S2.extState.get('nfl:901').srcs.kalshi;
    check('…while Real\'s clock is at a break (End 2nd — halftime) nothing is counted: still asked, at the break\'s 6 s', st2.phase === 'poll' && gm2.kalshi.length > 40, [st2.phase, st2.why, gm2.kalshi.length]);
    // (review) a lag is never counted: Kalshi still has it scheduled, or flags its answers delayed, while Real's clock runs — then its clock
    for (const [what, early] of [['still scheduled', { status: 'scheduled', period: 0, period_type: '', period_remaining_time: '' }], ['flagged delayed', { live_data_delayed: true, period: 2, period_type: 'quarter', period_remaining_time: '8:10', away_points: 10, home_points: 7 }]]) {
      let m = 0, left = 490;
      const gm3 = gmOf(() => (m++ < 45 ? early : { period: 2, period_type: 'quarter', period_remaining_time: mmss(left -= 2), away_points: 10, home_points: 7, last_updated_ts: Math.floor(Date.now() / 1000) - 1 })), S3 = load(NAMES, on(), { gm: gm3 });
      setGame(S3, nflGame(), NFL_NAMES); tick(S3, 1, 0); tick(S3, what === 'still scheduled' ? 15 * 47 : 2 * 47, 1000); tick(S3, 20, 1000);
      const st3 = S3.extState.get('nfl:901').srcs.kalshi, ks = S3.extObs.kalshi.filter(x => x.key === 'nfl:901');
      check(`…Kalshi ${what} for 45 answers while Real's clock runs: never counted — kept, and its clock taken once it comes`, st3.phase === 'poll' && gm3.kalshi.length > 46 && ks.length >= 2, [st3.phase, st3.why, gm3.kalshi.length, ks.length]);
    }
    // a status word the panel doesn't know, or in play with no time: the shape it can't read — counted
    for (const [what, ans] of [['a status word it doesn\'t know', { status: 'zebra_phase', widget_status: '', period: 2, period_type: 'quarter', period_remaining_time: '8:10', away_points: 10, home_points: 7, last_updated_ts: 1 }], ['in play with no time', { status: 'inprogress', period: 2, period_type: 'quarter', period_remaining_time: '', away_points: 10, home_points: 7, last_updated_ts: 1 }]]) {
      const gm4 = gmOf(() => ans), S4 = load(NAMES, on(), { gm: gm4 });
      setGame(S4, nflGame(), NFL_NAMES); tick(S4, 1, 0); tick(S4, 6 * 45, 1000);
      const st4 = S4.extState.get('nfl:901').srcs.kalshi;
      check(`…${what}: let go after 50 such answers (30 before 1.66 (c): the same minute)`, st4.phase === 'none' && /couldn't be read/.test(st4.why) && gm4.kalshi.length === 51, [st4.phase, gm4.kalshi.length]);
    }
    // basketball's live data has been read in live games: never let go, as 1.46
    {
      const gm5 = gmOf(() => ({ status: 'in_play', period: 2, period_type: 'quarter', period_remaining_time: '8:10', away_points: 50, home_points: 47, last_updated_ts: 1 })), S5 = load(NAMES, on(), { gm: gm5 });
      setGame(S5, nflGame({ id: 904, sport: 'nba', awayTeamScore: 50, homeTeamScore: 47 }), NFL_NAMES); tick(S5, 1, 0); tick(S5, 6 * 40, 1000);
      const st5 = S5.extState.get('nba:904').srcs.kalshi;
      check('…basketball (read in live games already): the same answers never let it go — asked on, as 1.46', st5.id === 'f1c70000-0000-4000-8000-000000000601' && st5.phase === 'poll' && gm5.kalshi.length > 35, [st5.id, st5.phase, gm5.kalshi.length]);
    }
  }
  {
    // (review) the NHL's own feed as the base (Real's clock not seen): Kalshi's lag learnt behind it, as ESPN's — and with Real's seen, through
    // the NHL's feed when it can't be learnt against Real's own. Made-up streams: the NHL's feed on the clock, Kalshi's 2 s behind.
    const S = load(['extObs', 'extLags', 'cur', 'settings'], on()), key = 'nhl:902', t0 = NOW;
    Object.assign(S.cur, { key, sport: 'nhl' });
    for (let i = 0; i <= 60; i++) { const at = t0 + i * 3000; S.extObs.nhl.push({ key, period: 2, left: 900 - i * 3, at, run: true, state: 'in' }); }
    for (let i = 1; i <= 30; i++) { const at = t0 + i * 6000; S.extObs.kalshi.push({ key, period: 2, left: 900 - i * 6 + 2, at, state: 'in' }); }
    const L = S.extLags(t0 + 181000);
    check('NHL, Real\'s clock not seen: the NHL\'s feed is the base and Kalshi\'s lag is learnt behind it (2 s), as ESPN\'s', L.base === 'nhl' && L.kalshi != null && Math.abs(L.kalshi - 2) < 0.6, L);
  }
  Date.now = realNow;

  // ============ 2. the Live tiles switch under the bar ============
  {
    const T = 60, WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'winBar', 'lbSeen'];
    const OLD_REF = '6f8f9fd'; const OLD = gitShow(OLD_REF);
    const oldFile = OLD ? path.join(require('os').tmpdir(), `rp_${OLD_REF}_${process.pid}.user.js`) : null; if (OLD) fs.writeFileSync(oldFile, OLD);
    const mk = (file = null) => load(WANT, { settings: { totalsHigh: false, minConf: T, learn: true } }, file ? { file } : {});
    const S0 = mk(); const { FX, moment, build } = require('./_sgp_fx')(S0, T);
    const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    // (1.70.7 F5: the Winner tile under the bar leads with who wins — "coin flip · leans FUL" — and the line at your bar is its second row,
    //  "The line at your bar: FUL or Draw 75% now"; as146 writes a tile back in 1.46's words — "FUL or Draw 75% now FUL to win: a coin flip
    //  now" — so the checks below still read 1.46's tile, word for word)
    const as146 = w => String(w).replace(/^Winner coin flip leans (.+?)( now)?( · read at [^]*?)? The line at your bar: (.+?) (\d+%)( now)?$/, (m, side, nw, rd, ln, pc, nw2) => `Winner ${ln} ${pc}${nw2 || ''} ${side === 'a draw' ? 'A draw' : `${side} to win`}: a coin flip${nw || ''}${rd || ''}`);
    const tilesOf = h => String(h).replace(/<div class="gtot">[\s\S]*?<\/div>/g, '').split('class="tile').slice(1).map(x => strip('<' + x.split('</div></div>')[0]));
    // (1.63.5: a Live view tile in play lists its lines — nested — read whole)
    // (1.70.3 (C): soccer's corners and cards rows under the goals' carry their own "on track for" — a corners or cards card's number, not the
    //  tile's — so the Total tile is read without them where its own number is counted: noCnt)
    const noCnt = h => String(h || '').replace(/<div class="lw skct"[^>]*>.*?<\/div>/g, '');
    const tileOf = (h, k) => { const s = String(h), i = s.indexOf(`<div class="k">${k}</div>`); if (i < 0) return ''; const st = s.lastIndexOf('<div class="tile', i); let d = 0, j = st; const re = /<\/?div\b/g; re.lastIndex = st; let m; while ((m = re.exec(s))) { d += m[0] === '<div' ? 1 : -1; if (!d) { j = m.index + 6; break; } } return s.slice(st, j); };
    const ladRows = h => [...String(h).matchAll(/<div class="lr( sf)?"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">(\d+)%<\/span>(?:<div class="lw">([^<]*)<\/div>)?<\/div>/g)].map(m => ({ line: m[2], p: +m[3], note: m[4] || '', safe: !!m[1] }));
    const cardPct = (h, line) => { const m = new RegExp(`<b>${line.replace(/[+.]/g, c => `\\${c}`)}</b></span><span class="conf lpct[^"]*"[^>]*>(\\d+)%`).exec(h); return m ? +m[1] : null; };
    // FUL @ TOT, read at 1-1 at half time (the reading's Winner "FUL or Draw 66%", Spread "TOT +1.5 84%", Total "Under 3.5 75%")
    const scene = (X, aw, hm, min, o = {}) => {
      const f = FX.soccer(); if (o.f) o.f(f); const m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.rec.live.away = 1; m.rec.live.home = 1;
      const b = build(X, m), rec = { ...b.saved, kind: 'live', at: Date.now() - 400000, bar: T }; if (o.mod) o.mod(rec);
      const g = { ...m.game, id: 7, period: 2, periodName: '2nd Half', timeRemainingMinutes: 90 - min, timeRemainingSeconds: 0, awayTeamScore: aw, homeTeamScore: hm, dateTime: new Date(Date.now() - 4800e3).toISOString(), ...(o.g || {}) };
      const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: aw - 1, homeTeamScore: hm - 1 }];
      Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: per, boxAt: Date.now() });
      X.view.tab = 'team'; X.view.lmode = o.lmode ?? null; if (o.which) X.view.which = o.which;
      const h = String(X.predHtml()), tl = tilesOf(h);
      const lad = !o.lmode && /<div class="tile lad">/.test(h); // (1.63.5: the Live view's tiles in play — their lines, read whole)
      return { h, W: as146(tl.find(x => /^Winner/.test(x)) || ''), Sp: lad ? strip(tileOf(h, 'Spread')) : tl.find(x => /^Spread/.test(x)) || '', To: lad ? strip(noCnt(tileOf(h, 'Total'))) : tl.find(x => /^Total/.test(x)) || '', SpL: ladRows(tileOf(h, 'Spread')), ToL: ladRows(tileOf(h, 'Total')) };
    };
    { // the user's case: the likeliest outcome under the winner's bar
      const X = mk(), s = scene(X, 1, 1, 45), m = /^Winner FUL or Draw (\d+)% now FUL to win: a coin flip now · read at 1-1: FUL or Draw 66%$/.exec(s.W);
      check('1-1 in the 45th: FUL — the likeliest outcome — is under the winner\'s bar (60%): the tile is no "FUL 4x% now" but the Live card closest to a plain win for FUL — "FUL or Draw", its chance now, "FUL to win: a coin flip now", what the reading said', !!m && +m[1] >= 60, s.W);
      check('…its number is the Live card\'s for that line', !!m && cardPct(s.h, 'FUL or Draw') === +m[1], [s.W, cardPct(s.h, 'FUL or Draw')]);
      check('…never a red number for the winner — no "FUL 4x%" anywhere in the tile', !/FUL \d+%/.test(s.W.replace(/FUL or Draw \d+%/, '')), s.W);
    }
    { // the plain winner at the bar: as 1.45
      const X = mk(), s = scene(X, 2, 1, 40);
      check('2-1 in the 40th: FUL 60%+ now — the plain winner, as 1.45 drew it', /^Winner FUL (\d+)% now read at 1-1: FUL or Draw 66%$/.test(s.W) && +s.W.match(/FUL (\d+)%/)[1] >= 60, s.W);
    }
    { // a draw the likeliest, under the bar: a line that wins on a draw
      const X = mk(), s = scene(X, 0, 0, 70);
      check('0-0 in the 70th, a draw likeliest but under the bar: a line that wins on a draw — "FUL or Draw" — and "A draw: a coin flip now"', /^Winner FUL or Draw \d+% now A draw: a coin flip now · read at 1-1/.test(s.W), s.W);
    }
    { // no who-wins line at the bar: coin flip, no number
      const X = mk(); X.settings.minConf = 96;
      const s = scene(X, 1, 1, 45);
      check('nothing of FUL\'s at your bar (96%): "coin flip — leans FUL now — no winner line at your bar", no number', /^Winner coin flip leans FUL now — no winner line at your bar · read at 1-1: /.test(s.W) && !/\d+% now/.test(s.W), s.W);
    }
    { // Total under the bar (1.63.5: the Live view's Total tile lists the lines next to the score at their chance now, the line at the bar marked —
      //  ladTot — in place of 1.47's pick that "fell under your bar" and a Live card "in place of" it)
      const X = mk(), s = scene(X, 2, 1, 40);
      check('2-1 in the 40th: Under 3.5 (one more goal loses it) is no line at your bar — the tile lists the lines from 3 goals on, the first at your bar marked', /^Total 3 so far · /.test(s.To) && !s.ToL.some(r => r.line === 'Under 3.5' && r.safe) && s.ToL.some(r => r.safe && r.p >= 60) && (s.To.match(/on track for/g) || []).length === 1, s.To); // (1.63.10: its number once, beside the time left)
      const X2 = mk(), s2 = scene(X2, 2, 2, 85);
      check('2-2: Under 3.5 lost — never offered again (no Under / Over 3.5 on the tile)', !s2.ToL.some(r => /\b[0-3]\.5$/.test(r.line)) && s2.ToL.length >= 1, s2.To);
      const X3 = mk(), s3 = scene(X3, 1, 1, 30), u = s3.ToL.find(r => r.line === 'Under 3.5');
      check('1-1 in the 30th: Under 3.5 listed at its chance now — the Live card\'s own number', !!u && u.p >= 60 && u.p === cardPct(s3.h, 'Under 3.5'), [s3.To, cardPct(s3.h, 'Under 3.5')]);
    }
    { // a Total replaced by the card of its question: the board's own line for it
      const X = mk(), s = scene(X, 2, 1, 40), b = s.h;
      const lines = [...b.matchAll(/<span class="dim">([^<]*)<\/span><b>([^<]*)<\/b><\/span><span class="conf lpct[^"]*"[^>]*>(\d+)%/g)].map(x => ({ mk: x[1], line: x[2], p: +x[3] }));
      check('…and every line the tile lists that is a Live card says the card\'s number (1.63.5)', s.ToL.length >= 1 && s.ToL.every(r => !lines.some(x => x.line === r.line) || lines.some(x => x.line === r.line && x.p === r.p)), [s.To, lines]);
    }
    { // the Spread: never the Winner tile's line
      const X = mk(), s = scene(X, 1, 1, 45), wl = (/^Winner (.+?) \d+% now/.exec(s.W) || [])[1];
      check('the Spread tile never shows the line the Winner tile shows (1.63.5: nor a half-goal handicap — a win or a double chance)', s.SpL.length >= 1 && s.SpL.every(r => r.line !== wl && !/[+−]0\.5$/.test(r.line)), [s.W, s.Sp]);
    }
    // ---- the review's findings (each failing on the build before them)
    { // the likeliest side's own moneyline among the Live cards at the winner's bar: the tile and the card say one number
      const s = scene(mk(), 1, 1, 45, { mod: r => r.pred.team_picks.unshift({ market: 'Moneyline', pick: 'FUL', team: 'FUL', counts: 'score', confidence: 78, live0: 45, reason: 'r', against: 'a' }) }); // (a Moneyline the reading kept at 78% — its card above the winner's bar while the tile's own number for FUL is under it)
      const m = /^Winner FUL (\d+)% now read at 1-1: /.exec(s.W), card = cardPct(s.h, 'FUL');
      check('(review) FUL\'s own Moneyline card at the winner\'s bar now: the Winner tile is that card, at its number — never "a coin flip" beside it', !!m && card != null && +m[1] === card && card >= 60 && !/coin flip/.test(s.W), [s.W, card]);
    }
    { // a coin flip as read, still under the bar: never "fell under your bar"
      const s = scene(mk(), 2, 1, 40, { f: f => { f.team_picks = f.team_picks.filter(t => !/^Total Goals$|FUL Total Goals/.test(t.market)); f.team_picks.push({ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 55, reason: 'r', against: 'a' }); } });
      check('(review) a Total read as a coin flip, under the bar now: never "fell under" — it never was at the bar (1.63.5: the tile lists the lines priced now)', !/fell under/.test(s.To) && s.ToL.length >= 1, s.To);
    }
    { // a push keeps its mark
      const s = scene(mk(), 2, 2, 100, { g: { period: 3, periodName: '1st ET', timeRemainingMinutes: 0 }, f: f => { f.team_picks.find(t => t.market === 'Total Goals' && t.pick === 'Under 3.5').pick = 'Under 4'; } });
      check('(review) a Total that pushed (Under 4 on 2-2 after the 90 minutes, in extra time): "= Under 4" as 1.45 — never replaced', /^Total = Under 4 read at 75%$/.test(s.To), s.To);
    }
    { // the same reading's other side — a middle, both can win — on the Live cards and on its tile
      const o = (conf) => ({ f: f => { const t = f.team_picks.find(x => x.market === 'Total Goals' && x.pick === 'Over 1.5'); t.pick = 'Over 2.5'; t.confidence = conf; } });
      const X0 = mk(), s = scene(X0, 1, 1, 30, o(70)), seen = X0.lbSeen.get('soccer:7');
      check('(review) one reading backing Over 2.5 (now under the bar) and Under 3.5 (79% now) — a middle: Under 3.5 is on the Live cards (1.42 had dropped it with its section)', cardPct(s.h, 'Under 3.5') >= 60, s.h.match(/Total Goals[^%]{0,200}%/g));
      check('…and the board counts it as shown, under its own key beside its question\'s (a later win a hit; the line the board showed last per question kept)', !!seen && [...seen.keys()].some(k => /\|under$/.test(k)) && [...seen.values()].some(v => /under\|3\.5$/.test(v)), seen && [...seen]);
      check('…and its tile lists it at its card\'s number (1.63.5: among the lines)', s.ToL.some(r => r.line === 'Under 3.5' && r.p === cardPct(s.h, 'Under 3.5')), s.To);
      const s2 = scene(mk(), 1, 1, 30, o(80)), o25 = s2.ToL.find(r => r.line === 'Over 2.5');
      check('…the Total tile with Over 2.5 the stronger as read, under the bar now: Over 2.5 listed at its chance now, Under 3.5 marked as the line at your bar', !!o25 && o25.p < 60 && s2.ToL.some(r => r.line === 'Under 3.5' && r.safe), s2.To);
    }
    { // (second review) the other team's handicap in the same reading is the other side, never a middle — even where both win (a draw, by 1)
      const s = scene(mk(), 1, 1, 30, { f: f => { f.team_picks.push({ market: 'Handicap', pick: 'FUL +1.5', team: 'FUL', counts: 'score', confidence: 80, reason: 'r', against: 'a' }); } });
      check('(second review) one reading backing TOT +1.5 and FUL +1.5: the other team\'s handicap is the other side (no chasing), never a card of its own on Live', cardPct(s.h, 'TOT +1.5') != null && cardPct(s.h, 'FUL +1.5') == null, s.h.match(/Handicap[^%]{0,200}%/g));
    }
    { // (1.47 — "for the tiles what ever pick it has can we have a small live projection under it, same live projection we use for the cards, winner card doesnt need this")
      const s = scene(mk(), 1, 1, 30), tl = s.h.split('class="tile').slice(1).map(x => x.split('<div class="bar')[0]);
      const proj = h => { const m = /<div class="tpj"><span class="lt"([^>]*)>on track for <b class="lp[^"]*">([^<]+)<\/b><br><span class="lc[^"]*">([^<]+)<\/span> left<\/span><\/div>/.exec(h); return m ? { attrs: m[1], p: m[2], left: m[3] } : null; };
      const card = line => { const i = s.h.indexOf(`<b>${line}</b></span><span class="conf lpct`); if (i < 0) return null; const m = /<span class="lt"[^>]*><span class="lc[^"]*">([^<]+)<\/span> left · on track for <b class="lp[^"]*">([^<]+)<\/b>/.exec(s.h.slice(i)); return m ? { left: m[1], p: m[2] } : null; };
      // (1.63.5 — the user: "i could've picked a over 0.5 early on and now its slowly going down": "on track for" left the tiles; their head's
      //  time left ticks with the clock as the card's does, in whole seconds)
      const sp = tileOf(s.h, 'Spread'), to = noCnt(tileOf(s.h, 'Total')), w = tl.find(x => /"k">Winner/.test(x)) || ''; void proj;
      const clk = h => (/<span class="lt"[^>]*data-t="1"[^>]*data-cw="1"[^>]*><span class="lc[^"]*">(\d+:\d\d)<\/span>/.exec(h) || [])[1] || null, cl = card('Under 3.5');
      check('Live, 1-1 in the 30th: the Spread and Total tiles carry "on track for" once, beside their head\'s time left (1.63.10), which ticks with the clock (data-t="1"), in whole seconds — the number in the same ticking span', [sp, to].every(h => (strip(h).match(/on track for/g) || []).length === 1 && / left(?: in the game)? · on track for (?:level\b|(?:TOT |FUL )?(?:by )?\d)/.test(strip(h)) /* (1.70.7 F10: "left in the game", not the head clock's) */ /* (1.69.0 (k): a margin in words — "FUL by 0.1", "level"; the user's "Yes go with the recommendation") */ && /<span class="lt"[^>]*data-t="1"[^>]*><span class="lc[^"]*">\d+:\d\d<\/span> left(?: in the game)?(?: · |<span class="lon"><span class="lsep"> · <\/span>)on track for <b class="lp">/.test(h)) /* (1.70.10 (b): the on-track words and number in their own span — .lon) */ && !!clk(sp) && !!clk(to), [strip(sp), strip(to)]);
      check('…the same time left as the card of that line, without its tenths', !!cl && clk(to) === cl.left.replace(/\.\d$/, ''), [clk(to), cl]);
      check('…the Winner tile has none', !/class="tpj"/.test(w) && !/data-cw/.test(w), w.slice(0, 200));
    }
    // the Pre-game view and a reading's own cards: as 1.46 drew them
    if (OLD) {
      for (const [what, o] of [['a reading\'s own cards (≡ → its button)', { lmode: 'slot', which: 'live' }]]) {
        const a = scene(mk(), 1, 1, 45, o), z = scene(mk(oldFile), 1, 1, 45, o);
        check(`${what}: the tiles exactly 1.46's (git show ${OLD_REF})`, JSON.stringify([a.W, a.Sp, a.To]) === JSON.stringify([z.W, z.Sp, z.To]), [[a.W, a.Sp, a.To], [z.W, z.Sp, z.To]]);
      }
      { const f = () => { const X = mk.apply(null, arguments); return X; };
        const pre = file => { const Y = mk(file), mp = moment(FX.soccer()), bp = build(Y, mp), r = { ...bp.saved, kind: 'pre', at: Date.now() - 400000, bar: T };
          Object.assign(Y.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: { id: 7, sport: 'soccer', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 }, gameAt: Date.now(), data: r, preds: { pre: r, live: null, half: null, live2: null }, phase: 'done' });
          Y.view.tab = 'team'; Y.view.lmode = null; return tilesOf(String(Y.predHtml())).map(as146); };
        void f; const a = pre(null), z = pre(oldFile);
        check('before the game: the tiles exactly 1.46\'s', JSON.stringify(a) === JSON.stringify(z) && a.length >= 2, [a, z]); }
      try { fs.unlinkSync(oldFile); } catch {}
    } else noHistory(check, OLD_REF, 'the Pre-game view and a reading\'s own cards, as 1.46 drew them');
  }
  // ============ 3. the report after 1.46: TOR @ GEN's half score ============
  {
    const X = load(['trackPick', 'scoreAt', 'cur', 'partsScore'], {}), sp = 'soccer';
    const rec = { sport: sp, names: { a: ['TOR', 'Torino'], h: ['GEN', 'Genoa'] }, live: { away: 1, home: 1, period: '2nd Half', pnum: 2 }, frac: 0.5, fracRaw: 0.5, halfScore: [0, 0], atHalf: true, pred: { projected_points: { away: 1.5, home: 1.6 }, team_picks: [] } };
    const t = { market: '2nd Half Total Goals', pick: 'Under 2.5', team: 'game', counts: 'score', confidence: 70 };
    const rows = [{ label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }, { label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }];
    const fin = { id: 7, sport: sp, status: 'final', isClosed: true, period: 2, periodName: 'FT', awayTeamScore: 2, homeTeamScore: 2, awayTeam: { key: 'TOR' }, homeTeam: { key: 'GEN' } };
    Object.assign(X.cur, { sport: sp, game: fin, livePeriods: rows, preds: { pre: null, live: rec, half: null, live2: null } });
    let st = null; try { st = X.trackPick(t, false, rec, fin, null); } catch (e) { st = { txt: String(e) }; }
    check('TOR @ GEN, final 2-2 (1-1 at the half), a reading made by 1.43 that saved its half score as 0-0 (Real\'s rows newest first, read by their place): "2nd Half Total Goals Under 2.5" WON — the half score from Real\'s rows in their order (1-1), as the review said', JSON.stringify(X.scoreAt(0.5, sp, rec)) === '[1,1]' && st && st.done === 'won', [X.scoreAt(0.5, sp, rec), st && [st.done, st.txt]]);
    X.cur.game = { ...fin, status: 'inprogress', isClosed: false, periodName: '2nd Half', timeRemainingMinutes: 40, awayTeamScore: 1, homeTeamScore: 1 }; X.cur.livePeriods = [{ label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }, rows[1]];
    check('…in-game too: at 1-1 in the 2nd half, Real\'s rows (1st 1-1, 2nd 0-0, newest first) beat the saved 0-0', JSON.stringify(X.scoreAt(0.5, sp, rec)) === '[1,1]', X.scoreAt(0.5, sp, rec));
    X.cur.livePeriods = [];
    check('…with no rows from Real, the reading\'s saved half score as before', JSON.stringify(X.scoreAt(0.5, sp, rec)) === '[0,0]', X.scoreAt(0.5, sp, rec));
    X.cur.livePeriods = [rows[1]]; X.cur.game = { ...X.cur.game, period: 1, periodName: '1st Half' };
    check('…in the 1st half (the half not over), never the 1st half\'s row in progress over the reading\'s', JSON.stringify(X.scoreAt(0.5, sp, rec)) === '[0,0]', X.scoreAt(0.5, sp, rec));
    X.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: 3, homeTeamScore: 1 }]; X.cur.game = { ...X.cur.game, period: 2, awayTeamScore: 1, homeTeamScore: 1 };
    check('…a row above the score now is no half score (the saved one stands)', JSON.stringify(X.scoreAt(0.5, sp, rec)) === '[0,0]', X.scoreAt(0.5, sp, rec));
  }

  // ============ 4. the report after 1.46: RMA @ ATH's shots on target in the combos ============
  {
    const T = 60, WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'diag', 'sgpSim', 'sgpVar'];
    const mk = () => load(WANT, { settings: { totalsHigh: false, minConf: T, learn: true } });
    const S0 = mk(); const { FX, moment, build } = require('./_sgp_fx')(S0, T);
    const corr = (a, b) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return c / Math.sqrt(va * vb); };
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const run = (saves, sot) => {
      const X = mk(), f = FX.soccer();
      f.props = f.props.map(p => (p.player === 'Bernd Leno' ? { ...p, projection: saves, line: saves > 2 ? 2.5 : 0.5 } : p));
      f.team_stats = f.team_stats.map(r => (r.stat === 'Shots on Target' && r.team === 'TOT' ? { ...r, value: sot } : r));
      f.team_picks.push({ market: 'TOT Shots on Target', pick: 'Over 4.5', team: 'TOT', counts: 'shots on target', confidence: 70, projection: sot });
      const m = moment(f), b = build(X, m), sim = X.sgpSim(b.saved, b.out.prep), og = sim.goalie?.a, tv = X.sgpVar(sim, 'ts:h:sot'), sv = og ? X.sgpVar(sim, `pl:${og.canon}:${og.lab}`) : null;
      return { b, tv, sv, notes: Object.values(X.diag.items).filter(x => /disagreed/.test(x.kind)).map(x => x.detail) };
    };
    const bad = run(1.2, 6.5);
    check('the report\'s case: TOT\'s goals and FUL\'s keeper\'s saves come to well under the reading\'s own TOT shots on target (6.5) — the leg is no longer set aside ("A combo leg\'s numbers disagreed with the tracker")', bad.b.out.drop.guard === 0 && !bad.notes.length, [bad.b.out.drop, bad.notes]);
    check('…TOT\'s shots on target drawn around its own number (about 6.5)', !!bad.tv && Math.abs(mean(bad.tv.v) - 6.5) < 0.6, bad.tv && mean(bad.tv.v));
    const good = run(3.1, 4.2);
    check('where they agree (3.1 saves + TOT\'s goals ≈ 4.2): the structure stands — TOT\'s shots on target move with FUL\'s keeper\'s saves', !!good.tv && !!good.sv && corr(good.tv.v, good.sv.v) > 0.6 && good.b.out.drop.guard === 0, good.tv && good.sv && corr(good.tv.v, good.sv.v));
  }
  done();
})();
