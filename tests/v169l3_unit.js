// 1.69.0 (L3) — two more outside clocks for basketball: NCAA.com's game feed (men's and women's college) and the NBA's play-by-play. The
// user, Dec 17 2026: "is there a better way to get accurate time stats for the sports? … Basketball especially … time just goes up and down …
// is there a better service or api i can use for the most less delay possible? We tried kalshi but i don't really see a difference. Im
// willing to pay for the service" — and, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in
// 1.69.0?": "Yes please". Both under the outside scoreboards' own rules (CLAUDE.md, 1.29): GET only, anonymous, no headers of ours,
// redirect: 'error', 8 s; the URL (a date, a league, a game id, a fixed query hash) is all that goes out; only the game on screen while
// it is live, the tab in front, the panel open and a ticking line on screen; its numbers only move the clock — tab memory, never stored,
// never to Claude, Edge or the problem log. Every answer here is MADE UP in the feeds' shapes (no NCAA.com or NBA answer is kept in the
// project): made-up schools (Coastal Bay State Pelicans at Ridgeline Rams, women's; Lakeshore Tech at Northfield State, men's), made-up
// NBA game ids, times, clocks and scores. Checks:
//  - the new host (@connect, EXT_HOSTS, the request record) and the sources by sport (the WNBA left out: its play-by-play is on another
//    host);
//  - NCAA.com: the two addresses only (NCAA_URL, checked before every request); finding the game on the Eastern day's list (women's WBB,
//    men's MBB, the season's first year, the neighbouring day when it isn't there, "Coastal Bay St." is Coastal Bay State, a decoy of the
//    same school without "St." never taken, none rather than a guess between two equal); the day list kept 10 minutes in tab memory;
//  - the cadence floor: 5 s at most from an answer, its max-age when longer, never two at once;
//  - the sightings: dated at Last-Modified on this computer's clock (the Date header), at most 30 s before the answer, an older copy
//    dropped; ":45.3" in the last minute; only in Real's period with Real's score; a break ("HALFTIME") none; the final ends it;
//  - off for this version only on an answer that says the persisted query is unknown (or that it takes none) — one 🔧 line, a flag in
//    storage, never asked again (not after a reload either), never NCAA.com's page; any other error answer, one with no data and an
//    empty list for the game are ordinary failures (the coordinator's review): asked again, three in a row a 5-minute rest, three rests
//    off for the session, a reload asks again; extNever as for every outside clock (none answered in two whole sessions: the version);
//  - the NBA's play-by-play: only after the scoreboard matched the game, its ten-digit id; each new play a sighting at its timeActual on
//    this computer's clock; the first answer's last minute only; the stops (foul, free throw, timeout, violation, substitution, jump ball,
//    a period's end, a made shot in the last 2:00 of the 4th / overtime — not earlier); overtime numbered as Real's; the game's end ends it;
//    read at the scoreboard's cadence, and only in the 4th quarter and overtime (the coordinator's review — not in the 1st–3rd, nor at
//    the break before the 4th); an answer for another game a failure;
//  - the request's shape (exactly 1.29's outside-clock GET); nothing stored but the request counts (and the version flag), nothing in the
//    problem log but the one line; clockWho names the two clocks;
//  - the ceiling (after L2's "the clock waits for Real", at the coordinator's word): the two new clocks are never in the fusion; their
//    newest sighting of the period may only take the panel's clock down or hold it — its own number, less at most PULL_RUN (2 s) while
//    the panel's clock runs after a play that left it running —, never up, by PULL_MAX (20 s) at most — a cap, never a let-go (after
//    L2's review fix a pull let go put the clock shown back up 17 s) —, never soccer's; in the made-up simulation (tests/_clocksim.js,
//    whole games and L2's late spell, reads36 too) the clock shown goes back up no more than with L2's rules alone, and is nearer the
//    truth; the play-by-play fed to it only in the 4th (nbapLate), so a 2nd quarter is exactly as without.
const { load, check, done } = require('./_script');
const { scoreShown, lateSuite, LATE_NAMES } = require('./_clocksim');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const has = n => new RegExp(`(?:const|let|var|function)\\s+${n}\\b|[,{]\\s*${n}\\s*=`).test(SRC);
let NOW = Date.parse('2026-12-18T00:40:00Z'); Date.now = () => NOW;
const WANT = ['extTick', 'extGame', 'extState', 'extObs', 'extSee', 'extReport', 'extDead', 'extLags', 'clockNow', 'clockEst', 'clockWho', 'extPull', 'noteObs', 'cur', 'view', 'clockObs', 'settings', 'glideTo',
  'netAll', 'netOk', 'netWords', 'netFlush', 'diag', 'diagReport', 'EXT_SPORTS', 'EXT_HOSTS', 'EXT_WHO', 'NCAA_URL', 'NBAP_URL', 'ncaaPick', 'ncaaSecs', 'ncaaPeriod', 'ncaaSight', 'ncaaRefused', 'ncaaLists', 'nbapStop', 'nbapSecs', 'nbapLate', 'edgeSummary', 'nbapWait', 'extNeverClear', 'ncaaUnknown', 'extFail'];
const NAMES = WANT.filter(has);
const L = store => load(NAMES, store, { file: FILE, gm: GM.fn });
const KEYS = 'anonymous,method,onabort,onerror,onload,ontimeout,redirect,timeout,url';
const NHOST = 'sdataprod.ncaa.com', NBA_PBP = /^https:\/\/cdn\.nba\.com\/static\/json\/liveData\/playbyplay\//;
const T = (f, d) => { try { return f(); } catch (e) { return d === undefined ? `threw: ${e.message}` : d; } };

// ---------- a stand-in for every outside host: NCAA.com and the NBA's from the test's own answers, everything else refused
const GM = { reqs: [], ncaa: null, nba: null, at: new WeakMap() }; // (at: when each request went — kept apart, so the request itself is only what the script made)
GM.fn = req => {
  GM.reqs.push(req); GM.at.set(req, NOW);
  const host = T(() => new URL(req.url).host, '');
  const ans = (status, body, headers = '') => req.onload({ status, responseHeaders: headers, responseText: typeof body === 'string' ? body : JSON.stringify(body), finalUrl: req.url });
  if (host === NHOST && GM.ncaa) { const r = GM.ncaa(req); if (r) ans(r.status || 200, r.body, r.headers || ''); else req.onerror({ status: 0 }); return { abort() {} }; }
  if (host === 'cdn.nba.com' && GM.nba) { const r = GM.nba(req); if (r) ans(r.status || 200, r.body, r.headers || ''); else req.onerror({ status: 0 }); return { abort() {} }; }
  req.onerror({ status: 0 }); return { abort() {} };
};
const hdr = (o = {}) => [o.date != null ? `date: ${new Date(o.date).toUTCString()}` : '', o.lm != null ? `last-modified: ${new Date(o.lm).toUTCString()}` : '', `cache-control: public, max-age=${o.maxAge ?? 5}`].filter(Boolean).join('\r\n');
const vars = url => T(() => JSON.parse(decodeURIComponent(new URL(url).searchParams.get('variables'))), null);
const metaOf = url => T(() => new URL(url).searchParams.get('meta'), '');
const ncaaReqs = () => GM.reqs.filter(r => T(() => new URL(r.url).host, '') === NHOST);
const pbpReqs = () => GM.reqs.filter(r => NBA_PBP.test(r.url));

// ---------- the made-up women's game: Coastal Bay State Pelicans at Ridgeline Rams, 3rd quarter, 4:37 left, 41-38 (7 PM Eastern Dec 17)
const WG = (o = {}) => ({ id: 601, sport: 'ncaaw', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 4, timeRemainingSeconds: 37, awayTeamScore: 41, homeTeamScore: 38, dateTime: '2026-12-18T00:00:00Z', awayTeam: { key: 'CBST', name: 'Pelicans' }, homeTeam: { key: 'RDG', name: 'Rams' }, ...o });
const W_NAMES = { a: ['CBST', 'Pelicans', 'Coastal Bay State', 'Coastal Bay State Pelicans'], h: ['RDG', 'Rams', 'Ridgeline', 'Ridgeline Rams'] };
const team = (home, short, six, score = '') => ({ isHome: home, nameShort: short, name6Char: six, seoname: short.toLowerCase().replace(/[^a-z]+/g, '-'), score });
const contest = (id, a, h, o = {}) => ({ contestId: id, gameState: o.gs || 'I', statusCodeDisplay: o.sd || 'live', currentPeriod: o.per ?? '3rd', contestClock: o.clk ?? '04:37', startTimeEpoch: o.start ?? 1797552000, teams: [a, h] });
const LIST = () => ({ data: { contests: [
  contest('6650002', team(false, 'Coastal Bay', 'COASTB', '20'), team(true, 'Hillcrest', 'HILLCR', '22')), // (a decoy: the same school without "St." — never the game)
  contest('6650001', team(false, 'Coastal Bay St.', 'CBAYST', '41'), team(true, 'Ridgeline', 'RIDGLN', '38')),
  contest('6650003', team(false, 'Maple Valley', 'MAPLEV'), team(true, 'Ridgeway', 'RIDGWY'), { gs: 'P', sd: 'pre', per: '', clk: '' }),
] } });
const GAME = (o = {}) => ({ data: { contests: [{ id: '6650001', clock: o.clk ?? '04:20', currentPeriod: o.per ?? '3rd', gameState: o.gs || 'I', statusCodeDisplay: o.sd || 'live', finalMessage: '', teams: [{ isHome: false, nameShort: 'Coastal Bay St.', score: o.a ?? 41 }, { isHome: true, nameShort: 'Ridgeline', score: o.h ?? 38 }] }] } });
function setGame(S, g, names, key = `${g.sport}:${g.id}`) { Object.assign(S.cur, { key, sport: g.sport, watch: { id: g.id, sport: g.sport }, gameId: g.id, game: g, gameAt: NOW, data: { sport: g.sport, label: 'game', names } }); S.view.open = true; S.settings.kalshiClock = false; }
const tick = (S, n = 1, step = 600) => { for (let i = 0; i < n; i++) { S.extTick(NOW, () => true); NOW += step; } };
const src = (S, name) => S.extState && S.cur && S.extState.get(S.cur.key)?.srcs?.[name];

(async () => {
  // ============ 1. the new host and the sources by sport ============
  {
    const store = {}, S = L(store);
    check('the header has its own @connect line for NCAA.com\'s feed (the user\'s "Yes please"), the other hosts as they were', /^\/\/ @connect\s+sdataprod\.ncaa\.com$/m.test(SRC) && /^\/\/ @connect\s+cdn\.nba\.com$/m.test(SRC) && /^\/\/ @connect\s+site\.api\.espn\.com$/m.test(SRC) && /^\/\/ @connect\s+api-web\.nhle\.com$/m.test(SRC));
    check('…and nothing else of NCAA.com\'s or the NBA\'s: no www.ncaa.com, data.ncaa.com, stats.nba.com or wnba.com line', !/^\/\/ @connect\s+(www\.ncaa\.com|data\.ncaa\.com|stats\.nba\.com|.*wnba\.com)\s*$/m.test(SRC));
    check('the request record takes a GET to NCAA.com as an outside scoreboard\'s, and says so', T(() => S.netOk({ 'GET sdataprod.ncaa.com': 3, 'GET cdn.nba.com': 2 }), false) === true && /GET to outside scoreboards for the live clock/.test(T(() => S.netWords({ 'GET sdataprod.ncaa.com': 1 }), '')), T(() => S.netWords({ 'GET sdataprod.ncaa.com': 1 })));
    check('…never a POST to it, nor another host of NCAA.com\'s', T(() => S.netOk({ 'POST sdataprod.ncaa.com': 1 }), true) === false && T(() => S.netOk({ 'GET www.ncaa.com': 1 }), true) === false);
    const E = S.EXT_SPORTS || {};
    check('the sources: college basketball NCAA.com first, then Kalshi\'s (only when on), ESPN; the NBA its own scoreboard, its play-by-play, Kalshi\'s, ESPN; the WNBA as before (its play-by-play is on another host — not asked)', (B => JSON.stringify(E.ncaaw) === JSON.stringify(['ncaa', 'kalshi', 'espn', ...B]) && JSON.stringify(E.ncaam) === JSON.stringify(['ncaa', 'kalshi', 'espn', ...B]) && JSON.stringify(E.nba) === JSON.stringify(['nba', 'nbap', 'kalshi', 'espn', ...B]) && JSON.stringify(E.wnba) === JSON.stringify(['kalshi', 'espn', ...B]) && JSON.stringify(E.nhl) === JSON.stringify(['nhl', 'kalshi', 'espn', ...B]))(/\bsbyClkTick\b/.test(SRC) ? ['bd'] : []) /* (1.95.0: BALLDONTLIE's live scores last in each, the fallback: looked at only while the others are down; a copy from before has none) */, E);
  }

  // ============ 2. NCAA.com: finding the game, the request, the cadence, the sightings ============
  {
    GM.reqs.length = 0;
    const store = {}, S = L(store);
    const list = LIST(); let serverAhead = -2000; // (NCAA.com's clock 2 s behind this computer's)
    GM.ncaa = req => { const m = metaOf(req.url); if (m === 'GetContests_web') return { body: list, headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead }) }; if (m === 'GetGamecenterGameById_web') return GM.game(req); return null; };
    GM.game = () => ({ body: GAME(), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead - 3000 }) });
    setGame(S, WG(), W_NAMES);
    tick(S, 1);
    const q = ncaaReqs();
    check('the first ask: NCAA.com\'s day list of women\'s D1 games for the game\'s Eastern day (12/17/2026, the 2026 season) — one request', q.length === 1 && metaOf(q[0].url) === 'GetContests_web' && JSON.stringify(vars(q[0].url)) === '{"sportCode":"WBB","division":1,"seasonYear":2026,"contestDate":"12/17/2026"}', q.map(r => r.url));
    check('…written as NCAA.com\'s own pages write it (the date\'s slashes escaped) and passing the fixed-shape check (NCAA_URL)', q[0] && /contestDate%22%3A%2212%5C%2F17%5C%2F2026%22/.test(q[0].url) && T(() => S.NCAA_URL.test(q[0].url), false) === true, q[0] && q[0].url);
    check('…exactly 1.29\'s outside-clock GET: anonymous (no cookies), no headers of ours, no body, redirect: \'error\', 8 s', q[0] && Object.keys(q[0]).sort().join(',') === KEYS && q[0].method === 'GET' && q[0].anonymous === true && q[0].redirect === 'error' && q[0].timeout === 8000 && !('headers' in q[0]) && !('data' in q[0]), q[0] && Object.keys(q[0]).sort().join(','));
    const st = src(S, 'ncaa');
    check('the game found: "Coastal Bay St." @ "Ridgeline" is Coastal Bay State at Ridgeline (the word matcher: St. = State), never the decoy "Coastal Bay" @ "Hillcrest"', st && st.id === '6650001' && st.flip === false && st.phase === 'poll', st && { id: st.id, phase: st.phase, why: st.why });
    check('…the 🔧 line names the teams and the start, no id of NCAA.com\'s', st && /CBAYST @ RIDGLN, start 2026-12-18 00:00 UTC/.test(st.label) && !/6650001/.test(st.label), st && st.label);
    const o0 = (S.extObs?.ncaa || []).filter(x => x.key === S.cur.key);
    check('…and the list\'s own entry is the first sighting (04:37 in the 3rd, the score Real\'s): dated when NCAA.com made the list', o0.length === 1 && o0[0].left === 277 && o0[0].period === 3, o0);
    // the cadence: the game read every 5 s at most from an answer
    const t0 = NOW; let n0 = ncaaReqs().length;
    for (let i = 0; i < 100; i++) { const c = 260 - i; GM.game = () => ({ body: GAME({ clk: `0${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}` }), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead - 1000 }) }); tick(S, 1); }
    const games = ncaaReqs().slice(n0).filter(r => metaOf(r.url) === 'GetGamecenterGameById_web');
    const gaps = games.map((r, i) => (i ? GM.at.get(r) - GM.at.get(games[i - 1]) : null));
    check('the game itself then: GetGamecenterGameById_web with { id, week: null, staticTestEnv: null }, through NCAA_URL', games.length > 0 && games.every(r => JSON.stringify(vars(r.url)) === '{"id":"6650001","week":null,"staticTestEnv":null}' && T(() => S.NCAA_URL.test(r.url), false)), games[0] && games[0].url);
    check('…every 5 s at most from an answer (its max-age 5; NCAA.com\'s own page polls every 5 s) — 60 s of ticks every 600 ms: 12 reads, not more', games.length >= 11 && games.length <= 12, [games.length, (NOW - t0) / 1000]);
    // a longer max-age: that long
    n0 = ncaaReqs().length; const t1 = NOW;
    GM.game = () => ({ body: GAME({ clk: '02:00' }), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead - 1000, maxAge: 12 }) });
    tick(S, 100);
    const g2 = ncaaReqs().slice(n0);
    check('…an answer whose max-age is longer (12 s): asked no sooner than that — 60 s, 5 or 6 reads', g2.length >= 5 && g2.length <= 6, [g2.length, (NOW - t1) / 1000]);
    // the sightings' dating
    const S2 = L({}); GM.reqs.length = 0; setGame(S2, WG(), W_NAMES);
    GM.game = () => ({ body: GAME({ clk: '04:30' }), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead - 3000 }) });
    tick(S2, 1); tick(S2, 1, 6000); tick(S2, 1);
    const ob = (S2.extObs?.ncaa || []).filter(x => x.key === S2.cur.key), last = ob[ob.length - 1];
    // what it should be: Last-Modified (3 s before NCAA.com's Date) + 500 ms (the middle of its second) + this computer's lead (2 s)
    const want = (r => r && GM.at.get(r) - 3000)(ncaaReqs().filter(r => metaOf(r.url) === 'GetGamecenterGameById_web').pop());
    check('a sighting is dated when NCAA.com made the answer: its Last-Modified on this computer\'s clock (by the Date header) — 3 s before it came, give or take the second', last && last.left === 270 && Math.abs(last.at - want) <= 600, last && { at: last.at - NOW, want: want - NOW });
    check('…the clock read as NCAA.com writes it: "06:36" 396, ":45" 45, "0:45.3" 45.3 (the last minute in tenths), "45.3" 45.3; nonsense none', T(() => [S.ncaaSecs('06:36'), S.ncaaSecs(':45'), S.ncaaSecs('0:45.3'), S.ncaaSecs('45.3'), S.ncaaSecs('7:61'), S.ncaaSecs('')].join(), '') === '396,45,45.3,45.3,,');
    check('…the period: "1st"…"4th" in the women\'s game, men\'s "1st" / "2nd" (a "3rd" is no men\'s period), "OT" the first overtime, "2OT" the second; "HALFTIME" none', T(() => [S.ncaaPeriod('3rd', 'ncaaw'), S.ncaaPeriod('3rd', 'ncaam'), S.ncaaPeriod('2nd', 'ncaam'), S.ncaaPeriod('OT', 'ncaaw'), S.ncaaPeriod('2OT', 'ncaam'), S.ncaaPeriod('HALFTIME', 'ncaam')].join(), '') === '3,,2,5,4,', T(() => [S.ncaaPeriod('3rd', 'ncaaw'), S.ncaaPeriod('3rd', 'ncaam'), S.ncaaPeriod('2nd', 'ncaam'), S.ncaaPeriod('OT', 'ncaaw'), S.ncaaPeriod('2OT', 'ncaam'), S.ncaaPeriod('HALFTIME', 'ncaam')]));
    // an older copy, a too-old Last-Modified, no Last-Modified
    const before = ob.length;
    GM.game = () => ({ body: GAME({ clk: '04:10' }), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead - 20000 }) });
    tick(S2, 1, 6000); tick(S2, 1);
    const ob2 = (S2.extObs?.ncaa || []).filter(x => x.key === S2.cur.key);
    check('…a copy older than one already read (another cache\'s): nothing taken', ob2.length === before, ob2.slice(before));
    GM.game = () => ({ body: GAME({ clk: '04:00' }), headers: hdr({ date: NOW + serverAhead, lm: NOW + serverAhead + 1000 - 90000 + 90000 }) });
    tick(S2, 1, 6000); tick(S2, 1);
    GM.game = () => ({ body: GAME({ clk: '03:50' }), headers: 'cache-control: public, max-age=5' });
    tick(S2, 1, 6000); const sent = NOW; tick(S2, 1);
    const ob3 = (S2.extObs?.ncaa || []).filter(x => x.key === S2.cur.key), l3 = ob3[ob3.length - 1];
    check('…an answer with no Last-Modified: dated when it came', l3 && l3.left === 230 && Math.abs(l3.at - sent) <= 700, l3 && l3.at - sent);
    // Real's period and score
    const used = src(S2, 'ncaa').used, ign = src(S2, 'ncaa').ignored, brk = src(S2, 'ncaa').brk;
    GM.game = () => ({ body: GAME({ clk: '03:40', per: '4th' }), headers: hdr({ date: NOW, lm: NOW - 500 }) }); tick(S2, 1, 6000); tick(S2, 1);
    GM.game = () => ({ body: GAME({ clk: '03:30', a: 50 }), headers: hdr({ date: NOW, lm: NOW - 500 }) }); tick(S2, 1, 6000); tick(S2, 1);
    check('a sighting only in Real\'s period with Real\'s score: NCAA.com\'s 4th while Real shows the 3rd, and a score 9 points off — both set aside', src(S2, 'ncaa').used === used && src(S2, 'ncaa').ignored === ign + 2, [src(S2, 'ncaa').used - used, src(S2, 'ncaa').ignored - ign]);
    GM.game = () => ({ body: GAME({ clk: '', per: 'HALFTIME' }), headers: hdr({ date: NOW, lm: NOW - 500 }) }); tick(S2, 1, 6000); tick(S2, 1);
    check('…"HALFTIME" (no clock to run): a break, no sighting', src(S2, 'ncaa').brk === brk + 1 && src(S2, 'ncaa').used === used, [src(S2, 'ncaa').brk - brk]);
    GM.game = () => ({ body: GAME({ clk: '', per: 'FINAL', gs: 'F', sd: 'final' }), headers: hdr({ date: NOW, lm: NOW - 500 }) }); tick(S2, 1, 6000); tick(S2, 1);
    const nF = ncaaReqs().length; tick(S2, 100);
    check('…the final: NCAA.com is done with the game — not asked again', src(S2, 'ncaa').phase === 'done' && ncaaReqs().length === nF, [src(S2, 'ncaa').phase, ncaaReqs().length - nF]);
    check('never two at once: each request answered before the next went (the stand-in answers at once; 160 ticks, every NCAA.com request\'s own)', ncaaReqs().every((r, i, a) => !i || GM.at.get(r) >= GM.at.get(a[i - 1])));
  }

  // ============ 3. NCAA.com: the neighbouring day, the 10-minute list, the men's game, none rather than a guess ============
  {
    GM.reqs.length = 0;
    const S = L({}); let lists = 0;
    const MG = { id: 702, sport: 'ncaam', status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 5, awayTeamScore: 14, homeTeamScore: 19, dateTime: '2027-03-05T02:00:00Z', awayTeam: { key: 'LKT', name: 'Owls' }, homeTeam: { key: 'NFST', name: 'Bison' } };
    const MN = { a: ['LKT', 'Owls', 'Lakeshore Tech', 'Lakeshore Tech Owls'], h: ['NFST', 'Bison', 'Northfield State', 'Northfield State Bison'] };
    GM.ncaa = req => { const m = metaOf(req.url), v = vars(req.url); if (m !== 'GetContests_web') return { body: { data: { contests: [] } } }; lists++;
      if (v.contestDate === '03/04/2027') return { body: { data: { contests: [contest('7700001', team(false, 'Other', 'OTHER'), team(true, 'Teams', 'TEAMS'))] } } };
      return { body: { data: { contests: [contest('7700009', team(false, 'Lakeshore Tech', 'LAKTEC', '14'), team(true, 'Northfield St.', 'NFLDST', '19'), { per: '1st', clk: '12:05', start: 1804212000 })] } } }; };
    NOW = Date.parse('2027-03-05T02:40:00Z'); setGame(S, MG, MN); tick(S, 1); NOW += 1500; tick(S, 1);
    const L1 = ncaaReqs().filter(r => metaOf(r.url) === 'GetContests_web').map(r => vars(r.url));
    check('a men\'s game (9 PM Eastern Mar 4, 2027): MBB, the 2026 season; not on its day\'s list → the neighbouring day\'s a second later, found there', JSON.stringify(L1) === '[{"sportCode":"MBB","division":1,"seasonYear":2026,"contestDate":"03/04/2027"},{"sportCode":"MBB","division":1,"seasonYear":2026,"contestDate":"03/05/2027"}]' && src(S, 'ncaa')?.id === '7700009', [L1, src(S, 'ncaa') && src(S, 'ncaa').why]);
    // the list from memory: another game of the same day in this tab, within 10 minutes → no list request
    const MG2 = { ...MG, id: 703 }, before = lists;
    setGame(S, MG2, MN); NOW += 60000; tick(S, 1); NOW += 1500; tick(S, 1); // (its day's list, then the neighbouring day's — both from memory)
    check('the day\'s list is kept 10 minutes in tab memory: another of its games put on screen a minute later finds its game with no list request', lists === before && src(S, 'ncaa')?.id === '7700009', [lists - before, src(S, 'ncaa') && src(S, 'ncaa').phase]);
    const kept = T(() => [...S.ncaaLists.values()][0], null);
    check('…what it keeps: ids, starts and names only — no clock, no score, nothing of the answer itself', kept && kept.list.every(e => Object.keys(e).sort().join(',') === 'a,h,id,start'), kept && kept.list[0]);
    setGame(S, { ...MG, id: 704 }, MN); NOW += 10 * 60000; tick(S, 1);
    check('…past 10 minutes: read again', lists > before, lists - before);
    // two equal fits: none
    const S3 = L({}); GM.reqs.length = 0;
    GM.ncaa = req => ({ body: { data: { contests: [contest('1', team(false, 'Lakeshore Tech', 'LAKTEC'), team(true, 'Northfield St.', 'NFLDST'), { start: 1804212000 }), contest('2', team(false, 'Lakeshore Tech', 'LAKTEC'), team(true, 'Northfield St.', 'NFLDST'), { start: 1804212000 })] } } });
    setGame(S3, MG, MN); tick(S3, 1); NOW += 1500; tick(S3, 1);
    check('two games that fit equally well: none rather than a guess — and nothing more asked', src(S3, 'ncaa')?.phase === 'none' && src(S3, 'ncaa')?.id == null && (T(() => { NOW += 60000; const n = ncaaReqs().length; tick(S3, 20); return ncaaReqs().length - n; }, 1) === 0), src(S3, 'ncaa') && [src(S3, 'ncaa').phase, src(S3, 'ncaa').why]);
  }

  // ============ 4. NCAA.com off for this version only when its query is gone — never worked around; any other bad answer an
  //   ordinary failure (the coordinator's review: "A single bad answer must not cost every college game for the rest of the version") ====
  for (const [kind, body] of [
    ['unknown', { errors: [{ message: 'PersistedQueryNotFound', extensions: { code: 'PERSISTED_QUERY_NOT_FOUND' } }] }],
    ['unknown (its message alone)', { errors: [{ message: 'PersistedQueryNotFound' }] }],
    ['unknown (it takes no persisted query)', { errors: [{ message: 'PersistedQueryNotSupported', extensions: { code: 'PERSISTED_QUERY_NOT_SUPPORTED' } }] }],
  ]) {
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T00:40:00Z');
    const store = {}, S = L(store);
    GM.ncaa = req => (metaOf(req.url) === 'GetContests_web' ? { body: LIST(), headers: hdr({ date: NOW, lm: NOW }) } : { body });
    setGame(S, WG(), W_NAMES); tick(S, 1); NOW += 5000; tick(S, 1);
    // (1.69.0 (L3), its review: a persisted query's first miss can be a cold server's, for a hash it does know — one answer never turns
    //  it off for the version; a second 5 minutes or more on does, and three in a row rest it 5 minutes, so that is the next ask)
    check(`an answer that says the persisted query is ${kind}: the first an ordinary failure — not off, nothing in storage (an earlier 1.69.0 build: off for the version at once)`, !S.extDead?.ncaa && !store.extNever?.ncaa && src(S, 'ncaa')?.failed >= 1, [S.extDead && S.extDead.ncaa, store.extNever, src(S, 'ncaa') && src(S, 'ncaa').failed]);
    tick(S, 30, 1000);
    check('…three in a row rest it 5 minutes — still not off', src(S, 'ncaa')?.rests === 1 && !S.extDead?.ncaa && !store.extNever?.ncaa, [src(S, 'ncaa') && src(S, 'ncaa').rests, S.extDead && S.extDead.ncaa]);
    tick(S, 300, 1000);
    const n = ncaaReqs().length;
    check(`…the same answer after the rest, 5 minutes and more after the first: NCAA.com off for this version (a flag in storage — the source\'s name, the version)`, S.extDead?.ncaa === 'version' && store.extNever?.ncaa?.v === 'test' && store.extNever.ncaa.q === 1 && store.extNever.ncaa.n >= 2, [S.extDead && S.extDead.ncaa, store.extNever]);
    tick(S, 600, 1000);
    check('…not asked again (10 minutes of the game on screen) — and never NCAA.com\'s page or any other address of it for a new hash', ncaaReqs().length === n && GM.reqs.every(r => !/ncaa\.com/.test(r.url) || T(() => S.NCAA_URL.test(r.url), false)), [ncaaReqs().length - n, GM.reqs.filter(r => /ncaa\.com/.test(r.url)).map(r => r.url.slice(0, 60))]);
    const D = S.diag ? JSON.stringify(S.diag) : '';
    const line = (T(() => S.diagReport(), '') || '').split('\n').filter(x => /^\[An outside clock was turned off for this version\]/.test(x));
    check('…one 🔧 line naming the source and the kind, and nothing of the game in it', (D.match(/An outside clock was turned off for this version/g) || []).length >= 1 && line.length === 1 && /NCAA\.com/.test(line[0]) && /query is unknown/.test(line[0]) && /never worked around/.test(line[0]) && !/6650001|Coastal|Ridgeline|04:20/.test(line[0]), line);
    if (kind === 'unknown') {
      const S2 = L(store); GM.reqs.length = 0; setGame(S2, WG({ id: 602 }), W_NAMES); tick(S2, 50);
      check('…a reload (the same storage): still off for this version — not one request to NCAA.com', S2.extDead?.ncaa === 'version' && ncaaReqs().length === 0, ncaaReqs().length);
      check('…the 🔧 report says so: "OFF for this version (its query was refused — never worked around)"', /OFF for this version \(its query was refused — never worked around\)/.test(T(() => S.extReport(), '')), T(() => S.extReport(), ''));
    }
  }
  {
    // a first miss, then an answer of that query: the miss was a moment's — a second miss later is a first again, never off
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T00:40:00Z');
    const store = {}, S = L(store); let miss = true;
    const UNK = { errors: [{ message: 'PersistedQueryNotFound', extensions: { code: 'PERSISTED_QUERY_NOT_FOUND' } }] };
    GM.ncaa = req => (metaOf(req.url) === 'GetContests_web' ? { body: LIST(), headers: hdr({ date: NOW, lm: NOW }) } : miss ? { body: UNK } : { body: GAME({ clk: '04:10' }), headers: hdr({ date: NOW, lm: NOW - 500 }) });
    setGame(S, WG(), W_NAMES); tick(S, 1); NOW += 5000; tick(S, 1); miss = false; tick(S, 12, 1000);
    const used = src(S, 'ncaa')?.used || 0; NOW += 6 * 60000; miss = true; tick(S, 1, 1000);
    check('a first "query unknown", then the game\'s query answers: cleared — a miss 6 minutes later is a first again, an ordinary failure, never off', used >= 1 && !S.extDead?.ncaa && !store.extNever?.ncaa, [used, S.extDead && S.extDead.ncaa, store.extNever]);
    // one on each query: as one query's two — 20 s apart a moment's (two games, a slow server), 6 minutes apart off
    const S2 = L({}), st = { name: 'ncaa', failed: 0, fails: 0, rests: 0, next: 0, phase: 'poll' };
    if (S2.ncaaUnknown) { S2.ncaaUnknown(st, NOW, 'game'); S2.ncaaUnknown(st, NOW + 20000, 'list'); const one = S2.extDead?.ncaa; S2.ncaaUnknown(st, NOW + 6 * 60000, 'list');
      check('…one on the game\'s query and one on the list\'s 20 s later: not off (a slow server\'s moment over two games); the list\'s again 6 minutes after the first: off for this version', !one && S2.extDead?.ncaa === 'version', [one, S2.extDead && S2.extDead.ncaa]);
      const S5 = L({}), st5 = { name: 'ncaa', failed: 0, fails: 0, rests: 0, next: 0, phase: 'poll' };
      S5.ncaaUnknown(st5, NOW, 'game'); S5.ncaaUnknown(st5, NOW + 2 * 3600e3, 'game'); const two = S5.extDead?.ncaa; S5.ncaaUnknown(st5, NOW + 2 * 3600e3 + 20000, 'game');
      check('…two misses 2 hours apart: the first forgotten after 30 minutes — the second a first again, not off; a third 20 s on, not off either', !two && !S5.extDead?.ncaa && st5.failed === 3, [two, S5.extDead && S5.extDead.ncaa, st5.failed]);
    } else check('…one on the game\'s query and one on the list\'s: off for this version (ncaaUnknown)', false, 'no ncaaUnknown');
    // another tab's answer never clears the query's flag of this version
    const st3 = { extNever: { ncaa: { v: 'test', n: 2, q: 1 }, espn: { v: 'test', n: 1 } } }, S3 = L(st3);
    T(() => S3.extNeverClear('ncaa')); T(() => S3.extNeverClear('espn'));
    check('a tab that hadn\'t heard NCAA.com, whose list answers: NCAA.com\'s query flag of this version kept (an earlier 1.69.0 build deleted it — one more request and 🔧 line a tab); an ordinary count (ESPN\'s) cleared as before', st3.extNever?.ncaa?.q === 1 && !st3.extNever?.espn, st3.extNever);
    const st4 = { extNever: { ncaa: { v: '1.68.0', n: 2, q: 1 } } }, S4 = L(st4); T(() => S4.extNeverClear('ncaa'));
    check('…an older version\'s flag: cleared', !st4.extNever?.ncaa, st4.extNever);
    // a tab loaded before another turned NCAA.com off, never having heard it: its three rests count a session — the query's mark kept
    const st6 = {}, S6 = L(st6); st6.extNever = { ncaa: { v: 'test', n: 2, q: 1 } };
    const f6 = { name: 'ncaa', failed: 0, fails: 0, rests: 0, next: 0, phase: 'poll' }; for (let i = 0; i < 9; i++) T(() => S6.extFail ? S6.extFail(f6, NOW + i * 1000) : null);
    check('…a tab that hadn\'t heard it, its three rests (no answer): the version\'s query mark kept — the 🔧 reason still "its query was refused" (an earlier 1.69.0 build wrote { v, n } over it)', st6.extNever?.ncaa?.q === 1 && st6.extNever.ncaa.n >= 2, st6.extNever);
  }
  {
    // the play-by-play takes the scoreboard's sides as it matched them: a neutral site listed the other way round (an NBA Cup game)
    const S = L({}), G = { srcs: { nba: { phase: 'poll', id: '0022600123', flip: true } } }, st = { name: 'nbap', phase: 'wait', flip: false };
    T(() => S.nbapWait(G, st));
    check('the play-by-play of a game the NBA\'s scoreboard matched with its sides swapped (a neutral site): swapped too — its score read the right way round (an earlier 1.69.0 build: every sighting set aside)', st.phase === 'poll' && st.flip === true, st);
  }
  for (const [kind, bad] of [['an error (no data)', { errors: [{ message: 'Internal server error' }] }], ['no data', { data: null }], ['an error with a code that isn\'t the query\'s', { errors: [{ message: 'Too many requests', extensions: { code: 'RATE_LIMITED' } }] }]]) {
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T00:40:00Z');
    const store = {}, S = L(store); let badNow = true, served = 0;
    GM.ncaa = req => (metaOf(req.url) === 'GetContests_web' ? { body: LIST(), headers: hdr({ date: NOW, lm: NOW }) } : badNow ? { body: bad } : { body: GAME({ clk: (c => `0${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`)(270 - ++served) }), headers: hdr({ date: NOW, lm: NOW - 500 }) }); // (the clock running down from 4:29)
    setGame(S, WG(), W_NAMES); tick(S, 1); NOW += 5000; tick(S, 1); // (the list, then one bad answer for the game)
    const st = src(S, 'ncaa'), f1 = st && st.failed;
    check(`one answer that is ${kind}: an ordinary failure — NCAA.com not off (for the version or the session), nothing in storage, no "turned off" 🔧 line`, st && f1 >= 1 && !S.extDead?.ncaa && !store.extNever?.ncaa && !/An outside clock was turned off/.test(T(() => S.diagReport(), '')), [S.extDead && S.extDead.ncaa, store.extNever, st && st.failed]);
    const nA = ncaaReqs().length; badNow = false; tick(S, 12, 1000);
    check('…asked again after the outside clocks\' failure wait (6 s), and the next good answer is taken as before', ncaaReqs().length > nA && src(S, 'ncaa').used >= 2 && src(S, 'ncaa').fails === 0, [ncaaReqs().length - nA, src(S, 'ncaa').used, src(S, 'ncaa').fails]);
    badNow = true; tick(S, 30, 1000);
    const rs = src(S, 'ncaa');
    check('…three in a row: it rests 5 minutes (EXT_REST) — never off for the version', rs.rests === 1 && rs.offUntil > NOW + 240000 && !S.extDead?.ncaa && !store.extNever?.ncaa, [rs.rests, (rs.offUntil - NOW) / 1000, S.extDead && S.extDead.ncaa]);
    const nR = ncaaReqs().length; tick(S, 200, 1000);
    check('…not asked in the rest', ncaaReqs().length === nR, ncaaReqs().length - nR);
    tick(S, 1100, 1000);
    check('…three rests: off for this session only (the list had answered: no "never answered" count for the version)', S.extDead?.ncaa === true && !store.extNever?.ncaa && /An outside clock was turned off for this session/.test(T(() => S.diagReport(), '')) && /OFF for this session/.test(T(() => S.extReport(), '')), [S.extDead && S.extDead.ncaa, store.extNever]);
    const S2 = L(store); GM.reqs.length = 0; badNow = false; NOW += 60000; setGame(S2, WG({ id: 603 }), W_NAMES); tick(S2, 20);
    check('…a reload (the same storage): NCAA.com asked again — the game read as before', !S2.extDead?.ncaa && ncaaReqs().length >= 2 && src(S2, 'ncaa')?.used >= 1, [S2.extDead && S2.extDead.ncaa, ncaaReqs().length, src(S2, 'ncaa') && src(S2, 'ncaa').used]);
  }
  {
    // every answer an error, list and game, in two whole sessions: extNever as for every outside clock — off for the version then
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T00:40:00Z');
    const store = {};
    GM.ncaa = () => ({ body: { errors: [{ message: 'Service unavailable' }] } });
    const S = L(store); setGame(S, WG(), W_NAMES); tick(S, 1100, 1000);
    check('every answer an error through a session: off for the session after three rests, counted once for the version (extNever, not its query\'s flag)', S.extDead?.ncaa === true && store.extNever?.ncaa?.n === 1 && !store.extNever.ncaa.q, [S.extDead && S.extDead.ncaa, store.extNever]);
    const S2 = L(store); NOW += 60000; setGame(S2, WG({ id: 604 }), W_NAMES); tick(S2, 1100, 1000);
    check('…a second whole session with none: off for the version — "no answer in two whole sessions", as for every outside clock', S2.extDead?.ncaa === 'version' && store.extNever?.ncaa?.n === 2 && /OFF for this version \(no answer in two whole sessions\)/.test(T(() => S2.extReport(), '')), [S2.extDead && S2.extDead.ncaa, store.extNever, T(() => S2.extReport(), '')]);
  }
  {
    // the game not on NCAA.com's answer (an empty list for its id): a failure — three a rest — never off for the version
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T00:40:00Z');
    const store = {}, S = L(store);
    GM.ncaa = req => (metaOf(req.url) === 'GetContests_web' ? { body: LIST() } : { body: { data: { contests: [] } } });
    setGame(S, WG(), W_NAMES); tick(S, 60, 1000);
    check('an answer with data but no game in it (an unknown id): a failure — three rest it 5 minutes — never off for the version', !S.extDead?.ncaa && !store.extNever?.ncaa && src(S, 'ncaa')?.rests >= 1, [S.extDead && S.extDead.ncaa, src(S, 'ncaa') && src(S, 'ncaa').rests]);
  }

  // ============ 5. the NBA's play-by-play ============
  {
    // only in the 4th quarter and overtime (the coordinator's review: a file of hundreds of KB read every 3.6 s from the tip is a heavy
    // load for a small gain in normal play): the 3rd quarter — the scoreboard matched and read, the play-by-play not; the 4th — read
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T01:30:00Z');
    // (1.96.0, moved: the owner, Dec 31 2026: "Count a point or stat as soon as play-by-play has it": until 30 baskets have been counted against Real's box it is read in every quarter, 6 s apart, on a computer; where they say it isn't ahead of the box, as here, the 4th and overtime alone again)
    const S = L({ nbapLead: { n: 30, l: Array(30).fill(0.5) } }), GID = '0022600124';
    const Q = (o = {}) => ({ id: 882, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 2, timeRemainingSeconds: 10, awayTeamScore: 80, homeTeamScore: 77, dateTime: '2026-12-18T00:30:00Z', awayTeam: { key: 'PHI', name: '76ers' }, homeTeam: { key: 'ATL', name: 'Hawks' }, ...o });
    const SB = per => ({ scoreboard: { games: [{ gameId: GID, gameStatus: 2, gameTimeUTC: '2026-12-18T00:30:00Z', period: per, gameClock: 'PT02M10.00S', awayTeam: { teamTricode: 'PHI', teamName: '76ers', teamCity: 'Philadelphia', score: 80 }, homeTeam: { teamTricode: 'ATL', teamName: 'Hawks', teamCity: 'Atlanta', score: 77 } }] } });
    let per = 3;
    GM.nba = req => { if (/todaysScoreboard/.test(req.url)) return { body: SB(per), headers: hdr({ date: NOW }) }; if (NBA_PBP.test(req.url)) return { body: { meta: { version: 1 }, game: { gameId: GID, actions: [] } }, headers: hdr({ date: NOW, maxAge: 3 }) }; return null; };
    setGame(S, Q(), { a: ['PHI', '76ers', 'Philadelphia 76ers'], h: ['ATL', 'Hawks', 'Atlanta Hawks'] });
    tick(S, 100);
    const sbN = GM.reqs.filter(r => /todaysScoreboard/.test(r.url)).length;
    check('the 3rd quarter (a minute of ticks): the NBA\'s scoreboard matched and read as before — the play-by-play not read once', src(S, 'nba')?.id === GID && sbN >= 10 && pbpReqs().length === 0, [src(S, 'nba') && src(S, 'nba').phase, sbN, pbpReqs().length]);
    S.cur.game = Q({ timeRemainingMinutes: 0, timeRemainingSeconds: 0, periodName: 'End 3rd' }); S.cur.gameAt = NOW; tick(S, 30);
    check('…nor at the break before the 4th (Real\'s 3rd at 0:00)', pbpReqs().length === 0, pbpReqs().length);
    per = 4; S.cur.game = Q({ period: 4, periodName: '4th', timeRemainingMinutes: 12, timeRemainingSeconds: 0 }); S.cur.gameAt = NOW; tick(S, 20);
    check('…the 4th under way: read (at the scoreboard\'s cadence)', pbpReqs().length >= 2 && pbpReqs().length <= 4, pbpReqs().length);
    { const S2 = L({}), n0 = pbpReqs().length; per = 3; setGame(S2, Q(), { a: ['PHI', '76ers', 'Philadelphia 76ers'], h: ['ATL', 'Hawks', 'Atlanta Hawks'] }); tick(S2, 60); const n = pbpReqs().length - n0; check('…with nothing counted yet: read in the 3rd too, some 6 s apart, and its clock not taken there', n >= 5 && n <= 11 && !(S2.extObs && S2.extObs.nbap && S2.extObs.nbap.length), n); per = 4; }
    check('…and the gate itself: Real\'s 1st–3rd no, the 4th and overtime (5, 6) yes, a game with no period no', T(() => [1, 2, 3, 4, 5, 6].map(p => S.nbapLate({ period: p }, 'nba')).join() + '|' + S.nbapLate({}, 'nba') + S.nbapLate(null, 'nba'), '') === 'false,false,false,true,true,true|falsefalse');
  }
  {
    GM.reqs.length = 0; NOW = Date.parse('2026-12-18T02:00:00Z');
    const store = {}, S = L(store);
    const NG = (o = {}) => ({ id: 881, sport: 'nba', status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 40, awayTeamScore: 100, homeTeamScore: 98, dateTime: '2026-12-18T00:30:00Z', awayTeam: { key: 'PHI', name: '76ers' }, homeTeam: { key: 'ATL', name: 'Hawks' }, ...o });
    const GID = '0022600123';
    let sbOk = false;
    const SB = () => ({ scoreboard: { games: [{ gameId: GID, gameStatus: 2, gameTimeUTC: '2026-12-18T00:30:00Z', period: 4, gameClock: 'PT01M40.00S', awayTeam: { teamTricode: 'PHI', teamName: '76ers', teamCity: 'Philadelphia', score: 100 }, homeTeam: { teamTricode: 'ATL', teamName: 'Hawks', teamCity: 'Atlanta', score: 98 } }] } });
    let acts = [], pbpGame = GID, skew = -1500; // (the CDN's clock 1.5 s behind this computer's)
    GM.nba = req => { if (/todaysScoreboard/.test(req.url)) return sbOk ? { body: SB(), headers: hdr({ date: NOW + skew }) } : null; if (NBA_PBP.test(req.url)) return { body: { meta: { version: 1 }, game: { gameId: pbpGame, actions: acts } }, headers: hdr({ date: NOW + skew, maxAge: 3 }) }; return null; };
    setGame(S, NG(), { a: ['PHI', '76ers', 'Philadelphia 76ers'], h: ['ATL', 'Hawks', 'Atlanta Hawks'] });
    tick(S, 20);
    check('the play-by-play waits for the NBA\'s scoreboard to match the game: none asked while it hasn\'t (the scoreboard not answering)', pbpReqs().length === 0 && src(S, 'nbap')?.phase === 'wait', src(S, 'nbap') && src(S, 'nbap').phase);
    sbOk = true; NOW += 7000;
    const iso = ms => new Date(ms + skew).toISOString(); // (the play's own moment as the NBA writes it — on its clock)
    const A = (n, ty, sub, clk, o = {}) => ({ actionNumber: n, actionType: ty, subType: sub, clock: clk, period: o.p ?? 4, periodType: o.pt || 'REGULAR', timeActual: iso(o.t), scoreAway: String(o.a ?? 100), scoreHome: String(o.h ?? 98), ...(o.res ? { shotResult: o.res } : null) });
    const t = NOW;
    acts = [A(500, '2pt', 'jumpshot', 'PT03M10.00S', { t: t - 200000, res: 'Made' }), A(560, 'rebound', 'defensive', 'PT01M58.00S', { t: t - 30000 }), A(561, 'foul', 'personal', 'PT01M52.40S', { t: t - 20000 }), A(562, 'freethrow', '1 of 2', 'PT01M52.40S', { t: t - 12000 })];
    tick(S, 1); tick(S, 1);
    const pq = pbpReqs();
    check('once the scoreboard matched: the play-by-play by its ten-digit id — cdn.nba.com/static/json/liveData/playbyplay/playbyplay_{id}.json, through NBAP_URL', pq.length >= 1 && pq[0].url === `https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_${GID}.json` && T(() => S.NBAP_URL.test(pq[0].url), false), pq.map(r => r.url));
    check('…exactly 1.29\'s outside-clock GET (anonymous, no headers, no body, redirect: \'error\', 8 s)', pq[0] && Object.keys(pq[0]).sort().join(',') === KEYS && pq[0].method === 'GET' && pq[0].anonymous === true && pq[0].redirect === 'error' && pq[0].timeout === 8000);
    check('…the 🔧 line names no id', src(S, 'nbap') && !/0022600123/.test(src(S, 'nbap').label), src(S, 'nbap') && src(S, 'nbap').label);
    const ob = () => (S.extObs?.nbap || []).filter(x => x.key === S.cur.key);
    const o1 = ob(), got = pq[0] && GM.at.get(pq[0]);
    check('the first answer: only its last minute\'s plays (the rest of the game is past) — the rebound 30 s back and the foul, not the basket 3 minutes back (the free throw at the foul\'s clock adds nothing new)', o1.length === 2 && o1[0].left === 118 && o1[1].left === 112.4, o1.map(x => [x.left, x.stop, x.at - got]));
    check('…each dated at its own moment (timeActual) on this computer\'s clock by the Date header: 30 s and 20 s before the answer, give or take the second', o1.length === 2 && Math.abs(o1[0].at - (t - 30000)) <= 600 && Math.abs(o1[1].at - (t - 20000)) <= 600, o1.map(x => x.at - t));
    check('…a foul stops the clock (a stop); a rebound doesn\'t', o1.length === 2 && !o1[0].stop && o1[1].stop === true, o1.map(x => x.stop));
    // the cadence: the scoreboard's (3.6 s from an answer; its max-age 3)
    const n0 = pbpReqs().length; const tq = NOW; tick(S, 60); const gp = pbpReqs().slice(n0);
    check('read at the NBA scoreboard\'s cadence: every 3.6 s at most from an answer — 36 s of ticks, 9 or 10 reads', gp.length >= 9 && gp.length <= 10, [gp.length, (NOW - tq) / 1000]);
    // the stops — and what isn't one
    const tt = NOW; acts = [...acts,
      A(563, 'freethrow', '2 of 2', 'PT01M52.40S', { t: tt - 9000, h: 99 }), A(564, 'jumpball', 'startperiod', 'PT01M52.40S', { t: tt - 8500, h: 99 }),
      A(565, '2pt', 'layup', 'PT01M40.00S', { t: tt - 6000, res: 'Made', a: 102, h: 99 }), A(566, 'rebound', 'offensive', 'PT01M30.00S', { t: tt - 5000, a: 102, h: 99 }),
      A(567, 'timeout', 'full', 'PT01M28.00S', { t: tt - 4000, a: 102, h: 99 }), A(568, 'substitution', 'in', 'PT01M28.00S', { t: tt - 3500, a: 102, h: 99 }), A(569, 'violation', 'kickedball', 'PT01M20.00S', { t: tt - 2500, a: 102, h: 99 })];
    S.cur.game = NG({ awayTeamScore: 102, homeTeamScore: 99, timeRemainingSeconds: 28 }); S.cur.gameAt = NOW;
    NOW += 4000; tick(S, 1);
    const o2 = ob().slice(o1.length);
    check('the stops: a made shot in the last 2:00 of the 4th, a timeout, a violation — each taken as a stop (a second free throw, a jump ball and a substitution at a clock already taken as a stop add nothing new)', o2.length === 4 && [100, 88, 80].every(v => o2.some(x => Math.abs(x.left - v) < 0.01 && x.stop)), o2.map(x => [x.left, !!x.stop]));
    check('…a rebound (play on) is no stop', o2.some(x => Math.abs(x.left - 90) < 0.01 && !x.stop), o2.map(x => [x.left, !!x.stop]));
    check('the stop rule itself: a made 2 or 3 in the last 2:00 of the 4th or of overtime stops the clock, not in the 2nd quarter nor at 2:30 of the 4th; a miss never; a period\'s end does; a rebound doesn\'t', T(() => [
      S.nbapStop({ actionType: '2pt', shotResult: 'Made' }, 4, 100, 4), S.nbapStop({ actionType: '3pt', shotResult: 'Made' }, 5, 60, 4), S.nbapStop({ actionType: '2pt', shotResult: 'Made' }, 2, 100, 4), S.nbapStop({ actionType: '2pt', shotResult: 'Made' }, 4, 150, 4),
      S.nbapStop({ actionType: '3pt', shotResult: 'Missed' }, 4, 30, 4), S.nbapStop({ actionType: 'period', subType: 'end' }, 2, 0, 4), S.nbapStop({ actionType: 'rebound' }, 4, 30, 4), S.nbapStop({ actionType: 'jumpball' }, 1, 720, 4)].join(), '') === 'true,true,false,false,false,true,false,true');
    check('…the NBA\'s clock "PT05M32.00S" is 332, "PT00M04.70S" 4.7', T(() => [S.nbapSecs('PT05M32.00S'), S.nbapSecs('PT00M04.70S'), S.nbapSecs('5:32')].join(), '') === '332,4.7,');
    // Real's period and score; overtime numbered as Real's
    const ign = src(S, 'nbap').ignored;
    acts = [...acts, A(570, 'foul', 'personal', 'PT01M10.00S', { t: NOW - 2000, a: 109, h: 99 })]; NOW += 4000; tick(S, 1);
    check('a play whose score isn\'t Real\'s (7 points off): set aside', src(S, 'nbap').ignored === ign + 1, src(S, 'nbap').ignored - ign);
    S.cur.game = NG({ period: 5, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 50, awayTeamScore: 104, homeTeamScore: 104 }); S.cur.gameAt = NOW;
    acts = [...acts, A(580, 'foul', 'shooting', 'PT04M48.00S', { t: NOW - 1500, p: 1, pt: 'OVERTIME', a: 104, h: 104 })]; NOW += 4000; tick(S, 1);
    const o5 = ob().pop();
    check('…an overtime play (the NBA\'s period 1, OVERTIME) is Real\'s 5th period', o5 && o5.period === 5 && o5.left === 288, o5);
    // another game's answer: a failure; the game's end
    const f0 = src(S, 'nbap').failed; pbpGame = '0022600999'; NOW += 4000; tick(S, 1); pbpGame = GID;
    check('an answer for another game (its gameId not the one asked): a failure, nothing taken', src(S, 'nbap').failed === f0 + 1);
    acts = [...acts, A(700, 'game', 'end', 'PT00M00.00S', { t: NOW - 1000, p: 1, pt: 'OVERTIME', a: 110, h: 108 })]; NOW += 7000; tick(S, 1);
    const nE = pbpReqs().length; tick(S, 60);
    check('the game\'s end: the play-by-play is done — not asked again', src(S, 'nbap').phase === 'done' && pbpReqs().length === nE, [src(S, 'nbap').phase, pbpReqs().length - nE]);
    // nothing stored or sent
    S.netFlush && S.netFlush();
    const keys = Object.keys(store).filter(k => !['settings'].includes(k)), J = JSON.stringify(store);
    check('nothing of either feed in storage: only the request counts (outside scoreboards: netx — the NBA\'s GETs; NCAA.com\'s in netn since 1.70.0, which a tab on 1.68.0 never reads)', keys.every(k => ['netx', 'netn', 'net', 'netp', 'diag', 'extNever'].includes(k)) && !/0022600123|6650001|PT01M|freethrow|timeActual|Hawks|76ers/.test(J), [keys, J.slice(0, 200)]);
    check('…the request record counts them as outside scoreboards\' (netx), apart from Real\'s', /cdn\.nba\.com/.test(JSON.stringify(store.netx || {})), store.netx);
    const D = T(() => S.diagReport(), '');
    check('…and the problem log has nothing of them but counts and on / off: no play, no clock of theirs, no id (the NBA\'s scoreboard\'s own line names its game as before 1.69)', /the NBA's play-by-play: matched the scoreboard's game — asked \d+, answered \d+/.test(D) && !/0022600123|PT01M|freethrow|timeActual/.test(D.replace(/\(NBA game 0022600123\)/g, '')), D.split('\n').filter(x => /play-by-play/.test(x)).map(x => x.slice(0, 400)));
    const es = T(() => JSON.stringify(S.edgeSummary ? S.edgeSummary({ sport: 'nba', id: 881, pred: {} }) : {}), '');
    check('…nor in Edge\'s summary', !/nbap|ncaa\.com|play-by-play/.test(es));
  }

  // ============ 6. whose clock, and the ceiling (the coordinator's word after L2's "the clock waits for Real": the new sources may only
  //   pull the clock down or hold it, never push it back up) ============
  {
    const S = L({});
    const w1 = T(() => S.clockWho({ from: 'nbap', pulled: true, down: 3.2, moved: 0, behind: null }), ''), w3 = T(() => S.clockWho({ from: 'ncaa', pulled: true, down: 0.2, moved: 0, behind: null }), ''), w2 = T(() => S.clockWho({ from: 'real', moved: 0, behind: null }), '');
    check('clockWho names the two clocks: "the clock from the NBA\'s play-by-play, taken down ~3 s to its newest play", "the clock from NCAA.com\'s game feed"', /^the clock from the NBA's play-by-play, taken down ~3 s to its newest play$/.test(w1) && /^the clock from NCAA\.com's game feed$/.test(w3) && /Real's own clock/.test(w2), [w1, w2, w3]);
    const wk = T(() => S.clockWho({ from: 'nbap', pulled: true, down: 3.2, kal: true }), '');
    check('…and with Kalshi\'s clock in the mix, no figure (1.29.2\'s rule)', wk === "the clock from the NBA's play-by-play", wk);
    // the ceiling itself (extPull): the newest sighting of this period, its own number; while the panel's clock runs, less at most PULL_RUN
    const P = L({}), k = 'nba:881', base = Date.parse('2026-12-18T01:00:00Z');
    const pull = (c, sights, now = base, sport = 'nba') => T(() => { P.cur.key = k; P.cur.sport = sport; P.extObs.nbap = sights.map(x => ({ key: k, period: 4, src: 'nbap', ...x })); P.extObs.ncaa = []; return P.extPull({ period: 4, running: true, from: 'real', moved: 0, ...c }, now, k, 4); }, null);
    const run = { left: 105 }, at1 = base - 1000, at5 = base - 5000;
    const p1 = pull(run, [{ left: 100, at: at1 }]), p5 = pull(run, [{ left: 100, at: at5 }]);
    check('a play 1 s ago at 1:40 with the clock running and the panel\'s at 1:45 (running): taken down to 1:39 — the play\'s own number less the second since', p1 && Math.abs(p1.left - 99) < 1e-6 && p1.from === 'nbap' && p1.pulled === true && Math.abs(p1.down - 6) < 1e-6, p1);
    check('…5 s ago: down to 1:38 at most (PULL_RUN — L2\'s own CLK_WAIT_UP, 2 s: what the ceiling may rise by later is a rise the clock shown never shows)', p5 && Math.abs(p5.left - 98) < 1e-6, p5 && p5.left);
    const ps = pull(run, [{ left: 100, at: at5, stop: true }]), ph = pull({ left: 105, running: false }, [{ left: 100, at: at5 }]);
    check('…a play that stopped the clock (a foul): held at its own number, no run', ps && Math.abs(ps.left - 100) < 1e-6, ps && ps.left);
    check('…the panel\'s clock held (a whistle no one has told yet, L2\'s wait): the ceiling held at its own number too — a ceiling run on through a whistle would take the clock under the true one', ph && Math.abs(ph.left - 100) < 1e-6 && ph.running === false, ph);
    const pu = pull({ left: 97 }, [{ left: 100, at: at1 }]), pf = pull({ left: 130 }, [{ left: 100, at: at1 }]), po = pull({ left: 105 }, [{ left: 100, at: at1, period: 3 }]);
    check('…never up: a ceiling over the panel\'s clock does nothing (1:37 stays 1:37)', pu && pu.left === 97 && !pu.pulled, pu);
    check('…never more than PULL_MAX (20 s) down: a play 30 s below Real\'s clock takes it down 20 s and no further', pf && Math.abs(pf.left - 110) < 1e-6 && pf.pulled === true, pf && pf.left);
    // (after L2's review fix, the coordinator's check that the ceiling adds no climbs: with Real read every 36 s in a busy spell, a pull
    //  to a play 17 s under Real's clock was let go when a newer play came more than 20 s under it — the clock shown went back up 17 s)
    const pr = pull({ left: 49.9, running: false }, [{ left: 33, at: base - 9000, stop: true }, { left: 28, at: base - 3000 }]);
    check('…and a newer play further below never lets the pull go: Real at 0:49.9 (held), plays at 0:33 then 0:28 — taken down to 0:29.9, not back up to 0:49.9', pr && Math.abs(pr.left - 29.9) < 1e-6 && pr.pulled === true && pr.from === 'nbap', pr && pr.left);
    check('…only this period\'s sightings', po && po.left === 105 && !po.pulled, po && po.left);
    const pn = pull({ left: 105 }, [{ left: 100, at: base + 2000 }]);
    check('…never a sighting dated after now', pn && pn.left === 105, pn && pn.left);
    const pc = T(() => { P.cur.key = 'soccer:9'; P.cur.sport = 'soccer'; P.extObs.nbap = [{ key: 'soccer:9', period: 2, left: 100, at: at1 }]; return P.extPull({ period: 2, running: true, left: 105 }, base, 'soccer:9', 2); }, null);
    check('…and never a clock that counts up (soccer\'s)', pc && pc.left === 105, pc);
    // through clockNow: Real's store dense; a play-by-play sighting ahead pulls the clock down; neither new source is ever the fusion's reference
    const C = L({}), ck = 'nba:882';
    const r0 = T(() => {
      Object.assign(C.cur, { key: ck, sport: 'nba', watch: { id: 882, sport: 'nba' }, gameId: 882, data: { sport: 'nba', names: { a: ['AWY'], h: ['HOM'] } } });
      const gm = l => ({ id: 882, sport: 'nba', status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: Math.round(l % 60), awayTeamScore: 90, homeTeamScore: 88 });
      for (let s = 0; s <= 20; s++) { const g = gm(300 - s); C.cur.game = g; C.cur.gameAt = base + s * 1000; C.noteObs(g, base + s * 1000, 'store'); }
      const own = C.clockNow(base + 20500);
      C.extSee('nbap', { state: 'in', period: 4, left: 276, brk: false, a: 90, h: 88 }, base + 20000, { flip: false, hist: [], used: 0, ignored: 0, brk: 0 });
      const with1 = C.clockNow(base + 20500);
      return { own, with1 };
    }, null);
    check('clockNow: Real\'s store at 4:40 (every second), the play-by-play\'s newest play at 4:36 — the clock taken down to it (4:35.5), the play-by-play named', r0 && r0.own && r0.with1 && Math.abs(r0.with1.left - 275.5) < 0.01 && r0.with1.from === 'nbap' && r0.own.left > 279, r0 && [r0.own && r0.own.left, r0.with1 && r0.with1.left, r0.with1 && r0.with1.from]);
    check('…and never the fusion\'s reference: no lag of theirs moves Real\'s clock onto their time (refFrom never NCAA.com\'s or the play-by-play\'s)', r0 && r0.with1 && r0.with1.refFrom !== 'nbap' && r0.with1.refFrom !== 'ncaa', r0 && r0.with1 && r0.with1.refFrom);
    // the made-up simulation (tests/_clocksim.js — its parameters invented): the clock shown (clockNow through glideTo, every 0.25 s) over
    // whole games, Real's store sparse (every 10–30 s, 3 s behind) or Real read every 15 s, ESPN 9 s behind; the play-by-play's plays dated
    // at their own moments (0.3–1.5 s after the play), readable 2–6 s later, polled every 3.6 s; NCAA.com's copy as of its last play logged
    // (1–4 s late), made up to 5 s before each read every 5 s
    // — the play-by-play in the 4th (o.period 4: it is read only there), and a 2nd quarter, where it gives nothing
    const SN = ['clockNow', 'clockEst', 'noteObs', 'extSee', 'cur', 'clockObs', 'glideTo', 'settings', 'extLags', 'nbapLate'].filter(has);
    const sum = (sport, real, o) => { const g = { err: 0, shown: 0, n: 0, rises: 0, up: 0, drop: 0, frozen: 0, mins: 0, from: 0 }; for (const seed of [1, 2, 3]) { const r = T(() => scoreShown(load(SN, {}, { file: FILE }), sport, real, seed, o), null); if (!r || typeof r !== 'object') return null; g.err += r.err * r.n; g.shown += r.shown * r.n; g.n += r.n; g.rises += r.rises; g.up += r.up; g.drop = Math.max(g.drop, r.drop); g.frozen += r.frozen; g.mins += r.mins; g.from += (r.from.nbap || 0) + (r.from.ncaa || 0); } g.err /= g.n; g.shown /= g.n; return g; };
    for (const [sport, real, o, nm] of [['nba', 'sparse', { nbap: 1, period: 4 }, "NBA 4th quarter, Real's store sparse, with the play-by-play"], ['nba', 'reads', { nbap: 1, period: 4 }, 'NBA 4th quarter, Real read every 15 s, with the play-by-play'], ['ncaaw', 'sparse', { ncaa: 1 }, "women's college, Real's store sparse, with NCAA.com"]]) {
      const a = sum(sport, real, o.period ? { period: o.period } : {}), b = sum(sport, real, o);
      check(`the simulation, ${nm} (3 games): the clock shown goes back up no more often and by no more than without (L2's rules alone)`, a && b && b.rises <= a.rises && b.up <= a.up + 0.5, a && b && { without: [a.rises, +a.up.toFixed(1)], with: [b.rises, +b.up.toFixed(1)] });
      check('…nearer the truth (the clock shown\'s mean error), its largest one-frame drop no bigger, and the new source took it down for part of the game', a && b && b.shown < a.shown && b.drop <= a.drop + 0.01 && b.from > 0, a && b && { without: [+a.shown.toFixed(2), +a.drop.toFixed(2)], with: [+b.shown.toFixed(2), +b.drop.toFixed(2)], frames: b.from });
    }
    const q0 = sum('nba', 'sparse', {}), q1 = sum('nba', 'sparse', { nbap: 1 });
    check('…a 2nd quarter (Real\'s store sparse): the play-by-play isn\'t read there, so the clock shown is exactly as without it', q0 && q1 && q1.from === 0 && q1.shown === q0.shown && q1.rises === q0.rises && q1.frozen === q0.frozen, q0 && q1 && { without: [q0.shown, q0.rises], with: [q1.shown, q1.rises], frames: q1.from });
    // L2's late spell harness (lateSuite), its busy spells (Real read every 9 s, every 36 s while an update is made — 'reads36'): normal
    // play in the NBA's 4th, and the last 2:30 — the clock shown goes back up no more with the play-by-play than without
    const LN = [...LATE_NAMES, 'extObs', 'nbapLate'].filter(has);
    for (const [kind, mode, n] of [['norm', 'reads36@4', 4], ['late', 'reads36', 4], ['norm', 'sparse@4', 3]]) {
      const a = T(() => lateSuite(load(LN, { settings: { minConf: 60 } }, { file: FILE }), 'nba', kind, mode, n), null), b = T(() => lateSuite(load(LN, { settings: { minConf: 60 } }, { file: FILE }), 'nba', kind, mode.replace(/(@\d)?$/, '+nbap$1'), n), null);
      check(`L2's late-spell harness, the NBA ${kind === 'late' ? 'last 2:30' : '4th quarter'}, Real ${mode.replace('@4', '')} (${n} games): with the play-by-play the clock shown goes back up no more often and by no more`, a && b && typeof a === 'object' && typeof b === 'object' && b.riseN <= a.riseN && b.rise <= a.rise + 0.5, a && b && { alone: [a.riseN, a.rise, a.err], with: [b.riseN, b.rise, b.err] });
    }
    const d0 = sum('nba', 'dense', { period: 4 }), d1 = sum('nba', 'dense', { nbap: 1, period: 4 });
    check('…Real\'s store sending its clock every second: the clock shown never goes up with or without, and its error is the same (±0.02 s)', d0 && d1 && d0.rises === 0 && d1.rises === 0 && Math.abs(d1.shown - d0.shown) <= 0.02, d0 && d1 && [d0.shown, d1.shown, d0.rises, d1.rises]);
  }
  done();
})().catch(e => { check(`the test itself ran — ${e && e.message}`, false); done(); });
