// 1.30 — the review of the request batch: each finding a skeptic confirmed, as a check that fails on the script before the fix (d3328d0).
const { load, check, done } = require('./_script');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(2); } return true; };
const XHR = class { open() {} setRequestHeader() {} send() {} };
const text = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };

(async () => {
  // ── 1. the results notice and the tray reach the page (a ShadowRoot's host is read-only: assigning it threw in strict mode) ──
  {
    const onPage = [];
    const mkEl = () => { const kids = new Map(); return { _h: '', set innerHTML(v) { this._h = String(v); kids.clear(); }, get innerHTML() { return this._h; }, addEventListener() {}, querySelectorAll: () => [], classList: { add() {}, remove() {}, contains: () => false },
      querySelector(sel) { if (!kids.has(sel)) kids.set(sel, sel === '.t' ? null : mkEl()); return kids.get(sel); } }; };
    const mkHost = () => { const el = { id: '', remove() { const i = onPage.indexOf(el); if (i >= 0) onPage.splice(i, 1); } };
      el.attachShadow = () => { const root = mkEl(); Object.defineProperty(root, 'host', { get: () => el, enumerable: true }); return root; }; // (as a real ShadowRoot: host has a getter only)
      return el; };
    const doc = { hidden: false, addEventListener() {}, hasFocus: () => true, body: { appendChild(h) { onPage.push(h); } }, createElement: mkHost, documentElement: { contains: h => onPage.includes(h), appendChild() {} } };
    const S = load(['noteShow', 'trayDraw', 'trayEnded'], { settings: { totalsHigh: false, minConf: 60 } }, { doc, win: { XMLHttpRequest: XHR } });
    const item = { k: 'nba:5', sport: 'nba', id: '5', label: 'BOS @ DAL', kind: 'settled', final: { away: 112, home: 104 }, slots: { pre: { w: 3, l: 1, box: 1 } }, wait: 1, upd: Date.now() };
    S.noteShow([item]);
    check('the results notice is put on the page — the script runs in strict mode, where assigning a ShadowRoot\'s read-only host threw and no notice ever showed', onPage.some(h => h.id === 'real-predictor-note'), onPage.map(h => h.id));
    S.noteShow([item]);
    check('…a second notice uses the same host on the page', onPage.filter(h => h.id === 'real-predictor-note').length === 1, onPage.map(h => h.id));
    S.trayEnded.set('nba:6', { label: 'IND @ CLE', path: '/g6abcdefgh', sport: 'nba', kind: 'pre', how: 'ready', why: '', at: Date.now() });
    S.trayDraw();
    check('the tray is put on the page too (the same read-only host)', onPage.some(h => h.id === 'real-predictor-tray'), onPage.map(h => h.id));
    S.trayEnded.clear(); S.trayDraw();
    check('…and taken off it once it has nothing to list', !onPage.some(h => h.id === 'real-predictor-tray'), onPage.map(h => h.id));
  }

  // ── 2. a tray row is written again only when something in it changed (a press on Resume / Cancel was lost to a rewrite) ──
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    let writes = 0;
    const wrap = { _h: '', get innerHTML() { return this._h; }, set innerHTML(v) { writes++; this._h = String(v); }, querySelectorAll: () => [] };
    const root = { set innerHTML(v) {}, querySelector: () => wrap, querySelectorAll: () => [], addEventListener() {} };
    const made = [];
    const doc = { hidden: false, addEventListener() {}, body: { appendChild(h) { made.push(h); } }, createElement: () => ({ id: '', remove() {}, attachShadow: () => root }), documentElement: { contains: h => made.includes(h), appendChild() {} } };
    const S = load(['trayDraw', 'fgRuns', 'leftGame', 'pauseRead', 'resumeRead', 'cur', 'trayHtml', 'trayLive'], { settings: { totalsHigh: false, pinned: false } }, { doc, win: { XMLHttpRequest: XHR } });
    const r = { key: 'nba:1', label: 'IND @ CLE', path: '/g1abcdefgh', kind: 'pre', step: 'Reading the game', at: Date.now() - 5000, ctl: new AbortController(), onScreen: () => false };
    S.fgRuns.set(r.key, { run: r }); S.pauseRead(r);
    writes = 0;
    for (let i = 0; i < 10; i++) { skew += 400; S.leftGame(); S.trayDraw(); }
    check('a paused row: ten draws over four seconds (the 400 ms path check off a game page, other readings\' steps) write it not once more', writes === 0, writes);
    const h1 = S.trayHtml(S.trayLive(), []); skew += 1500; const h2 = S.trayHtml(S.trayLive(), []);
    check('…its HTML is the same from one moment to the next (its stopped clock in it)', h1 === h2, [(h1.match(/data-off="[^"]*"/) || [])[0], (h2.match(/data-off="[^"]*"/) || [])[0]]);
    S.resumeRead(r);
    check('…Resume writes it once (Paused → its Pause button)', writes === 1 && /data-tact="pause"/.test(wrap.innerHTML), writes);
    writes = 0;
    for (let i = 0; i < 5; i++) { skew += 1000; S.trayDraw(); }
    check('a running row: its clock moving on is trayTick\'s — a draw five seconds on doesn\'t write the row again', writes === 0, writes);
    r.step = 'Claude is reading the game'; S.trayDraw();
    check('…its step changing does', writes === 1 && /Claude is reading the game/.test(wrap.innerHTML), writes);
    S.fgRuns.delete(r.key); S.trayDraw(); Date.now = realNow;
  }

  // ── 3. a reading taken up again on screen that loses Real's sign-in while it gathers carries on once Real is back ──
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    const mkG = (id, o = {}) => ({ id, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, ...o });
    const games = { 901: mkG(901, { status: 'inprogress', dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, awayTeamScore: 50, homeTeamScore: 40 }), 902: mkG(902) };
    const READ = { summary: 's', winner: { team: 'CLE', win_probability: 66, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['GAME: x'], risks: ['GAME: y'], poll_picks: [] };
    const PICKS = { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 }], player_props: [] };
    const saved902 = { at: Date.now() - 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: games[902].dateTime, pred: { ...READ, ...PICKS } };
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true, deep: false }, 'pred:nba:902': saved902 };
    const R = { reads: [], methods: [], claude: 0, gate: null, refuse: null };
    const f = async (url, init) => { const p = new URL(url).pathname; R.reads.push(p); R.methods.push(String((init && init.method) || 'GET').toUpperCase());
      if (R.gate && R.gate.re.test(p)) { R.gate.hit = p; await R.gate.p; }
      if (R.refuse && R.refuse.test(p)) return { status: 401, ok: false, headers: { get: () => 'application/json' }, json: async () => ({}) };
      let body = {}; const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p);
      if (m && games[+m[1]]) body = { game: { ...games[+m[1]] } }; else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, scrollTop: 0, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
      addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
    const root = mkEl(), doc = { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } };
    const S = load(['run', 'cur', 'activate', 'fgRuns', '~curRun', '~runToken', 'wrappedFetch', 'cancelBtn'], st, { fetch: f, doc, win: { XMLHttpRequest: XHR },
      setTimeout: (fn, ms) => ((ms === 25000 || ms === 240000) ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { R.claude++; return /^You are a sharp/.test(body.system) ? READ : PICKS; } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    let open; R.gate = { re: /\/games\/901\/sport\/nba\/momentum$/, p: new Promise(r => { open = r; }), hit: null };
    S.activate({ id: 901, sport: 'nba' }, '/g901abcdefgh');
    await until(() => R.gate.hit);
    S.activate({ id: 902, sport: 'nba' }, '/g902abcdefgh'); await sleep(40);
    S.activate({ id: 901, sport: 'nba' }, '/g901abcdefgh'); await sleep(40);
    const A = (S.fgRuns.get('nba:901') || {}).run;
    check('a reading left while it gathered, then its game opened again: the panel follows it (taken up, not begun again)', !!A && S.curRun === A && A.adopted === S.runToken && S.cur.phase === 'busy', { adopted: A && A.adopted, token: S.runToken, phase: S.cur.phase });
    skew += 2 * 60000; R.refuse = /\/games\/901\/sport\/nba\/momentum$/;
    open(); await sleep(300);
    check('…Real refuses a read with a sign-in two minutes old: it waits for Real\'s sign-in, with the panel saying so', S.cur.phase === 'busy' && /sign-in/.test(S.cur.step), S.cur.step);
    R.refuse = null;
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy2' } });
    await until(() => S.cur.phase !== 'busy', 4000); await sleep(20);
    check('…Real signs in again: it carries on and saves its reading — never left "busy" on the sign-in wait with no Cancel', S.cur.phase === 'done' && R.claude === 2 && !!st['pred:nba:901:live'], { phase: S.cur.phase, step: S.cur.step, claude: R.claude, cancel: S.cancelBtn() });
    check('…GET only to Real', R.methods.every(m => m === 'GET'), [...new Set(R.methods)]);
    Date.now = realNow;
  }

  // ── 4. a page going away takes its "reading this game" marks with it (a reload said another tab was reading it, for up to 3 min) ──
  {
    const L = {}, st = { settings: { totalsHigh: false, minConf: 60 } };
    const win = { XMLHttpRequest: XHR, addEventListener: (t, fn) => { (L[t] ||= []).push(fn); } };
    const A = load(['fgMark', 'fgElse', 'TAB_ID'], st, { win });
    A.fgMark('nba:930', 4);
    st.fgReading = { ...st.fgReading, 'nba:931': { by: 'othertab', at: Date.now(), my: 1 } };
    check('a tab reading a game marks it', (st.fgReading['nba:930'] || {}).by === A.TAB_ID, st.fgReading);
    for (const fn of L.pagehide || []) fn({ persisted: false });
    check('…the page goes (a reload, the tab closed): its own mark goes with it; another tab\'s stays', !(st.fgReading || {})['nba:930'] && !!(st.fgReading || {})['nba:931'], st.fgReading);
    const B = load(['fgElse', 'TAB_ID'], st, { win: { XMLHttpRequest: XHR } });
    check('…so the page that replaces it (a new TAB_ID) reads the game instead of "being read in another tab"', B.TAB_ID !== A.TAB_ID && !B.fgElse('nba:930') && B.fgElse('nba:931'), { a: A.TAB_ID, b: B.TAB_ID });
  }

  // ── 5. the settle round: tennis / UFC / golf left to the review; a carried pick counted once; a broken game backs off; no idle writes ──
  {
    const START = Date.now() - 3 * 3600e3, R = { fetched: [] };
    const fin = { id: 701, sport: 'tennis', status: 'final', isClosed: true, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 40 * 60000).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'USA', name: 'USA' }, homeTeam: { key: 'ESP', name: 'Spain' }, awayPlayerId: 11, homePlayerId: 22, awayTeamScore: 2, homeTeamScore: 1, dateTime: new Date(START).toISOString() };
    const f = (url, init = {}) => { const p = new URL(url).pathname; if (!/livefeed/.test(p)) R.fetched.push(`${init.method || 'GET'} ${p}`); const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } } : {}; return Promise.resolve({ status: 200, ok: true, headers: { get: () => null }, json: async () => body }); };
    const st = { settings: { totalsHigh: false, minConf: 60, apiKey: 'sk-ant-test', auto: true } };
    const S = load(['settlePending', 'wrappedFetch'], st, { fetch: f, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    st['pred:tennis:701'] = { at: START - 600e3, ver: '1.29.1', kind: 'pre', sport: 'tennis', label: 'T. Fritz vs C. Alcaraz', names: { a: ['T. Fritz', 'Taylor Fritz'], h: ['C. Alcaraz', 'Carlos Alcaraz'] }, bar: 60, start: new Date(START).toISOString(),
      pred: { winner: { team: 'Carlos Alcaraz', win_probability: 64 }, team_picks: [{ market: 'Total Games', pick: 'Over 22.5', confidence: 72, team: 'game' }], player_props: [] } };
    await S.settlePending(); await S.settlePending();
    check('a finished tennis match isn\'t "settled 0-0" from a box that settles none of its picks — no read, no record, no notice; the review has it', R.fetched.length === 0 && !st['pred:tennis:701'].settled && !(st.gradedNews && st.gradedNews.items.length) && st.settleq.g['tennis:701'].done === 1, { fetched: R.fetched, settled: st['pred:tennis:701'].settled });
  }
  {
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
    const START = Date.now() - 3 * 3600e3;
    const fin = { id: 501, sport: 'nba', status: 'final', isClosed: true, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 40 * 60000).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' },
      awayTeamScore: 112, homeTeamScore: 104, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, dateTime: new Date(START).toISOString() };
    const pl = (id, first, last, team, o) => ({ player: { id, firstName: first, lastName: last }, teamId: team, statValues: sv(o) });
    const stats = { playerBoxScores: [pl(11, 'Jayson', 'Tatum', 1, { min: '38:00', pts: 31, reb: 9, ast: 5 }), pl(21, 'Luka', 'Doncic', 2, { min: '37:00', pts: 26, reb: 11, ast: 8 })],
      gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ pts: 112, reb: 44 }) }, { teamId: 2, statValues: sv({ pts: 104, reb: 41 }) }], periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 28, homeTeamScore: 27 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '4th', awayTeamScore: 28, homeTeamScore: 24 }] } };
    const pred = { winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 113, home: 107 },
      team_picks: [{ market: 'Total Points', pick: 'Over 200.5', confidence: 72, team: 'game', counts: 'score', own: 'carry', carry: { from: 'pre' } }, { market: 'Spread', pick: 'DAL +6.5', confidence: 66, team: 'DAL', counts: 'score' }, { market: 'BOS Team Total', pick: 'Under 105.5', confidence: 64, team: 'BOS', counts: 'score' }],
      player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: 70, projection: 30, own: 'carry' }] };
    const saved = { at: START + 3600e3, ver: '1.30.0', kind: 'live', sport: 'nba', label: 'BOS @ DAL', live: { away: 58, home: 52, pnum: 3, period: '3rd' }, frac: 0.5, fracRaw: 0.5, names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, bar: 60, start: new Date(START).toISOString(), pred };
    const S = load(['settleOf', 'updateLearn'], { settings: { totalsHigh: false, minConf: 60 } });
    const se = S.settleOf(saved, 'nba', fin, stats, true);
    const g = { picks: se.picks.filter(p => p.ref !== 'W').map(p => ({ ref: p.ref, result: p.done === 'won' ? 'win' : p.done === 'lost' ? 'loss' : p.done })), misses: [], projections: [] };
    const rv = S.updateLearn('nba', 'live', g, saved, 'pred:nba:501:live', Date.now());
    check('an in-game reading\'s carried picks count in the reading they were picked in, never twice: the box\'s record is the review\'s (2 shown, both lost)', se.shown.w === rv.shown.wins && se.shown.l === rv.shown.losses && se.shown.w + se.shown.l === 2, { box: se.shown, review: rv.shown });
    check('…the carried picks are still settled (the board and the disputes see them)', ['T1', 'P1'].every(ref => se.picks.some(p => p.ref === ref && p.done === 'won')), se.picks);
  }
  {
    const START = Date.now() - 5 * 3600e3, R = { fetched: [] };
    const f = url => { const p = new URL(url).pathname; if (/livefeed/.test(p)) return Promise.resolve({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }); R.fetched.push(p); return Promise.resolve({ status: 404, ok: false, headers: { get: () => null }, json: async () => ({}) }); };
    const st = { settings: { totalsHigh: false, minConf: 60, apiKey: '', learn: false } };
    const S = load(['settlePending', 'wrappedFetch'], st, { fetch: f, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    st['pred:nba:901'] = { at: START - 600e3, kind: 'pre', sport: 'nba', label: 'AAA @ BBB', bar: 60, start: new Date(START).toISOString(), pred: { team_picks: [] } };
    const gaps = [];
    for (let i = 0; i < 14; i++) { await S.settlePending(); const e = st.settleq.g['nba:901']; gaps.push(Math.round((e.next - Date.now()) / 60000)); e.next = 0; }
    const e = st.settleq.g['nba:901'];
    check('a game Real won\'t answer for, in a tab where Real answers nothing else: five-minute looks for an hour at most, then the backoff (it used to be every five minutes for four days)', gaps.slice(0, 12).every(m => m === 5) && +e.n >= 1 && gaps[12] !== 5, { gaps, n: e.n, gets: R.fetched.length });
  }
  {
    let w = 0;
    const raw = { settings: { totalsHigh: false, minConf: 60, apiKey: 'k', learn: true } };
    for (let i = 0; i < 50; i++) raw[`pred:nba:${1000 + i}`] = { at: Date.now() - 864e5, kind: 'pre', sport: 'nba', start: new Date(Date.now() - 864e5).toISOString(), pred: { team_picks: [] }, graded: { at: 1, picks: [], wins: 0, losses: 0 } };
    const st = new Proxy(raw, { set(t, k, v) { if (k === 'settleq') w++; t[k] = v; return true; } });
    const S = load(['settlePending', 'wrappedFetch'], st, { fetch: () => Promise.resolve({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }), win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const per = []; for (let i = 0; i < 3; i++) { w = 0; await S.settlePending(); per.push(w); }
    check('fifty games already reviewed (the review queue not filled yet for this version): the settle round writes nothing for them', per.every(n => n === 0), per);
  }

  // ── 6. a carried prop with no projection in the new reading is never priced as a projection of 0 ──
  {
    const S = load(['propChance']);
    check('a prop with no projection has no price (it read as projected for 0: an Under at ~100%, an Over at ~0%)', S.propChance({ market: 'Points', projection: null }, '24.5', false) == null && S.propChance({ market: 'Points', projection: '' }, '24.5', true) == null && S.propChance({ market: 'Points' }, '24.5', false) == null,
      [S.propChance({ market: 'Points', projection: null }, '24.5', false), S.propChance({ market: 'Points', projection: '' }, '24.5', true)]);
    check('…a projection of 0 is still a projection', S.propChance({ market: 'Goals', projection: 0 }, '0.5', false) > 0.9, S.propChance({ market: 'Goals', projection: 0 }, '0.5', false));
  }
  {
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
    const game = { id: 701, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 80 * 60000).toISOString(), period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 60 };
    const pl = (id, first, last, team, o) => ({ player: { id, firstName: first, lastName: last }, teamId: team, statValues: sv(o) });
    const box = { playerBoxScores: [pl(11, 'Pascal', 'Siakam', 1, { min: '18:00', pts: 18, reb: 4, ast: 2 }), pl(22, 'Darius', 'Garland', 2, { min: '17:00', pts: 14, reb: 2, ast: 5 }), pl(23, 'Evan', 'Mobley', 2, { min: '17:00', pts: 8, reb: 6, ast: 1 })],
      gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 30 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }],
        teamBoxScores: [{ teamId: 1, statValues: sv({ pts: 52, reb: 20, ast: 14 }) }, { teamId: 2, statValues: sv({ pts: 60, reb: 24, ast: 15 }) }] }, stats: { injuries: [] } };
    const NAMES2 = { a: ['IND', 'Pacers', 'Indiana Pacers'], h: ['CLE', 'Cavaliers', 'Cleveland Cavaliers'] };
    const pre = { at: Date.now() - 3 * 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NAMES2, bar: 60, start: game.dateTime, frac: 1, fracRaw: 1,
      pred: { projected_points: { away: 108, home: 116 }, winner: { team: 'CLE', win_probability: 70, projected_score: 'IND 108 - CLE 116' }, player_projections: [], team_picks: [],
        player_props: [{ player: 'Darius Garland', market: 'Points', line: '24.5', pick: 'under', projection: 21, range_low: 15, range_high: 28, confidence: 66, reason: 'pre r', against: 'pre a' }] } };
    const READ = { summary: 'CLE lead at the half.', winner: { team: 'CLE', win_probability: 80, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
      period_points: [{ period: 'Q1', away: 26, home: 30 }, { period: 'Q2', away: 26, home: 30 }, { period: 'Q3', away: 26, home: 29 }, { period: 'Q4', away: 26, home: 29 }], team_stats: [], market_reads: [],
      player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 30, low: 25, high: 35 }] }], key_factors: ['LIVE NOW: CLE ahead'], risks: ['LIVE NOW: IND run'], poll_picks: [] };
    const PICKS = { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 80, team: 'CLE', counts: 'score', reason: 'r', against: 'a', still_open: true }], player_props: [] };
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true }, 'pred:nba:701': JSON.parse(JSON.stringify(pre)) };
    let n = 0;
    const f = async url => { const p = new URL(url).pathname; let body = {};
      if (p === '/games/701/sport/nba/light') body = { game: { ...game } }; else if (p === '/games/701/sport/nba/stats') body = JSON.parse(JSON.stringify(box));
      else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const S = load(['run', 'cur', 'wrappedFetch'], st, { fetch: f, win: { XMLHttpRequest: XHR }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), claude: () => (++n % 2 ? READ : PICKS) });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: 'nba:701', gameId: 701, sport: 'nba', watch: { id: 701, sport: 'nba' }, preds: { pre: st['pred:nba:701'], live: null, half: null, live2: null } });
    await S.run(false);
    const half = st['pred:nba:701:half'], g = (half?.pred?.player_props || []).find(t => /Garland/.test(t.player));
    check('the halftime reading doesn\'t project Garland: his pre-game Under 24.5 (14 at the half) is never brought back at the 95% cap as if he were projected for 0', !!half && (!g || +g.confidence < 90), g ? { conf: g.confidence, own: g.own, projection: g.projection } : 'not carried');
  }

  // ── 7. Hold pressed in the "Getting ready" moment after the grace stops the automatic reading ──
  {
    const game = { id: 702, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() + 60 * 60000).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 };
    const pre = { at: Date.now() - 4 * 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: game.dateTime, frac: 1, fracRaw: 1, lines: { spread: -3.5, total: 222.5 },
      pred: { projected_points: { away: 108, home: 116 }, winner: { team: 'CLE', win_probability: 70 }, player_projections: [], team_picks: [{ market: 'Total Points', pick: 'Over 210.5', confidence: 88, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    const READ = { summary: 's', winner: { team: 'CLE', win_probability: 80 }, projected_points: { away: 104, home: 118 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['GAME: x'], risks: ['GAME: y'], poll_picks: [] };
    const PICKS = { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 80, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [] };
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, deep: false }, 'pred:nba:702': JSON.parse(JSON.stringify(pre)) };
    let calls = 0, held = null, S;
    const f = async url => { const p = new URL(url).pathname; let body = {};
      if (p === '/games/702/sport/nba/light') body = { game: { ...game, pointSpread: -8.5, overUnder: 230.5 } }; else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const click = act => S.onClick({ target: { closest: sel => (/data-act|\[data-tab/.test(sel) ? { dataset: { act } } : null) } });
    S = load(['run', 'cur', 'wrappedFetch', 'onClick', 'gameHeld'], st, { fetch: f, win: { XMLHttpRequest: XHR },
      setTimeout: (fn, ms) => (ms === 2500 ? setTimeout(() => { held = S.cur.phase; click('hold'); fn(); }, 3) : ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: () => (++calls % 2 ? READ : PICKS) });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: 'nba:702', gameId: 702, sport: 'nba', watch: { id: 702, sport: 'nba' }, preds: { pre: st['pred:nba:702'], live: null, half: null, live2: null } });
    await S.run(false);
    check('Hold pressed while an automatic re-reading is getting ready (after the grace, before anything is read): nothing is asked of Claude, the saved reading stays', held !== null && S.gameHeld('nba:702') && calls === 0 && st['pred:nba:702'].at === pre.at && S.cur.phase === 'done', { phaseThen: held, held: S.gameHeld('nba:702'), calls, phase: S.cur.phase });
  }

  // ── 8. the find box: a player it opened folds with a tap; a % query reads the chance a row shows; "Pts+Reb+Ast" is three words ──
  {
    const S = load(['predHtml', 'cur', 'view', 'onClick', 'findWords'], { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, {});
    const names = { a: ['BOS', 'Celtics', 'Boston Celtics', 'Boston'], h: ['DAL', 'Mavericks', 'Dallas Mavericks', 'Dallas'] };
    const T = (market, pick, confidence, team, more = {}) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70, ...more });
    const P = (player, market, line, pick, confidence, more = {}) => ({ player, market, line: String(line), pick, projection: +line + (pick === 'over' ? 2 : -2), confidence, reason: 'r', against: 'a', risk: 'FORM: y', risk_clear: 70, ...more });
    const pl = (player, team, pts, reb) => ({ player, team, stats: [{ stat: 'PTS', value: pts }, { stat: 'REB', value: reb }] });
    const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, live: null,
      pred: { summary: 'Boston by a few.', winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 },
        team_picks: [T('Spread', 'BOS -2.5', 72, 'BOS'), T('Total Points', 'Over 214.5', 50, 'game', { alt_pick: 'Over 205.5', alt_confidence: 78, alt_flip: { vs: 'Under 210.5', conf: 66, sup: 70, clear: false } })],
        player_props: [P('Jaylen Brown', 'Pts+Reb+Ast', 34.5, 'over', 70), P('Kyrie Irving', 'Assists', 5.5, 'over', 65)],
        player_projections: [pl('Jaylen Brown', 'BOS', 26, 6), pl('Jayson Tatum', 'BOS', 28, 8), pl('Kyrie Irving', 'DAL', 24, 5)],
        team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], poll_picks: [] }, gen: { team: [], props: [] } };
    const show = (tab, q = '') => { Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: null, sport: 'nba', phase: 'done', key: 'nba:9' });
      S.view.tab = tab; S.view.userTab = true; S.view.find = q; return S.predHtml(); };
    const cards = h => [...h.matchAll(/<div class="row (?:e|s)-[^"]*"><div class="pick"><span class="lbl">([\s\S]*?)<\/span><span class="conf/g)].map(m => text(m[1]));
    const found = ['reb', 'ast', 'pra', 'points', 'pts'].map(q => [q, cards(show('props', q)).some(c => /Jaylen Brown/.test(c))]);
    check('"Pts+Reb+Ast" is found by reb, ast, pra, points and pts — the "+" between letters splits it into words', found.every(x => x[1]), found);
    check('…a rung "25+" and a signed line "+3.5" stay whole', S.findWords('25+').has('25+') || S.findWords('25+').has('25'), [...S.findWords('Over 25+ DAL +3.5')]);
    const grab = h => (text(h).match(/Over 205\.5[^.]*/) || ['(none)'])[0];
    const seen = ['', 'total', '70%', 'total 75%'].map(q => [q, /78%/.test(grab(show('team', q)))]);
    check('a left-out safer line shown at 78% stays for "70%" and "total 75%" — a % query reads the chance the row shows, not its main line\'s 50%', seen.every(x => x[1]), seen);
    check('…and goes for "80%"', !/Over 205\.5/.test(text(show('team', '80%'))), grab(show('team', '80%')));
    const plN = h => [...h.matchAll(/data-act="pl" data-k="([^"]*)" aria-expanded="(true|false)"/g)].map(m => ({ k: m[1], open: m[2] === 'true' }));
    const tap = k => S.onClick({ target: { closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? { dataset: { act: 'pl', k } } : null) } });
    S.view.plOpen.clear(); S.view.plShut = null;
    let rows = plN(show('players', 'brown'));
    check('Projections, "brown": the one player it matches is opened', rows.length === 1 && rows[0].open, rows);
    const k = rows[0].k; tap(k);
    rows = plN(show('players', 'brown'));
    check('…a tap on him folds him (it used to do nothing: the tap opened him "for later" under the find box\'s own opening)', rows.length === 1 && !rows[0].open, rows);
    rows = plN(show('players', ''));
    check('…the box emptied: he isn\'t left open', rows.length >= 3 && rows.every(r => !r.open), rows.filter(r => r.open));
    rows = plN(show('players', 'brown')); tap(k); rows = plN(show('players', 'brown'));
    check('…a second tap opens him again', rows[0].open, rows);
    rows = plN(show('players', 'tatum'));
    check('…another query opens its own one player again', rows.length === 1 && rows[0].open, rows);
  }

  done();
})();
