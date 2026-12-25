// 1.33 — your games list: pick games across sports (🎯), each read in full in the background — explicit: no automatic readings needed,
// the whole daily budget its own, Stop / Resume —, then the best TEAM picks across them and combos of those picks across the games
// (2–6 legs from 2+ games, at most two from one game — priced together by that reading's own simulation, never without it —, the games
// multiplied). Each leg a line the panel shows at your bar; no prop, no odds, no request or Claude call of the list's own; ✓ / ✗ from
// the settle round or the review (the panel's own lines by ref too). Real here is a stand-in (GET only); its day lists' games are
// wrapped so that any read of an odds field is caught.
//   node tests/v133_multi_unit.js
process.env.TZ = 'America/New_York'; // (1.63.2: the picker's day is the browser's own — these checks were written for a browser on Eastern time; tests/v1632_unit.js has one elsewhere)
const { load, check, done } = require('./_script');
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// a stand-in page for the panel (as tests/v130_find_unit.js's): mount() draws into it
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root0 = mkEl(); return { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const quickWait = () => /\b(throttle|sleepFor)\b/.test(new Error().stack || '');
const TIMERS = (fn, ms) => (ms >= 8000 && !quickWait() ? 0 : setTimeout(fn, Math.min(ms, 3)));
const T = 60;
const deep = x => JSON.parse(JSON.stringify(x));
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const ODDS = ['pointSpread', 'overUnder', 'homeMoneyline', 'awayMoneyline', 'drawMoneyline', 'spreadTeamId'];
const oddsRead = [];
const watchOdds = g => new Proxy(g, {
  get(t, k, r) { if (ODDS.includes(k)) oddsRead.push(k); return Reflect.get(t, k, r); },
  getOwnPropertyDescriptor(t, k) { if (ODDS.includes(k)) oddsRead.push(k); return Reflect.getOwnPropertyDescriptor(t, k); },
});

// ── the readings: the 1.32 fixtures, built the way readingSteps builds them (bets, the panel's own lines, the combos' simulation) ──────
const NAMES0 = ['sgpPlayerOf', 'sgpBuild', 'sgpRow', 'sgpLeg', 'sgpSim', 'sgpCombo', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'betRelation', 'againstRel',
  'multiBuild', 'multiLegs', 'multiLegDone', 'multiDone', 'multiSim', 'multiCopyTxt', 'settleOf', 'SGP_SURE', 'SGP_FLOOR', 'SGP_PAD', 'MULTI_LEGS', 'diag'];
const S0 = load(NAMES0, { settings: { totalsHigh: false, minConf: T, learn: true } });
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const START = Math.round((realNow() + 3 * 3600e3) / 60000) * 60000;
const readings = {};
for (const sport of ['nba', 'nhl', 'soccer', 'nfl']) { const m = moment(FX[sport]()), b = build(S0, m, { at: 1700000000000 + Object.keys(readings).length }); readings[sport] = { ...deep(b.saved), sport, kind: 'pre', bar: T, start: new Date(START).toISOString() }; }

const V153 = /const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.53 — item 14: main lines by default, props too; the alt lines in their own fold)
(async () => {
  // ── 1. the combos across the games ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES0, { settings: { totalsHigh: false, minConf: T, learn: true } });
    const games = ['nba', 'nhl', 'soccer', 'nfl'].map((sp, i) => ({ key: `${sp}:${100 + i}`, sport: sp, id: 100 + i, label: readings[sp].label, start: START, rec: readings[sp] }));
    const { singles, combos } = X.multiBuild(games, T, 'main', 'both'); // (1.63.2: a list shows team picks by default — props on its own choice; both here)
    const all = combos.flatMap(x => x.legs);
    if (V153) check('1.53: the best picks: every one a MAIN line the reading shows at your bar (Claude\'s or the panel\'s own) — team lines and props, never a safer line — under 95%', singles.length >= 8 && singles.every(l => /^g?[TP]\d+$/.test(l.ref) && l.c >= T && l.c < X.SGP_SURE)
      && singles.every(l => X.sgpLines(games[l.gi].rec, T).some(x => x.ref === l.ref && !x.alt)) && singles.some(l => /^g?P/.test(l.ref)), singles.map(l => `${l.gi}:${l.ref} ${l.c}`));
    else check('the best team picks: every one a team line the reading shows at your bar (Claude\'s or the panel\'s own) — never a prop — under 95%', singles.length >= 8 && singles.every(l => /^g?T\d+A?$/.test(l.ref) && l.c >= T && l.c < X.SGP_SURE)
      && singles.every(l => X.sgpLines(games[l.gi].rec, T).some(x => x.ref === l.ref && !x.isProp)), singles.map(l => `${l.gi}:${l.ref} ${l.c}`));
    check('…the likeliest first; the panel\'s own lines among them', singles.every((l, i) => !i || singles[i - 1].c >= l.c) && singles.some(l => /^gT/.test(l.ref)));
    check('combos of 2 to 6 legs, one a size, each from 2+ games, at most two legs from one game, no prop', combos.length >= (V153 ? 3 : 4) && combos.every(x => x.size === x.legs.length && x.size >= 2 && x.size <= X.MULTI_LEGS && new Set(x.legs.map(l => l.gi)).size === x.games && x.games >= 2)
      && combos.every(x => [...new Set(x.legs.map(l => l.gi))].every(gi => x.legs.filter(l => l.gi === gi).length <= 2)) && new Set(combos.map(x => x.size)).size === combos.length && all.every(l => (V153 ? !/A$/.test(l.ref) : !/^g?P/.test(l.ref))), combos.map(x => `${x.size}: ${x.legs.map(l => `${l.gi}${l.ref}`).join(' ')} ${x.c}`));
    // the price: the games multiplied; a game's two legs together by that reading's own simulation
    const priceOf = x => { let p = 1; for (const gi of new Set(x.legs.map(l => l.gi))) { const L = x.legs.filter(l => l.gi === gi); p *= L.length === 1 ? L[0].c / 100 : X.sgpCombo(X.multiSim(games[gi].rec), L.map(l => l.ref)).p; } return p; };
    check('…each priced as its games multiplied, two legs of one game counted together by that reading\'s own simulation (not multiplied)', combos.every(x => Math.abs(priceOf(x) - x.p) < 1e-9 && x.c === Math.round(x.p * 100)), combos.map(x => [x.c, (priceOf(x) * 100).toFixed(2)]));
    const pairs = combos.flatMap(x => [...new Set(x.legs.map(l => l.gi))].map(gi => x.legs.filter(l => l.gi === gi)).filter(L => L.length === 2));
    check('…a game\'s two legs are two questions that can both win — never one line a bet twice, never the same variable the same way, never against each other, never one that adds little (1.32\'s rules)', pairs.every(L => {
      const sim = X.multiSim(games[L[0].gi].rec), A = sim.legs.get(L[0].ref), B = sim.legs.get(L[1].ref), c = X.sgpCombo(sim, [L[0].ref, L[1].ref]);
      let rr = null; try { rr = X.betRelation(A.b, B.b); } catch { rr = null; }
      return A.q !== B.q && !(A.v === B.v && A.dir === B.dir) && !X.againstRel(rr) && c.lift >= 1 && c.cond < X.SGP_PAD;
    }), pairs.length);
    // the likeliest of each size: checked against every way to make it from the same options (three games, by brute force)
    const three = games.slice(0, 3), b3 = X.multiBuild(three, T);
    const optsOf = g => { const L = X.multiLegs(g.rec, three.indexOf(g), T), o = L.slice(0, 8).map(l => ({ legs: [l], p: l.c / 100 })), sim = X.multiSim(g.rec);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = sim.legs.get(L[i].ref), B = sim.legs.get(L[j].ref); if (!A || !B || A.q === B.q || (A.v === B.v && A.dir === B.dir)) continue; if (V153 && X.sgpPlayerOf(A.v) && X.sgpPlayerOf(A.v) === X.sgpPlayerOf(B.v)) continue; let rr = null; try { rr = X.betRelation(A.b, B.b); } catch { rr = null; } if (X.againstRel(rr)) continue; const c = X.sgpCombo(sim, [L[i].ref, L[j].ref]); if (c && c.p > 0 && c.lift >= 1 && c.cond < X.SGP_PAD) o.push({ legs: [L[i], L[j]], p: c.p }); }
      return o; };
    const O = three.map(optsOf), best = {};
    const walk = (i, n, p, used) => { if (i === O.length) { if (used >= 2 && n >= 2 && (!best[n] || p > best[n])) best[n] = p; return; } walk(i + 1, n, p, used); for (const x of O[i]) if (n + x.legs.length <= 6) walk(i + 1, n + x.legs.length, p * x.p, used + 1); };
    walk(0, 0, 1, 0);
    check('…per size the likeliest there is (three games, every way checked) — or none under 35%', Object.entries(best).every(([n, p]) => { const x = b3.combos.find(c => c.size === +n); return Math.round(p * 100) < X.SGP_FLOOR ? !x : !!x && Math.abs(x.p - p) < 1e-9; }), { best, got: b3.combos.map(x => [x.size, x.p]) });
    check('…a combo under your bar is marked so (from 35%)', combos.every(x => x.under === (x.c < T) && x.c >= X.SGP_FLOOR));
    // a reading without the combos' simulation (made before 1.32, or ⚙ off): one leg of that game at most
    const noSim = games.map(g => ({ ...g, rec: { ...g.rec, sgp: null } })), b0 = X.multiBuild(noSim, T);
    check('a reading with no simulation (before 1.32, or combos off in ⚙): one leg of its game at most — never two legs of one game multiplied', b0.combos.length >= (V153 ? 2 : 3) && b0.combos.every(x => x.games === x.size)); // (1.53: main lines, nearer an even chance than the safer ones — fewer sizes reach 35%)
    // tennis: singles only (no simulation for one-on-one sports)
    const ten = { ...readings.nba, sport: 'tennis', sgp: readings.nba.sgp };
    const bT = X.multiBuild([{ ...games[0], sport: 'tennis', rec: ten }, games[1]], T);
    check('…a one-on-one sport\'s reading likewise (one leg)', bT.combos.every(x => x.legs.filter(l => l.gi === 0).length <= 1));
    check('a game not read yet is left out; none read gives nothing', X.multiBuild([{ ...games[0], rec: null }, games[1]], T).combos.length === 0 && X.multiBuild([], T).combos.length === 0 && X.multiBuild([{ ...games[0], rec: null }], T).singles.length === 0);
    const hi = X.multiBuild(games, 99);
    check('a bar of 99%: no leg, no combo (every leg at your bar)', hi.singles.length === 0 && hi.combos.length === 0);
    check('pred untouched by the list (no field added to a reading)', ['nba', 'nhl', 'soccer', 'nfl'].every(sp => !/multi/i.test(JSON.stringify(readings[sp]))));
    const txt = X.multiCopyTxt(combos[0], games);
    check('Copy legs: the combo\'s legs as an exchange lists them, each with its game; no odds, no NaN', /^Your games — \d legs across \d games, together \d+% as read before each game \(no odds\)/.test(txt) && txt.split('\n').length === combos[0].size + 1 && combos[0].legs.every(l => txt.includes(games[l.gi].label)) && !odd(txt), txt);
    check('no problem noted while the combos were made', !Object.keys(X.diag.items).length, Object.values(X.diag.items).map(x => x.kind));
  }

  // ── 2. how each leg finished: settled from Real's box, or reviewed ────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES0, { settings: { totalsHigh: false, minConf: T, learn: true } });
    const rec = deep(readings.nba);
    const FIN = { id: 7, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 118, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2,
      awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' } };
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const PER = [['1st', 30, 26], ['2nd', 29, 27], ['3rd', 30, 25], ['4th', 29, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
    const STATS = { playerBoxScores: [{ teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum', displayName: 'Jayson Tatum' }, statValues: sv({ min: 37, pts: 30 }) }], gameBoxScore: { periods: PER, teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '16/40', reb: 46 }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };
    const se = X.settleOf(rec, 'nba', FIN, STATS, true), gT = (rec.gen?.team || []).map((t, i) => `gT${i + 1}`);
    check('the settle round keeps the panel\'s own team lines by ref (settled.lines: gT1, gT1A…) — what the list\'s legs read', !!se && se.lines && Object.keys(se.lines).length >= 2 && Object.keys(se.lines).every(r => /^(?:gT\d+A?|d(?:g)?[TP]\d+A?)$/.test(r)) /* (1.40: and the demon lines the reading's demon holds — dT3, dgT1A; since R-065 its demon holds a player's line too) */ && Object.values(se.lines).every(d => /^(won|lost|push|void)$/.test(d)), se && se.lines);
    rec.settled = se;
    const legs = X.sgpLines(rec, T).filter(x => !x.isProp);
    const d1 = legs.map(l => X.multiLegDone(rec, l.ref));
    check('…each leg finished from the settlement (Claude\'s by its ref, the panel\'s own from lines)', d1.filter(Boolean).length >= legs.length - 1 && legs.every((l, i) => !d1[i] || d1[i] === (/^g/.test(l.ref) ? se.lines[l.ref] : se.picks.find(p => p.ref === l.ref)?.done)), legs.map((l, i) => `${l.ref}:${d1[i]}`));
    const tRef = legs.find(l => /^T/.test(l.ref)).ref;
    rec.graded = { at: Date.now(), picks: [{ ref: tRef.toLowerCase(), result: 'loss' }], lines: { ...se.lines } };
    check('…once reviewed, the review\'s result (its ref read as written)', X.multiLegDone(rec, tRef) === 'lost');
    rec.graded.picks[0] = { ref: tRef, result: 'loss', disputed: { box: 'win', review: 'loss' } };
    check('…and where the box and the review disagreed, the box', X.multiLegDone(rec, tRef) === 'won');
    rec.graded.void = true; delete rec.settled;
    check('…a review that voided the reading (a game not played): its legs are void (1.33 review — they used to stay open for good)', X.multiLegDone(rec, tRef) === 'void' && X.multiLegDone(rec, 'gT1') === 'void');
    const g2 = [{ rec: { graded: { picks: [{ ref: 'T1', result: 'win' }] } } }, { rec: { graded: { picks: [{ ref: 'T1', result: 'loss' }] } } }, { rec: { graded: { picks: [{ ref: 'T1', result: 'push' }] } } }, { rec: null }];
    const D = legs2 => X.multiDone({ legs: legs2.map(gi => ({ gi, ref: 'T1' })) }, g2);
    check('a combo: lost once any leg lost, won once all won, "not whole" with a push among the wins, open while any is open, every leg pushed or void: void (1.33 review)', D([0, 1]) === 'lost' && D([0, 0]) === 'won' && D([0, 2]) === 'reduced' && D([0, 3]) === null && D([2, 2]) === 'void' && D([1, 3]) === 'lost');
  }

  // ── 3. the list in a tab: the queue is the list, explicit (no automatic readings), the picker, the view ─────────────────────────────
  const SIDES = { 501: ['IND', 'Pacers', 'CLE', 'Cavaliers'], 502: ['BOS', 'Celtics', 'DAL', 'Mavericks'], 503: ['LAL', 'Lakers', 'NOP', 'Pelicans'], 701: ['BOS', 'Bruins', 'TOR', 'Maple Leafs'], 702: ['NYR', 'Rangers', 'NJD', 'Devils'] };
  const mkGame = (id, sport, start = START, o = {}) => { const [ak, an, hk, hn] = SIDES[id], aid = id * 2, hid = id * 2 + 1;
    return { id, sport, season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(), awayTeamId: aid, homeTeamId: hid,
      awayTeam: { id: aid, key: ak, name: an }, homeTeam: { id: hid, key: hk, name: hn }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, closedAt: null,
      pointSpread: '-4.5', overUnder: '221.5', homeMoneyline: -180, awayMoneyline: 150, drawMoneyline: null, spreadTeamId: null, ...o }; };
  const DAY = { nba: [mkGame(501, 'nba'), mkGame(502, 'nba'), mkGame(503, 'nba', realNow() + 2 * 60000)], nhl: [mkGame(701, 'nhl'), mkGame(702, 'nhl', realNow() - 3600e3, { status: 'final', isClosed: true })] };
  const READ = { summary: 's', winner: { team: 'Home', win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 },
    team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }],
    player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
  const NAMES = ['BGQ', 'mpState', 'cur', 'view', 'bgTick', 'bgGate', 'bgSlate', 'multiNext', 'multiMay', 'multiAll', 'multiGet', 'multiPut', 'multiGames', 'multiHtml', 'pickHtml', 'pickAct', 'pickOpen', 'pickCost', 'multiStop', 'multiResume',
    'onClick', 'headHtml', 'nvRowHtml', 'render', 'wrappedFetch', 'diag', 'settings', 'spend', 'TAB_ID', 'loadPreds', 'bgReadAll', 'MULTI_MAX', 'easternDay',
    'run', 'listRun', 'LIST_TXT', 'bgStep', 'bgStop', 'multiRec', 'pickGameState', 'pickDay', 'pickWake', 'multiSig', 'multiCardHtml', 'MULTI_LEAD', 'multiStopped', 'mount', '~ui', 'gradeOne'];
  const tab = async (o = {}) => {
    const st = o.st || {};
    if (!st.settings) st.settings = { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) };
    const R = { st, fetched: [], methods: new Set(), claude: [], posts: [] };
    const answer = p => {
      const m1 = /^\/home\/([a-z]+)\/day\/next$/.exec(p), m2 = /^\/games\/(\d+)\/sport\/([a-z]+)\/light$/.exec(p), m3 = /^\/teams\/(\d+)\/sport\/([a-z]+)$/.exec(p);
      let body = {};
      if (m3) { const t = +m3[1], sd = SIDES[Math.floor(t / 2)]; body = sd ? { team: { id: t, sport: m3[2], key: sd[t % 2 ? 2 : 0], name: sd[t % 2 ? 3 : 1] } } : {}; }
      else if (m1) body = DAY[m1[1]] ? { content: { games: DAY[m1[1]].map(watchOdds) } } : {};
      else if (m2) { const g = Object.values(DAY).flat().find(x => x.id === +m2[1]); body = g ? { game: deep(g) } : {}; }
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
    };
    const f = (url, init = {}) => { const u = new URL(url); skew += 200; R.fetched.push(u.pathname + u.search); R.methods.add(init.method || 'GET'); return sleep(1).then(() => answer(u.pathname)); };
    R.S = load(NAMES, st, { ...(o.doc ? { doc: o.doc } : {}), fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: TIMERS,
      claude: (body, req) => { R.posts.push({ method: req.method, url: req.url }); if (/\/api\/realora\//.test(String(req.url || ''))) return { ok: true }; R.claude.push({ body, req }); return READ; } });
    await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    R.fetched.length = 0; R.methods.clear();
    return R;
  };
  const click = (S, act, data = {}) => S.onClick({ target: { closest: () => ({ dataset: { act, ...data } }) } });
  {
    const R = await tab(), S = R.S;
    check('the gate: with automatic readings off, a list may still be read (bgGate pick) — games starting together may not', S.bgGate('pick') === '' && S.bgGate('together') === 'automatic readings off');
    check('the top row has Lists (the picker — 1.83.8: a word, 🎯 until then)', /data-act="pickHead" data-nv="lists">[^]*?<b[^>]*>Lists<\/b>/.test(S.nvRowHtml()) && !/pickHead/.test(S.headHtml()));
    // the picker: Real's day list read once a sport and day, slim — no odds field read
    oddsRead.length = 0;
    click(S, 'pickHead'); await sleep(30);
    const day = S.easternDay(Date.now());
    check('🎯 opens the picker on the sport on screen (else the first) and reads its day list: one GET, slim, no odds field read but its three line numbers by the main screen (1.81.0: hmHear)', !!S.view.pick && R.fetched.filter(p => /day\/next/.test(p)).length === 1 && oddsRead.every(k => /^(?:overUnder|pointSpread|spreadTeamId)$/.test(k)) && Array.isArray(R.st[`slate:nba:${day}`].games), R.fetched);
    let h = S.pickHtml();
    check('…its games: the times, Real\'s keys; a game starting in 2 minutes can\'t be picked (too late to read), the others can', /IND @ CLE/.test(h) && /BOS @ DAL/.test(h) && /LAL @ NOP<\/b><span class="dim">starting — too late to read/.test(h) && (h.match(/data-act="pickTog"/g) || []).length === 2 && !odd(h), h.slice(0, 400));
    click(S, 'pickTog', { k: 'nba:501' }); click(S, 'pickTog', { k: 'nba:503' });
    check('…a tap picks one; a game too close to its start is never picked', S.view.pick.sel.map(g => g.key).join() === 'nba:501');
    click(S, 'pickSport', { s: 'nhl' }); await sleep(30);
    h = S.pickHtml();
    check('…another sport: its own day list (one more GET); a finished game can\'t be picked', R.fetched.filter(p => /day\/next/.test(p)).length === 2 && /BOS @ TOR/.test(h) && /NYR @ NJD<\/b><span class="dim">final/.test(h) && oddsRead.every(k => /^(?:overUnder|pointSpread|spreadTeamId)$/.test(k)));
    click(S, 'pickTog', { k: 'nhl:701' });
    h = S.pickHtml();
    const cost = S.pickCost(S.view.pick.sel);
    check('…the picked games across sports, what reading them would cost (two deep readings 3 hours away: $2.40), today\'s spend and budget', S.view.pick.sel.length === 2 && cost.n === 2 && Math.abs(cost.usd - 2.4) < 1e-9 && /About \$2\.40 to read the 2 not read yet/.test(h) && /spent today \$0\.00 of \$50\.00/.test(h), cost);
    for (let i = 0; i < 20; i++) S.view.pick.sel.push({ key: `nba:9${i}`, sport: 'nba', id: 90 + i, label: 'X @ Y', start: START });
    S.view.pick.sel.length = S.MULTI_MAX;
    click(S, 'pickTog', { k: 'nba:502' });
    check(`…${16} games a list at most`, S.view.pick.sel.length === S.MULTI_MAX && !S.view.pick.sel.some(g => g.key === 'nba:502'));
    S.view.pick.sel = S.view.pick.sel.slice(0, 2);
    click(S, 'pickTog', { k: 'nba:502' });
    // Read them: saved, the view on the list; the background reads the games one at a time — automatic readings off
    click(S, 'pickRead');
    const L = S.multiAll();
    check('"Read them": the list saved (its games, labels, starts), the panel on the list', L.length === 1 && L[0].games.map(g => g.key).join() === 'nba:501,nhl:701,nba:502' && L[0].games.every(g => g.label && g.start === START) && S.view.multi === L[0].id && !S.view.pick);
    const job = S.multiNext();
    check('…its queue is the list: the first game not read, src pick, the list\'s group', !!job && job.key === 'nba:501' && job.src === 'pick' && job.group === `multi:${L[0].id}`, job);
    // (1.67.0 (a): a list's games are read up to 4 at once now — one at a time is the pace after Claude asks to slow down, set here so
    //  these checks still follow one game; the games side by side are tests/v167a_unit.js's)
    if (S.mpState) { S.mpState.lv = 2; S.mpState.at = Date.now() + 3600e3; }
    const n0 = R.claude.length; S.BGQ.restUntil = 0; R.st.bgRest = null;
    const out = await S.bgTick();
    const rec = R.st['pred:nba:501'];
    check('…read in full with automatic readings off: saved as the game\'s pre-game reading, marked for the list ("pick"), two Claude calls', !!out && !!rec && rec.kind === 'pre' && rec.auto === 'pick' && R.claude.length - n0 === 2, rec && { kind: rec.kind, auto: rec.auto, calls: R.claude.length - n0 });
    check('…the next one is the next game of the list (one at a time)', S.multiNext()?.key === 'nhl:701' && !R.st['pred:nhl:701']);
    S.multiStop(L[0].id);
    check('Stop: nothing more of the list is read (the queue empty), the view says stopped and offers to read the rest', S.multiNext() === null && /not read — stopped/.test(S.multiHtml()) && /data-act="multiResume"/.test(S.multiHtml()));
    S.BGQ.restUntil = 0; R.st.bgRest = null;
    check('…a tick reads nothing', (await S.bgTick()) === null && !R.st['pred:nhl:701']);
    S.multiResume(L[0].id);
    check('Resume: the rest is read again', S.multiNext()?.key === 'nhl:701');
    for (let i = 0; i < 2; i++) { S.BGQ.restUntil = 0; R.st.bgRest = null; await S.bgTick(); }
    check('…both read (NHL, NBA), the list done', !!R.st['pred:nhl:701'] && !!R.st['pred:nba:502'] && R.st['pred:nhl:701'].auto === 'pick' && S.multiNext() === null);
    const mv = S.multiHtml();
    check('the list\'s view: each game with who wins and its projected score, the best picks across the games, the combos — no NaN, no odds word (1.53: main lines, props too; before it team picks only)', (V153 ? /Best (?:team )?picks across the games/.test(mv) && /data-act="multiAlt"/.test(mv) : /Best team picks across the games/.test(mv) && !/player_props|Points Over|class="badge2">prop/i.test(mv)) && /Combos across the games/.test(mv) && (mv.match(/class="row"/g) || []).length >= 3 && !odd(mv) && !/odds:|moneyline \+|\bvalue\b|fair price/i.test(mv.replace(/No odds, no prices|\(no odds\)|No odds\./g, '')), mv.slice(0, 600));
    check('…GET only to Real, POST only to Anthropic (and Edge, none here: no key)', [...R.methods].join() === 'GET' && R.posts.every(p => p.method === 'POST' && /^https:\/\/api\.anthropic\.com\//.test(p.url)), [...R.methods]);
    // a game read already is never read again; a failed one is tried again only on a tap
    check('a game with a reading is never read again for a list (multiMay)', !S.multiMay('nba', 501) && !S.multiMay('nhl', 701));
    R.st.bgRead = { ...(R.st.bgRead || {}), 'nba:503': { st: 'failed', why: 'claude', n: 1, at: Date.now() } };
    check('…a reading that failed with Claude is not tried again by itself', !S.multiMay('nba', 503));
    R.st.bgRead['nba:503'] = { st: 'skipped', why: 'opened', at: Date.now() };
    check('…one the background passed over because you opened it is (you picked it)', S.multiMay('nba', 503));
    // the budget: spent → the list waits and says why
    const spent0 = R.st.spend; R.st.spend = { [new Date().toLocaleDateString('en-CA')]: 49.9 };
    check('the whole budget is the list\'s: at $49.90 of $50 still open (games starting together stop at 85%)', S.spend() === 49.9 && S.bgGate('pick', { sign: false }) === '' && S.bgGate('together', { sign: false }) !== '', { spend: S.spend() });
    R.st.spend = { [new Date().toLocaleDateString('en-CA')]: 50 };
    S.multiPut({ id: 'mB', made: Date.now(), games: [{ key: 'nba:503', sport: 'nba', id: 503, label: 'LAL @ NOP', start: START }] });
    const gB = S.multiGames(S.multiGet('mB'))[0];
    check('…spent: the list\'s gate shut ("budget"), its unread games say why — no read, no Claude call', S.bgGate('pick', { sign: false }) === 'budget' && /today's budget is spent/.test(gB.state), gB.state);
    R.st.spend = spent0;
    check('no problem noted', !Object.values(S.diag.items).some(x => /crash|failed/i.test(x.kind)), Object.values(S.diag.items).map(x => x.kind));
  }
  // ── 4. the review's findings (1.33 review — each check fails on the build before them) ──────────────────────────────────────────────
  {
    const R = await tab({ doc: stubDoc() }), S = R.S, st = R.st, now = Date.now();
    const at = (h, m = 0) => now + h * 3600e3 + m * 60000;
    S.multiPut({ id: 'mFar', made: now - 1000, games: [{ key: 'nba:501', sport: 'nba', id: 501, label: 'IND @ CLE', start: at(20) }] });
    S.multiPut({ id: 'mNear', made: now, games: [{ key: 'nba:502', sport: 'nba', id: 502, label: 'BOS @ DAL', start: at(1) }, { key: 'nhl:701', sport: 'nhl', id: 701, label: 'BOS @ TOR', start: at(0, 6) }] });
    check('the soonest start first, across the lists — a list of games a day away made earlier waits; a game 6 minutes from its start is not taken (8 now, as games starting together)', S.multiNext()?.key === 'nba:502' && S.MULTI_LEAD === 8 * 60000, S.multiNext());
    const pg = m => S.pickGameState({ ...mkGame(503, 'nba', at(0, m)), start: at(0, m) }, 'nba');
    check('…nor offered in the picker', !pg(6).ok && pg(9).ok, [pg(6), pg(9)]);
    // the game on screen is the panel's (Predict reads it) — the list reads it only while you look at the list or the picker
    Object.assign(S.cur, { key: 'nba:502', offPage: false, phase: 'ready' }); S.view.multi = null; S.view.pick = null;
    // 1.63: with automatic readings off and nothing read for it, nothing else will read the game on screen — the list does (it used to wait for the start)
    const auto0 = S.settings.auto; S.settings.auto = true;
    const onScr = S.multiMay('nba', 502); S.view.multi = 'mNear'; const onList = S.multiMay('nba', 502); S.cur.phase = 'busy'; const busy = S.multiMay('nba', 502);
    check('the game the panel shows is never read for a list behind its (automatic) reading — only while you look at the list or the picker, never while the panel reads it', !onScr && onList && !busy, { onScr, onList, busy });
    S.settings.auto = false; S.view.multi = null; S.cur.phase = 'ready'; const offFree = S.multiMay('nba', 502); S.cur.phase = 'busy'; const offBusy = S.multiMay('nba', 502);
    check('…with automatic readings off and nothing read for it (1.63), the list reads it — never while the panel reads it', offFree && !offBusy, { offFree, offBusy });
    S.settings.auto = auto0; S.cur.phase = 'ready';
    Object.assign(S.cur, { key: null, phase: 'idle' }); S.view.multi = null;
    // Stop in one tab, Resume in another
    const B = (await tab({ st })).S;
    S.multiStop('mNear');
    check('Stop: no tab reads the list', S.multiNext()?.key === 'nba:501' && B.multiNext()?.key === 'nba:501');
    B.multiResume('mNear');
    check('…Resume in another tab: this one reads it again (a list\'s stop is the stored one)', S.multiNext()?.key === 'nba:502' && !S.multiStopped(S.multiGet('mNear')));
    // a game taken out of its list while it is read for it
    const mk = (key, group) => ({ key, sport: key.split(':')[0], id: +key.split(':')[1], src: 'pick', group, ctl: new AbortController(), step: 's', why: null, claude: false });
    const r1 = mk('nba:502', 'multi:mNear'); S.BGQ.run = r1; st.bgLease = null;
    S.bgStep(r1, 'Reading the game'); const kept = !r1.ctl.signal.aborted;
    const L0 = S.multiGet('mNear'); S.multiPut({ ...L0, games: L0.games.filter(g => g.key !== 'nba:502') });
    S.bgStep(r1, 'Reading more');
    check('a game taken out of its list while it is read for it stops at its next step', kept && r1.ctl.signal.aborted && r1.why === 'stopped', { kept, why: r1.why });
    S.BGQ.run = null; st.bgLease = null; S.multiPut(L0);
    // "Save" after "Edit games" keeps a stopped list stopped
    S.multiStop('mNear'); S.pickOpen('mNear'); await sleep(20);
    S.view.pick.sel = S.view.pick.sel.filter(g => g.key !== 'nhl:701').concat([{ key: 'nba:501', sport: 'nba', id: 501, label: 'IND @ CLE', start: at(20) }]);
    click(S, 'pickRead');
    check('"Save" after "Edit games" keeps a list you stopped stopped — "Read the rest" reads it', !!S.multiGet('mNear').stop && S.multiNext()?.group === 'multi:mFar' && /data-act="multiResume"/.test(S.multiHtml()), S.multiNext());
    S.multiResume('mNear');
    // the board's Stop and a list's reading of a game the two share
    st['bgGroup:nba:X'] = { keys: ['nba:502'], at: now };
    const r2 = mk('nba:502', 'multi:mNear'); S.BGQ.run = r2; S.bgStop('bgGroup:nba:X');
    check('the board\'s Stop never cuts off a list\'s reading of a game the two share', !r2.ctl.signal.aborted);
    S.BGQ.run = null;
    // run(): a list's reading of the game stops only once the panel reads it; with Claude, it is the one kept
    Object.assign(S.cur, { watch: { id: 502, sport: 'nba' }, key: 'nba:502', gameId: 502, sport: 'nba', path: null, offPage: false });
    S.view.multi = null; S.view.pick = null;
    const r3 = mk('nba:502', 'multi:mNear'); S.BGQ.run = r3;
    await S.run(false);
    check('run() with automatic readings off: a list\'s reading of the game on screen goes on (it used to stop it before run() knew it would read nothing)', !r3.ctl.signal.aborted && S.cur.phase === 'ready' && S.listRun('nba:502') === r3);
    S.mount(); S.view.open = true; S.render();
    check('…the panel says the list reads it — Predict reads it here instead while it is still gathered', S.ui.body.innerHTML.includes(S.LIST_TXT) && /Predict reads it here instead/.test(S.ui.body.innerHTML) && /data-act="refresh"/.test(S.ui.body.innerHTML));
    r3.claude = true; S.render();
    check('…once it is with Claude, no Predict (it would pay for the game twice)', S.ui.body.innerHTML.includes(S.LIST_TXT) && !/data-act="refresh"/.test(S.ui.body.innerHTML));
    S.settings.auto = true; const n0 = R.claude.length;
    await S.run(false);
    check('…with automatic readings on and the list\'s reading with Claude: the panel starts no reading of its own (no Claude call), the list\'s is kept', !r3.ctl.signal.aborted && R.claude.length === n0 && S.cur.phase === 'ready' && !st['pred:nba:502']);
    r3.claude = false;
    await S.run(false);
    check('…still gathering: it stops once run() has passed its checks, and the panel reads the game', r3.ctl.signal.aborted && r3.why === 'opened' && !!st['pred:nba:502'] && st['pred:nba:502'].auto !== 'pick', { why: r3.why, saved: !!st['pred:nba:502'] });
    S.BGQ.run = null; S.settings.auto = false; Object.assign(S.cur, { watch: null, key: null, phase: 'idle' });
    // a list's reading is a pre-game one only
    check('a list\'s reading is the game\'s pre-game one only — never an in-game reading, nor a "First look" made in-game', S.multiRec({ pre: { at: 1 }, live: { at: 2 } })?.at === 1 && S.multiRec({ live: { at: 2 } }) === null && S.multiRec({ pre: { at: 1, live: { away: 1 } } }) === null);
    // Copy legs copies the combo tapped — or nothing once the list was rebuilt without it
    let clip = null; const C = load(NAMES0, { settings: { totalsHigh: false, minConf: T, learn: true } }, { clipboard: t => { clip = t; } });
    const games = ['nba', 'nhl', 'soccer'].map((sp, i) => ({ key: `${sp}:${100 + i}`, sport: sp, id: 100 + i, label: readings[sp].label, start: START, rec: readings[sp] }));
    const cb = C.multiBuild(games, T).combos;
    check('a combo card names its combo by its legs (Copy legs), never by its place in the list', cb.length >= 2 && cb.every(x => S.multiSig(x, games) === x.legs.map(l => `${games[l.gi].key}/${l.ref}`).join(',')) && new Set(cb.map(x => S.multiSig(x, games))).size === cb.length);
    void clip;
    // the picker from 🔧, the notice's tap, a day list Tampermonkey won't keep, tomorrow on a clock change
    S.view.diag = true; S.view.record = true; S.pickOpen(); await sleep(20);
    check('🎯 from 🔧 or 📈 shows the picker (bgWatch and bgDraw stop on them)', !!S.view.pick && !S.view.diag && !S.view.record);
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('…the results notice\'s tap leaves the picker and the list for the game\'s Results', /view\.settings = view\.record = view\.diag = false; view\.board = null; view\.pick = view\.multi = null; (view\.slip = false; )?view\.tab = 'results'/.test(src));
    const k = `slate:${S.view.pick.sport}:${S.pickDay(0)}`, gets = () => R.fetched.filter(p => /day\/next/.test(p)).length;
    delete st[k]; const g0 = gets(); S.pickWake(); await sleep(20); delete st[k]; S.pickWake(); await sleep(20); delete st[k]; S.pickWake(); await sleep(20);
    check('a day list Tampermonkey won\'t keep is asked again at most once a minute by itself (it was every 5 s)', gets() - g0 === 0 || gets() - g0 === 1, gets() - g0);
    S.view.pick = null;
    const sk0 = skew; skew += Date.parse('2026-11-01T04:30:00Z') - Date.now();
    const fallBack = S.pickDay(1); skew += Date.parse('2027-0314T04:30:00Z'.replace('0314', '03-14')) - Date.now(); const springFwd = S.pickDay(1); skew = sk0;
    check('"Tomorrow" is the next calendar day on a clock change too', fallBack === '2026-11-02' && springFwd === '2027-03-14', { fallBack, springFwd });
    check('GET only to Real', [...R.methods].join() === 'GET', [...R.methods]);
  }
  { // a failed read of the lists is never "no lists": nothing is written over them
    let fail = false;
    const base = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, model: 'claude-sonnet-5-5', open: true, pinned: true } };
    const st = new Proxy(base, { get(t, k) { if (k === 'multi' && fail) throw new Error('storage'); return t[k]; } });
    const R = await tab({ st }), S = R.S;
    S.multiPut({ id: 'a', made: Date.now(), games: [{ key: 'nba:501', sport: 'nba', id: 501, label: 'IND @ CLE', start: START }] });
    S.multiPut({ id: 'b', made: Date.now(), games: [{ key: 'nba:502', sport: 'nba', id: 502, label: 'BOS @ DAL', start: START }] });
    fail = true;
    const ok = S.multiPut({ id: 'c', made: Date.now(), games: [{ key: 'nba:503', sport: 'nba', id: 503, label: 'LAL @ NOP', start: START }] });
    S.view.multi = 'a'; click(S, 'multiDel');
    fail = false;
    check('a read of the lists Tampermonkey refused: no list saved over them, Delete writes nothing — both lists still there, the problem noted', ok === false && S.multiAll().map(s => s.id).sort().join() === 'a,b' && Object.values(S.diag.items).some(x => /Could not read your games lists/.test(x.kind)), S.multiAll().map(s => s.id));
  }
  { // a list's game keeps its combos' simulation through its review — its same-game pairs stay; without a list it is dropped as in 1.32
    for (const listed of [true, false]) {
      const store = { settings: { totalsHigh: false, minConf: T, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
      const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
      const PER = [['1st', 30, 26], ['2nd', 29, 27], ['3rd', 30, 25], ['4th', 29, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
      const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 118, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' } };
      const STATS = { playerBoxScores: [{ teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum', displayName: 'Jayson Tatum' }, statValues: sv({ min: 37, pts: 30 }) }], gameBoxScore: { periods: PER, teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '16/40', reb: 46 }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };
      const fetch = async url => { const p = new URL(url).pathname, body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? STATS : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
      const X = load(['gradeOne', 'wrappedFetch', 'multiPut', 'multiBuild'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
        claude: () => ({ picks: [], projections: [], misses: [], reads: [], summary: 's', playbook: [] }) });
      await X.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      if (listed) X.multiPut({ id: 'g', made: Date.now(), games: [{ key: 'nba:78', sport: 'nba', id: 78, label: 'BOS @ DAL', start: START }, { key: 'nhl:101', sport: 'nhl', id: 101, label: readings.nhl.label, start: START }] });
      const s = { ...deep(readings.nba), at: Date.now() - 4 * 3600e3 }; store['pred:nba:78'] = s;
      const ok = await X.gradeOne('pred:nba:78', s), after = store['pred:nba:78'];
      const pairs = recs => X.multiBuild([{ key: 'nba:78', sport: 'nba', id: 78, label: 'BOS @ DAL', start: START, rec: recs }, { key: 'nhl:101', sport: 'nhl', id: 101, label: readings.nhl.label, start: START, rec: readings.nhl }], T).combos.reduce((n, x) => n + x.legs.filter(l => l.gi === 0).length - 1 > 0 ? n + 1 : n, 0);
      if (listed) check('a games list\'s game reviewed: its combos\' simulation kept — its same-game pairs still priced after the review', ok && !!after.graded && !!after.sgp?.prep && pairs({ ...after, sport: 'nba' }) > 0, { ok, prep: !!after.sgp?.prep });
      else check('…a game no list holds: dropped at the review, as in 1.32', ok && !!after.graded && !after.sgp?.prep);
    }
  }
  { // (1.33's review) no function is declared twice at the script's top level — the picker's own pickState once replaced the tracker's (hoisting: the last one wins), and every ✓ / ✗ after the final went with it
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    const names = [...src.matchAll(/^  (?:async )?function ([A-Za-z0-9_$]+)/gm)].map(m => m[1]), dup = names.filter((n, i) => names.indexOf(n) !== i);
    check('no top-level function declared twice', !dup.length, dup);
    const X = load(['pickState', 'pickGameState']);
    check("the tracker's pickState is the one the script calls (t, game, alt, sport)", /^function pickState\(t, game/.test(String(X.pickState)), String(X.pickState).slice(0, 60));
    check("the picker's game state has its own name", /^function pickGameState\(x, sport\)/.test(String(X.pickGameState)));
  }
  done();
})();
