// 1.28 final — the release review's last round, one section a finding (Real and Claude here are stand-ins: made-up answers shaped like
// theirs; GET only to Real, never more than two of its reads in flight):
//  1. ⚙ "take longer on pre-game readings" (deep) turned off stays off after a 1.27 tab writes its whole settings copy (SET_NEW).
//  2. Coming back to a game whose reading is still with Claude follows that reading (run() takes it up again — its stage list, its Cancel,
//     its own save) instead of gathering and paying for a second one; Cancel works on it.
//  3. The background never reads a game the panel is reading (fgReading — the same tab once you moved on, or another tab), never gathers on
//     once a panel starts reading it ('taken': no attempt, tried again once the mark is gone).
//  4. A background job stopped for something that is no attempt (Real's sign-in gone, the lease, the panel's reads) goes back on its queue:
//     a deep reading you left is read once Real signs in again.
//  5. The budget: the deep readings still with Claude are held (spendHeld) and counted by the other gates (readPlan, bgGate); an automatic
//     deep reading's extra calls (the ask with more room, the check step) are made only while its share of the budget has room.
//  6. The board's progress counts only the games the background takes up; the group's games past its 8 say so.
//  7. The Projections tab: an in-game reading saved without Real's box at its moment (1.27.1, or a box without that number) shows its team
//     numbers as read — or counts from its team pick's at0 — never a guess that disagrees with the reading at its own moment.
//  8. The panel's own 1st Half Total line is priced from the reading's own 1st half (period_points), not the whole game's even share.
//  9. (round 2) The board while the panel reads one of the group's games (its mark, fgReading — this tab or another): "reading… (in the
//     panel)", never "not read", and the progress line counts it done only once it is saved.
// 10. (round 2) The deep readings still with Claude (their holds) only pause the background: the group's queue is kept and read once they
//     are back, the board says what it waits for (never "budget spent"), a gathering isn't thrown away for them (it waits; past BG_WAIT it
//     goes back on its queue), and a deep reading you leave is handed on — never refused by its own hold.
// 11. (round 3) A deep reading's check step skipped for the budget says so on its stage list — never "✓ Numbers agree". A spend hold is a
//     heartbeat: written again every minute while its tab reads (a long Claude call keeps it), taken out when the page goes (pagehide), and
//     one not written for four minutes is a tab gone (closed, reloaded) — no hour of "another reading is with Claude" and standard readings.
const { load, check, done } = require('./_script');
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: Real's spacing moves it on, a test moves it past a mark's life)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 20000) => { const t0 = realNow(); while (!fn()) { if (realNow() - t0 > ms) return false; await sleep(2); } return true; };
const today = () => new Date().toLocaleDateString('en-CA');
const clone = x => JSON.parse(JSON.stringify(x));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

const SIDES = { 501: ['IND', 'Pacers', 'CLE', 'Cavaliers'], 502: ['BOS', 'Celtics', 'DAL', 'Mavericks'], 503: ['LAL', 'Lakers', 'NOP', 'Pelicans'], 504: ['NYK', 'Knicks', 'MIL', 'Bucks'],
  505: ['ORL', 'Magic', 'ATL', 'Hawks'], 506: ['TOR', 'Raptors', 'SAS', 'Spurs'], 507: ['MIN', 'Wolves', 'LAC', 'Clippers'], 508: ['PHX', 'Suns', 'SAC', 'Kings'],
  509: ['DEN', 'Nuggets', 'PHI', '76ers'], 510: ['MEM', 'Grizzlies', 'DET', 'Pistons'], 511: ['CHA', 'Hornets', 'MIA', 'Heat'], 512: ['GSW', 'Warriors', 'POR', 'Blazers'],
  601: ['UTA', 'Jazz', 'WAS', 'Wizards'], 602: ['HOU', 'Rockets', 'CHI', 'Bulls'], 603: ['MIN', 'Wolves', 'POR', 'Blazers'], 606: ['SAC', 'Kings', 'OKC', 'Thunder'] };
const START = Math.round((realNow() + 3 * 3600e3) / 60000) * 60000, GK = `bgGroup:nba:${START / 60000}`;
const mkGame = (id, start = START, o = {}) => { const [ak, an, hk, hn] = SIDES[id] || ['AWY', 'Away', 'HOM', 'Home'], aid = id * 2, hid = id * 2 + 1;
  return { id, sport: 'nba', season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(), awayTeamId: aid, homeTeamId: hid,
    awayTeam: { id: aid, key: ak, name: an }, homeTeam: { id: hid, key: hk, name: hn }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, closedAt: null, ...o }; };
const finalOf = id => mkGame(id, realNow() - 4 * 3600e3, { status: 'final', isClosed: true, period: 4, periodName: 'Final', awayTeamScore: 101, homeTeamScore: 99, gameEndDateTime: new Date(realNow() - 3600e3).toISOString() });
const READ = { summary: 's', winner: { team: 'Home', win_probability: 69, projected_score: '104-112' }, projected_points: { away: 104, home: 112 },
  team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [],
  period_points: [{ period: 'Q1', away: 26, home: 28 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 26, home: 28 }, { period: 'Q4', away: 26, home: 28 }] };
const OFF = () => { const r = clone(READ); r.period_points[3] = { period: 'Q4', away: 16, home: 18 }; return r; }; // (its quarters add up to 94-102 under a 104-112 projection)
const SAVED = (id, o = {}) => { const [ak, an, hk, hn] = SIDES[id] || ['AWY', 'Away', 'HOM', 'Home'];
  return { at: Date.now() - 600e3, ver: '1.28.0', kind: 'pre', sport: 'nba', label: `${ak} @ ${hk}`, names: { a: [ak, an], h: [hk, hn] }, bar: 60, start: new Date(START).toISOString(), pred: clone(READ), autoUpdates: 0, driftUpdates: 0, ...o }; };
const job = (id, o = {}) => ({ key: `nba:${id}`, sport: 'nba', id, label: `${SIDES[id][0]} @ ${SIDES[id][2]}`, start: START, src: 'together', ...o });

/** Anthropic's streamed answer, as Tampermonkey hands over the whole text at onload (a deep reading's calls are streamed). */
function sse(obj, o = {}) {
  const text = typeof obj === 'string' ? obj : JSON.stringify(obj), half = Math.ceil(text.length / 2);
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return ev('message_start', { message: { id: 'msg_01XY', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: o.inTok ?? 20000, output_tokens: 1 } } })
    + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
    + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(0, half) } })
    + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(half) } })
    + ev('content_block_stop', { index: 0 })
    + ev('message_delta', { delta: { stop_reason: o.stop || 'end_turn', stop_sequence: null }, usage: { output_tokens: o.outTok ?? 9000 } }) + ev('message_stop', {});
}

const NAMES = ['run', 'activate', 'cur', 'view', 'mount', 'render', 'cancelRead', '~curRun', 'BGQ', 'bgMay', 'bgReadOne', 'bgTick', 'bgNextTogether', 'bgFind', 'bgGate', 'boardGames',
  'boardProgress', 'readPlan', 'setNow', 'saveSettings', 'settings', 'spend', 'askClaude', 'wrappedFetch', 'diag', 'TAB_ID', 'setAppHeaders(v) { appHeaders = v; }', 'projLive', 'stampRowsAt0',
  'predHtml', 'genLines', 'trackPick', 'supportOf', 'heldElse', 'spendHold', 'fgMarked', 'loadPreds', 'CANCELLED_TXT', 'BG_WAIT', 'stageGo', 'deepStagesHtml'];
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, scrollTop: 0, value: '', found: {},
  get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  get textContent() { return this._h.replace(/<[^>]*>/g, ''); }, set textContent(v) { this._h = String(v); },
  addEventListener() {}, appendChild() {}, contains: () => true, querySelectorAll(sel) { return this.found[sel] || []; },
  querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDom = () => { const head = mkEl(), body = mkEl(), card = mkEl(), root = mkEl();
  root.querySelector = sel => (sel === '.head' ? head : sel === '.body' ? body : sel === '.card' ? card : null);
  return { body, doc: { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } } }; };
const ALL = [];

/** A tab: a stand-in Real (the day list R.day, /light per game — R.games[id], else the day list's — and {} for the rest) and a stand-in
 *  Claude (o.claude(kind, body, R): 'read' | 'check' | 'picks' → the answer; { __hold: true } keeps the call open — R.held — until the test
 *  answers it, req.onload, or it is aborted). Real's spacing (throttle) moves the clock on by its wait; Claude's retry waits run at once. */
async function tab(o = {}) {
  const st = o.st || {};
  if (!st.settings) st.settings = { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) };
  Object.assign(st, o.store || {});
  const R = { st, fetched: [], methods: new Set(), claude: [], held: [], aborted: 0, flight: 0, maxFlight: 0, day: o.day || { nba: [] }, games: o.games || {}, onFetch: null };
  const answer = p => {
    const m1 = /^\/home\/([a-z]+)\/day\/next$/.exec(p), m2 = /^\/games\/(\d+)\/sport\/([a-z]+)\/light$/.exec(p);
    let body = {};
    if (m1) body = R.day[m1[1]] ? { content: { games: clone(R.day[m1[1]]) } } : {};
    else if (m2) { const id = +m2[1], g = R.games[id] || Object.values(R.day).flat().find(x => x.id === id) || mkGame(id); body = { game: clone(g) }; }
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
  };
  const f = (url, init = {}) => {
    const u = new URL(url), p = u.pathname;
    R.fetched.push(p + u.search); R.methods.add(init.method || 'GET');
    if (R.onFetch) R.onFetch(p + u.search, R);
    R.flight++; R.maxFlight = Math.max(R.maxFlight, R.flight);
    return sleep(1).then(() => { R.flight--; return answer(p); });
  };
  const timers = (fn, ms) => { const stk = new Error().stack || ''; if (ms > 0 && /\bthrottle\b/.test(stk)) { skew += ms; return setTimeout(fn, 1); } if (/\bsleepFor\b/.test(stk)) return setTimeout(fn, 1);
    return ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)); }; // (the long waits — the background's kick and pause, READ_LIMIT — never fire: a test calls what it needs)
  R.S = load(NAMES, st, { fetch: f, doc: o.doc, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} }, ...(o.win || {}) }, setTimeout: timers, setInterval: o.setInterval, // (o.win: e.g. the page's addEventListener; o.setInterval: a test's own interval timer)
    claude: (body, req) => {
      if (/\/api\/realora\//.test(String(req.url || ''))) return { ok: true };
      const kind = String(body.system).startsWith('You are a sharp') ? (/# YOUR READING \(to check\)/.test(body.messages[0].content) ? 'check' : 'read') : 'picks';
      const was = req.onabort; req.onabort = () => { R.aborted++; if (was) was(); };
      R.claude.push({ kind, body, req });
      const ans = o.claude ? o.claude(kind, body, R, req) : READ;
      if (ans && ans.__hold) R.held.push({ kind, req });
      return body.stream && ans && typeof ans === 'object' && !['__status', '__hold', '__networkError', '__sse', '__raw'].some(k => k in ans) ? { __sse: sse(ans) } : ans;
    } });
  if (!o.signedOut) await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a request: the panel reads with it)
  R.fetched.length = 0; R.methods.clear(); R.maxFlight = 0;
  ALL.push(R);
  return R;
}
const reads = R => R.claude.filter(c => c.kind === 'read');
const kinds = R => Object.values(R.S.diag.items).map(x => x.kind);
const onScreen = (R, id, rec) => Object.assign(R.S.cur, { key: `nba:${id}`, gameId: id, sport: 'nba', watch: { id, sport: 'nba' }, game: mkGame(id), gameAt: Date.now(), preds: { pre: rec || null, live: null, half: null, live2: null }, data: rec || null, phase: rec ? 'done' : 'idle', step: '' });

(async () => {
  // ================================================================ 1. ⚙ deep, turned off, after a 1.27 tab's write
  { const st = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 50, open: true, pinned: true, learn: true, minConf: 60 } };
    const A = load(['settings', 'setNow', 'saveSettings', 'readPlan'], st);
    A.settings.deep = false; A.settings.learnAuto = false; A.saveSettings(); // (the user, in ⚙ of a 1.28 tab)
    const saved = st.settings.deep === false && st.settingsNew && st.settingsNew.deep === false;
    st.settings = { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 50, open: false, pinned: true, learn: true, minConf: 60 }; // (a 1.27 tab collapses its panel: its whole copy, no deep / learnAuto)
    const g = mkGame(601), p = A.readPlan(g, { kind: 'pre' });
    check('deep turned off in ⚙ stays off after a 1.27 tab writes its whole settings copy: setNow("deep") false (learnAuto too), a game 3 hours away read standard ("off")', saved && A.setNow('deep') === false && A.setNow('learnAuto') === false && A.settings.deep === false && p.why === 'off' && !p.deep, { saved, deep: A.setNow('deep'), plan: p });
    const B = load(['settings', 'readPlan'], st);
    check('…and in a tab opened after it', B.settings.deep === false && B.readPlan(g, {}).why === 'off', B.settings.deep); }

  // ================================================================ 2. coming back to a game whose reading is still with Claude
  { const { doc, body } = stubDom();
    const R = await tab({ doc, games: { 601: mkGame(601), 602: finalOf(602) }, claude: (kind, b, R) => (kind === 'read' && !R.held.length ? { __hold: true } : READ) });
    const S = R.S; S.mount(); S.view.open = true;
    const T2 = await tab({ st: R.st }); // (another Real tab on the same storage)
    S.activate({ id: 601, sport: 'nba' }, '/gameA'); // an automatic deep pre-game reading, 3 hours before the start
    await until(() => R.held.length === 1);
    const runA = S.curRun, stagesA = S.cur.stages;
    check('game A, 3 hours away: a deep reading, its reading step with Claude', !!runA && runA.plan && runA.plan.deep && !!stagesA && reads(R).length === 1, runA && runA.plan);
    S.activate({ id: 602, sport: 'nba' }, '/gameB'); // moved to another game ("moving to another game is fine")
    await until(() => S.cur.key === 'nba:602' && S.cur.phase !== 'busy');
    check('moved to game B while A is with Claude: the background leaves A alone — in this tab (no reading of it saved, not on screen, no record: only its mark) and in another tab', S.bgMay('nba', 601) === false && T2.S.bgMay('nba', 601) === false && R.st.fgReading && R.st.fgReading['nba:601'] && R.st.fgReading['nba:601'].by === S.TAB_ID,
      { here: S.bgMay('nba', 601), there: T2.S.bgMay('nba', 601), mark: R.st.fgReading });
    check('…its deep reading\'s cost is held meanwhile (today\'s spend grows only as its calls come back): another tab\'s gates see it', T2.S.heldElse() >= 1.2 && S.spend() < 0.5, { held: T2.S.heldElse(), spend: S.spend() });
    const f0 = R.fetched.length;
    S.activate({ id: 601, sport: 'nba' }, '/gameA'); // …and came back to A before it was done
    await until(() => S.cur.key === 'nba:601' && S.curRun === runA && S.cur.phase === 'busy');
    await sleep(80);
    S.render();
    const back = R.fetched.slice(f0);
    check('came back to A: no second reading — one look at the game (/light), no gathering, no second Claude call; the panel follows the first: busy, its stage list, its Cancel', reads(R).length === 1 && back.length === 1 && /\/games\/601\/sport\/nba\/light$/.test(back[0]) && S.curRun === runA && S.cur.stages === stagesA && S.cur.phase === 'busy' && /data-act="cancelRead"/.test(body.innerHTML),
      { reads: reads(R).length, back, phase: S.cur.phase, same: S.curRun === runA, cancel: /data-act="cancelRead"/.test(body.innerHTML) });
    R.held[0].req.onload({ status: 200, responseText: sse(READ) });
    await until(() => !!R.st['pred:nba:601'] && S.cur.phase === 'done');
    await sleep(30);
    check('…its answer comes: saved once (deep), shown — the panel done, no reading left in flight, its mark and its hold gone', !!R.st['pred:nba:601'] && R.st['pred:nba:601'].deep === true && S.cur.phase === 'done' && S.cur.preds.pre && !S.curRun
      && reads(R).length === 1 && R.claude.map(c => c.kind).join() === 'read,picks' && !(R.st.fgReading || {})['nba:601'] && !Object.keys(R.st.spendHeld || {}).length,
      { calls: R.claude.map(c => c.kind), phase: S.cur.phase, mark: R.st.fgReading, held: R.st.spendHeld }); }
  { const { doc, body } = stubDom();
    const R = await tab({ doc, games: { 601: mkGame(601), 602: finalOf(602) }, claude: (kind, b, R) => (kind === 'read' && !R.held.length ? { __hold: true } : READ) });
    const S = R.S; S.mount(); S.view.open = true;
    const T2 = await tab({ st: R.st });
    S.activate({ id: 601, sport: 'nba' }, '/gameA');
    await until(() => R.held.length === 1);
    S.activate({ id: 602, sport: 'nba' }, '/gameB'); await until(() => S.cur.key === 'nba:602' && S.cur.phase !== 'busy');
    S.activate({ id: 601, sport: 'nba' }, '/gameA'); await until(() => S.cur.key === 'nba:601' && S.cur.phase === 'busy' && !!S.curRun);
    await sleep(30); S.render();
    const had = /data-act="cancelRead"/.test(body.innerHTML);
    S.cancelRead();
    await sleep(60);
    check('Cancel on the reading taken up again: its call aborted, nothing saved, "Reading cancelled", nothing left in flight — its mark and hold gone, another tab\'s background may read the game again', had && R.aborted >= 1 && !R.st['pred:nba:601'] && S.cur.phase === 'ready' && S.cur.step === S.CANCELLED_TXT && !S.curRun
      && !(R.st.fgReading || {})['nba:601'] && !Object.keys(R.st.spendHeld || {}).length && T2.S.bgMay('nba', 601) === true, { had, aborted: R.aborted, phase: S.cur.phase, step: S.cur.step, mark: R.st.fgReading, held: R.st.spendHeld }); }

  // ================================================================ 3. the background and a game the panel reads in another tab
  { const T = await tab({ store: { 'pred:nba:501': SAVED(501) } });
    T.onFetch = p => { if (/^\/games\/603\/sport\/nba\/light$/.test(p)) T.st.fgReading = { 'nba:603': { by: 'othertab', at: Date.now(), my: 7 } }; }; // (another tab's panel starts reading it as the background's first look goes out)
    T.S.BGQ.queue = [];
    await T.S.bgReadOne(job(603));
    const n603 = T.fetched.filter(p => /\/603\//.test(p)).length;
    check('a panel starts reading the game (another tab) while the background looks at it: the background stops at its next read — no gathering, no Claude call, no record (no attempt), its job back on the queue', T.claude.length === 0 && n603 === 1 && !T.st['pred:nba:603'] && !(T.st.bgRead || {})['nba:603'] && T.S.BGQ.queue.some(j => j.key === 'nba:603'),
      { claude: T.claude.length, n603, rec: (T.st.bgRead || {})['nba:603'], queue: T.S.BGQ.queue.map(j => j.key) });
    const nx = T.S.bgNextTogether();
    check('…and dropped there while that panel\'s mark is fresh; once it is gone (the tab closed: 3 minutes old) the game may be read again', nx === null && !T.S.BGQ.queue.length && T.S.bgMay('nba', 603) === false && (skew += 4 * 60000, T.S.bgMay('nba', 603) === true), { nx, queue: T.S.BGQ.queue.length });
    T.onFetch = null; }

  // ================================================================ 4. a background job stopped for no attempt goes back on its queue
  { const T = await tab({ games: { 606: mkGame(606) } }), S = T.S;
    S.BGQ.left = [job(606, { src: 'left' })]; // (a deep reading you left while it gathered — bgLeave)
    T.onFetch = p => { if (/^\/games\/606\/sport\/nba\/light$/.test(p)) S.setAppHeaders(null); }; // (Real's sign-in lapses as the background's first look goes out)
    await S.bgTick();
    check('Real\'s sign-in lapsing while the background reads a deep reading you left: stopped — no record, no Claude call — and the job back on the "left" queue', T.claude.length === 0 && !(T.st.bgRead || {})['nba:606'] && S.BGQ.left.some(j => j.key === 'nba:606') && !T.st['pred:nba:606'],
      { left: S.BGQ.left.map(j => j.key), rec: (T.st.bgRead || {})['nba:606'] });
    T.onFetch = null;
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs in again)
    S.BGQ.restUntil = 0; delete T.st.bgRest;
    await S.bgTick();
    check('…Real signed in again: the next turn reads it, and it is saved as finished in the background', !!T.st['pred:nba:606'] && T.st['pred:nba:606'].auto === 'left' && T.st.bgRead['nba:606'].st === 'saved' && !S.BGQ.left.length, { saved: !!T.st['pred:nba:606'], rec: (T.st.bgRead || {})['nba:606'] }); }

  // ================================================================ 5. the budget: holds, and a deep reading's extra calls
  { const T = await tab({ settings: { dailyBudget: 3 }, store: { spend: { [today()]: 1.30 } } }), S = T.S, g = mkGame(601);
    const p0 = S.readPlan(g, { kind: 'pre', share: 0.85 });
    S.spendHold('othertab:fg:1', 1.2);
    const p1 = S.readPlan(g, { kind: 'pre', share: 0.85 }), g1 = S.bgGate('together', { sign: false });
    S.spendHold('othertab:fg:1', 1.3);
    const g2 = S.bgGate('together', { sign: false });
    T.st.spendHeld = { 'othertab:fg:1': { usd: 5, at: Date.now() - 61 * 60000 } }; // (a tab closed an hour ago: its hold is no more)
    const p2 = S.readPlan(g, { kind: 'pre', share: 0.85 });
    check('readPlan and bgGate count the deep readings still with Claude: $1.30 spent of $3, 85% for the background — deep alone; standard beside another deep reading held ($1.20); the gate open at $2.50, shut at $2.60; a hold an hour old counts no more',
      p0.deep && p0.auto === true && p0.share === 0.85 && p1.why === 'budget' && g1 === '' && g2 === 'budget' && p2.deep, { p0, p1: p1.why, g1, g2, p2: p2.why }); }
  { const { doc } = stubDom();
    const T = await tab({ doc, settings: { dailyBudget: 3 }, store: { spend: { [today()]: 1.30 } }, games: { 601: mkGame(601), 603: mkGame(603) }, claude: (kind, b, R) => (kind === 'read' && !R.held.length ? { __hold: true } : READ) }), S = T.S;
    S.mount(); S.view.open = true;
    S.activate({ id: 601, sport: 'nba' }, '/gameA'); // the game on screen: an automatic deep reading (1.30 + 1.20 within $3), with Claude
    await until(() => T.held.length === 1);
    const deepA = !!(S.curRun && S.curRun.plan && S.curRun.plan.deep);
    await S.bgReadOne(job(603)); // the same tab's background, a game starting with it
    const r603 = reads(T).find(c => c.req !== T.held[0].req), b603 = r603 && JSON.parse(r603.req.data);
    check('one tab: with the panel\'s deep reading still with Claude, the background reads a game of its group standard, not deep ($1.30 + $1.20 held + $1.20 > 85% of $3)', deepA && !!T.st['pred:nba:603'] && !T.st['pred:nba:603'].deep && b603 && !b603.stream && b603.max_tokens === 30000,
      { deepA, saved: !!T.st['pred:nba:603'], deep: T.st['pred:nba:603'] && T.st['pred:nba:603'].deep, stream: b603 && b603.stream, max: b603 && b603.max_tokens });
    T.held[0].req.onload({ status: 200, responseText: sse(READ) });
    await until(() => !!T.st['pred:nba:601'] && S.cur.phase === 'done');
    check('…the panel\'s reading saved; nothing held any more', !!T.st['pred:nba:601'] && !Object.keys(T.st.spendHeld || {}).length, T.st.spendHeld); }
  { const ask = async (o) => {
      const T = await tab({ settings: { dailyBudget: 3 }, store: { spend: { [today()]: o.spent } }, claude: o.claude }), S = T.S;
      const plan = { deep: true, mode: 'deep', why: 'far', lead: 3 * 3600e3, auto: !o.force, share: 0.85, usd: 1.2, hold: `${S.TAB_ID}:fg:1`, game: mkGame(501), names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] } };
      S.spendHold(plan.hold, 1.2);
      const res = await S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, plan).then(x => x, e => ({ err: String(e && e.message || e) }));
      return { T, S, res };
    };
    const cut = { __sse: sse('{"summary": "the reading was cut', { stop: 'max_tokens', inTok: 170000, outTok: 64000 }) }; // ($0.34 in + $0.64 out: $0.98)
    const A = await ask({ spent: 1.30, claude: kind => (kind === 'read' ? cut : READ) });
    check('an automatic deep reading that ran out of room, with today\'s spend at $2.28 after it: not asked again at 128k ($0.98 more would pass 85% of $3) — one call, the reason given, noted',
      reads(A.T).length === 1 && A.T.claude.length === 1 && /today's budget/.test(A.res.err || '') && kinds(A.T).includes('A deep reading was not asked again'), { calls: A.T.claude.map(c => JSON.parse(c.req.data).max_tokens), res: A.res });
    const F = await ask({ spent: 1.30, force: true, claude: (kind, b, R) => (kind === 'read' && reads(R).length === 1 ? cut : READ) });
    check('…Predict / Refresh (not automatic): asked again with more room as before', reads(F.T).length === 2 && JSON.parse(reads(F.T)[1].req.data).max_tokens === 128000 && !F.res.err, { calls: F.T.claude.map(c => JSON.parse(c.req.data).max_tokens), res: F.res.err });
    const C = await ask({ spent: 2.40, claude: kind => (kind === 'read' ? OFF() : READ) });
    check('an automatic deep reading whose numbers don\'t add up, with no room left for a check step: no check step (step "budget", its stage skipped) — the picks still made', C.T.claude.map(c => c.kind).join() === 'read,picks' && C.res.checks && C.res.checks.step === 'budget' && C.res.checks.left.length > 0,
      { calls: C.T.claude.map(c => c.kind), checks: C.res.checks });
    const K = await ask({ spent: 0, claude: kind => (kind === 'read' ? OFF() : kind === 'check' ? READ : READ) });
    check('…with room: the check step runs as before', K.T.claude.map(c => c.kind).join() === 'read,check,picks' && K.res.checks.step === 'ran', { calls: K.T.claude.map(c => c.kind), checks: K.res.checks && K.res.checks.step }); }

  // ================================================================ 6. the board's progress and the group's games past its 8
  { const DAY12 = Array.from({ length: 12 }, (_, i) => mkGame(501 + i));
    const T = await tab({ day: { nba: DAY12 }, store: { 'pred:nba:501': SAVED(501) } }), S = T.S;
    onScreen(T, 501, T.st['pred:nba:501']);
    await S.bgFind();
    const G = { ...T.st[GK], k: GK }, games = S.boardGames(G), pr = S.boardProgress(G, games, 'nba:501');
    const extra = games.filter(g => g.state === 'not read — 8 games a group at most'), waiting = games.filter(g => g.state === 'waiting');
    check('11 games start with the one on screen: 8 queued ("waiting"), the others on the board say why they won\'t be read; the progress line counts the 8 only — nothing done yet',
      S.BGQ.queue.length === 8 && waiting.length === 8 && extra.length === G.keys.length - 9 && extra.length > 0 && extra.every(g => g.never) && !!pr && pr.txt === 'Reading the others: 0 of 8 done — the next one shortly',
      { queue: S.BGQ.queue.length, keys: G.keys.length, extra: extra.map(g => g.key), pr: pr && pr.txt }); }

  // ================================================================ 7. the Projections tab: an in-game reading saved without Real's box at its moment
  { const S = load(['predHtml', 'projLive', 'stampRowsAt0', 'cur', 'view'], { settings: { minConf: 60 } });
    const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
    const game = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 78, dateTime: new Date(Date.now() - 5400e3).toISOString() };
    const mkPred = picks => ({ summary: 's', winner: { team: 'Cavaliers', win_probability: 58 }, projected_points: { away: 110, home: 112 },
      period_points: [{ period: 'Q1', away: 25, home: 30 }, { period: 'Q2', away: 30, home: 24 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }],
      team_stats: [{ team: 'IND', stat: 'Threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'Threes', value: 14.5, low: 9, high: 18 }, { team: 'IND', stat: 'Rebounds', value: 44, low: 38, high: 50 }],
      market_reads: [], team_picks: picks || [], player_props: [], player_projections: [] });
    const teamBox = [{ teamId: 1, statValues: sv({ '3fg': '8/20', reb: 30, to: 6 }) }, { teamId: 2, statValues: sv({ '3fg': '11/24', reb: 28, to: 12 }) }];
    const periods = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }];
    const mk = (pred, stamp) => { if (stamp) S.stampRowsAt0(pred, { gameBoxScore: { teamBoxScores: teamBox }, playerBoxScores: [] }, game, names);
      return { at: Date.now() - 1000, kind: 'live', sport: 'nba', label: 'IND @ CLE', names, bar: 60, fracRaw: 18 / 48, live: { away: 80, home: 78, period: 3, clock: '6:00' }, pred }; };
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game, phase: 'done', liveTeamBox: teamBox, liveBox: [], livePeriods: periods, liveInjuries: [], finalBox: undefined, boxAt: Date.now() });
    const at = (rec, i) => { Object.assign(S.cur, { data: rec, preds: { pre: null, live: rec, half: null, live2: null } }); const t = S.projLive(rec).team(rec.pred.team_stats[i]); return t; };
    const old = mk(mkPred(), false), o0 = at(old, 0), o2 = at(old, 2);
    S.view.tab = 'players'; S.view.open = true;
    const html = String(S.predHtml());
    check('a 1.27.1 in-game reading (no box number at its moment) opened at that same moment: its team numbers stay as read (12.4 threes, 44 rebounds — never "8 › 12.7" or "30 › 46.5"), and the tab says why',
      o0 && o0.none === 'moment' && o2 && o2.none === 'moment' && /as read — this reading was saved without Real&#39;s box at its moment/.test(html) && />12\.4</.test(html), { o0, o2 });
    const borrowed = mk(mkPred([{ market: 'IND Threes', pick: 'IND Over 11.5', team: 'IND', counts: 'threes', at0: 8, confidence: 62, reason: 'r' }]), false), b0 = at(borrowed, 0);
    check('…its team pick on the same number and side carries it (at0, since 1.21): 8 › 12.4 — the reading\'s own number at its moment', b0 && b0.have === 8 && Math.abs(b0.have + b0.more - 12.4) < 0.05, b0);
    const fresh = mk(mkPred(), true), f0 = at(fresh, 0), f2 = at(fresh, 2);
    check('…a 1.28 reading (stamped at its moment) as before: 8 › 12.4, 30 › 44', f0 && f0.have === 8 && Math.abs(f0.have + f0.more - 12.4) < 0.05 && f2 && f2.have === 30 && Math.abs(f2.have + f2.more - 44) < 0.05, { f0, f2 }); }

  // ================================================================ 8. the panel's own 1st Half Total line follows the reading's own 1st half
  { const S = load(['genLines', 'trackPick', 'supportOf', 'cur'], { settings: { minConf: 60 } });
    const NBA = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
    const q = (a1, h1, a2, h2, a3, h3, a4, h4) => [{ period: 'Q1', away: a1, home: h1 }, { period: 'Q2', away: a2, home: h2 }, { period: 'Q3', away: a3, home: h3 }, { period: 'Q4', away: a4, home: h4 }];
    const half = (pp, periods, game, live, box, fracRaw) => {
      const pred = { summary: 's', winner: { team: 'Pacers', win_probability: 55 }, projected_points: pp, period_points: periods, team_stats: [], team_picks: [], player_props: [], player_projections: [] };
      const rec = { sport: 'nba', pred, frac: fracRaw, fracRaw, names: NBA, live };
      Object.assign(S.cur, { liveBox: [], livePeriods: box, liveTeamBox: null, liveInjuries: [] });
      const gen = S.genLines(pred, { sport: 'nba', names: NBA, live, T: 60, fracRaw, support: (t, p, a) => S.supportOf(t, p, a, rec, game, []), track: (t, p) => S.trackPick(t, p, rec, game, []),
        at: pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => S.supportOf(t, false, false, r2, game, []), track: t => S.trackPick(t, false, r2, game, []) }; } });
      return (gen && gen.team || []).find(t => t.market === '1st Half Total') || null;
    };
    const kick = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const lineOf = t => +(/(-?\d+(?:\.\d+)?)/.exec(String(t && t.pick)) || [])[1];
    const h114 = half({ away: 115, home: 111 }, q(29, 28, 29, 28, 29, 28, 28, 27), kick, null, null, 1), h118 = half({ away: 115, home: 111 }, [{ period: 'H1', away: 60, home: 58 }, { period: 'H2', away: 55, home: 53 }], kick, null, null, 1);
    check('pre-game, the same 226 points: a 1st half of 114 gives a line at 114.5 or nearer, one of 118 a line at 118.5 or nearer — each around its own row (never both at the whole game\'s even share)',
      h114 && h118 && Math.abs(lineOf(h114) - 114) <= 1.5 && Math.abs(lineOf(h118) - 118) <= 1.5 && h114.projection === 114 && h118.projection === 118, { h114: h114 && `${h114.pick} ${h114.confidence}`, h118: h118 && `${h118.pick} ${h118.confidence}` });
    const now = { ...kick, kickoff: false, fracKnown: undefined, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48 };
    const box = [{ label: '1st', awayTeamScore: 28, homeTeamScore: 26 }, { label: '2nd', awayTeamScore: 22, homeTeamScore: 22 }, { label: '3rd', awayTeamScore: null, homeTeamScore: null }, { label: '4th', awayTeamScore: null, homeTeamScore: null }];
    const hLive = half({ away: 116, home: 112 }, q(28, 26, 29, 28, 30, 29, 29, 29), now, { away: 50, home: 48, period: '2nd', pnum: 2, clock: '6:00' }, box, 0.625);
    check('in-game (50-48, 6:00 left in the 2nd, its 1st half read at 111): the line sits around 111 — the 13 points still to come by its own row — never 120+', hLive && Math.abs(lineOf(hLive) - 111) <= 2 && hLive.projection === 111, hLive && `${hLive.pick} ${hLive.confidence} · ${hLive.alt_pick} ${hLive.alt_confidence}`); }

  // ================================================================ 9. (round 2) the board while the panel reads one of the group's games
  { const { doc, body } = stubDom();
    const DAY = [501, 502, 503, 504].map(id => mkGame(id));
    const T = await tab({ doc, day: { nba: DAY }, store: { 'pred:nba:501': SAVED(501) }, claude: (kind, b, R) => (kind === 'read' && !R.held.length ? { __hold: true } : READ) }), S = T.S;
    S.mount(); S.view.open = true;
    S.activate({ id: 502, sport: 'nba' }, '/gameA'); // no reading yet: its automatic deep pre-game reading goes to Claude
    await until(() => T.held.length === 1);
    S.activate({ id: 501, sport: 'nba' }, '/gameB'); // moved to the group's own game (read) while 502's reading is with Claude
    await until(() => S.cur.key === 'nba:501' && S.cur.phase === 'done' && S.cur.game && S.cur.game.id === 501 && !S.curRun);
    await S.bgFind();
    const G = { ...T.st[GK], k: GK }, st = () => S.boardGames(G).map(g => `${g.key}=${g.state || 'read'}`).join(' | '), s0 = st(), p0 = S.boardProgress(G, S.boardGames(G), 'nba:501');
    S.view.tab = 'team'; S.render();
    const line = (/Reading the others[^<]*/.exec(body.innerHTML) || [''])[0];
    check('the panel\'s own reading of a group\'s game is with Claude (you moved to another game of the group): the board says it is being read in the panel — never "not read" — and the progress line counts nothing done yet',
      s0 === 'nba:501=read | nba:502=reading… (in the panel) | nba:503=waiting | nba:504=waiting' && !!p0 && p0.txt === 'Reading the others: 0 of 3 done — the next one shortly' && line === p0.txt && S.BGQ.queue.map(j => j.key).join() === 'nba:503,nba:504',
      { s0, p0: p0 && p0.txt, line, queue: S.BGQ.queue.map(j => j.key) });
    const T2 = await tab({ st: T.st }); // (another Real tab on the same storage: the panel's mark is read there too)
    Object.assign(T2.S.cur, { key: 'nba:501', watch: { id: 501, sport: 'nba' }, game: mkGame(501), preds: { pre: T.st['pred:nba:501'], live: null, half: null, live2: null }, data: T.st['pred:nba:501'] });
    const s2 = T2.S.boardGames(G).map(g => g.state).join('|');
    check('…the same in another tab (the mark is shared): "reading… (in the panel)", never the background\'s "reading…" nor "not read"', s2.split('|')[1] === 'reading… (in the panel)', s2);
    T.held[0].req.onload({ status: 200, responseText: sse(READ) });
    await until(() => !!T.st['pred:nba:502']);
    const p1 = S.boardProgress(G, S.boardGames(G), 'nba:501');
    check('…once its reading is saved: shown read, and counted done (1 of 3)', st().startsWith('nba:501=read | nba:502=read |') && !!p1 && p1.txt === 'Reading the others: 1 of 3 done — the next one shortly', { s: st(), p1: p1 && p1.txt }); }

  // ================================================================ 10. (round 2) the deep readings still with Claude only pause the background
  { const DAY = [501, 502, 503, 504].map(id => mkGame(id));
    const T = await tab({ settings: { dailyBudget: 3 }, day: { nba: DAY }, store: { 'pred:nba:501': SAVED(501), spend: { [today()]: 1.40 } } }), S = T.S;
    onScreen(T, 501, T.st['pred:nba:501']);
    await S.bgFind();
    const q0 = S.BGQ.queue.map(j => j.key).join();
    Object.assign(S.cur, { key: 'nba:601', gameId: 601, watch: { id: 601, sport: 'nba' }, game: mkGame(601, START + 2 * 3600e3), preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'busy' }); // (you opened a later game: its deep reading is with Claude)
    S.spendHold(`${S.TAB_ID}:fg:9`, 1.2);
    const G = { ...T.st[GK], k: GK }, gate = S.bgGate('together', { sign: false }), b0 = S.boardGames(G).map(g => g.state);
    S.BGQ.restUntil = 0; delete T.st.bgRest;
    await S.bgTick();
    const q1 = S.BGQ.queue.map(j => j.key).join(), c1 = T.claude.length;
    onScreen(T, 501, T.st['pred:nba:501']); // (back on the group's game: its progress line)
    const p1 = S.boardProgress(G, S.boardGames(G), 'nba:501');
    check('$1.40 spent of $3 and a deep reading with Claude holding $1.20: the background pauses — its queue for the 8:00 games kept, nothing read — and the board says the games wait for that reading, never that the budget is spent',
      q0 === 'nba:502,nba:503,nba:504' && gate === 'budget' && q1 === q0 && c1 === 0 && b0.slice(1).every(x => x === 'waiting — another reading is with Claude now') && !!p1 && p1.txt === 'Reading the others: 0 of 3 done — waiting while another reading is with Claude',
      { q0, gate, q1, c1, b0, p1: p1 && p1.txt });
    S.spendHold(`${S.TAB_ID}:fg:9`, 0); T.st.spend = { [today()]: 2.10 }; // (its answer came: $0.70 counted, the hold gone — under 85% of $3 again)
    for (let i = 0; i < 4; i++) { S.BGQ.restUntil = 0; delete T.st.bgRest; await S.bgTick(); }
    check('…the reading back: the queued games are read, as before the hold', ['502', '503', '504'].every(i => !!T.st['pred:nba:' + i]) && !S.BGQ.queue.length, { saved: ['502', '503', '504'].map(i => !!T.st['pred:nba:' + i]), queue: S.BGQ.queue.length }); }
  { const T = await tab({ settings: { dailyBudget: 3 }, day: { nba: [501, 502, 503].map(id => mkGame(id)) }, store: { spend: { [today()]: 1.40 } } }), S = T.S;
    let n = 0, waitStep = '', leaseC = null;
    T.onFetch = p => { if (/\/games\/502\//.test(p) && ++n === 6) S.spendHold('othertab:fg:3', 1.2); }; // (another tab's panel starts a deep reading while 502 is gathered)
    const iv = setInterval(() => { const r = S.BGQ.run; if (r && !waitStep && /waiting for another reading/.test(r.step)) { waitStep = r.step; leaseC = (T.st.bgLease || {}).c; setTimeout(() => { S.spendHold('othertab:fg:3', 0); T.st.spend = { [today()]: 2.0 }; }, 20); } }, 2);
    await S.bgReadOne(job(502, { group: GK, groupStart: START }));
    clearInterval(iv);
    const n502 = T.fetched.filter(p => /\/502\//.test(p)).length;
    check('a deep reading elsewhere starts holding while the background gathers a game: the gathering goes on (no reads thrown away), waits once gathered — its lease not marked as reading Real, so other tabs\' reviews go on — and is read once that reading is back',
      n502 > 6 && waitStep === 'Gathered — waiting for another reading with Claude' && !leaseC && !!T.st['pred:nba:502'] && T.st.bgRead['nba:502'].st === 'saved' && reads(T).length === 1, { n502, waitStep, leaseC, saved: !!T.st['pred:nba:502'], rec: (T.st.bgRead || {})['nba:502'] }); }
  { const T = await tab({ settings: { dailyBudget: 3 }, day: { nba: [501, 502, 503].map(id => mkGame(id)) }, store: { spend: { [today()]: 1.40 } } }), S = T.S;
    let n = 0, moved = false;
    T.onFetch = p => { if (/\/games\/502\//.test(p) && ++n === 6) S.spendHold('othertab:fg:3', 1.2); };
    const iv = setInterval(() => { const r = S.BGQ.run; if (r && !moved && /waiting for another reading/.test(r.step)) { moved = true; setTimeout(() => { skew += S.BG_WAIT + 60000; T.st.spendHeld['othertab:fg:3'].at = Date.now(); }, 20); } }, 2); // (still with Claude after BG_WAIT)
    S.BGQ.queue = [job(503, { group: GK, groupStart: START })];
    await S.bgReadOne(job(502, { group: GK, groupStart: START }));
    clearInterval(iv);
    check('…a hold that outlasts the wait: no Claude call, no record (no attempt), the job back at the head of its queue', moved && T.claude.length === 0 && !(T.st.bgRead || {})['nba:502'] && S.BGQ.queue.map(j => j.key).join() === 'nba:502,nba:503',
      { moved, claude: T.claude.length, rec: (T.st.bgRead || {})['nba:502'], queue: S.BGQ.queue.map(j => j.key) });
    S.spendHold('othertab:fg:3', 0);
    onScreen(T, 601);
    for (let i = 0; i < 3; i++) { S.BGQ.restUntil = 0; delete T.st.bgRest; await S.bgTick(); }
    check('…and read once it is back', !!T.st['pred:nba:502'] && !!T.st['pred:nba:503'] && !S.BGQ.queue.length, { saved: [!!T.st['pred:nba:502'], !!T.st['pred:nba:503']], queue: S.BGQ.queue.map(j => j.key) }); }
  { const { doc, body } = stubDom();
    const T = await tab({ doc, settings: { dailyBudget: 3 }, games: { 601: mkGame(601), 602: mkGame(602) }, store: { spend: { [today()]: 1.40 } } }), S = T.S;
    S.mount(); S.view.open = true;
    let moved = false, text = null;
    T.onFetch = p => { if (!moved && /\/games\/601\//.test(p) && !/light$/.test(p) && T.fetched.filter(x => /\/601\//.test(x)).length > 4) { moved = true; S.render(); text = /carries on in this tab/.test(body.innerHTML); setTimeout(() => S.activate({ id: 602, sport: 'nba' }, '/gameB'), 0); } };
    S.activate({ id: 601, sport: 'nba' }, '/gameA'); // a deep reading ($1.40 + its $1.20 within $3), gathering
    await until(() => moved && S.cur.key === 'nba:602', 30000);
    await until(() => !(T.st.fgReading || {})['nba:601'], 30000);
    await sleep(30);
    const rec = T.st['pred:nba:601'];
    check('(1.30) a deep reading you leave while it gathers, $1.40 spent of $3: it carries on in this tab and is saved deep — never refused by its own hold ("today\'s budget … is spent"), nothing handed to the background — and its wait screen said so',
      text === true && !!rec && rec.deep === true && !rec.auto && S.BGQ.left.length === 0 && !kinds(T).includes('A deep reading was left'), { text, saved: !!rec, deep: rec && rec.deep, left: S.BGQ.left.map(j => j.key), notes: kinds(T) }); }

  // ================================================================ 11. (round 3) the check step skipped for the budget; a hold is a heartbeat
  { const ask = async (spent, ans) => {
      const T = await tab({ settings: { dailyBudget: 3 }, store: { spend: { [today()]: spent } }, claude: kind => (kind === 'read' ? ans() : READ) }), S = T.S;
      const stg = { key: 'nba:501', lead: 3 * 3600e3, tip: Date.now() + 3 * 3600e3, start: Date.now(), cur: null, at: {}, reads: 0, skip: {}, more: false, retry: null };
      let atPicks = '';
      const plan = { deep: true, mode: 'deep', why: 'far', lead: 3 * 3600e3, auto: true, share: 0.85, usd: 1.2, hold: `${S.TAB_ID}:fg:1`, game: mkGame(501), names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] },
        onStage: (k, x) => { S.stageGo(stg, k, x); if (k === 'picks' && !x) atPicks = S.deepStagesHtml(stg).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); } };
      S.spendHold(plan.hold, 1.2);
      const res = await S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, plan).then(x => x, e => ({ err: String(e && e.message || e) }));
      return { T, res, atPicks };
    };
    const B = await ask(2.40, OFF), K = await ask(0, OFF), N = await ask(2.40, () => clone(READ));
    check('a deep reading whose numbers don\'t add up, its check step skipped for today\'s budget: while the picks are made its stage list says the numbers weren\'t checked — never "✓ Numbers agree"',
      B.res.checks && B.res.checks.step === 'budget' && /Numbers not checked against each other — today's budget has no room for the check/.test(B.atPicks) && !/Numbers agree/.test(B.atPicks) && /● Picks against the lines/.test(B.atPicks), { step: B.res.checks && B.res.checks.step, list: B.atPicks });
    check('…with room, the check step runs and shows done; numbers that agree still say "✓ Numbers agree — no check needed"',
      K.res.checks.step === 'ran' && /✓ Checking the reading's numbers against each other/.test(K.atPicks) && !/not checked/.test(K.atPicks) && N.res.checks.step === 'none' && /✓ Numbers agree — no check needed/.test(N.atPicks),
      { K: [K.res.checks.step, K.atPicks], N: [N.res.checks.step, N.atPicks] }); }
  { const st = { spend: { [today()]: 1.40 } }, beats = [], lis = {};
    const A = await tab({ st, settings: { dailyBudget: 3 }, setInterval: (fn, ms) => { if (/holdSync/.test(String(fn))) beats.push({ fn, ms }); return 0; }, win: { addEventListener: (t, fn) => { (lis[t] = lis[t] || []).push(fn); } } });
    const B = await tab({ st }), id = `${A.S.TAB_ID}:fg:1`, g = mkGame(603);
    const beat = () => beats.forEach(b => b.fn());
    A.S.spendHold(id, 1.2); // tab A: an automatic deep reading of a game 3 h away is with Claude ($1.40 spent of $3)
    const one = B.S.heldElse(), every = beats.length === 1 && beats[0].ms === 60000;
    for (let i = 0; i < 20; i++) { skew += 60000; beat(); } // twenty minutes with Claude, tab A alive: its hold written again every minute
    const alive = [B.S.heldElse(), B.S.readPlan(g, { kind: 'pre' }).why, B.S.bgGate('together', { sign: false })];
    check('a hold is written again every minute while its tab reads: twenty minutes on another tab still counts it ($1.40 + $1.20 held + $1.20 > $3: standard, the background paused)',
      one === 1.2 && every && alive[0] === 1.2 && alive[1] === 'budget' && alive[2] === 'budget', { one, beats: beats.map(b => b.ms), alive });
    skew += 5 * 60000; // tab A closed or reloaded without its pagehide (a crash, Chrome discarding it): nothing writes its hold any more
    const goneP = B.S.readPlan(g, { kind: 'pre' });
    check('…its tab gone, the hold counts no more within four minutes: another tab\'s automatic reading 3 h away is deep, the background open — no hour of "another reading is with Claude"',
      B.S.heldElse() === 0 && goneP.deep && B.S.bgGate('together', { sign: false }) === '', { held: B.S.heldElse(), plan: goneP.why, gate: B.S.bgGate('together', { sign: false }) });
    beat(); B.S.spendHold('othertab:fg:2', 0.5);
    const before = B.S.heldElse();
    (lis.pagehide || []).forEach(fn => fn({}));
    const after = B.S.heldElse(), keys = Object.keys(st.spendHeld || {});
    (lis.pageshow || []).forEach(fn => fn({ persisted: true }));
    const back = B.S.heldElse();
    A.S.spendHold(id, 0); B.S.spendHold('othertab:fg:2', 0);
    check('…the page going (pagehide) takes its holds out at once, another tab\'s left as they are; back from the back-forward cache they are written again; given back, nothing is held',
      before === 1.7 && after === 0.5 && keys.join() === 'othertab:fg:2' && back === 1.7 && !Object.keys(st.spendHeld || {}).length, { before, after, keys, back, left: st.spendHeld }); }

  check('GET only to Real, never more than two of its reads in flight — every tab', ALL.every(R => [...R.methods].every(m => m === 'GET') && R.maxFlight <= 2), ALL.map(R => [[...R.methods].join(), R.maxFlight]));
  done();
  process.exit(process.exitCode || 0);
})().catch(e => { console.log('WRONG the test crashed: ' + (e && e.stack || e)); process.exitCode = 1; process.exit(1); });
