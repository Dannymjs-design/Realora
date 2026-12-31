// 1.29.2 — Kalshi's live game data as one more outside clock (the user: "a more low-latency time it can pull from? looks like whatever
// kalshi uses it updates faster visually … this will help with the live projection jumps and pauses"). Opt-in (⚙ "Kalshi's live game
// clock", off by default): Kalshi's Developer Agreement allows its API only to help a member's own trading on Kalshi (§3), no caching,
// storing or sharing except for that (§3.1), no monitoring or benchmarking (§3.5). This test runs on MADE-UP answers in the shape of
// Kalshi's public API (tests/_kalshi_fixtures.json — no Kalshi answer is kept in the project: a few leagues' milestone lists and one
// invented NCAA women's game polled every ~2 s, every id, title, time, clock, score and text made up; keys the panel never reads — tickers,
// prices, last_play — carry fake values for the field firewall; plus 429 / 403 / 404 / delayed / price-field answers):
//  - off by default: not one Kalshi request in 10 minutes of a live NBA game, and the clock exactly 1.29.1's (git show) — off, on but
//    silent, and off with sightings in memory;
//  - the two addresses only (KALSHI_URL), checked before every request; the request itself exactly 1.29's outside-clock GET;
//  - only KALSHI_FIELDS ever read (every answer behind a Proxy that records any other key — prices, last_play, tickers…);
//  - the cadence, timed from each request's send (2 s in play, 6 s in a break or a timeout, 15 s while Kalshi has it scheduled, none
//    after the final — measured between the requests themselves, with stand-in answers taking 250 ms and a tick a little early or late), the
//    gate (the panel open, the tab in front, a ticking line on screen, not paused), never two at once (two answers taking 2.5 s waited for);
//  - finding the game: the NBA by key and nickname, college by full name, never the other league (men's / women's), within 6 hours only,
//    none when unsure (an away or a home side that fits another listed game better, or two sides that fit only loosely together — 5 is not
//    6); the sides the other way round on a neutral site;
//  - the sightings: only a change of Kalshi's clock (a repeat is no stop), dated by Kalshi's stamp moved onto this computer's clock (the
//    Date header), never more than 30 s before the answer came, an older (cached) answer dropped, a timeout Kalshi flagged held as a stop
//    while nothing after it shows the clock moving down (also when it came in the same answer as the clock's change, and in the fusion's
//    mix with Real's own sparse store when Real's push of the same value lands just after the stop); the first sighting moving down ends it;
//    the newest stop decides; a correction during it raises the hold (Kalshi's own sighting at once, another stream's 5 s+ after the stop —
//    never Real's lagging push just after it), a sighting back at the value before the raise takes it back; after the hold, play on again,
//    the clock runs on from the newest sighting until a pair after the break says how it moves (a quiet stream is no stoppage);
//  - the score check (flip applied) and a match dropped after 20 sightings in a row set aside for the score (a taken one starts the count
//    again; another period's never count, nor ones set aside for another reason while the score agrees — the flip applied there too);
//  - 429: 5 → 10 → 20 → 40 → 60 s for the whole tab (every tab — a time only in storage, never shortened by another tab's shorter one),
//    three failures a 5-minute rest, the report's 429 count kept once Kalshi is off; a 403 with no
//    body: off for this version after one GET (a flag only), never retried; 404: the older path once; feeds that can't be dated set aside;
//  - the request record ('netk' — a 1.29.1 tab never sees Kalshi and never flags it), the 🔧 report (no title, id, provider or lag),
//    nothing of Kalshi's in storage, the problem log's values, a Claude request or the Edge's summary; whose clock, with no figures;
//  - ⚙'s checkbox and its words; turning it off stops at once (in this tab and from another).
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const { truth, streams, kalshiStream } = require('./_clocksim');
const FX = require('./_kalshi_fixtures.json');
const path = require('path'), fs = require('fs');

let NOW = FX.tx[0].recv - 60000; const realNow = Date.now; Date.now = () => NOW; // (the answers' own times: this computer's clock as it was when they came)
const MID = FX.game.id, KHOST = 'api.elections.kalshi.com';
const clone = x => structuredClone(x); // (never through JSON.parse: the firewall below wraps what it parses)
const NAMES = ['extTick', 'extGame', 'extState', 'extObs', 'extSee', 'extScoreOk', 'extReport', 'extDead', 'extLags', 'clockNow', 'clockEst', 'clockWho', 'noteObs', 'cur', 'view', 'clockObs', 'realHist', 'settings', 'saveSettings', 'setNow',
  'netAll', 'netOk', 'netWords', 'netFlush', 'diag', 'diagReport', 'onChange', 'onClick', 'settingsHtml', 'edgeSummary', 'kalshiPick', 'kalshiSides', 'kalshiSecs', 'kalshiPeriod', 'kalshiReport', 'kalshiStop', 'kalshiOn', 'kalshiGet', 'kGet',
  'KALSHI_URL', 'KALSHI_FIELDS', 'KALSHI_NOTE', 'KALSHI_GIVE', 'kalshiHold', 'EXT_SPORTS', 'brief', 'askClaude', 'callClaude', 'claudeJson', 'readingSteps', 'edgeSend', 'gradeOne0', 'updateLearn', 'savePred', 'note', 'noteOnce', 'gs', 'gsOk'];
const OLD_REF = '74cbeb9'; // (1.29.1)
const OLD = gitShow(OLD_REF);
const V168 = gitShow('b0047ea'); // (1.68.0: the last version before NCAA.com's feed)

// ---- a stand-in Kalshi (and the other scoreboards: refused)
const reqs = [];
const answer = (o, status, body, headers = '') => { o.onload({ status, responseHeaders: headers, responseText: typeof body === 'string' ? body : JSON.stringify(body), finalUrl: o.url }); };
/** gm(o) for a test: Kalshi's list and live data from `live` (a function of the request count, or a queue), everything else refused. */
function kalshiGm(o = {}) {
  const q = o.queue || [], lists = o.lists || FX.lists, held = [];
  const fn = req => {
    reqs.push(req); fn.urls.push(req.url);
    if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; }
    fn.kalshi.push(req);
    if (o.hold) { const h = { aborted: false, abort() { h.aborted = true; if (req.onabort) req.onabort(); } }; held.push(h); fn.held = held; return h; }
    if (/\/milestones\?/.test(req.url)) { const lg = /competition=(\w+)/.exec(req.url)[1]; if (o.list) return (o.list(req, lg), { abort() {} }); answer(req, 200, { cursor: '', milestones: lists[lg] || [] }, `date: ${new Date(NOW).toUTCString()}\r\n`); return { abort() {} }; }
    const p = typeof o.live === 'function' ? o.live(req) : q.shift();
    if (!p) { req.onerror({ status: 0 }); return { abort() {} }; }
    if (p.status) { answer(req, p.status, p.body, p.headers); return { abort() {} }; }
    if (p.recv) NOW = p.recv + (o.shift || 0);
    answer(req, 200, p.body, p.date ? `date: ${p.date}\r\n` : '');
    return { abort() {} };
  };
  fn.urls = []; fn.kalshi = [];
  return fn;
}
// (a made-up women's college game — Harborview "Gulls" at Ridgeline "Rams" — as Real would show it, 4:37 left in the 3rd, 58-51)
const wg = (over = {}) => ({ id: 501, sport: 'ncaaw', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 4, timeRemainingSeconds: 37, awayTeamScore: 58, homeTeamScore: 51, dateTime: FX.game.start, awayTeam: { key: 'HBV', name: 'Gulls' }, homeTeam: { key: 'RDG', name: 'Rams' }, ...over });
const W_NAMES = { a: ['HBV', 'Gulls', 'Harborview', 'Harborview Gulls'], h: ['RDG', 'Rams', 'Ridgeline', 'Ridgeline Rams'] };
function setGame(S, g, names = W_NAMES, key = `${g.sport}:${g.id}`) { Object.assign(S.cur, { key, sport: g.sport, watch: { id: g.id, sport: g.sport }, gameId: g.id, game: g, gameAt: NOW, data: { sport: g.sport, label: 'game', names } }); S.view.open = true; }
const on = (store = {}) => Object.assign(store, { settings: { ...(store.settings || {}), kalshiClock: true } });
const tick = (S, n = 1, step = 1000) => { for (let i = 0; i < n; i++) { S.extTick(NOW, () => true); NOW += step; } };
/** Polls the fixture answers in order: before each, this computer's clock when the request went (recv − how long it took). */
function pollAll(S, gm, polls, o = {}) { for (const p of polls) { gm.q.push(p); NOW = p.recv - p.took + (o.shift || 0); const st = S.extState.get(S.cur.key)?.srcs.kalshi; if (st && st.next > NOW) st.next = NOW; const n = gm.kalshi.length; S.extTick(NOW, () => true); if (gm.kalshi.length !== n + 1) { if (o.soft) return false; throw new Error(`pollAll: no request for a poll (${gm.kalshi.length - n})`); } } return true; } // (the fixture's own times: each poll made due — the cadence is checked on its own)
const mmK = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; // (1.66 (c): a clock for more answers than 4:36 down to 4:00 holds)
const mk = (base, d = {}) => { const p = clone(base); Object.assign(p.body.live_data.details, d); return p; };

(async () => {
  // ============ 1. off by default: no request, the clock exactly 1.29.1's ============
  {
    reqs.length = 0;
    const gm = kalshiGm(), store = {}, S = load(NAMES, store, { gm });
    check('the setting: off by default ("kalshiClock" false), and kalshiOn() says so', S.settings.kalshiClock === false && S.kalshiOn() === false);
    const nba = { id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, dateTime: '2026-12-05T00:00:00Z', awayTeam: { key: 'PHI', name: '76ers' }, homeTeam: { key: 'ATL', name: 'Hawks' } };
    setGame(S, nba, { a: ['PHI', '76ers'], h: ['ATL', 'Hawks'] });
    for (let i = 0; i < 600; i++) { S.extTick(NOW, () => true); NOW += 1000; }
    S.netFlush();
    check('…10 minutes of a live NBA game on screen with the setting at its default: not one request to Kalshi (the NBA\'s feed and ESPN asked as before)', gm.kalshi.length === 0 && gm.urls.length > 0 && !store.netk, [gm.kalshi.length, gm.urls.length]);
    check('…the NBA\'s sources in order: the NBA\'s own feed, Kalshi\'s (only when on), ESPN; WNBA and college: Kalshi\'s and ESPN; 1.47: football Kalshi\'s and ESPN, the NHL its own feed, Kalshi\'s, ESPN; baseball unchanged',
      JSON.stringify(S.EXT_SPORTS) === JSON.stringify({ nhl: ['nhl', 'kalshi', 'espn', 'bd'], nba: ['nba', 'nbap', 'kalshi', 'espn', 'bd'], wnba: ['kalshi', 'espn', 'bd'], ncaam: ['ncaa', 'kalshi', 'espn', 'bd'], ncaaw: ['ncaa', 'kalshi', 'espn', 'bd'], nfl: ['kalshi', 'espn', 'bd'], ncaaf: ['kalshi', 'espn', 'bd'], mlb: ['espn'], ncaabb: ['espn'] }) /* (1.95.0: BALLDONTLIE's behind all of them, looked at only while the others are down) */ /* (1.69.0: only the two new sources — the NBA's play-by-play beside its scoreboard, NCAA.com's game feed for college basketball; the user, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in 1.69.0?": "Yes please") */, S.EXT_SPORTS);
    check('…no Kalshi line in the 🔧 report while it was never on', !/Kalshi/.test(S.diagReport()));
  }
  {
    const trace = (src, sport, real, seed, o = {}) => {
      const S = load(['clockNow', 'noteObs', 'extSee', 'cur', 'clockObs', 'settings', 'extObs'], {}, src ? { src } : {});
      if (o.on) S.settings.kalshiClock = true;
      const T = truth(sport, seed), ev = o.kalshiSeen ? [...streams(sport, seed, real, T), ...kalshiStream(seed, T)].sort((a, b) => a.t - b.t) : streams(sport, seed, real, T), base = 1.75e12;
      Object.assign(S.cur, { key: `${sport}:9${seed}`, sport, watch: { id: +`9${seed}`, sport }, game: null });
      const st = n => ({ flip: false, hist: [], used: 0, ignored: 0, brk: 0, name: n }), sts = { nhl: st('nhl'), espn: st('espn'), kalshi: st('kalshi') };
      const gmOf = left => ({ id: +`9${seed}`, sport, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: Math.round(left % 60), awayTeamScore: 0, homeTeamScore: 0 });
      const out = []; let i = 0;
      for (let t = 1; t < Math.min(T.end, 600); t += 1) {
        while (i < ev.length && ev[i].t <= t) { const e = ev[i++], at = base + e.t * 1000;
          if (e.kind === 'real') { S.cur.game = gmOf(e.left); S.cur.gameAt = at; S.noteObs(S.cur.game, at, e.src); }
          else if (S.cur.game && (e.kind !== 'kalshi' || src == null)) S.extSee(e.kind, { state: 'in', period: 2, left: e.left, run: e.run, brk: false, a: 0, h: 0, ...(e.stop ? { stop: true } : null) }, e.kind === 'nhl' || e.kind === 'kalshi' ? base + e.at * 1000 : at, sts[e.kind]); }
        if (S.cur.game) out.push(JSON.stringify(S.clockNow(base + t * 1000)));
      }
      return out;
    };
    if (!OLD) noHistory(check, OLD_REF, 'the clock, byte for byte as 1.29.1\'s');
    else {
      const rows = [];
      for (const sport of ['nba', 'nhl', 'nfl']) for (const real of ['dense', 'sparse', 'reads']) for (const seed of [1, 2, 3]) {
        const old = trace(OLD, sport, real, seed), off = trace(null, sport, real, seed), silent = trace(null, sport, real, seed, { on: true }), offSeen = trace(null, sport, real, seed, { kalshiSeen: true });
        // (1.66: a dense store's silence stops the clock 1.5 s after its last push — 3 s in 1.29.1 — so a dense stream is compared with the setting off.
        //  1.69.0 (L2): a basketball game's clock waits for Real in a stop-heavy spell and holds a store's stoppage, every store runs at its own
        //  gap between running sightings, and the clock shown waits under Real's number (tests/v169l2_unit.js) — so a basketball game and every
        //  sport's sparse store are compared with the setting off too; the NHL's and football's reads, estimated as before, still with 1.29.1.
        //  These rows ran only on CI until 1.70.0: a shallow clone has no 1.29.1 to read.)
        const as1291 = real === 'reads' && sport !== 'nba', ref = as1291 ? old : off;
        rows.push([`${sport} ${real} ${seed}`, old.length > 100 && off.length > 100 && (!as1291 || old.join('\n') === off.join('\n')), ref.join('\n') === silent.join('\n'), ref.join('\n') === offSeen.join('\n')]);
      }
      check('the clock, every second of 10 simulated minutes (NBA, NHL, NFL; Real dense, sparse, by reads; 3 seeds each), is exactly 1.29.1\'s (a dense store, a sparse one and the NBA: exactly the setting off\'s — 1.66 and 1.69.0 (L2) changed them on purpose): with the setting off, on but Kalshi silent, and off while Kalshi\'s answers still arrive (none taken)',
        rows.every(r => r[1] && r[2] && r[3]), rows.filter(r => !(r[1] && r[2] && r[3])));
    }
  }

  // ============ 2. the addresses, the request ============
  {
    const S = load(NAMES, {}), U = S.KALSHI_URL;
    const ok = [`https://${KHOST}/trade-api/v2/milestones?competition=NBA&minimum_start_date=2026-12-04T18:00:00Z&limit=200`, `https://${KHOST}/trade-api/v2/milestones?competition=NCAAWB&minimum_start_date=2026-12-04T10:00:00Z&limit=200&cursor=abc%3D%3D`,
      `https://${KHOST}/trade-api/v2/live_data/milestone/${MID}`, `https://${KHOST}/trade-api/v2/live_data/basketball_game/milestone/${MID}`,
      // 1.47: football and the NHL
      `https://${KHOST}/trade-api/v2/milestones?competition=NFL&minimum_start_date=2026-12-04T10:00:00Z&limit=200`, `https://${KHOST}/trade-api/v2/milestones?competition=NCAAF&minimum_start_date=2026-12-04T10:00:00Z&limit=200`, `https://${KHOST}/trade-api/v2/milestones?competition=NHL&minimum_start_date=2026-12-04T10:00:00Z&limit=200`,
      `https://${KHOST}/trade-api/v2/live_data/football_game/milestone/${MID}`, `https://${KHOST}/trade-api/v2/live_data/hockey_match/milestone/${MID}`];
    const bad = [`https://${KHOST}/trade-api/v2/markets?event_ticker=X`, `https://${KHOST}/trade-api/v2/events/FAKE-EVENT-1`, `https://${KHOST}/trade-api/v2/series/FAKE-SERIES`, `https://${KHOST}/trade-api/v2/markets/X/orderbook`,
      `https://${KHOST}/trade-api/v2/portfolio/balance`, `https://${KHOST}/trade-api/v2/markets/trades`, `https://${KHOST}/trade-api/v2/live_data/batch?milestone_ids=${MID}`, `https://${KHOST}/trade-api/v2/live_data/milestone/${MID}?include_player_stats=true`,
      `https://${KHOST}/trade-api/v2/milestones/${MID}/game_stats`, `http://${KHOST}/trade-api/v2/live_data/milestone/${MID}`, `https://external-api.kalshi.com/trade-api/v2/live_data/milestone/${MID}`, `https://${KHOST}/trade-api/v2/live_data/milestone/${MID.toUpperCase()}`,
      `https://${KHOST}/trade-api/v2/live_data/baseball_game/milestone/${MID}`, `https://${KHOST}/trade-api/v2/milestones?competition=MLB&minimum_start_date=2026-12-04T10:00:00Z&limit=200`, `https://${KHOST}/trade-api/v2/milestones?competition=NBA&minimum_start_date=2026-12-04T10:00:00Z&limit=200&with_nested_markets=true`,
      `https://${KHOST}/trade-api/v2/live_data/milestone/${MID}/../../markets`, `wss://${KHOST}/trade-api/ws/v2`];
    check('KALSHI_URL: the two paths only — the league\'s milestones (a league, a time, 200, a cursor) and one game\'s live data (the documented path, and the older one for basketball)', ok.every(u => U.test(u)), ok.filter(u => !U.test(u)));
    check('…never markets, events, series, order books, portfolio, trades, batches, player stats, game stats, another host, http, another sport\'s path, more in the address, a websocket', bad.every(u => !U.test(u)), bad.filter(u => U.test(u)));
    reqs.length = 0; const gm = kalshiGm(), S2 = load(NAMES, on({}), { gm });
    const made = S2.kalshiGet(`https://${KHOST}/trade-api/v2/markets?event_ticker=X`, () => {});
    check('…an address it doesn\'t allow is never asked (checked before every request) and noted once without the address', made === false && gm.urls.length === 0 && Object.values(S2.diag.items).some(x => x.kind === 'A Kalshi request was not made' && !/markets|http/.test(x.detail)));
  }

  // ============ 3. a game end to end: finding it, the requests, the cadence, the sightings ============
  const KEYS = 'anonymous,method,onabort,onerror,onload,ontimeout,redirect,timeout,url';
  const FIELDS = require('./_script').load(['KALSHI_FIELDS'], {}).KALSHI_FIELDS;
  const bad = [], readK = new Set();
  const origParse = JSON.parse;
  // (by the kind of object each sits in, as KALSHI_FIELDS lists them: the list answer, a milestone, its details; the live answer, live_data,
  //  its details — any other key, on any object, is a violation, and so is anything read off a value that isn't one of those objects)
  const CHILD = { list: { milestones: 'milestones' }, milestones: null, milestone: { details: 'mdetails' }, answer: { live_data: 'live' }, live: { details: 'details' } };
  const wrap = (v, kind) => (v && typeof v === 'object' ? new Proxy(v, {
    get(t, k) {
      if (typeof k === 'symbol') { bad.push(`symbol ${String(k)}`); return t[k]; }
      if (kind === 'milestones') { if (k === 'length') return t[k]; if (/^\d+$/.test(k)) return wrap(t[k], 'milestone'); bad.push(`milestones.${k}`); return t[k]; }
      if (!FIELDS[kind] || !FIELDS[kind].includes(k)) { bad.push(`${kind}.${k}`); return t[k]; }
      readK.add(`${kind}.${k}`); return wrap(t[k], (CHILD[kind] || {})[k] || 'leaf');
    },
    has(t, k) { bad.push(`in ${String(k)}`); return k in t; }, ownKeys(t) { bad.push('keys'); return Reflect.ownKeys(t); }, getOwnPropertyDescriptor(t, k) { bad.push(`descriptor ${String(k)}`); return Reflect.getOwnPropertyDescriptor(t, k); },
  }) : v);
  { const pr = wrap({ live_data: { details: { last_play: 'x', yes_price: 1 }, prices: {} } }, 'answer'); void pr.live_data.details.last_play; void pr.live_data.prices; void Object.keys(pr.live_data.details);
    check('(the firewall itself: last_play, prices, listing the keys — each caught)', ['details.last_play', 'live.prices', 'keys'].every(x => bad.includes(x)), bad); bad.length = 0; readK.clear(); }
  JSON.parse = function (text, ...rest) { const v = origParse.call(JSON, text, ...rest); return typeof text === 'string' && /"live_data"|"milestones"/.test(text) ? wrap(v, /^\s*\{\s*"live_data"/.test(text) ? 'answer' : 'list') : v; }; // (every answer of Kalshi's behind the firewall)
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const store = on({}), S = load(NAMES, store, { gm });
    setGame(S, wg()); NOW = FX.tx[0].recv - 3000;
    S.view.open = false; tick(S, 3); S.view.open = true;
    check('the gate: nothing asked while the panel is closed', gm.kalshi.length === 0);
    tick(S, 1, 0); // (the list)
    check('finding the game: one GET of the league\'s milestones from Real\'s start − 6 h (NCAAWB, 2026-11-21T13:00:00Z, 200)', gm.kalshi.length === 1 && gm.kalshi[0].url === `https://${KHOST}/trade-api/v2/milestones?competition=NCAAWB&minimum_start_date=2026-11-21T13:00:00Z&limit=200`, gm.kalshi.map(o => o.url));
    const G = S.extState.get('ncaaw:501'), st = G.srcs.kalshi;
    check('…Harborview @ Ridgeline found by its full name (Real\'s "Gulls" / "Rams" are the nicknames) — matched, the sides the same way round', st.phase === 'poll' && st.id === MID && st.flip === false && st.label === 'matched', [st.phase, st.id, st.flip]);
    pollAll(S, gm, FX.tx.slice(0, 4));
    const polls = gm.kalshi.slice(1);
    check('…then its live data, from the documented path', polls.length === 4 && polls.every(o => o.url === `https://${KHOST}/trade-api/v2/live_data/milestone/${MID}`), polls.map(o => o.url));
    check('every Kalshi request: GET, anonymous (no cookies), no headers of the panel\'s, 8 s at most, never a redirect — exactly 1.29\'s outside-clock request', gm.kalshi.every(o => Object.keys(o).sort().join(',') === KEYS && o.method === 'GET' && o.anonymous === true && o.redirect === 'error' && o.timeout === 8000 && !('headers' in o) && !('data' in o)), Object.keys(gm.kalshi[0]).sort().join(','));
    check('a repeated clock is no new sighting and no stop: 4:37 four times (its stamp newer once) → one sighting', S.extObs.kalshi.length === 1 && S.extObs.kalshi[0].left === 277 && !S.extObs.kalshi.some(x => x.stop), S.extObs.kalshi);
    pollAll(S, gm, FX.tx.slice(4));
    const seen = S.extObs.kalshi.map(x => x.left);
    check('…each change taken once, in order — 4:37, 4:18, 4:16, 4:13, the scorer\'s correction back to 4:14, 4:12, 4:04, 4:02, 3:59, the correction back to 4:00, 3:55, 3:52, 3:50 — nothing for the 11 repeats',
      JSON.stringify(seen) === JSON.stringify([277, 258, 256, 253, 254, 252, 244, 242, 239, 240, 235, 232, 230]) && st.used === 13, seen);
    // dating: Kalshi's stamp + half a second, moved by the Date header's skew, within [receipt − 30 s, receipt]
    const skews = []; let okAt = true;
    const tsOf = p => p.body.live_data.details.last_updated_ts;
    { let k = 0; const ch = new Map(); for (const p of FX.tx) { skews.push((p.recv - p.took / 2) - (Date.parse(p.date) + 500)); const v = p.body.live_data.details.period_remaining_time; if (!ch.has(k) || ch.get(k) !== v) { /* first of a value */ } } void k; void ch; }
    const firsts = []; { let last = null; for (let i = 0; i < FX.tx.length; i++) { const v = FX.tx[i].body.live_data.details.period_remaining_time; if (v !== last) { firsts.push(i); last = v; } } }
    S.extObs.kalshi.forEach((x, j) => { const i = firsts[j], p = FX.tx[i], sk = skews.slice(0, i + 1).sort((a, b) => a - b)[Math.floor((i + 1) / 2)], want = Math.max(p.recv - 30000, Math.min(p.recv, tsOf(p) * 1000 + 500 + sk)); if (Math.abs(x.at - want) > 1) okAt = false; });
    check('…each dated by Kalshi\'s own stamp (+ half its second), moved onto this computer\'s clock by the Date header (the median of the answers\' skews), never after its answer came', okAt && S.extObs.kalshi.every((x, j) => x.at <= FX.tx[firsts[j]].recv), S.extObs.kalshi.map((x, j) => x.at - FX.tx[firsts[j]].recv));
    check('…the score taken for the check only (Kalshi\'s 58-54 before Real\'s: one scoring event, allowed), Real\'s score untouched', S.cur.game.homeTeamScore === 51 && st.hist.some(x => x.h === 54) && st.ignored === 0);
    const sentOf = p => p.recv - p.took, GIVE = S.KALSHI_GIVE; // (pollAll: each request sent `took` before its answer came)
    check('the cadence in play: the next request due 1.2 s after this one was SENT (2 s before 1.66\'s 40% cut) — not after its answer came (less a little for the 600 ms tick\'s own timing)', GIVE > 0 && GIVE <= 150 && st.next - sentOf(FX.tx[FX.tx.length - 1]) === 1200 - GIVE, st.next - sentOf(FX.tx[FX.tx.length - 1]));
    // the firewall
    check('only KALSHI_FIELDS were read from Kalshi\'s answers — the lists\' tickers, team ids, last games, the made-up prices and every other key never touched (a Proxy around every answer)', bad.length === 0 && readK.size > 0, bad.slice(0, 8));
    // the timeout stop; an older answer; the clamp; the skew
    const t0 = FX.tx[FX.tx.length - 1], ts0 = tsOf(t0);
    S.cur.game = { ...S.cur.game, homeTeamScore: 54 }; // (Real's score catches up with Kalshi's 58-54)
    const timeout = mk(t0, { period_remaining_time: '3:50', last_updated_ts: ts0 + 3, last_event_created_ts: ts0 + 3, last_event_is_timeout: true }); timeout.recv = t0.recv + 4000; timeout.took = 80;
    pollAll(S, gm, [timeout]);
    const lastS = S.extObs.kalshi[S.extObs.kalshi.length - 1];
    check('a timeout Kalshi flagged after its clock\'s last change: a stop sighting at the same value (the clock stopped there)', lastS.stop === true && lastS.left === 230 && S.extObs.kalshi.length === 14, lastS);
    check('…the cadence in a timeout: every 3.6 s (from the send — 6 s before 1.66)', st.next - sentOf(timeout) === 3600 - GIVE, st.next - sentOf(timeout));
    { const c = S.clockNow(NOW + 5000); check('…the clock shown held there and known stopped (dimmed) while the timeout is the latest news', c && c.stopped === true && !c.running, c && { left: c.left, from: c.from, stopped: c.stopped, state: c.state }); }
    const again = mk(timeout, { last_updated_ts: ts0 + 5 }); again.recv = timeout.recv + 6000; again.took = 80;
    pollAll(S, gm, [again]);
    check('…the same timeout again: no second stop', S.extObs.kalshi.length === 14);
    // (stamped between the timeout's answer and the one after it: its sighting would come after the last one taken — only the stamp of the
    //  newest answer taken says it is older)
    const older = mk(t0, { period_remaining_time: '3:44', last_updated_ts: ts0 + 4 }); older.recv = again.recv + 6000; older.took = 80;
    pollAll(S, gm, [older]);
    check('an answer older than one already taken (a cached copy — stamped before the newest answer, though after the last sighting): dropped — no sighting', S.extObs.kalshi.length === 14 && S.extObs.kalshi.every(x => x.left !== 224) && (ts0 + 4) * 1000 > S.extObs.kalshi[13].at - 1000);
    const stale = mk(t0, { period_remaining_time: '3:38', last_updated_ts: ts0 + 10 }); stale.recv = (ts0 + 10) * 1000 + 70000; stale.took = 80; stale.date = new Date(stale.recv - 60000).toUTCString(); // (a Date header a minute behind: the skew bounded by its median, the time clamped)
    pollAll(S, gm, [stale]);
    const sx = S.extObs.kalshi[S.extObs.kalshi.length - 1];
    check('…a sighting is never dated more than 30 s before its answer came', sx.left === 218 && sx.at >= stale.recv - 30000 && sx.at <= stale.recv, sx && sx.at - stale.recv);
    // halftime, scheduled, the final
    const half = clone(FX.halftime); half.body.live_data.details.last_updated_ts = ts0 + 20; half.recv = stale.recv + 3000; half.took = 70; // (the saved halftime answer is from earlier in the same game: stamped after the others here)
    pollAll(S, gm, [half]);
    check('halftime (Kalshi\'s "halftime", 0:00): no clock to run — a break, asked again in 3.6 s (from the send — 6 s before 1.66)', st.brk >= 1 && st.next - sentOf(half) === 3600 - GIVE && S.extObs.kalshi.length === 15, [st.brk, st.next - sentOf(half)]);
    const sch = mk(t0, { status: 'scheduled', last_updated_ts: ts0 + 200 }); sch.recv = half.recv + 7000; sch.took = 70;
    pollAll(S, gm, [sch]);
    check('Kalshi still has it scheduled while Real has it under way: asked every 9 s (from the send — 15 s before 1.66)', st.next - sentOf(sch) === 9000 - GIVE, st.next - sentOf(sch));
    const fin = mk(t0, { status: 'closed', last_updated_ts: ts0 + 300 }); fin.recv = sch.recv + 16000; fin.took = 70;
    pollAll(S, gm, [fin]);
    const nFin = gm.kalshi.length; tick(S, 30);
    check('…closed (the final): no more asking', st.phase === 'done' && gm.kalshi.length === nFin);
    // never two at once
    check('never two Kalshi requests at once (one in flight; the others wait)', (() => { const hq = kalshiGm({ hold: true }), S3 = load(NAMES, on({}), { gm: hq }); setGame(S3, wg()); for (let i = 0; i < 20; i++) { S3.extTick(NOW, () => true); NOW += 1000; } return hq.kalshi.length === 1; })());
    // the report: no title, id, provider, clock or lag
    const rep = S.kalshiReport().join('\n'), all = S.diagReport();
    check('the 🔧 report\'s Kalshi part: on, matched or not, asked / answered / failed, sightings taken / set aside / in a break',
      /^Kalshi's live game clock \(⚙\): on · requests counted under their own key \(netk\)/.test(rep) && /Kalshi's live game data — ncaaw [^:]+: matched — asked \d+, answered \d+, failed 0; sightings taken 15, set aside \d+, in a break \d+/.test(rep) && all.includes(rep), rep);
    check('…never Kalshi\'s title, the milestone id, the provider, its clock or score, nor any lag or accuracy figure', !/Harborview at Ridgeline|f1c70000|txodds|statsperform|4:37|3:50|58-54|behind|ahead of|level with|lag|pair|median|accura/i.test(rep), rep);
    S.extTick(NOW, () => true);
    const ext = S.extReport().join('\n');
    check('…the outside clocks\' line leaves Kalshi out (no lag, no share) and says so', !/Kalshi's live game data:/.test(ext) && (!/Kalshi/.test(ext) || /\(Kalshi's live game data not counted\)/.test(ext)), ext);
    // the request record
    S.netFlush();
    check('the request record: Kalshi\'s GETs counted under their own key ("netk") — never in "net" or "netx"', store.netk && store.netk.by[`GET ${KHOST}`] === gm.kalshi.length && !(store.net && store.net.by[`GET ${KHOST}`]) && !(store.netx && store.netx.by[`GET ${KHOST}`]), [store.netk, store.netx]);
    check('…in order, in words: "…, GET to Kalshi\'s public live game data: no sign-in, no prices"', S.netOk(S.netAll().by) && / GET to Kalshi's public live game data: no sign-in, no prices$/.test(S.netWords(S.netAll().by)) && !S.netOk({ [`POST ${KHOST}`]: 1 }), S.netWords(S.netAll().by));
    if (OLD) { const O = load(['netAll', 'netOk', 'netWords'], store, { src: OLD }); check('…a tab still on 1.29.1 (the same storage) never sees them and never flags anything', O.netOk(O.netAll().by) && !JSON.stringify(O.netAll().by).includes(KHOST), O.netAll().by); }
    // (1.70.0: NCAA.com's GETs — this women's college game asked its feed too — under their own key, 'netn': a tab on 1.68.0 sharing the
    //  storage knows the scoreboards of 1.29 but not NCAA.com, and read 1.69.0's count of them in 'netx' as "⚠ SOMETHING OTHER THAN GET …")
    check('…NCAA.com\'s GETs (the college game\'s feed, refused here) counted under their own key ("netn") — never in "net" or "netx" — and read with the rest', !!store.netn && store.netn.by['GET sdataprod.ncaa.com'] > 0 && !(store.netx && store.netx.by['GET sdataprod.ncaa.com']) && !(store.net && store.net.by['GET sdataprod.ncaa.com']) && S.netAll().by['GET sdataprod.ncaa.com'] === store.netn.by['GET sdataprod.ncaa.com'] && S.netOk(S.netAll().by), [store.netn, store.netx]);
    if (V168) { const O = load(['netAll', 'netOk'], store, { src: V168 }); check('…a tab still on 1.68.0 (the same storage) never sees NCAA.com\'s GETs and never flags anything', O.netOk(O.netAll().by) && !JSON.stringify(O.netAll().by).includes('ncaa.com'), O.netAll().by); }
    { // (1.70.0) the storage a 1.69.0 tab left: NCAA.com counted in 'netx' — moved under 'netn' at this version's first flush, the totals the same
      const t0 = NOW - 3600e3, s9 = { net: { since: t0, by: { 'GET web.realapp.com': 40 } }, netx: { since: t0, by: { 'GET sdataprod.ncaa.com': 7, 'GET site.api.espn.com': 5 } } };
      const N9 = load(['netAll', 'netFlush'], s9), tot = () => { const t = N9.netAll(); return JSON.stringify([t.since, Object.entries(t.by).sort()]); }, before = tot(); N9.netFlush();
      check('…the storage a 1.69.0 tab left (NCAA.com\'s GETs in "netx"): moved under "netn" at this version\'s first flush — "netx" keeps ESPN\'s, the record\'s totals the same', !s9.netx.by['GET sdataprod.ncaa.com'] && s9.netx.by['GET site.api.espn.com'] === 5 && s9.netn && s9.netn.by['GET sdataprod.ncaa.com'] === 7 && s9.netn.since === t0 && tot() === before, [s9, before, tot()]);
      if (V168) { const O = load(['netAll', 'netOk'], s9, { src: V168 }); check('…and a tab still on 1.68.0 then flags nothing', O.netOk(O.netAll().by), O.netAll().by); }
      const s8 = { net: { since: t0, by: {} }, netx: { since: t0 - 60000, by: { 'GET sdataprod.ncaa.com': 3 } } }; load(['netFlush'], s8).netFlush();
      check('…a "netx" from before the record\'s own start (a Clear in an older tab): nothing of it moved — it counts for nothing either way', !s8.netn && s8.netx.by['GET sdataprod.ncaa.com'] === 3, s8); }
    check('…"netn" one of the problem log\'s keys in ⚙\'s storage list, as "netx" and "netk"', (() => { try { const F = load(['storeFam'], {}).storeFam; return ['netx', 'netk', 'netn'].map(F).join(); } catch (e) { return String(e); } })() === 'problem log,problem log,problem log');
    // nothing of Kalshi's stored, in the problem log's values, in a Claude request or in the Edge's summary
    const KAL = /f1c70000|Harborview at Ridgeline|txodds|opticodds|statsperform|period_remaining|live_data|basketball_game|milestone|last_updated/i;
    const keys = Object.keys(store).sort();
    check('storage holds only the setting, the request counts (and the 429 hold / the 403 flag when they happen) — nothing of Kalshi\'s', keys.every(k => ['settings', 'settingsNew', 'net', 'netx', 'netk', 'netn', 'diag', 'kalshiHold', 'kalshiOff'].includes(k)) && !KAL.test(JSON.stringify(store)), keys);
    check('…nor in the problem log\'s values', !KAL.test(JSON.stringify(S.diag)));
    const rec = { sport: 'ncaaw', at: NOW, kind: 'live', names: W_NAMES, label: 'HBV @ RDG', pred: { winner: { team: 'RDG', win_probability: 60 }, projected_points: { away: 60, home: 66 } }, live: { away: 58, home: 51 }, game: { id: 501, dateTime: FX.game.start } };
    let es = null; try { es = S.edgeSummary(rec, 'pred:ncaaw:501:live'); } catch (e) { es = { err: String(e) }; }
    check('…nor in the Edge\'s summary of a reading made while Kalshi\'s clock ran', es && !es.err && !KAL.test(JSON.stringify(es)), es);
    const SRC = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    const outward = ['brief', 'askClaude', 'callClaude', 'claudeJson', 'readingSteps', 'edgeSummary', 'edgeSend', 'gradeOne0', 'updateLearn', 'savePred', 'note', 'noteOnce', 'gs', 'gsOk'].filter(n => typeof S[n] === 'function');
    const leaks = outward.filter(n => /\b(kalshi[A-Z]\w*|KALSHI_\w+|kGet|extObs|clockNow|clockEst|popClock|extState|extSee|extLags|clockObs|realHist)\b/.test(S[n].toString()));
    check('…and none of the functions whose output leaves the tab (the briefing, the Claude calls, the reading\'s steps, the Edge, the review, the learner, storage, the problem log) touches Kalshi\'s sightings or the clock made from them', outward.length >= 12 && !leaks.length, { checked: outward.length, leaks });
    // Clear (🔧) starts Kalshi's count again with the others; a Clear made in a tab still on 1.29.1 (which resets 'net' only) too
    { const T = { closest: q => (q === '[data-tab],[data-act],[data-which]' ? { dataset: { act: 'diagClear' } } : null) }; let err = null; try { S.onClick({ target: T, preventDefault() {}, stopPropagation() {} }); } catch (e) { err = String(e); }
      check('Clear in 🔧: Kalshi\'s count starts again (netk emptied with net and netx — and 1.70.0\'s netn, NCAA.com\'s)', store.netk && Object.keys(store.netk.by).length === 0 && store.netk.since === store.net.since && !JSON.stringify(S.netAll().by).includes(KHOST) && store.netn && Object.keys(store.netn.by).length === 0 && store.netn.since === store.net.since && !JSON.stringify(S.netAll().by).includes('ncaa.com'), err || [store.netk, store.netn]); }
    { const S4 = load(['netAll', 'netFlush', 'net'], store); S4.net.pendingK[`GET ${KHOST}`] = 3; S4.netFlush(); const had = S4.netAll().by[`GET ${KHOST}`];
      store.net = { since: NOW + 1000, by: {} }; // (a 1.29.1 tab's Clear: 'net' only)
      check('…a Clear in a 1.29.1 tab (\'net\' only) leaves no Kalshi count from before it', had === 3 && !S4.netAll().by[`GET ${KHOST}`], [had, S4.netAll().by]); }
    const callers = [...SRC.matchAll(/clockNow\(/g)].length;
    check('…the clock made from them is read in one place only — the live lines\' ticker (tickLive: the screen)', callers === 2 && /const c = pausedFor\(\) > 0 \|\| staleFor\(\) > 0 \? null : clockNow\(\);/.test(SRC), callers);
  }
  {
    // the price-like fields Kalshi's answers may carry (made up here): a list whose every game has a ticker, a bid and a last price, and a
    // live answer with prices beside the clock — read through the same firewall
    const pr = m => ({ ...clone(m), yes_bid: 55, no_bid: 44, last_price: 54, ticker: 'FAKE-TICKER-X', details: { ...clone(m.details), last_price: 54, main_game_event_ticker: 'FAKE-TICKER-X' } });
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q, lists: { NCAAWB: [pr(FX.lists.NBA[0]), ...FX.lists.NCAAWB.map(pr)] } }); gm.q = q;
    const S = load(NAMES, on({}), { gm }); setGame(S, wg()); NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    pollAll(S, gm, [clone(FX.priced)]);
    check('…the same with price fields in every answer (bids, last prices, tickers): the game found, its clock taken, not one of them touched', S.extState.get('ncaaw:501').srcs.kalshi.id === MID && S.extObs.kalshi.length === 1 && bad.length === 0, bad.slice(0, 8));
    check('…what was read: the list\'s milestones; each one\'s id, type, title, start and league; the live answer\'s game, its clock, period, score, status, feed and stamps', ['list.milestones', 'milestone.id', 'milestone.title', 'milestone.start_date', 'mdetails.league', 'answer.live_data', 'live.milestone_id', 'details.period_remaining_time', 'details.last_updated_ts', 'details.provider'].every(x => readK.has(x)) && ![...readK].some(x => /price|bid|ticker|last_play|possession|winner/.test(x)), [...readK]);
  }
  JSON.parse = origParse;

  // ============ 3b. the cadence, measured between the requests themselves ============
  // (the stand-in Kalshi answering in 250 ms, the once-a-second tick exactly on the second — then a little early or late: the next request is
  //  timed from when this one was sent, so every 2 s is every 2 s — never the tick after next, which made it every 3 s. Two answers take
  //  2.5 s, longer than the cadence: the next request waits for each — never two at once)
  for (const [name, jit] of [['on the second', [0]], ['a tick up to 45 ms early or late', [40, -30, 10, -45, 25, 0, -15, 45, -40, 30, -5]]]) {
    const pend = [], sends = [], SLOW = new Set([5, 12]); let twice = 0, n = 0, v = 400; // (SLOW: the live requests whose answers take 2.5 s)
    const T0 = FX.tx[0].recv, phaseAt = t => { const x = (t - T0) / 1000; return x < 40 ? 'play' : x < 70 ? 'timeout' : x < 90 ? 'play' : x < 130 ? 'break' : 'pre'; };
    const gm = req => {
      if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; }
      if (pend.some(x => !x.done)) twice++;
      const live = /\/live_data\//.test(req.url), slow = live && SLOW.has(sends.length);
      const it = { req, sent: NOW, due: NOW + (slow ? 2500 : 250), done: false }; pend.push(it);
      if (live) sends.push({ at: NOW, phase: phaseAt(NOW), slow });
      return { abort() { it.done = true; } };
    };
    const reply = it => {
      it.done = true; const { req } = it, hd = `date: ${new Date(NOW - 125).toUTCString()}\r\n`;
      if (/\/milestones\?/.test(req.url)) return answer(req, 200, { cursor: '', milestones: FX.lists.NCAAWB }, hd);
      const ph = phaseAt(it.sent), b = clone(FX.tx[0].body), d = b.live_data.details, ts = Math.floor(it.sent / 1000) - 1; n++;
      if (ph === 'play') v -= 1;
      Object.assign(d, { last_updated_ts: ts, last_event_created_ts: ph === 'timeout' ? Math.floor((T0 + 40000) / 1000) : ts, period_remaining_time: ph === 'break' ? '0:00' : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`,
        last_event_is_timeout: ph === 'timeout', status: ph === 'break' ? 'halftime' : ph === 'pre' ? 'scheduled' : 'inprogress' });
      answer(req, 200, b, hd);
    };
    const S = load(NAMES, on({}), { gm }); setGame(S, wg());
    let k = 0;
    for (let t = T0; t < T0 + 200000; t += 600, k++) { // (1.66: the tick every 600 ms — once a second before)
      const at = t + jit[k % jit.length];
      for (let it; (it = pend.find(x => !x.done && x.due <= at));) { NOW = it.due; reply(it); }
      NOW = at; S.extTick(NOW, () => true);
    }
    const gaps = {}, slowGaps = []; for (let i = 1; i < sends.length; i++) { const g = sends[i].at - sends[i - 1].at; if (sends[i - 1].slow) slowGaps.push(g); else (gaps[sends[i - 1].phase] = gaps[sends[i - 1].phase] || []).push(g); }
    const within = (a, lo, hi) => a && a.length >= 3 && a.every(x => x >= lo && x <= hi);
    const exact = !jit.some(Boolean);
    check(`the cadence measured between the requests (answers taking 250 ms, the tick ${name}): every 1.2 s in play (2 s before 1.66) — never the tick after next`, exact ? within(gaps.play, 1200, 1200) : within(gaps.play, 1200 - S.KALSHI_GIVE, 1400) && gaps.play.some(x => x !== 1200), gaps.play);
    check('…every 3.6 s in a timeout Kalshi flagged and in a break (halftime) — 6 s before 1.66', exact ? within(gaps.timeout, 3600, 3600) && within(gaps.break, 3600, 3600) : within(gaps.timeout, 3600 - S.KALSHI_GIVE, 3800) && within(gaps.break, 3600 - S.KALSHI_GIVE, 3800), [gaps.timeout, gaps.break]);
    check('…every 9 s while Kalshi still has it scheduled (15 s before 1.66)', exact ? within(gaps.pre, 9000, 9000) : within(gaps.pre, 9000 - S.KALSHI_GIVE, 9200), gaps.pre);
    check('…and never two at once: every request sent after the one before was answered — the two answers that took 2.5 s (longer than the 2 s cadence) each waited for, the next request at the first tick after it came', twice === 0 && sends.length > 30 && slowGaps.length === 2 && slowGaps.every(x => x >= 2500 && x <= 3100), [twice, sends.length, slowGaps]);
  }

  // ============ 3c. a timeout flagged in the same answer as the clock's change ============
  // (the review's case: Kalshi's clock moving every 5 s, 500 → 470; then one answer shows 7:46 with the timeout flag, stamped at the timeout's
  //  own event — a change sighting and a stop at one instant. The timeout lasts 100 s, Kalshi's flag on throughout; then a ts-only update
  //  turns it off, and play's next change shows 7:42. Kalshi's stream alone: Real's own clock never seen.)
  {
    const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm });
    setGame(S, wg({ timeRemainingMinutes: 8, timeRemainingSeconds: 20 }));
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const E0 = Math.floor(FX.tx[0].recv / 1000) + 10, msg = [];
    for (let i = 0; i <= 6; i++) msg.push({ ts: E0 + 5 * i, v: 500 - 5 * i, ev: E0 + 5 * i, to: false });
    msg.push({ ts: E0 + 34, v: 466, ev: E0 + 34, to: true }, { ts: E0 + 134, v: 466, ev: E0 + 34, to: false }, { ts: E0 + 138, v: 462, ev: E0 + 138, to: false });
    const fmt = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`, msgAt = t => { let m = null; for (const x of msg) if ((x.ts + 1.2) * 1000 <= t) m = x; return m; };
    const pts = []; for (let t = (E0 + 1.5) * 1000; t <= (E0 + 160) * 1000;) { const m = msgAt(t); if (m) { const p = mk(FX.tx[0], { period_remaining_time: fmt(m.v), last_updated_ts: m.ts, last_event_created_ts: m.ev, last_event_is_timeout: m.to }); p.recv = t; p.took = 90; p.date = new Date(t - 345).toUTCString(); pts.push(p); } t += m && m.to ? 6000 : 2000; }
    const samples = []; let tS = pts[0].recv;
    const sample = upTo => { while (tS < upTo) { const c = S.clockNow(tS); samples.push({ t: tS, left: c ? Math.round(c.left * 10) / 10 : null, stopped: c ? c.stopped : null }); tS += 1000; } };
    for (const p of pts) { sample(p.recv - p.took); pollAll(S, gm, [p]); }
    sample(tS + 15000);
    const obs = S.extObs.kalshi, stop = obs.find(x => x.stop), chg = obs.find(x => !x.stop && x.left === 466);
    const toAt = pts.find(p => p.body.live_data.details.last_event_is_timeout).recv, resAt = pts.find(p => p.body.live_data.details.period_remaining_time === '7:42').recv;
    const during = samples.filter(x => x.t >= toAt && x.t < resAt), after = samples.filter(x => x.t >= resAt), from = samples.filter(x => x.t >= toAt - 3000), drops = from.slice(1).map((x, i) => from[i].left - x.left);
    check('(the case: the change to 7:46 and the timeout\'s stop are two sightings at one instant)', stop && chg && stop.at === chg.at && stop.left === 466, obs.slice(-3));
    check('…the clock held at 7:46, known stopped, every second of the 100 s timeout — not running on once a 30 s hold ran out', during.length >= 95 && during.every(x => x.left === 466 && x.stopped === true), during.filter(x => !(x.left === 466 && x.stopped === true)).slice(0, 4));
    check('…no jump from the timeout on: never more than Kalshi\'s own next step (4 s) and a second from one second to the next', drops.length > 100 && Math.max(...drops) <= 6, Math.max(...drops));
    // (the lower bound: Kalshi alone with nothing more said after 7:42 — play is on again, so the clock runs on from 7:42, at the real second
    //  at most; it is never held there)
    check('…and no snap back when play is on again: never a jump up from one second to the next, and from Kalshi\'s next change (7:42) on, the clock moves on from there — never back above where the timeout held it, running on (never faster than the real second from 7:42)', Math.min(...drops) >= -0.05 && after.length >= 10 && after.every(x => x.left <= 462.05 && x.left >= 462 - (x.t - resAt) / 1000 - 3 && x.stopped === false), [Math.min(...drops), after.slice(0, 5)]);
  }

  {
    // 3c, in the fusion's mix (the verification's case, made up): Real's own store sparse (a push every ~11 s, ~3 s behind the play), the
    // Kalshi stand-in's sightings dated by their stamps, its lag against Real learnt — so the two are one stream on the reference's time. One answer
    // carries the change to 7:46 and the timeout's stop (one instant); Real's own push of 7:46 comes a little later than its usual and,
    // moved onto the reference's time, lands 0.3 / 0.5 / 0.8 s after the stop — the mix's newest sighting, at the same value. The clock
    // must stay at 7:46, known stopped, through the 100 s; the first sighting showing it moving down — Kalshi's or Real's — ends it at once.
    // (o: up — the officials put `up` s back on the clock at 180, seen by Kalshi at 180.5 (kalUp) and Real's push at 183 (realUp); alone —
    //  Real's own clock seen once only, Kalshi's stream alone gives the clock; lagPush — the value of Real's push just after the stop;
    //  realGap — Real's pushes after the timeout every N s; kLate — Kalshi's first change after play is on again N s after it)
    const mixRun = (after, o = {}) => {
      const up = o.up || 0, end = o.to || 260, kLate = o.kalshiQuiet ? Infinity : o.kLate ?? 2, rGap = o.realGap || 11;
      const S = load(NAMES, on({})), base = FX.tx[0].recv, sport = 'nba', C = t => (t < 134 ? 600 - t : t < 180 ? 466 : t < 234 ? 466 + up : 466 + up - (t - 234));
      Object.assign(S.cur, { key: 'nba:1', sport, watch: { id: 1, sport }, game: null });
      const gmOf = left => ({ id: 1, sport, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: Math.round(left % 60), awayTeamScore: 0, homeTeamScore: 0 });
      const ev = [], lat = [3.0, 2.7, 3.3, 2.9, 3.1, 2.6, 3.4, 3.0, 2.8, 3.2, 3.0, 2.9, 3.1]; let k = 0;
      if (o.alone) ev.push({ t: 2, kind: 'real', left: 598 });
      else {
        for (let t = 5; t < 134; t += 11) ev.push({ t: t + lat[k++ % lat.length], kind: 'real', left: Math.round(C(t)) }); // (Real's store: ~3 s behind, every ~11 s)
        ev.push({ t: 137 + after, kind: 'real', left: o.lagPush ?? 466 }); // (its push of the timeout's 7:46 — `after` later than its usual 3 s)
        if (up && o.realUp !== false) ev.push({ t: 183, kind: 'real', left: 466 + up });
        if (!o.realQuiet) for (let t = 236; t < end + 40; t += rGap) ev.push({ t: t + 3, kind: 'real', left: Math.round(C(t)) });
      }
      for (let t = 3; t < 134; t += 3) ev.push({ t: t + 1.3, kind: 'kalshi', at: t + 0.5, left: Math.round(C(t)) }); // (Kalshi: a change every 3 s, dated by its stamp)
      ev.push({ t: 135.3, kind: 'kalshi', at: 134.5, left: 466 }, { t: 135.3, kind: 'kalshi', at: 134.5, left: 466, stop: true }); // (one answer: the change and the stop)
      if (up && o.kalUp !== false) ev.push({ t: 181.3, kind: 'kalshi', at: 180.5, left: 466 + up });
      for (let t = 234 + kLate; t < end + 40; t += 3) ev.push({ t: t + 1.3, kind: 'kalshi', at: t + 0.5, left: Math.round(C(t)) });
      ev.sort((p, q) => p.t - q.t);
      const st = { flip: false, hist: [], used: 0, ignored: 0, brk: 0, name: 'kalshi' }, out = []; let i = 0;
      for (let t = 1; t < end; t += 1) {
        NOW = base + t * 1000;
        while (i < ev.length && ev[i].t <= t) { const e = ev[i++], at = base + e.t * 1000;
          if (e.kind === 'real') { S.cur.game = gmOf(e.left); S.cur.gameAt = at; S.noteObs(S.cur.game, at, 'store'); }
          else if (S.cur.game) S.extSee('kalshi', { state: 'in', period: 2, left: e.left, brk: false, a: 0, h: 0, ...(e.stop ? { stop: true } : null) }, base + e.at * 1000, st); }
        if (S.cur.game && t >= 120) { const c = S.clockNow(NOW); out.push({ t, truth: C(t), left: c && Math.round(c.left * 10) / 10, from: c && c.from, stopped: c && c.stopped }); }
      }
      const lg = S.extLags(base + 200000), own = S.clockObs.filter(x => x.key === 'nba:1');
      return { out, lag: lg.kalshi, sparse: !S.clockEst(own, base + 200000, sport).dense };
    };
    for (const after of [0.3, 0.5, 0.8]) {
      const r = mixRun(after), during = r.out.filter(x => x.t >= 136 && x.t < 234);
      check(`(the mix: Real's store sparse, Kalshi's lag learnt — ${after} s: Real's own 7:46, moved onto the reference's time, the newest sighting, just after the stop)`, r.sparse && r.lag != null && Math.abs(r.lag + 2.5) < 0.6 && during.some(x => x.from === 'real'), [r.sparse, r.lag]);
      check(`…the clock held at 7:46, known stopped, every second of the 100 s timeout (Real's push ${after} s after the stop)`, during.length === 98 && during.every(x => x.left === 466 && x.stopped === true), during.filter(x => !(x.left === 466 && x.stopped === true)).slice(0, 4));
      const res = r.out.filter(x => x.t >= 238);
      check(`…play on again: Kalshi's change to 7:44 (in at 237.3) ends the hold at once — the clock from 7:44 on, never back up to 7:46 (${after} s)`, res.length > 10 && res[0].left <= 464.05 && res.every(x => x.left <= 464.05), res.slice(0, 3));
    }
    { // clockEst itself: a sighting a few tenths below the stop (another stream's clock in tenths) keeps the hold, at the stop's own value; one
      // a second below ends it (a newer sighting from any stream showing the clock moving down)
      const S = load(NAMES, {}), o = (left, t, stop) => ({ key: 'nba:1', period: 2, left, at: 1e12 + t * 1000, src: 'store', ...(stop ? { stop: true } : null) });
      const base = [o(472, 0), o(470, 2), o(468, 4), o(466, 6), o(466, 6, true)];
      const tenths = S.clockEst([...base, o(465.7, 6.5), o(466.2, 8)], 1e12 + 60000, 'nba'), down = S.clockEst([...base, o(465, 8)], 1e12 + 60000, 'nba');
      check('…clockEst: after the stop, sightings 0.3 s below and 0.2 s above it keep the hold — at the stop\'s own 7:46, known stopped; one a whole second below ends it (the clock no longer held at 7:46)', tenths.left === 466 && tenths.state === 'stopped' && tenths.running === false && down.left <= 465 && down.state !== 'stopped', [tenths, down]);
      // a correction during the stop (the mix's sightings: `from` says whose): Kalshi's own sighting showing more time raises the hold at once
      // (no lag between it and its stop); another stream's just after the stop is its lag (never taken), more than 5 s after it a correction
      const k = (left, t, stop, from = 'kalshi') => ({ key: 'nba:1', period: 2, left, at: 1e12 + t * 1000, src: 'store', from, ...(stop ? { stop: true } : null) });
      const kb = [k(472, 0), k(470, 2), k(468, 4), k(466, 6), k(466, 6, true)], at60 = 1e12 + 60000;
      const own = S.clockEst([...kb, k(468, 8)], at60, 'nba'), lagged = S.clockEst([...kb, k(468, 6.6, false, 'real')], at60, 'nba'), late = S.clockEst([...kb, k(469, 30, false, 'real')], at60, 'nba'), on = S.clockEst([...kb, k(468, 8), k(467, 50)], at60, 'nba');
      check('…clockEst, a correction during the stop: Kalshi\'s own 7:48 2 s after its stop — held at 7:48; Real\'s 7:48 0.6 s after it (its lag) — still 7:46; Real\'s 7:49 24 s after it — held at 7:49; all known stopped; after Kalshi\'s 7:48, its 7:47 ends the hold (play on again: tested against the raised value)',
        own.left === 468 && own.state === 'stopped' && lagged.left === 466 && lagged.state === 'stopped' && late.left === 469 && late.state === 'stopped' && !own.running && !late.running && on.state === 'running' && on.left < 467, [own, lagged, late, on]);
      // a raise taken back: a value a second back (Kalshi's own, then its next answer — or Real's — at the stop's value again) is no restart
      // (read as one, the clock ran through the rest of the timeout); a sighting below the stop's value after it still ends the hold
      const back = S.clockEst([...kb, k(467, 8), k(466, 14, false, 'real')], at60, 'nba'), backOwn = S.clockEst([...kb, k(467, 8), k(466, 10)], at60, 'nba');
      const steps = S.clockEst([...kb, k(468, 8), k(470, 10), k(468, 12)], at60, 'nba'), backDown = S.clockEst([...kb, k(467, 8), k(466, 14, false, 'real'), k(465, 20, false, 'real')], at60, 'nba');
      check('…clockEst, a raise taken back: Kalshi\'s 7:47 2 s after its stop, then Real\'s 7:46 (or Kalshi\'s own) — held at 7:46 again, known stopped, not play on again; raised to 7:48 and 7:50, then 7:48 — held at 7:48; a sighting below 7:46 after the take-back still ends the hold',
        back.left === 466 && back.state === 'stopped' && !back.running && backOwn.left === 466 && backOwn.state === 'stopped' && steps.left === 468 && steps.state === 'stopped' && backDown.state !== 'stopped' && backDown.left <= 465, [back, backOwn, steps, backDown]);
      // 1.30.1 review: the take-back only within 8 s of the raise — Kalshi's 7:47 (raised), then play on again from 7:47: its first answer
      // after the restart, 7:46 about a minute later, is the clock running down through the stop's value, never the raise taken back
      const later = S.clockEst([...kb, k(467, 8), k(466, 62)], 1e12 + 64000, 'nba'), soon = S.clockEst([...kb, k(467, 8), k(466, 15.5)], at60, 'nba');
      check('…clockEst, the take-back only within 8 s of the raise: Kalshi\'s 7:47 2 s after its stop, its 7:46 54 s later — play on again (not held, running at 7:46 or below); its 7:46 7.5 s after the raise — still taken back (held at 7:46, stopped)',
        // (1.69.0 (L2) — the user, Dec 17 2026: "time just goes up and down": in a stop-heavy spell of a basketball game — here the clock
        //  ran under 0.3 of the time lately, after the 54 s stop — play on again runs at most a second past the newest sighting, then
        //  waits for the next one rather than running on; before 1.69 it ran on)
        later.state !== 'stopped' && later.left <= 466 && (later.running !== false || later.left === 465) && soon.left === 466 && soon.state === 'stopped', [later, soon]);
      // two timeouts in one period, the first still among the sightings kept: the newest stop decides (taking the oldest, the first stop's
      // hold ends at 7:41 and the second timeout is run through)
      const two = [o(472, 0), o(470, 2), o(468, 4), o(466, 6), o(466, 6, true), o(461, 108), o(459, 110), o(455, 114), o(451, 118), o(449, 120), o(449, 120, true)];
      const e130 = S.clockEst(two, 1e12 + 130000, 'nba'), e200 = S.clockEst(two, 1e12 + 200000, 'nba'), down2 = S.clockEst([...two, o(448, 125)], 1e12 + 130000, 'nba');
      check('…clockEst, two timeouts in one period (7:46 at 6 s, 7:29 at 120 s, the first still among the sightings): the newest stop decides — held at 7:29, known stopped, at 130 s and at 200 s; a sighting a whole second below it ends that hold',
        e130.left === 449 && e130.state === 'stopped' && e130.running === false && e200.left === 449 && e200.state === 'stopped' && e200.running === false && down2.left <= 448 && down2.state !== 'stopped', [e130, e200, down2]);
    }
    // a correction during the timeout (the officials put 5 s back: 7:46 → 7:51 at 180): held at 7:51 from the sighting that shows it, known
    // stopped; play on again at 234 from 7:51 — the clock within a second and a half of the play's from the first sighting after it
    for (const [name, o] of [['in the mix: Kalshi\'s 7:51 (at 180.5) and Real\'s own (183)', {}], ['Kalshi\'s stream alone', { alone: true }], ['in the mix, Real\'s own push of 7:51 alone showing it (183 — more than 5 s after the stop)', { kalUp: false }]]) {
      const r = mixRun(0.5, { up: 5, ...o }), from = o.kalUp === false ? 184 : 182, held = r.out.filter(x => x.t >= from && x.t < 234), next = r.out.filter(x => x.t >= 238 && x.t < 250);
      check(`a correction during the timeout (7:46 → 7:51 at 180), ${name}: held at 7:51, known stopped, from ${from} to the restart — then on from the next sighting, within 1.5 s of the play's clock`,
        held.length === 234 - from && held.every(x => x.left === 471 && x.stopped === true) && next.length === 12 && next.every(x => Math.abs(x.left - x.truth) <= 1.5 && !x.stopped), [held.filter(x => !(x.left === 471 && x.stopped)).slice(0, 3), next.filter(x => !(Math.abs(x.left - x.truth) <= 1.5 && !x.stopped)).slice(0, 3)]);
    }
    for (const after of [0.3, 0.8]) {
      const r = mixRun(after, { lagPush: 468 }), during = r.out.filter(x => x.t >= 136 && x.t < 234);
      check(`…Real's own push of 7:48 (its clock before the timeout, ~3 s behind) landing ${after} s after the stop on the reference's time: still held at 7:46, known stopped, every second of the timeout — another stream's sighting just after the stop showing more time is its lag, never a correction`,
        during.length === 98 && during.every(x => x.left === 466 && x.stopped === true), during.filter(x => !(x.left === 466 && x.stopped === true)).slice(0, 4));
    }
    const rq = mixRun(0.5, { kalshiQuiet: true }), at239 = rq.out.filter(x => x.t >= 239), at250 = rq.out.filter(x => x.t >= 250);
    check('…Kalshi quiet after the timeout: Real\'s own push of 7:44 (in at 239, moved onto the reference\'s time) ends the hold at once — the clock from 7:44, never back up to 7:46, and running on from Real\'s next push',
      rq.out.filter(x => x.t >= 136 && x.t < 234).every(x => x.left === 466 && x.stopped) && at239.length > 10 && at239[0].left <= 464.05 && at239.every(x => x.left <= 464.05) && at250.length > 5 && at250.every(x => x.left <= 453.05 && !x.stopped), [at239.slice(0, 2), at250.slice(0, 2)]);
    // play on again, Kalshi slow to say so (its 6 s asking while the flag was on, a slow answer): Real's own 7:44 (in at 239) ends the hold,
    // and with no pair of sightings after it yet the clock runs on from it at once — never shown stopped while play is on, until Kalshi speaks
    for (const [rg, kl] of [[11, 8], [20, 25]]) {
      const r = mixRun(0.5, { realGap: rg, kLate: kl, to: 270 }), w = r.out.filter(x => x.t >= 240 && x.t < 234 + kl + 2);
      check(`…Kalshi's first change ${kl} s after play is on again, Real's own store pushing every ${rg} s: from Real's 7:44 on the clock runs — never shown stopped, within 2.5 s of the play's clock until Kalshi speaks`,
        w.length === kl - 4 && w.every(x => !x.stopped && Math.abs(x.left - x.truth) <= 2.5), w.filter(x => x.stopped || Math.abs(x.left - x.truth) > 2.5).slice(0, 4));
    }
  }

  // ============ 4. finding the game ============
  {
    const S = load(NAMES, {});
    const slim = lg => FX.lists[lg].map(m => ({ id: m.id, type: m.type, title: m.title, start_date: m.start_date, league: m.details.league }));
    const side = (key, name, alt = []) => ({ key, name, city: '', full: '', short: '', alt });
    const p1 = S.kalshiPick(slim('NBA'), { sport: 'nba', start: Date.parse('2026-11-22T00:30:00Z'), a: side('CHI', 'Bulls'), h: side('MIA', 'Heat') });
    check('NBA by key and nickname alone (Real\'s CHI "Bulls" @ MIA "Heat" — the list\'s "CHI Bulls at MIA Heat"; the Knicks\' game at the same hour left alone)', p1 && p1.id === FX.lists.NBA[0].id && !p1.flip, p1);
    const p2 = S.kalshiPick(slim('NBA'), { sport: 'nba', start: Date.parse('2026-11-22T03:00:00Z'), a: side('LAL', 'Lakers'), h: side('DEN', 'Nuggets') });
    check('…the Lakers, not the Clippers, at the same hour ("LA Lakers at DEN Nuggets", not "LA Clippers at UTA Jazz")', p2 && p2.id === FX.lists.NBA[4].id, p2);
    const mq = { sport: 'ncaaw', start: Date.parse(FX.game.start), a: side('HBV', 'Gulls', ['Harborview', 'Harborview Gulls']), h: side('RDG', 'Rams', ['Ridgeline', 'Ridgeline Rams']) };
    const p3 = S.kalshiPick(slim('NCAAWB'), mq);
    check('college by its full name (Harborview Gulls less the nickname: "Harborview at Ridgeline")', p3 && p3.id === MID, p3);
    check('…the nicknames alone: none (unsure, not a guess)', S.kalshiPick(slim('NCAAWB'), { ...mq, a: side('HBV', 'Gulls'), h: side('RDG', 'Rams') }) === null);
    const men = [...slim('NCAAMB'), ...slim('NCAAWB')]; // (a list answer holding the other league's games too)
    check('…never the other league: the women\'s game is no men\'s game, whatever the list holds', S.kalshiPick(men, { ...mq, sport: 'ncaam' }) === null && S.kalshiPick(men, mq)?.id === MID);
    const wb = { sport: 'ncaaw', start: Date.parse('2026-11-22T20:00:00Z'), a: side('WBK', 'Wolves', ['Westbrook', 'Westbrook Wolves']), h: side('HBV', 'Gulls', ['Harborview', 'Harborview Gulls']) };
    check('…nor the other way: Westbrook at Harborview is a men\'s game — not found for the women\'s', S.kalshiPick(men, wb) === null && S.kalshiPick(men, { ...wb, sport: 'ncaam' })?.id === FX.lists.NCAAMB[0].id);
    check('within 6 hours of Real\'s start only (5 h off: found; 7 h off: none)', S.kalshiPick(slim('NCAAWB'), { ...mq, start: mq.start + 5 * 3600e3 })?.id === MID && S.kalshiPick(slim('NCAAWB'), { ...mq, start: mq.start + 7 * 3600e3 }) === null);
    const twin = [...slim('NCAAWB'), { ...slim('NCAAWB').find(m => m.id === MID), id: '00000000-0000-4000-8000-000000000000' }];
    check('two equally good games: none rather than a guess', S.kalshiPick(twin, mq) === null);
    const flip = S.kalshiPick(slim('NCAAWB'), { ...mq, a: mq.h, h: mq.a });
    check('the sides the other way round (a neutral site Real lists the other way): found, flipped', flip && flip.id === MID && flip.flip === true, flip);
    // the two safeguards against a wrong game (made-up schools): each check fails if its safeguard is taken out of kalshiPick
    const mk1 = (n, title, start = '2026-11-21T19:00:00Z') => ({ id: `f1c70000-0000-4000-8000-0000000007${String(n).padStart(2, '0')}`, type: 'basketball_game', title, start_date: start, league: 'NCAAWB' });
    const nf = { sport: 'ncaaw', start: Date.parse('2026-11-21T19:00:00Z'), a: side('NFD', 'Owls', ['Northfield', 'Northfield Owls']), h: side('LKM', 'Lakers', ['Lakemont', 'Lakemont Lakers']) };
    const stGame = mk1(1, 'Northfield St. at Lakemont'), ownGame = mk1(2, 'Northfield at Riverton', '2026-11-21T21:00:00Z');
    check('neither side may fit another listed game better: "Northfield St. at Lakemont" (Northfield only near — 2 — Lakemont whole — 4: 6 together) is no Northfield @ Lakemont while Northfield\'s own game ("Northfield at Riverton", a whole fit) is listed — none; alone it is the best there is',
      S.kalshiPick([stGame, ownGame], nf) === null && S.kalshiPick([stGame], nf)?.id === stGame.id && S.kalshiPick([ownGame, stGame], nf) === null);
    const stHome = mk1(4, 'Northfield at Lakemont St.'), lkmGame = mk1(5, 'Riverton at Lakemont', '2026-11-21T21:00:00Z');
    check('…the home side the same: "Northfield at Lakemont St." (Lakemont only near — 2) is no Northfield @ Lakemont while Lakemont\'s own game ("Riverton at Lakemont", a whole fit) is listed — none; alone it is the best there is',
      S.kalshiPick([stHome, lkmGame], nf) === null && S.kalshiPick([lkmGame, stHome], nf) === null && S.kalshiPick([stHome], nf)?.id === stHome.id);
    const loose = mk1(3, 'Northfield St. at Lakemont St.');
    check('…and both sides together 6+: "Northfield St. at Lakemont St." (each side only near — 2 + 2) is not Northfield @ Lakemont — none, though nothing else is listed',
      S.kalshiPick([loose], nf) === null && S.kalshiPick([loose], { ...nf, a: side('NFS', 'Owls', ['Northfield St.', 'Northfield St. Owls']) })?.id === loose.id);
    const five = mk1(6, 'Northfield St. at Lakeside Lakers');
    check('…5 is not 6: "Northfield St. at Lakeside Lakers" (Northfield near — 2 — and the same nickname at another school — 3) is not Northfield @ Lakemont — none, though nothing else is listed (with Northfield whole — 4 + 3 — it is the best there is)',
      S.kalshiPick([five], nf) === null && S.kalshiPick([mk1(7, 'Northfield at Lakeside Lakers')], nf)?.fits?.join() === '4,3');
    // the sides from Real's game and the readings' names (a name both share left out)
    Object.assign(S.cur, { sport: 'ncaaw', game: wg(), data: { sport: 'ncaaw', names: { a: [...W_NAMES.a, 'Big East'], h: [...W_NAMES.h, 'Big East'] } }, preds: {} });
    const sides = S.kalshiSides();
    check('Real\'s sides for the matcher: its key and nickname, every name the readings know, the full name found — "Big East", on both sides, left out', sides.a.key === 'HBV' && sides.a.name === 'Gulls' && sides.a.full === 'Harborview Gulls' && !sides.a.alt.includes('Big East') && sides.h.alt.includes('Ridgeline'), sides);
    check('Kalshi\'s clock read carefully: "7:13" 433, "08:17" 497, "00:37.50" 37.5, "0:00" 0; "", "halftime", "9:75", null → none', S.kalshiSecs('7:13') === 433 && S.kalshiSecs('08:17') === 497 && S.kalshiSecs('00:37.50') === 37.5 && S.kalshiSecs('0:00') === 0 && [ '', 'halftime', '9:75', null, undefined, '12' ].every(x => S.kalshiSecs(x) === null));
    check('…its periods as Real\'s: quarters (NBA, WNBA, women\'s college), halves (men\'s college), overtime after them; a quarter in men\'s college is not its way of counting', S.kalshiPeriod(3, 'quarter', 'ncaaw') === 3 && S.kalshiPeriod(2, 'half', 'ncaam') === 2 && S.kalshiPeriod(1, 'overtime', 'nba') === 5 && S.kalshiPeriod(5, 'overtime', 'nba') === 5 && S.kalshiPeriod(1, 'overtime', 'ncaam') === 3 && S.kalshiPeriod(3, 'quarter', 'ncaam') === null && S.kalshiPeriod(0, 'quarter', 'nba') === null);
  }

  // ============ 5. the score check, the flip, a match dropped ============
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm });
    setGame(S, wg({ awayTeam: { key: 'RDG', name: 'Rams' }, homeTeam: { key: 'HBV', name: 'Gulls' }, awayTeamScore: 51, homeTeamScore: 58 }), { a: W_NAMES.h, h: W_NAMES.a });
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi;
    pollAll(S, gm, FX.tx.slice(0, 6));
    check('the flip: Real lists Ridgeline as away (a neutral site the other way round) — Kalshi\'s home score read as Real\'s away score, the sightings taken', st.flip === true && st.used === 3 && st.ignored === 0, [st.flip, st.used, st.ignored]);
  }
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm });
    setGame(S, wg({ awayTeamScore: 60, homeTeamScore: 70 }));
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi;
    const polls = []; for (let i = 0; i < 36; i++) { const p = mk(FX.tx[0], { period_remaining_time: mmK(276 - i), last_updated_ts: FX.tx[0].body.live_data.details.last_updated_ts + 2 * i }); p.recv = FX.tx[0].recv + 2000 * i; p.took = 80; polls.push(p); }
    pollAll(S, gm, polls.slice(0, 33));
    check('a score that disagrees with Real\'s (58-51 against 60-70): each sighting set aside — none reaches the clock', S.extObs.kalshi.length === 0 && st.ignored === 33 && st.phase === 'poll', [st.ignored, st.phase]);
    pollAll(S, gm, polls.slice(33, 34));
    check('…34 sightings in a row set aside for the score (20 before 1.66 (c): the same time at its answers every 1.2 s), with Real\'s total 6+: not this game — the match dropped, nothing more asked', st.phase === 'none' && /score kept disagreeing/.test(st.why) && st.id === null, [st.phase, st.why]);
    const n = gm.kalshi.length; tick(S, 10);
    check('…and nothing more is asked', gm.kalshi.length === n);
  }
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm });
    setGame(S, wg({ awayTeamScore: 1, homeTeamScore: 2 }));
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi;
    const polls = []; for (let i = 0; i < 22; i++) { const p = mk(FX.tx[0], { period_remaining_time: `4:${String(36 - i).padStart(2, '0')}`, last_updated_ts: FX.tx[0].body.live_data.details.last_updated_ts + 2 * i }); p.recv = FX.tx[0].recv + 2000 * i; p.took = 80; polls.push(p); }
    pollAll(S, gm, polls);
    check('…but not while Real\'s total is under 6 (the very start: a score both still have to settle)', st.phase === 'poll' && st.ignored === 22);
  }
  {
    // "in a row": a sighting taken between the ones set aside starts the count again — 25 set aside, one taken (Kalshi's score Real's for
    // once), 25 more: never 34 in a row, the match kept (counted across the taken one it would be 50 — dropped)
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm }); setGame(S, wg({ awayTeamScore: 60, homeTeamScore: 70 }));
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi, ts0 = FX.tx[0].body.live_data.details.last_updated_ts;
    const polls = []; for (let i = 0; i < 51; i++) { const p = mk(FX.tx[0], { period_remaining_time: mmK(276 - i), last_updated_ts: ts0 + 2 * i, ...(i === 25 ? { away_points: 60, home_points: 70 } : null) }); p.recv = FX.tx[0].recv + 2000 * i; p.took = 80; polls.push(p); }
    pollAll(S, gm, polls, { soft: true }); // (soft: a drop ends the polls — the check below says so)
    check('…"in a row": 25 set aside, one taken (Kalshi\'s score Real\'s for once), 25 more set aside — the count started again at the taken one, the match kept', st.phase === 'poll' && st.used === 1 && st.ignored === 50 && S.extObs.kalshi.length === 1, [st.phase, st.used, st.ignored]);
  }
  {
    // sightings set aside because Kalshi shows another period (a quarter ahead — the score off too) never count toward the drop
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm }); setGame(S, wg({ awayTeamScore: 60, homeTeamScore: 70 }));
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi, ts0 = FX.tx[0].body.live_data.details.last_updated_ts;
    const polls = []; for (let i = 0; i < 24; i++) { const p = mk(FX.tx[0], { period: 4, period_remaining_time: `4:${String(36 - i).padStart(2, '0')}`, last_updated_ts: ts0 + 2 * i }); p.recv = FX.tx[0].recv + 2000 * i; p.took = 80; polls.push(p); }
    pollAll(S, gm, polls, { soft: true }); // (soft: a drop ends the polls — the check below says so)
    check('…sightings set aside because Kalshi shows another period never count toward it (24 of them, the score off too): the match kept', st.phase === 'poll' && st.ignored === 24, [st.phase, st.ignored]);
  }
  for (const flipped of [false, true]) {
    // sightings set aside for another reason while the score agrees — Kalshi's clock more than a minute above Real's (a feed that stopped
    // moving: extSee's frozen-feed rule), Real's 58-51 its own — never count toward it either; the same with the sides the other way round
    // (a neutral site: Kalshi's home score is Real's away score — the flip inside the count)
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm });
    if (flipped) setGame(S, wg({ awayTeam: { key: 'RDG', name: 'Rams' }, homeTeam: { key: 'HBV', name: 'Gulls' }, awayTeamScore: 51, homeTeamScore: 58 }), { a: W_NAMES.h, h: W_NAMES.a });
    else setGame(S, wg());
    NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi, ts0 = FX.tx[0].body.live_data.details.last_updated_ts;
    const polls = []; for (let i = 0; i < 24; i++) { const p = mk(FX.tx[0], { period_remaining_time: `6:${String(50 - i).padStart(2, '0')}`, last_updated_ts: ts0 + 2 * i }); p.recv = FX.tx[0].recv + 2000 * i; p.took = 80; polls.push(p); }
    pollAll(S, gm, polls, { soft: true }); // (soft: a drop ends the polls — the check below says so)
    check(`…sightings set aside while the score agrees (Kalshi's clock 6:50 → 6:27, over a minute above Real's 4:37 — a frozen feed${flipped ? '; the sides the other way round, the flip applied in the count' : ''}) never count toward it: 24 set aside, the match kept`,
      st.flip === flipped && st.phase === 'poll' && st.ignored === 24 && st.used === 0 && S.extObs.kalshi.length === 0, [st.flip, st.phase, st.ignored, st.used]);
  }

  // ============ 6. 429, 403, 404, feeds set aside ============
  {
    reqs.length = 0; let mode = '429'; const asked = [], holds = [];
    const gm = o => { reqs.push(o.url); if (!o.url.includes(KHOST)) { o.onerror({}); return { abort() {} }; } asked.push(NOW);
      if (/milestones/.test(o.url)) { answer(o, 200, { cursor: '', milestones: FX.lists.NCAAWB }); return { abort() {} }; }
      if (mode === '429') { const r = FX.made_up.r429; answer(o, r.status, r.body, r.headers); holds.push(store.kalshiHold - NOW); return { abort() {} }; }
      const p = FX.tx[10]; answer(o, 200, p.body, `date: ${new Date(NOW).toUTCString()}\r\n`); return { abort() {} }; };
    const store = on({}), S = load(NAMES, store, { gm });
    setGame(S, wg()); NOW = FX.tx[0].recv; tick(S, 1, 0);
    const st = S.extState.get('ncaaw:501').srcs.kalshi; const t0 = NOW;
    for (let i = 0; i < 60; i++) { S.extTick(NOW, () => true); NOW += 500; }
    const live = asked.slice(1).map(t => (t - t0) / 1000);
    check('429: the whole tab held back 5 s, then 10 s, then 20 s (the next ask no sooner than the hold, nor than 1.29\'s 6 s after a failure) — and the third failure in a row rests Kalshi 5 minutes for the game', JSON.stringify(holds) === '[5000,10000,20000]' && JSON.stringify(live) === '[0,6,16]' && st.rests === 1 && st.offUntil > NOW + 250000, { holds, live });
    check('…the hold kept in storage as a time only (every tab holds back too)', typeof store.kalshiHold === 'number' && store.kalshiHold > t0);
    const S2 = load(NAMES, store, { gm }); setGame(S2, wg()); S2.cur.key = 'ncaaw:501'; const n2 = asked.length;
    NOW = store.kalshiHold - 3000; S2.extTick(NOW, () => true);
    check('…a second tab (the same storage) asks nothing while the hold lasts', asked.length === n2);
    check('…the report: "429 ×3 (backed off up to 20 s)", rested once', /429 ×3 \(backed off up to 20 s\), rested 1×/.test(S.kalshiReport().join('\n')), S.kalshiReport());
    NOW = st.offUntil + 1000; S.extTick(NOW, () => true);
    check('…after the rest, still 429: 40 s, then 60 s at most (no answer in between to clear the ladder)', holds[3] === 40000 && (() => { NOW = store.kalshiHold + 1; S.extTick(NOW, () => true); return holds[4] === 60000; })() && (() => { NOW = store.kalshiHold + 1; S.extTick(NOW, () => true); return holds[5] === 60000; })(), holds);
    NOW = Math.max(st.offUntil, store.kalshiHold) + 1000; mode = 'ok'; for (let i = 0; i < 3; i++) { S.extTick(NOW, () => true); NOW += 2100; }
    check('…after the rest an answer clears the ladder (the next 429 would wait 5 s again)', st.k.back === 0 && st.fails === 0);
    for (let r = 0; r < 2; r++) { mode = '429'; NOW = Math.max(NOW, st.offUntil + 1000, store.kalshiHold + 1); for (let i = 0; i < 200 && st.rests < r + 2; i++) { S.extTick(NOW, () => true); NOW += 1000; } }
    check('…three rests: off for the session, noted once', S.extDead.kalshi === true && Object.values(S.diag.items).filter(x => x.kind === 'An outside clock was turned off for this session' && /^Kalshi's live game data: no answer three times in a row, three times over/.test(x.detail)).length === 1 && S.kalshiOn() === false, [st.rests, S.extDead.kalshi]);
    S.extTick(NOW, () => true); NOW += 1000;
    check('…a tick later (off for the session, the game\'s Kalshi state let go): the report still says its failures were 429s and how far it backed off', !st.k && /429 ×\d+ \(backed off up to 60 s\), rested 3×/.test(S.kalshiReport().join('\n')) && /OFF for this session/.test(S.kalshiReport()[0]), S.kalshiReport());
  }
  {
    // unticked in ⚙ and ticked again: the 429 count and the back-off stay in the report (beside asked / failed, which always did)
    let n429 = 0; const gm = o => { if (!o.url.includes(KHOST)) { o.onerror({}); return { abort() {} }; }
      if (/milestones/.test(o.url)) { answer(o, 200, { cursor: '', milestones: FX.lists.NCAAWB }); return { abort() {} }; }
      n429++; const r = FX.made_up.r429; answer(o, r.status, r.body, r.headers); return { abort() {} }; };
    const store = on({}), S = load(NAMES, store, { gm }); setGame(S, wg()); NOW = FX.tx[0].recv; tick(S, 1, 0);
    for (let i = 0; i < 12 && n429 < 2; i++) tick(S, 1);
    const box = v => S.onChange({ target: { dataset: { set: 'kalshiClock' }, type: 'checkbox', checked: v } }), line = () => S.kalshiReport().join('\n');
    const before = line();
    box(false); const off = line(); tick(S, 3);
    box(true); tick(S, 2); const back = line();
    check('the 429 count kept through ⚙: "429 ×2 (backed off up to 10 s)" with it on, unticked (the game\'s Kalshi state let go) and ticked again', n429 === 2 && [before, off, back].every(x => /asked 3, answered 1, failed 2, 429 ×2 \(backed off up to 10 s\)/.test(x)) && /clock \(⚙\): off/.test(off), [before, off, back]);
  }
  {
    // three tabs on one storage: tab A's 429s hold every tab 5, 10, then 20 s; tab B's request, sent the moment A's second hold ran out
    // (as A's third), comes back 429 too — B's own ladder is at its first step (5 s), but the 20 s hold A stored is never shortened: a third
    // tab opened then asks nothing until it ends, and neither does B
    const T0 = FX.tx[0].recv, store = on({}), log = { A: [], B: [], C: [] }, heldB = [];
    const gmOf = (who, live) => o => { if (!o.url.includes(KHOST)) { o.onerror({}); return { abort() {} }; } log[who].push({ at: NOW, url: o.url });
      if (/milestones/.test(o.url)) { answer(o, 200, { cursor: '', milestones: FX.lists.NCAAWB }, `date: ${new Date(NOW).toUTCString()}\r\n`); return { abort() {} }; }
      return live(o); };
    const r429 = o => { const r = FX.made_up.r429; answer(o, r.status, r.body, r.headers); return { abort() {} }; };
    const A = load(NAMES, store, { gm: gmOf('A', r429) }), B = load(NAMES, store, { gm: gmOf('B', o => { heldB.push(o); return { abort() {} }; }) });
    for (const S of [A, B]) setGame(S, wg());
    NOW = T0; A.extTick(NOW, () => true); B.extTick(NOW, () => true); // (both find the game)
    const run = (from, to, tabs) => { for (let t = from; t < to; t += 100) { NOW = t; for (const S of tabs) S.extTick(NOW, () => true); } };
    run(T0 + 100, T0 + 16100, [A]); // (A: 429 at +0.1 — hold to +5.1 —, at +6.1 — to +16.1; B not ticking meanwhile, as a tab in the background)
    const a3 = T0 + 16100; NOW = a3; B.extTick(NOW, () => true); A.extTick(NOW, () => true); // (the hold over: B asks — its request on its way — and A asks: A's third 429)
    const stored = store.kalshiHold, liveOf = who => log[who].filter(x => /live_data/.test(x.url)), aLive = liveOf('A').length, bLive = liveOf('B').map(x => x.at);
    NOW = a3 + 600; { const o = heldB.shift(); const r = FX.made_up.r429; answer(o, r.status, r.body, r.headers); } // (B's answer: 429, B's first)
    const C = load(NAMES, store, { gm: gmOf('C', o => { answer(o, 200, clone(FX.tx[0]).body, `date: ${new Date(NOW).toUTCString()}\r\n`); return { abort() {} }; }) }); setGame(C, wg());
    run(a3 + 700, a3 + 30000, [B, C]);
    const firstC = log.C[0]?.at, nextB = log.B.filter(x => /live_data/.test(x.url))[1]?.at;
    check('three tabs, one storage: A\'s 429s held every tab 5 s, then 10 s; B\'s request, sent as A\'s second hold ran out, on its way while A got its third (20 s)', aLive === 3 && bLive.length === 1 && bLive[0] === a3 && stored === a3 + 20000, [aLive, bLive.map(x => x - T0), stored - a3]);
    check('…B\'s own 429 (its first: 5 s) never shortens the 20 s hold A stored — the stored hold the longer one, in B too', store.kalshiHold === stored && B.kalshiHold() === stored, [store.kalshiHold - a3, B.kalshiHold() - a3]);
    check('…a third tab opened meanwhile asks Kalshi nothing until that hold ends; nor does B', firstC >= stored && nextB >= stored, [firstC - a3, nextB - a3]);
  }
  {
    reqs.length = 0; const gm = kalshiGm({ list: (o) => { const r = FX.made_up.r403; answer(o, r.status, r.body, r.headers); } });
    const store = on({}), S = load(NAMES, store, { gm });
    setGame(S, wg()); NOW = FX.tx[0].recv; tick(S, 60);
    check('a 403 with no body (Kalshi\'s CDN refusing the request): one GET, then off for this version — never asked again, never worked around', gm.kalshi.length === 1 && store.kalshiOff === 'test' && S.kalshiOn() === false && Object.keys(gm.kalshi[0]).sort().join(',') === KEYS, [gm.kalshi.length, store.kalshiOff]);
    check('…the flag is the version only (no data); one 🔧 line', JSON.stringify(store.kalshiOff) === '"test"' && Object.values(S.diag.items).filter(x => /turned off for this version/.test(x.kind)).length === 1);
    const S2 = load(NAMES, store, { gm }); setGame(S2, wg()); tick(S2, 10);
    check('…a tab opened later on the same version asks nothing either; ⚙ says so', gm.kalshi.length === 1 && /Off for this version: Kalshi refused the panel's request \(403\)/.test(S2.settingsHtml()));
    check('…the report says it', /OFF for this version — Kalshi refused the request \(403\)/.test(S.kalshiReport()[0]), S.kalshiReport()[0]);
  }
  {
    reqs.length = 0; const gm = kalshiGm({ list: (o) => { const r = FX.made_up.r403body; answer(o, r.status, r.body, r.headers); } });
    const store = on({}), S = load(NAMES, store, { gm }); setGame(S, wg()); NOW = FX.tx[0].recv; tick(S, 1);
    check('…a 403 with a body is an ordinary failure (not off for the version)', !store.kalshiOff && S.extState.get('ncaaw:501').srcs.kalshi.failed === 1);
  }
  {
    reqs.length = 0; let n404 = 0; const gm = kalshiGm({ live: o => (/live_data\/milestone/.test(o.url) ? (n404++, FX.made_up.r404) : clone(FX.tx[0])) });
    const S = load(NAMES, on({}), { gm }); setGame(S, wg()); NOW = FX.tx[0].recv - 3000; tick(S, 4, 1500);
    const live = gm.kalshi.slice(1).map(o => o.url.replace(`https://${KHOST}/trade-api/v2`, ''));
    check('404 on the documented path: the older path once (basketball_game), and on from there', n404 === 1 && live[0] === `/live_data/milestone/${MID}` && live[1] === `/live_data/basketball_game/milestone/${MID}` && S.extObs.kalshi.length === 1, live);
  }
  for (const [name, fx, why] of [['opticodds', FX.optic, /no clock the panel can date/], ['genius', FX.genius, /no clock the panel can date/]]) {
    reqs.length = 0; const q = [clone(fx)], gm = kalshiGm({ queue: q }); delete q[0].recv;
    // (the fixture's milestone id is another game's: answered as this one's)
    q[0].body.live_data.milestone_id = MID;
    const S = load(NAMES, on({}), { gm }); setGame(S, wg()); NOW = FX.tx[0].recv - 3000; tick(S, 1, 0); tick(S, 12);
    const st = S.extState.get('ncaaw:501').srcs.kalshi;
    check(`a feed whose clock can't be dated (${name}): set aside for the game after one answer — no sighting, nothing more asked`, st.phase === 'none' && why.test(st.why) && S.extObs.kalshi.length === 0 && gm.kalshi.length === 2, [st.phase, gm.kalshi.length]);
    if (name === 'genius') check('…genius (a feed with its own running flag): one 🔧 line, without the feed\'s name', Object.values(S.diag.items).some(x => /feed the panel doesn't read yet/.test(x.kind) && !/genius/i.test(x.kind + x.detail)));
  }
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const S = load(NAMES, on({}), { gm }); setGame(S, wg()); NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    pollAll(S, gm, [clone(FX.delayed)]);
    check('an answer Kalshi itself flags as delayed (live_data_delayed): set aside', S.extObs.kalshi.length === 0 && S.extState.get('ncaaw:501').srcs.kalshi.ignored === 1);
  }

  // ============ 7. whose clock — never a figure for Kalshi ============
  {
    const S = load(NAMES, {});
    check('whose clock, led by Kalshi\'s: "the clock from Kalshi\'s live game data" — nothing more', S.clockWho({ from: 'kalshi', kal: true, behind: 3.2, moved: 2, refFrom: 'kalshi' }) === "the clock from Kalshi's live game data");
    check('…Real\'s own or ESPN\'s moved onto Kalshi\'s time: whose, without a figure', S.clockWho({ from: 'real', kal: true, behind: 3, refFrom: 'kalshi' }) === "Real's own clock" && S.clockWho({ from: 'espn', kal: true, moved: 6, behind: 3, refFrom: 'kalshi' }) === "the clock from ESPN's scoreboard");
    check('…the others exactly as 1.29 (figures for the NHL\'s feed, ESPN, the NBA\'s)', S.clockWho({ from: 'espn', moved: 6, behind: 3, refFrom: 'nhl' }) === "the clock from ESPN's scoreboard, moved on ~6 s to the NHL's feed's time — Real's scoreboard ~3 s behind it" && S.clockWho({ from: 'real', behind: 4 }) === "Real's own clock, moved on ~4 s to the outside clock's time (Real's scoreboard runs ~4 s behind it)");
    // end to end: Kalshi's lag learnt, the clock it leads has no figures
    const S2 = load(['clockNow', 'noteObs', 'extSee', 'cur', 'clockObs', 'settings', 'extObs', 'clockWho', 'extLags'], {}); S2.settings.kalshiClock = true;
    const T = truth('nba', 4), ev = [...streams('nba', 4, 'sparse', T), ...kalshiStream(4, T)].sort((a, b) => a.t - b.t), base = 1.75e12;
    Object.assign(S2.cur, { key: 'nba:94', sport: 'nba', watch: { id: 94, sport: 'nba' }, game: null });
    const sts = { espn: { flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, kalshi: { flip: false, hist: [], used: 0, ignored: 0, brk: 0 } };
    let i = 0; const whos = new Set(), froms = new Set();
    for (let t = 1; t < 600; t++) {
      while (i < ev.length && ev[i].t <= t) { const e = ev[i++], at = base + e.t * 1000; if (e.kind === 'real') { S2.cur.game = { id: 94, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: Math.floor(e.left / 60), timeRemainingSeconds: Math.round(e.left % 60), awayTeamScore: 0, homeTeamScore: 0 }; S2.noteObs(S2.cur.game, at, e.src); } else if (S2.cur.game) S2.extSee(e.kind, { state: 'in', period: 2, left: e.left, brk: false, a: 0, h: 0, ...(e.stop ? { stop: true } : null) }, e.kind === 'kalshi' ? base + e.at * 1000 : at, sts[e.kind]); }
      const c = S2.cur.game && S2.clockNow(base + t * 1000); if (c && c.kal) { whos.add(S2.clockWho(c)); froms.add(c.from); }
    }
    check('…in a simulated game where Kalshi\'s lag behind Real is learnt: the clock led by it (or moved onto its time) says whose, never a number', whos.size > 0 && [...whos].every(w => !/\d/.test(w)) && S2.extLags(base + 599000).kalshi != null, [...whos]);
  }

  // ============ 8. ⚙: the checkbox, its words, turning it off ============
  {
    const store = {}, S = load(NAMES, store);
    const html = S.settingsHtml();
    check('⚙: a checkbox "Kalshi\'s live game clock", off by default', /<input type="checkbox" data-set="kalshiClock" > Kalshi's live game clock/.test(html), (html.match(/[^\n]*kalshiClock[^\n]*/) || [''])[0].slice(0, 200));
    check('…with Kalshi\'s terms in plain words under it, exactly', S.KALSHI_NOTE === "Kalshi's API terms allow its use only to help your own trading on Kalshi (as a Kalshi member). Turn it on only if you use these live lines for your own Kalshi trades. Read only while a live line is on screen; nothing of Kalshi's is kept, sent to Claude, Edge or anyone." && html.includes(S.KALSHI_NOTE));
    S.onChange({ target: { dataset: { set: 'kalshiClock' }, type: 'checkbox', checked: true } });
    check('…ticked: saved (and mirrored for a 1.27 tab — settingsNew)', store.settings.kalshiClock === true && store.settingsNew.kalshiClock === true && S.kalshiOn() === true);
    if (OLD) {
      const O = load(['settings', 'saveSettings'], store, { src: OLD }); O.settings.minConf = 70; O.saveSettings();
      check('…a tab still on 1.29.1 saving its own settings never turns it off', store.settings.kalshiClock === true && store.settings.minConf === 70 && S.setNow('kalshiClock') === true);
      const S3 = load(NAMES, store); S3.onChange({ target: { dataset: { set: 'kalshiClock' }, type: 'checkbox', checked: false } });
      O.settings.minConf = 65; O.saveSettings();
      check('…nor back on after this version turned it off', store.settings.kalshiClock === false && S.setNow('kalshiClock') === false);
    }
  }
  {
    reqs.length = 0; const gm = kalshiGm({ hold: true }), store = on({}), S = load(NAMES, store, { gm });
    setGame(S, wg()); NOW = FX.tx[0].recv; tick(S, 1);
    check('(a request in flight)', gm.kalshi.length === 1 && !gm.held[0].aborted);
    S.onChange({ target: { dataset: { set: 'kalshiClock' }, type: 'checkbox', checked: false } });
    check('turning it off in ⚙ while a request is in flight: that request dropped (aborted) at once — by the change itself, before any tick', gm.held[0].aborted === true && S.extObs.kalshi.length === 0);
    tick(S, 30);
    check('…and nothing more asked', gm.held[0].aborted === true && gm.kalshi.length === 1);
  }
  {
    reqs.length = 0; const q = [], gm = kalshiGm({ queue: q }); gm.q = q;
    const store = on({}), S = load(NAMES, store, { gm }); setGame(S, wg()); NOW = FX.tx[0].recv - 3000; tick(S, 1, 0);
    pollAll(S, gm, FX.tx.slice(0, 6));
    check('(on: sightings in memory)', S.extObs.kalshi.length === 3);
    store.settings = { ...store.settings, kalshiClock: false }; // (another tab turned it off)
    const n = gm.kalshi.length; tick(S, 10);
    check('…turned off in another tab: at the next tick nothing more is asked and every Kalshi sighting is forgotten', gm.kalshi.length === n && S.extObs.kalshi.length === 0, [gm.kalshi.length - n, S.extObs.kalshi.length]);
  }
  { // 1.30.1 review: Kalshi's league lists and a half-read search kept 10 minutes at most, whatever is on screen (kalshiPrune, every second
    // from extTick before its gate) — they used to stay in tab memory until the next search of that league and day
    const S = load(['kalshiPrune', 'kalshiLists', 'extState', 'cur', 'KALSHI_LIST_MS'], {}), t0 = 1e12;
    S.kalshiLists.set('NBA|2026-12-05', { at: t0, from: 0, to: Infinity, list: [{ id: 'x' }] }); S.kalshiLists.set('NBA|2026-12-06', { at: t0 + 300000, from: 0, to: Infinity, list: [] });
    const G = (key, find) => ({ key, srcs: { kalshi: { k: { find } } } });
    S.extState.set('nba:1', G('nba:1', { ck: 'a', at: t0, list: [], pages: 1, cursor: 'c' })); S.extState.set('nba:2', G('nba:2', { ck: 'b', at: t0 + 590000, list: [], pages: 1, cursor: 'c' })); S.extState.set('nba:3', G('nba:3', { ck: 'c', at: t0 + 590000, list: [], pages: 0, cursor: null }));
    S.cur.key = 'nba:2';
    S.kalshiPrune(t0 + 599000);
    check('…kalshiPrune at 9:59: both lists kept; a half-read search of a game not on screen dropped, the one on screen kept', S.kalshiLists.size === 2 && S.extState.get('nba:1').srcs.kalshi.k.find === null && S.extState.get('nba:3').srcs.kalshi.k.find === null && !!S.extState.get('nba:2').srcs.kalshi.k.find, [S.kalshiLists.size]);
    S.kalshiPrune(t0 + S.KALSHI_LIST_MS + 1000);
    check('…at 10:01: the list read at 0:00 gone, the one read at 5:00 kept', !S.kalshiLists.has('NBA|2026-12-05') && S.kalshiLists.has('NBA|2026-12-06'), [...S.kalshiLists.keys()]);
    S.kalshiPrune(t0 + 300000 + S.KALSHI_LIST_MS); S.kalshiPrune(t0 + 590000 + S.KALSHI_LIST_MS);
    check('…and 10 minutes after each was read, nothing of Kalshi\'s is left in the tab: no list, no half-read search (the game on screen\'s too)', S.kalshiLists.size === 0 && S.extState.get('nba:2').srcs.kalshi.k.find === null, [S.kalshiLists.size]);
    S.extState.clear(); S.kalshiLists.clear();
  }
  Date.now = realNow;
  done();
})();
