// 1.21: the fixes from the USI @ WGA live test (men's college basketball, Dec 1 2026), checked one by one without a browser.
//  1. the freeze: the sign-in is caught from every request shape (fetch with an array of headers, a URL object, XMLHttpRequest), and the
//     script counts its own requests by method and host for the 🔧 report (GET only to Real, POST only to Anthropic);
//  2. the end of a game: "End 2nd" / final settle every pick on Real's numbers (push, void, overtime, regulation-only markets, soccer
//     extra time), and the review waits for settled numbers, runs once per reading, and backs off when Claude can't be reached;
//  3. the live % starts at the when-made %, moves with the game, and the same bet is priced by one reading everywhere (1.22: the panel
//     no longer shows that % — it drives the drift trigger and the hover box's "now"; the line under a pick says in words how it's going,
//     and which reading's numbers price it);
//  4. the slipped rule (1.22: no slipped box on the panel — a row keeps its number, coloured by its grade: g-a…g-f, the letter is never
//     shown);  5. one row per bet across the sections;  6. the card text.
// Fixtures are shaped like Real's responses (box columns by Real's labels, periods '1st' / '2nd', periodName 'End 2nd').
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const seen = []; // what the stand-in Real was asked: path, method, whether it carried a sign-in — never a header value
let realAnswer = () => ({});
const fetchStandIn = async (url, init) => {
  const u = new URL(typeof url === 'string' ? url : url.url || url.href);
  seen.push({ path: u.pathname, method: (init && init.method) || 'GET', signed: !!(init && init.headers && Object.keys(init.headers).some(k => /^real-/i.test(k))) });
  const body = realAnswer(u.pathname);
  return { status: (body && body.__status) || 200, ok: !(body && body.__status), headers: { get: () => null }, json: async () => body };
};
class FakeXHR { open() {} setRequestHeader() {} send() {} }
let claudeCalls = 0, claudeAnswer = () => ({});
const store = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
const S = load(['headersObj', 'wrappedFetch', 'realGetRaw', 'diag', 'diagReport', 'netLine', 'netOk', 'callClaude', 'endState', 'trackPick', 'liveOf', 'stampLive0', 'newerBet', 'pickState',
  'predHtml', 'cur', 'view', 'settings', 'tagBets', 'sorted', 'earlierPlan', 'earlierHtml', 'againstHtml', 'watchHtml', 'teamRow', 'propRow', 'pickShown', 'snapEarlier', 'partWord', 'slipOf',
  'gradeOne', 'gradePending', 'getLearn', 'READING_SYSTEM', 'riskHtml', 'gradeOf', 'teamStatChance', 'shownConf', 'trackHtml', 'bandOf', 'bandTxt', 'betObj', 'betRelation', 'heldReadings', 'flipCheck', 'startFrac', 'pickLine', 'partName', 'watchMode', 'PICKS_SYSTEM', 'fillAlts', 'clockTxt', 'netAll', 'netFlush', 'sameBetKey', 'foldedHtml', 'betOf', 'restBet', 'periodSummary', 'partWord', 'propRow', 'loadPreds', 'scoreAt'], store,
  { fetch: fetchStandIn, win: { XMLHttpRequest: FakeXHR }, claude: body => { claudeCalls++; return claudeAnswer(body); }, setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0) }); // short waits (Real's request spacing) run; long ones never fire
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const text = html => String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const noPm = html => String(html).replace(/ <span class="dim pfm">\([^<]*\)<\/span>/g, ''); // 1.65.0: the chip of his minutes and fouls (v165a_unit) left out
// 1.23: a live pick's line is in numbers — what it has, what it needs, the time left of its own stretch of the game and where it's projected
// to end — built from the tracker's own numbers (st.nums; its words, st.txt, are unchanged). This is the text that line should read.
// (1.29: then where it is likely to end — " · likely 7–12", the calm band — tests/v129_calm_unit.js checks its numbers)
// (1.69.0 (k): a side's margin in words — "WGA by 20.6", "level" — as Results writes it, the user's "Yes go with the recommendation"; it was "WGA +20.6")
const numsTxt = n => !n ? '(no numbers)' : `${n.haveTxt}, ${n.needTxt} · ${Number.isFinite(n.secs) ? `${S.clockTxt(n.secs)} left` : n.leftTxt} · on track for ${n.kind === 'margin' ? (n.who ? (+Math.abs(n.have + n.more).toFixed(1) === 0 ? 'level' : `${n.have + n.more > 0 ? n.who : n.oth} by ${Math.abs(n.have + n.more).toFixed(1)}`) : `${n.have + n.more >= 0 ? '+' : '−'}${Math.abs(n.have + n.more).toFixed(1)}`) : (n.have + n.more).toFixed(1)}${S.bandOf(n) ? ` · likely ${S.bandTxt(n, S.bandOf(n))}` : ''}`;
const ltOf = html => { const m = n135(html).match(/<span class="lt" data-s="([^"]*)" data-h="([^"]*)" data-m="([^"]*)" data-k="([^"]*)" data-w="([^"]*)" data-t="([01])"><span class="lc">([^<]*)<\/span> left · on track for <b class="lp">([^<]*)<\/b><\/span>/); return m && { s: +m[1], h: +m[2], m: +m[3], k: m[4], w: m[5], t: m[6], clock: m[7], proj: m[8] }; }; // the ticker's part of the line

(async () => {
  // ---------------------------------------------------------------- 1. the sign-in, and the script's own record of its requests
  check('headers in every shape the app may pass them: a Headers object, a plain object, an array of pairs', JSON.stringify(S.headersObj([['real-request-token', 'x'], ['accept', 'y']])) === '{"real-request-token":"x","accept":"y"}' && S.headersObj({ a: 1 }).a === 1 && S.headersObj({ forEach: fn => { fn('v', 'real-k'); } })['real-k'] === 'v' && S.headersObj(null) === null);
  const x = new FakeXHR(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy-token'); x.send(); // the app asks Real for something with XMLHttpRequest
  realAnswer = () => ({ game: { id: 9 } });
  const got = await S.realGetRaw('/games/9/sport/ncaam/light');
  check('a sign-in the app sent with XMLHttpRequest is picked up: the script\'s own GET goes out signed', got?.game?.id === 9 && seen.length === 1 && seen[0].signed && seen[0].method === 'GET', seen.map(r => `${r.method} ${r.path} signed:${r.signed}`));
  await S.wrappedFetch('https://web.realapp.com/games/9/sport/ncaam/feed', { headers: [['real-request-token', 'dummy-2']] }).catch(() => null);
  await S.wrappedFetch(new URL('https://web.realapp.com/games/9/sport/ncaam/plays'), {}).catch(() => null);
  check('…the app\'s own fetches still go out untouched, whatever shape they come in (an array of headers, a URL object)', seen.length === 3 && seen[1].path === '/games/9/sport/ncaam/feed', seen.length);
  claudeAnswer = () => ({ ok: 1 });
  await S.callClaude({ model: 'x', messages: [] });
  const tally = S.netAll().by;
  check('the script counts its own requests by method and host (nothing else about them), apart from the problem log', tally['GET web.realapp.com'] === 1 && tally['POST api.anthropic.com'] === 1 && Object.keys(tally).length === 2 && S.diag.net === undefined, tally);
  S.netFlush();
  const T3 = load(['netTally', 'netAll', 'netFlush'], store, { fetch: fetchStandIn }); T3.netTally('GET', 'web.realapp.com'); T3.netFlush(); // another tab's GET
  check('…every tab\'s counts add up in storage (a tab never writes over another\'s, nor over the problem log)', store.net.by['GET web.realapp.com'] === 2 && store.net.by['POST api.anthropic.com'] === 1 && S.netAll().by['GET web.realapp.com'] === 2 && Number.isFinite(store.net.since), store.net);
  const rep = S.diagReport();
  check('…and the 🔧 report says so in one line', /Requests the script itself made since .*: GET web\.realapp\.com ×2 · POST api\.anthropic\.com ×1 — GET only to Real, POST only to Anthropic \(this page since it opened: GET web\.realapp\.com ×1 · POST api\.anthropic\.com ×1; the Anthropic calls go out through Tampermonkey/.test(rep), (rep.match(/Requests the script[^\n]*/) || [''])[0]);
  check('…and would flag anything else', S.netOk({ 'GET web.realapp.com': 3 }) && !S.netOk({ 'GET web.realapp.com': 3, 'PUT web.realapp.com': 1 }) && S.netLine({}) === 'none yet');
  check('the report never holds a header value or the API key', !/dummy-token|dummy-2|sk-ant-test/.test(rep));
  check('…and it explains the browser\'s own OPTIONS pre-checks, so they aren\'t taken for writes', /OPTIONS check ahead of some reads to Real — that's the browser asking permission, not a write/.test(rep));
  { // the problem log is shared by every Real tab: a Clear in one holds in all, and a tab's own notes join the others'
    const st = { settings: { totalsHigh: false, minConf: 60 } }, A = load(['note', 'diag', 'diagReport', 'diagMergeIn'], st), B = load(['note', 'diag', 'diagReport', 'diagMergeIn'], st);
    A.note('Old', 'noted before the Clear'); st.diag = JSON.parse(JSON.stringify(A.diag)); B.diagMergeIn(); // B has it too
    const t0 = Date.now(); while (Date.now() === t0) { /* a millisecond on */ }
    st.diag = { since: Date.now(), clearedAt: Date.now(), items: {} }; // A's Clear, stored
    const t1 = Date.now(); while (Date.now() === t1) { /* a millisecond on */ }
    B.note('From B', 'noted after the Clear'); B.diagMergeIn();
    const kinds = Object.values(B.diag.items).map(it => it.kind);
    check('a Clear in one tab holds in the others (a tab that noted something before it doesn\'t bring it back), and notes made since are kept', !kinds.includes('Old') && kinds.includes('From B') && !/\[Old\]/.test(B.diagReport()), kinds);
    for (let i = 0; i < 5; i++) A.note('Twice', 'before and after a Clear'); st.diag = JSON.parse(JSON.stringify(A.diag)); B.diagMergeIn();
    const t2 = Date.now(); while (Date.now() === t2) { /* a millisecond on */ }
    st.diag = { since: Date.now(), clearedAt: Date.now(), items: {} }; const t3 = Date.now(); while (Date.now() === t3) { /* a millisecond on */ }
    B.note('Twice', 'before and after a Clear'); B.diagMergeIn();
    const tw = Object.values(B.diag.items).find(it => it.kind === 'Twice');
    check('…a kind seen before a Clear and again after it is counted from the Clear (×1, not its old count)', !!tw && tw.n === 1, tw && tw.n);
  }
  { // a read Real never answers is given up (25 s; here at once), so a live check can't stay stuck on it; a refusal is noted — never the sign-in
    class XH { open() {} setRequestHeader() {} send() {} }
    let mode = 'hang';
    const H = load(['realGetRaw', 'diag'], { settings: { totalsHigh: false, minConf: 60 } }, { fetch: () => (mode === 'hang' ? new Promise(() => {}) : Promise.resolve({ status: 401, ok: false, headers: { get: k => (/content-type/i.test(k) ? 'application/json; charset=utf-8' : null) }, json: async () => ({}) })), win: { XMLHttpRequest: XH }, setTimeout: (fn, ms) => (ms === 25000 ? setTimeout(fn, 5) : ms <= 1000 ? setTimeout(fn, ms) : 0) });
    const x = new XH(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy-3'); x.send();
    const got = await H.realGetRaw('/games/9/sport/ncaam/light');
    check('a read Real never answers is given up after 25 seconds and noted, and the caller carries on (the live check can\'t stay stuck on it)', got === null && Object.values(H.diag.items).some(it => it.kind === "Real didn't answer in time" && /games\/#\/sport\/ncaam\/light/.test(it.detail)));
    mode = '401';
    await H.realGetRaw('/games/9/sport/ncaam/stats', { retry: false });
    const ref = Object.values(H.diag.items).find(it => it.kind === 'Real refused a read');
    check('a refusal is noted with what refused it and how old the sign-in was — never the sign-in itself', !!ref && /^401 \/games\/#\/sport\/ncaam\/stats · Real's own answer · the sign-in was # s old/.test(ref.detail.replace(/\d+ s old/, '# s old')) && !/dummy-3/.test(JSON.stringify(H.diag)), ref && ref.detail);
  }

  // ---------------------------------------------------------------- 2. the end of a game
  const names = { a: ['USI', 'Southern Indiana'], h: ['WGA', 'West Georgia'] };
  const G = (a, h, more = {}) => ({ id: 1, sport: 'ncaam', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  check('endState: "End 2nd" with a winner → regulation; level → level (an overtime is next); a bare 0:00 → zero (a free throw at the buzzer); final → final; time left → nothing',
    S.endState(G(68, 84, { periodName: 'End 2nd' }), 'ncaam') === 'regulation' && S.endState(G(76, 76, { periodName: 'End 2nd' }), 'ncaam') === 'level' && S.endState(G(68, 84), 'ncaam') === 'zero'
    && S.endState(G(68, 84, { status: 'closed', isClosed: true }), 'ncaam') === 'final' && S.endState(G(60, 70, { timeRemainingMinutes: 2 }), 'ncaam') === null && S.endState(G(30, 39, { period: 1, periodName: 'End 1st' }), 'ncaam') === null
    && S.endState(G(1, 2, { sport: 'soccer' }), 'soccer') === null && S.endState(G(10, 7, { sport: 'nfl', period: 4, periodName: '4th' }), 'nfl') === 'zero' && S.endState(G(68, 84, { status: 'postponed', isClosed: true }), 'ncaam') === null);
  const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, reason: 'r', ...more });
  const P = (player, market, line, pick, projection, confidence, more = {}) => ({ player, market, line, pick, projection, confidence, range_low: projection * 0.6, range_high: projection * 1.5, reason: 'r', ...more });
  const pred = { projected_points: { away: 58, home: 77 }, team_picks: [T('Moneyline', 'WGA', 88, { team: 'WGA', counts: 'score' }), T('Total Points', 'Under 139.5', 66, { team: 'game', counts: 'score' }), T('2nd Half Spread (live line)', 'WGA +5.5', 76, { team: 'WGA', counts: 'score' }),
    T('2nd Half Total (live line)', 'Under 82.5', 76, { team: 'game', counts: 'score' }), T('USI Rebounds (live line)', 'USI Under 38.5', 70, { team: 'USI', counts: 'rebounds', projection: 33 }), T('Total Points', 'Over 152', 55, { team: 'game', counts: 'score' }), T('Overtime', 'Yes', 10, { team: 'game', counts: 'score' })],
    player_props: [P('Jamal Lewless', 'Points (live line)', '9.5', 'over', 12, 76), P('F. Sylla', 'Points (live line)', '8.5', 'under', 7, 70), P('Kai Nobody', 'Points', '4.5', 'under', 3, 72)] };
  const half = { at: 1000, sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.5, fracRaw: 0.5, atHalf: true, halfScore: [22, 39], live: { away: 22, home: 39, period: 'Half' }, pred };
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  S.cur.liveBox = [pl(1, 'F.', 'Sylla', { min: 31, pts: 10 }), pl(2, 'Jamal', 'Lewless', { min: 34, pts: 14 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 }),
    // (1.69.0 (r), R3: a final box voids a player by his absence only when it lists five a side in basketball — the fixture's 1 + 3 rows were no whole box)
    pl(1, 'E', 'F', { min: 20, pts: 4 }), pl(1, 'G', 'H', { min: 20, pts: 4 }), pl(1, 'I', 'J', { min: 20, pts: 4 }), pl(1, 'K', 'L', { min: 20, pts: 4 }), pl(2, 'M', 'N', { min: 10, pts: 2 }), pl(2, 'O', 'Q', { min: 10, pts: 2 })];
  S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ reb: 31, to: 10 }) }, { teamId: 2, statValues: sv({ reb: 47, to: 9 }) }];
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }, { label: '2nd', awayTeamScore: 46, homeTeamScore: 45 }];
  const res = (g, list = pred.team_picks, isProp = false) => list.map(t => { const st = S.trackPick(t, isProp, half, g, S.cur.liveBox); return st ? st.done || `${Math.round(st.p * 100)}%` : 'null'; });
  const end2 = G(68, 84, { periodName: 'End 2nd' });
  check('"End 2nd" (still in progress): every team pick settles — ML won, Under 139.5 lost (152), 2H WGA +5.5 won (2H 46-45), 2H Under 82.5 lost (91), USI Under 38.5 rebounds won (31), Over 152 a push, no overtime',
    res(end2).join() === 'won,lost,won,lost,won,push,lost', res(end2));
  check('…and the props: Lewless Over 9.5 won (14), Sylla Under 8.5 lost (10); a man not in the box is never settled before the final', res(end2, pred.player_props, true).slice(0, 2).join() === 'won,lost', res(end2, pred.player_props, true));
  const fin = G(68, 84, { status: 'closed', isClosed: true, periodName: 'Final' });
  check('final: the same results, and a player who didn\'t play is void — not a won Under', res(fin).join() === 'won,lost,won,lost,won,push,lost' && res(fin, pred.player_props, true).join() === 'won,lost,void', [res(fin).join(), res(fin, pred.player_props, true).join()]);
  check('a bare 0:00 Real hasn\'t called the end of (a free throw or an extra point may still come) shows no line for those seconds, as before', res(G(68, 84)).every(x => x === 'null'), res(G(68, 84)));
  // a player Real marks as not playing is void as soon as the pick settles
  const dnp = { teamId: 2, playerId: 'kn', didNotPlay: true, player: { firstName: 'Kai', lastName: 'Nobody' }, statValues: [] };
  const withDnp = [...S.cur.liveBox, dnp], dnpSt = S.trackPick(pred.player_props[2], true, half, end2, withDnp);
  check('a player Real marks as not playing is void already at "End 2nd" (not won, then void a minute later)', dnpSt?.done === 'void', dnpSt);
  // ties: a written handicap of 0 and a 2-way moneyline on a basketball half give the stake back; a 3-way result loses on a draw
  const scT = { at: 1, sport: 'soccer', names: { a: ['ATA'], h: ['LEC'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.2, home: 1.2 } } };
  S.cur.livePeriods = [{ label: 'H1', awayTeamScore: 1, homeTeamScore: 0 }, { label: 'H2', awayTeamScore: 0, homeTeamScore: 1 }];
  const sf = { id: 4, sport: 'soccer', status: 'closed', isClosed: true, period: 2, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
  const ah0 = S.trackPick(T('Asian Handicap', 'ATA +0', 60, { team: 'ATA', counts: 'score' }), false, scT, sf, []), ml3 = S.trackPick(T('Match Result', 'ATA', 45, { team: 'ATA', counts: 'score' }), false, scT, sf, []);
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 30, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 30 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '4th', awayTeamScore: 20, homeTeamScore: 30 }];
  const nbaR = { at: 1, sport: 'nba', names: { a: ['BOS'], h: ['DAL'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 110, home: 110 } } }, nf = { id: 5, sport: 'nba', status: 'closed', isClosed: true, period: 4, awayTeamScore: 100, homeTeamScore: 110, awayTeamId: 1, homeTeamId: 2 };
  const hml = S.trackPick(T('1st Half Moneyline', 'BOS', 55, { team: 'BOS', counts: 'score' }), false, nbaR, nf, []), hsp = S.trackPick(T('1st Half Spread', 'BOS +0', 55, { team: 'BOS', counts: 'score' }), false, nbaR, nf, []);
  check('ties: Asian handicap ATA +0 on 1-1 is a push (stake back); a 3-way result on ATA loses on the draw; a 2-way 1st-half moneyline and a +0 half spread on a 55-55 half push', ah0?.done === 'push' && ml3?.done === 'lost' && hml?.done === 'push' && hsp?.done === 'push', [ah0?.done, ml3?.done, hml?.done, hsp?.done]);
  // a level game that can't end level
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 1, homeTeamScore: 0 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 1 }];
  const nhlR = { at: 1, sport: 'nhl', names: { a: ['NYR'], h: ['BOS'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 3, home: 3 } } };
  const otG = { id: 6, sport: 'nhl', status: 'inprogress', period: 4, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2 };
  const u45 = S.trackPick(T('Total Goals', 'Under 4.5', 70, { team: 'game', counts: 'score' }), false, nhlR, otG, []), o45 = S.trackPick(T('Total Goals', 'Over 4.5', 30, { team: 'game', counts: 'score' }), false, nhlR, otG, []), d3 = S.trackPick(T('Moneyline (3-way)', 'Draw', 25, { team: 'game', counts: 'score' }), false, nhlR, otG, []);
  check('hockey 2-2 in overtime: one more goal decides it, so Under 4.5 has lost and Over 4.5 has won (5 goals); the 3-way draw has won (regulation ended level)', u45?.done === 'lost' && o45?.done === 'won' && d3?.done === 'won', [u45 && u45.txt, o45?.done, d3?.done]);
  S.cur.livePeriods = [];
  const mlbR = { at: 1, sport: 'mlb', names: { a: ['MIL'], h: ['TB'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4, home: 4 } } };
  const x10 = { id: 7, sport: 'mlb', status: 'inprogress', period: 10, awayTeamScore: 4, homeTeamScore: 4, awayTeamId: 1, homeTeamId: 2 };
  const o85 = S.trackPick(T('Total Runs', 'Over 8.5', 40, { team: 'game', counts: 'score' }), false, mlbR, x10, []), u85 = S.trackPick(T('Total Runs', 'Under 8.5', 60, { team: 'game', counts: 'score' }), false, mlbR, x10, []);
  check('baseball 4-4 in the 10th: at least one more run, so Over 8.5 has won and Under 8.5 has lost', o85?.done === 'won' && u85?.done === 'lost', [o85?.done, u85?.done]);
  const xi = S.trackPick(T('Extra Innings', 'Yes', 30, { team: 'game', counts: 'score' }), false, mlbR, { ...x10, status: 'closed', isClosed: true, awayTeamScore: 5, homeTeamScore: 4 }, []);
  check('the sport\'s own word for extra play: baseball says extra innings', /in extra innings/.test(xi?.txt || ''), xi?.txt);
  const lvl = G(76, 76, { periodName: 'End 2nd' }), ml = S.trackPick(pred.team_picks[0], false, half, lvl, S.cur.liveBox), ot = S.trackPick(pred.team_picks[6], false, half, lvl, S.cur.liveBox);
  check('level at "End 2nd": the moneyline is open (an overtime is next, priced at the plain rate) and "Overtime: Yes" has won', ml && !ml.done && ml.p > 0.3 && ml.p < 0.7 && ot?.done === 'won', [ml && Math.round(ml.p * 100), ot && ot.done]);
  const lateRec = { ...half, frac: 0.05, fracRaw: 0.05, atHalf: false, live: { away: 70, home: 72 } }, inOt = S.trackPick(pred.team_picks[0], false, lateRec, G(78, 80, { period: 3, periodName: 'OT', timeRemainingMinutes: 4 }), S.cur.liveBox);
  check('in overtime, a pick from a reading made late in regulation is still tracked (it used to vanish)', !!inOt && !inOt.done, inOt && inOt.txt);
  // hockey: a 3-way result is regulation's; the moneyline counts overtime
  const hk = { at: 1, sport: 'nhl', names: { a: ['NYR'], h: ['BOS'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 3, home: 3 } } };
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 1, homeTeamScore: 0 }, { label: 'OT', awayTeamScore: 1, homeTeamScore: 0 }];
  const hg = { id: 2, sport: 'nhl', status: 'closed', isClosed: true, period: 4, awayTeamScore: 3, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2 };
  const draw3 = S.trackPick(T('Moneyline (3-way)', 'Draw', 30, { team: 'game', counts: 'score' }), false, hk, hg, []), mlH = S.trackPick(T('Moneyline', 'NYR', 55, { team: 'NYR', counts: 'score' }), false, hk, hg, []);
  check('hockey after overtime: the 3-way draw won (2-2 after 60 minutes); the moneyline on NYR won (3-2 with overtime)', draw3?.done === 'won' && mlH?.done === 'won', [draw3?.done, mlH?.done]);
  // soccer extra time: markets settle on the 90 minutes; a box number (it has extra time in it) is left to the review
  const sc = { at: 1, sport: 'soccer', names: { a: ['ATA'], h: ['LEC'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.4, home: 1.1 } } };
  S.cur.livePeriods = [{ label: 'H1', awayTeamScore: 1, homeTeamScore: 0 }, { label: 'H2', awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET1', awayTeamScore: 1, homeTeamScore: 0 }];
  const sg = { id: 3, sport: 'soccer', status: 'inprogress', period: 3, timeRemainingMinutes: 100, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
  const u25 = S.trackPick(T('Total Goals', 'Under 2.5', 60, { team: 'game', counts: 'score' }), false, sc, sg, []), drw = S.trackPick(T('Match Result', 'Draw', 30, { team: 'game', counts: 'score' }), false, sc, sg, []), cor = S.trackPick(T('Total Corners', 'Over 9.5', 60, { team: 'game', counts: 'corners', projection: 10 }), false, sc, sg, []);
  check('soccer in extra time: Under 2.5 won and the draw won (1-1 after 90); corners are left to the review', u25?.done === 'won' && drw?.done === 'won' && cor === null, [u25?.done, drw?.done, cor]);
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }, { label: '2nd', awayTeamScore: 46, homeTeamScore: 45 }];
  S.cur.data = half; S.cur.preds = { pre: null, live: null, half, live2: null }; S.cur.key = 'ncaam:1'; S.cur.game = fin; S.cur.sport = 'ncaam';
  check('after the final the ✓ / ✗ marks come from the settled picks (an Under and a spread too, not only overs the score passed)', S.pickState(pred.team_picks[1], fin) === 'lost' && S.pickState(pred.team_picks[2], fin) === 'won' && S.pickState(pred.team_picks[0], fin) === 'won');

  // ---- the review: once per reading, after the final numbers settle, backing off when Claude can't be reached
  const stats = { playerBoxScores: S.cur.liveBox, gameBoxScore: { periods: S.cur.livePeriods, teamBoxScores: S.cur.liveTeamBox } };
  let lightGame = { ...fin, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 3 * 3600e3).toISOString() };
  realAnswer = path => (/\/light$/.test(path) ? { game: lightGame } : /\/stats$/.test(path) ? stats : {});
  claudeAnswer = () => ({ picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'WGA', confidence: 88, result: 'win', actual: 'won by 16' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] });
  const key = 'pred:ncaam:5:half', saved = () => ({ ...JSON.parse(JSON.stringify(half)), start: new Date(Date.now() - 3 * 3600e3).toISOString() });
  store[key] = saved(); claudeCalls = 0;
  const two = await Promise.all([S.gradeOne(key, store[key]), S.gradeOne(key, saved())]);
  check('two reviews of the same reading at once (the final, a second tab…): one Claude call, counted once', claudeCalls === 1 && two.filter(Boolean).length === 1 && S.getLearn('ncaam').games === 1, { calls: claudeCalls, results: two, games: S.getLearn('ncaam').games });
  check('…and a reading already reviewed is never reviewed again', (await S.gradeOne(key, store[key])) === false && claudeCalls === 1);
  lightGame = { ...fin, isPostProcessed: false, gameEndDateTime: null };
  const k2 = 'pred:ncaam:6:half'; store[k2] = saved(); claudeCalls = 0;
  const early = await S.gradeOne(k2, store[k2]);
  check('Real says final with no end time and nothing post-processed: no review yet — it\'s due ~20 minutes after the final was first seen', early === false && claudeCalls === 0 && Math.abs(store[k2].gradeAfter - (Date.now() + 20 * 60000)) < 5000 && !!store[k2].endSeen, { early, calls: claudeCalls, inMin: Math.round((store[k2].gradeAfter - Date.now()) / 60000) });
  // gradePending: the due time passes, Claude can't be reached → it waits a while before trying again, and says so only when it keeps happening
  store[k2].endSeen = Date.now() - 21 * 60000; store[k2].gradeAfter = Date.now() - 60000; claudeAnswer = () => ({ __networkError: 'net::ERR_INTERNET_DISCONNECTED' }); // 21 minutes on
  const before = Object.keys(S.diag.items).length;
  await S.gradePending();
  const a1 = store[k2];
  check('Claude unreachable: the review is tried again in 3 minutes, with no note the first time', a1.gradeErrs === 1 && Math.abs(a1.retryAt - (Date.now() + 3 * 60000)) < 5000 && Object.keys(S.diag.items).length === before && !a1.graded, { errs: a1.gradeErrs, retryIn: Math.round((a1.retryAt - Date.now()) / 1000) });
  await S.gradePending();
  check('…not before then', store[k2].gradeErrs === 1);
  store[k2].retryAt = Date.now() - 1; await S.gradePending();
  const noteNow = Object.values(S.diag.items).find(it => it.kind === 'Grading a finished game failed');
  check('…a second failure waits 10 minutes and is noted, naming the game', store[k2].gradeErrs === 2 && Math.abs(store[k2].retryAt - (Date.now() + 10 * 60000)) < 5000 && !!noteNow && /ncaam USI @ WGA \(:half\)/.test(noteNow.samples.join(' ')), noteNow && noteNow.samples);

  // ---- two tabs on one storage (found in review): two copies of the script, one store, values copied both ways as Tampermonkey does
  const tabStore = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
  let tabCalls = 0, tabFail = () => false, tabLight = () => ({ game: { ...fin, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 3 * 3600e3).toISOString() } });
  let tabFetchStats = null;
  const tabFetch = async url => { const path = new URL(typeof url === 'string' ? url : url.url).pathname; const body = /\/light$/.test(path) ? tabLight() : /\/stats$/.test(path) ? (tabFetchStats ? tabFetchStats() : stats) : {}; return { status: (body && body.__status) || 200, ok: !(body && body.__status), headers: { get: () => null }, json: async () => body }; };
  const tab = () => { class X { open() {} setRequestHeader() {} send() {} }
    const T2 = load(['gradeOne', 'gradePending', 'getLearn', 'diag'], tabStore, { fetch: tabFetch, win: { XMLHttpRequest: X }, claude: body => { tabCalls++; const f = tabFail(); return f || { picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'WGA', confidence: 88, result: 'win', actual: 'won by 16' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] }; }, setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0) });
    const x = new X(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy'); x.send(); // Real's page signs a request in each tab
    return T2; };
  const tabA = tab(), tabB = tab(), tk1 = 'pred:ncaam:41:half', stale = () => ({ ...JSON.parse(JSON.stringify(half)), start: new Date(Date.now() - 3 * 3600e3).toISOString() });
  tabStore[tk1] = stale();
  const both = await Promise.all([tabA.gradeOne(tk1, stale()), tabB.gradeOne(tk1, stale())]);
  check('two tabs on the same finished game at the same moment: one review (the lease is taken before anything is read), counted once', tabCalls === 1 && both.filter(Boolean).length === 1 && !!tabStore[tk1].graded && tabA.getLearn('ncaam').games === 1, { calls: tabCalls, results: both, games: tabA.getLearn('ncaam').games });
  tabFail = () => ({ __networkError: 'net::ERR_NETWORK_CHANGED' });
  const tk1b = 'pred:ncaam:41'; tabStore[tk1b] = { ...stale(), atHalf: false, live: null, kind: 'pre' }; tabStore[tk1b].graded = { at: Date.now(), picks: [], wins: 1, losses: 0 }; // tab A finished it…
  const oldCopy = { ...stale(), atHalf: false, live: null, kind: 'pre' }; // …while tab B still holds the copy it read before
  await tabB.gradeOne(tk1b, oldCopy); await tabB.gradePending();
  check('…a tab holding an old copy never writes it back over a review another tab finished (no second review, no second count)', !!tabStore[tk1b].graded && tabCalls === 1 && tabA.getLearn('ncaam').games === 1, { graded: !!tabStore[tk1b].graded, calls: tabCalls });
  // Real errors right after the final: tried again later, never dropped for it
  tabFail = () => false; tabLight = () => ({ __status: 503 });
  const tk2 = 'pred:ncaam:42:half'; tabStore[tk2] = { ...stale(), gradeAfter: Date.now() - 60000 };
  await tabA.gradePending();
  const rf1 = tabStore[tk2];
  check('Real answers 503 for the finished game: the review is tried again in 3 minutes (not counted as a failed review)', !rf1.gradeFails && rf1.realFails === 1 && Math.abs(rf1.retryAt - (Date.now() + 3 * 60000)) < 5000 && !rf1.graded, { realFails: rf1.realFails, gradeFails: rf1.gradeFails, retryIn: Math.round((rf1.retryAt - Date.now()) / 60000) });
  for (let i = 0; i < 3; i++) { tabStore[tk2].retryAt = Date.now() - 1; await tabA.gradePending(); }
  tabLight = () => ({ game: { ...fin, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 3 * 3600e3).toISOString() } }); tabStore[tk2].retryAt = Date.now() - 1; const c0 = tabCalls;
  await tabA.gradePending();
  check('…after four bad rounds Real is back: the game is reviewed (1.20 would have kept it; the first 1.21 draft dropped it after three)', !!tabStore[tk2].graded && tabCalls === c0 + 1 && !tabStore[tk2].realFails, { graded: !!tabStore[tk2].graded, realFails: tabStore[tk2].realFails }); // (the count starts over once Real answers)
  // a suspended game is finished another day: not reviewed on a partial box
  tabLight = () => ({ game: { ...fin, status: 'suspended', isPostProcessed: false, gameEndDateTime: null } });
  const tk3 = 'pred:ncaam:43:half'; tabStore[tk3] = { ...stale(), gradeAfter: Date.now() - 60000 }; const c1 = tabCalls;
  await tabA.gradePending();
  check('a suspended game is not reviewed on its partial box: looked at again in 2 hours, and its suspension is not taken for its end', tabCalls === c1 && !tabStore[tk3].graded && Math.abs(tabStore[tk3].retryAt - (Date.now() + 2 * 3600e3)) < 60000 && !tabStore[tk3].endSeen && !!tabStore[tk3].suspSeen, { calls: tabCalls - c1, retryInH: Math.round((tabStore[tk3].retryAt - Date.now()) / 3600e3), endSeen: tabStore[tk3].endSeen });
  // …finished the next day: its own end starts the 20-minute settle wait (not the day-old suspension)
  tabLight = () => ({ game: { ...fin, status: 'closed', isClosed: true, isPostProcessed: false, gameEndDateTime: new Date(Date.now() - 60000).toISOString() } }); tabStore[tk3].retryAt = Date.now() - 1; tabStore[tk3].checkedAt = Date.now() - 3 * 3600e3; const c1b = tabCalls; // (the next day)
  await tabA.gradePending();
  check('…and when it is finished another day, its review waits for the numbers to settle from that end (20 minutes), not from the suspension', tabCalls === c1b && !tabStore[tk3].graded && !tabStore[tk3].suspSeen && Math.abs(tabStore[tk3].gradeAfter - (Date.now() + 19 * 60000)) < 90000, { calls: tabCalls - c1b, gradeAfterInMin: Math.round((tabStore[tk3].gradeAfter - Date.now()) / 60000) });
  // a box score Real doesn't give is no review at all (never a blind one), tried again later
  tabLight = () => ({ game: { ...fin, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 3 * 3600e3).toISOString() } }); const tk4 = 'pred:ncaam:44:half'; tabStore[tk4] = { ...stale(), gradeAfter: Date.now() - 60000 }; const c1c = tabCalls;
  const statsWas = stats; tabFetchStats = () => ({ __status: 503 });
  await tabA.gradePending();
  check('Real fails on the box score: no review is made from the final score alone — it is tried again later, and the panel says Real didn\'t answer', tabCalls === c1c && !tabStore[tk4].graded && tabStore[tk4].retryWhy === 'real' && tabStore[tk4].realFails === 1, { calls: tabCalls - c1c, why: tabStore[tk4].retryWhy });
  tabStore[tk4].retryAt = Date.now() - 1; await tabA.gradePending();
  check('…and a box score that keeps failing backs off further each time (3, then 10 minutes) — Real answering for the game alone doesn\'t start the count over', tabStore[tk4].realFails === 2 && Math.abs(tabStore[tk4].retryAt - (Date.now() + 10 * 60000)) < 5000, { realFails: tabStore[tk4].realFails, retryInMin: Math.round((tabStore[tk4].retryAt - Date.now()) / 60000) });
  tabFetchStats = null;
  tabLight = () => ({ game: { ...fin, status: 'inprogress', isClosed: false, isPostProcessed: false } }); const tk5 = 'pred:ncaam:45:half'; tabStore[tk5] = { ...stale(), gradeAfter: Date.now() - 60000, endSeen: Date.now() - 30 * 60000 };
  await tabA.gradePending();
  check('a game the background check finds still on (or on again) isn\'t held back by a timer of its own, and a later end starts its own settle wait', !tabStore[tk5].retryAt && tabStore[tk5].gradeAfter == null && !tabStore[tk5].endSeen && !tabStore[tk5].graded, { retryAt: tabStore[tk5].retryAt, gradeAfter: tabStore[tk5].gradeAfter, endSeen: tabStore[tk5].endSeen });
  // a refused API key: the round stops at once, no tab tries the same key again, a new key carries on
  tabLight = () => ({ game: { ...fin, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 3 * 3600e3).toISOString() } }); tabFail = () => ({ __status: 401, __message: 'invalid x-api-key' });
  for (const id of [51, 52, 53]) tabStore[`pred:ncaam:${id}:half`] = { ...stale(), gradeAfter: Date.now() - 60000 };
  const c2 = tabCalls; await tabA.gradePending();
  const tabC = tab(); await tabC.gradePending(); // a page opened later, same key
  check('a refused API key: one refused call, then nothing — in this tab or a new one — and no backoff piled on the games', tabCalls === c2 + 1 && [51, 52, 53].every(id => !tabStore[`pred:ncaam:${id}:half`].retryAt && !tabStore[`pred:ncaam:${id}:half`].gradeErrs), { calls: tabCalls - c2 });
  tabFail = () => false; tabStore.settings = { ...tabStore.settings, apiKey: 'sk-ant-new' }; const tabD = tab();
  await tabD.gradePending();
  check('…a new key carries on at the next round', tabCalls > c2 + 1 && [51, 52, 53].filter(id => tabStore[`pred:ncaam:${id}:half`].graded).length >= 1, { calls: tabCalls - c2 });

  // ---------------------------------------------------------------- 3. the live %: starts at the when-made %, one number per bet
  const live = (a, h, min, more = {}) => G(a, h, { timeRemainingMinutes: min, periodName: '2nd', ...more });
  const atHalf = G(22, 39, { timeRemainingMinutes: 20, periodName: 'Half' });
  S.cur.game = atHalf; S.cur.liveBox = [pl(1, 'F.', 'Sylla', { min: 17, pts: 3 }), pl(2, 'Jamal', 'Lewless', { min: 18, pts: 6 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 })];
  S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ reb: 19, to: 5 }) }, { teamId: 2, statValues: sv({ reb: 25, to: 4 }) }];
  S.cur.livePeriods = [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }];
  const h2 = { at: 2000, kind: 'half', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.5, fracRaw: 0.5, atHalf: true, halfScore: [22, 39], live: { away: 22, home: 39, period: 'Half' }, pred: { projected_points: { away: 52, home: 82 },
    team_picks: [T('USI Team Total (live line)', 'USI Under 60.5', 62, { team: 'USI', counts: 'score' }), T('Total Points (live line)', 'Under 139.5', 66, { team: 'game', counts: 'score' }), T('USI Rebounds (live line)', 'USI Under 38.5', 70, { team: 'USI', counts: 'rebounds', projection: 35, at0: 19 })],
    player_props: [P('Jamal Lewless', 'Points (live line)', '9.5', 'over', 11, 76, { range_low: 6, range_high: 16.5, at0: 6 }), P('F. Sylla', 'Points (live line)', '8.5', 'under', 6.5, 70, { range_low: 3, range_high: 11, at0: 3 })] } };
  S.tagBets(h2.pred, names, 'ncaam');
  const raw0 = [...h2.pred.team_picks.map(t => S.trackPick(t, false, h2, atHalf, S.cur.liveBox)), ...h2.pred.player_props.map(t => S.trackPick(t, true, h2, atHalf, S.cur.liveBox))].map(st => Math.round(st.p * 100));
  S.stampLive0(h2.pred, h2, atHalf, S.cur.liveBox);
  S.cur.data = h2; S.cur.preds = { pre: null, live: null, half: h2, live2: null };
  const now0 = [...h2.pred.team_picks.map(t => [t, false]), ...h2.pred.player_props.map(t => [t, true])].map(([t, p]) => Math.round(S.liveOf(t, p, h2).p * 100));
  check('at halftime, the moment the reading was made, every pick\'s live % IS its when-made % (62, 66, 70, 76, 70) — the tracker alone said otherwise', now0.join() === '62,66,70,76,70' && raw0.join() !== now0.join(), { now: now0, trackerAlone: raw0 });
  S.cur.game = live(33, 48, 12); S.cur.liveBox = [pl(1, 'F.', 'Sylla', { min: 25, pts: 7 }), pl(2, 'Jamal', 'Lewless', { min: 26, pts: 9 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 })];
  S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ reb: 25, to: 7 }) }, { teamId: 2, statValues: sv({ reb: 33, to: 6 }) }];
  const syl = S.liveOf(h2.pred.player_props[1], true, h2), lew = S.liveOf(h2.pred.player_props[0], true, h2);
  check('8 minutes into the 2nd half it moves with the game: Sylla Under 8.5 on 7 points is down to ~37%, Lewless Over 9.5 on 9 is up', syl.p < 0.45 && lew.p > 0.76 && Number.isFinite(syl.raw), { sylla: Math.round(syl.p * 100), lewless: Math.round(lew.p * 100) });
  // 1.22: no meter and no "~X% now" — the line under the pick says how it's going; the moved price shows only as the hover box's "now".
  // 1.23: that line is in numbers — what he has, what he needs, the time left and where he's projected to end (the tracker's own numbers)
  const sylLine = S.trackHtml(h2.pred.player_props[1], true, h2, syl), sylLt = ltOf(sylLine);
  check('…and the line under the pick says how it\'s going in the tracker\'s own numbers ("Live: has 7, must stay under 8.5 · 12:00 left · on track for 9.100") — with no meter, no "~X% now", no when-made %, no live tone',
    text(noPm(sylLine)).trim() === 'Live: has 7, must stay under 8.5 · 12:00 left · on track for 9.1 · likely 7–12 · as read 6.5' /* (1.96.0: and what the reading said) */ && text(noPm(sylLine)).trim() === `Live: ${numsTxt(syl.nums)} · as read 6.5` && /^<div class="trk"><span class="tl">Live: /.test(sylLine) && !/meter|%|t-ok|t-bad|t-mid/.test(sylLine), sylLine);
  check('…its projection is the tracker\'s own expectation (its words still say "expected ~9.1"), and the clock and projection are the ticker\'s live part of the line: 720 s left, has 7, 2.1 still expected (projected − has), ticking',
    /has 7, must stay under 8\.5 with ~12 min left \(expected ~9\.1\)/.test(syl.txt) && !!sylLt && sylLt.s === 720 && sylLt.h === 7 && sylLt.k === 'count' && sylLt.t === '1' && sylLt.clock === '12:00'
    && Math.abs(sylLt.m - 2.1) < 0.05 && Math.abs(+sylLt.proj - (sylLt.h + sylLt.m)) < 0.0005 && Math.abs(+sylLt.proj - 9.1) < 0.05, { words: syl.txt, ticker: sylLt });
  { // a margin shows the picked side's: WGA up 15 at 33-48 — must win — with 12:00 left, projected margin = up 15 + what's still expected
    const ml = { ...T('Moneyline', 'WGA', 88, { team: 'WGA', counts: 'score' }) }, mlSt = S.trackPick(ml, false, h2, S.cur.game, S.cur.liveBox), mlH = S.trackHtml(ml, false, h2, mlSt), mlLt = ltOf(mlH);
    // (1.69.0 (k): a margin is written as Results writes it — "WGA by 20.6", "likely WGA by 13 to 28" — the user's "Yes go with the recommendation"; it was "WGA +20.6 · likely WGA +13 to +28")
    check('…a who-wins pick\'s line is the picked side\'s margin in words ("Live: WGA up 15, must win · 12:00 left · on track for WGA by …"), never a %',
      /^Live: WGA up 15, must win · 12:00 left · on track for WGA by \d+\.\d · likely WGA by \d+ to \d+$/.test(text(mlH).trim()) && text(mlH).trim() === `Live: ${numsTxt(mlSt?.nums)}` && !!mlLt && mlLt.k === 'margin' && mlLt.w === 'WGA' && mlLt.h === 15 && Math.abs(+mlLt.proj.replace(/^WGA by /, '') - (mlLt.h + mlLt.m)) < 0.05 + 1e-9 /* (1.66.0 (b): college basketball learns its rest from the game since the reading — glLearn — so the rest is no round number: the line shows it to one decimal) */ && !/%/.test(mlH), text(mlH).trim());
    const otPick = T('Overtime', 'Yes', 10, { team: 'game', counts: 'score' }), otSt = S.trackPick(otPick, false, h2, S.cur.game, S.cur.liveBox), otH = S.trackHtml(otPick, false, h2, otSt);
    check('…a pick the tracker has no running count for (overtime yes / no) keeps its words, with no clock or projection', !!otSt && !otSt.nums && text(otH).trim() === `Live: ${otSt.txt}` && !/class="lt"|projected/.test(otH), text(otH).trim());
  }
  const sylRiskHtml = S.riskHtml({ ...h2.pred.player_props[1], risk: 'MINUTES WATCH: Sylla has played 31+ minutes in each of his last 5', risk_clear: 68 }, syl), sylRisk = text(sylRiskHtml);
  check('…the moved price is still at work where 1.22 uses it: the hover box\'s chance the risk doesn\'t happen is lower "now" (68% when made, in the D colour — no letter shown; Sylla on 7 points, now under 50% in the F colour)',
    /his last 5 68% that it doesn't happen · now (\d+)%/.test(sylRisk) && +sylRisk.match(/now (\d+)%/)[1] < 50 && /<span class="g-d">68%<\/span> that it doesn't happen · <b>now <span class="g-f">\d+%<\/span><\/b>/.test(sylRiskHtml) && !/class="gr"|\b[A-F][+-]? \d+%/.test(sylRiskHtml), sylRiskHtml);
  const old = { ...h2.pred.team_picks[1] }; delete old.live0;
  check('a reading saved before 1.21 (no live0) is priced at the tracker\'s own price, as before', Math.round(S.liveOf(old, false, h2).p * 100) === Math.round(S.trackPick(old, false, h2, S.cur.game, S.cur.liveBox).p * 100));
  // the same bet in an older reading: priced by the newest reading that holds it
  const first = { at: 500, sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.6, fracRaw: 0.6, live: { away: 17, home: 35 }, pred: { projected_points: { away: 50, home: 80 }, team_picks: [T('USI Rebounds (live line)', 'USI Under 38.5', 72, { team: 'USI', counts: 'rebounds', projection: 37, at0: 16 })], player_props: [] } };
  S.tagBets(first.pred, names, 'ncaam'); S.stampLive0(first.pred, { ...first }, G(17, 35, { period: 1, timeRemainingMinutes: 3, periodName: '1st' }), []);
  S.cur.preds = { pre: null, live: first, half: h2, live2: null };
  const viaOld = S.liveOf(first.pred.team_picks[0], false, first), viaNew = S.liveOf(h2.pred.team_picks[2], false, h2);
  check('the same bet (USI Under 38.5 rebounds) in an older reading is priced the same as in the newest one (liveOf — the drift trigger and the hover box use it), and knows whose numbers', Math.round(viaOld.p * 100) === Math.round(viaNew.p * 100) && viaOld.by === h2 && !viaNew.by, { older: Math.round(viaOld.p * 100), newest: Math.round(viaNew.p * 100) });
  { // the hover box measures "now" from the confidence of the row that priced the bet (liveOf's c0: the halftime reading's 70%), so one risk reads the same on both tabs
    const rk = (t, st) => (text(S.riskHtml({ ...t, risk: 'REBOUNDING EDGE: WGA out-rebounds USI by 10 a game', risk_clear: 68 }, st)).match(/now (\d+)%/) || [])[1];
    check('…and the hover box measures its "now" from the confidence of the row that priced the bet (the halftime reading\'s 70%, not the older row\'s 72%), so the same risk reads the same on both tabs',
      viaOld.c0 === 70 && viaNew.c0 === undefined && rk(first.pred.team_picks[0], viaOld) != null && rk(first.pred.team_picks[0], viaOld) === rk(h2.pred.team_picks[2], viaNew), { c0: viaOld.c0, olderTab: rk(first.pred.team_picks[0], viaOld), newestTab: rk(h2.pred.team_picks[2], viaNew) }); }
  { // its own number stays its own: on its own tab the older reading's row shows its 72% (in its grade's colour, with its grade's edge), never the halftime reading's 70%
    const d0 = S.cur.data, p0 = S.cur.preds; S.cur.data = first; const rowOld = S.teamRow(first.pred.team_picks[0]); S.cur.data = d0; S.cur.preds = p0;
    check('…its own number stays its own: the older reading\'s row shows its 72% in the C colour (no letter) with a C edge, not the newer reading\'s 70%, and its line is the halftime reading\'s numbers (has, room for, time left, projected — no %), naming in words whose numbers they are ("· by the halftime reading")',
      /<span class="conf g-c">72%<\/span>/.test(rowOld) && !/70%/.test(text(rowOld)) && /^<div class="row e-c"/.test(rowOld) && text(rowOld).includes('Live: 25 rebounds so far, room for 13 more · 12:00 left · on track for 34.6 · likely 31–39 · by the halftime reading')
      && text(rowOld).includes(`Live: ${numsTxt(viaNew.nums)} · by the halftime reading`) && !/when made|% now|meter|class="gr"|C- 72%/.test(rowOld) && !/%/.test((rowOld.match(/<div class="trk">.*?<\/div>/) || [''])[0]), text(rowOld).slice(0, 200)); }
  check('a "rest of the game" bet is never re-priced by another reading', S.newerBet(T('Rest of Game Total', 'Under 70.5', 60, { team: 'game' }), false, first) === null);
  check('an earlier reading\'s copy keeps its red cards (soccer)', JSON.stringify(S.snapEarlier({ ...first, reds: [1, 0], pred: first.pred }).reds) === '[1,0]');
  // team numbers: counted one at a time at any size — no jump when "expected more" crosses 30
  S.cur.game = live(40, 50, 15); S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ reb: 30 }) }, { teamId: 2, statValues: sv({ reb: 32 }) }];
  const tr = T('Total Rebounds', 'Over 92.5', 65, { team: 'game', counts: 'rebounds', projection: 95, at0: 30 }), recT = { ...h2, fracRaw: 0.62, frac: 0.62, pred: { ...h2.pred, team_picks: [tr] } };
  const steps = [15, 14.9, 14.8, 14.7].map(m => { S.cur.game = live(40, 50, m); const st = S.trackPick(tr, false, recT, S.cur.game, []); return st.p; });
  check('team rebounds: the live % moves smoothly as the clock runs (no jump when ~30 more are expected)', Math.max(...steps.slice(1).map((v, i) => Math.abs(v - steps[i]))) < 0.03, steps.map(v => Math.round(v * 1000) / 10));
  // overtime is time a regulation reading never planned for: its own view adds nothing there — the plain price (found in review)
  const lateR = { at: 3000, kind: 'live', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.05, fracRaw: 0.05, live: { away: 70, home: 73, period: '2nd', pnum: 2 }, pred: { projected_points: { away: 72, home: 76 }, team_picks: [T('Moneyline', 'WGA', 75, { team: 'WGA', counts: 'score' })], player_props: [] } };
  S.cur.liveBox = []; S.cur.liveTeamBox = null; S.cur.livePeriods = [{ label: '1st', awayTeamScore: 30, homeTeamScore: 33 }];
  S.tagBets(lateR.pred, names, 'ncaam'); S.stampLive0(lateR.pred, lateR, live(70, 73, 2), []);
  S.cur.preds = { pre: null, live: lateR, half: null, live2: null }; S.cur.data = lateR;
  const mlAt = g => { S.cur.game = g; const st = S.liveOf(lateR.pred.team_picks[0], false, lateR); return st ? Math.round(st.p * 100) : null; };
  const atMade = mlAt(live(70, 73, 2)), endReg = mlAt(G(75, 75, { periodName: 'End 2nd' })), inOT1 = mlAt(G(75, 75, { period: 3, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 59 }));
  check('a moneyline made at 75% late in regulation, then level at "End 2nd" and in overtime: the plain price (~50%), not the old view of the reading dragging it to ~30%', atMade === 75 && endReg >= 45 && endReg <= 55 && inOT1 >= 45 && inOT1 <= 55, { made: atMade, endOfRegulation: endReg, overtime: inOT1 });
  const gOT = G(75, 75, { period: 3, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 0 });
  const otR = { at: 3100, kind: 'live', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.1, fracRaw: 0.1, live: { away: 75, home: 75, period: 'OT', pnum: 3 }, pred: { projected_points: { away: 81, home: 84 }, team_picks: [T('Moneyline', 'WGA', 68, { team: 'WGA', counts: 'score' })], player_props: [] } };
  S.tagBets(otR.pred, names, 'ncaam'); S.stampLive0(otR.pred, otR, gOT, []);
  S.cur.preds = { pre: null, live: otR, half: null, live2: null }; S.cur.data = otR; S.cur.game = gOT;
  check('…a reading made in that overtime keeps its own view of it: at its own moment it shows its when-made % (68%)', Math.round(S.liveOf(otR.pred.team_picks[0], false, otR).p * 100) === 68);
  // baseball has no clock and Real gives no outs: the tracker reads the 1st inning as half played, so a pre-game reading is stamped there
  const bNames = { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] };
  const bPre = { at: 4000, kind: 'pre', sport: 'mlb', names: bNames, label: 'NYY @ BOS', frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.6, home: 4.4 }, team_picks: [T('Run in 1st Inning (YRFI)', 'Yes', 61, { team: 'game', counts: 'score' }),
    T('Total Runs', 'Over 8.5', 62, { team: 'game', counts: 'score' }), T('1st 5 Innings Total', 'Under 4.5', 62, { team: 'game', counts: 'score' }), T('Moneyline', 'NYY', 64, { team: 'NYY', counts: 'score' })], player_props: [] } };
  const bGame = { id: 7, sport: 'mlb', status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 11, homeTeamId: 12 };
  S.tagBets(bPre.pred, bNames, 'mlb'); S.cur.liveBox = null; S.cur.liveTeamBox = null; S.cur.livePeriods = null;
  const standIn = { ...bGame, status: 'inprogress', isClosed: false, period: 1, fracKnown: 1, kickoff: true }; // run()'s kick-off stand-in…
  S.stampLive0(bPre.pred, bPre, { ...standIn, fracKnown: S.startFrac('mlb') }, null); // …and the stamp's, at the first state the tracker reads (as run() does)
  S.cur.preds = { pre: bPre, live: null, half: null, live2: null }; S.cur.data = bPre;
  S.cur.game = { ...bGame, status: 'inprogress', period: 1, periodName: 'Top 1' }; S.cur.livePeriods = [{ label: '1', awayTeamScore: 0, homeTeamScore: 0 }];
  const fp = bPre.pred.team_picks.map(t => Math.round(S.liveOf(t, false, bPre).p * 100));
  check('baseball: at the first pitch (0-0, top of the 1st) every pre-game pick shows its when-made % — a run in the 1st 61%, Over 8.5 62%, first five Under 4.5 62%, NYY 64% — nothing has happened yet', fp.join() === '61,62,62,64', fp);
  S.cur.game = { ...S.cur.game, period: 2, periodName: 'Top 2', awayTeamScore: 1 }; S.cur.livePeriods = [{ label: '1', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2', awayTeamScore: 0, homeTeamScore: 0 }];
  const yrfi = S.liveOf(bPre.pred.team_picks[0], false, bPre), ov = S.liveOf(bPre.pred.team_picks[1], false, bPre);
  check('…and then it moves with the game: a run in the 1st settles the "run in the 1st" (won), and the total moves off its when-made %', yrfi?.done === 'won' && ov && Math.round(ov.p * 100) !== 62, { yrfi: yrfi?.done, over: ov && Math.round(ov.p * 100) });
  check('…the supports used when the reading is made are still priced at the kick-off itself (a run in the 1st: the whole inning to come)', S.startFrac('mlb') < 1 && S.startFrac('nba') === 1 && S.startFrac('soccer') === 1
    && Math.round(S.trackPick(bPre.pred.team_picks[0], false, bPre, standIn, null).p * 100) > Math.round(S.trackPick(bPre.pred.team_picks[0], false, bPre, { ...standIn, fracKnown: S.startFrac('mlb') }, null).p * 100));
  // one price per bet: a newer reading prices a bet with the row it SHOWS for it (its strongest), not the first pick in its list
  const preR = { at: 100, kind: 'pre', sport: 'ncaam', names, label: 'USI @ WGA', frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 66, home: 74 }, team_picks: [T('Total Points', 'Over 135.5', 64, { team: 'game', counts: 'score' })], player_props: [] } };
  const halfR = { at: 2000, kind: 'half', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.5, fracRaw: 0.5, atHalf: true, halfScore: [30, 34], live: { away: 30, home: 34, period: 'Half', pnum: 1 }, pred: { projected_points: { away: 68, home: 73 },
    team_picks: [T('Total Points', 'Over 135.5', 72, { team: 'game', counts: 'score' }), T('Total Points (live line)', 'Over 140.5', 55, { team: 'game', counts: 'score', alt_pick: 'Over 135.5', alt_confidence: 76 })], player_props: [] } };
  for (const r of [preR, halfR]) S.tagBets(r.pred, names, 'ncaam');
  const gH = G(30, 34, { period: 1, periodName: 'Half', timeRemainingMinutes: 0 }); S.cur.livePeriods = [{ label: '1st', awayTeamScore: 30, homeTeamScore: 34 }]; S.cur.liveBox = []; S.cur.liveTeamBox = null;
  S.stampLive0(halfR.pred, halfR, gH, []);
  S.cur.preds = { pre: preR, live: null, half: halfR, live2: null }; S.cur.data = halfR; S.cur.game = gH;
  const hRow = S.sorted(halfR.pred.team_picks).show.find(t => /135\.5/.test(t.promoted ? t.alt_pick : t.pick)), viaPre = S.liveOf(preR.pred.team_picks[0], false, preR), viaHalf = S.liveOf(hRow, false, halfR);
  check('the same bet (Over 135.5) on the pre-game tab and on the halftime tab is priced as one number — the halftime tab\'s own row (its safer line at 76%)', Math.round(viaPre.p * 100) === Math.round(viaHalf.p * 100) && Math.round(viaHalf.p * 100) === 76, { preTab: Math.round(viaPre.p * 100), halfTab: Math.round(viaHalf.p * 100) });
  const drift = { ...halfR, at: 2500, kind: 'live2', trigger: 'drift', atHalf: true, live: { away: 41, home: 59, period: '2nd', pnum: 2 } };
  { // which reading prices a pick: liveOf decides it, and the line under a copy names that reading in words ("· by the halftime reading", "· by the 41-59 reading") — never a %
    const byHalf = viaPre.by, ownHalf = viaHalf.by;
    S.cur.preds = { pre: preR, live: null, half: halfR, live2: drift }; S.cur.game = G(41, 59, { timeRemainingMinutes: 15, periodName: '2nd' }); S.cur.livePeriods = [{ label: '1st', awayTeamScore: 30, homeTeamScore: 34 }, { label: '2nd', awayTeamScore: 11, homeTeamScore: 25 }];
    const preNow = S.liveOf(preR.pred.team_picks[0], false, preR), halfNow = S.liveOf(hRow, false, halfR), driftNow = S.liveOf(hRow, false, drift);
    check('the reading that prices a pick is the newest one that holds the same bet: the halftime reading for the pre-game copy (the halftime row itself is its own), then a later update (41-59) for both once there is one — and that one prices itself',
      byHalf === halfR && !ownHalf && preNow?.by === drift && halfNow?.by === drift && driftNow && !driftNow.by && Math.round(preNow.p * 100) === Math.round(driftNow.p * 100) && Math.round(halfNow.p * 100) === Math.round(driftNow.p * 100),
      { preTab: preNow?.by?.live, halfTab: halfNow?.by?.live, driftTab: driftNow && !driftNow.by });
    const lineOf = (t, r, st) => text(S.trackHtml(t, false, r, st)).trim(), preLines = [n135(S.trackHtml(preR.pred.team_picks[0], false, preR, preNow)), n135(S.trackHtml(preR.pred.team_picks[0], false, preR, viaPre))];
    check('…and the line under each copy is the same numbers (so far, still needed, time left, projected — "100 so far, needs 36 more · 15:00 left · on track for 130.750"), naming in words whose numbers price it ("· by the halftime reading", then "· by the 41-59 reading"), with no % and no meter; the 41-59 reading\'s own line names none',
      lineOf(hRow, drift, driftNow) === 'Live: 100 so far, needs 36 more · 15:00 left · on track for 130.6 · likely 117–144 · before 140' /* (1.96.0: a card's own reading's number beside it) (1.79.0: 130.3 → 130.6 — college's rest learnt as points a possession at their own weight, 500 possessions of the reading, where it was 400 points; no team box here, so the pace is as expected — glLearn) (1.66.0 (b): the 41-59 reading is made at frac 0.5 and nothing has been scored since — the rest learnt from the game since its moment, glLearn: 30.75 → 29.98; 1.70.1 (a), B: and spread by men's college's late scoring shape, G(15:00) / G(20:00) — the game on screen's own price, as the panel draws it with cur.watch set: 29.98 → 30.48; 1.70.5 (hoops): and slowed for garbage time, gtHoops — WGA 18 up with 15:00 left, where the reading was 18 up at the half: the rout's share x 0.11 → 0.18 at men's college's t 0.06, 30.48 × (1 − 0.06 × 0.18) / (1 − 0.06 × 0.11) = 30.35 — a lead that held 5 more minutes is more of a rout, and a rout's rest scores slower (measured: TUNE's 185 men's college games, its late total's miss 5.20 → 5.07 with the rest of 1.70.5); no team box here, so no possessions are learnt) */ && lineOf(hRow, drift, driftNow) === `Live: ${numsTxt(driftNow.nums)} · before 140`
      && [preNow, halfNow].every(st => st && lineOf(hRow, halfR, st) === `Live: ${numsTxt(driftNow.nums)} · by the 41-59 reading · before 140`) && lineOf(preR.pred.team_picks[0], preR, viaPre) === `Live: ${numsTxt(viaPre.nums)} · by the halftime reading`
      && preLines.every(h => /^<div class="trk"><span class="tl">Live: [^<]*<span class="lt" [^>]*><span class="lc">\d+:\d\d<\/span> left · on track for <b class="lp">\d+\.\d<\/b><\/span><span class="lb"[^>]*> · likely <span class="lbv">\d+–\d+<\/span><\/span><\/span><span class="dim"> · by the (41-59|halftime) reading<\/span>(?:<span class="dim"> · before \d+<\/span>)?<span class="lg" [^>]*><span class="lgr">(<span class="lg[btd]" [^>]*><\/span>){3}<\/span><\/span><\/div>$/.test(h) && !/%|meter/.test(h)),
      [lineOf(preR.pred.team_picks[0], preR, preNow), lineOf(preR.pred.team_picks[0], preR, viaPre), lineOf(hRow, drift, driftNow)]);
    check('…the projection is the tracker\'s own expectation: projected − so far is what its words call "expected ~N more" (30.8 at 41-59 with 15:00 left), and the ticker carries it as data-m',
      /^100 so far, needs 36 more with ~15 min left \(expected ~30\.6 more\)$/.test(driftNow.txt) && Math.abs(+ltOf(S.trackHtml(hRow, false, drift, driftNow)).proj - 100 - +driftNow.txt.match(/expected ~(\d+\.\d) more/)[1]) <= 0.05 + 1e-9
      && Math.abs(ltOf(S.trackHtml(hRow, false, drift, driftNow)).m - 30.570) < 0.005 /* (1.70.5 (hoops): 30.476 before garbage time's slowdown, 30.348 with it; 1.79.0: 30.570 — see the line above) */, { words: driftNow.txt, ticker: ltOf(S.trackHtml(hRow, false, drift, driftNow)) });
    S.cur.preds = { pre: preR, live: null, half: halfR, live2: null }; S.cur.game = gH; S.cur.livePeriods = [{ label: '1st', awayTeamScore: 30, homeTeamScore: 34 }];
  }

  // ---------------------------------------------------------------- 4. the slipped rule (1.22: no slipped box on the panel)
  check('the rule (kept as a helper since 1.22): a pick has slipped when it is open, now under 50%, after being 50%+ when made (80% → 58% is not slipped)', S.slipOf({ confidence: 55 }, { p: 0.49 }) && !S.slipOf({ confidence: 80 }, { p: 0.62 }) && !S.slipOf({ confidence: 80 }, { p: 0.58 }) && S.slipOf({ confidence: 65 }, { p: 0.41 }) && !S.slipOf({ confidence: 80 }, { p: 0.2, done: 'lost' }) && !S.slipOf({ confidence: 40 }, { p: 0.3 }));
  { // 1.22: a pick that has slipped by that rule gets no yellow box, no count, no "and N more" — its row keeps its number in its grade's
    // colour and its grade's edge (no live tone; no letter is ever shown), and says in words how it's going; the panel says the picks and grades are as read then
    const keep = { data: S.cur.data, preds: S.cur.preds, game: S.cur.game, box: S.cur.liveBox, tbox: S.cur.liveTeamBox, per: S.cur.livePeriods, phase: S.cur.phase, gameAt: S.cur.gameAt, tab: S.view.tab };
    Object.assign(S.cur, { data: h2, preds: { pre: null, live: null, half: h2, live2: null }, game: live(33, 48, 12), phase: 'done', gameAt: Date.now(), livePeriods: [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }, { label: '2nd', awayTeamScore: 11, homeTeamScore: 9 }],
      liveBox: [pl(1, 'F.', 'Sylla', { min: 25, pts: 7 }), pl(2, 'Jamal', 'Lewless', { min: 26, pts: 9 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 })], liveTeamBox: [{ teamId: 1, statValues: sv({ reb: 25, to: 7 }) }, { teamId: 2, statValues: sv({ reb: 33, to: 6 }) }] });
    S.view.lmode = 'pre'; S.view.tab = 'props';
    const sylSt = S.liveOf(h2.pred.player_props[1], true, h2), ph = String(S.predHtml()), sylRow = '<div class="row' + (ph.split('<div class="row').find(x => /Sylla/.test(x)) || '');
    check('since 1.22 there is no slipped box: Sylla Under 8.5 has slipped by the rule (70% → under 50%), yet the panel has no "slipped" box, no count, no "and N more", no meter and no "% now"', S.slipOf(h2.pred.player_props[1], sylSt) && !/slipped|slipAll|and \d+ more|class="meter"|% now|now ~/i.test(ph), text(ph).match(/.{0,40}(slipped|and \d+ more|% now).{0,40}/i)?.[0] || 'none');
    check('…his row keeps the reading\'s 70% in its grade\'s colour (C — no letter anywhere on the panel) and its C edge (no live tone), and its line says how it\'s going in numbers (has 7, must stay under 8.5, 12:00 left, projected 9.100 — no %), ticking between reads',
      /^<div class="row e-c"/.test(sylRow) && !/ s-(ok|bad|mid)\b/.test(ph) && /<span class="conf g-c">70%<\/span>/.test(sylRow) && !/class="gr"|C- 70%/.test(ph) && text(noPm(sylRow)).includes('Live: has 7, must stay under 8.5 · 12:00 left · on track for 9.1')
      && text(noPm(sylRow)).includes(`Live: ${numsTxt(sylSt.nums)}`) && ltOf(sylRow)?.t === '1' && !/%/.test((sylRow.match(/<div class="trk">.*?<\/div>/) || [''])[0]), text(sylRow).slice(0, 200));
    check('…and the panel says the picks and grades are as read then — the line under each pick says how it\'s going', /its picks and grades are as read then — the line under each pick says how it's going/.test(text(ph)), (text(ph).match(/Reasons on each card[^.]*\./) || [''])[0]);
    Object.assign(S.cur, { data: keep.data, preds: keep.preds, game: keep.game, liveBox: keep.box, liveTeamBox: keep.tbox, livePeriods: keep.per, phase: keep.phase, gameAt: keep.gameAt }); S.view.lmode = 'pre'; S.view.tab = keep.tab;
  }
  // ---------------------------------------------------------------- 5. one row per bet
  const e1 = { what: 'after the score went to 12-24', at: 300, live: { away: 12, home: 24 }, sport: 'ncaam', names, frac: 0.75, fracRaw: 0.75, pred: { projected_points: { away: 50, home: 80 }, team_picks: [T('USI Rebounds (live line)', 'USI Under 38.5', 68, { team: 'USI', counts: 'rebounds', projection: 36, at0: 10 }), T('Spread', 'USI +11.5', 73, { team: 'USI', counts: 'score' }), T('Total Threes', 'Under 12.5', 60, { team: 'game', counts: 'threes', projection: 11 })], player_props: [] } };
  const e2 = { ...e1, what: 'after the score went to 6-12', at: 200, live: { away: 6, home: 12 }, pred: { ...e1.pred, team_picks: [T('Spread', 'USI +11.5', 70, { team: 'USI', counts: 'score' })] } };
  for (const e of [e1, e2]) S.tagBets(e.pred, names, 'ncaam');
  const cur3 = { ...h2, earlier: [e1, e2], pred: { ...h2.pred, team_picks: [...h2.pred.team_picks, T('Spread', 'WGA -14.5', 64, { team: 'WGA', counts: 'score' }), T('Total Threes', 'Over 11.5', 65, { team: 'game', counts: 'threes', projection: 13 })] } };
  S.tagBets(cur3.pred, names, 'ncaam');
  const shown3 = S.sorted(cur3.pred.team_picks).show, plan = S.earlierPlan(cur3, false, shown3), ehHtml = S.earlierHtml(cur3, false, plan, shown3), eh = text(ehHtml);
  const usiRow = shown3.find(t => /Rebounds/.test(t.market));
  check('an earlier pick the current reading also shows is one row: not listed again, and the row says when it was picked before', !/USI Rebounds/.test(eh) && JSON.stringify(plan.also.get(usiRow)) === '["at 12-24 (68%)"]' && /Also picked earlier: at 12-24 \(68%\)/.test(text(S.teamRow(usiRow, plan))), plan.also.get(usiRow));
  check('a bet in two earlier readings is listed once — the latest', (eh.match(/USI \+11\.5/g) || []).length === 1 && /2 earlier picks are the same bet as one above/.test(eh), eh.slice(0, 300));
  check('an earlier pick the latest reading takes the other side of says so (USI +11.5 → now WGA -14.5), and the row kept (the latest, 12-24, its 73% in the C colour — no letter) says it was also picked at 6-12',
    /USI \+11\.5 73% · also picked at 6-12 \(70%\) · the latest reading takes the other side: WGA -14\.5 \(64%\)/.test(eh) && /<b>USI \+11\.5<\/b> <span class="dim"><span class="g-c">73%<\/span> · also picked at 6-12 \(70%\)<\/span>/.test(ehHtml) && !/class="gr"/.test(ehHtml), (eh.match(/USI \+11\.5[^·]*·[^)]*\)/) || [''])[0]);
  check('…and an earlier Under 12.5 next to a later Over 11.5 is not the other side: both win if it ends on 12 (its row shows its 60% in the D colour)',
    /Under 12\.5 60% · the latest reading has Over 11\.5 \(65%\) — not the other side: both win if it ends on 12/.test(eh) && /<b>Under 12\.5<\/b> <span class="dim"><span class="g-d">60%<\/span><\/span>/.test(ehHtml), (eh.match(/Under 12\.5[^·]*·[^]*?both win if [^.)]*/) || [''])[0]);
  // the arithmetic behind "the other side" (1.21): who-wins bets by the home margin, totals and props by the line
  const B = (t, isProp = false) => S.betObj(t, isProp, false, names, 'ncaam');
  const rel = (x, y, ip) => JSON.stringify(S.betRelation(B(x, ip), B(y, ip)));
  check('USI +11.5 then WGA -4.5: the other team, so the other side for no chasing (as in 1.20) — both win only if WGA wins by 5–11; then WGA -15.5: can\'t both win at all',
    rel(T('Spread', 'USI +11.5', 73, { team: 'USI' }), T('Spread', 'WGA -4.5', 70, { team: 'WGA' })) === '{"mid":[5,11],"margin":true,"side":true}' && rel(T('Spread', 'USI +11.5', 73, { team: 'USI' }), T('Spread', 'WGA -15.5', 64, { team: 'WGA' })) === '"against"',
    [rel(T('Spread', 'USI +11.5', 73, { team: 'USI' }), T('Spread', 'WGA -4.5', 70, { team: 'WGA' })), rel(T('Spread', 'USI +11.5', 73, { team: 'USI' }), T('Spread', 'WGA -15.5', 64, { team: 'WGA' }))]);
  check('…a moneyline next to the other team\'s spread is the other side too (both win only if WGA wins by 1–11); WGA to win then USI to win can\'t both win; a push line (-3 / +3) can\'t both win',
    rel(T('Moneyline', 'WGA', 76, { team: 'WGA' }), T('Spread', 'USI +11.5', 73, { team: 'USI' })) === '{"mid":[1,11],"margin":true,"side":true}' && rel(T('Moneyline', 'WGA', 76, { team: 'WGA' }), T('Moneyline', 'USI', 30, { team: 'USI' })) === '"against"' && rel(T('Spread', 'WGA -3', 60, { team: 'WGA' }), T('Spread', 'USI +3', 60, { team: 'USI' })) === '"against"');
  check('…totals: Under 12.5 then Over 11.5 both win on 12; Over 12.5 then Under 12.5 can\'t; the same line twice is the same bet, another line a rung',
    rel(T('Total Threes', 'Under 12.5', 60, { counts: 'threes', team: 'game' }), T('Total Threes', 'Over 11.5', 65, { counts: 'threes', team: 'game' })) === '{"mid":[12,12]}' && rel(T('Total Threes', 'Over 12.5', 60, { counts: 'threes', team: 'game' }), T('Total Threes', 'Under 12.5', 60, { counts: 'threes', team: 'game' })) === '"against"'
    && rel(T('Total Points', 'Under 139.5', 66, { team: 'game' }), T('Total Points (live line)', 'Under 139.5', 60, { team: 'game' })) === '"same"' && rel(T('Total Points', 'Under 139.5', 66, { team: 'game' }), T('Total Points', 'Under 145.5', 80, { team: 'game' })) === '"rung"');
  // "the rest of the game" counts from when each reading was made: the same words at 1-0 and at 2-1 are two bets (found in review)
  const sNames = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, TS = (market, pick, confidence) => T(market, pick, confidence, { team: 'game', counts: 'score' });
  const sE = { at: 1000, what: 'live', sport: 'soccer', names: sNames, frac: 0.78, fracRaw: 0.78, live: { away: 1, home: 0 }, pred: { projected_points: { away: 2, home: 1 }, team_picks: [TS('Rest of Match Total Goals', 'Under 1.5', 66)], player_props: [] } };
  const sNow = { at: 2000, sport: 'soccer', names: sNames, frac: 0.4, fracRaw: 0.4, live: { away: 2, home: 1 }, earlier: [sE], pred: { projected_points: { away: 2.6, home: 1.3 }, team_picks: [TS('Rest of Match Total Goals', 'Under 1.5', 70)], player_props: [] } };
  S.tagBets(sE.pred, sNames, 'soccer'); S.tagBets(sNow.pred, sNames, 'soccer');
  const sShown = S.sorted(sNow.pred.team_picks).show, sPlan = S.earlierPlan(sNow, false, sShown);
  check('an earlier "rest of the match" pick with the same words as a current one is its own bet: listed under the earlier picks, not folded into the current row', sPlan.earlier[0].rows.length === 1 && !sPlan.also.get(sShown[0]) && !sPlan.dup, { listed: sPlan.earlier[0].rows.length, folded: sPlan.also.get(sShown[0]) });
  const bA = S.betObj(sE.pred.team_picks[0], false, false, sNames, 'soccer', sE.at), bB = S.betObj(TS('Rest of Match Total Goals', 'Over 1.5', 60), false, false, sNames, 'soccer', sNow.at);
  check('…and an Over from a later moment is not "the other side" of an earlier Under (no chasing flag), while the same two from one moment are', S.betRelation(bA, bB) === null && S.betRelation(bA, { ...bB, at: sE.at }) === 'against');
  // no chasing now checks the reading a score update replaces (same slot) and the earlier copies inside readings
  const r1 = { at: 100, sport: 'ncaam', names, live: { away: 6, home: 12 }, pred: { projected_points: { away: 60, home: 70 }, team_picks: [T('Spread', 'USI +11.5', 73, { team: 'USI', counts: 'score' })], player_props: [] } };
  const r2 = { at: 200, sport: 'ncaam', names, live: { away: 12, home: 24 }, earlier: [{ ...S.snapEarlier(r1), at: 100 }], pred: { projected_points: { away: 55, home: 80 }, team_picks: [T('Moneyline', 'WGA', 80, { team: 'WGA', counts: 'score' })], player_props: [] } };
  const hr = S.heldReadings({ pre: null, live: r2, half: null, live2: null }, 'live');
  check('the readings a new one must not chase: the one it replaces in the same slot, and the earlier copy inside it', hr.map(x => x.rec.at).join() === '100,200' && S.heldReadings({ live: r2 }, 'pre').length === 0, hr.map(x => x.rec.at));
  const newP = { team_picks: [T('Spread', 'WGA -15.5', 70, { team: 'WGA', counts: 'score' }), T('Spread', 'WGA -4.5', 75, { team: 'WGA', counts: 'score' })], player_props: [] };
  const went = S.flipCheck(newP, hr, () => 50, names, 'ncaam');
  check('…so a score update taking the other side of the 6-12 pick is caught (WGA -15.5 against USI +11.5, named by its score), and so is WGA -4.5 (the other team: both win only between 5 and 11 — a switch still needs the margin)', !!newP.team_picks[0].flip && newP.team_picks[0].flip.made === '6-12' && newP.team_picks[0].flip.clear === false && !!newP.team_picks[1].flip && newP.team_picks[1].flip.clear === false && went.length === 1, [newP.team_picks[0].flip, !!!newP.team_picks[1].flip && newP.team_picks[1].flip.clear === false]);
  const flipT = T('Total Goals', 'Over 4.5', 50, { flip: { vs: 'x', conf: 80, slot: 'pre', clear: false } }), withAlt = T('Total Goals', 'Over 3.5', 55, { alt_pick: 'Over 2.5', alt_confidence: 70 }), plain = T('Corners', 'Over 9.5', 52), low = T('Draw', 'Draw', 28, { rechecked: true });
  const whHtml = S.watchHtml([flipT, withAlt, plain, low], false, 'promise'), wh = text(whHtml);
  check('the watch list: a coin flip whose safer line is a row above, or that takes the other side of a pick you may hold, isn\'t repeated there (a row shows its number in its grade\'s colour: Corners 52% in the F colour, no letter)',
    !/Over 4\.5|Over 3\.5/.test(wh) && /Corners Over 9\.5 52%/.test(wh) && /<b>Over 9\.5<\/b> <span class="dim"><span class="g-f">52%<\/span>/.test(whHtml) && !/class="gr"|\bF \d+%/.test(whHtml), wh);
  check('…and a pick under 45% is not called a coin flip: it\'s listed apart as unlikely (28% in the F colour)', /Unlikely · under 45% Draw Draw 28% · an earlier pick, rechecked/.test(wh) && /<b>Draw<\/b> <span class="dim"><span class="g-f">28%<\/span> · an earlier pick, rechecked/.test(whHtml) && /coin flips \(45–59%\) get a second look at halftime/.test(wh), wh);

  // a pick betOf leaves alone ("Overtime: No", a draw, to score…) is still one bet across readings, by its words (found in review)
  const otNo = c => T('Overtime', 'No', c, { team: 'game', counts: 'score' });
  const o1 = { at: 200, what: 'after the score went to 6-12', sport: 'ncaam', names, live: { away: 6, home: 12 }, pred: { projected_points: { away: 66, home: 70 }, team_picks: [otNo(85)], player_props: [] } };
  const o2 = { ...o1, at: 300, what: 'after the score went to 12-24', live: { away: 12, home: 24 }, pred: { ...o1.pred, team_picks: [otNo(88)] } };
  const oNow = { at: 400, kind: 'half', sport: 'ncaam', names, frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 22, home: 39, period: 'Half' }, earlier: [o1, o2], pred: { projected_points: { away: 66, home: 70 }, team_picks: [otNo(90)], player_props: [] } };
  for (const x of [o1, o2, oNow]) S.tagBets(x.pred, names, 'ncaam');
  const oShown = S.sorted(oNow.pred.team_picks).show, oPlan = S.earlierPlan(oNow, false, oShown);
  check('"Overtime: No" picked at 6-12, 12-24 and halftime is one row: the earlier copies are named on it, not listed again', S.sameBetKey(otNo(85), false, false, names, 'ncaam') === S.sameBetKey(otNo(90), false, false, names, 'ncaam') && oPlan.earlier.every(x => !x.rows.length) && JSON.stringify(oPlan.also.get(oShown[0])) === '["at 12-24 (88%)","at 6-12 (85%)"]', oPlan.also.get(oShown[0]));
  // a handicap on its own count (corners, sets) is a who-wins bet on that margin: the two sides of one line can't both win, whichever came first
  const BS = (t, sp, nm) => S.betObj(t, false, false, nm, sp);
  const sN = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, ch1 = T('Corner Handicap', 'LEC +1.5', 70, { team: 'LEC', counts: 'corners' }), ch2 = T('Corner Handicap', 'ATA -1.5', 70, { team: 'ATA', counts: 'corners' });
  check('the two sides of one corner handicap (LEC +1.5 / ATA -1.5) are "the other side" in either order; a plain spread and a moneyline stay as they were', S.betRelation(BS(ch1, 'soccer', sN), BS(ch2, 'soccer', sN)) === 'against' && S.betRelation(BS(ch2, 'soccer', sN), BS(ch1, 'soccer', sN)) === 'against' && S.betRelation(BS(T('Moneyline', 'ATA', 60, { team: 'ATA' }), 'soccer', sN), BS(ch1, 'soccer', sN)) === null);
  // ---- found by the second round of checks (trying to break the fixes)
  const rp = P('Jamal Lewless', 'Remaining Points (live line)', '9.5', 'over', 11, 70, { at0: 6 }), wp = P('Jamal Lewless', 'Points', '9.5', 'over', 11, 70);
  check('a player\'s "remaining" number is a rest-of-the-game bet, never the same bet as his whole-game number', S.restBet(S.betOf(rp, true, false, names, 'ncaam')) && !S.restBet(S.betOf(wp, true, false, names, 'ncaam')) && S.betOf(rp, true, false, names, 'ncaam').k !== S.betOf(wp, true, false, names, 'ncaam').k);
  const RG = (pick, c) => TS('Rest of Match Total Goals', pick, c), bo = (t, at, live) => S.betObj(t, false, false, sNames, 'soccer', at, live);
  check('two "rest of the match" totals from different moments are compared as the whole-game bets they amount to: Under 2.5 from 1-0 (≤ 3 in all) and Over 2.5 from 2-0 (≥ 5) can\'t both win; Over 1.5 from 1-0 and Under 1.5 from 3-0 both win on 3 or 4',
    S.betRelation(bo(RG('Under 2.5', 72), 1, { away: 1, home: 0 }), bo(RG('Over 2.5', 66), 2, { away: 2, home: 0 })) === 'against' && JSON.stringify(S.betRelation(bo(RG('Over 1.5', 70), 1, { away: 1, home: 0 }), bo(RG('Under 1.5', 66), 2, { away: 3, home: 0 }))) === '{"mid":[3,4]}',
    [S.betRelation(bo(RG('Under 2.5', 72), 1, { away: 1, home: 0 }), bo(RG('Over 2.5', 66), 2, { away: 2, home: 0 })), S.betRelation(bo(RG('Over 1.5', 70), 1, { away: 1, home: 0 }), bo(RG('Under 1.5', 66), 2, { away: 3, home: 0 }))]);
  const hr1 = { at: 1, sport: 'soccer', names: sNames, live: { away: 1, home: 0 }, pred: { projected_points: { away: 2, home: 1 }, team_picks: [RG('Under 2.5', 72)], player_props: [] } };
  S.tagBets(hr1.pred, sNames, 'soccer');
  const np1 = { team_picks: [RG('Over 2.5', 66)], player_props: [] }, np2 = { team_picks: [RG('Over 2.5', 66)], player_props: [] };
  S.flipCheck(np1, [{ slot: 'live', rec: hr1 }], () => 50, sNames, 'soccer', { away: 2, home: 0 }, () => false);
  S.flipCheck(np2, [{ slot: 'live', rec: hr1 }], () => 50, sNames, 'soccer', { away: 2, home: 0 }, () => true);
  check('…so no chasing catches the later Over again (as 1.20 did), and a held pick the game has already settled raises no flag', !!np1.team_picks[0].flip && !np2.team_picks[0].flip);
  const back = { team_picks: [T('Moneyline', 'ATA', 70, { team: 'ATA', counts: 'score' })], player_props: [] }, hPre = { at: 1, sport: 'soccer', names: sNames, live: null, pred: { projected_points: { away: 2, home: 1 }, team_picks: [T('Moneyline', 'ATA', 72, { team: 'ATA', counts: 'score' })], player_props: [] } }, hFlip = { at: 2, sport: 'soccer', names: sNames, live: { away: 0, home: 1 }, pred: { projected_points: { away: 1, home: 2 }, team_picks: [T('Spread', 'LEC +1.5', 75, { team: 'LEC', counts: 'score' })], player_props: [] } };
  for (const x of [hPre, hFlip]) S.tagBets(x.pred, sNames, 'soccer');
  S.flipCheck(back, [{ slot: 'pre', rec: hPre }, { slot: 'live', rec: hFlip }], () => 50, sNames, 'soccer', { away: 1, home: 1 }, () => false);
  check('…and a reading that comes back to a pick you may hold (ATA to win, after LEC +1.5 in between) isn\'t chasing', !back.team_picks[0].flip);
  const twiceE = { ...e1, pred: { ...e1.pred, team_picks: [T('Spread', 'USI +11.5', 73, { team: 'USI', counts: 'score' })] } }; S.tagBets(twiceE.pred, names, 'ncaam');
  const twice = { ...h2, against: [JSON.parse(JSON.stringify(twiceE))], earlier: [JSON.parse(JSON.stringify(twiceE))], pred: { ...h2.pred, team_picks: [T('Spread', 'WGA -14.5', 70, { team: 'WGA', counts: 'score' })] } };
  S.tagBets(twice.pred, names, 'ncaam');
  const twPlan = S.earlierPlan(twice, false, S.sorted(twice.pred.team_picks).show);
  check('the same pick from the same reading, in both the "goes against" and the earlier lists, is shown once — not "also picked" at its own moment, not counted twice', twPlan.against[0].rows.length === 1 && !twPlan.dup && ![...twPlan.also.values()].length, { dup: twPlan.dup, also: [...twPlan.also.values()] });
  // found by the last round of checks
  check('a reading of a game that wasn\'t played (voided) is never a pick you may hold', S.heldReadings({ pre: { ...hPre, graded: { void: true } }, live: hFlip }, 'live').map(x => x.rec.at).join() === '2');
  const m3 = { team_picks: [T('Moneyline', 'LEC', 60, { team: 'LEC', counts: 'score' })], player_props: [] }, h3w = { at: 1, sport: 'soccer', names: sNames, live: null, pred: { projected_points: { away: 2, home: 1 }, team_picks: [T('Match Result', 'ATA', 70, { team: 'ATA', counts: 'score' })], player_props: [] } };
  S.tagBets(h3w.pred, sNames, 'soccer'); S.flipCheck(m3, [{ slot: 'pre', rec: h3w }], () => 50, sNames, 'soccer', { away: 0, home: 1 }, () => false);
  check('no chasing still covers who-wins markets betOf leaves alone (a 3-way result, then the other team\'s moneyline), as in 1.20', !!m3.team_picks[0].flip);
  check('a "rest of the match" total from 1-0 (Under 1.5: 2 or fewer in all) and a whole-match Over 2.5 picked at 2-0 can\'t both win', S.betRelation(bo(RG('Under 1.5', 70), 1, { away: 1, home: 0 }), S.betObj(TS('Total Goals', 'Over 2.5', 66), false, false, sNames, 'soccer')) === 'against');
  const tN = { a: ['B. Shelton', 'Ben Shelton'], h: ['C. Alcaraz', 'Carlos Alcaraz'] }, tB = t => S.betObj(t, false, false, tN, 'tennis');
  check('tennis: a set handicap is the match\'s own margin (Alcaraz -1.5 sets and then Shelton to win can\'t both win); a game handicap counts games', S.betRelation(tB(T('Set Handicap', 'C. Alcaraz -1.5', 70, { team: 'C. Alcaraz' })), tB(T('Match Winner', 'B. Shelton', 60, { team: 'B. Shelton' }))) === 'against' && /games/.test(tB(T('Game Handicap', 'B. Shelton +4.5', 60, { team: 'B. Shelton' })).k));
  check('"next goal" picks from two moments are two bets', S.sameBetKey(TS('Next Goal', 'ATA', 62), false, false, sNames, 'soccer', 1) !== S.sameBetKey(TS('Next Goal', 'ATA', 64), false, false, sNames, 'soccer', 2));
  check('"Rest-of-Game" with hyphens is the rest of the game too', S.restBet(S.betOf(P('Jamal Lewless', 'Rest-of-Game Points', '5.5', 'over', 7, 60, { at0: 10 }), true, false, names, 'ncaam')));
  { const ck = 'pred:ncaam:88', old = { ...first, at: 50, pred: { ...first.pred, betsV: 2 } }; store[ck] = { ...h2, earlier: [JSON.parse(JSON.stringify(old))], pred: { ...h2.pred, betsV: 2 } };
    const lp = S.loadPreds(ck).pre;
    check('copies kept inside a reading saved by 1.20 get today\'s bet tags too', lp.pred.betsV === 10 && lp.earlier[0].pred.betsV === 10); } // (10 since 1.84.0: "1P Total", "2nd Half Total (excl. OT)" their part's own bets; 9 since 1.79.0: "4th Qtr" its own bet; 8 since 1.69.0)
  // overtime: a reading's view covers the overtime it was made for
  const gEnd1 = G(80, 80, { period: 3, periodName: 'End OT', timeRemainingMinutes: 0 }), gOT2 = G(80, 80, { period: 4, periodName: '2OT', timeRemainingMinutes: 5 });
  const ot1R = { at: 5000, kind: 'live2', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.1, fracRaw: 0.1, live: { away: 75, home: 75, period: 'OT', pnum: 3 }, pred: { projected_points: { away: 82, home: 85 }, team_picks: [T('Moneyline', 'WGA', 68, { team: 'WGA', counts: 'score' })], player_props: [] } };
  S.tagBets(ot1R.pred, names, 'ncaam'); S.cur.livePeriods = []; S.stampLive0(ot1R.pred, ot1R, G(75, 75, { period: 3, periodName: 'OT', timeRemainingMinutes: 4 }), []);
  S.cur.preds = { pre: null, live: null, half: null, live2: ot1R }; S.cur.data = ot1R;
  const atEndOT = (S.cur.game = gEnd1, Math.round(S.liveOf(ot1R.pred.team_picks[0], false, ot1R).p * 100)), in2OT = (S.cur.game = gOT2, Math.round(S.liveOf(ot1R.pred.team_picks[0], false, ot1R).p * 100));
  check('a reading made in the 1st overtime doesn\'t get its view back at "End OT" when it\'s level again: the plain price there and in the 2nd overtime', Math.abs(atEndOT - 50) <= 5 && Math.abs(in2OT - 50) <= 5, { atEndOT, in2OT });
  const brkR = { at: 5100, kind: 'live2', sport: 'ncaam', names, label: 'USI @ WGA', frac: 0.125, fracRaw: 0.125, live: { away: 75, home: 75, period: 'End 2nd', pnum: 3 }, pred: { projected_points: { away: 81, home: 84 }, team_picks: [T('Moneyline', 'WGA', 66, { team: 'WGA', counts: 'score' })], player_props: [] } };
  const gBrk = G(75, 75, { periodName: 'End 2nd' }); S.tagBets(brkR.pred, names, 'ncaam'); S.stampLive0(brkR.pred, brkR, gBrk, []);
  S.cur.preds = { pre: null, live: null, half: null, live2: brkR }; S.cur.data = brkR; S.cur.game = gBrk;
  check('a reading made level at "End 2nd" is made for the overtime next: at its own moment it shows its when-made % (66%)', Math.round(S.liveOf(brkR.pred.team_picks[0], false, brkR).p * 100) === 66, Math.round(S.liveOf(brkR.pred.team_picks[0], false, brkR).p * 100));
  check('the tracker\'s price at a reading\'s moment is kept to 1/10,000 of a point (in the tails 0.1 is a big step)', [...h2.pred.team_picks, ...h2.pred.player_props].some(t => /\.\d{2,}/.test(String(t.live0))), [...h2.pred.team_picks, ...h2.pred.player_props].map(t => t.live0));
  // the watch list promises a second look at halftime only where one is coming: the reading the halftime look starts from, before it
  const wPre = { at: 10, kind: 'pre' }, wHalf = { at: 20, kind: 'half', atHalf: true, fracRaw: 0.5 }, wDrift = { at: 30, kind: 'live2', trigger: 'drift', atHalf: true };
  S.cur.preds = { pre: wPre, live: null, half: null, live2: null }; S.cur.game = null; // (1.29: not the level "End 2nd" game left from the check above — no look comes in the last minutes or overtime, lateNoAuto)
  const mBefore = S.watchMode(wPre);
  S.cur.preds = { pre: wPre, live: null, half: wHalf, live2: wDrift };
  check('the watch list\'s heading: the pre-game reading before the halftime look "gets a second look at halftime"; the halftime reading\'s "after the second look"; a later update\'s and the pre-game one\'s afterwards just "coin flips"',
    mBefore === 'promise' && S.watchMode(wHalf) === 'half' && S.watchMode(wDrift) === '' && S.watchMode(wPre) === '' && /^Coin flips \(45–59%\)/.test(text(S.watchHtml([plain], false, '')).trim()), [mBefore, S.watchMode(wHalf), S.watchMode(wDrift), S.watchMode(wPre)]);

  // ---------------------------------------------------------------- 6. the card text
  check('a pick that repeats the team its market already names is shown once ("WGA Rebounds" · "Over 41.5"); spreads and moneylines keep the team',
    S.pickShown('WGA Rebounds', 'WGA Over 41.5') === 'Over 41.5' && S.pickShown('USI Team Total (own line)', 'USI Under 76.5') === 'Under 76.5' && S.pickShown('Spread', 'WGA -15.5') === 'WGA -15.5' && S.pickShown('Moneyline', 'WGA') === 'WGA' && S.pickShown('Total Points', 'Under 139.5') === 'Under 139.5' && S.pickShown('West Georgia Rebounds', 'West Georgia Over 41.5') === 'Over 41.5');
  const promoted = { ...P('Chime Chime', 'Blocks (live line)', '1.5', 'over', 1.2, 48, { alt_line: 'Over 0.5', alt_confidence: 74, promoted: true, against: 'he needs 2 more' }) };
  check('a row showing a safer line says its "Against" was written about the main line (1.24: in its risk fold)', /Against the main line \(Over 1\.5\):? ?he needs 2 more/.test(text(S.propRow(promoted))), text(S.propRow(promoted)).match(/Against[^.]{0,60}/)?.[0]);
  check('periods named the way the sport plays them: men\'s college "1st" → "1st half", NBA → "1st quarter", NHL → "1st period", baseball 5 → "5th inning", "H2" → "2nd half"',
    S.partWord('1st', 'ncaam') === '1st half' && S.partWord('1st', 'nba') === '1st quarter' && S.partWord('2nd', 'nhl') === '2nd period' && S.partWord('5', 'mlb') === '5th inning' && S.partWord('H2', 'soccer') === '2nd half' && S.partWord('3', 'ncaabb') === '3rd inning');
  check('the reading is told to use the positions Real lists, never to guess a role', /use the position Real lists for him in the briefing \(G, F, C, QB, D…\)/.test(S.READING_SYSTEM));
  check('…and so is the picks step, which writes the card text', /Describe a player by the position Real lists for him \(LAST GAMES shows it, e\.g\. 'USI G'\); never infer a position from his numbers or size/.test(S.PICKS_SYSTEM));
  check('the picks step names a team once: in a spread or who-wins pick, or in the market of a one-team number ("DAL Rebounds" · "Over 41.5")', /a number about one team names the team in the market \('DAL Rebounds', 'DAL Team Total'\) and its pick is just the side and the line \('Over 41\.5'\)/.test(S.PICKS_SYSTEM));
  check('an over / under\'s line is read next to its word: "WGA Over 41.5" 41.5, "S04 Over 1.5" 1.5 (not the 04 in the key), "Over 2.5 (1st half)" 2.5, "1st Half Over 35.5" 35.5, "O 41.5" 41.5; a spread falls back to its number',
    S.pickLine('WGA Over 41.5') === 41.5 && S.pickLine('S04 Over 1.5') === 1.5 && S.pickLine('Over 2.5 (1st half)') === 2.5 && S.pickLine('1st Half Over 35.5') === 35.5 && S.pickLine('O 41.5') === 41.5 && S.pickLine('DAL +8.5') === 8.5 && S.pickLine('Hannover 96 Under 2.5') === 2.5,
    ['WGA Over 41.5', 'S04 Over 1.5', 'Over 2.5 (1st half)', '1st Half Over 35.5', 'O 41.5', 'DAL +8.5', 'Hannover 96 Under 2.5'].map(S.pickLine));
  const fa = { team_picks: [T('WGA Points', 'WGA Over 70.5', 52, { team: 'WGA', counts: 'score' })], player_props: [] };
  S.fillAlts(fa, 'ncaam', 'USI @ WGA', 60, 1, undefined, names);
  check('a coin flip written with its team ("WGA Over 70.5") still gets a safer line worked out (it used to be skipped)', /^Over \d+(\.5)?$/.test(fa.team_picks[0].alt_pick || '') && +fa.team_picks[0].alt_confidence >= 60, fa.team_picks[0]);
  check('the briefing\'s lists and headers name bare periods too: "1st" → "1st half" (men\'s college), "End 2nd" → "end of the 2nd half", "H1" and baseball\'s "5" stay as Real writes them in a list',
    S.partName('1st', 'ncaam') === '1st half' && S.partName('End 2nd', 'ncaam') === 'end of the 2nd half' && S.partName('3rd', 'nhl') === '3rd period' && S.partName('H1', 'soccer') === 'H1' && S.partName('5', 'mlb') === '5' && S.partName('OT', 'ncaam') === 'OT' && S.partName('Half', 'ncaam') === 'Half');
  const flipRow = P('Chime Chime', 'Blocks (live line)', '1.5', 'over', 1.2, 44, { alt_line: 'Over 0.5', alt_confidence: 74, promoted: true }), flipRow2 = { ...flipRow, confidence: 46 };
  S.cur.data = h2; S.cur.preds = { pre: null, live: null, half: h2, live2: null }; S.cur.sport = 'ncaam'; S.cur.phase = 'done'; S.view.lmode = 'pre'; S.view.tab = 'team'; S.cur.gameAt = Date.now();
  S.cur.game = G(55, 67, { timeRemainingMinutes: 5, timeRemainingSeconds: 40 }); S.cur.liveBox = []; S.cur.liveTeamBox = null; S.cur.livePeriods = [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }];
  const liveLine = text((S.predHtml().match(/<div class="live"[^]*?<\/div>/) || [''])[0]);
  check('the LIVE line shows Real\'s own clock beside the period ("2nd half · 5:40"), so the panel can be held against Real\'s scoreboard', /USI 55-67 WGA · 2nd half · 5:40/.test(liveLine), liveLine);
  { // a lapse that spans tip-off: the panel last read the game as scheduled, and Real's page hasn't signed anything since — it says it's paused
    const Q = load(['liveCheck', 'predHtml', 'cur', 'view', 'pausedFor'], { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { fetch: () => { throw new Error('no read without a sign-in'); } });
    const preR = { at: 1, kind: 'pre', sport: 'ncaam', names, label: 'USI @ WGA', frac: 1, fracRaw: 1, live: null, pred: { ...h2.pred } };
    Object.assign(Q.cur, { watch: { id: 1, sport: 'ncaam' }, key: 'ncaam:1', sport: 'ncaam', data: preR, preds: { pre: preR, live: null, half: null, live2: null }, phase: 'done', gameAt: Date.now() - 7 * 60000,
      game: { id: 1, sport: 'ncaam', status: 'scheduled', dateTime: new Date(Date.now() - 6 * 60000).toISOString(), awayTeamId: 1, homeTeamId: 2 } });
    Q.view.lmode = 'pre'; Q.view.tab = 'team';
    await Q.liveCheck();
    const ptxt = text(Q.predHtml());
    check('a lapse that spans tip-off (the panel last read the game before it started): it shows as paused, with the line saying so', Q.pausedFor() > 0 && /Live lines paused since/.test(ptxt), ptxt.slice(0, 200));
  }
  const safer = T('WGA Rebounds', 'WGA Over 41.5', 55, { team: 'WGA', counts: 'rebounds', projection: 44, alt_pick: 'WGA Over 38.5', alt_confidence: 81 });
  check('the safer line names the team once too ("WGA Rebounds" · Safer: "Over 38.5")', /Safer: Over 38\.5 81%/.test(text(S.teamRow(safer, { also: new Map() }))) && !/WGA Over 38\.5/.test(text(S.teamRow(safer, { also: new Map() }))), text(S.teamRow(safer, { also: new Map() })).slice(0, 160));
  check('an over / under\'s line is never a part of the game written after the word ("Over 1st Half 112.5" 112.5, "Under 2nd Half 110.5" 110.5, "Over 1H 112.5" 112.5)', S.pickLine('Over 1st Half 112.5') === 112.5 && S.pickLine('Under 2nd Half 110.5') === 110.5 && S.pickLine('Over 1H 112.5') === 112.5 && S.pickLine('Under 3-way 2.5') === 2.5);
  const ps = S.periodSummary({ gameBoxScore: { periods: [{ label: '1', awayTeamScore: 2, homeTeamScore: 0 }, { label: '2', awayTeamScore: 0, homeTeamScore: 1 }, { label: 'H', awayTeamScore: 5, homeTeamScore: 4 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }] } }, { id: 9, sport: 'mlb', status: 'inprogress', period: 3, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 2, homeTeamScore: 1 }, 'mlb');
  check('baseball\'s "H" and "E" rows (hits, errors) are never counted as innings', !!ps && !ps.lab.includes('H') && !ps.lab.includes('E'), ps && ps.lab);
  const sAlts = { team_picks: [T('Total Goals', '1H Over 1.5', 50, { team: 'game', counts: 'score' }), T('Match Result and Over/Under', 'ATA & Over 2.5', 40, { team: 'ATA', counts: 'score' })], player_props: [] };
  S.fillAlts(sAlts, 'soccer', 'ATA @ LEC', 60, 1, undefined, sNames);
  check('no whole-match safer line is made for a first-half pick written into the pick ("1H Over 1.5") or a result-and-total combination', sAlts.team_picks.every(t => !t.alt_pick), sAlts.team_picks.map(t => t.alt_pick || '-'));
  check('periods the sport doesn\'t name stay as Real writes them (a tennis set, a UFC round): "2nd" is not "2nd part"', S.partWord('2nd', 'tennis') === '2nd' && S.partWord('2nd', 'ufc') === '2nd');
  check('the team is named once also when the market says it by name and the pick by key ("West Georgia Rebounds" · "Over 41.5")', S.pickShown('West Georgia Rebounds', 'WGA Over 41.5', names) === 'Over 41.5' && S.pickShown('West Georgia Rebounds', 'USI Over 41.5', names) === 'USI Over 41.5');
  const rung70 = S.betOf(T('WGA Team Total', '70+', 60, { team: 'WGA', counts: 'score' }), false, false, names, 'ncaam');
  check('a ladder rung on a team number ("70+") is an Over 69.5 on that number, never the team\'s moneyline', !!rung70 && /^total\|/.test(rung70.k) && rung70.d === 'over' && rung70.l === 69.5, rung70);
  const low1 = P('Chime Chime', 'Blocks (live line)', '1.5', 'over', 1.2, 55, { alt_line: 'Over 0.5', alt_confidence: 78, promoted: true, against_own: 70 });
  check('"Lowered from" belongs to the line that was lowered: a safer-line row doesn\'t borrow the main line\'s note', !/Lowered from 70%/.test(text(S.propRow(low1))) && /Lowered from 70%/.test(text(S.propRow({ ...low1, promoted: false, confidence: 60 }))));
  const heldBack = P('Chime Chime', 'Blocks (live line)', '1.5', 'over', 1.2, 66, { alt_line: 'Over 0.5', alt_confidence: 78, promoted: true, flip: { vs: 'x', conf: 70, slot: 'live', clear: false } });
  check('a main line held back as chasing (66%, above the bar) is said to be held back, not "a coin flip"', /main line Over 1\.5 is held back — the other side of an earlier pick \(66%\)/.test(text(S.propRow(heldBack))), text(S.propRow(heldBack)).slice(0, 220));
  check('the Earlier picks header doesn\'t say the score twice ("after the score went to 12-24", not "… at 12-24" again)', !/12-24 at 12-24/.test(eh) && /after the score went to 12-24/.test(eh));
  const oShort = { team_picks: [T('Total Points', 'O 140.5', 54, { team: 'game', counts: 'score' })], player_props: [] };
  S.fillAlts(oShort, 'ncaam', 'USI @ WGA', 60, 1, undefined, names);
  check('a pick written "O 140.5" is an over: its safer line is a lower Over, never an Under (that would recommend the other side)', /^Over \d/.test(oShort.team_picks[0].alt_pick || 'Over (none)'), oShort.team_picks[0].alt_pick);
  S.cur.game = live(55, 67, 5); S.cur.liveBox = [];
  const rungT = T('WGA Team Total', '70+', 60, { team: 'WGA', counts: 'score' }), rungSt = S.trackPick(rungT, false, h2, S.cur.game, []);
  check('a ladder rung on a team\'s score ("70+") is tracked live as the Over 69.5 it is', !!rungSt && rungSt.p > 0.4 && /WGA|67/.test(rungSt.txt + ''), rungSt && rungSt.txt);
  check('the team is dropped only when the words before the side are exactly that team ("WGA 1H Over 35.5" keeps its 1H)', S.pickShown('WGA Team Total', 'WGA 1H Over 35.5', names) === 'WGA 1H Over 35.5' && S.pickShown('WGA Team Total', 'WGA Over 70.5', names) === 'Over 70.5');
  const q1 = { team_picks: [T('Total Points', 'Over 52.5 (Q1)', 50, { team: 'game', counts: 'score' }), T('Q1 Total', 'Over 52.5', 50, { team: 'game', counts: 'score' })], player_props: [] };
  S.fillAlts(q1, 'nba', 'BOS @ DAL', 60, 1);
  check('no whole-game safer line for a quarter written as "Q1" (in the market or the pick)', q1.team_picks.every(t => !t.alt_pick), q1.team_picks.map(t => t.alt_pick || '-'));
  S.cur.livePeriods = [1, 2, 3, 4].map(i => ({ label: String(i), awayTeamScore: i % 2, homeTeamScore: 0 })).concat([{ label: '5', awayTeamScore: 1, homeTeamScore: null }, { label: 'H', awayTeamScore: 6, homeTeamScore: 7 }, { label: 'E', awayTeamScore: 1, homeTeamScore: 0 }]);
  { const gWas = S.cur.game; S.cur.game = { ...gWas, awayTeamScore: 3, homeTeamScore: 0 }; // (1.63.15: the score the rows hold — rows short of the score now say nothing of a part since: rowsBehind)
    check('baseball: the first five innings add up innings only (not the H / E rows), an unplayed half counting 0', JSON.stringify(S.scoreAt(5 / 9, 'mlb', { sport: 'mlb' })) === '[3,0]', S.scoreAt(5 / 9, 'mlb', { sport: 'mlb' }));
    S.cur.game = gWas; }
  check('the rows and the watch list use one cut-off: a main line at 44% is "unlikely", at 46% "a coin flip"', /main line Over 1\.5 is unlikely \(44%\)/.test(text(S.propRow(flipRow))) && /main line Over 1\.5 is a coin flip \(46%\)/.test(text(S.propRow(flipRow2))));
  done();
})().catch(e => { console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
