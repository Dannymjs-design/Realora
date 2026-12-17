// 1.67.0 (a) — the review's findings, a check each (each fails on the build before the fixes:
//   git show claude/funny-ritchie-lbf57v:real-predictor.user.js > /tmp/pre_a.js
//   git show claude/funny-ritchie-lbf57v:docs/HISTORY.md > /tmp/pre_a_notes.md
//   RP_FILE=/tmp/pre_a.js RP_NOTES=/tmp/pre_a_notes.md node tests/v167a_rev_unit.js
// ). In order: a1 the list's games side by side read a path they share once (the league's power ratings, its standings, the day's games);
// a2 a sign to slow down every 30 s steps the pace to 1 at a time; a7 the pace looked at before the progress line says it, and stepped back
// up for every quiet hold that has passed; a3 a list's summary only from readings done with (settled for good, nothing left to the review),
// written again when the review marks them, and the shelf never reads one counted at another bar or for games the index has changed;
// a4 the shelf's results kept while what they are counted from stands (no list built again every 20 s), the simulations kept on the way
// back to "Your lists", one simulation a turn before a list is built; a5 a list older than the games index: no reading loaded to draw its
// card; a6 a list the reader can't read (the budget spent) says why, never under "Reading now"; a9 a new list is never cut by 30 pinned
// ones, and Pin is refused at 25; a8 a list's name being composed (an IME) waits for the composition to end; a10 the notes' words.
// The fixtures are made up; Real is a stand-in (GET only), Claude a stand-in that answers after a few milliseconds.
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const NOTES = process.env.RP_NOTES || path.join(__dirname, '..', 'docs', 'HISTORY.md'); // (the group's notes were folded into HISTORY.md's 1.67.0 (a) block)
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quickWait = () => /\b(throttle|sleepFor)\b/.test(new Error().stack || '');
const TIMERS = (fn, ms) => (ms >= 8000 && !quickWait() ? 0 : setTimeout(fn, Math.min(ms, 3)));
const until = async (f, ms = 8000) => { const t0 = realNow(); while (realNow() - t0 < ms) { if (f()) return true; await sleep(5); } return false; };
const START = Math.round((realNow() + 3 * 3600e3) / 60000) * 60000;
const SIDES = { 501: ['IND', 'Pacers', 'CLE', 'Cavaliers'], 502: ['BOS', 'Celtics', 'DAL', 'Mavericks'], 503: ['LAL', 'Lakers', 'NOP', 'Pelicans'], 504: ['MIA', 'Heat', 'ORL', 'Magic'] };
const mkGame = (id, start = START) => { const [ak, an, hk, hn] = SIDES[id], aid = id * 2, hid = id * 2 + 1;
  return { id, sport: 'nba', season: 2027, status: 'scheduled', dateTime: new Date(start).toISOString(), awayTeamId: aid, homeTeamId: hid, awayTeam: { id: aid, key: ak, name: an }, homeTeam: { id: hid, key: hk, name: hn }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false }; };
const READ = { summary: 's', winner: { team: 'Home', win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 },
  team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const g = (id, start = START, sport = 'nba') => ({ key: `${sport}:${id}`, sport, id, label: SIDES[id] ? `${SIDES[id][0]} @ ${SIDES[id][2]}` : `G${id}`, start });
const has = (S, n) => { try { return S[n] !== undefined; } catch { return false; } };
const NAMES = ['BGQ', 'cur', 'view', 'bgTick', 'multiPut', 'multiGet', 'multiAll', 'multiGames', 'multiProgress', 'multiSumKeep', 'multiTally', 'multiHomeHtml', 'multiHtml', 'onClick', 'wrappedFetch', 'settings', 'mount', 'MULTI_HOME', 'MULTI_SETS',
  '~mpState', '~mpSee', '~multiPar', '~mhTally', '~mhWant', '~mhFill', '~mhMemo', '~multiSims', '~multiHome', '~multiHomeSig', '~multiBar', '~MULTI_PINS', '~ui'];
// a stand-in page for the panel (as tests/v130_find_unit.js's): mount() draws into it, and the root's listeners are reached by type
let root0 = null;
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { root0 = mkEl(); return { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const lsn = type => (root0 && root0.ls || []).filter(([t]) => t === type).map(([, f]) => f);

const tab = async (o = {}) => {
  const st = o.st || {};
  if (!st.settings) st.settings = { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, deep: false, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) };
  const R = { st, fetched: [], methods: new Set(), calls: 0, flight: 0, max: 0 };
  const answer = p => { const m2 = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p), m3 = /^\/teams\/(\d+)\/sport\/nba$/.exec(p); let body = {};
    if (m2 && SIDES[m2[1]]) body = { game: mkGame(+m2[1]) }; else if (m3) { const t = +m3[1], sd = SIDES[Math.floor(t / 2)]; body = sd ? { team: { id: t, sport: 'nba', key: sd[t % 2 ? 2 : 0], name: sd[t % 2 ? 3 : 1] } } : {}; }
    else if (/\/schedule/.test(p)) { const t = +(/\/teams\/(\d+)\//.exec(p) || [])[1]; body = { schedule: { sections: [{ title: 'Regular Season', games: [900, 901, 902].map(x => ({ id: x, sport: 'nba', status: 'final', isClosed: true, dateTime: new Date(realNow() - (x - 899) * 864e5).toISOString(), awayTeamId: t, homeTeamId: 999, awayTeamScore: 100, homeTeamScore: 99 })) }] } }; }
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  const f = (url, init = {}) => { const u = new URL(url); skew += 200; R.fetched.push(u.pathname + u.search); R.methods.add(init.method || 'GET'); return sleep(1 + Math.random() * 4).then(() => answer(u.pathname)); };
  const gm = o2 => {
    if (!/^https:\/\/api\.anthropic\.com\//.test(String(o2.url))) return undefined;
    R.calls++; R.flight++; R.max = Math.max(R.max, R.flight);
    let over = false; const end = () => { if (over) return false; over = true; R.flight--; return true; };
    setTimeout(() => { if (end()) o2.onload({ status: 200, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(READ) }] }) }); }, 40);
    return { abort() { if (end() && o2.onabort) o2.onabort(); } };
  };
  R.S = load(NAMES, st, { file: FILE, fetch: f, gm, doc: o.doc, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: TIMERS });
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  R.fetched.length = 0; R.methods.clear();
  return R;
};
const click = (S, act, data = {}) => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } });
const ids = [501, 502, 503, 504];
// a path no game of the list is in (no game id, no side's id): what the games share
const ownNums = new Set(ids.flatMap(id => [id, id * 2, id * 2 + 1]).map(String));
const sharedOf = L => L.filter(p => !(p.match(/\d+/g) || []).some(n => ownNums.has(n)));

(async () => {
  // ── a1: the reads the games share, read once ────────────────────────────────────────────────────────────────────────────────────
  {
    const R1 = await tab();
    R1.S.multiPut({ id: 'one', made: Date.now(), games: [g(501)] });
    await R1.S.bgTick(); await until(() => !!R1.st['pred:nba:501'] && !(R1.S.BGQ.lr && R1.S.BGQ.lr.size), 8000);
    const one = sharedOf(R1.fetched);
    const R = await tab(), S = R.S;
    S.multiPut({ id: 'four', made: Date.now(), games: ids.map(id => g(id)) });
    await S.bgTick(); await until(() => ids.every(id => !!R.st[`pred:nba:${id}`]) && !(S.BGQ.lr && S.BGQ.lr.size), 12000);
    const four = sharedOf(R.fetched), cnt = (L, re) => L.filter(p => re.test(p)).length;
    const got = { one: one.length, four: four.length, rankings: [cnt(one, /\/rankings\//), cnt(four, /\/rankings\//)], standings: [cnt(one, /standings/), cnt(four, /standings/)], day: [cnt(one, /\/day\//), cnt(four, /\/day\//)], all: R.fetched.length, max: R.max };
    console.log(`MEASURE a 4-game list: ${R.fetched.length} reads of Real in all; the paths the games share ${four.length} (one game alone: ${one.length}) — the power ratings ${got.rankings[1]}, the standings ${got.standings[1]}, the day's games ${got.day[1]}`);
    check('a1 four games read side by side: what they share (the league\'s power ratings, its standings, the day\'s games) read as often as for one game alone — not once a game', ids.every(id => !!R.st[`pred:nba:${id}`]) && one.length > 0 && four.length <= one.length && got.rankings[1] <= got.rankings[0] && got.standings[1] <= got.standings[0], got);
    check('…still side by side (more than one with Claude at once), GET only to Real', R.max >= 2 && [...R.methods].join() === 'GET', { max: R.max, methods: [...R.methods] });
  }

  // ── a2 / a7: the pace ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, t = Date.now();
    let p = null; try { for (let i = 0; i <= 3; i++) S.mpSee(t + i * 30000); p = S.multiPar(t + 90000); } catch { p = 'threw'; }
    check('a2 Claude asks to slow down every 30 s: down a step a minute — 1 at a time 90 s on (the 30 s signs kept renewing the minute: it stayed at 2)', p === 1, p);
    let q = null; try { S.mpState.lv = 2; S.mpState.at = Date.now() - 60 * 60000; S.mpState.stepAt = 0; q = S.multiPar(Date.now()); } catch { q = 'threw'; }
    check('a7 the last sign an hour ago at 1 at a time: back to 4 (a step for each quiet 10 minutes — it went up one step a look)', q === 4, q);
    S.multiPut({ id: 'pr', made: Date.now(), games: [501, 502, 503].map(id => g(id)) });
    let txt = ''; try { S.mpState.lv = 1; S.mpState.at = Date.now() - 11 * 60000; S.mpState.stepAt = 0; const games = S.multiGames(S.multiGet('pr')).map((x, i) => (i < 2 ? { ...x, state: 'reading…' } : x)); txt = S.multiProgress(S.multiGet('pr'), games).txt; } catch { txt = 'threw'; }
    check('a7 the pace 11 minutes after its last sign: the progress line says no "slow down" (it named a time already past)', /^Reading 2 at once — 0 of 3 read · IND @ CLE, BOS @ DAL$/.test(txt), txt);
  }

  // ── a3: the summary ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now(), ago = now - 864e5;
    const top = [{ gi: 0, ref: 'T1' }, { gi: 1, ref: 'T1' }];
    const mk = (s0, s1) => [{ ...g(501, ago), rec: s0, state: '' }, { ...g(502, ago), rec: s1, state: '' }];
    S.multiPut({ id: 'p1', made: ago - 3600e3, games: [g(501, ago), g(502, ago)] });
    const prov = mk({ settled: { at: now, firm: false, picks: [{ ref: 'T1', done: 'won' }] } }, { settled: { at: now, firm: false, picks: [{ ref: 'T1', done: 'lost' }] } });
    let w1 = 'x'; try { w1 = S.multiSumKeep(S.multiGet('p1'), prov, top, [], S.multiTally(top, [], prov), 60); } catch { w1 = 'threw'; }
    const open = mk({ settled: { at: now, firm: true, open: 1, picks: [{ ref: 'T1', done: 'won' }] } }, { settled: { at: now, firm: true, picks: [{ ref: 'T1', done: 'lost' }] } });
    let w2 = 'x'; try { w2 = S.multiSumKeep(S.multiGet('p1'), open, top, [], S.multiTally(top, [], open), 60); } catch { w2 = 'threw'; }
    check('a3 a list\'s summary waits for readings done with: not from a first (provisional) settle, nor while a line is left to the review', w1 === false && w2 === false && !(S.multiGet('p1') || {}).sum, { w1, w2, sum: (S.multiGet('p1') || {}).sum });
    const firm = mk({ settled: { at: now, firm: true, picks: [{ ref: 'T1', done: 'won' }] } }, { settled: { at: now, firm: true, picks: [{ ref: 'T1', done: 'lost' }] } });
    let m1 = null, m2 = null, w3 = 'x'; try { S.multiSumKeep(S.multiGet('p1'), firm, top, [], S.multiTally(top, [], firm), 60); m1 = JSON.stringify(S.multiGet('p1').sum.m); } catch { m1 = 'threw'; }
    const rev = mk({ ...firm[0].rec, graded: { at: now + 5000, picks: [{ ref: 'T1', result: 'loss' }] } }, firm[1].rec);
    try { w3 = S.multiSumKeep(S.multiGet('p1'), rev, top, [], S.multiTally(top, [], rev), 60); m2 = JSON.stringify(S.multiGet('p1').sum.m); } catch { m2 = 'threw'; }
    check('…settled for good: kept; the review then marks IND @ CLE\'s leg lost — the summary is written again with it (it was written once, never again)', m1 === '[[0,"T1",0,"w"],[1,"T1",0,"l"]]' && w3 === true && m2 === '[[0,"T1",0,"l"],[1,"T1",0,"l"]]', { m1, w3, m2 });
    // the shelf: a summary counted at another bar, or for games the index now has otherwise, is not the shelf's
    const s = S.multiGet('p1'), sumT = s && s.sum && s.sum.t;
    let a = 'x', b = 'x'; try { S.settings.minConf = 75; a = S.mhTally(S.multiGet('p1'), { read: 0, on: 0 }); S.settings.minConf = 60; } catch { a = 'threw'; }
    try { R.st.gamesIdx = { v: 1, seeded: 1, g: { 'nba:501': { s: 'nba', id: '501', sl: { pre: 1 }, f: [101, 99], rec: { pre: [0, 1, 'g'] } } } }; b = S.mhTally(S.multiGet('p1'), { read: 0, on: 0 }); } catch { b = 'threw'; }
    const J = JSON.stringify;
    check('…"Your lists" never shows a summary counted at another bar (60% → your bar now 75%), nor one the games index has moved past (a game reviewed since)', !!sumT && J(a) !== J(sumT) && J(b) !== J(sumT) && a !== 'threw' && b !== 'threw', { a, b, sumT });
  }

  // ── a4: the shelf's results kept; the simulations kept; one simulation a turn ────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now();
    const ix = {}; for (let i = 0; i < 7; i++) ix[`nba:${601 + i}`] = { s: 'nba', id: String(601 + i), sl: { pre: 1 }, at: now - 3600e3 };
    R.st.gamesIdx = { v: 1, seeded: 1, g: ix };
    for (let i = 0; i < 7; i++) S.multiPut({ id: `L${i}`, made: now - 3600e3 - i * 1000, games: [g(601 + i, now - 30 * 60000)] }); // (each begun half an hour ago, nothing seen of it since: read, its results drawn — not settled, so no summary stands for them)
    S.view.multi = S.MULTI_HOME; S.view.open = true;
    let first = 0, again = -1;
    try { S.multiHomeHtml(); first = S.mhWant.size; await until(() => S.mhWant.size === 0, 8000); skew += 21000; S.multiHomeHtml(); again = S.mhWant.size; } catch { again = 'threw'; }
    check('a4 seven lists on "Your lists", nothing in play: their results worked out once — 21 s later none is built again (every list was, every 20 s, past multiBuilt\'s memory of 6)', first === 7 && again === 0, { first, again });
    let n0 = -1, n1 = -2; try { S.multiSims.set('x|1|y', { legs: new Map() }); n0 = S.multiSims.size; S.multiHome(); n1 = S.multiSims.size; } catch { n1 = 'threw'; }
    check('…"‹ Your lists" from a list keeps the simulations made (the shelf would make them again for every list)', n0 > 0 && n1 === n0, { n0, n1 });
    let n2 = -1; try { S.view.multi = S.MULTI_HOME; click(S, 'multiOpen', { id: 'L0' }); n2 = S.multiSims.size; } catch { n2 = 'threw'; }
    check('…and a list opened from "Your lists" keeps them too (its results were just worked out with them)', n0 > 0 && n2 === n0 && S.view.multi === 'L0', { n0, n2 });
  }
  {
    const X = load(['sgpPlayerOf', 'sgpBuild', 'sgpRow', 'sgpLeg', 'sgpSim', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'diag'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
    const { FX, moment, build } = require('./_sgp_fx')(X, 60);
    const R = await tab(), S = R.S, now = Date.now(), at0 = now - 2 * 3600e3;
    const games = [['nba', 611], ['nhl', 612], ['soccer', 613]];
    games.forEach(([sp, id], i) => { const b = build(X, moment(FX[sp]()), { at: at0 + i }); R.st[`pred:${sp}:${id}`] = { ...JSON.parse(JSON.stringify(b.saved)), sport: sp, kind: 'pre', bar: 60, start: new Date(now + 864e5).toISOString() }; });
    R.st.gamesIdx = { v: 1, seeded: 1, g: Object.fromEntries(games.map(([sp, id]) => [`${sp}:${id}`, { s: sp, id: String(id), sl: { pre: 1 }, at: at0 }])) };
    S.multiPut({ id: 'sims', made: now, games: games.map(([sp, id]) => ({ key: `${sp}:${id}`, sport: sp, id, label: `G${id}`, start: now + 864e5 })) });
    S.view.multi = S.MULTI_HOME; S.view.open = true; S.multiSims.clear();
    let one = -1, built = 'x', all = -1;
    try { S.mhWant.clear(); S.mhWant.add('sims'); S.mhFill(); one = S.multiSims.size; built = S.mhWant.has('sims'); await until(() => S.mhWant.size === 0, 8000); all = S.multiSims.size; } catch { built = 'threw'; }
    check('a4 a list of three games with simulations to make: one simulation a turn of the shelf, the list built once they are made (it was one long task)', one === 1 && built === true && all === 3, { one, built, all });
  }

  // ── a5: a list older than the games index ────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now();
    let reads = 0; const big = { ...READ, kind: 'pre', sport: 'nba', at: now - 30 * 864e5 };
    for (const id of [501, 502]) Object.defineProperty(R.st, `pred:nba:${id}`, { enumerable: true, configurable: true, get() { reads++; return big; }, set() {} });
    R.st.gamesIdx = { v: 1, seeded: 1, g: {} };
    S.multiPut({ id: 'old', made: now - 12 * 864e5, pin: now, games: [g(501, now - 11 * 864e5), g(502, now - 11 * 864e5)] });
    S.view.multi = S.MULTI_HOME; S.view.open = true;
    let h = '', r0 = -1; try { reads = 0; S.multiHomeSig(); h = S.multiHomeHtml(); r0 = reads; } catch { h = 'threw'; }
    check('a5 a pinned list whose games the index no longer lists: its card drawn ("read 2 of 2") without loading either reading (each was read whole, every look of the shelf)', r0 === 0 && /read 2 of 2/.test(h), { reads: r0, card: (h.match(/read \d of \d[^<]*/) || [])[0] });
  }

  // ── a6: a list the reader can't read ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab({ settings: { dailyBudget: 0 } }), S = R.S;
    S.multiPut({ id: 'nb', made: Date.now(), games: [501, 502, 503].map(id => g(id)) });
    S.view.multi = S.MULTI_HOME; S.view.open = true;
    let h = ''; try { h = S.multiHomeHtml(); } catch { h = 'threw'; }
    check('a6 today\'s budget spent: the list is not under "Reading now" (nothing reads it) — its card says why', !/Reading now/.test(h) && /not read yet — today's budget is spent/.test(h), (h.match(/read \d of \d[^<]*/) || [])[0]);
  }

  // ── a9: kept with 30 pinned; Pin refused at 25 ───────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now();
    R.st.multi = { v: 1, sets: Array.from({ length: 30 }, (_, i) => ({ id: `pin${i}`, made: now - 60000 - i, pin: now - 60000 - i, games: [g(501)] })) };
    let ok = 'x'; try { ok = S.multiPut({ id: 'fresh', made: now, games: [g(502)] }); } catch { ok = 'threw'; }
    check('a9 30 lists pinned (from before the limit), a new one made: it is kept — and multiPut says so only when it is (it said yes, and the list was cut by its own write)', ok === true && !!S.multiGet('fresh') && S.multiAll().length === S.MULTI_SETS, { ok, kept: !!S.multiGet('fresh'), n: S.multiAll().length });
    R.st.multi = { v: 1, sets: [...Array.from({ length: 25 }, (_, i) => ({ id: `q${i}`, made: now - 60000 - i, pin: now - 60000 - i, games: [g(501)] })), { id: 'u', made: now, games: [g(503)] }] };
    S.view.multi = 'u'; S.view.open = true;
    let h = ''; try { click(S, 'multiPin'); h = S.multiHtml(); } catch { h = 'threw'; }
    check('…25 pinned: Pin on another is refused, and the list says so (pinning past that could leave no room for a new list)', !(S.multiGet('u') || {}).pin && /25 lists are pinned already — unpin one on "Your lists" to pin this one/.test(h), { pin: (S.multiGet('u') || {}).pin, MULTI_PINS: has(S, 'MULTI_PINS') ? S.MULTI_PINS : null });
  }

  // ── a8: a name being composed ────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab({ doc: stubDoc() }), S = R.S;
    S.multiPut({ id: 'r1', made: Date.now(), games: [g(501), g(502)] });
    let v1 = 'x', v2 = 'x';
    try { S.mount(); S.view.open = true; S.view.multi = 'r1'; S.view.mren = { id: 'r1', v: 'Fri' };
      lsn('input').forEach(f => f({ target: { dataset: { mren: '' }, value: 'Fri ni' }, isComposing: true })); v1 = S.view.mren.v;
      lsn('compositionend').forEach(f => f({ target: { dataset: { mren: '' }, value: 'Fri night' } })); v2 = S.view.mren.v; } catch (e) { v1 = 'threw ' + e.message; }
    check('a8 a list\'s name typed with an IME: a word still being composed waits — kept once the composition ends', v1 === 'Fri' && v2 === 'Fri night', { v1, v2 });
  }

  // ── a10: the notes' words ────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S;
    let notes = ''; try { notes = fs.readFileSync(NOTES, 'utf8'); } catch { notes = ''; }
    const line = (notes.split('\n').find(l => /`bgListGathering(?:\(\))?`/.test(l)) || '');
    S.multiPut({ id: 'n3', made: Date.now(), games: [501, 502, 503].map(id => g(id)) });
    let txt = ''; try { S.mpState.lv = 0; const games = S.multiGames(S.multiGet('n3')).map((x, i) => (i < 2 ? { ...x, state: 'reading…', step: 'Claude is reading the game (no odds)' } : x)); txt = S.multiProgress(S.multiGet('n3'), games).txt; } catch { txt = ''; }
    check('a10 the notes: the checks that wait while a list gathers are named as the script has them (bglTick, not raTick); the progress line\'s example is what multiProgress says', /`bglTick`/.test(line) && !/raTick/.test(line) && !!txt && notes.includes(`"${txt}"`), { line: line.slice(0, 220), txt });
  }
  done();
})().catch(e => { console.log('WRONG the test crashed: ' + (e && e.stack || e)); done(); });
