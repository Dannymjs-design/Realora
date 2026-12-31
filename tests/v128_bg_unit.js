// 1.28 — the background reader and the board. "Games starting together": the other games of the sport that start with the one on screen
// (±15 minutes on Real's day list) are read one at a time, before they start only, by one Real tab at a time, after the game on screen;
// learning mode reads a few games about to start (20–75 minutes) on its own so the learner gets more finished games. Both go through the
// same reading steps as run() (readingSteps). The board shows the best picks across a group. Real here is a stand-in (GET only); the day
// list's games are wrapped so that any read of an odds field is caught; the first section uses a slimmed copy of Real's own NBA day list.
// (learning mode's day is this computer's: games 50–90 minutes off are 'today' only if midnight is not in between — late in the evening this
// test failed on every build. As tests/v137_unit.js: run at local noon, a time zone picked from the clock, before the script is loaded.)
{ const h = new Date().getUTCHours(), off = 12 - h; process.env.TZ = off === 0 ? 'Etc/GMT' : `Etc/GMT${off > 0 ? '-' : '+'}${Math.abs(off)}`; }
const { load, check, done } = require('./_script');
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: a test moves it past a cache's life)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { const t0 = realNow(); while (!fn()) { if (realNow() - t0 > ms) return false; await sleep(2); } return true; };
const today = () => new Date().toLocaleDateString('en-CA');
/** The stand-in timers: Real's spacing and the script's short waits run at once; the long waits (8 s and more: the background's kick, its
 *  pause between games, the next tick) never fire — the test calls bgTick itself. (1.28 final) Real's spacing (throttle — a deep reading's
 *  350 ms a read runs ahead of this stand-in clock) and a Claude call's retry wait (sleepFor: 5 s, then 20 s) always run at once, however
 *  long: dropped, the awaited read or reading never settled and the test stopped partway with its later checks never run. */
const quickWait = () => /\b(throttle|sleepFor)\b/.test(new Error().stack || '');
const TIMERS = (fn, ms) => (ms >= 8000 && !quickWait() ? 0 : setTimeout(fn, Math.min(ms, 3)));
const BG_WAIT_MS = 8 * 60000; // (the script's BG_WAIT: how long a background read waits behind the game on screen at most)
const EDGE_KEY = 'rk_' + 'aB3_dE5-gH7'.repeat(4).slice(0, 43);
const ODDS = ['pointSpread', 'overUnder', 'homeMoneyline', 'awayMoneyline', 'drawMoneyline', 'spreadTeamId'];
const oddsRead = [];
/** A day-list game as Real sends it, any read of an odds field recorded (a get, a spread, an entries walk, JSON). */
const watchOdds = g => new Proxy(g, {
  get(t, k, r) { if (ODDS.includes(k)) oddsRead.push(k); return Reflect.get(t, k, r); },
  getOwnPropertyDescriptor(t, k) { if (ODDS.includes(k)) oddsRead.push(k); return Reflect.getOwnPropertyDescriptor(t, k); },
});

// Real's NBA day list for 2026-12-02 (a signed-out crawl, Dec 2026) — each game's own fields kept as Real sends them, odds fields included
// (so that reading one would be caught), the rest of Real's ~90 fields left out.
const CRAWL = [
  {"id":24205,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T00:00:00.000Z","homeTeamId":7,"awayTeamId":20,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T02:34:06.030Z","closedAt":"2026-12-03T02:34:06.030Z","period":4,"pointSpread":"7.5","overUnder":"224.5","homeMoneyline":160,"awayMoneyline":-190,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":20,"key":"DEN","name":"Nuggets"},"homeTeam":{"id":7,"key":"PHI","name":"76ers"}},
  {"id":24204,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T00:00:00.000Z","homeTeamId":14,"awayTeamId":21,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T02:57:16.366Z","closedAt":"2026-12-03T02:57:16.366Z","period":4,"pointSpread":"-4.5","overUnder":"216.5","homeMoneyline":-300,"awayMoneyline":245,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":21,"key":"MEM","name":"Grizzlies"},"homeTeam":{"id":14,"key":"DET","name":"Pistons"}},
  {"id":24206,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T00:30:00.000Z","homeTeamId":9,"awayTeamId":2,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T02:58:41.755Z","closedAt":"2026-12-03T02:58:41.755Z","period":4,"pointSpread":"-12.5","overUnder":"205.5","homeMoneyline":-590,"awayMoneyline":440,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":2,"key":"CHA","name":"Hornets"},"homeTeam":{"id":9,"key":"BOS","name":"Celtics"}},
  {"id":24209,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":23,"awayTeamId":27,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:39:11.639Z","closedAt":"2026-12-03T03:39:11.639Z","period":4,"pointSpread":"8.5","overUnder":"229.5","homeMoneyline":290,"awayMoneyline":-360,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":27,"key":"LAL","name":"Lakers"},"homeTeam":{"id":23,"key":"NOP","name":"Pelicans"}},
  {"id":25095,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":3,"awayTeamId":13,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:43:46.453Z","closedAt":"2026-12-03T03:43:46.453Z","period":4,"pointSpread":"-6.5","overUnder":"229.5","homeMoneyline":-270,"awayMoneyline":220,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":13,"key":"IND","name":"Pacers"},"homeTeam":{"id":3,"key":"ATL","name":"Hawks"}},
  {"id":24208,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":15,"awayTeamId":6,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:27:01.420Z","closedAt":"2026-12-03T03:27:01.420Z","period":4,"pointSpread":"7.5","overUnder":"219.5","homeMoneyline":245,"awayMoneyline":-300,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":6,"key":"NYK","name":"Knicks"},"homeTeam":{"id":15,"key":"MIL","name":"Bucks"}},
  {"id":24210,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":18,"awayTeamId":8,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:42:36.574Z","closedAt":"2026-12-03T03:42:36.574Z","period":4,"pointSpread":"-12.5","overUnder":"223.5","homeMoneyline":-520,"awayMoneyline":400,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":8,"key":"BKN","name":"Nets"},"homeTeam":{"id":18,"key":"OKC","name":"Thunder"}},
  {"id":24207,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":25,"awayTeamId":5,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:41:26.395Z","closedAt":"2026-12-03T03:41:26.395Z","period":4,"pointSpread":"-1.5","overUnder":"220.5","homeMoneyline":-108,"awayMoneyline":-108,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":5,"key":"ORL","name":"Magic"},"homeTeam":{"id":25,"key":"DAL","name":"Mavs"}},
  {"id":25096,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T01:00:00.000Z","homeTeamId":24,"awayTeamId":10,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T03:50:16.692Z","closedAt":"2026-12-03T03:50:16.692Z","period":4,"pointSpread":"-15.5","overUnder":"217.5","homeMoneyline":-720,"awayMoneyline":520,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":10,"key":"TOR","name":"Raptors"},"homeTeam":{"id":24,"key":"SAS","name":"Spurs"}},
  {"id":24211,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T02:00:00.000Z","homeTeamId":29,"awayTeamId":30,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T04:45:36.518Z","closedAt":"2026-12-03T04:45:36.518Z","period":4,"pointSpread":"-9.5","overUnder":"225.5","homeMoneyline":-430,"awayMoneyline":350,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":30,"key":"SAC","name":"Kings"},"homeTeam":{"id":29,"key":"PHX","name":"Suns"}},
  {"id":24212,"sport":"nba","status":"final","day":"2026-12-02","dateTime":"2026-12-03T03:30:00.000Z","homeTeamId":28,"awayTeamId":16,"periodName":"End Q4","isClosed":true,"gameEndDateTime":"2026-12-03T06:11:21.675Z","closedAt":"2026-12-03T06:11:21.675Z","period":4,"pointSpread":"4.5","overUnder":"216.5","homeMoneyline":176,"awayMoneyline":-210,"drawMoneyline":null,"spreadTeamId":null,"awayTeam":{"id":16,"key":"MIN","name":"Wolves"},"homeTeam":{"id":28,"key":"LAC","name":"Clippers"}},
];

// The games of the live tests: 501 is on screen; 502–504 and 508 start with it, 505 ten minutes later, 506 forty minutes later.
const SIDES = { 501: ['IND', 'Pacers', 'CLE', 'Cavaliers'], 502: ['BOS', 'Celtics', 'DAL', 'Mavericks'], 503: ['LAL', 'Lakers', 'NOP', 'Pelicans'], 504: ['NYK', 'Knicks', 'MIL', 'Bucks'],
  505: ['ORL', 'Magic', 'ATL', 'Hawks'], 506: ['TOR', 'Raptors', 'SAS', 'Spurs'], 507: ['MIN', 'Wolves', 'LAC', 'Clippers'], 508: ['PHX', 'Suns', 'SAC', 'Kings'],
  509: ['DEN', 'Nuggets', 'PHI', '76ers'], 510: ['MEM', 'Grizzlies', 'DET', 'Pistons'], 511: ['CHA', 'Hornets', 'MIA', 'Heat'], 512: ['GSW', 'Warriors', 'POR', 'Blazers'],
  601: ['UTA', 'Jazz', 'WAS', 'Wizards'], 602: ['HOU', 'Rockets', 'CHI', 'Bulls'], 603: ['MIN', 'Wolves', 'POR', 'Blazers'], 701: ['BOS', 'Bruins', 'TOR', 'Maple Leafs'], 702: ['NYR', 'Rangers', 'NJD', 'Devils'] };
const START = Math.round((realNow() + 3 * 3600e3) / 60000) * 60000, GK = `bgGroup:nba:${START / 60000}`;
const mkGame = (id, start = START, o = {}, sport = 'nba') => { const [ak, an, hk, hn] = SIDES[id] || ['AWY', 'Away', 'HOM', 'Home'], aid = id * 2, hid = id * 2 + 1;
  return { id, sport, season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(), awayTeamId: aid, homeTeamId: hid,
    awayTeam: { id: aid, key: ak, name: an }, homeTeam: { id: hid, key: hk, name: hn }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, closedAt: null,
    pointSpread: '-4.5', overUnder: '221.5', homeMoneyline: -180, awayMoneyline: 150, drawMoneyline: null, spreadTeamId: null, ...o }; };
const liveOf = g => ({ ...g, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 9, timeRemainingSeconds: 12, awayTeamScore: 6, homeTeamScore: 4 });
const DAY = [501, 502, 503, 504].map(id => mkGame(id)).concat([mkGame(505, START + 10 * 60000), mkGame(506, START + 40 * 60000), mkGame(508)]);
const READ = { summary: 's', winner: { team: 'Home', win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 },
  team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const SAVED = (id, o = {}) => { const [ak, an, hk, hn] = SIDES[id] || ['AWY', 'Away', 'HOM', 'Home'];
  return { at: Date.now() - 600e3, ver: '1.27.1', kind: 'pre', sport: 'nba', label: `${ak} @ ${hk}`, names: { a: [ak, an], h: [hk, hn] }, bar: 60, start: new Date(o.start || START).toISOString(),
    pred: JSON.parse(JSON.stringify(o.pred || READ)), autoUpdates: 0, driftUpdates: 0, ...(o.extra || {}) }; };
const NAMES = ['BGQ', 'cur', 'view', 'run', 'cancelRead', 'wrappedFetch', 'bgTick', 'bgReadOne', 'bgSlate', 'slimSlate', 'bgTogether', 'bgFind', 'bgNextLearn', 'bgGate', 'bgGet', 'bgStop',
  'bgLeaseTake', 'bgLeaseOther', 'bgLeaseFree', 'bgMay', 'bgSports', 'boardHtml', 'boardBlockHtml', 'boardPool', 'boardGames', 'learnModeHtml', 'predHtml', 'settingsHtml', 'diagReport',
  'gradePending', 'onClick', 'TAB_ID', 'diag', 'settings', 'keyPrint', 'spend', '~readsOut', '~curRun', 'loadPreds', 'pickShown', 'recordHtml', 'CANCELLED_TXT',
  'bgWatch', 'mount', 'render', 'onChange', 'setNow', 'saveSettings', 'bgGroupOf', 'setAppHeaders(v) { appHeaders = v; }',
  'stopGathering', 'bgGatheringElsewhere', 'leftGame', 'trayLive', 'fgBusy', 'bumpRun() { runToken++; }', 'setCurRun(v) { curRun = v; }'];
const ALL = []; // every tab, for the GET-only and two-in-flight checks at the end

/** A tab: a stand-in Real (the day list, /light per game — R.games[id], or a function of how often it was read — and {} for the rest; a
 *  path matching R.hold waits for R.release() or its abort) and a stand-in Claude (Edge's POST told apart by its address). */
async function tab(o = {}) {
  const st = o.st || {};
  if (!st.settings) st.settings = { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) };
  Object.assign(st, o.store || {});
  const R = { st, fetched: [], methods: new Set(), claude: [], edge: [], posts: [], aborted: [], flight: 0, maxFlight: 0, maxOut: 0, day: o.day || { nba: DAY }, games: o.games || {}, lightN: {}, hold: o.hold || null, holding: null, release: () => {} };
  const answer = p => {
    if (o.status && o.status(p)) return { status: o.status(p), ok: false, headers: { get: () => null }, json: async () => ({}) }; // (o.status: Real answering a path with an error)
    const m1 = /^\/home\/([a-z]+)\/day\/next$/.exec(p), m2 = /^\/games\/(\d+)\/sport\/([a-z]+)\/light$/.exec(p), m3 = /^\/teams\/(\d+)\/sport\/([a-z]+)$/.exec(p);
    let body = {};
    if (m3) { const t = +m3[1], sd = SIDES[Math.floor(t / 2)]; body = sd ? { team: { id: t, sport: m3[2], key: sd[t % 2 ? 2 : 0], name: sd[t % 2 ? 3 : 1] } } : {}; } // (a team's page: its key and name)
    else if (m1) body = R.day[m1[1]] ? { content: { games: R.day[m1[1]].map(watchOdds) } } : {};
    else if (m2) { const id = +m2[1]; R.lightN[id] = (R.lightN[id] || 0) + 1; const g0 = R.games[id] || DAY.find(g => g.id === id) || Object.values(R.day).flat().find(g => g.id === id) || null, g = typeof g0 === 'function' ? g0(R.lightN[id]) : g0; body = g ? { game: JSON.parse(JSON.stringify(g)) } : {}; }
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
  };
  const f = (url, init = {}) => {
    const u = new URL(url), p = u.pathname;
    skew += 200; // (Real's ~200 ms between reads: the clock moves on with them, as it does in a browser — the script's spacing never runs ahead of it)
    R.fetched.push(p + u.search); R.methods.add(init.method || 'GET');
    if (R.onFetch) R.onFetch(p + u.search, R); // (a test's hook: what happens on the page as this read goes out)
    if (o.fail && o.fail.test(p)) return Promise.reject(new TypeError('Failed to fetch')); // (o.fail: a read that never reaches Real)
    R.flight++; R.maxFlight = Math.max(R.maxFlight, R.flight); R.maxOut = Math.max(R.maxOut, R.S ? R.S.readsOut : 0);
    const gate = R.hold && R.hold.test(p) ? new Promise((res, rej) => { R.holding = p; R.release = () => { R.hold = null; R.holding = null; res(); };
      if (init.signal) init.signal.addEventListener('abort', () => { R.aborted.push(p); R.hold = null; R.holding = null; rej(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })); }); }) : sleep(1);
    return gate.then(() => { R.flight--; return answer(p); }, e => { R.flight--; throw e; });
  };
  R.S = load(NAMES, st, { fetch: f, doc: o.doc, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: TIMERS,
    claude: (body, req) => { R.posts.push({ method: req.method, url: req.url });
      if (/\/api\/realora\/saved$/.test(String(req.url || ''))) return { ok: true }; // (1.84.64: the Saved list's own look at Edge, v240's to check)
      if (/\/api\/realora\/changes$/.test(String(req.url || ''))) return {}; // (1.92.0: which stat changes Edge saw, asked at a page's load: tests/v268_edge_changes_unit.js)
      if (/\/api\/realora\//.test(String(req.url || ''))) { R.edge.push({ body, req }); return { ok: true }; }
      const step1 = /^You are a sharp/.test(body.system); R.claude.push({ body, req, step1 });
      return o.claude ? o.claude(step1, body, R) : READ; } });
  if (!o.signedOut) await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a request: the panel reads with it)
  R.fetched.length = 0; R.methods.clear(); R.maxFlight = 0;
  ALL.push(R);
  return R;
}
/** The game on screen: its pre-game reading saved and shown. */
const onScreen = (R, id, rec) => Object.assign(R.S.cur, { key: `nba:${id}`, gameId: id, sport: 'nba', watch: { id, sport: 'nba' }, game: mkGame(id), gameAt: Date.now(), preds: { pre: rec || null, live: null, half: null, live2: null }, data: rec || null, phase: rec ? 'done' : 'idle', step: '' });
const job = (id, o = {}) => ({ key: `nba:${id}`, sport: 'nba', id, label: `${SIDES[id][0]} @ ${SIDES[id][2]}`, start: START, src: 'together', ...o });
const gamesRead = R => [...new Set(R.fetched.map(p => (/^\/games\/(\d+)\//.exec(p) || [])[1]).filter(Boolean))];
const kinds = R => Object.values(R.S.diag.items).map(x => x.kind);
const click = (S, act) => S.onClick({ target: { closest: () => ({ dataset: { act } }) } });
/** Enough of a DOM for the panel to be drawn (a shadow root with its head, body and card); `body.sets` counts how often it was drawn. */
const mkEl = () => { const el = { _h: '', sets: 0, kids: new Map(), style: {}, scrollTop: 0, value: '',
  get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.sets++; this.kids = new Map(); },
  get textContent() { return this._h.replace(/<[^>]*>/g, ''); }, set textContent(v) { this._h = String(v); this.sets++; },
  addEventListener() {}, appendChild() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDom = () => { const head = mkEl(), body = mkEl(), card = mkEl(), root = mkEl();
  root.querySelector = sel => (sel === '.head' ? head : sel === '.body' ? body : sel === '.card' ? card : null);
  return { body, doc: { hidden: false, createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } } }; };

(async () => {
  // ---- 1. Real's day list slimmed field by field: never an odds field; the groups on Real's own list
  { const S = (await tab()).S;
    oddsRead.length = 0;
    const slim = CRAWL.map(x => S.slimSlate(watchOdds(x), 'nba'));
    check('Real\'s day list (its own NBA list) slimmed field by field: no odds field is ever read (pointSpread, overUnder, the moneylines, spreadTeamId)', oddsRead.length === 0, oddsRead);
    check('…each game keeps its id, start, day, status, closed, period and both sides (id, key, name) — nothing else, no odds value', slim.every(g => Object.keys(g).sort().join() === 'a,day,h,id,isClosed,period,periodName,sport,start,status' && Object.keys(g.a).sort().join() === 'id,key,name')
      && !/Spread|overUnder|Moneyline|spreadTeam|224\.5|-190/.test(JSON.stringify(slim)) && slim[3].a.key === 'LAL' && slim[3].h.name === 'Pelicans' && slim[3].start === Date.parse('2026-12-03T01:00:00.000Z') && slim[3].isClosed === true, slim[3]);
    const s01 = Date.parse('2026-12-03T01:00:00.000Z'), open = slim.map(g => ({ ...g, status: 'scheduled', isClosed: false }));
    const T1 = S.bgTogether(slim, 'nba', 24209, s01, s01 - 3 * 3600e3, () => true);
    check('the games starting with LAL @ NOP on Real\'s list (±15 min): the five others at 8 pm ET — not the 7:30 or the 9 pm games; none to read (all over)', T1.keys.join() === 'nba:24209,nba:25095,nba:24208,nba:24210,nba:24207,nba:25096' && T1.queue.length === 0, T1.keys);
    const T2 = S.bgTogether(open, 'nba', 24209, s01, s01 - 3 * 3600e3, () => true);
    check('…the same list before tip-off: those five queued in Real\'s order, labelled by Real\'s keys, as "together"', T2.queue.map(j => j.label).join() === 'IND @ ATL,NYK @ MIL,BKN @ OKC,ORL @ DAL,TOR @ SAS' && T2.queue.every(j => j.src === 'together' && j.start === s01 && j.sport === 'nba'), T2.queue.map(j => j.label));
    check('…none queued within 8 minutes of the start (never in-game)', S.bgTogether(open, 'nba', 24209, s01, s01 - 5 * 60000, () => true).queue.length === 0);
    const T4 = S.bgTogether(open, 'nba', 24209, s01, s01 - 3 * 3600e3, (sp, id) => id !== 24208);
    check('…a game the background may not read (bgMay: read, on screen, declined) is not queued, but stays on the board', !T4.queue.some(j => j.id === 24208) && T4.keys.includes('nba:24208'), T4.queue.map(j => j.id));
    const many = Array.from({ length: 14 }, (_, i) => ({ ...open[3], id: 9000 + i }));
    const T5 = S.bgTogether(many, 'nba', 9000, s01, s01 - 3 * 3600e3, () => true);
    check('…8 queued at most, 12 in a group at most', T5.queue.length === 8 && T5.keys.length === 12, { q: T5.queue.length, k: T5.keys.length }); }

  // ---- 2. the day list read once per sport and day per 20 minutes (stored slim), never an odds field
  { const R = await tab(), S = R.S, day = '2026-12-03';
    oddsRead.length = 0;
    const g1 = await S.bgSlate('nba', day), g2 = await S.bgSlate('nba', day);
    check('the day list: one GET of Real\'s own list for the sport and day (/home/nba/day/next), then from storage', R.fetched.length === 1 && R.fetched[0] === `/home/nba/day/next?cohort=0&day=${day}` && g1.length === DAY.length && g2.length === DAY.length, R.fetched);
    check('…kept slim under slate:nba:{day} — no odds field read (its line numbers by the main screen alone), none stored', oddsRead.every(k => /^(?:overUnder|pointSpread|spreadTeamId)$/.test(k)) /* (1.81.0: the main screen hears the same list and keeps its three line numbers for itself — hmHear —; the background still reads and stores none, and no price is read by anyone) */ && Array.isArray(R.st[`slate:nba:${day}`].games) && !/Spread|overUnder|Moneyline|spreadTeam/.test(JSON.stringify(R.st[`slate:nba:${day}`])), oddsRead);
    skew += 21 * 60000; await S.bgSlate('nba', day);
    check('…read again once 20 minutes old', R.fetched.length === 2, R.fetched.length); }

  // ---- 3. the group found and read one game at a time, never touching the panel; saved as "together", sent to Edge
  let A;
  { A = await tab({ store: { 'pred:nba:501': SAVED(501), 'pred:nba:508': SAVED(508), edge: { key: EDGE_KEY } } });
    const S = A.S, rec501 = A.st['pred:nba:501'];
    onScreen(A, 501, rec501); S.view.tab = 'team'; S.view.which = 'pre';
    const before = { phase: S.cur.phase, data: S.cur.data, step: S.cur.step, preds: S.cur.preds, tab: S.view.tab, which: S.view.which, board: S.view.board };
    const out = await S.bgTick();
    const G = A.st[GK];
    check('the game on screen read before its start: its group found on the day list — one GET of it — and kept (bgGroup:nba:{start minute})', A.fetched.filter(p => /day\/next/.test(p)).length === 1 && G && G.keys.join() === 'nba:501,nba:502,nba:503,nba:504,nba:508,nba:505' && G.start === START && G.g['nba:502'].label === 'BOS @ DAL', G && G.keys);
    const rec = A.st['pred:nba:502'];
    check('…the first game queued (BOS @ DAL) read and saved as a pre-game reading marked "together" with the group\'s start', !!out && !!rec && rec.kind === 'pre' && rec.auto === 'together' && rec.autoWith === START && out.at === rec.at && rec.label === 'BOS @ DAL', rec && { auto: rec.auto, autoWith: rec.autoWith });
    check('…one game at a time: only that game was read (the rest wait in the queue: 503, 504, 505 — 508 has its reading, 506 starts 40 minutes later)', gamesRead(A).join() === '502' && S.BGQ.queue.map(j => j.id).join() === '503,504,505' && !A.st['pred:nba:503'], { read: gamesRead(A), queue: S.BGQ.queue.map(j => j.id) });
    check('…the panel\'s own state untouched (phase, step, the reading on screen, its readings, the tab)', S.cur.phase === before.phase && S.cur.data === before.data && S.cur.step === before.step && S.cur.preds === before.preds && S.view.tab === before.tab && S.view.which === before.which && S.view.board === before.board, { phase: S.cur.phase });
    const samples = Object.values(S.diag.items).flatMap(x => x.samples);
    check('…its record says saved, the lease is given back; what the problem log notes of it names that game, "read in the background" (never the game on screen), and no failure', A.st.bgRead['nba:502'].st === 'saved' && A.st.bgLease === null
      && samples.length > 0 && samples.every(x => /nba BOS @ DAL \(read in the background\)/.test(x)) && !kinds(A).some(k => /background reading failed|crash/i.test(k)), { rec: A.st.bgRead['nba:502'], samples });
    await sleep(20);
    const e = A.edge[0];
    check('…its summary sent to Edge like any reading: one POST, its own game, no cookies, only the content type and the Edge key', A.edge.length === 1 && e.req.url === 'https://edgehq.up.railway.app/api/realora/readings' && e.req.method === 'POST' && e.body.gameId === '502' && e.body.slot === 'pre' && e.req.anonymous === true
      && Object.keys(e.req.headers).sort().join() === 'content-type,x-realora-key', e && e.body);
    check('…two Claude calls, both to Anthropic', A.claude.length === 2 && A.claude.every(c => /^https:\/\/api\.anthropic\.com\//.test(c.req.url)), A.claude.length);
    const n = A.fetched.length;
    check('a pause between two background games: the next tick reads nothing', (await S.bgTick()) === null && A.fetched.length === n);
    S.BGQ.restUntil = 0;
    await S.bgTick();
    check('…then the next one (LAL @ NOP), without reading the day list again', !!A.st['pred:nba:503'] && A.st['pred:nba:503'].auto === 'together' && A.fetched.slice(n).filter(p => /day\/next/.test(p)).length === 0 && gamesRead(A).join() === '502,503', gamesRead(A));

    // the board on the game on screen's Team picks tab, and in full
    const block = S.boardBlockHtml();
    check('the Team picks tab, under Top picks: the best across the games read so far (4 of 6) and "All 6 games"', /Best across 4 games at/.test(block) && /data-act="board">All 6 games</.test(block) && (block.match(/class="rk"/g) || []).length === 3, block.slice(0, 160));
    check('…with the background\'s progress while games wait, and its Stop', /Reading the others: 3 of 5 done — the next one shortly/.test(block) && /data-act="bgStop"/.test(block), (block.match(/Reading the others[^<]*/) || [''])[0]);
    check('…and in the Team picks tab itself', /Best across 4 games at/.test(S.predHtml()));
    { const off0 = S.cur.offPage; S.cur.offPage = true; const ph = S.predHtml(); S.cur.offPage = off0;
      check('(1.43) …and in the pinned view, off the game page — the board of the last game you opened', /last game you opened/.test(ph) && /Best across 4 games at/.test(ph), (ph.match(/Best across[^<]*/) || [''])[0]); }
    click(S, 'board');
    const full = S.boardHtml();
    check('"All 6 games" opens the board: the best picks across the games, then each game — the ones read with who wins, the rest "waiting"', S.view.board === GK && /Games starting at/.test(full) && /Best picks across the games/.test(full) && /Each game/.test(full) && (full.match(/>waiting</g) || []).length === 2 && /BOS @ DAL/.test(full), S.view.board);
    // Stop while a game is being read: it stops at once, the rest of the queue is dropped, the readings made stay
    S.BGQ.restUntil = 0; A.hold = /^\/games\/504\/sport\/nba\/players$/;
    const p = S.bgTick();
    await until(() => A.holding);
    const c0 = A.claude.length;
    click(S, 'bgStop'); await p;
    check('Stop while NYK @ MIL is read: its read stops at once, nothing of it saved, no Claude call; the queue dropped', A.aborted.includes('/games/504/sport/nba/players') && !A.st['pred:nba:504'] && A.claude.length === c0 && S.BGQ.queue.length === 0 && A.st.bgRead['nba:504'].st === 'skipped' && A.st.bgRead['nba:504'].why === 'stopped', A.st.bgRead['nba:504']);
    check('…the readings made so far stay; the Stop is kept (bgStopped) for the other tabs', !!A.st['pred:nba:502'] && !!A.st['pred:nba:503'] && +A.st.bgStopped[GK] > 0);
    S.BGQ.restUntil = 0; S.BGQ.found.clear(); const n2 = A.fetched.length;
    await S.bgTick();
    check('…a stopped group isn\'t looked up or read again', A.fetched.length === n2, A.fetched.slice(n2));
    const B = await tab({ st: A.st }); onScreen(B, 501, A.st['pred:nba:501']);
    await B.S.bgTick();
    check('…nor by another tab', B.fetched.length === 0, B.fetched);
    click(S, 'closeBoard');
    check('Done closes the board', S.view.board === false); }

  // ---- 4. the game on screen wins: opening a game read in the background stops that reading and reads it in the panel
  { const C = await tab({ store: { 'pred:nba:501': SAVED(501) }, hold: /^\/games\/502\/sport\/nba\/players$/ });
    const S = C.S; onScreen(C, 501, C.st['pred:nba:501']);
    const p = S.bgTick();
    await until(() => C.holding);
    Object.assign(S.cur, { key: 'nba:502', gameId: 502, watch: { id: 502, sport: 'nba' }, game: null, gameAt: 0, preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'idle' });
    await S.run(false); await p;
    const rec = C.st['pred:nba:502'];
    check('run() for the game being read in the background stops that reading ("opened")…', C.aborted.includes('/games/502/sport/nba/players') && C.st.bgRead['nba:502'].st === 'skipped' && C.st.bgRead['nba:502'].why === 'opened', C.st.bgRead['nba:502']);
    check('…and reads it itself: saved as the panel\'s own reading (no "auto"), shown, two Claude calls only', !!rec && rec.auto === undefined && S.cur.phase === 'done' && S.cur.data && S.cur.data.at === rec.at && C.claude.length === 2, { auto: rec && rec.auto, phase: S.cur.phase, calls: C.claude.length }); }

  // ---- 5. a game on screen when its background reading is ready: handed to the panel
  { const H = await tab({ claude: (step1, b, R) => { if (step1) onScreen(R, 503, null); return READ; } });
    await H.S.bgReadOne(job(503));
    check('a background reading of the game now on screen is handed to the panel (shown, done)', !!H.st['pred:nba:503'] && H.S.cur.preds.pre && H.S.cur.preds.pre.at === H.st['pred:nba:503'].at && H.S.cur.phase === 'done', H.S.cur.phase); }

  // ---- 6. a reading of it saved meanwhile (another tab, the panel): the background's isn't saved over it
  { const D = await tab({ store: { edge: { key: EDGE_KEY } }, claude: (step1, b, R) => { if (step1) R.st['pred:nba:502'] = SAVED(502, { extra: { by: 'another tab' } }); return READ; } });
    const out = await D.S.bgReadOne(job(502)); await sleep(20);
    check('a pre-game reading of the game saved while Claude read it: the background\'s is not saved (that one stands), nor sent to Edge', out === null && D.st['pred:nba:502'].by === 'another tab' && D.st['pred:nba:502'].auto === undefined && D.edge.length === 0 && D.st.bgRead['nba:502'].st === 'skipped' && D.st.bgRead['nba:502'].why === 'read', D.st.bgRead['nba:502']); }

  // ---- 7. never in-game: a game that started is skipped before Claude is asked
  { const E = await tab({ games: { 502: n => (n === 1 ? mkGame(502) : liveOf(mkGame(502, Date.now() - 2 * 60000))), 503: liveOf(mkGame(503, Date.now() - 5 * 60000)), 504: mkGame(504, Date.now() + 2 * 60000) }, store: { 'pred:nba:508': SAVED(508) } });
    const S = E.S;
    await S.bgReadOne(job(502));
    check('a game that went live while it was gathered: no Claude call, nothing saved, marked "live"', E.claude.length === 0 && !E.st['pred:nba:502'] && E.st.bgRead['nba:502'].st === 'skipped' && E.st.bgRead['nba:502'].why === 'live', E.st.bgRead['nba:502']);
    let n = E.fetched.length; await S.bgReadOne(job(503));
    check('…one live at the first look (/light): skipped after that one read', E.fetched.length - n === 1 && E.st.bgRead['nba:503'].why === 'live' && E.claude.length === 0, E.fetched.slice(n));
    n = E.fetched.length; await S.bgReadOne(job(504));
    check('…one starting within 3 minutes: skipped after its look ("soon")', E.fetched.length - n === 1 && E.st.bgRead['nba:504'].why === 'soon', E.st.bgRead['nba:504']);
    n = E.fetched.length; await S.bgReadOne(job(508));
    check('…one with a saved reading: skipped ("read"), never read again', E.fetched.length - n === 1 && E.st.bgRead['nba:508'].why === 'read' && E.st['pred:nba:508'].auto === undefined, E.st.bgRead['nba:508']);
    check('…and none of them may be taken up again', ![502, 503, 504, 508].some(id => S.bgMay('nba', id))); }

  // ---- 8. the same steps: a pre-game reading of the same data is the same from the panel and from the background
  { const F = await tab(), G = await tab();
    onScreen(F, 502, null); await F.S.run(true);
    await G.S.bgReadOne(job(502));
    const drop = (k, v) => (/^(at|auto|autoWith|sgp)$/.test(k) ? undefined : v), a = F.st['pred:nba:502'], b = G.st['pred:nba:502']; // (1.32: the combos' draws are seeded by the reading's own time — compared on their own below)
    const ja = JSON.stringify(a, drop), jb = JSON.stringify(b, drop);
    check('the same pre-game reading from the panel (run) and from the background (bgReadOne): one set of steps — the same saved reading but for when and "auto"', !!a && !!b && ja === jb && b.auto === 'together', ja === jb ? 'same' : [ja.slice(0, 400), jb.slice(0, 400)]);
    check('…both made the same-game combos from the same lines (1.32; their draws are seeded by the reading\'s own time)', !!a?.sgp && !!b?.sgp && JSON.stringify(a.sgp.ok) === JSON.stringify(b.sgp.ok) && JSON.stringify(a.sgp.leg) === JSON.stringify(b.sgp.leg), [a?.sgp?.ok, b?.sgp?.ok]);
    check('…the background\'s carries no group start when read on its own', b.autoWith === undefined); }

  // ---- 9. one tab at a time: the lease across two tabs on one store
  { const store = {}, H1 = await tab({ st: store }), H2 = await tab({ st: store, hold: null });
    check('two tabs: the first takes the lease, the second can\'t', H1.S.bgLeaseTake('nba:502', 'x') === true && H2.S.bgLeaseTake('nba:503', 'y') === false && H2.S.bgLeaseOther() === true && H1.S.bgLeaseOther() === false);
    onScreen(H2, 501, null);
    check('…the second tab\'s tick reads nothing while the lease is the first\'s', (await H2.S.bgTick()) === null && H2.fetched.length === 0, H2.fetched);
    store.bgLease.at = Date.now() - 3.5 * 60000;
    check('…a lease not renewed for 3 minutes lapses: the second takes it, the first no longer has it', H2.S.bgLeaseTake('nba:503', 'y') === true && H1.S.bgLeaseTake('nba:502', 'x') === false);
    H1.S.bgLeaseFree();
    check('…a tab gives back only its own lease', store.bgLease && store.bgLease.by === H2.S.TAB_ID);
    H2.S.bgLeaseFree();
    check('…given back', store.bgLease === null);
    // a reading that loses its lease mid-way stops (nothing paid for), and isn't counted as an attempt
    H1.hold = /^\/games\/502\/sport\/nba\/players$/;
    const p = H1.S.bgReadOne(job(502));
    await until(() => H1.holding);
    check('…renewed at each step while a game is read', store.bgLease && store.bgLease.by === H1.S.TAB_ID && store.bgLease.key === 'nba:502', store.bgLease);
    store.bgLease = { by: 'othertab', at: Date.now(), key: 'nba:999', step: 'x' };
    H1.release(); await p;
    check('…another tab holding it: the reading stops at its next step — no Claude call, nothing saved, not counted as tried, the other tab\'s lease left alone', H1.claude.length === 0 && !store['pred:nba:502'] && !(store.bgRead && store.bgRead['nba:502']) && store.bgLease.by === 'othertab' && H1.S.BGQ.run === null, store.bgRead);
    // …and re-checked before Claude's second step
    store.bgLease = null;
    const H3 = await tab({ claude: (step1, b, R) => { if (step1) R.st.bgLease = { by: 'othertab', at: Date.now(), key: 'nba:999', step: 'x' }; return READ; } });
    await H3.S.bgReadOne(job(503));
    check('…the lease lost while Claude read the game: the picks step is never sent, nothing saved', H3.claude.length === 1 && !H3.st['pred:nba:503'], H3.claude.length); }

  // ---- 10. the background waits for the panel and for another tab's reading, and stops without Real's sign-in
  { const store = {}, Y = await tab({ st: store, hold: /^\/games\/501\/sport\/nba\/players$/ }), Z = await tab({ st: store });
    const S = Z.S;
    S.cur.phase = 'busy'; S.setCurRun({ my: -1, key: 'nba:77' }); // (a reading of the game on screen in flight — the phase alone isn't one: section 19)
    let got = false; const p1 = S.bgGet('/games/77/sport/nba/light', {}).then(() => { got = true; });
    await sleep(40);
    check('bgGet yields while this tab reads for the game on screen: nothing asked of Real', !got && Z.fetched.length === 0, Z.fetched);
    S.cur.phase = 'done'; S.setCurRun(null); await p1;
    check('…and reads once it is done', got && Z.fetched.length === 1);
    onScreen(Y, 501, null);
    const pr = Y.S.run(true);
    await until(() => Y.holding);
    check('run() marks that it reads Real (readBusy, this tab\'s)', store.readBusy && store.readBusy.by === Y.S.TAB_ID, store.readBusy);
    got = false; const p2 = S.bgGet('/games/78/sport/nba/light', {}).then(() => { got = true; });
    await sleep(40);
    check('…another tab\'s background read waits while it is fresh', !got && Z.fetched.length === 1);
    Y.release(); await pr; await p2;
    check('…cleared when the reading is done, and the other tab reads', !store.readBusy && got && Z.fetched.length === 2, store.readBusy);
    store.readBusy = { by: 'gone', at: Date.now() - 31000 }; got = false;
    await S.bgGet('/games/79/sport/nba/light', {}).then(() => { got = true; });
    check('…a beacon over 30 s old is no longer waited for', got);
    const N = await tab({ signedOut: true });
    let err = null; await N.S.bgGet('/games/80/sport/nba/light', {}).catch(e => { err = e; });
    check('no sign-in from Real\'s page: a background read stops ("cancelled" — no crash, no wait)', err && err.message === 'cancelled' && N.fetched.length === 0, err && err.message);
    await N.S.bgReadOne(job(502));
    check('…a background reading without a sign-in is no attempt (1.28 review): nothing recorded, the game may be read later', !(N.st.bgRead || {})['nba:502'] && N.S.bgMay('nba', 502) && !kinds(N).some(k => /crash|failed/i.test(k)), (N.st.bgRead || {})['nba:502']);
    N.st.bgRead = { 'nba:502': { st: 'failed', why: 'real', n: 1, src: 'together', at: Date.now(), by: 'x' } };
    await N.S.bgReadOne(job(502));
    check('…and a game Real failed once keeps its count through such a try (its one retry still to come, never a fresh start)', N.st.bgRead['nba:502'].st === 'failed' && N.st.bgRead['nba:502'].n === 1 && N.S.bgMay('nba', 502), N.st.bgRead['nba:502']); }

  // ---- 11. a foreground Cancel never touches the background; the reviews wait while a background reading gathers
  { const FC = await tab({ store: {}, hold: /^\/games\/501\/sport\/nba\/players$/, claude: (step1, b, R) => (R.claude.length === 1 ? { __hold: true } : READ) });
    const S = FC.S;
    const bp = S.bgReadOne(job(502));
    await until(() => FC.claude.length === 1);
    onScreen(FC, 501, null);
    const pr = S.run(true);
    await until(() => FC.holding);
    S.cancelRead(); await pr;
    check('Cancel stops the panel\'s reading, never the background\'s (still reading BOS @ DAL)', S.cur.phase === 'ready' && S.cur.step === S.CANCELLED_TXT && S.BGQ.run && S.BGQ.run.key === 'nba:502' && !S.BGQ.run.ctl.signal.aborted, S.cur.step);
    S.BGQ.run.why = 'stopped'; S.BGQ.run.ctl.abort(); await bp;
    check('…which ends only when it is stopped itself', S.BGQ.run === null && !FC.st['pred:nba:502']);
    const GR = await tab({ settings: { totalsHigh: false, learn: true }, store: { 'pred:nba:700': SAVED(700, { start: Date.now() - 5 * 3600e3, extra: { at: Date.now() - 6 * 3600e3 } }) } });
    GR.S.BGQ.run = { key: 'nba:9', collecting: true, ctl: new AbortController(), step: '' };
    await GR.S.gradePending();
    check('the reviews wait while a background reading gathers (Real\'s reads go to it)', GR.fetched.length === 0 && GR.claude.length === 0, GR.fetched);
    GR.S.BGQ.run = null;
    await GR.S.gradePending();
    check('…and go on once it is done', GR.fetched.some(p => /^\/games\/700\//.test(p)), GR.fetched.slice(0, 3)); }

  // ---- 12. learning mode: the user's sports, games 20–75 minutes off, the fewest graded first, a few a day
  { const now = Date.now(), at = m => now + m * 60000;
    const day = { nba: [mkGame(601, at(10)), mkGame(602, at(50)), mkGame(603, at(90))], nhl: [mkGame(701, at(60), {}, 'nhl'), liveOf(mkGame(702, at(30), {}, 'nhl'))] };
    const base = { 'pred:nba:9002': SAVED(9002), 'pred:nba:9003': SAVED(9003), 'pred:nhl:9001': SAVED(9001), 'learn:nba': { games: 40, calibV: 2 }, 'learn:soccer': { games: 2, calibV: 2 } };
    const L = await tab({ settings: { totalsHigh: false, learn: true }, store: { ...base }, day });
    const S = L.S;
    check('learning mode\'s sports are the user\'s own (saved readings, then a learner record), most read first', S.bgSports().join() === 'nba,nhl,soccer', S.bgSports());
    const j1 = await S.bgNextLearn();
    check('…its game: one starting in 20–75 minutes, not live, of the sport with the fewest graded games (NHL, none graded) — before a sooner NBA game', j1 && j1.key === 'nhl:701' && j1.src === 'learn', j1);
    L.st['learn:nhl'] = { games: 60, calibV: 2 };
    const j2 = await S.bgNextLearn();
    check('…the NBA game 50 minutes off once NBA has fewer graded (never the one 10 or 90 minutes off)', j2 && j2.key === 'nba:602', j2);
    check('…the day lists read once each (soccer\'s too, empty)', L.fetched.filter(p => /day\/next/.test(p)).length === L.fetched.length && new Set(L.fetched).size === L.fetched.length, L.fetched);
    // the gates
    check('gates: all open for both', S.bgGate('together') === '' && S.bgGate('learn') === '');
    L.st.spend = { [today()]: 30 };
    check('…the budget keeps a reserve: learning mode up to 50% of the daily budget, games starting together up to 85%', S.bgGate('learn') === 'budget' && S.bgGate('together') === '', [S.bgGate('learn'), S.bgGate('together')]);
    L.st.spend = { [today()]: 43 };
    check('…over 85%: neither', S.bgGate('together') === 'budget');
    L.st.spend = {};
    L.st.settings = { ...L.st.settings, learnAuto: false };
    check('…learning mode off in ⚙ (another tab\'s change read at once)', S.bgGate('learn') === 'learning mode off' && S.bgGate('together') === '');
    L.st.settings = { ...L.st.settings, learnAuto: true, learn: false };
    check('…Learn off: learning mode off too', S.bgGate('learn') === 'learning mode off');
    L.st.settings = { ...L.st.settings, learn: true, together: false };
    check('…games starting together off', S.bgGate('together') === 'games starting together off' && S.bgGate('learn') === '');
    L.st.settings = { ...L.st.settings, together: true, auto: false };
    check('…automatic readings off: neither', S.bgGate('together') === 'automatic readings off' && S.bgGate('learn') === 'automatic readings off');
    L.st.settings = { ...L.st.settings, auto: true };
    L.st.gradingOffKey = S.keyPrint('sk-ant-test');
    check('…a key Anthropic refused: neither', S.bgGate('learn') === 'key refused');
    L.st.gradingOffKey = '';
    L.st.settings = { ...L.st.settings, apiKey: '' };
    check('…no key: neither', S.bgGate('learn') === 'no key');
    L.st.settings = { ...L.st.settings, apiKey: 'sk-ant-test' };
    const NS = await tab({ signedOut: true });
    check('…no sign-in from Real\'s page: neither', NS.S.bgGate('together') === 'no sign-in');
    // a game read by learning mode
    L.fetched.length = 0;
    const out = await S.bgTick();
    const rec = L.st['pred:nba:602'];
    check('learning mode reads its game on its own: saved as a pre-game reading marked "learn" (no group)', !!out && !!rec && rec.auto === 'learn' && rec.autoWith === undefined && rec.kind === 'pre', rec && rec.auto);
    check('…counted for today (bgLearn) and shown in 📈', L.st.bgLearn.n === 1 && L.st.bgLearn.total === 1 && L.st.bgLearn.day === today() && /Learning mode: 1 game read on its own today \(4 a day at most\), 1 in all/.test(S.learnModeHtml()), S.learnModeHtml());
    L.st.bgLearn = { day: today(), n: 4, total: 9 };
    check('…no more once today\'s count reaches learnPerDay', (await S.bgNextLearn()) === null);
    // the made line
    onScreen(L, 602, rec); S.view.which = 'pre'; S.view.tab = 'team';
    check('the reading says it was read on its own (learning mode)', /Read on its own \(learning mode\)/.test(S.predHtml()), (S.predHtml().match(/Read on its own[^·]*/) || [''])[0]); }

  // ---- 13. the board: the best picks across a group's readings, each in its own reading's words
  { const now = Date.now(), pk = (market, pick, c, o = {}) => ({ market, pick, confidence: c, reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70, ...o });
    const P = (...team_picks) => ({ ...READ, team_picks });
    const store = {
      'pred:nba:501': SAVED(501, { pred: P(pk('Total Points', 'Over 214.5', 72, { team: 'game', counts: 'score' }), pk('Spread', 'CLE -4.5', 64, { team: 'CLE', counts: 'score' }), pk('1st Half Total', 'Over 110.5', 61, { team: 'game', counts: 'score' })) }),
      'pred:nba:502': SAVED(502, { pred: P(pk('Total Points', 'Under 230.5', 89, // (1.51: 89 — a line read at 90%+ is in "Rarely miss", never a top pick nor on the board)
 { team: 'game', counts: 'score' }), pk('DAL Rebounds', 'DAL Over 41.5', 81, { team: 'DAL', counts: 'rebounds' }), pk('Spread', 'DAL -3.5', 77, { team: 'DAL', counts: 'score' })),
        extra: { auto: 'together', autoWith: START } }),
      'pred:nba:503': SAVED(503, { pred: P(pk('Total Points', 'Over 221.5', 76, { team: 'game', counts: 'score' }), pk('Spread', 'NOP +6.5', 70, { team: 'NOP', counts: 'score' })),
        extra: { graded: { picks: [{ ref: 'T1', result: 'win' }, { ref: 'T2', result: 'loss' }] } } }),
      ...Object.fromEntries([508, 509, 510, 511].map((id, i) => [`pred:nba:${id}`, SAVED(id, { pred: P(pk('Total Points', 'Over 215.5', 74 - i, { team: 'game', counts: 'score' }), pk('Spread', `${SIDES[id][2]} -2.5`, 66 - i, { team: SIDES[id][2], counts: 'score' })) })])),
      bgRead: { 'nba:506': { st: 'skipped', why: 'stopped', at: now, by: 'x' } },
    };
    const keys = [501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511].map(id => `nba:${id}`);
    store[GK] = { sport: 'nba', start: START, keys, g: Object.fromEntries(keys.map(k => { const id = +k.split(':')[1]; return [k, { label: `${SIDES[id][0]} @ ${SIDES[id][2]}`, start: id === 505 ? now - 10 * 60000 : START }]; })), at: now };
    const K = await tab({ store });
    const S = K.S;
    onScreen(K, 501, K.st['pred:nba:501']); S.view.tab = 'team'; S.view.which = 'pre';
    S.BGQ.run = { key: 'nba:504', step: 'Reading players\' game logs', ctl: new AbortController(), group: GK };
    const G = { ...K.st[GK], k: GK }, games = S.boardGames(G), pool = S.boardPool(games, 10);
    const per = {}; for (const x of pool) per[x.g.key] = (per[x.g.key] || 0) + 1;
    check('the board\'s pool: each reading\'s top picks, at most 2 a game, sorted by the panel\'s chance, the top 10', pool.length === 10 && Object.values(per).every(n => n <= 2) && pool.every((x, i) => !i || pool[i - 1].c >= x.c) && pool[0].c === 89 && !pool.some(x => x.c === 77), pool.map(x => `${x.g.key}:${x.c}`));
    check('…each game\'s state: being read (here), started before it was read, not read (stopped), waiting', ['reading…', 'not read — it started first', 'not read — stopped', 'waiting'].join() === ['nba:504', 'nba:505', 'nba:506', 'nba:507'].map(k => games.find(g => g.key === k).state).join(), games.map(g => g.state));
    S.view.board = GK;
    const full = S.boardHtml();
    check('…a pick in its own reading\'s words: "DAL Rebounds · Over 41.5" (DAL @ BOS\'s names drop the team the market names — the game on screen\'s wouldn\'t)', /DAL Rebounds<\/span><b>Over 41\.5<\/b>/.test(full) && S.pickShown('DAL Rebounds', 'DAL Over 41.5') === 'DAL Over 41.5', (full.match(/DAL Rebounds<\/span><b>[^<]*/) || [''])[0]);
    check('…coloured by its grade, the number only', /<span class="conf g-b">89%?<\/span>/.test(full) || /class="conf g-b"/.test(full), (full.match(/class="conf g-[a-f]"[^<]*/) || [''])[0]);
    check('…each pick\'s risk fold keyed by its game (two games\' picks never share a fold)', /data-act="risk" data-k="b:nba:502\|/.test(full) && /data-act="risk" data-k="b:nba:503\|/.test(full));
    const r503 = full.split('<div class="row">').filter(x => /LAL @ NOP ·/.test(x));
    check('…once a game is reviewed: won ✓ and lost ✗ from its review', r503.length === 2 && r503.some(x => /res win/.test(x)) && r503.some(x => /res loss/.test(x)), r503.length);
    check('…each game: who wins or its state; the background\'s step and Stop on top', /reading…/.test(full) && /not read — it started first/.test(full) && /Reading the others: [0-9]+ of 10 — NYK @ MIL · Reading players/.test(full) && /data-act="bgStop"/.test(full), (full.match(/Reading the others[^<]*/) || [''])[0]);
    check('…no odds on it', !/moneyline|spread line|odds/i.test(full.replace(/no odds/gi, '')));
    S.view.board = false;
    // the made line of a reading made with the group, and ⚙ / the report
    onScreen(K, 502, K.st['pred:nba:502']); S.view.which = 'pre';
    const when = new Date(START).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    check('a reading made with the group says so: "Read with the 8:00 PM games"', S.predHtml().includes(`Read with the ${when} games`), when);
    S.BGQ.run = null;
    S.view.settings = true; const set = S.settingsHtml(); S.view.settings = false;
    check('⚙: "games starting together", learning mode and its number a day', /data-set="together"/.test(set) && /data-set="learnAuto"/.test(set) && /data-set="learnPerDay"[^>]*value="4"/.test(set), (set.match(/data-set="learnPerDay"[^>]*/) || [''])[0]);
    check('the 🔧 report\'s settings line lists them', /together true, learnAuto true, learnPerDay 4/.test(S.diagReport()), (S.diagReport().match(/together[^\n]*/) || [''])[0]); }

  // ---- 15. (1.28 review) the reading itself: never after the start, the settings as stored now, Real's sign-in only while reading Real,
  //          a failure's count kept, a first look that fails is Real's
  { const st0 = Date.now() + 9 * 60000, g = mkGame(502, st0);
    const A = await tab({ games: { 502: g }, hold: /^\/games\/502\/sport\/nba\/players$/ });
    const p = A.S.bgReadOne(job(502, { start: st0 }));
    await until(() => A.holding);
    skew += 12 * 60000; // (the gathering held up past the start — the panel's reads first, a hidden tab's slow timers — while Real's /light still says before it)
    A.release(); await p;
    check('a gathering that outlasts the time to the start: no Claude call, nothing saved, marked "started" — the clock decides, not only collect\'s first look', A.claude.length === 0 && !A.st['pred:nba:502'] && A.st.bgRead['nba:502'].st === 'skipped' && A.st.bgRead['nba:502'].why === 'started' && A.fetched.filter(x => /\/light$/.test(x)).length === 2, { calls: A.claude.length, rec: A.st.bgRead['nba:502'] });
    const st1 = Date.now() + 5 * 60000, B = await tab({ games: { 503: mkGame(503, st1) }, hold: /^\/games\/503\/sport\/nba\/players$/ });
    const p1 = B.S.bgReadOne(job(503, { start: st1 }));
    await until(() => B.holding); skew += 3 * 60000; B.release(); await p1;
    check('…one within 3 minutes of its start once gathered: no Claude call either ("soon")', B.claude.length === 0 && B.st.bgRead['nba:503'].why === 'soon', B.st.bgRead['nba:503']); }
  { const store = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-opus-5-5', open: true, pinned: true } };
    const A = await tab({ st: store });
    store.settings = { ...store.settings, model: 'claude-haiku-5-5', minConf: 75 }; // (the user, in another tab's ⚙, later)
    await A.S.bgReadOne(job(502));
    check('a tab left in the background reads with the settings as stored now (another tab\'s ⚙): the model sent and the bar saved', A.claude.length === 2 && A.claude.every(c => c.body.model === 'claude-haiku-5-5') && store['pred:nba:502'].bar === 75, { models: [...new Set(A.claude.map(c => c.body.model))], bar: store['pred:nba:502'] && store['pred:nba:502'].bar }); }
  { const dry = await tab(); await dry.S.bgReadOne(job(502)); const last = dry.fetched[dry.fetched.length - 1];
    const A = await tab(); A.onFetch = (pth, R) => { if (pth === last) R.S.setAppHeaders(null); }; // (Real's borrowed sign-in lapses as the gathering's last read goes out)
    await A.S.bgReadOne(job(502));
    check('Real\'s sign-in lapsing once the game is gathered: the Claude steps go on (they read nothing from Real), the reading is saved', A.claude.length === 2 && !!A.st['pred:nba:502'] && A.st.bgRead['nba:502'].st === 'saved', { last, calls: A.claude.length, rec: A.st.bgRead['nba:502'] }); }
  { const store = { bgRead: { 'nba:502': { st: 'failed', why: 'real', n: 1, src: 'together', at: Date.now(), by: 'x' } } }, A = await tab({ st: store, hold: /^\/games\/502\/sport\/nba\/players$/ });
    const p = A.S.bgReadOne(job(502));
    await until(() => A.holding);
    store.bgLease = { by: 'othertab', at: Date.now(), key: 'nba:999', step: 'x' };
    A.release(); await p;
    check('a retry another tab\'s lease stops (no attempt) puts the game\'s record back as it was: Real\'s one failure still counted', store.bgRead?.['nba:502']?.st === 'failed' && store.bgRead['nba:502'].n === 1 && A.claude.length === 0, store.bgRead?.['nba:502']);
    store.bgLease = null;
    const E = await tab({ fail: /^\/games\/503\/sport\/nba\/light$/ });
    await E.S.bgReadOne(job(503));
    check('a first look (/light) that never reaches Real is Real\'s failure: tried once more later', E.st.bgRead['nba:503'].st === 'failed' && E.st.bgRead['nba:503'].why === 'real' && E.S.bgMay('nba', 503), E.st.bgRead['nba:503']); }

  // ---- 16. (1.28 review) a Claude that keeps failing: the reader backs off in every tab, learning mode's day counts what it sent
  { const now = Date.now(), at = m => now + m * 60000, games = Array.from({ length: 8 }, (_, i) => mkGame(801 + i, at(30 + i * 4)));
    SIDES[801] = SIDES[802] = SIDES[803] = SIDES[804] = SIDES[805] = SIDES[806] = SIDES[807] = SIDES[808] = ['AAA', 'Aaa', 'BBB', 'Bbb'];
    const L = await tab({ settings: { totalsHigh: false, learn: true, learnPerDay: 2 }, store: { 'pred:nba:9002': SAVED(9002) }, day: { nba: games }, claude: () => ({ __status: 529, __message: 'Overloaded' }) });
    for (let i = 0; i < 4; i++) { skew += 20000; L.S.BGQ.restUntil = 0; await L.S.bgTick(); } // (four ticks over 80 s)
    const g1 = gamesRead(L);
    check('Claude failing (529): one game gathered and sent (asked three times: again after 5 s and 20 s, as every pre-game reading is), then the reader backs off (3 minutes) — not the next game a tick later', g1.length === 1 && L.claude.length === 3 && L.st.bgBackoff && L.st.bgBackoff.n === 1 && L.st.bgRead?.[`nba:${g1[0]}`]?.why === 'claude', { games: g1, calls: L.claude.length, backoff: L.st.bgBackoff });
    const n0 = L.fetched.length; skew += 60000; L.S.BGQ.restUntil = 0; await L.S.bgTick();
    check('…nothing asked of Real while it backs off (not even a day list)', L.fetched.length === n0, L.fetched.slice(n0));
    const T2 = await tab({ st: L.st }); onScreen(T2, 501, SAVED(501)); T2.S.BGQ.queue.push(job(503, { group: GK, groupStart: START }));
    check('…in every tab, for games starting together too', (await T2.S.bgTick()) === null && T2.fetched.length === 0 && T2.S.BGQ.queue.length === 1, T2.fetched);
    skew += 2 * 60000; L.S.BGQ.restUntil = 0; await L.S.bgTick();
    check('…then the next game, and a longer wait after a second failure (10 minutes)', gamesRead(L).length === 2 && L.st.bgBackoff?.n === 2 && L.st.bgBackoff.until - Date.now() > 9 * 60000, { games: gamesRead(L), backoff: L.st.bgBackoff });
    L.st.bgBackoff = null;
    check('…learning mode\'s day counts every game it took to Claude, read or not: none after learnPerDay (2) failed', L.st.bgLearn?.t === 2 && L.st.bgLearn.n === 0 && (await L.S.bgNextLearn()) === null, L.st.bgLearn);
    const OK = await tab({ st: L.st, claude: () => READ });
    L.st.bgBackoff = { n: 3, until: Date.now() - 1 };
    await OK.S.bgReadOne(job(504));
    check('…a reading saved starts the waits over', !!L.st['pred:nba:504'] && L.st.bgBackoff === null, L.st.bgBackoff); }

  // ---- 17. (1.28 review) Real gently: a failed day list kept 20 minutes; the pause between two games holds across the tabs; the reviews
  //          wait for another tab's gathering
  { const R = await tab({ status: p => (/day\/next/.test(p) ? 500 : 0) }), day = '2026-12-05';
    await R.S.bgSlate('nba', day); skew += 6 * 60000; await R.S.bgSlate('nba', day);
    check('a day list Real failed: not read again for 20 minutes (one GET of it)', R.fetched.filter(p => /day\/next/.test(p)).length === 1, R.fetched);
    skew += 15 * 60000; await R.S.bgSlate('nba', day);
    check('…read again after them', R.fetched.filter(p => /day\/next/.test(p)).length === 2, R.fetched.length); }
  { const store = {}, A = await tab({ st: store }), B = await tab({ st: store });
    onScreen(B, 501, SAVED(501)); B.S.BGQ.queue.push(job(503, { group: GK, groupStart: START }));
    await A.S.bgReadOne(job(502));
    check('a background game done in one tab: the pause before the next holds in the others (no read there)', !!store['pred:nba:502'] && (await B.S.bgTick()) === null && B.fetched.length === 0 && store.bgRest && store.bgRest.by === A.S.TAB_ID, { rest: store.bgRest, reads: B.fetched });
    skew += 16000; await B.S.bgTick();
    check('…then the next', !!store['pred:nba:503'], gamesRead(B)); }
  { const store = {}, A = await tab({ st: store, settings: { totalsHigh: false, learn: true }, hold: /^\/games\/502\/sport\/nba\/players$/ }), B = await tab({ st: store, settings: { totalsHigh: false, learn: true } });
    store['pred:nba:700'] = SAVED(700, { start: Date.now() - 5 * 3600e3, extra: { at: Date.now() - 6 * 3600e3 } });
    const p = A.S.bgReadOne(job(502));
    await until(() => A.holding);
    await B.S.gradePending();
    check('the reviews of another tab wait while this tab\'s background reading gathers (its lease says so)', store.bgLease?.c === 1 && B.fetched.length === 0 && B.claude.length === 0, B.fetched.slice(0, 3));
    A.release(); await p;
    await B.S.gradePending();
    check('…and go on once it is done', B.fetched.some(x => /^\/games\/700\//.test(x)), B.fetched.slice(0, 3)); }

  // ---- 18. (1.28 review) the board: absolute links, an honest progress line, Stop's games, a group of its own start, 8 a group, drawn
  //          again in the tab that isn't reading, the settings an old tab can't take back
  { const K = await tab({ store: { 'pred:nba:501': SAVED(501), 'pred:nba:502': SAVED(502), paths: { '/AbCdEf1234': { id: 502, sport: 'nba' } } } });
    const S = K.S; K.st[GK] = { sport: 'nba', start: START, keys: ['nba:501', 'nba:502', 'nba:503', 'nba:504'], g: {}, at: Date.now() };
    onScreen(K, 501, K.st['pred:nba:501']); S.view.board = GK;
    const full = S.boardHtml();
    check('a game\'s label links to its page on Real\'s own site (absolute: Real\'s pages carry a <base> to realsports.io)', /<a class="lnk" href="https:\/\/www\.realapp\.com\/AbCdEf1234">BOS @ DAL<\/a>/.test(full), (full.match(/<a class="lnk"[^>]*>/) || [''])[0]);
    S.view.board = false; S.view.tab = 'team'; S.view.which = 'pre';
    S.BGQ.queue = [job(503, { group: GK, groupStart: START, start: START }), job(504, { group: GK, groupStart: START, start: START })];
    check('while games wait: the progress line and Stop', /Reading the others: 1 of 3 done — the next one shortly/.test(S.boardBlockHtml()), (S.boardBlockHtml().match(/Reading the others[^<]*/) || [''])[0]);
    K.st.spend = { [today()]: 45 };
    check('…the budget past 85%: no "next one shortly", no Stop', !/Reading the others|bgStop/.test(S.boardBlockHtml()), (S.boardBlockHtml().match(/Reading the others[^<]*/) || [''])[0]);
    await S.bgTick();
    check('…and the queue goes at the next tick', S.BGQ.queue.length === 0);
    K.st.spend = {};
    S.BGQ.queue = [job(503, { group: GK, groupStart: START, start: Date.now() + 5 * 60000 })];
    check('…a queued game too close to its start now doesn\'t count as waiting', !/Reading the others/.test(S.boardBlockHtml()));
    S.BGQ.queue = [job(503, { group: GK, groupStart: START, start: START })];
    K.st.settings = { ...K.st.settings, auto: false };
    check('…automatic readings turned off (another tab\'s ⚙): no progress line, the queue goes', !/Reading the others/.test(S.boardBlockHtml()) && ((await S.bgTick()), S.BGQ.queue.length === 0));
    K.st.settings = { ...K.st.settings, auto: true };
    S.BGQ.queue = [job(503, { group: GK, groupStart: START, start: START }), job(504, { group: GK, groupStart: START, start: START })];
    click(S, 'bgStop');
    const st1 = S.boardGames({ ...K.st[GK], k: GK }).map(g => g.state).join('|');
    skew += 4 * 3600e3;
    const st2 = S.boardGames({ ...K.st[GK], k: GK }).map(g => g.state).join('|');
    check('after Stop the games dropped say so — "not read — stopped", never "waiting", nor "started first" once their start has passed', st1 === '||not read — stopped|not read — stopped' && st2 === st1, [st1, st2]);
    skew -= 4 * 3600e3; }
  { const t0 = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, M = 60000, d = '2026-12-06';
    const sl = (id, at2) => ({ id, sport: 'nba', start: at2, day: d, status: 'scheduled', isClosed: false, period: 0, periodName: null, a: { id: id * 2, key: 'A' + id, name: 'Away' }, h: { id: id * 2 + 1, key: 'H' + id, name: 'Home' } });
    const list = [sl(901, t0), sl(902, t0 + 15 * M), sl(903, t0 + 30 * M), sl(904, t0 + 45 * M)];
    const C = await tab({ store: { [`slate:nba:${d}`]: { at: Date.now(), games: list } } }), S = C.S;
    const open = id => { const x = list.find(y => y.id === id), gm = { ...mkGame(id, x.start), day: d }, rec = C.st[`pred:nba:${id}`] || SAVED(id, { start: x.start }); C.st[`pred:nba:${id}`] = rec; onScreen(C, id, rec); C.S.cur.game = gm; };
    open(901); await S.bgFind();
    const gA = `bgGroup:nba:${t0 / M}`, gB = `bgGroup:nba:${(t0 + 15 * M) / M}`;
    for (const j of S.BGQ.queue) C.st[`pred:nba:${j.id}`] = SAVED(j.id, { start: j.start, extra: { auto: 'together', autoWith: j.groupStart } });
    S.BGQ.queue = [];
    open(902); await S.bgFind();
    check('opening a game read with the 8:00 games (it starts at 8:15) makes its own group, at its own start — the 8:00 group isn\'t grown with the 8:30 game', C.st[gA]?.keys.join() === 'nba:901,nba:902' && C.st[gB] && C.st[gB].start === t0 + 15 * M && C.st[gB].keys.includes('nba:903') && S.BGQ.queue.map(j => `${j.id}:${j.groupStart === t0 + 15 * M}`).join() === '903:true', { A: C.st[gA]?.keys, B: C.st[gB] && C.st[gB].keys, q: S.BGQ.queue.map(j => j.id) });
    check('…and its board is its own group', S.bgGroupOf('nba:902') && S.bgGroupOf('nba:902').k === gB, S.bgGroupOf('nba:902') && S.bgGroupOf('nba:902').k); }
  { const t0 = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, d = '2026-12-07', gk = `bgGroup:ncaam:${t0 / 60000}`;
    const list = Array.from({ length: 31 }, (_, i) => ({ id: 100 + i, sport: 'ncaam', start: t0, day: d, status: 'scheduled', isClosed: false, period: 0, periodName: null, a: { id: 1, key: 'A' + i, name: 'A' }, h: { id: 2, key: 'H' + i, name: 'H' } }));
    const C = await tab({ store: { [`slate:ncaam:${d}`]: { at: Date.now(), games: list } } }), S = C.S;
    const pre = { ...SAVED(501, { start: t0 }), sport: 'ncaam', label: 'S1 @ S2' }; C.st['pred:ncaam:100'] = pre;
    Object.assign(S.cur, { key: 'ncaam:100', gameId: 100, sport: 'ncaam', watch: { id: 100, sport: 'ncaam' }, game: { ...mkGame(100, t0), sport: 'ncaam', day: d }, preds: { pre, live: null, half: null, live2: null }, data: pre, phase: 'done', offPage: false });
    const read = [];
    for (let pass = 0; pass < 3; pass++) {
      S.BGQ.found.clear(); await S.bgFind();
      for (const j of S.BGQ.queue) { read.push(j.key); C.st[`pred:ncaam:${j.id}`] = { ...pre, label: j.label }; const m = C.st.bgRead || {}; m[j.key] = { st: 'saved', src: 'together', group: j.group, at: Date.now(), by: S.TAB_ID, n: 0 }; C.st.bgRead = m; } // (as bgReadOne marks what it read for the group)
      S.BGQ.queue = [];
    }
    check('many games at one start: 8 read for the group in all, however often it is looked at again — every one of them on its board', read.length === 8 && read.every(k => C.st[gk]?.keys.includes(k)) && C.st[gk].keys.length <= 16, { read: read.length, keys: C.st[gk]?.keys.length, missing: read.filter(k => !C.st[gk]?.keys.includes(k)) }); }
  { const store = { 'pred:nba:501': SAVED(501), [GK]: { sport: 'nba', start: START, keys: ['nba:501', 'nba:502', 'nba:503'], g: {}, at: Date.now() } }, { body, doc } = stubDom();
    const A = await tab({ st: store }), B = await tab({ st: store, doc });
    onScreen(B, 501, store['pred:nba:501']); B.S.mount(); B.S.view.open = true; B.S.view.tab = 'team'; B.S.view.which = 'pre'; B.S.render();
    store.bgLease = { by: A.S.TAB_ID, at: Date.now(), key: 'nba:502', step: 'Reading the box scores', c: 1 };
    const w0 = B.S.bgWatch(), s0 = body.sets;
    store.bgLease = { ...store.bgLease, step: 'Claude is reading the game (no odds)', at: Date.now() };
    const w1 = B.S.bgWatch(), s1 = body.sets, w2 = B.S.bgWatch();
    store['pred:nba:502'] = SAVED(502); store.bgLease = null;
    const w3 = B.S.bgWatch();
    check('the board in a tab that isn\'t reading is drawn again when another tab\'s reading moves on or is saved (looked at every 5 s), never when nothing changed', !w0 && w1 && s1 > s0 && !w2 && w3 && /BOS @ DAL/.test(body.innerHTML), { w0, w1, w2, w3, draws: [s0, s1, body.sets] }); }
  { const store = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true } }, N = await tab({ st: store });
    N.S.onChange({ target: { dataset: { set: 'learnAuto' }, type: 'checkbox', checked: false } });
    N.S.onChange({ target: { dataset: { set: 'together' }, type: 'checkbox', checked: false } });
    const { together, learnAuto, learnPerDay, ...old } = store.settings; store.settings = old; // (a tab still on 1.27 writes its whole copy, which never had them, when its panel is collapsed)
    const N2 = await tab({ st: store });
    check('a tab still on 1.27 writing its settings back never turns learning mode or "games starting together" on again (kept apart in settingsNew)', N.S.setNow('together') === false && N.S.setNow('learnAuto') === false && N.S.bgGate('learn', { sign: false }) === 'learning mode off' && N.S.bgGate('together', { sign: false }) === 'games starting together off' && N2.S.settings.together === false && N2.S.settings.learnAuto === false && N2.S.settings.learnPerDay === 4, { stored: store.settings, mirror: store.settingsNew }); }

  // ---- 19. (1.28 review, round 2) the background never waits for good — a page left while its reading gathered leaves the panel idle
  //          and the background reads on; the game on screen waiting for Real's sign-in, or reading longer than BG_WAIT, ends the wait (no
  //          attempt, the lease back) — and the board says "waiting" only while a reader holds the game
  { const store = {}, A = await tab({ st: store, store: { 'pred:nba:501': SAVED(501) }, games: { 510: mkGame(510) } }), S = A.S;
    S.settings.pinned = false; store.settings.pinned = false;
    onScreen(A, 501, store['pred:nba:501']);
    let opened = false;
    A.onFetch = (pth, R) => {
      if (!opened && /^\/games\/502\/sport\/nba\/players/.test(pth)) { // (the background gathers BOS @ DAL: the user opens MEM @ DET now)
        opened = true;
        Object.assign(S.cur, { key: 'nba:510', gameId: 510, watch: { id: 510, sport: 'nba' }, game: null, gameAt: 0, preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'idle' });
        R.hold = /^\/games\/510\/sport\/nba\/players$/;
        S.run(false);
      }
    };
    const p = S.bgTick();
    await until(() => A.holding && /510/.test(A.holding));
    const busy0 = S.cur.phase, bg0 = S.BGQ.run && S.BGQ.run.key;
    S.leftGame(); // (what the address watcher does on Real's home page, the panel unpinned)
    await until(() => !S.BGQ.run, 6000);
    const B = await tab({ st: store });
    const tray = S.trayLive().map(r => r.key);
    check('a page left while its reading gathered (the panel unpinned): the panel isn\'t left "busy", and the background reading that waited behind it carries on — saved, its lease given back', busy0 === 'busy' && bg0 === 'nba:502' && S.cur.phase === 'idle' && !S.BGQ.run && !!store['pred:nba:502'] && store['pred:nba:502'].auto === 'together' && !store.bgLease,
      { busy0, bg0, phase: S.cur.phase, run: S.BGQ.run && S.BGQ.run.key, saved: !!store['pred:nba:502'], lease: store.bgLease });
    check('(1.30) …the reading of the page left carries on off screen — the tray lists it, and the background never waited on it', tray.join() === 'nba:510' && !S.fgBusy(), { tray });
    const r510 = S.trayLive()[0]; if (r510) S.cancelRead(r510);
    check('(1.30) …the tray\'s Cancel stops it: its read in flight aborted, out of the tray, nothing saved', A.aborted.some(p => /\/games\/510\/sport\/nba\/players$/.test(p)) && !S.trayLive().length && !store['pred:nba:510'], { aborted: A.aborted, tray: S.trayLive().map(r => r.key) });
    check('…so another tab\'s reviews don\'t wait on it, and that tab may read in the background', !B.S.bgGatheringElsewhere() && B.S.bgLeaseTake('nba:999', 'x') === true && (B.S.bgLeaseFree(), !store.bgLease));
    if (S.BGQ.run) S.BGQ.run.ctl.abort();
    await Promise.race([p, sleep(500)]); }
  { const A = await tab({ store: { 'pred:nba:501': SAVED(501) } }), S = A.S;
    onScreen(A, 501, A.st['pred:nba:501']); S.cur.phase = 'busy'; // (a phase left 'busy' by a path that ended without saying so — no reading in flight)
    const out = await S.bgTick();
    check('a phase left "busy" with no reading of the game on screen in flight doesn\'t hold the background back', !!out && !!A.st['pred:nba:502'] && !S.curRun, { out: !!out, curRun: S.curRun }); }
  for (const how of ['sign', 'long']) {
    const A = await tab({ store: { 'pred:nba:501': SAVED(501) }, hold: /^\/games\/502\/sport\/nba\/players$/ }), S = A.S;
    onScreen(A, 501, A.st['pred:nba:501']);
    const p = S.bgTick();
    await until(() => A.holding);
    S.cur.phase = 'busy'; S.setCurRun({ my: -1, key: 'nba:501' }); // (the game on screen: a reading of it in flight — waiting for Real's sign-in, or one that goes on and on)
    if (how === 'sign') S.cur.waitSign = true;
    A.release();
    await sleep(60); const n0 = A.fetched.length; await sleep(60);
    const waiting = !!S.BGQ.run && A.fetched.length === n0 && A.st.bgLease && A.st.bgLease.c === 1; // (the background waits behind it, its lease held, reading Real)
    if (how === 'sign') S.setAppHeaders(null); else skew += BG_WAIT_MS + 60000;
    await until(() => !S.BGQ.run, 3000);
    await Promise.race([p, sleep(500)]);
    check(how === 'sign' ? 'the game on screen waiting for Real\'s sign-in: the background reading waiting behind it stops at once — no attempt (no record), its lease given back, nothing sent to Claude'
      : '…a reading of the game on screen that goes on and on: the background waits 8 minutes at most (BG_WAIT), then stops — no attempt, its lease given back',
    waiting && !S.BGQ.run && !A.st.bgLease && !(A.st.bgRead || {})['nba:502'] && !A.st['pred:nba:502'] && A.claude.length === 0, { waiting, run: S.BGQ.run && S.BGQ.run.key, lease: A.st.bgLease, rec: (A.st.bgRead || {})['nba:502'], claude: A.claude.length });
    if (S.BGQ.run) S.BGQ.run.ctl.abort();
    S.setCurRun(null); S.cur.phase = 'done'; S.cur.waitSign = false;
  }
  { const A = await tab({ store: { 'pred:nba:501': SAVED(501) } }), S = A.S;
    onScreen(A, 501, A.st['pred:nba:501']); S.view.tab = 'team';
    await S.bgTick(); // (BOS @ DAL read; LAL @ NOP, NYK @ MIL, PHX @ SAC and ORL @ ATL wait in this tab's queue)
    const G = { ...A.st[GK], k: GK }, states = () => S.boardGames(G).filter(g => !g.rec).map(g => g.state);
    const s0 = states();
    A.st.settings = { ...A.st.settings, together: false }; S.BGQ.restUntil = 0; await S.bgTick();
    const s1 = states();
    S.view.board = GK; const full = S.boardHtml(); S.view.board = false;
    check('"games starting together" turned off (⚙, here or in another tab): the queue goes and the board says why its games won\'t be read — never "waiting"', s0.length === 4 && s0.every(x => x === 'waiting') && S.BGQ.queue.length === 0
      && s1.length === 4 && s1.every(x => x === 'not read — turned off in ⚙') && !/>waiting</.test(full) && (full.match(/not read — turned off in ⚙/g) || []).length === 4, { s0, s1 });
    A.st.settings = { ...A.st.settings, together: true };
    const s2 = states();
    A.st.spend = { [today()]: 45 };
    const s3 = states();
    A.st.spend = {}; A.st.settings = { ...A.st.settings, auto: false };
    const s4 = states();
    A.st.settings = { ...A.st.settings, auto: true }; A.st.settings = { ...A.st.settings, apiKey: '' };
    const s5 = states();
    A.st.settings = { ...A.st.settings, apiKey: 'sk-ant-test' };
    check('…on again: "waiting" (this tab looks at its group again at its next tick); the budget past 85%, automatic readings off, no key: "not read" and why', s2.every(x => x === 'waiting') && s3.every(x => x === 'not read — most of today\'s budget is spent')
      && s4.every(x => x === 'not read — automatic readings are off') && s5.every(x => x === 'not read — no API key in ⚙'), { s2, s3: s3[0], s4: s4[0], s5: s5[0] }); }
  { const store = { 'pred:nba:501': SAVED(501) }, A = await tab({ st: store }), S = A.S;
    onScreen(A, 501, store['pred:nba:501']);
    await S.bgTick(); // (A reads BOS @ DAL and holds the rest in its queue — bgQueued says so to the other tabs)
    const { body, doc } = stubDom(), B = await tab({ st: store, doc });
    Object.assign(B.S.cur, { key: 'nba:501', gameId: 501, sport: 'nba', watch: { id: 501, sport: 'nba' }, game: liveOf(mkGame(501)), gameAt: Date.now(), preds: { pre: store['pred:nba:501'], live: null, half: null, live2: null }, data: store['pred:nba:501'], phase: 'done', step: '' });
    B.S.mount(); B.S.view.open = true; B.S.view.board = GK; B.S.render(); // (B: the same game, started — its own look at the group queues nothing)
    const G = { ...store[GK], k: GK }, st = T => T.S.boardGames(G).filter(g => !g.rec).map(g => g.state);
    const q = store.bgQueued && store.bgQueued[S.TAB_ID], w0 = B.S.bgWatch(), b0 = st(B);
    skew += 4 * 60000; // (A closed: its queue's mark not renewed for 4 minutes)
    const w1 = B.S.bgWatch(), b1 = st(B);
    check('another tab\'s queue: "waiting" while that tab holds it (bgQueued, renewed each minute); once that tab is gone (3 minutes without a word) "not read" — and the board there is drawn again', !!q && q.keys.join() === 'nba:503,nba:504,nba:508,nba:505'
      && b0.length === 4 && b0.every(x => x === 'waiting') && b1.every(x => x === 'not read') && !w0 && w1 && !/>waiting</.test(body.innerHTML), { q, b0, b1, w0, w1 });
    const C = await tab({ st: store }); onScreen(C, 501, store['pred:nba:501']);
    const c0 = st(C), G2 = { ...G, g: { ...G.g, 'nba:505': { label: 'ORL @ ATL', start: Date.now() + 5 * 60000 } } }, c1 = C.S.boardGames(G2).find(g => g.key === 'nba:505').state;
    check('…a tab with the group\'s own game on screen before its start (a reload: no queue yet): "waiting" — its next look at the group queues them; one now too close to its start: "not read — it started first"', c0.length === 4 && c0.every(x => x === 'waiting') && c1 === 'not read — it started first', { c0, c1 });
  }

  // ---- 14. Real is read-only and gently: GET only, never more than two reads in flight; Claude and Edge get POSTs, nothing else
  const methods = new Set(ALL.flatMap(R => [...R.methods])), posts = ALL.flatMap(R => R.posts);
  check('only GETs went to Real, from every tab', [...methods].every(m => m === 'GET'), [...methods]);
  check('…never more than two of Real\'s reads in flight (READ_MAX), background and panel alike', ALL.every(R => R.maxOut <= 2 && R.maxFlight <= 2), ALL.map(R => [R.maxOut, R.maxFlight]));
  check('…POSTs only to Anthropic and the Edge address', posts.every(p => p.method === 'POST' && /^https:\/\/(api\.anthropic\.com|edgehq\.up\.railway\.app)\//.test(p.url)), [...new Set(posts.map(p => p.url))]);
  check('no odds field of a day list was ever read, but its three line numbers by the main screen (1.81.0)', !oddsRead.some(k => !/^(?:overUnder|pointSpread|spreadTeamId)$/.test(k)), oddsRead);
  done();
})().catch(e => { console.error(e); process.exitCode = 1; });
