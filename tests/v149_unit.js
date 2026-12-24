// 1.49 — the games you read at the top of the panel; learning mode for the sports it knows least; the v1.48.0 report.
//   §1 (the report, an NFL game: "its clock couldn't be read — stopped asking for this game — asked 31, answered 31 … in a break 30")
//      Kalshi's status word read however it is written ("In Progress", "IN_PROGRESS", "STATUS_IN_PROGRESS", "Q2", "2nd_quarter") and
//      its clock inside other words ("Q2 12:34"); a status word it doesn't know on an answer its widget calls live, with a clock and a
//      period it reads, is play on; what it couldn't read is said in the panel's own words (never Kalshi's) on the 🔧 line.
//   §2 (the report: "ncaam MRST @ IONA: 1st Half Total (own line): Over 47.5 — simulated 56.6%, the tracker 65.6%") — in-game the combos
//      split what is left of a part by time, as the tracker prices it: the leg stands.
//   §3 (the user: "panel is doing well with soccer , i really need to start trying other sports , its cause all other sports is later in
//      the day maybe learner can prioritze low learning data sports") — the day's learning reads planned by sport, the least learnt first.
//   §4 (the user: "At the top show a list of games of ongoing games i read already , it would also have current reading games and result
//      games , in there would have a search engine too by team abbr") — the index, the sections, the search, the bar, browsing a game while
//      Real's page stays put, a background reading with Claude never read twice, no request of its own.
//   node tests/v149_unit.js
// (learning mode's day is this computer's: run at local noon, as v137_unit does)
{ const h = new Date().getUTCHours(), off = 12 - h; process.env.TZ = off === 0 ? 'Etc/GMT' : `Etc/GMT${off > 0 ? '-' : '+'}${Math.abs(off)}`; }
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));

(async () => {
  // ============ 1. Kalshi's live data in football: the status and the clock however written; what it couldn't read ============
  {
    const realNow = Date.now; let NOW = Date.UTC(2026, 11, 6, 19, 0, 0); Date.now = () => NOW;
    const KHOST = 'api.elections.kalshi.com', ID = 'f1c70000-0000-4000-8000-000000000301', START = new Date(NOW - 3600e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const NAMES = ['extTick', 'extState', 'extObs', 'cur', 'view', 'settings', 'diag', 'kalshiReport', 'kalshiSecs', 'KALSHI_UNREAD'];
    const LIST = [{ id: ID, type: 'football_game', title: 'Harborview Gulls at Pinecrest Rams', start_date: START, details: { league: 'NFL' } }];
    const live = d => ({ live_data: { type: 'football_game', milestone_id: ID, details: { status: 'inprogress', widget_status: 'live', provider: 'txodds', live_data_delayed: false, last_event_is_timeout: false, last_event_created_ts: Math.floor(NOW / 1000) - 20, last_updated_ts: Math.floor(NOW / 1000) - 1, ...d } } });
    const gmOf = next => { const fn = req => { const ok = (st, b) => req.onload({ status: st, responseHeaders: '', responseText: JSON.stringify(b), finalUrl: req.url }); if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; } fn.n++; if (/\/milestones\?/.test(req.url)) ok(200, { cursor: '', milestones: /competition=NFL/.test(req.url) ? LIST : [] }); else ok(200, live(next())); return { abort() {} }; }; fn.n = 0; return fn; };
    const NFL_NAMES = { a: ['HBR', 'Gulls', 'Harborview', 'Harborview Gulls'], h: ['PNC', 'Rams', 'Pinecrest', 'Pinecrest Rams'] };
    const game = () => ({ id: 901, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 12, awayTeamScore: 10, homeTeamScore: 7, dateTime: START, awayTeam: { key: 'HBR', name: 'Gulls' }, homeTeam: { key: 'PNC', name: 'Rams' } });
    const run = (patch, secs = 80) => {
      let left = 492; const gm = gmOf(() => { left -= 2; return patch(left); }), S = load(NAMES, { settings: { kalshiClock: true } }, { gm });
      const g = game(); Object.assign(S.cur, { key: 'nfl:901', sport: 'nfl', watch: { id: 901, sport: 'nfl' }, gameId: 901, game: g, gameAt: NOW, data: { sport: 'nfl', label: 'game', names: NFL_NAMES } }); S.view.open = true;
      for (let i = 0; i < secs; i++) { S.extTick(NOW, () => true); NOW += 1000; }
      const st = S.extState.get('nfl:901').srcs.kalshi;
      return { S, st, taken: (S.extObs.kalshi || []).filter(x => x.key === 'nfl:901').length, rep: S.kalshiReport().join('\n'), log: JSON.stringify(S.diag.items), gm };
    };
    const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const S0 = load(NAMES, {});
    check('Kalshi\'s clock inside other words: "Q2 12:34" 754, "12:34 - 2nd" 754, "7:13" 433, "00:37.50" 37.5 — never an hour\'s "1:12:34", "9:75", "12", "halftime"',
      S0.kalshiSecs('Q2 12:34') === 754 && S0.kalshiSecs('12:34 - 2nd') === 754 && S0.kalshiSecs('7:13') === 433 && S0.kalshiSecs('00:37.50') === 37.5 && ['1:12:34', '9:75', '12', 'halftime', '', null].every(x => S0.kalshiSecs(x) === null), ['Q2 12:34', '1:12:34'].map(S0.kalshiSecs));
    for (const w of ['In Progress', 'IN_PROGRESS', 'STATUS_IN_PROGRESS', 'Q2', '2nd_quarter', 'in-play']) {
      const R = run(left => ({ status: w, period: 2, period_type: 'quarter', period_remaining_time: mm(left), away_points: 10, home_points: 7 }), 30);
      check(`status "${w}" is play on: its clock taken, the game never let go`, R.st.phase === 'poll' && R.taken >= 3 && !R.st.ur, [R.st.phase, R.taken, R.st.ur]);
    }
    { const R = run(left => ({ status: 'Q2 ', period: 2, period_type: 'quarter', period_remaining_time: `Q2 ${mm(left)}`, away_points: 10, home_points: 7 }), 30);
      check('…its clock written inside other words ("Q2 8:10") taken too', R.st.phase === 'poll' && R.taken >= 3, [R.st.phase, R.taken]); }
    { const R = run(left => ({ status: 'mid_drive', period: 2, period_type: 'quarter', period_remaining_time: mm(left), away_points: 10, home_points: 7 }), 30);
      check('a status word it doesn\'t know, on an answer Kalshi\'s widget calls live, with a clock and a period it reads: play on — taken', R.st.phase === 'poll' && R.taken >= 3, [R.st.phase, R.taken]); }
    { const R = run(left => ({ status: 'mid_drive', widget_status: '', period: 2, period_type: 'quarter', period_remaining_time: mm(left), away_points: 10, home_points: 7 }), 320);
      check('…without the widget\'s word: let go after 50 (30 before 1.66 (c)), the 🔧 line saying what it couldn\'t read in the panel\'s own words — "a status word it doesn\'t know ×50"', R.st.phase === 'none' && /couldn't read: a status word it doesn't know ×50/.test(R.rep), R.rep);
      check('…never Kalshi\'s own word, clock or score in the report or the problem log', !/mid_drive|\b7:\d\d\b|\b8:(0\d|10)\b|txodds|f1c7/.test(R.rep + R.log), R.rep); }
    { const R = run(() => ({ status: 'inprogress', period: 2, period_type: 'quarter', period_remaining_time: '', away_points: 10, home_points: 7 }), 320);
      check('in play with no time at all: "in play with no time ×50"', R.st.phase === 'none' && /couldn't read: in play with no time ×50/.test(R.rep), R.rep); }
    { const R = run(() => ({ status: 'inprogress', period: 2, period_type: 'quarter', period_remaining_time: '8 min 10 sec', away_points: 10, home_points: 7 }), 320);
      check('in play with a time it can\'t read: "in play with a time it can\'t read ×50" (the time itself never shown)', R.st.phase === 'none' && /couldn't read: in play with a time it can't read ×50/.test(R.rep) && !/8 min/.test(R.rep + R.log), R.rep); }
    { const R = run(left => ({ status: 'inprogress', period: 2, period_type: 'drive', period_remaining_time: mm(left), away_points: 10, home_points: 7 }), 320);
      check('a period it can\'t map: "a period it can\'t map ×50"', R.st.phase === 'none' && /couldn't read: a period it can't map ×50/.test(R.rep), R.rep); }
    { const R = run(left => ({ status: 'halftime', period: 2, period_type: 'quarter', period_remaining_time: '0:00', away_points: 10, home_points: 7 }), 220);
      check('a break word (halftime) is never counted as unread: asked on, nothing on the line', R.st.phase === 'poll' && !R.st.ur, [R.st.phase, R.st.ur]); }
    Date.now = realNow;
  }

  // ============ 2. the report's ncaam 1st-half total: in-game, the combos split a part's rest by time, as the tracker does ============
  {
    const T = 60, WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'diag', 'sgpSim', 'sgpVar'];
    const mk = () => load(WANT, { settings: { minConf: T, learn: true } });
    const { moment, build } = require('./_sgp_fx')(mk(), T);
    const tp = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a' });
    for (const [h1a, h1h] of [[25, 24], [24, 23], [26.5, 25.5]]) {
      const f = { sport: 'ncaam', A: 'MRST', H: 'IONA', names: { a: ['MRST', 'Merrimack'], h: ['IONA', 'Iona', 'Gaels'] }, ppts: { away: 65, home: 63 }, parts: [{ period: 'H1', away: h1a, home: h1h }, { period: 'H2', away: 35.3, home: 32.7 }], team_stats: [],
        team_picks: [tp('1st Half Total', 'Over 47.5', 'game', 62), tp('Total Points', 'Over 112.5', 'game', 62)], props: [], proj: [] };
      const X = mk(), m = moment(f, null, { game: () => ({ game: { id: 7, sport: 'ncaam', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 12, timeRemainingSeconds: 48, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'MRST' }, homeTeam: { key: 'IONA' }, seasonType: 'regular', awayTeamScore: 7, homeTeamScore: 5 }, per: [{ label: '1st', sequence: 1, awayTeamScore: 7, homeTeamScore: 5 }] }) });
      m.pred.period_points = f.parts;
      const b = build(X, m), notes = Object.values(X.diag.items).filter(x => /disagreed/.test(x.kind)), w = b.out.prep && b.out.prep.parts && b.out.prep.parts.w;
      check(`MRST @ IONA at 7-5, 12:48 of the 1st half, its 1st-half row ${h1a + h1h}: no leg set aside ("A combo leg's numbers disagreed with the tracker")`, !notes.length && b.out.drop.guard === 0, notes.map(x => x.detail));
      check('…the rest split by time, as the tracker prices every part in-game (each side the same shares)', !!w && JSON.stringify(w.a) === JSON.stringify(w.h) && JSON.stringify(w.a) === JSON.stringify(b.out.prep.parts.s), w);
    }
  }

  // ============ 3. learning mode: the day's reads by sport, the least learnt first ============
  {
    const S = load(['learnPlan', 'LEARN_READ_W'], {});
    const sp = (sport, graded, rem, done = 0) => ({ sport, graded, done, starts: rem, rem });
    const at = h => Date.UTC(2026, 11, 6, h);
    const p1 = S.learnPlan([sp('soccer', 200, [at(9), at(11), at(13)]), sp('nba', 30, [at(19), at(20), at(22)]), sp('nhl', 12, [at(19)]), sp('ncaam', 5, [at(18), at(20)])], 3);
    check('the plan: 3 reads to the sports it knows least — college basketball (5 graded) twice, the NHL (12) once; soccer (200) none', JSON.stringify(p1) === JSON.stringify({ ncaam: 2, nhl: 1 }), p1);
    const p2 = S.learnPlan([sp('soccer', 200, [at(9), at(11)]), sp('nba', 30, [at(19)]), sp('nhl', 12, [])], 3);
    check('…a sport with no game left today gets none; one game left, one read at most; then the next in need — soccer only once the others have none', JSON.stringify(p2) === JSON.stringify({ nba: 1, soccer: 2 }), p2);
    const p3 = S.learnPlan([sp('nba', 10, [at(19), at(20)], 1), sp('nhl', 25, [at(19), at(20)])], 2);
    check(`…a read already made today counts as ${S.LEARN_READ_W} graded games: NBA (10 + 20) after the NHL (25), then the NBA`, JSON.stringify(p3) === JSON.stringify({ nhl: 1, nba: 1 }), p3);
    const p4 = S.learnPlan([sp('nba', 5, [at(21)]), sp('nhl', 5, [at(19)])], 1);
    check('…a tie goes to the sooner game', JSON.stringify(p4) === JSON.stringify({ nhl: 1 }), p4);
    // end to end: the morning's soccer matches are left for the evening's NBA game (soccer learnt, the NBA not)
    const nowMs = Date.now(), atm = m => Math.round((nowMs + m * 60000) / 60000) * 60000;
    const mkG = (sport, id, start, o = {}) => ({ id, sport, season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(), awayTeamId: id * 2, homeTeamId: id * 2 + 1,
      awayTeam: { id: id * 2, key: 'A' + id, name: 'Away' + id }, homeTeam: { id: id * 2 + 1, key: 'H' + id, name: 'Home' + id }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, ...o });
    const tab = async (lists, extra = {}, per = 1) => {
      const st = { settings: { minConf: 60, learn: true, learnAuto: true, learnPerDay: per, auto: true, apiKey: 'sk-ant-test', dailyBudget: 50, model: 'claude-sonnet-5-5' }, 'learn:soccer': { games: 220, calibV: 2 }, 'learn:nba': { games: 3, calibV: 2 }, ...extra };
      const fetched = [], methods = new Set();
      const f = async (url, init = {}) => { const p = new URL(url).pathname; fetched.push(p); methods.add(init.method || 'GET'); const m = /^\/home\/([a-z]+)\/day\/next$/.exec(p); return { status: 200, ok: true, headers: { get: () => null }, json: async () => ({ content: { games: m ? (lists[m[1]] || []).filter(g => !new URL(url).searchParams.get('day') || !g.day || g.day === new URL(url).searchParams.get('day')) : [] } }) /* (each game on its own day's list, as Real lists it: after 9 PM ET the panel asks tomorrow's too) */ }; };
      const S2 = load(['bgNextLearn', '~bgLearnPlan', 'wrappedFetch', 'learnModeHtml', 'settings', 'bgLearnNow'], st, { fetch: f, win: XHR, setTimeout: quick });
      await S2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      fetched.length = 0; methods.clear();
      return { S: S2, st, fetched, methods };
    };
    const lists = { soccer: [mkG('soccer', 11, atm(30)), mkG('soccer', 12, atm(60))], nba: [mkG('nba', 21, atm(360))] };
    const A = await tab(lists);
    const j = await A.S.bgNextLearn(), lm = strip(A.S.learnModeHtml());
    check('learning mode at midday: the soccer match 30 minutes off is left (soccer 220 graded) — the day\'s reads go to the NBA game tonight (3 graded)', j === null && JSON.stringify(A.S.bgLearnPlan.sp) === '["nba"]', { j, plan: A.S.bgLearnPlan });
    check('…📈 says so: "today for NBA (the sports it knows least first): the next one from about …"', /today for NBA \(the sports it knows least first\): the next one from about/.test(lm), lm.slice(0, 300));
    check('…every team sport\'s day list asked (not only the ones read so far — a sport with nothing graded comes first), GET only, never tennis\'s', ['nba', 'nhl', 'nfl', 'ncaam', 'ncaaf', 'soccer', 'ncaaw', 'wnba', 'mlb', 'ncaabb'].every(s => A.fetched.some(p => p === `/home/${s}/day/next`)) && !A.fetched.some(p => /tennis/.test(p)) && [...A.methods].every(m => m === 'GET'), A.fetched);
    const A2 = await tab(lists, {}, 2), j1 = await A2.S.bgNextLearn();
    check('…two reads a day with one NBA game: the NBA game keeps its read, and the other goes to soccer now (no other sport can take it)', j1 && j1.sport === 'soccer' && JSON.stringify(A2.S.bgLearnPlan.sp) === '["nba","soccer"]', [j1, A2.S.bgLearnPlan]);
    const B = await tab({ ...lists, nba: [mkG('nba', 21, atm(40))] });
    const j2 = await B.S.bgNextLearn();
    check('…the NBA game once it is 40 minutes off: taken', j2 && j2.key === 'nba:21' && j2.src === 'learn', j2);
    const C = await tab({ soccer: lists.soccer });
    const j3 = await C.S.bgNextLearn();
    check('…a day with soccer alone: soccer is read (a sport learnt a lot still gets the reads no other sport can take)', j3 && j3.sport === 'soccer', j3);
    const D = await tab({ ...lists, nba: [mkG('nba', 21, atm(40))] }, { bgLearn: { day: new Date().toLocaleDateString('en-CA'), n: 1, t: 1, total: 1, sp: { nba: 1 } }, 'learn:nhl': { games: 0, calibV: 2 } }, 2);
    const j4 = await D.S.bgNextLearn();
    check('…a read made today counts by sport (bgLearn.sp): NBA (3 + 20) still before soccer (220)', j4 && j4.key === 'nba:21', [j4, D.S.bgLearnPlan]);
  }

  // ============ 4. the games list ============
  {
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 40, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); el.writes = (el.writes || 0) + 1; },
      addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
    let root0 = null;
    const loc = { pathname: '/AbCdEfGh12' };
    const doc = () => { root0 = mkEl(); return { title: '', createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => true, appendChild() {} } }; };
    const names = (a, h, an, hn) => ({ a: [a, an], h: [h, hn] });
    const now = Date.now(), H = 3600e3;
    const rec = (sport, id, a, h, an, hn, start, o = {}) => ({ at: start - 2 * H, ver: 'test', kind: 'pre', sport, label: `${a} @ ${h}`, names: names(a, h, an, hn), start: new Date(start).toISOString(), bar: 60, live: null,
      pred: { winner: { team: a, win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [] }, ...o });
    const store = () => ({
      settings: { minConf: 60, auto: true, learn: true, open: true, pinned: true },
      paths: { '/AbCdEfGh12': { id: 501, sport: 'nba' }, '/ZzYyXxWw34': { id: 503, sport: 'nhl' } },
      'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', 'Celtics', 'Mavericks', now - 1 * H),
      'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', 'Lakers', 'Nuggets', now + 3 * H),
      'pred:nhl:503': rec('nhl', 503, 'TOR', 'BOS', 'Maple Leafs', 'Bruins', now - 26 * H, { graded: { wins: 7, losses: 2, shown: { wins: 5, losses: 1 }, final: { away: 3, home: 2 } } }),
      'pred:soccer:504': rec('soccer', 504, 'FUL', 'TOT', 'Fulham', 'Tottenham', now - 5 * 24 * H, { graded: { wins: 4, losses: 4, final: { away: 1, home: 1 } } }),
      'pred:nba:505': rec('nba', 505, 'NYK', 'MIA', 'Knicks', 'Heat', now - 30 * 24 * H),
    });
    let loop = null, fetches = 0;
    const NAMES = ['glRows', 'glEntry', 'glUpdate', 'glSeed', 'glRead', 'glHeadHtml', 'glRowHtml', 'glDraw', 'glAct', 'glInput', 'browseTo', 'savePred', 'gradeNews', 'cur', 'view', 'BGQ', 'mount', 'render', 'onClick', '~ui', '~browse', 'run', 'activate', 'GL_KEY'];
    const st = store();
    const S = load(NAMES, st, { doc: doc(), location: loc, fetch: async () => { fetches++; throw new Error('no-headers'); }, setTimeout: quick, setInterval: (fn, ms) => { if (ms === 240) loop = fn; return 0; } });
    S.glSeed(); await new Promise(r => setTimeout(r, 120));
    const ix = st.gamesIdx;
    check('seeded once from the saved readings: the last 10 days (BOS @ DAL, LAL @ DEN, TOR @ BOS, FUL @ TOT) — never NYK @ MIA (30 days ago)', !!ix && ix.seeded === 1 && ['nba:501', 'nba:502', 'nhl:503', 'soccer:504'].every(k => ix.g[k]) && !ix.g['nba:505'], ix && Object.keys(ix.g));
    check('…each game\'s entry: its label, both sides\' names, the start, the newest reading\'s winner and chance, the final and each reading\'s record', ix.g['nhl:503'].l === 'TOR @ BOS' && ix.g['nhl:503'].a.includes('Maple Leafs') && JSON.stringify(ix.g['nhl:503'].f) === '[3,2]' && JSON.stringify(ix.g['nhl:503'].rec.pre) === '[5,1,"g"]' && ix.g['nba:502'].w === 'LAL' && ix.g['nba:502'].wp === 64, ix.g['nhl:503']);
    // the sections
    const rows = S.glRows('');
    const secOf = k => rows.find(r => r.k === k)?.sec;
    check('sections: BOS @ DAL live (started an hour ago, no final), LAL @ DEN up next, TOR @ BOS a result; FUL @ TOT (5 days ago) only when searched',
      secOf('nba:501') === 'live' && secOf('nba:502') === 'next' && secOf('nhl:503') === 'done' && !secOf('soccer:504') && rows.map(r => r.sec).join() === 'live,next,done', rows.map(r => [r.k, r.sec]));
    check('…searched: FUL @ TOT found by its key, its name, its sport', S.glRows('ful')[0]?.k === 'soccer:504' && S.glRows('totten')[0]?.k === 'soccer:504' && S.glRows('soccer').length === 1, S.glRows('ful').map(r => r.k));
    check('…by a team\'s key or name, two words narrowing it: "bos" → BOS @ DAL and TOR @ BOS, "bos tor" → TOR @ BOS, "celt" → BOS @ DAL, "nba lal" → LAL @ DEN, "zzz" → none',
      S.glRows('bos').map(r => r.k).sort().join() === 'nba:501,nhl:503' && S.glRows('bos tor').map(r => r.k).join() === 'nhl:503' && S.glRows('celt').map(r => r.k).join() === 'nba:501' && S.glRows('nba lal').map(r => r.k).join() === 'nba:502' && !S.glRows('zzz').length);
    // a reading under way, from this tab's background reader
    S.BGQ.run = { key: 'nba:777', sport: 'nba', id: 777, label: 'PHX @ SAC', src: 'learn', claude: false, ctl: new AbortController() };
    const r2 = S.glRows('');
    check('a game being read now (this tab\'s background reader): first, under Reading now, by its label — a game with no reading saved yet', r2[0].k === 'nba:777' && r2[0].sec === 'reading' && /PHX @ SAC/.test(strip(S.glRowHtml(r2[0]))) && /in the background/.test(strip(S.glRowHtml(r2[0]))), r2.map(r => [r.k, r.sec]));
    S.BGQ.run = null;
    const html = rows.map(S.glRowHtml).join(''), txt = strip(html);
    check('rows: the sport, the game, where it is (on now / its start / final 3-2 · 5-1), the newest reading\'s winner and its chance — plain numbers, no NaN',
      /NBA BOS @ DAL on now BOS 64%/.test(txt) && /NBA LAL @ DEN \d+:\d\d\s?[AP]M LAL 64%/.test(txt) && /NHL TOR @ BOS final 3-2 · 5-1/.test(txt) && !odd(html), txt);
    // the bar
    S.cur.key = 'nba:501';
    const head = strip(S.glHeadHtml(rows));
    check('the menu\'s last row (1.83.8: the games are Game\'s own menu, a bar under the head until then): all the games, ‹ game 1 of 3 › for the game on screen', /^All games ▾ ‹ game 1 of 3 ›$/.test(head) /* (1.70.7 F27: the pager says "game 1 of 3") */, head);
    // the list drawn in the panel: hidden with no game read, shown with them; its field drawn once
    S.mount(); S.view.open = true; S.render();
    const m0 = S.ui.gl.style.display; S.view.gm = true; S.glDraw(); const top = S.ui.gll.innerHTML;
    check('shut at first; open: what is on, to come and today\'s results — six rows at most, no headings', m0 === 'none' && S.ui.gl.style.display === '' && /All games/.test(S.ui.glh.innerHTML) && /data-act="glGo" data-k="nba:502"/.test(top) && !/class="gsh"/.test(top), [m0, S.ui.gl.style.display, top.slice(0, 300)]);
    S.onClick({ target: { closest: () => ({ dataset: { act: 'glTog' } }) } });
    check('…all the games: the sections and their rows', S.ui.gl.style.display === '' && /Live/.test(S.ui.gll.innerHTML) && /Up next/.test(S.ui.gll.innerHTML) && /Results/.test(S.ui.gll.innerHTML) && /data-act="glGo" data-k="nba:502"/.test(S.ui.gll.innerHTML), S.ui.gll.innerHTML.slice(0, 300));
    const w0 = S.ui.glb.writes || 0, w1 = S.ui.gll.writes || 0;
    S.render(); S.render();
    check('…re-drawn only when something changed, and never its search field (a re-draw leaves what you type alone)', (S.ui.glb.writes || 0) === w0 && (S.ui.gll.writes || 0) === w1, [w0, S.ui.glb.writes, w1, S.ui.gll.writes]);
    S.glInput('tor'); await new Promise(r => setTimeout(r, 30));
    check('…typing "tor" narrows the list to TOR @ BOS', /nhl:503/.test(S.ui.gll.innerHTML) && !/nba:502/.test(S.ui.gll.innerHTML), S.ui.gll.innerHTML.slice(0, 200));
    S.glInput(''); await new Promise(r => setTimeout(r, 30));
    // browsing: the page is BOS @ DAL's; the list shows LAL @ DEN while Real's page stays put
    S.cur.key = null; loc.pathname = '/AbCdEfGh12'; loop();
    check('the page\'s own game: BOS @ DAL', S.cur.key === 'nba:501', S.cur.key);
    S.browseTo('nba:502'); loop(); loop();
    check('a game tapped in the list (LAL @ DEN) is shown — and held while Real\'s page stays at its address (the page\'s game never takes it back)', S.cur.key === 'nba:502' && S.browse && S.browse.key === 'nba:502' && S.browse.from === 'nba:501', [S.cur.key, S.browse]);
    S.glAct('glNext', { dataset: {} }); loop();
    check('› takes the next game in the list (TOR @ BOS), still held', S.cur.key === 'nhl:503' && S.browse.key === 'nhl:503', S.cur.key);
    S.glAct('glPrev', { dataset: {} }); S.glAct('glPrev', { dataset: {} }); loop();
    check('‹ twice: back to BOS @ DAL — the page\'s own game: the panel follows the page again (nothing held)', S.cur.key === 'nba:501' && S.browse === null, [S.cur.key, S.browse]);
    S.browseTo('nba:502'); loop();
    loc.pathname = '/ZzYyXxWw34'; loop();
    check('Real\'s page moving to another game (TOR @ BOS) ends it: the panel follows the page', S.cur.key === 'nhl:503' && S.browse === null, [S.cur.key, S.browse]);
    loc.pathname = '/'; loop(); S.browseTo('nba:502'); loop(); loop();
    check('off a game page (pinned): a game from the list is shown and held there too', S.cur.key === 'nba:502' && S.browse && S.browse.path === '/', [S.cur.key, S.browse]);
    loc.pathname = '/games'; loop();
    check('…until Real\'s page moves', S.browse === null, S.browse);
    // a background reading of a game with Claude already: opened from the list it finishes, never read twice; opened from Real's page as before
    S.BGQ.run = { key: 'nba:502', sport: 'nba', id: 502, label: 'LAL @ DEN', src: 'learn', claude: true, step: 'Claude is reading the game (no odds)', ctl: new AbortController() };
    const ctl1 = S.BGQ.run.ctl; S.browseTo('nba:502');
    check('this tab\'s background reading of a game, already with Claude: opened from the list it is let finish (not stopped)', !ctl1.signal.aborted, ctl1.signal.aborted);
    S.BGQ.run = { key: 'nba:501', sport: 'nba', id: 501, label: 'BOS @ DAL', src: 'learn', claude: true, ctl: new AbortController() };
    const ctl2 = S.BGQ.run.ctl; S.browse = null; S.cur.key = null; loc.pathname = '/AbCdEfGh12'; loop();
    check('…opened from Real\'s page, the panel reads it as before (1.28: the game on screen wins)', ctl2.signal.aborted, ctl2.signal.aborted);
    S.BGQ.run = null;
    // the index follows a saved reading and a game's results
    S.savePred('pred:nba:502', rec('nba', 502, 'LAL', 'DEN', 'Lakers', 'Nuggets', now + 3 * H, { at: now, pred: { winner: { team: 'DEN', win_probability: 58 }, projected_points: { away: 109, home: 113 }, team_picks: [], player_props: [] } }));
    check('a reading saved: its game\'s entry follows (DEN 58%, the projected score)', st.gamesIdx.g['nba:502'].w === 'DEN' && st.gamesIdx.g['nba:502'].wp === 58 && JSON.stringify(st.gamesIdx.g['nba:502'].pp) === '[109,113]', st.gamesIdx.g['nba:502']);
    st['pred:nba:501'] = { ...st['pred:nba:501'], settled: { shown: { w: 3, l: 1 }, final: { away: 118, home: 110 } } };
    S.gradeNews('nba', 501, 'settled');
    check('a game settled (the results notice\'s gradeNews): its final and its record by the box', JSON.stringify(st.gamesIdx.g['nba:501'].f) === '[118,110]' && JSON.stringify(st.gamesIdx.g['nba:501'].rec.pre) === '[3,1,"s"]', st.gamesIdx.g['nba:501']);
    check('…it moves to Results: "final 118-110 · 3-1 by the box"', S.glRows('').find(r => r.k === 'nba:501')?.sec === 'done' && /final 118-110 · 3-1 by the box/.test(strip(S.glRowHtml(S.glRows('').find(r => r.k === 'nba:501')))));
    check('nothing asked of Real by the list (its rows, its search, its bar)', (() => { const f0 = fetches; S.glRows(''); S.glRows('bos'); S.glDraw(); return fetches === f0; })());
  }
  // an index Tampermonkey couldn't read is never written over
  {
    const writes = [];
    const raw = { settings: { minConf: 60 } };
    const st = new Proxy(raw, { get(t, k) { if (k === 'gamesIdx') throw new Error('storage'); return t[k]; }, set(t, k, v) { writes.push(k); t[k] = v; return true; }, has: (t, k) => k in t || k === 'gamesIdx', ownKeys: t => [...Reflect.ownKeys(t), 'gamesIdx'], getOwnPropertyDescriptor: (t, k) => (k === 'gamesIdx' ? { configurable: true, enumerable: true, value: null } : Reflect.getOwnPropertyDescriptor(t, k)) });
    const S = load(['glUpdate', 'glRead'], st);
    S.glUpdate('nba', 1, { pre: { at: 1, label: 'A @ B', start: new Date().toISOString(), pred: {} } });
    check('an index Tampermonkey couldn\'t read is never written over (glRead null, no write)', S.glRead() === null && !writes.includes('gamesIdx'), writes);
  }

  // ============ 6. the review ============
  {
    // (a) a break's word anywhere in Kalshi's status, its widget still saying live: a break (6 s), never a sighting, never counted unread
    const realNow = Date.now; let NOW = Date.UTC(2026, 11, 6, 19, 0, 0); Date.now = () => NOW;
    const KHOST = 'api.elections.kalshi.com', ID = 'f1c70000-0000-4000-8000-000000000301', START = new Date(NOW - 3600e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const run = (sport, ktype, ptype, status, clock, period) => {
      const lg = { nfl: 'NFL', nhl: 'NHL', nba: 'NBA', ncaam: 'NCAAMB' }[sport], times = [];
      const LIST = [{ id: ID, type: ktype, title: 'Harborview Gulls at Pinecrest Rams', start_date: START, details: { league: lg } }];
      const live = () => ({ live_data: { type: ktype, milestone_id: ID, details: { status, widget_status: 'live', provider: 'txodds', live_data_delayed: false, last_event_is_timeout: false, last_event_created_ts: Math.floor(NOW / 1000) - 200, last_updated_ts: Math.floor(NOW / 1000) - 1, period, period_type: ptype, period_remaining_time: clock, away_points: 10, home_points: 7 } } });
      const gm = req => { const ok = (st, b) => req.onload({ status: st, responseHeaders: '', responseText: JSON.stringify(b), finalUrl: req.url }); if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; } if (/\/milestones\?/.test(req.url)) ok(200, { cursor: '', milestones: LIST }); else { times.push(NOW); ok(200, live()); } return { abort() {} }; };
      const S = load(['extTick', 'extState', 'extObs', 'cur', 'view'], { settings: { kalshiClock: true } }, { gm });
      const g = { id: 901, sport, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 12, awayTeamScore: 10, homeTeamScore: 7, dateTime: START, awayTeam: { key: 'HBR', name: 'Gulls' }, homeTeam: { key: 'PNC', name: 'Rams' } };
      Object.assign(S.cur, { key: `${sport}:901`, sport, watch: { id: 901, sport }, gameId: 901, game: g, gameAt: NOW, data: { sport, label: 'game', names: { a: ['HBR', 'Gulls', 'Harborview', 'Harborview Gulls'], h: ['PNC', 'Rams', 'Pinecrest', 'Pinecrest Rams'] } } }); S.view.open = true;
      for (let i = 0; i < 200; i++) { S.extTick(NOW, () => true); NOW += 600; } // (1.66: the tick every 600 ms)
      const st = S.extState.get(`${sport}:901`).srcs.kalshi, gaps = times.slice(1).map((x, i) => (x - times[i]) / 1000);
      return { gap: gaps[gaps.length - 1], brk: st.brk, ur: st.ur || null, taken: (S.extObs.kalshi || []).filter(x => x.key === `${sport}:901`).length };
    };
    for (const c of [['nfl', 'football_game', 'quarter', 'TV Timeout', '8:10', 2], ['nfl', 'football_game', 'quarter', 'Official Review', '8:10', 2], ['nfl', 'football_game', 'quarter', 'Two-Minute Warning', '2:00', 2],
      ['nfl', 'football_game', 'quarter', 'review_pending', '8:10', 2], ['nhl', 'hockey_match', 'period', '2nd Intermission', '20:00', 3], ['nba', 'basketball_game', 'quarter', 'Team Timeout', '8:10', 2], ['ncaam', 'basketball_game', 'half', 'Media Timeout', '8:10', 2]]) {
      const r = run(...c);
      check(`review: ${c[0]} "${c[3]}" with the widget live — a break: asked 3.6 s apart (6 s before 1.66), no sighting, nothing counted unread`, r.gap === 3.6 && r.brk > 0 && r.taken === 0 && !r.ur, r);
    }
    const ctl = run('nfl', 'football_game', 'quarter', 'In Progress', '8:10', 2);
    check('review: …while "In Progress" is still play (1.2 s — 2 s before 1.66 —, a sighting)', ctl.gap === 1.2 && ctl.taken > 0, ctl);
    Date.now = realNow;
  }
  {
    // (b) learning mode: a sport's mark never past the games it can still read — NHL (no graded game) has one at 45 minutes, its evening
    //     games read already; soccer (220 graded) a match at 60 minutes: the day's one read is the NHL's, and 📈 never "none left"
    const nowMs = Date.now(), atm = m => Math.round((nowMs + m * 60000) / 60000) * 60000;
    const mkG = (sport, id, start) => ({ id, sport, season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(), awayTeamId: id * 2, homeTeamId: id * 2 + 1,
      awayTeam: { id: id * 2, key: 'A' + id, name: 'Away' + id }, homeTeam: { id: id * 2 + 1, key: 'H' + id, name: 'Home' + id }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
    const tab = async (lists, extra, per) => {
      const st = { settings: { minConf: 60, learn: true, learnAuto: true, learnPerDay: per, auto: true, apiKey: 'sk-ant-test', dailyBudget: 50, model: 'claude-sonnet-5-5' }, ...extra }, fetched = [];
      const f = async url => { const p = new URL(url).pathname; fetched.push(p); const m = /^\/home\/([a-z]+)\/day\/next$/.exec(p); return { status: 200, ok: true, headers: { get: () => null }, json: async () => ({ content: { games: m ? (lists[m[1]] || []).filter(g => !new URL(url).searchParams.get('day') || !g.day || g.day === new URL(url).searchParams.get('day')) : [] } }) /* (each game on its own day's list, as Real lists it: after 9 PM ET the panel asks tomorrow's too) */ }; };
      const S = load(['bgNextLearn', '~bgLearnPlan', 'wrappedFetch', 'learnModeHtml'], st, { fetch: f, win: XHR, setTimeout: quick });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      fetched.length = 0; return { S, fetched };
    };
    const B = await tab({ nhl: [mkG('nhl', 30, atm(45)), mkG('nhl', 31, atm(420)), mkG('nhl', 32, atm(420)), mkG('nhl', 33, atm(450))], soccer: [mkG('soccer', 11, atm(60))] },
      { 'learn:soccer': { games: 220, calibV: 2 }, 'pred:nhl:31': { at: 1, sport: 'nhl' }, 'pred:nhl:32': { at: 1, sport: 'nhl' }, 'pred:nhl:33': { at: 1, sport: 'nhl' } }, 1);
    const j = await B.S.bgNextLearn(), t = strip(B.S.learnModeHtml());
    check('review: the NHL\'s only game left to read is read (its evening games read already) — never soccer, the sport it knows best', j && j.key === 'nhl:30', j && j.key);
    check('review: …and 📈 never says "none left to read today" then', !/none left/.test(t) && /NHL/.test(t), t.slice(0, 200));
    // (c) the day lists: a sport you never read is asked less often — kept 2 hours, one with no game still to come for the day
    const tz0 = process.env.TZ; process.env.TZ = 'America/New_York'; // (this block in Eastern time: Real's day lists turn at 9 PM ET — a 10 AM local that is evening in New York asked tomorrow's lists inside its 2 h 10)
    const realNow = Date.now, noon = new Date(nowMs); noon.setHours(10, 0, 0, 0); let NOW = +noon; Date.now = () => NOW; // (pinned to the morning: 2 h 10 of it never crosses midnight — run near midnight, a new day asked every list again)
    const atN = m => Math.round((+noon + m * 60000) / 60000) * 60000;
    const C = await tab({ soccer: [mkG('soccer', 11, atN(300))], nba: [mkG('nba', 21, atN(420))] }, { 'learn:soccer': { games: 50, calibV: 2 }, 'pred:soccer:900': { at: 1, sport: 'soccer' } }, 2);
    const asked = () => C.fetched.filter(p => /day\/next/.test(p)).map(p => p.split('/')[2]);
    await C.S.bgNextLearn(); const first = asked(); C.fetched.length = 0;
    NOW += 30 * 60000; await C.S.bgNextLearn(); const later = asked(); C.fetched.length = 0;
    NOW += 100 * 60000; await C.S.bgNextLearn(); const after2h = asked();
    Date.now = realNow; process.env.TZ = tz0;
    check('review: a soccer-only user — every sport\'s day list once at first', first.length >= 9 && first.includes('soccer') && first.includes('nba'), first);
    check('review: …30 minutes on only soccer\'s (your own sport, every 20 minutes as before) — the others kept', later.join() === 'soccer', later);
    check('review: …2 hours on the NBA\'s again (a game still to come), never the empty off-season lists', after2h.includes('nba') && after2h.includes('soccer') && !after2h.includes('wnba') && !after2h.includes('mlb'), after2h);
  }

  {
    // (d) the games list, after the review: a game this tab's background reader has — gathering or with Claude — waited for from the
    //     list, never stopped; Predict only while it gathers; the moment to Hold a game just opened starts no automatic reading;
    //     the search composed on a phone's keyboard; each store read once a draw
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, offsetHeight: 40, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
      addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
    let root0 = null; const doc = { title: '', createElement: () => ({ attachShadow: () => (root0 = mkEl()), remove() {} }), documentElement: { contains: () => true, appendChild() {} } };
    const now = Date.now(), H = 3600e3, tick = ms => new Promise(r => setTimeout(r, ms));
    const rec = (a, h, start, o = {}) => ({ at: start - 2 * H, kind: 'pre', sport: 'nba', label: `${a} @ ${h}`, names: { a: [a], h: [h] }, start: new Date(start).toISOString(), bar: 60, pred: { winner: { team: a, win_probability: 60 }, projected_points: { away: 110, home: 105 }, team_picks: [], player_props: [] }, ...o });
    const setup = (extra = {}, game = id => ({ id, sport: 'nba', status: 'scheduled', dateTime: new Date(now + 40 * 60000).toISOString(), awayTeam: { key: 'PHX' }, homeTeam: { key: 'SAC' }, awayTeamScore: 0, homeTeamScore: 0 }), T = null) => {
      const st = { settings: { minConf: 60, auto: true, learn: true, open: true, pinned: true, apiKey: 'sk-ant-test', dailyBudget: 50 }, paths: { '/AbCdEfGh12': { id: 501, sport: 'nba' } }, 'pred:nba:501': rec('BOS', 'DAL', now + H), ...extra };
      let loop = null; const gets = [], pending = [];
      const fetch = async url => { const p = new URL(url).pathname; gets.push(p); const m = /^\/games\/(\d+)\/sport\/([a-z]+)\/light$/.exec(p); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (m ? { game: game(+m[1]) } : {}) }; };
      const S = load(['browseTo', 'BGQ', 'cur', 'view', 'fgRuns', 'onClick', 'liveCheck', 'wrappedFetch', '~ui'], st, { doc, location: { pathname: '/AbCdEfGh12' }, fetch, win: XHR,
        setTimeout: T || ((fn, ms) => { if (ms === 2500) { pending.push(fn); return 1; } return ms >= 2000 ? 0 : setTimeout(fn, Math.min(ms, 3)); }), setInterval: (fn, ms) => { if (ms === 240) loop = fn; return 0; } });
      return { S, gets, pending, start: async () => { await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); loop(); await tick(30); } };
    };
    { // gathering: tapped from the list, then moved on within the 2.5 s — never stopped, still the background's
      const A = setup(); await A.start();
      const ctl = new AbortController(); A.S.BGQ.run = { key: 'nba:777', sport: 'nba', id: 777, label: 'PHX @ SAC', src: 'learn', claude: false, step: 'Reading the game', ctl };
      A.S.browseTo('nba:777'); await tick(30);
      const body = A.S.ui.body.innerHTML;
      check('review: a game the background reader is gathering, tapped in the list — not stopped; the panel waits for it ("Predict reads it here instead")', !ctl.signal.aborted && A.S.cur.phase === 'ready' && /being read in the background/.test(body) && /Predict reads it here instead/.test(body) && /data-act="refresh"/.test(body), { aborted: ctl.signal.aborted, step: A.S.cur.step });
      A.S.browseTo('nba:501'); A.pending.splice(0).forEach(f => f()); await tick(30);
      check('review: …moved on — its background reading goes on, nothing read here', !ctl.signal.aborted && A.S.BGQ.run.key === 'nba:777' && !A.S.fgRuns.has('nba:777'), { aborted: ctl.signal.aborted });
    }
    { // with Claude: no Predict, and a Predict / Refresh pressed anyway waits for it — never a second reading
      const B = setup(); await B.start();
      const ctl = new AbortController(); B.S.BGQ.run = { key: 'nba:777', sport: 'nba', id: 777, label: 'PHX @ SAC', src: 'learn', claude: true, step: 'Claude is reading the game (no odds)', ctl };
      B.S.browseTo('nba:777'); await tick(30);
      check('review: …with Claude already: no Predict on that screen', !/data-act="refresh"/.test(B.S.ui.body.innerHTML), B.S.ui.body.innerHTML.slice(0, 200));
      const n0 = B.gets.length; B.S.onClick({ target: { closest: () => ({ dataset: { act: 'refresh' } }) } }); await tick(30);
      check('review: …a Refresh pressed anyway waits for it (not stopped, no gathering here)', !ctl.signal.aborted && !B.S.fgRuns.has('nba:777') && B.gets.slice(n0).every(p => /\/light$/.test(p)), B.gets.slice(n0));
    }
    { // the grace: a live game past halfway with only its pre-game reading, opened from the list — the live check never starts its halftime look then
      const held = [], live = id => (id === 502 ? { id, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 77, dateTime: new Date(now - 1.6 * H).toISOString(), awayTeam: { key: 'LAL' }, homeTeam: { key: 'DEN' }, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' } : { id, sport: 'nba', status: 'scheduled', dateTime: new Date(now + 2 * H).toISOString(), awayTeam: { key: 'X' }, homeTeam: { key: 'Y' }, awayTeamScore: 0, homeTeamScore: 0 });
      const C = setup({ 'pred:nba:502': rec('LAL', 'DEN', now - 1.6 * H), 'pred:nba:503': rec('NYK', 'MIA', now + 3 * H) }, live, (fn, ms) => { if (ms >= 2000) { held.push([ms, fn]); return 1; } return setTimeout(fn, Math.min(ms, 3)); });
      await C.start(); C.S.browseTo('nba:502'); await tick(30);
      const g = !!C.S.cur.grace; C.S.liveCheck(); await tick(60);
      check('review: a live game opened from the list, its moment to Hold on screen — the live check starts no reading of it', g && !C.S.fgRuns.has('nba:502'), { grace: g, run: C.S.fgRuns.has('nba:502') });
      C.S.browseTo('nba:503'); await tick(60);
      check('review: …and paging on leaves nothing reading it', !C.S.fgRuns.has('nba:502'));
    }
    { // a phone's keyboard composes each word: the games list's search follows compositionend, as the find box does
      const st = { settings: { minConf: 60, open: true, pinned: true }, 'pred:nba:501': rec('BOS', 'DAL', now + H), 'pred:nhl:503': { ...rec('TOR', 'MTL', now + H), sport: 'nhl' } };
      const S = load(['mount', 'render', 'view', '~ui', 'glSeed'], st, { doc, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 3)) });
      S.mount(); S.view.open = true; S.view.gm = S.view.glOpen = true; /* (1.83.8: the games are Game's own menu) */ S.glSeed(); await tick(50); S.render();
      const fire = (type, ev) => root0.ls.filter(([x]) => x === type).forEach(([, f]) => f(ev));
      S.ui.glIn.dataset.gl = ''; for (const v of ['b', 'bo', 'bos']) { S.ui.glIn.value = v; fire('input', { target: S.ui.glIn, isComposing: true }); } fire('compositionend', { target: S.ui.glIn }); await tick(300);
      check('review: the games list\'s search typed on a composing keyboard ("bos") narrows the list', S.view.glQ === 'bos' && /nba:501/.test(S.ui.gll.innerHTML) && !/nhl:503/.test(S.ui.gll.innerHTML), S.view.glQ);
    }
    { // each store read once a draw, however many background marks there are
      const reads = {}, bg = {}; for (let i = 0; i < 300; i++) bg[`nba:${9000 + i}`] = { st: 'done', at: now - 1000, by: 'other' };
      const raw = { settings: { minConf: 60, open: true }, bgRead: bg, 'pred:nba:501': rec('BOS', 'DAL', now + H) };
      const st = new Proxy(raw, { get(x, k) { reads[k] = (reads[k] || 0) + 1; return x[k]; } });
      const S = load(['glRows', 'glSeed'], st, { setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 3)) });
      S.glSeed(); await tick(50); for (const k of Object.keys(reads)) delete reads[k];
      S.glRows('');
      check('review: a draw of the list reads each store once (300 background marks)', (reads.bgRead || 0) <= 1 && (reads.fgReading || 0) <= 1 && (reads.gamesIdx || 0) <= 1, reads);
    }
  }

  {
    // (e) the report after 1.48: "nfl: Daniel Bellinger Receiving Yards Under 23.5 — said 86%, the score and clock say ~52% (has 23, must
    //     stay under 23.5 with ~31 min left (expected ~23.0))" — an in-game yards / points prop is held to the tracker's own price at the
    //     reading's moment; a counted prop (priced from Claude's confidence there), one close to it, an Over below it, or pre-game: as before
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
    const S = load(['liveProps', 'cutTxt', 'cur'], { settings: { minConf: 60 } });
    const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
    const game = { id: 19641, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 1, timeRemainingSeconds: 8, awayTeamScore: 0, homeTeamScore: 13, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' };
    const box = [pl(1, 'Daniel', 'Bellinger', { rec: 3, reyds: 23, tgt: 4 }), pl(1, 'Terry', 'Mclaurin', { rec: 2, reyds: 30, tgt: 5 }), pl(1, 'Jayden', 'Daniels', { pyds: 120, ptd: 0 }), pl(2, 'Tony', 'Pollard', { car: 10, ruyds: 50 })];
    const rec = { sport: 'nfl', names: { a: ['WAS', 'Commanders'], h: ['TEN', 'Titans'] }, live: { away: 0, home: 13, period: '2nd', pnum: 2, clock: '1:08' }, frac: 0.519, fracRaw: 0.519, pred: { projected_points: { away: 17, home: 24 } } };
    const lend = fn => { const k = { liveBox: S.cur.liveBox, liveTeamBox: S.cur.liveTeamBox, liveInjuries: S.cur.liveInjuries, livePeriods: S.cur.livePeriods }; Object.assign(S.cur, { liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], preds: {} }); try { return fn(); } finally { Object.assign(S.cur, k); } };
    const props = [
      { player: 'Daniel Bellinger', team: 'WAS', market: 'Receiving Yards', line: '23.5', pick: 'under', confidence: 86, projection: 23, range_low: 12, range_high: 38, at0: 23 },
      { player: 'Terry Mclaurin', team: 'WAS', market: 'Receiving Yards', line: '64.5', pick: 'under', confidence: 72, projection: 58, range_low: 35, range_high: 85, at0: 30 },
      { player: 'Daniel Bellinger', team: 'WAS', market: 'Receptions', line: '3.5', pick: 'under', confidence: 80, projection: 3.4, range_low: 2, range_high: 5, at0: 3 },
      { player: 'Tony Pollard', team: 'TEN', market: 'Rushing Yards', line: '55.5', pick: 'over', confidence: 40, projection: 80, range_low: 55, range_high: 105, at0: 50 },
    ];
    const n = S.liveProps({ player_props: props }, rec, game, box, lend);
    check('the report: Bellinger Receiving Yards Under 23.5 (86% on 23 yards with ~31 min left) is held to the live math (~52%), Claude\'s kept', props[0].confidence >= 45 && props[0].confidence <= 60 && props[0].against_own === 86 && props[0].cut?.why === 'live' && n === 1, [props[0].confidence, props[0].against_own, props[0].cut]);
    check('…its card says so ("Lowered from 86% — the projection, the score and the clock support about …")', /Lowered from 86%<\/b> — the projection, the score and the clock support about \d+%/.test(S.cutTxt(props[0])), S.cutTxt(props[0]));
    check('…a prop close to the live math, a counted prop, an Over under it: as Claude said', props[1].confidence === 72 && props[2].confidence === 80 && props[3].confidence === 40 && props.slice(1).every(x => x.cut == null), props.map(x => x.confidence));
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('…readingSteps holds an in-game reading\'s props right after outProps (in-game only)', /outProps\(res\.pred[^\n]*\n[^\n]*\n[^\n]*\n\s*if \(liveG\) \{ (?:yield; )?try \{ (?:hgA\(\(\) => )?liveProps\(res\.pred, recNow, gameNow, data\.stats\?\.playerBoxScores, lend\)/.test(src)); // (1.63.16: a slice between them)
  }

  // ============ 5. the version ============
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('the header says 1.49.0 or later', (m => !!m && (+m[1] > 1 || +m[2] >= 49))(/@version\s+(\d+)\.(\d+)\./.exec(src)));
  }
  done();
})();
