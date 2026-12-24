// 1.67.0 (a) — the games list reads every game at once, and every list is kept and easy to find (the user, Dec 17 2026: "In the
// multi-games section, when I select multiple games, have it read all of them simultaneously so it finishes faster. Also, if I start a
// list and back out, make sure that read list is saved and organized somewhere accessible."). In order: §1 up to MULTI_PAR (4) of a list's
// games in flight at once — each its own run, mark, hold and step; the lease names them; N started together never pass the budget; the
// pace down to 2, then 1, after Anthropic says to slow down (429 / 529) and back up; the progress line; Stop / an edit stop each game in
// flight; the other background sources wait. §2 the picker's draft. §3 "Your lists" — groups and cards, the head's "🎯 3/6". §4 kept
// longer (14 days, 30 lists, pinned), the summary on a settled list (and what it costs in storage). §5 Rename, Pin, Delete.
// The fixtures are made up; Real is a stand-in (GET only), Claude a stand-in that answers after a few milliseconds.
//   node tests/v167a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — the base fails its checks)
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quickWait = () => /\b(throttle|sleepFor)\b/.test(new Error().stack || '');
const TIMERS = (fn, ms) => (ms >= 8000 && !quickWait() ? 0 : setTimeout(fn, Math.min(ms, 3)));
const until = async (f, ms = 8000) => { const t0 = realNow(); while (realNow() - t0 < ms) { if (f()) return true; await sleep(5); } return false; };
const START = Math.round((realNow() + 3 * 3600e3) / 60000) * 60000;
const SIDES = { 501: ['IND', 'Pacers', 'CLE', 'Cavaliers'], 502: ['BOS', 'Celtics', 'DAL', 'Mavericks'], 503: ['LAL', 'Lakers', 'NOP', 'Pelicans'], 504: ['MIA', 'Heat', 'ORL', 'Magic'], 505: ['DEN', 'Nuggets', 'PHX', 'Suns'], 506: ['GSW', 'Warriors', 'SAC', 'Kings'] };
const mkGame = (id, start = START) => { const [ak, an, hk, hn] = SIDES[id], aid = id * 2, hid = id * 2 + 1;
  return { id, sport: 'nba', season: 2027, status: 'scheduled', dateTime: new Date(start).toISOString(), awayTeamId: aid, homeTeamId: hid, awayTeam: { id: aid, key: ak, name: an }, homeTeam: { id: hid, key: hk, name: hn }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false }; };
const READ = { summary: 's', winner: { team: 'Home', win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 },
  team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const g = (id, start = START) => ({ key: `nba:${id}`, sport: 'nba', id, label: `${SIDES[id][0]} @ ${SIDES[id][2]}`, start });
const NEW = ['mpState', 'mpSee', 'multiPar', 'mpUntil', 'multiTake', 'multiEst', 'multiFits', 'MULTI_PAR', 'MULTI_HOME', 'multiName', 'multiSumKeep', 'multiHomeHtml', 'multiChipOf', 'pickDraft', 'multiTc', 'multiTcTxt', 'bgRuns', 'leaseHas'];
const NAMES = ['BGQ', 'cur', 'view', 'bgTick', 'bgGate', 'multiNext', 'multiAll', 'multiGet', 'multiPut', 'multiGames', 'multiProgress', 'multiHtml', 'pickHtml', 'pickAct', 'pickOpen', 'pickCost', 'multiStop',
  'onClick', 'headHtml', 'wrappedFetch', 'diag', 'settings', 'spend', 'TAB_ID', 'bgReadAll', 'MULTI_KEEP', 'MULTI_SETS', 'multiRead', 'multiWrite', 'multiTally', 'claudeJson', 'bgPrefetch', 'bgStep', 'loadPreds', ...NEW.map(n => `~${n}`)];
const has = (S, n) => { try { return S[n] !== undefined; } catch { return false; } };
const HOME = S => (has(S, 'MULTI_HOME') ? S['MULTI_HOME'] : '(no lists view)'); // (the base has none: its checks fail, never crash)
const tab = async (o = {}) => {
  const st = o.st || {};
  if (!st.settings) st.settings = { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, deep: false, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) };
  const R = { st, fetched: [], methods: new Set(), calls: 0, flight: 0, max: 0, seen: [], hold: !!o.hold, status: o.status || null };
  const answer = p => { const m2 = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p), m3 = /^\/teams\/(\d+)\/sport\/nba$/.exec(p); let body = {};
    if (m2 && SIDES[m2[1]]) body = { game: mkGame(+m2[1]) }; else if (m3) { const t = +m3[1], sd = SIDES[Math.floor(t / 2)]; body = sd ? { team: { id: t, sport: 'nba', key: sd[t % 2 ? 2 : 0], name: sd[t % 2 ? 3 : 1] } } : {}; }
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  const f = (url, init = {}) => { const u = new URL(url); skew += 200; R.fetched.push(u.pathname); R.methods.add(init.method || 'GET'); return sleep(1).then(() => answer(u.pathname)); };
  const gm = o2 => {
    if (!/^https:\/\/api\.anthropic\.com\//.test(String(o2.url))) return undefined;
    R.calls++; R.flight++; R.max = Math.max(R.max, R.flight); try { R.seen.push({ flight: R.flight, held: Object.keys(st.spendHeld || {}), lease: st.bgLease ? JSON.parse(JSON.stringify(st.bgLease)) : null }); } catch { /* the record only */ }
    let over = false; const end = () => { if (over) return false; over = true; R.flight--; return true; };
    if (R.status) { const s0 = R.status; R.status = null; setTimeout(() => { if (end()) o2.onload({ status: s0, responseHeaders: '', responseText: JSON.stringify({ error: { message: 'Overloaded' } }) }); }, 5); return { abort() { if (end() && o2.onabort) o2.onabort(); } }; }
    if (o2.onprogress) setTimeout(() => { if (!over) o2.onprogress({ status: 200, responseText: 'event: message_start\ndata: {"type":"message_start"}\n\n' }); }, 2); // (1.80.0 S1: an answer that begins says so, as Tampermonkey does for a streamed call — the list's other games wait for that, then go)
    if (!R.hold) setTimeout(() => { if (end()) o2.onload({ status: 200, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(READ) }] }) }); }, 40);
    return { abort() { if (end() && o2.onabort) o2.onabort(); } };
  };
  R.S = load(NAMES, st, { file: FILE, fetch: f, gm, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: TIMERS });
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  R.fetched.length = 0; R.methods.clear();
  return R;
};
const click = (S, act, data = {}) => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } });

(async () => {
  // ── §1 all at once ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S;
    S.multiPut({ id: 'm1', made: Date.now(), games: [501, 502, 503, 504, 505].map(id => g(id)) });
    const out = await S.bgTick();
    const saved = [501, 502, 503, 504, 505].filter(id => !!R.st[`pred:nba:${id}`]);
    check('§1 one turn of the reader starts the list\'s games side by side: 4 read at once (MULTI_PAR) — before it, one a turn', !!out && saved.length >= 4 && R.max >= 2 && R.max <= 4, { saved, max: R.max, calls: R.calls });
    check('…each its own reading — saved as its pre-game reading, marked for the list ("pick"), two Claude calls a game', saved.every(id => R.st[`pred:nba:${id}`].auto === 'pick' && R.st[`pred:nba:${id}`].kind === 'pre') && R.calls === saved.length * 2, R.calls);
    const sides = R.seen.filter(x => x.flight >= 2);
    check('…while side by side: each game in flight held at its own estimate (`{tab}:bg:{game}` in spendHeld) and the lease naming them all, with the list', sides.length > 0 && sides.some(x => x.held.filter(k => k.startsWith(`${S.TAB_ID}:bg:nba:`)).length >= 2) && sides.some(x => x.lease && x.lease.keys && Object.keys(x.lease.keys).length >= 2 && x.lease.list === 'multi:m1'), sides.slice(0, 2));
    await until(() => !!R.st['pred:nba:505'] && !(S.BGQ.lr && S.BGQ.lr.size), 8000);
    check('…the fifth takes a slot as one frees (no pause between a list\'s games), every hold given back after', !!R.st['pred:nba:505'] && !Object.keys(R.st.spendHeld || {}).some(k => /:bg:/.test(k)), Object.keys(R.st.spendHeld || {}));
    check('…GET only to Real', [...R.methods].join() === 'GET', [...R.methods]);
  }
  { // the budget: N started together never pass it — the first as always (bgGate), each more only where its estimate fits beside the holds in flight
    const R = await tab({ settings: { dailyBudget: 1 } }), S = R.S;
    S.multiPut({ id: 'm2', made: Date.now(), games: [501, 502, 503, 504].map(id => g(id)) });
    let jobs = []; try { jobs = S.multiTake(); } catch { jobs = null; }
    const est = has(S, 'multiEst') ? S.multiEst(g(501)) : NaN, held = Object.entries(R.st.spendHeld || {}).filter(([k]) => /:bg:/.test(k)).reduce((a, [, e]) => a + e.usd, 0);
    check('§1 a $1 budget and standard readings at $0.42: two of the four started together — their holds $0.84 — never a third', Array.isArray(jobs) && jobs.length === 2 && Math.abs(est - 0.42) < 1e-9 && Math.abs(held - 0.84) < 1e-6, { n: jobs && jobs.length, est, held });
    check('…the picker\'s cost line is the same number a game is held at (multiEst)', Math.abs(S.pickCost([g(501), g(502)]).usd - 2 * est) < 1e-9, S.pickCost([g(501), g(502)]));
    check('…the picker says up to 4 at once', (() => { S.pickOpen(); S.view.pick.sel = [g(501), g(502)]; return /Up to 4 at once, in the background/.test(S.pickHtml()); })());
  }
  { // the pace: 429 / 529 → 2 at once, again → 1, then back up a step every MP_HOLD
    const R = await tab({ status: 529 }), S = R.S;
    let lv = []; try { await S.claudeJson('sys', 'user', { type: 'object' }, 'hint', 100, null, { retries: 1, what: 'reading' }); lv.push(S.multiPar()); } catch { lv.push('threw'); }
    check('§1 Anthropic overloaded (529) on a call: the list reads 2 at once for a while (the call itself retried and answered)', lv[0] === 2 && R.calls === 2, { lv, calls: R.calls });
    let p = []; try { const now = Date.now(); S.mpSee(now + 1000); p.push(S.multiPar(now + 1000)); S.mpSee(now + 62000); p.push(S.multiPar(now + 62000)); p.push(S.multiPar(now + 62000 + 10 * 60000)); p.push(S.multiPar(now + 62000 + 20 * 60000 + 1)); } catch { p = null; }
    check('…a burst is one step (still 2), another sign a minute on → 1; back up a step every 10 quiet minutes (2, then 4)', JSON.stringify(p) === '[2,1,2,4]', p);
    try { S.mpState.lv = 1; S.mpState.at = Date.now(); } catch { /* base */ }
    S.multiPut({ id: 'm3', made: Date.now(), games: [501, 502, 503].map(id => g(id)) });
    const games = S.multiGames(S.multiGet('m3')).map((x, i) => (i < 2 ? { ...x, state: 'reading…', step: 'Checking the game' } : x));
    const pr = S.multiProgress(S.multiGet('m3'), games);
    check('§1 the progress line: "Reading 2 at once — 0 of 3 read · IND @ CLE, BOS @ DAL" and the pace Claude asked for', !!pr && /^Reading 2 at once — 0 of 3 read · IND @ CLE, BOS @ DAL \(Claude asked to slow down — 2 at a time until /.test(pr.txt), pr && pr.txt);
    let pf = 'x'; try { S.mpState.lv = 0; pf = S.bgPrefetch({ key: 'nba:501', group: 'multi:m3' }, null); } catch { pf = 'threw'; }
    check('…the read-ahead of the next game only at one at a time (at 4 the next game is read beside it in its own run)', pf === null, pf);
  }
  { // Stop: every game in flight stops; the other sources wait while a list reads
    const R = await tab({ hold: true }), S = R.S;
    S.multiPut({ id: 'm4', made: Date.now(), games: [501, 502, 503].map(id => g(id)) });
    const t = S.bgTick();
    const three = await until(() => R.flight === 3, 8000);
    check('§1 three games with Claude at once (Claude holding its answers)', three && has(S, 'bgRuns') && S.bgRuns().length === 3, { flight: R.flight });
    S.multiStop('m4'); await t;
    const B = S.bgReadAll();
    check('…Stop: each of the three stops — no reading saved, each marked stopped, the lease free', [501, 502, 503].every(id => !R.st[`pred:nba:${id}`] && B[`nba:${id}`] && B[`nba:${id}`].st === 'skipped' && B[`nba:${id}`].why === 'stopped') && R.flight === 0 && !(R.st.bgLease && R.st.bgLease.by === S.TAB_ID && Date.now() - R.st.bgLease.at < 60000 && R.st.bgLease.keys), { B, flight: R.flight, lease: R.st.bgLease });
  }
  { // an edit without a game: that game stops, the others go on; the other background sources wait while a list reads
    const R = await tab({ hold: true }), S = R.S;
    S.multiPut({ id: 'm5', made: Date.now(), games: [501, 502].map(id => g(id)) });
    const t = S.bgTick(); await until(() => R.flight === 2, 8000);
    const s = S.multiGet('m5'); s.games = [g(501)]; S.multiPut(s);
    let runs = []; try { for (const r of S.bgRuns()) S.bgStep(r); runs = S.bgRuns().map(r => [r.key, r.ctl.signal.aborted]); } catch { runs = null; }
    check('§1 the list edited without BOS @ DAL: its reading stops at its next step, IND @ CLE\'s goes on', JSON.stringify(runs) === '[["nba:501",false],["nba:502",true]]', runs);
    S.BGQ.left.push({ key: 'nba:506', sport: 'nba', id: 506, label: 'GSW @ SAC', start: START, src: 'left' });
    S.settings.auto = true; R.st.settings.auto = true; R.st.settings.together = true;
    const n0 = R.calls; await S.bgTick();
    check('…while a list reads, a deep reading you left waits (the other sources stay one at a time, after the list)', S.BGQ.left.length === 1 && R.calls === n0, { left: S.BGQ.left.length, calls: R.calls - n0 });
    S.multiStop('m5'); await t;
  }

  // ── §2 the picker's draft ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, day = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    R.st[`slate:nba:${day}`] = { at: Date.now(), games: [501, 502, 503].map(id => ({ id, start: START, away: SIDES[id][0], home: SIDES[id][2], label: `${SIDES[id][0]} @ ${SIDES[id][2]}` })) };
    S.pickOpen(); S.view.pick.day = START > new Date(new Date().setHours(23, 59, 59, 999)).getTime() ? 1 : 0;
    for (const id of [501, 502, 503]) { S.view.pick.sel.length; click(S, 'pickTog', { k: `nba:${id}` }); }
    if (S.view.pick.sel.length < 3) S.view.pick.sel = [g(501), g(502), g(503)], click(S, 'pickTog', { k: 'nba:504' }); // (the day list's own shape aside: the picks themselves)
    const dr = R.st.multiDraft;
    check('§2 picked for a new list: kept as a draft in storage as you pick (keys, labels, starts — no odds)', !!dr && Array.isArray(dr.sel) && dr.sel.length === 3 && dr.sel.every(x => x.key && x.label && x.start) && !/Spread|overUnder|Moneyline/i.test(JSON.stringify(dr)), dr);
    click(S, 'pickClose'); S.pickOpen();
    const h = S.pickHtml();
    check('…the picker closed and opened again: "Your picks from before — 3 games" with Continue and Discard', /Your picks from before — 3 games/.test(h) && /data-act="pickDraftUse"/.test(h) && /data-act="pickDraftDrop"/.test(h) && S.view.pick.sel.length === 0, h.slice(0, 200));
    click(S, 'pickDraftUse');
    check('…Continue: the three back in the picker', S.view.pick.sel.map(x => x.key).join() === 'nba:501,nba:502,nba:503' && !/Your picks from before/.test(S.pickHtml()));
    S.view.pick.sel = [g(501)]; click(S, 'pickClear');
    check('…Clear: the draft goes with them', R.st.multiDraft === undefined, R.st.multiDraft);
    // the offer kept until read: read two of three — the third stays the draft
    R.st.multiDraft = { at: Date.now(), sel: [g(501), g(502), g(503)] };
    S.pickOpen(); S.view.pick.sel = [g(501), g(502)]; click(S, 'pickRead');
    check('§2 "Read them" with two of the three offered: the list saved, the third kept as the draft', S.multiAll().length === 1 && R.st.multiDraft && R.st.multiDraft.sel.map(x => x.key).join() === 'nba:503', R.st.multiDraft);
    S.pickOpen(); click(S, 'pickDraftDrop');
    check('…Discard: the offer gone, the draft gone (nothing picked)', !S.view.pick.offer && R.st.multiDraft === undefined);
    R.st.multiDraft = { at: Date.now(), sel: [g(501, Date.now() - 60000), g(502, Date.now() - 1000)] };
    let d0 = 'x'; try { d0 = S.pickDraft(); } catch { d0 = 'threw'; }
    check('…a draft whose games have all started is offered no more (forgotten)', d0 === null && R.st.multiDraft === undefined, d0);
  }

  // ── §3 "Your lists" and the head's chip ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now(), d = new Date(now), noon = k => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12).getTime();
    const ix = {}, put = (id, e) => { ix[`nba:${id}`] = { s: 'nba', id: String(id), sl: { pre: 1 }, ...e }; };
    put(502, {}); put(503, { f: [100, 98] }); put(504, {}); put(505, { f: [99, 101] }); put(506, { f: [90, 91] });
    R.st.gamesIdx = { v: 1, seeded: 1, g: ix };
    R.st.bgLive = { 'nba:502': { st: 'live', at: now, sc: [50, 48], pn: '3rd' } };
    S.multiPut({ id: 'mNow', made: now - 1000, games: [g(501)] });
    S.multiPut({ id: 'mToday', made: now - 2000, games: [g(502, noon(0)), g(503, noon(0))] });
    S.multiPut({ id: 'mNext', made: now - 3000, games: [g(504, noon(2))] });
    S.multiPut({ id: 'mOld', made: now - 6 * 864e5, games: [g(505, noon(-5))] });
    S.multiPut({ id: 'mPin', made: now - 21 * 864e5, pin: now - 20 * 864e5, games: [g(506, noon(-20))] });
    click(S, 'pickHead');
    const h = S.multiHtml(), pos = k => h.indexOf(k);
    check('§3 🎯 with lists kept opens on "Your lists" (not the picker)', S.view.multi === HOME(S) && !S.view.pick && /Your lists/.test(h), S.view.multi);
    check('…grouped: Reading now, Today, Upcoming, Earlier (by day) — in that order', pos('Reading now') > 0 && pos('Reading now') < pos('>Today<') && pos('>Today<') < pos('Upcoming') && pos('Upcoming') < pos('Earlier'), [pos('Reading now'), pos('>Today<'), pos('Upcoming'), pos('Earlier')]);
    check('…each card: its name (its day and sports) · its games, "read N of M", in play / final' /* (1.70.7 F28: the space before "·" a no-break one — a phone's inline-flex link dropped it) */, /data-id="mToday"><b>\w{3} \w{3} \d{1,2} · NBA<\/b>(?: |&nbsp;)· 2 games<\/button><span class="dim">read 2 of 2 · 1 in play · 1 final</.test(h) && /data-id="mNow"><b>[^<]+<\/b>(?: |&nbsp;)· 1 game<\/button><span class="dim">read 0 of 1</.test(h), (h.match(/data-id="mToday".{0,200}/) || [])[0]);
    check('…a pinned list kept past 14 days, 📌 by its name; "＋ New list" opens the picker', /data-id="mPin"><b>📌 /.test(h) && /data-act="pick">＋ New list/.test(h));
    click(S, 'pick'); click(S, 'pickClose');
    check('…its Cancel goes back to "Your lists"', S.view.multi === HOME(S) && !S.view.pick);
    // the head's chip while a list is read
    S.multiPut({ id: 'mRd', made: now, games: [g(502, START), g(501), g(503, START)] });
    const ctl = new AbortController(); if (!S.BGQ.lr) S.BGQ.lr = new Map(); /* (the base has no runs side by side) */ S.BGQ.lr.set('nba:501', { key: 'nba:501', src: 'pick', group: 'multi:mRd', ctl, step: 'Claude is reading the game (no odds)', label: 'IND @ CLE' });
    // (1.83.8: the chip in the head is a ring and "2/3" at Lists, in the top row — drawn in tests/v185_nav_unit.js; what it says and where the word leads here)
    const ch = S.multiChipOf(Date.now() + 3000) /* (looked at once in 2 s) */; S.view.multi = S.view.pick = null;
    check('§3 a list being read: Lists carries "2/3" (read 2 of 3)', ch && ch.id === 'mRd' && ch.d === 2 && ch.n === 3, ch);
    click(S, 'pickHead');
    check('…tapped: that list opens', S.view.multi === 'mRd' && /Your games · 3 games/.test(S.multiHtml()));
    check('…a page with no game has the same top row (one row, made once, outside the pages)', /<div class="card">\$\{nvRowHtml\(\)\}/.test(require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')));
    S.BGQ.lr.delete('nba:501');
  }

  // ── §4 kept longer, and the summary of a settled list ───────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now();
    S.multiPut({ id: 'k10', made: now - 11 * 864e5, games: [g(501, now - 10 * 864e5)] });
    S.multiPut({ id: 'k15', made: now - 16 * 864e5, games: [g(502, now - 15 * 864e5)] });
    S.multiPut({ id: 'k15p', made: now - 16 * 864e5, pin: now, games: [g(503, now - 15 * 864e5)] });
    check('§4 kept 14 days after its last game (3 before): 10 days ago kept, 15 gone — a pinned one kept until unpinned', S.multiAll().map(s => s.id).sort().join() === 'k10,k15p', S.multiAll().map(s => s.id));
    for (let i = 0; i < 32; i++) S.multiPut({ id: `n${i}`, made: now - 1000 + i, games: [g(504)] });
    const L = S.multiAll();
    check('…30 lists at most (10 before), a pinned one first among them', L.length === 30 && L[0].id === 'k15p' && !L.some(s => s.id === 'n0'), { n: L.length, first: L[0] && L[0].id });
    // the summary: every game settled → its tally and each shown leg's mark kept on the list
    R.st.multi = { v: 1, sets: [] };
    S.multiPut({ id: 'sum', made: now - 2 * 864e5, games: [g(501, now - 864e5), g(502, now - 864e5)] });
    const s = S.multiGet('sum');
    const games = [{ ...g(501), key: 'nba:501', rec: { settled: { at: now, firm: true, picks: [{ ref: 'T1', done: 'won' }] } }, state: '' }, { ...g(502), key: 'nba:502', rec: { settled: { at: now, firm: true, picks: [{ ref: 'T1', done: 'lost' }, { ref: 'T2', done: 'void' }] } }, state: '' }];
    const top = [{ gi: 0, ref: 'T1' }, { gi: 1, ref: 'T1' }, { gi: 1, ref: 'T2' }];
    let ok = false, t = null; try { t = S.multiTally(top, [], games); ok = S.multiSumKeep(s, games, top, [], t, 60); } catch { ok = false; }
    const sum = (S.multiGet('sum') || {}).sum, bytes = sum ? JSON.stringify(sum).length : 0;
    check('§4 a list whose games are all settled keeps its summary: the tally (1 in · 1 out · 1 void) and each shown leg\'s mark', ok && !!sum && JSON.stringify(sum.t.l) === '[1,1,1,0,0,0]' && JSON.stringify(sum.m) === '[[0,"T1",0,"w"],[1,"T1",0,"l"],[1,"T2",0,"v"]]' && sum.k === 'team' && sum.T === 60, sum);
    console.log(`MEASURE the summary of a settled 2-game list with 3 legs: ${bytes} bytes in storage`);
    const big = Array.from({ length: 16 }, (_, i) => ({ key: `nba:${600 + i}`, rec: { settled: { at: now, firm: true, picks: [1, 2, 3, 4].map(k => ({ ref: `T${k}`, done: k % 2 ? 'won' : 'lost' })) } }, state: '' }));
    const topB = big.flatMap((x, gi) => [1, 2, 3].map(k => ({ gi, ref: `T${k}` }))).slice(0, 12), combosB = Array.from({ length: 12 }, (_, i) => ({ legs: [0, 1, 2, 3, 4, 5].map(j => ({ gi: (i + j) % 16, ref: `T${1 + (j % 4)}` })) }));
    let bigBytes = 0; try { S.multiPut({ id: 'big', made: now - 2 * 864e5, games: big.map((x, i) => g(501 + (i % 6), now - 864e5)) }); const sB = S.multiGet('big'); S.multiSumKeep(sB, big, topB, combosB, S.multiTally(topB, combosB, big), 60); bigBytes = JSON.stringify(S.multiGet('big').sum || {}).length; } catch { bigBytes = -1; }
    console.log(`MEASURE the summary of a settled 16-game list (12 best picks, 12 six-leg combos): ${bigBytes} bytes in storage (60 legs' marks at most)`);
    check('…what it costs in storage: a few hundred bytes — at most a few kilobytes for a whole 16-game list', bytes > 0 && bytes < 400 && bigBytes > 0 && bigBytes < 3000, { bytes, bigBytes });
    S.view.multi = HOME(S);
    let hh = ''; try { hh = S.multiHomeHtml(); } catch { hh = ''; }
    check('…its card on "Your lists" says its results from the summary — no reading loaded', /(?:So far|Final) — legs 1 in · 1 out · 1 void · 0 open/.test(hh) /* (1.70.10 d: a list whose every leg is decided says "Final —", the list's own rule) */, (hh.match(/So far[^<]*/) || [])[0]);
  }

  // ── §5 the name, Rename, Pin, Delete ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const R = await tab(), S = R.S, now = Date.now(), wed = new Date(2026, 11, 16, 19, 30).getTime();
    let nm = ''; try { nm = S.multiName({ id: 'x', games: [{ ...g(501, wed), sport: 'nba' }, { key: 'nhl:701', sport: 'nhl', id: 701, label: 'BOS @ TOR', start: wed + 3600e3 }] }); } catch { nm = ''; }
    check('§5 a list\'s own name: its first game\'s day and its sports — "Wed Dec 16 · NBA, NHL"', nm === 'Wed Dec 16 · NBA, NHL', nm);
    S.multiPut({ id: 'r1', made: now, games: [g(501), g(502)] }); S.multiPut({ id: 'r2', made: now, games: [g(503), g(504)] });
    S.view.multi = 'r1'; S.view.open = true;
    let h = S.multiHtml();
    check('…the list\'s view: its name, "‹ Your lists", Rename and Pin — its old head kept ("Your games · 2 games · NBA")', /data-act="multiHome"/.test(h) && /data-act="multiRen"/.test(h) && /data-act="multiPin"/.test(h) && /Your games · 2 games · NBA/.test(h));
    click(S, 'multiRen'); h = S.multiHtml();
    check('…Rename: a field for the name (no key to press — Save)', !!S.view.mren && /<input data-mren/.test(h) && /data-act="multiRenOk">Save/.test(h));
    if (S.view.mren) S.view.mren.v = '  Friday   night  '; click(S, 'multiRenOk');
    check('…Save: the name kept on the list (spaces tidied) and shown', S.multiGet('r1').name === 'Friday night' && /<b>Friday night<\/b>/.test(S.multiHtml()) && !S.view.mren, S.multiGet('r1').name);
    click(S, 'multiPin');
    check('…Pin: kept until you unpin it ("Unpin" offered, 📌)', +S.multiGet('r1').pin > 0 && /data-act="multiPin"[^>]*>Unpin/.test(S.multiHtml()) && /📌 Friday night/.test(S.multiHtml()));
    click(S, 'multiPin');
    check('…Unpin: as the others again', !S.multiGet('r1').pin);
    S.view.multi = 'r1'; click(S, 'multiDel');
    check('…Delete: forgotten, back on "Your lists" while another is kept', !S.multiGet('r1') && S.view.multi === HOME(S), S.view.multi);
    S.view.multi = 'r2'; click(S, 'multiDel');
    check('…the last one deleted: back to the game', !S.multiGet('r2') && S.view.multi === null, S.view.multi);
  }
  done();
})().catch(e => { console.log('WRONG the test crashed: ' + (e && e.stack || e)); done(); });
