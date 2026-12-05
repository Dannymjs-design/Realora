// 1.28 — "have the feature to cancel the reading and able to go in settings while its being read" (the user, Dec 3 2026). A reading can
// be cancelled at any point: Real's reads stop at once (in flight too), collect() goes no further and keeps nothing as the game's full read,
// Claude's call is aborted, nothing of the reading is saved, what a Claude step cost is counted as it returns (a call cut off in flight: the
// estimate of its input), the reading on screen stays (else "Reading cancelled"), and an automatic reading cancelled is not started again
// by itself for that game and stage until Refresh. ⚙ opens while a reading is made and is patched in place, never rebuilt under your typing;
// a key removed there mid-read stops it at the 'nokey' screen. Settings are written per key across tabs. Real here is a stand-in (GET only).
const { load, check, done } = require('./_script');
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: a test can move it on past the 3-minute spacing of automatic readings)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 4000) => { const t0 = realNow(); while (!fn()) { if (realNow() - t0 > ms) return false; await sleep(2); } return true; };
const today = () => new Date().toLocaleDateString('en-CA');

const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const preGame = id => ({ id, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null });
const liveGame = id => ({ ...preGame(id), status: 'inprogress', dateTime: new Date(Date.now() - 90 * 60000).toISOString(), period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 78 });
const READ = { summary: 's', winner: { team: 'Cleveland Cavaliers', win_probability: 66, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 },
  team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: x', risk_clear: 70 }], player_props: [], player_projections: [],
  key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const SAVED = id => ({ at: Date.now() - 3600e3, ver: '1.27.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: preGame(id).dateTime, pred: JSON.parse(JSON.stringify(READ)), autoUpdates: 0, driftUpdates: 0 });
const NAMES = ['run', 'cur', 'view', 'wrappedFetch', 'cancelRead', '~staticMemo', '~curRun', '~runToken', '~collectToken', '~lastAutoRun', 'declinedHas', 'watchMode', 'liveCheck', 'spend', 'settings', 'saveSettings', 'setNow', 'keyNow',
  'inputCostEst', 'claudeJson', 'callClaude', 'collect', 'render', 'mount', 'onClick', 'edgeChange', 'CANCELLED_TXT', 'diag', 'settingsHtml', 'predHtml', 'gradeOne', 'realGetRaw',
  'activate', 'declineAuto', 'settleOpen', 'trayLive', 'trayEnded', 'pauseRead', 'resumeRead'];
/** Enough of a DOM for the panel (a shadow root with its head, body and card; the settings view inside the body, and its spots): `body`
 *  counts how often it was drawn whole (`sets`). */
const mkEl = () => { const el = { _h: '', sets: 0, kids: new Map(), style: {}, scrollTop: 0, value: '',
  get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.sets++; this.kids = new Map(); },
  get textContent() { return this._h.replace(/<[^>]*>/g, ''); }, set textContent(v) { this._h = String(v); this.sets++; },
  addEventListener() {}, appendChild() {}, contains: () => true, querySelectorAll: () => [],
  querySelector(sel) {
    if (sel === ':scope > [data-view="settings"]') { if (!this._h.startsWith('<div data-view="settings">')) return null; if (!this.kids.has(sel)) { const k = mkEl(); k._h = this._h; this.kids.set(sel, k); } return this.kids.get(sel); }
    if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDom = () => { const head = mkEl(), body = mkEl(), card = mkEl(), root = mkEl();
  root.querySelector = sel => (sel === '.head' ? head : sel === '.body' ? body : sel === '.card' ? card : null);
  return { body, doc: { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } } }; };
/** The stand-in timers: Real's spacing and the script's short waits run at once; the long waits (8 s and more) never fire — except
 *  realGetRaw's 12 s wait for a sign-in, which a signed-out tab (o.signedOut) needs to end ('no-headers', then the run waits for Real). */
const quickWait = () => /\b(throttle|sleepFor)\b/.test(new Error().stack || ''); // (1.28 final) Real's spacing and a Claude retry's wait always run at once, however long — a deep reading's spacing runs ahead of this clock, and a dropped wait left the test stopped partway
const TIMERS = (fn, ms) => (ms >= 8000 && !quickWait() ? 0 : setTimeout(fn, Math.min(ms, 3)));
const SIGNED_OUT_TIMERS = (fn, ms) => (ms === 12000 ? setTimeout(fn, 2) : TIMERS(fn, ms));
const signIn = R => R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a request: the panel reads with it)

/** A tab with a stand-in Real (every GET answered locally; a path matching R.hold never answers until its read is aborted) and a stand-in Claude. */
async function tab(o = {}) {
  const st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true }, ...(o.store || {}) };
  const R = { fetched: [], aborted: [], claude: [], claudeAborted: 0, hold: o.hold || null, methods: new Set() };
  let heldNow; R.held = new Promise(r => { heldNow = r; });
  const f = (url, init = {}) => {
    const p = new URL(url).pathname; R.fetched.push(p); R.methods.add(init.method || 'GET');
    if (R.hold && R.hold.test(p)) { heldNow(p); return new Promise((res, rej) => init.signal && init.signal.addEventListener('abort', () => { R.aborted.push(p); rej(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })); })); }
    const body = o.body ? o.body(p) : /\/light$/.test(p) ? { game: R.game } : {};
    if (body && body.__status) return Promise.resolve({ status: body.__status, ok: false, headers: { get: () => null }, json: async () => ({}) });
    return Promise.resolve({ status: 200, ok: true, headers: { get: () => null }, json: async () => body });
  };
  R.game = o.game;
  R.st = st;
  R.S = load(NAMES, st, { fetch: f, doc: o.doc, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: o.signedOut ? SIGNED_OUT_TIMERS : TIMERS,
    claude: (body, req) => { R.claude.push({ body, req }); const was = req.onabort; req.onabort = () => { R.claudeAborted++; if (was) was(); }; const step1 = /^You are a sharp/.test(body.system); return o.claude ? o.claude(step1, body, R) : READ; } });
  if (!o.signedOut) await signIn(R); // (o.signedOut: Real's page hasn't signed a request on this tab yet)
  R.fetched.length = 0;
  if (o.game) Object.assign(R.S.cur, { key: `nba:${o.game.id}`, gameId: o.game.id, sport: 'nba', watch: { id: o.game.id, sport: 'nba' }, preds: { pre: null, live: null, half: null, live2: null } });
  return R;
}
const spentOf = R => (R.st.spend || {})[today()] || 0;
const near = (a, b) => Math.abs(a - b) < 1e-12;
const predKeys = st => Object.keys(st).filter(k => /^pred:/.test(k));

(async () => {
  // ---- 1. cancelled while Real is being read: the reads stop (the one in flight too), nothing is kept as the game's full read, nothing saved
  { const A = await tab({ game: preGame(501), hold: /\/players$/ });
    const pr = A.S.run(false); // (the reading opening a game: automatic)
    await A.held;
    check('a reading being gathered has its Cancel: the run is known (its stage too) while the panel says it is busy', A.S.cur.phase === 'busy' && A.S.curRun && A.S.curRun.group === 'pre', A.S.curRun && A.S.curRun.group);
    const before = A.fetched.length;
    A.S.cancelRead();
    await pr; await sleep(30);
    check('Cancel stops Real\'s reads at once: the one in flight is aborted and nothing more is asked for', A.aborted.includes(`/games/501/sport/nba/players`) && A.fetched.length === before, { aborted: A.aborted, readAfter: A.fetched.slice(before) });
    check('…nothing of it is kept as this game\'s full read (no staticMemo), nothing is saved, Claude never asked', A.S.staticMemo === null && predKeys(A.st).length === 0 && A.claude.length === 0, { memo: !!A.S.staticMemo, saved: predKeys(A.st), claude: A.claude.length });
    check('…the panel says so (no reading to fall back on): "Reading cancelled — nothing was saved", never "cancelled" on its own; the run is over', A.S.cur.phase === 'ready' && A.S.cur.step === A.S.CANCELLED_TXT && !A.S.curRun && !/^cancelled$/.test(A.S.cur.error || ''), { phase: A.S.cur.phase, step: A.S.cur.step });
    check('…and no "Prediction failed" in the problem log', !Object.values(A.S.diag.items).some(x => /Prediction failed/.test(x.kind)), Object.values(A.S.diag.items).map(x => x.kind));
    // opened again (activate → run(false)): the cancelled automatic reading is not started again by itself
    A.hold = null; const n0 = A.fetched.length;
    await A.S.run(false);
    check('the cancelled automatic reading is not started again when the game is opened again: one look at the game, no gathering, no Claude', A.claude.length === 0 && A.fetched.length - n0 === 1 && A.S.cur.phase === 'ready' && /You cancelled the automatic reading/.test(A.S.cur.step), { reads: A.fetched.slice(n0), step: A.S.cur.step });
    // Predict / Refresh clears it, and a reading made in full is counted once (each Claude call as it returned — never again at the end)
    const pr2 = A.S.run(true);
    check('…Predict / Refresh clears it (this game\'s automatic readings may start again)', !A.S.declinedHas('nba:501', 'pre'));
    await pr2;
    const saved = A.st['pred:nba:501'];
    check('a reading made in full is saved, and today\'s spend is its cost once — each Claude call counted as it returned (claudeJson), never again at the end', !!saved && A.claude.length === 2 && saved.cost > 0 && near(spentOf(A), saved.cost) && near(saved.cost, 2 * 12e-6), { spent: spentOf(A), cost: saved && saved.cost });
    check('only GETs went to Real', [...A.methods].every(m => m === 'GET'), [...A.methods]); }

  // ---- 2. cancelled while Claude reads (step 1): the call is aborted, nothing saved; only the estimate of its input is counted
  { const B = await tab({ game: preGame(502), claude: step1 => (step1 ? { __hold: true } : READ) });
    const pr = B.S.run(true);
    await until(() => B.claude.length === 1);
    B.S.cancelRead(); await pr; await sleep(10);
    const est = B.S.inputCostEst(B.claude[0].body, 'claude-sonnet-5-5');
    check('cancelled while Claude reads the game: the call to Claude is aborted (Tampermonkey\'s handle), step 2 never sent, nothing saved', B.claudeAborted === 1 && B.claude.length === 1 && predKeys(B.st).length === 0, { aborted: B.claudeAborted, calls: B.claude.length });
    check('…what it may still be billed is counted: the estimate of its input (~3.5 characters a token at the model\'s rate), nothing for an answer that never came', est > 0 && near(spentOf(B), est), { spent: spentOf(B), est });
    check('…"Reading cancelled" on the ready screen (no reading saved before)', B.S.cur.phase === 'ready' && B.S.cur.step === B.S.CANCELLED_TXT, B.S.cur.step);
    check('…a cancelled Refresh declines its stage too (a reading the user stopped isn\'t started again by itself)', B.S.declinedHas('nba:502', 'pre')); }

  // ---- 3. cancelled while Claude picks (step 2): step 1's cost stays counted, the reading is not saved without its picks, the old one stays up
  { const B = await tab({ game: preGame(503), store: { 'pred:nba:503': SAVED(503) }, claude: step1 => (step1 ? READ : { __hold: true }) });
    B.S.cur.preds = { pre: B.st['pred:nba:503'], live: null, half: null, live2: null };
    const at0 = B.st['pred:nba:503'].at;
    const pr = B.S.run(true);
    await until(() => B.claude.length === 2);
    check('Refresh on a game with a reading: busy, the reading stays up with its working line and the Cancel in it', B.S.cur.phase === 'busy' && /<div class="working">[^]*data-act="cancelRead"[^]*<\/div>/.test(B.S.predHtml()) && !/data-act="refresh"/.test(B.S.predHtml()), (B.S.predHtml().match(/<div class="working">.{0,200}/) || [''])[0]);
    B.S.cancelRead(); await pr; await sleep(10);
    const est2 = B.S.inputCostEst(B.claude[1].body, 'claude-sonnet-5-5');
    check('cancelled while Claude picks: nothing saved — the reading before it is untouched (never a reading without its picks)', B.st['pred:nba:503'].at === at0 && !B.st['pred:nba:503'].picksError && predKeys(B.st).length === 1, { at: B.st['pred:nba:503'].at === at0, picksError: B.st['pred:nba:503'].picksError });
    check('…step 1 (finished) stays counted, plus the estimate of step 2\'s input; nothing twice', near(spentOf(B), 12e-6 + est2), { spent: spentOf(B), want: 12e-6 + est2 });
    check('…the reading on screen stays: back to it, done (no "cancelled" anywhere)', B.S.cur.phase === 'done' && B.S.cur.data && B.S.cur.data.at === at0 && !/cancelled/i.test(B.S.predHtml().replace(/<[^>]+>/g, ' ')), B.S.cur.phase);
    check('…and the picks step\'s abort never reaches the problem log as "Picks step failed"', !Object.values(B.S.diag.items).some(x => /Picks step failed|Prediction failed/.test(x.kind)), Object.values(B.S.diag.items).map(x => x.kind)); }

  // ---- 4. the halftime look cancelled: the live check doesn't start it again; the watch list stops promising it; Refresh clears it
  { const D = await tab({ game: liveGame(504), store: { 'pred:nba:504': SAVED(504) }, claude: (step1, b, R) => (R.holdClaude ? { __hold: true } : READ) });
    D.holdClaude = true; D.S.cur.preds = { pre: D.st['pred:nba:504'], live: null, half: null, live2: null }; D.S.cur.game = D.game; D.S.cur.gameAt = Date.now(); D.S.cur.data = D.st['pred:nba:504'];
    check('before: the reading the halftime look starts from promises it', D.S.watchMode(D.S.cur.preds.pre) === 'promise', D.S.watchMode(D.S.cur.preds.pre));
    await D.S.liveCheck();
    check('past halfway the live check starts the halftime look by itself (a run of stage "half")', !!D.S.curRun && D.S.curRun.group === 'half', D.S.curRun && D.S.curRun.group);
    await until(() => D.claude.length === 1);
    D.S.cancelRead(); await sleep(30);
    check('…cancelled: back to the reading before it', D.S.cur.phase === 'done' && D.S.cur.data.at === D.st['pred:nba:504'].at && D.S.declinedHas('nba:504', 'half'), D.S.cur.phase);
    check('…the watch list no longer promises a second look at halftime', D.S.watchMode(D.S.cur.preds.pre) === '', D.S.watchMode(D.S.cur.preds.pre));
    skew += 4 * 60000; // (past the 3-minute spacing of automatic readings)
    const c0 = D.claude.length, la = D.S.lastAutoRun;
    await D.S.liveCheck(); await sleep(20);
    check('…a live check 4 minutes later doesn\'t start it again (and spends no automatic-reading slot on it)', !D.S.curRun && D.claude.length === c0 && D.S.lastAutoRun === la && D.S.cur.phase === 'done', { run: !!D.S.curRun, claude: D.claude.length - c0 });
    D.holdClaude = false;
    const pr = D.S.run(true);
    check('…Refresh clears it', !D.S.declinedHas('nba:504', 'half'));
    await pr; skew = 0; }

  // ---- 5. the key removed in ⚙ while Claude read the game: no step 2, the 'nokey' screen (never "no-key" on screen), nothing saved
  { const E = await tab({ game: preGame(505), claude: (step1, b, R) => { if (step1) { R.S.settings.apiKey = ''; R.S.saveSettings(); } return READ; } });
    await E.S.run(true);
    check('the key removed in ⚙ mid-read: step 2 is never sent, nothing is saved, and the panel goes to the "add your key" screen — never a raw "no-key"', E.claude.length === 1 && predKeys(E.st).length === 0 && E.S.cur.phase === 'nokey' && !/no-key/.test(E.S.cur.error || '') && !/no-key/.test(E.S.cur.step || ''), { calls: E.claude.length, phase: E.S.cur.phase, error: E.S.cur.error });
    check('…and it is not logged as a failed prediction', !Object.values(E.S.diag.items).some(x => /Prediction failed|Picks step failed/.test(x.kind)), Object.values(E.S.diag.items).map(x => x.kind)); }

  // ---- 6. ⚙ while a reading is made: drawn once, then patched — typing survives every render; Cancel there; only ⚙'s own actions redraw it
  { const { doc, body } = stubDom();
    const F = await tab({ game: preGame(506), doc, claude: (step1, b, R) => (step1 && R.holdClaude ? { __hold: true } : READ) });
    F.holdClaude = true;
    F.S.mount(); F.S.view.open = true; F.S.view.settings = true; F.S.render();
    const sv0 = body.querySelector(':scope > [data-view="settings"]');
    check('⚙ is drawn once when opened', body.sets === 1 && !!sv0, body.sets);
    sv0.querySelector('[data-set="minConf"]').value = '7'; // (half typed — not committed yet)
    const pr = F.S.run(true);
    await until(() => F.claude.length === 1);
    const sv1 = body.querySelector(':scope > [data-view="settings"]'), busy = sv1.querySelector('[data-busy]');
    check('…a whole reading\'s worth of step renders later the form was never rebuilt: the half-typed bar is still there', body.sets === 1 && sv1 === sv0 && sv1.querySelector('[data-set="minConf"]').value === '7', { draws: body.sets, value: sv1.querySelector('[data-set="minConf"]').value });
    check('…while its working line follows the reading (patched in place), says it carries on, and has Cancel', busy.sets > 1 && /Claude is reading the game/.test(busy.innerHTML) && /carries on while you're here — a new key or model is used for its Claude steps that haven't started yet/.test(busy.innerHTML) && /data-act="cancelRead"/.test(busy.innerHTML), busy.innerHTML.replace(/<[^>]+>/g, ' ').slice(0, 160));
    F.S.render(); F.S.render(); // (a live check, a review's render)
    check('…a live check\'s or a review\'s render patches too', body.sets === 1 && sv0.querySelector('[data-set="minConf"]').value === '7', body.sets);
    F.S.onClick({ target: { closest: () => ({ dataset: { act: 'cancelRead' } }) } }); // (Cancel, clicked in ⚙)
    await pr; await sleep(10);
    check('…Cancel in ⚙ stops the reading; ⚙ stays open with what was typed, the working line gone', F.S.cur.phase === 'ready' && F.S.view.settings && body.sets === 1 && busy.innerHTML === '' && sv0.querySelector('[data-set="minConf"]').value === '7' && predKeys(F.st).length === 0, { phase: F.S.cur.phase, draws: body.sets, busy: busy.innerHTML });
    F.S.edgeChange({ dataset: { edge: 'url' }, value: 'http://not-https.example' }); // (⚙'s own change: drawn again, with its message)
    check('…only ⚙\'s own actions draw it again (an Edge field)', body.sets === 2 && /has to start with https/.test(body.innerHTML), body.sets);
    // the wait body (first reading): Cancel, today's spend and ⚙
    F.S.view.settings = false; F.holdClaude = true; skew += 120000; // (the stand-in timers run 3 ms for Real's ~200 ms spacing: the clock moves on past what the first reading queued)
    const pr2 = F.S.run(true);
    await until(() => F.claude.length === 2);
    check('the first reading\'s wait screen has Cancel, today\'s spend and ⚙ (⚙ reachable while it is read)', /class="wait"/.test(body.innerHTML) && /Spent today \$\d+\.\d\d of \$50\.00/.test(body.innerHTML) && /data-act="cancelRead"[^]*data-act="settings"/.test(body.innerHTML), body.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-120));
    F.S.cancelRead(); await pr2; skew = 0;
    check('…and Cancel there ends it too', F.S.cur.phase === 'ready' && F.S.cur.step === F.S.CANCELLED_TXT && predKeys(F.st).length === 0, F.S.cur.phase); }

  // ---- 7. settings across tabs: each tab writes only what it changed
  { const store = { settings: { minConf: 60, apiKey: 'sk-ant-1', auto: true, learn: true, model: 'claude-sonnet-5-5', dailyBudget: 3 } };
    const A = load(['settings', 'saveSettings', 'setNow', 'keyNow'], store), B = load(['settings', 'saveSettings', 'setNow', 'keyNow'], store);
    B.settings.auto = false; B.settings.minConf = 70; B.saveSettings(); // (⚙ in tab B)
    A.settings.open = false; A.saveSettings(); // (tab A, opened before, collapses its panel)
    check('a tab opened before another tab\'s ⚙ change never puts it back when it saves (auto, the bar)', store.settings.auto === false && store.settings.minConf === 70 && store.settings.open === false && store.settings.apiKey === 'sk-ant-1', store.settings);
    A.settings.model = 'claude-opus-5-5'; B.settings.learn = false; B.saveSettings(); A.saveSettings();
    check('…two tabs changing different settings keep both', store.settings.model === 'claude-opus-5-5' && store.settings.learn === false && store.settings.auto === false, store.settings);
    B.settings.dailyBudget = 9; B.saveSettings(); A.settings.dailyBudget = 5; A.saveSettings();
    check('…the same setting changed in both: the later tab\'s own change wins', store.settings.dailyBudget === 5, store.settings.dailyBudget);
    B.settings.auto = true; B.saveSettings();
    check('setNow reads one setting afresh when another tab changed it (for the background reader); keyNow is that for the key', A.settings.auto === false && A.setNow('auto') === true && A.settings.auto === true && A.keyNow() === 'sk-ant-1', [A.settings.auto]); }

  // ---- 8. the review counts its own spend, once (unchanged), and passes no Cancel
  { const store2 = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const fetch2 = async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const R = load(['gradeOne', 'wrappedFetch'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: () => ({ picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: 'CLE -4.5', confidence: 66, result: 'loss', actual: 'CLE won by 4' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] }) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    store2['pred:nba:78'] = { at: Date.now() - 4 * 3600e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND'], h: ['CLE'] }, bar: 60, pred: { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    const ok = await R.gradeOne('pred:nba:78', store2['pred:nba:78']);
    check('the review still counts its own call, once (its addSpend unchanged)', ok && near((store2.spend || {})[today()] || 0, 12e-6), (store2.spend || {})[today()]); }

  // ---- 9. collect for the next unit: a background collect (o.bg, o.get) leaves the game on screen's alone; a cut-off box is never "no timeline"
  { const G = await tab({ game: preGame(507) });
    const seen = [];
    const fin900 = { id: 900, sport: 'nba', status: 'closed', isClosed: true, dateTime: new Date(Date.now() - 2 * 864e5).toISOString(), awayTeamId: 1, homeTeamId: 3 };
    const get = async (p, o) => { seen.push([p, !!(o && 'signal' in o)]); if (/\/games\/507\/sport\/nba\/light$/.test(p)) return { game: preGame(507) }; if (/\/teams\/1\/sport\/nba\/recentgames$/.test(p)) return { games: [fin900] }; if (/\/games\/900\/sport\/nba\/momentum$/.test(p)) return { game: fin900 }; return null; }; // (900's box never comes)
    const tok = G.S.collectToken;
    const d = await G.S.collect(507, 'nba', () => {}, { bg: true, get });
    check('a background collect reads through the read function it is given (path, { signal }) and leaves collectToken and staticMemo alone', !!d && d.game.id === 507 && seen.length > 5 && seen.every(x => x[1]) && G.S.collectToken === tok && G.S.staticMemo === null && G.fetched.length === 0, { reads: seen.length, token: G.S.collectToken - tok, memo: !!G.S.staticMemo });
    check('…a finished game whose box didn\'t come is never kept as "no timeline" for good (it is read again next time)', !('flow2:nba:900' in G.st), G.st['flow2:nba:900']);
    const ctl = new AbortController(); let n = 0;
    const get2 = async p => { n++; if (n === 4) ctl.abort(); return /\/light$/.test(p) ? { game: preGame(507) } : null; };
    let err = null; try { await G.S.collect(507, 'nba', () => {}, { bg: true, get: get2, signal: ctl.signal }); } catch (e) { err = e; }
    check('…and its own Cancel (o.signal) stops it with "cancelled" at the next stage — no read after it', err && err.message === 'cancelled' && n <= 5, { err: err && err.message, reads: n }); }
  // ---- 10. (review) a reading cancelled before it knew its stage ('open'): settled at the game's next sighting, so neither the live check
  //      nor the watch list takes it for another stage — the halftime look it would have been is not made by itself
  { const A = await tab({ game: liveGame(601), hold: /\/light$/ }); // (3rd quarter, no reading yet: opening it would make the halftime look)
    const pr = A.S.run(false); // (activate's run)
    await A.held;
    const was = { phase: A.S.cur.phase, group: A.S.curRun && A.S.curRun.group };
    A.S.cancelRead();
    check('(review) cancelled while it checked the game: its stage isn\'t known yet — "open", which stands for every stage until the game is seen', was.phase === 'busy' && was.group === null && A.S.declinedHas('nba:601', 'half') && A.S.declinedHas('nba:601', 'live'), was);
    await pr; A.hold = null; skew += 4 * 60000;
    const la = A.S.lastAutoRun;
    await A.S.liveCheck(); await until(() => !A.S.curRun, 3000); await sleep(30); // (a reading it started would run to its end here)
    check('…the live check reads the game, settles it as the halftime look and doesn\'t make it (nor spends an automatic-reading slot on it)', A.claude.length === 0 && !A.S.curRun && A.S.lastAutoRun === la && predKeys(A.st).length === 0 && A.S.declinedHas('nba:601', 'half') && !A.S.declinedHas('nba:601', 'live'), { claude: A.claude.length, saved: predKeys(A.st), live: A.S.declinedHas('nba:601', 'live') });
    await A.S.run(false);
    check('…opening the game again doesn\'t either', A.claude.length === 0 && /You cancelled the automatic reading/.test(A.S.cur.step), A.S.cur.step);
    skew = 0; }
  { const { doc, body } = stubDom();
    const A = await tab({ game: liveGame(611), signedOut: true, doc }); // (the long window: waiting for Real's sign-in, no reading on screen)
    A.S.mount(); A.S.view.open = true;
    const pr = A.S.run(false);
    await until(() => A.S.cur.waitSign);
    check('(review) waiting for Real\'s sign-in, the first reading\'s wait screen has its Cancel', A.S.cur.phase === 'busy' && /class="wait"/.test(body.innerHTML) && /data-act="cancelRead"/.test(body.innerHTML), body.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120));
    A.S.cancelRead();
    await signIn(A); await pr; await sleep(10); // (Real signs the page in again)
    await A.S.liveCheck(); await until(() => !A.S.curRun, 3000); await sleep(30);
    check('…cancelled there, Real signs the page in and the live check doesn\'t make that reading (the halftime look) by itself', A.claude.length === 0 && predKeys(A.st).length === 0 && A.S.cur.phase === 'ready' && A.S.cur.step === A.S.CANCELLED_TXT && A.S.declinedHas('nba:611', 'half'), { claude: A.claude.length, saved: predKeys(A.st), phase: A.S.cur.phase }); }
  { const D = await tab({ game: liveGame(801), store: { 'pred:nba:801': SAVED(801) }, hold: /\/light$/ });
    D.S.cur.preds = { pre: D.st['pred:nba:801'], live: null, half: null, live2: null }; D.S.cur.game = D.game; D.S.cur.gameAt = Date.now(); D.S.cur.data = D.st['pred:nba:801'];
    const pr = D.S.run(true); await D.held; // (a Refresh, cancelled while it checks the game — the game on screen was read a moment ago)
    D.S.cancelRead(); await pr; await sleep(10); D.hold = null;
    const wm = D.S.watchMode(D.S.cur.preds.pre);
    skew += 4 * 60000;
    await D.S.liveCheck(); await until(() => !D.S.curRun, 3000); await sleep(30);
    check('(review) a Refresh cancelled while it checked a game read a moment ago takes the game\'s stage (the halftime look); the watch list and the live check agree: no promise, no look', wm === '' && D.claude.length === 0 && predKeys(D.st).length === 1 && D.S.declinedHas('nba:801', 'half') && !D.S.declinedHas('nba:801', 'live'), { watchMode: wm, claude: D.claude.length, saved: predKeys(D.st) });
    skew = 0; }
  { const S = load(['declineAuto', 'settleOpen', 'declinedHas'], {});
    const pre = liveGame(0), at = Date.now();
    S.declineAuto('nba:901', 'open'); S.declineAuto('nba:902', 'open');
    skew += 3 * 3600e3; // (seen again three hours on, in the 3rd quarter)
    S.settleOpen('nba:901', { ...pre, id: 901, dateTime: new Date(at + 10 * 60000).toISOString() });
    S.settleOpen('nba:902', { ...pre, id: 902, dateTime: new Date(at - 60 * 60000).toISOString() });
    check('…settled once seen: a game that hadn\'t started at the Cancel declines its pre-game reading (the halftime look may come); one under way declines the stage it is at', S.declinedHas('nba:901', 'pre') && !S.declinedHas('nba:901', 'half') && S.declinedHas('nba:902', 'half') && !S.declinedHas('nba:902', 'pre'), { 901: ['pre', 'live', 'half'].filter(k => S.declinedHas('nba:901', k)), 902: ['pre', 'live', 'half'].filter(k => S.declinedHas('nba:902', k)) });
    skew = 0; }

  // ---- 11. (review) a Refresh waiting for Real's sign-in over a reading: busy, its working line with Cancel — cancelled, it never carries on
  { const B = await tab({ game: preGame(612), signedOut: true, store: { 'pred:nba:612': SAVED(612) } });
    B.S.cur.preds = { pre: B.st['pred:nba:612'], live: null, half: null, live2: null }; B.S.cur.data = B.st['pred:nba:612'];
    const at0 = B.st['pred:nba:612'].at, pr = B.S.run(true);
    await until(() => B.S.cur.waitSign);
    const h = B.S.predHtml();
    check('(review) a Refresh waiting for Real\'s sign-in, a reading on screen: busy, the working line says what it waits for and has Cancel (no Refresh)', B.S.cur.phase === 'busy' && /<div class="working">[^]*Waiting for Real's sign-in[^]*data-act="cancelRead"/.test(h) && !/data-act="refresh"/.test(h), (h.match(/<div class="working">.{0,160}/) || [''])[0]);
    B.S.cancelRead();
    check('…Cancel: back to the reading on screen', B.S.cur.phase === 'done' && !B.S.cur.waitSign && B.S.cur.data.at === at0, B.S.cur.phase);
    await signIn(B); await pr; await until(() => !B.S.curRun, 3000); await sleep(30);
    check('…and when Real signs the page in, the cancelled Refresh doesn\'t carry on: no reading, nothing saved, Claude never asked', B.claude.length === 0 && predKeys(B.st).length === 1 && B.st['pred:nba:612'].at === at0 && B.S.cur.phase === 'done', { claude: B.claude.length, saved: predKeys(B.st) }); }
  { const B = await tab({ game: preGame(613), signedOut: true, store: { 'pred:nba:613': SAVED(613) } });
    B.S.cur.preds = { pre: B.st['pred:nba:613'], live: null, half: null, live2: null }; B.S.cur.data = B.st['pred:nba:613'];
    const pr = B.S.run(false);
    await sleep(40);
    check('…opening a game with its reading while Real\'s sign-in has lapsed stays as it was: the reading, no working line (it only checks the game once Real is back)', B.S.cur.phase === 'done' && !B.S.cur.waitSign && !/class="working"/.test(B.S.predHtml()), B.S.cur.phase);
    await signIn(B); await pr; await sleep(30);
    check('…and when Real is back it finds the reading for this stage: nothing more', B.claude.length === 0 && B.S.cur.phase === 'done', B.claude.length); }

  // ---- 12. (1.30, replacing 1.28's "stops the gathering of the game left") opening another game leaves the reading of the game left going:
  //          off screen, listed in the tray, saved by itself; the tray's Pause holds it at its next read, Resume carries on, Cancel stops it
  const bodyOf = (gA, gB) => p => (/\/games\/701\/sport\/nba\/light$/.test(p) ? { game: gA } : /\/games\/702\/sport\/nba\/light$/.test(p) ? { game: gB } : /\/teams\/1\/sport\/nba\/recentgames$/.test(p) ? { games: Array.from({ length: 6 }, (_, i) => ({ id: 9100 + i, sport: 'nba', status: 'closed', isClosed: true, awayTeamId: 1, homeTeamId: 3, dateTime: new Date(Date.now() - (i + 1) * 864e5).toISOString() })) } : {});
  { const { doc } = stubDom();
    const gA = preGame(701), gB = preGame(702);
    let letGo; const gate = new Promise(r => { letGo = r; });
    const base = bodyOf(gA, gB);
    const A = await tab({ game: gA, doc, store: { 'pred:nba:702': SAVED(702) }, body: p => (/\/games\/701\/sport\/nba\/players$/.test(p) ? gate.then(() => ({})) : base(p)) });
    const prA = A.S.run(true); // (Predict on game A)
    await until(() => A.fetched.some(p => /\/games\/701\/sport\/nba\/players$/.test(p)));
    A.S.activate({ id: 702, sport: 'nba' }, '/abcdefgh12'); // (game B opened: it has its reading — no gathering of its own)
    await sleep(40);
    const tray = A.S.trayLive().map(r => r.key);
    check('(1.30) opening another game that has its reading leaves the gathering of the game left going — nothing aborted, the tray lists it', A.aborted.length === 0 && tray.join() === 'nba:701', { aborted: A.aborted, tray });
    check('…game B shows its reading', A.S.cur.key === 'nba:702' && A.S.cur.phase === 'done', { key: A.S.cur.key, phase: A.S.cur.phase });
    const r = A.S.trayLive()[0]; A.S.pauseRead(r);
    const n0 = A.fetched.length; letGo(); await sleep(60);
    check('…Pause in the tray: its read on its way finishes, nothing more is asked of Real for it, Claude never asked', r.paused === true && A.fetched.slice(n0).filter(p => /\/701\/|\/teams\/|\/players\//.test(p)).length === 0 && A.claude.length === 0, { more: A.fetched.slice(n0).slice(0, 4), claude: A.claude.length });
    A.S.resumeRead(r); await prA; await sleep(20);
    check('…Resume: it carries on and is saved off screen (two Claude calls); game B stays on screen, untouched; the tray says it is ready', !!A.st['pred:nba:701'] && A.claude.length === 2 && A.S.cur.key === 'nba:702' && A.S.cur.phase === 'done' && !A.S.trayLive().length && (A.S.trayEnded.get('nba:701') || {}).how === 'ready', { saved: !!A.st['pred:nba:701'], claude: A.claude.length, key: A.S.cur.key, ended: A.S.trayEnded.get('nba:701') }); }
  { const { doc } = stubDom();
    const gA = preGame(701), gB = preGame(702);
    const A = await tab({ game: gA, doc, store: { 'pred:nba:702': SAVED(702) }, hold: /\/games\/701\/sport\/nba\/players$/, body: bodyOf(gA, gB) });
    const prA = A.S.run(true);
    await A.held;
    A.S.activate({ id: 702, sport: 'nba' }, '/abcdefgh12');
    await sleep(20);
    const r = A.S.trayLive()[0];
    A.S.cancelRead(r); await Promise.race([prA, sleep(2000)]); await sleep(20);
    check('(1.30) the tray\'s Cancel on a reading off screen: its read in flight aborted, nothing saved, Claude never asked, out of the tray, game B untouched', !!r && A.aborted.includes('/games/701/sport/nba/players') && !A.st['pred:nba:701'] && A.claude.length === 0 && !A.S.trayLive().length && !A.S.trayEnded.has('nba:701') && A.S.cur.key === 'nba:702' && A.S.cur.phase === 'done', { aborted: A.aborted, claude: A.claude.length, phase: A.S.cur.phase });
    check('…an automatic reading of it isn\'t started again by itself (as Cancel on screen)', A.S.declinedHas('nba:701', 'pre')); }
  Date.now = realNow;
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
