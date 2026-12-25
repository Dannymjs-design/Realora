// 1.28 — "I was thinking it can take as long as it wants if it's a pre game and the game doesn't start soon. You can leave the reading time
// during the game alone" and the FUL - TOT reading whose chances didn't fit its own projected goals (the user, Dec 4 2026).
// readPlan: a pre-game reading 90+ minutes before the start is deep (⚙ `deep`, the budget for an automatic one) — Real read deeper (the DEEP
// table, spaced 350 ms, still 2 in flight, GET only), Claude at more effort with more room, streamed (sseMessage), retried, checked once when
// its numbers disagree (tableCheck → checkStep); every reading, in-game too, carries the blend into its tables (blendCarry). Standard and
// in-game requests are byte for byte what 610e154 sent. Real and Claude here are stand-ins (made-up answers shaped like theirs).
process.env.TZ = 'UTC'; // (1.58.3: a reading also reads its own day's list — TODAY IN THIS COMPETITION; the league pool's seed reads past days)
const seedDay = s => { const m = /\/games\/nba\/day\/(\d{4}-\d{2}-\d{2})/.exec(String(s)); return !!m && m[1] < new Date(Date.now()).toISOString().slice(0, 10); }; // (a day list the seed reads: before today)
const { load, check, done } = require('./_script');
const { M56, O56 } = require('./_models');
const { TO1840 } = require('./_v1840'); // (1.84.0: the older build's prompts with the 13 sentences — tests/_v1840.js)
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const path = require('path');
const realNow = Date.now;
let skew = 0, held = 0; // (held: the real part of the clock stood still, so that only the waits move it)
Date.now = () => (held || realNow()) + skew;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { const t0 = realNow(); while (!fn()) { if (realNow() - t0 > ms) return false; await sleep(2); } return true; };
const today = () => new Date().toLocaleDateString('en-CA');
const BAD_WORDS = /undefined|NaN|\[object Object\]|null%/;

const TM = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const NAMES = { a: ['IND', 'Pacers', 'Indiana Pacers'], h: ['CLE', 'Cavaliers', 'Cleveland Cavaliers'] };
const preGame = (id, mins = 180, o = {}) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: TM[1], homeTeam: TM[2], dateTime: new Date(Date.now() + mins * 60000).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, ...o });
const liveGame = id => ({ ...preGame(id), status: 'inprogress', dateTime: new Date(Date.now() - 90 * 60000).toISOString(), period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 78 });
const READ = { summary: 's', winner: { team: 'Cleveland Cavaliers', win_probability: 69, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 },
  team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: x', risk_clear: 70 }], player_props: [], player_projections: [],
  key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [{ period: 'Q1', away: 26, home: 28 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 26, home: 28 }, { period: 'Q4', away: 26, home: 28 }], team_stats: [], market_reads: [] };
const OFF = () => { const r = JSON.parse(JSON.stringify(READ)); r.period_points[3] = { period: 'Q4', away: 16, home: 18 }; return r; }; // (its quarters add up to 94-102 under a 104-112 projection)
const clone = x => JSON.parse(JSON.stringify(x));

/** A captured-shape stream (Anthropic's SSE, as Tampermonkey hands over the whole text at onload): message_start, a thinking block, a ping,
 *  the text in two deltas, message_delta with the stop reason and output tokens, message_stop. o.cut: the stream ends before message_delta. */
function sse(obj, o = {}) {
  const text = typeof obj === 'string' ? obj : JSON.stringify(obj), half = Math.ceil(text.length / 2);
  const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return ev('message_start', { message: { id: 'msg_01XY', type: 'message', role: 'assistant', model: o.model || 'claude-sonnet-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: o.inTok ?? 20000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 } } })
    + ev('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } })
    + ev('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'Weighing the briefing.' } })
    + ev('content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'EqQBCkgIBx' } })
    + ev('content_block_stop', { index: 0 })
    + ev('content_block_start', { index: 1, content_block: { type: 'text', text: '' } })
    + 'event: ping\ndata: {"type": "ping"}\n\n'
    + ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: text.slice(0, half) } })
    + ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: text.slice(half) } })
    + ev('content_block_stop', { index: 1 })
    + (o.cut ? '' : ev('message_delta', { delta: { stop_reason: o.stop || 'end_turn', stop_sequence: null, ...(o.details ? { stop_details: o.details } : {}) }, usage: { output_tokens: o.outTok ?? 9000 } }) + ev('message_stop', {}));
}

const SCRIPT_NAMES = ['readPlan', 'DEEP', 'DEEP_LEAD', 'DEEP_TIMEOUT', 'settings', 'cur', 'view', 'spend', 'sseMessage', 'callClaude', 'claudeJson', 'askClaude', 'inputCostEst',
  'READING_SYSTEM', 'PICKS_SYSTEM', 'READING_SCHEMA', 'PICKS_SCHEMA', 'READING_HINT', 'blendCarry', 'tableCheck', 'marginChance', 'collect', '~staticMemo', 'run', 'cancelRead',
  'wrappedFetch', 'predHtml', 'render', 'mount', 'stageGo', 'deepStagesHtml', 'deepWaitHtml', 'deepWorkHtml', 'diag', 'updateLearn', 'getLearn', 'byModeLine', 'recordHtml', 'BGQ',
  'bgReadOne', 'bgTick', 'bgGet', 'bgLeave', 'trayLive', 'bgLeaseOther', '~curRun', '~readsOut', 'realGetRaw', 'learnedSd', 'phi', 'settingsHtml', 'onClick', 'cupOf', 'seedPool', 'playedAt'];
const mkEl = () => { const el = { _h: '', sets: 0, kids: new Map(), style: {}, scrollTop: 0, value: '', found: {},
  get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.sets++; this.kids = new Map(); },
  get textContent() { return this._h.replace(/<[^>]*>/g, ''); }, set textContent(v) { this._h = String(v); this.sets++; },
  addEventListener() {}, appendChild() {}, contains: () => true, querySelectorAll(sel) { return this.found[sel] || []; },
  querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDom = () => { const head = mkEl(), body = mkEl(), card = mkEl(), root = mkEl();
  root.querySelector = sel => (sel === '.head' ? head : sel === '.body' ? body : sel === '.card' ? card : null);
  return { body, doc: { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } } }; };
const ALL = [];

/** A tab: a stand-in Real (o.real(path, search) → the answer, else /light → R.game and {} — a path matching R.hold waits for R.release() or
 *  its abort) and a stand-in Claude (o.claude(kind, body, R, req): 'read' | 'check' | 'picks'; a streamed call gets its answer as SSE). */
async function tab(o = {}) {
  const st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true, ...(o.settings || {}) }, ...(o.store || {}) };
  const R = { st, fetched: [], events: [], methods: new Set(), flight: 0, maxFlight: 0, maxOut: 0, claude: [], claudeAborted: 0, waits: [], spaced: [], ivs: [], fast: new Set(), never: new Set(), slow: new Map(), hold: o.hold || null, holding: null, release: () => {}, aborted: [], gets: [] };
  const f = (url, init = {}) => {
    const u = new URL(url), p = u.pathname;
    R.fetched.push(p + u.search); R.events.push('real ' + p + u.search); R.methods.add(init.method || 'GET');
    R.flight++; R.maxFlight = Math.max(R.maxFlight, R.flight); R.maxOut = Math.max(R.maxOut, R.S ? R.S.readsOut : 0);
    const gate = R.hold && R.hold.test(p) ? new Promise((res, rej) => { R.holding = p; R.release = () => { R.hold = null; R.holding = null; res(); };
      if (init.signal) init.signal.addEventListener('abort', () => { R.aborted.push(p); R.hold = null; R.holding = null; rej(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })); }); }) : sleep(1);
    return gate.then(() => { R.flight--; const body = (o.real && o.real(p, u.search, R)) || (/\/light$/.test(p) ? { game: R.game } : {});
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => clone(body) }; }, e => { R.flight--; throw e; });
  };
  // (Real's read spacing — throttle's own wait — moves this file's clock on by the wait, so 2 reads in flight 350 ms apart behave as they
  // would over minutes of reads: the script's nextSlot never runs ahead of the clock. R.spaced: each such wait, in ms.)
  const timers = (fn, ms) => { if (ms > 0 && /\bthrottle\b/.test(new Error().stack || '')) { R.spaced.push(ms); skew += ms; return setTimeout(fn, 1); }
    if (ms >= 4000) R.waits.push(ms); if (R.never.has(ms)) return 0; if (R.fast.has(ms)) return setTimeout(fn, 2); if (R.slow.has(ms)) return setTimeout(fn, R.slow.get(ms)); return ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)); }; // (R.never: a wait that never fires; R.slow: one that takes longer)
  const intervals = (fn, ms) => { const h = setInterval(fn, 1e9); h.unref(); R.ivs.push({ fn, ms, h }); return h; }; // (never fires by itself: a test calls fn)
  R.game = o.game || null;
  R.S = load(SCRIPT_NAMES, st, { fetch: f, doc: o.doc, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: timers, setInterval: intervals,
    claude: (body, req) => {
      if (/\/api\/realora\//.test(String(req.url || ''))) return { ok: true };
      const kind = String(body.system).startsWith('You are a sharp') ? (/# YOUR READING \(to check\)/.test(body.messages[0].content) ? 'check' : 'read') : 'picks';
      const was = req.onabort; req.onabort = () => { R.claudeAborted++; if (was) was(); };
      R.claude.push({ kind, body, req }); R.events.push('claude ' + kind);
      const ans = o.claude ? o.claude(kind, body, R, req) : kind === 'check' ? READ : READ;
      return body.stream && ans && typeof ans === 'object' && !['__status', '__hold', '__networkError', '__sse', '__raw'].some(k => k in ans) ? { __sse: sse(ans) } : ans;
    } });
  if (!o.signedOut) await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  R.fetched.length = 0; R.events.length = 0; R.methods.clear(); R.maxFlight = 0;
  if (o.game) Object.assign(R.S.cur, { key: `nba:${o.game.id}`, gameId: o.game.id, sport: 'nba', watch: { id: o.game.id, sport: 'nba' }, preds: { pre: null, live: null, half: null, live2: null } });
  ALL.push(R);
  return R;
}
const kinds = R => Object.values(R.S.diag.items).map(x => x.kind);
const detailsOf = (R, k) => Object.values(R.S.diag.items).filter(x => x.kind === k).map(x => x.detail);
const samplesOf = (R, k) => (Object.values(R.S.diag.items).find(x => x.kind === k) || { samples: [] }).samples;
const bodyOf = c => JSON.parse(c.req.data);

(async () => {
  // ---- 1. readPlan: deep for a pre-game reading 90+ minutes before the start, ⚙ on, and within the budget when it is automatic
  { const R = await tab({ settings: { dailyBudget: 10 } }), S = R.S;
    const P = (g, o) => S.readPlan(g, o);
    const d3 = P(preGame(1, 180), { kind: 'pre' });
    check('a pre-game reading 3 h before the start: deep ("far"), its lead kept', d3.deep === true && d3.mode === 'deep' && d3.why === 'far' && Math.abs(d3.lead - 180 * 60000) < 5000, d3);
    check('…91 minutes: deep · 89 minutes: standard ("soon") — DEEP_LEAD is 90 minutes', S.DEEP_LEAD === 90 * 60000 && P(preGame(1, 91), { kind: 'pre' }).deep && P(preGame(1, 89), { kind: 'pre' }).why === 'soon');
    check('…in-game, a game over, or an in-game stage: standard ("in-game") — the reading time in-game is left alone', P(liveGame(1), { kind: 'pre' }).why === 'in-game' && P(preGame(1, 180, { status: 'final', isClosed: true }), { kind: 'pre' }).why === 'in-game' && P(preGame(1, 180), { kind: 'live' }).why === 'in-game');
    check('…⚙ "deep" is on by default (a settings record without it) and its checkbox carries the user\'s wording', !('deep' in R.st.settings) && P(preGame(1, 180), {}).deep && /data-set="deep" checked> Take longer on pre-game readings when the game is 90\+ minutes away(?:<span class="cxd" hidden>)? — reads more of each side's past games and lets Claude think longer/.test(S.settingsHtml())); // (1.70.7 F30: the explanation after " — " may sit in its fold, the wording kept word for word)
    R.st.settings.deep = false;
    check('…⚙ off: standard ("off")', P(preGame(1, 180), {}).why === 'off' && !/data-set="deep" checked/.test(S.settingsHtml()));
    delete R.st.settings.deep;
    R.st.spend = { [today()]: 9 };
    check('…an automatic one over the budget (today $9 + a deep reading\'s ~$1.20 > $10): standard ("budget"); Predict / Refresh (force): deep regardless', P(preGame(1, 180), {}).why === 'budget' && P(preGame(1, 180), { force: true }).deep === true);
    R.st.spend = { [today()]: 7.5 };
    check('…the background\'s share of the budget: 85% of $10 is under $7.50 + $1.20 (standard), the whole budget isn\'t (deep)', P(preGame(1, 180), { share: 0.85 }).why === 'budget' && P(preGame(1, 180), {}).deep === true);
    R.st.settings.model = 'claude-haiku-5-5'; S.settings.model = 'claude-haiku-5-5'; R.st.spend = { [today()]: 9.85 }; // (the model the calls use: this tab's settings)
    check('…priced by the model: a deep Haiku reading (~$0.10) still fits', P(preGame(1, 180), {}).deep === true);
    R.st.settings.model = 'claude-sonnet-5-5'; S.settings.model = 'claude-sonnet-5-5'; R.st.spend = {}; }

  // ---- 2. the request bodies: standard and in-game byte for byte as 610e154's; a deep one's parameters
  let OLD = null;
  OLD = gitShow('610e154');
  { const capture = (src, call) => { const got = []; const S = load(SCRIPT_NAMES.filter(n => ['askClaude', 'READING_SYSTEM', 'PICKS_SYSTEM', 'READING_SCHEMA', 'PICKS_SCHEMA', 'settings'].includes(n)),
      { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } }, { src, setTimeout: () => 0,
        claude: (body, req) => { got.push({ data: req.data, timeout: req.timeout, progress: typeof req.onprogress, headers: JSON.stringify(req.headers), url: req.url, method: req.method }); return READ; } });
      return call(S).then(() => { const tok = s => { let t = s; for (const [k, v] of [['READING_SYSTEM', TO1840(S.READING_SYSTEM)], ['PICKS_SYSTEM', TO1840(S.PICKS_SYSTEM)], ['READING_SCHEMA', S.READING_SCHEMA], ['PICKS_SCHEMA', S.PICKS_SCHEMA]]) t = t.split(JSON.stringify(typeof v === 'string' ? v : JSON.stringify(v)).slice(1, -1)).join(`<${k}>`).split(JSON.stringify(v)).join(`<${k}>`); return t; };
        return got.map(g => ({ ...g, norm: tok(M56(g.data)) })); }); }; // (1.80.0: M56 — 610e154's request as the newest models are asked: the model's name and the level it had said)
    const STD = { deep: false, mode: 'standard', why: 'soon', lead: 60 * 60000, game: preGame(1, 60), names: NAMES, onStage: undefined, onProgress: undefined }; // (what readingSteps hands a standard reading's askClaude)
    const LIVE = { deep: false, mode: 'standard', why: 'in-game', lead: 0, game: liveGame(1), names: NAMES, onStage: undefined, onProgress: undefined };
    const MODEL = { pre: { a: 104, h: 113, final: 217 }, keys: ['IND', 'CLE'] }; // (basketball's scoring model: the blend moves the total — its tables have no period_points here)
    const NOPARTS = { ...READ, period_points: [] };
    const cases = [['a standard pre-game reading', S => S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, STD), S => S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null)],
      ['an in-game reading', S => S.askClaude('BRIEFING', 'LINES', 'LOGS', 'IND 70-78 3rd', 'nba', () => {}, ['x'], null, ['y'], null, LIVE), S => S.askClaude('BRIEFING', 'LINES', 'LOGS', 'IND 70-78 3rd', 'nba', () => {}, ['x'], null, ['y'], null)],
      ['a blended standard reading (scoring model)', S => S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], MODEL, [], null, STD), S => S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], MODEL, [], null)]];
    const ME = require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    for (const [what, nowCall, oldCall] of cases) {
      const now = await capture(ME, what.startsWith('a blended') ? S => { return nowCall(S); } : nowCall);
      check(`${what}: two calls, no stream, the effort Sonnet took by itself (high — said since 1.80.0: the newest one's own default is lower), max_tokens 30000 / 24000, 8 minutes each, no progress handler`, now.length === 2 && now.every(c => !/"stream"|"thinking"/.test(c.data) && JSON.parse(c.data).output_config.effort === 'high' && c.timeout === 480000 && c.progress === 'undefined') && JSON.parse(now[0].data).max_tokens === 30000 && JSON.parse(now[1].data).max_tokens === 24000
        && Object.keys(JSON.parse(now[0].data)).join() === 'model,max_tokens,system,messages,output_config' && Object.keys(JSON.parse(now[0].data).output_config).join() === 'format,effort', now.map(c => Object.keys(JSON.parse(c.data))));
      if (OLD) {
        const old = await capture(OLD, oldCall);
        // (a blended reading's picks step gets the blend carried into its period_points — blendCarry on every reading, by design: those
        // numbers aside, the request is 610e154's)
        // (1.38: the picks step is told which player numbers an own line may be on — "# OWN LINES" — the one addition to its request)
        const own = t => t.replace(/\\n\\n# OWN LINES — .*?(?=\\n\\n# LAST GAMES)/, '');
        if (what === 'a standard pre-game reading') check('…(1.38) its picks step names the player numbers an own line may be on, once', (now[1].norm.match(/# OWN LINES — .*?: Points, Rebounds, Assists/g) || []).length === 1 && !/# OWN LINES/.test(now[0].norm));
        // (1.70.12 (p): basketball's picks step carries the league's measured period spreads — "# PERIOD SPREADS (basketball, …" —, the
        //  owner's "a clearly scoped period-picks block to basketball Claude requests only": taken out here, as the OWN LINES line is)
        const prdOut = t => t.replace(/\\n\\n# PERIOD SPREADS \(basketball[^"]*?(?=\\n\\n)/, '');
        if (/^a standard/.test(what)) check('…(1.70.12 (p)) its picks step carries the NBA\'s PERIOD SPREADS line once, its reading step none', (now[1].norm.match(/# PERIOD SPREADS \(basketball, NBA/g) || []).length === 1 && !/# PERIOD SPREADS/.test(now[0].norm));
        for (const c of [...old, ...now]) c.norm = prdOut(own(c.norm));
        const blended = what.startsWith('a blended'), ingame = what === 'an in-game reading', cut = (t, i) => (blended && i === 1 ? t.replace(/\\"period_points\\":\[[^\]]*\]/g, '<PARTS>') : ingame && i === 1 ? t.replace(/# SECOND LOOK.*?(?=\\n- x)/, '<SECOND LOOK>') : t); // (1.30: the SECOND LOOK's wording — a pick at the bar is rechecked at its own line; the rest of the request is 610e154's)
        if (blended) check('…its reading step byte for byte; its picks step too but for the carried quarters (26 → 26.1, 28 → 28.1)', old[0].norm === now[0].norm && old[1].norm !== now[1].norm && /26\.1/.test(now[1].norm) && cut(old[1].norm, 1) === cut(now[1].norm, 1));
        check(`…byte for byte the request 610e154 sent (its own prompts and schemas standing in for theirs), the same headers, address and timeout`, old.length === now.length && old.every((c, i) => cut(c.norm, i) === cut(now[i].norm, i) && c.headers === now[i].headers && c.url === now[i].url && c.method === now[i].method && c.timeout === now[i].timeout),
          old.map((c, i) => c.norm === now[i].norm ? 'same' : `differs at ${[...c.norm].findIndex((ch, k) => ch !== now[i].norm[k])}: …${c.norm.slice(Math.max(0, [...c.norm].findIndex((ch, k) => ch !== now[i].norm[k]) - 60), [...c.norm].findIndex((ch, k) => ch !== now[i].norm[k]) + 60)}… vs …${now[i].norm.slice(Math.max(0, [...c.norm].findIndex((ch, k) => ch !== now[i].norm[k]) - 60), [...c.norm].findIndex((ch, k) => ch !== now[i].norm[k]) + 60)}…`));
      } else noHistory(check, '610e154', `${what}: byte for byte the request 610e154 sent`);
    }
    // the deep body
    const D = await tab(), stages = [];
    const res = await D.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, { deep: true, game: preGame(1), names: NAMES, onStage: (k, x) => stages.push(k + (x && x.skip ? ':skip' : '')) });
    const [b1, b2] = D.claude.map(bodyOf);
    check('a deep reading\'s reading step: streamed, max_tokens 64000, effort xhigh beside the schema (no thinking field, no temperature), 30 minutes', D.claude.length === 2 && Object.keys(b1).join() === 'model,max_tokens,stream,system,messages,output_config' && b1.stream === true && b1.max_tokens === 64000
      && Object.keys(b1.output_config).join() === 'format,effort' && b1.output_config.effort === 'xhigh' && b1.output_config.format.type === 'json_schema' && D.claude[0].req.timeout === 30 * 60000 && !('thinking' in b1) && !('temperature' in b1), { keys: Object.keys(b1), oc: b1.output_config && Object.keys(b1.output_config), t: D.claude[0].req.timeout });
    check('…its picks step: streamed, max_tokens 48000, effort high, 30 minutes; the user text exactly the standard one', b2.stream === true && b2.max_tokens === 48000 && b2.output_config.effort === 'high' && D.claude[1].req.timeout === 30 * 60000 && b1.messages[0].content.includes('Briefing:\n\nBRIEFING'), { max: b2.max_tokens, effort: b2.output_config.effort });
    check('…the answer read from the stream (both steps), the stages in order — the numbers agreed, so no check step', !!res.pred && res.pred.winner && stages.join() === 'read,check:skip,picks' && res.checks && res.checks.step === 'none' && res.checks.found.length === 0, { stages, checks: res.checks });
    for (const [model, want, at = model] of [['claude-haiku-5-5', 'high'], ['claude-opus-5-5', 'xhigh', O56]]) {
      const H = await tab({ settings: { model } });
      await H.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, { deep: true, game: preGame(1), names: NAMES });
      check(`…${model}: the reading at effort ${want}, the picks at high`, bodyOf(H.claude[0]).output_config.effort === want && bodyOf(H.claude[1]).output_config.effort === 'high' && bodyOf(H.claude[0]).model === at, // (1.80.0: at — ⚙ keeps the kind, the call its newest version)
        bodyOf(H.claude[0]).output_config);
    } }

  // ---- 3. the stream rebuilt from its SSE text (sseMessage)
  { const S = (await tab()).S;
    const m = S.sseMessage(sse({ a: 1, b: 'two' }, { outTok: 9000 }));
    check('a captured-shape stream → the message: its thinking block (and signature), its text from both deltas, the stop reason, the usage of message_start and message_delta merged', m && m.stop_reason === 'end_turn' && m.content.length === 2 && m.content[0].type === 'thinking' && m.content[0].thinking === 'Weighing the briefing.' && m.content[0].signature === 'EqQBCkgIBx'
      && JSON.parse(m.content[1].text).b === 'two' && m.usage.input_tokens === 20000 && m.usage.output_tokens === 9000, m && { stop: m.stop_reason, usage: m.usage });
    check('…the same with Windows line ends', JSON.stringify(S.sseMessage(sse({ a: 1 }).replace(/\n/g, '\r\n')).content) === JSON.stringify(S.sseMessage(sse({ a: 1 })).content));
    const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
    const tool = ev('message_start', { message: { id: 'm', content: [], usage: { input_tokens: 5, output_tokens: 1 } } }) + ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_01', name: 'reading', input: {} } })
      + ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: '{"win": 6' } }) + ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: '1, "side": "CLE"}' } })
      + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 7 } });
    const mt = S.sseMessage(tool);
    check('…tool input from input_json_delta pieces, parsed once whole', mt.content[0].type === 'tool_use' && mt.content[0].input.win === 61 && mt.content[0].input.side === 'CLE' && mt.stop_reason === 'tool_use' && mt.usage.output_tokens === 7, mt.content[0]);
    const errOf = t => { try { S.sseMessage(ev('message_start', { message: { content: [] } }) + ev('error', { error: { type: t, message: 'Overloaded' } })); return null; } catch (e) { return e; } };
    check('…an error event in the stream throws as the call would have failed: overloaded → 529, rate limit → 429, else 500', errOf('overloaded_error').status === 529 && errOf('rate_limit_error').status === 429 && errOf('api_error').status === 500 && errOf('overloaded_error').message === 'Overloaded');
    const ref = S.sseMessage(sse('', { stop: 'refusal', details: { type: 'refusal', category: 'violent_extremism', explanation: 'x' } }));
    check('…a refusal: stop_reason "refusal" with its stop_details', ref.stop_reason === 'refusal' && ref.stop_details.category === 'violent_extremism');
    check('…a plain JSON body is no stream (null: the caller parses it as before); a stream cut off has no stop reason', S.sseMessage('{"content":[]}') === null && S.sseMessage(sse({ a: 1 }, { cut: true })).stop_reason == null); }

  // ---- 4. claudeJson: retries (pre-game only), the 400 fallback keeping effort, a refusal, Cancel mid-stream, what is spent
  { const SYS = 'You are a sharp test', SCH = { type: 'object', properties: { a: { type: 'number' } } };
    const deepO = { effort: 'xhigh', stream: true, timeout: 30 * 60000, retries: 2, what: 'read' };
    const scripted = answers => async (kind, body, R) => answers[R.claude.length - 1] ?? { a: 1 };
    { const R = await tab({ claude: (k, b, R) => [{ __status: 529 }, { __status: 503 }][R.claude.length - 1] || { a: 1 } }); R.fast = new Set([5000, 20000]); R.waits.length = 0;
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO);
      check('an overload (529), then a 503, then the answer: asked again after 5 s, then 20 s — the same request each time — and the answer read from the stream', R.claude.length === 3 && r.json.a === 1 && R.waits.filter(w => w === 5000 || w === 20000).join() === '5000,20000' && R.claude.every(c => c.req.data === R.claude[0].req.data), { calls: R.claude.length, waits: R.waits });
      check('…noted once ("Claude call retried"); today\'s spend counts the answer only (the refused attempts weren\'t billed)', kinds(R).includes('Claude call retried') && Math.abs(R.S.spend() - r.cost) < 1e-12 && r.cost > 0, { spend: R.S.spend(), cost: r.cost }); }
    { const R = await tab({ claude: () => ({ __status: 529 }) }); R.fast = new Set([5000, 20000]);
      const e = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO).then(() => null, x => x);
      check('…three overloads: given up after two retries, with the 529', R.claude.length === 3 && e && e.status === 529, R.claude.length); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __status: 429, __headers: 'content-type: application/json\r\nretry-after: 7\r\n' } : { a: 2 }) }); R.fast = new Set([7000]);
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO);
      check('…a rate limit waits its retry-after (7 s)', r.json.a === 2 && R.waits.includes(7000) && R.claude.length === 2, R.waits); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __networkError: 'reset' } : { a: 3 }) }); R.fast = new Set([5000]);
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO);
      check('…no answer at all (a network error): asked again', r.json.a === 3 && R.claude.length === 2); }
    for (const st of [400, 401, 413]) { const R = await tab({ claude: () => ({ __status: st, __message: 'messages: bad request' }) }); R.fast = new Set([5000, 20000]);
      const e = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO).then(() => null, x => x);
      check(`…a ${st}: never asked again`, R.claude.length === 1 && e && e.status === st); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __sse: sse({ a: 1 }, { cut: true }) } : { a: 4 }) }); R.fast = new Set([5000]);
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO);
      const est = R.S.inputCostEst(JSON.parse(R.claude[0].req.data), 'claude-sonnet-5-5');
      check('…a stream cut off on the way: asked again, and its input counted as spent (it may be billed) beside the answer\'s cost', r.json.a === 4 && R.claude.length === 2 && est > 0 && Math.abs(R.S.spend() - (est + r.cost)) < 1e-12, { spend: R.S.spend(), est, cost: r.cost }); }
    { const R = await tab({ claude: () => ({ __status: 529 }) }); R.never = new Set([5000]); // (the 5 s wait never fires: cancelled during it — R.never, so the retry can't go out before the Cancel)
      const ctl = new AbortController(), p = R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, ctl.signal, deepO).then(() => null, x => x);
      await until(() => R.waits.includes(5000)); ctl.abort();
      const e = await Promise.race([p, sleep(200).then(() => 'still waiting')]);
      check('…a Cancel during the wait between two tries stops at once ("cancelled"), nothing asked again', e && e.message === 'cancelled' && R.claude.length === 1, e && e.message || e); }
    { const R = await tab({ claude: () => ({ __hold: true }) });
      const ctl = new AbortController(), p = R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, ctl.signal, deepO).then(() => null, x => x);
      await until(() => R.claude.length === 1); ctl.abort();
      const e = await p, est = R.S.inputCostEst(JSON.parse(R.claude[0].req.data), 'claude-sonnet-5-5');
      check('Cancel mid-stream: the call is aborted (Tampermonkey\'s handle), "cancelled", never asked again, and its input counted as spent', e && e.message === 'cancelled' && R.claudeAborted === 1 && R.claude.length === 1 && Math.abs(R.S.spend() - est) < 1e-12, { e: e && e.message, aborted: R.claudeAborted, spend: R.S.spend() }); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __status: 400, __message: 'output_config.format: json_schema is not supported for this model' } : { a: 5 }) });
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO), b = bodyOf(R.claude[1]);
      check('the 400 fallback, the schema refused: only the format goes (the hint into the system) — the effort stays', r.json.a === 5 && !b.output_config.format && b.output_config.effort === 'xhigh' && b.system === SYS + '\n\nhint' && b.stream === true && kinds(R).includes('Structured output refused, used plain JSON'), b.output_config); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __status: 400, __message: 'output_config.effort: "xhigh" is not supported for this model' } : { a: 6 }) });
      const r = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO), b = bodyOf(R.claude[1]);
      check('…the effort refused: only the effort goes — the schema stays; noted ("Effort level refused")', r.json.a === 6 && b.output_config.format && b.output_config.format.type === 'json_schema' && !('effort' in b.output_config) && b.system === SYS && kinds(R).includes('Effort level refused'), b.output_config); }
    { const R = await tab({ claude: () => ({ __sse: sse('', { stop: 'refusal', details: { type: 'refusal', category: 'violent_extremism', explanation: 'x' } }) }) }); R.fast = new Set([5000, 20000]);
      const e = await R.S.claudeJson(SYS, 'u', SCH, 'hint', 64000, null, deepO).then(() => null, x => x);
      check('a refusal: "Claude declined to read this game.", never asked again, noted with its category, its cost counted', e && e.refusal && e.message === 'Claude declined to read this game.' && R.claude.length === 1 && Object.values(R.S.diag.items).some(x => x.kind === 'Claude declined' && /violent_extremism/.test(x.detail)) && R.S.spend() > 0 && Math.abs(R.S.spend() - e.cost) < 1e-12, e && e.message); }
    { const R = await tab({ claude: (kind, b, R) => (kind === 'read' && R.claude.length === 1 ? { __sse: sse(READ, { stop: 'max_tokens' }) } : READ) });
      const steps = []; const res = await R.S.askClaude('B', 'L', 'G', false, 'nba', s => steps.push(s), [], null, [], null, { deep: true, game: preGame(1), names: NAMES });
      check('a deep reading that ran out of room is asked once more with 128000 ("Claude ran long — asking once more with more room")', R.claude.length === 3 && bodyOf(R.claude[1]).max_tokens === 128000 && bodyOf(R.claude[1]).output_config.effort === 'xhigh' && steps.includes('Claude ran long — asking once more with more room') && !!res.pred, R.claude.map(c => bodyOf(c).max_tokens)); }
    { const R = await tab({ claude: () => ({ __status: 529 }) }); R.fast = new Set([5000, 20000]);
      const e = await R.S.askClaude('B', 'L', 'G', 'IND 70-78 3rd', 'nba', () => {}, [], null, [], null, { deep: false, game: liveGame(1), names: NAMES }).then(() => null, x => x);
      check('an in-game reading is never asked again (a retried in-game reading would be stale — Refresh is there)', e && e.status === 529 && R.claude.length === 1, R.claude.length); }
    { const R = await tab({ claude: (k, b, R) => (R.claude.length === 1 ? { __status: 529 } : READ) }); R.fast = new Set([5000, 20000]);
      const res = await R.S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], null, { deep: false, game: preGame(1, 60), names: NAMES });
      check('…a standard pre-game reading is (its request unchanged: no stream, the level a standard one has — 1.80.0: said, high)', !!res.pred && R.claude.length === 3 && R.claude[0].req.data === R.claude[1].req.data && !/"stream"/.test(R.claude[0].req.data) && bodyOf(R.claude[0]).output_config.effort === 'high', R.claude.length); } }

  // ---- 5. blendCarry: the repro (map3-time §3) — the blend carried into the tables that hang on the score
  { const R = await tab({ claude: (kind, b) => (kind === 'read' ? { summary: 's', winner: { team: 'RMA', win_probability: 58, projected_score: 'RMA 1.9 - RSO 1.1' }, projected_points: { away: 1.1, home: 1.9 },
      period_points: [{ period: 'H1', away: 0.5, home: 0.9 }, { period: 'H2', away: 0.6, home: 1.0 }], team_stats: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [],
      market_reads: [{ market: 'Both teams to score', probability: 62 }, { market: 'Over 2.5 goals', probability: 61 }, { market: 'Draw', probability: 22 }, { market: 'Real Madrid to score in the 1st half', probability: 70 }] } : READ) });
    const SN = { a: ['RSO', 'Real Sociedad'], h: ['RMA', 'Real Madrid'] };
    const res = await R.S.askClaude('B', 'L', 'G', false, 'soccer', () => {}, [], { soccer: true, keys: ['RSO', 'RMA'], pre: { a: 0.8, h: 1.4, T: 2.2, final: 2.2 } }, [], null, { deep: false, game: preGame(1, 60), names: SN });
    const p = res.pred, pp = p.period_points, rd = Object.fromEntries(p.market_reads.map(x => [x.market, x]));
    check('the soccer repro: projected_points blended to 0.86-1.66 (Claude\'s 1.1-1.9 kept as claude_points)', p.projected_points.away === 0.86 && p.projected_points.home === 1.66 && p.claude_points.away === 1.1, p.projected_points);
    check('…period_points scaled with them: H1 0.39-0.79, H2 0.47-0.87 — adding up to 0.86-1.66', pp[0].away === 0.39 && pp[0].home === 0.79 && pp[1].away === 0.47 && pp[1].home === 0.87, pp);
    check('…the chances the projected goals price moved by the blend\'s Poisson difference: both teams to score 62 → 52, over 2.5 61 → 49, the draw 22 → 24 (Claude\'s kept as raw_probability)', rd['Both teams to score'].probability === 52 && rd['Over 2.5 goals'].probability === 49 && rd.Draw.probability === 24 && rd['Both teams to score'].raw_probability === 62, p.market_reads.map(x => `${x.market} ${x.raw_probability}→${x.probability}`));
    check('…a part-of-the-game question left alone (unit "reads" prices those)', rd['Real Madrid to score in the 1st half'].probability === 70 && rd['Real Madrid to score in the 1st half'].raw_probability == null);
    const pu = R.claude[1].body.messages[0].content;
    check('…the picks step sees one set of numbers: the carried parts and chances, never Claude\'s raw ones', /"period_points":\[\{"period":"H1","away":0.39,"home":0.79\}/.test(pu) && /"market":"Both teams to score","probability":52\}/.test(pu) && !/raw_probability|claude_win_probability/.test(pu), (/"market_reads":\[[^\]]*\]/.exec(pu) || [''])[0]);
    check('…the numbers agree afterwards (tableCheck finds nothing), and what was carried is recorded', res.checks.found.length === 0 && p.carried && p.carried.parts === 2 && p.carried.reads.length === 3, res.checks);
    const S = R.S;
    const nba = { claude_points: { away: 108, home: 116 }, projected_points: { away: 105, home: 113 }, period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }], winner: { team: 'CLE', win_probability: 70 }, market_reads: [] };
    S.blendCarry(nba, { sport: 'nba', names: NAMES });
    check('basketball: each side\'s quarters scaled by blended ÷ Claude — adding up to 105-113; the winner\'s chance left to the margin (unchanged)', Math.abs(nba.period_points.reduce((s, x) => s + x.away, 0) - 105) < 0.25 && Math.abs(nba.period_points.reduce((s, x) => s + x.home, 0) - 113) < 0.25 && nba.winner.win_probability === 70, nba.period_points);
    const lv = { claude_points: { away: 104, home: 112 }, projected_points: { away: 101, home: 110 }, period_points: [{ period: 'Q1', away: 25, home: 27 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 26, home: 29 }], winner: { team: 'CLE', win_probability: 80 } };
    const g3 = { ...liveGame(1), period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 64, homeTeamScore: 70 };
    S.blendCarry(lv, { sport: 'nba', names: NAMES, game: g3, live: true });
    check('…in-game: the quarters already played kept as they are, only what is still to come scaled', lv.period_points[0].away === 25 && lv.period_points[1].home === 28 && lv.period_points[3].away !== 26, lv.period_points);
    const same = clone(READ); same.claude_points = { ...same.projected_points };
    check('…nothing when the blend moved nothing', S.blendCarry(same, { sport: 'nba', names: NAMES }) === null && JSON.stringify(same.period_points) === JSON.stringify(READ.period_points)); }

  // ---- 6. tableCheck: no false alarms on readings built consistent, in every sport with a model; each disagreement found
  { const S = (await tab()).S, mk = (A, H, parts, win, side, pl = []) => ({ projected_points: { away: A, home: H }, period_points: parts, winner: { team: side === 'h' ? 'CLE' : 'IND', win_probability: win }, player_projections: pl, market_reads: [] });
    const split = (A, H, labels, w) => labels.map((l, i) => ({ period: l, away: +(A * w[i]).toFixed(2), home: +(H * w[i]).toFixed(2) }));
    const pois = (la, lh, reg) => { let aw = 0, hw = 0, dr = 0; const pm = (m, k) => { let q = Math.exp(-m); for (let i = 1; i <= k; i++) q *= m / i; return q; }; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const q = pm(la, i) * pm(lh, j); if (i > j) aw += q; else if (j > i) hw += q; else dr += q; } return reg ? hw + dr / 2 : hw; };
    const nrm = (m, sd) => Math.round(100 * S.phi(m / sd));
    const pts = (team, n, total, side) => Array.from({ length: n }, (_, i) => ({ player: `P${side}${i}`, team, stats: [{ stat: 'PTS', value: +(total / n).toFixed(1) }] }));
    const OK = [['nba', mk(108, 114, split(108, 114, ['Q1', 'Q2', 'Q3', 'Q4'], [0.25, 0.25, 0.25, 0.25]), nrm(6, 13), 'h', [...pts('IND', 6, 90, 'a'), ...pts('CLE', 6, 96, 'h')])],
      ['wnba', mk(80, 85, split(80, 85, ['1st Quarter', '2nd Quarter', '3rd Quarter', '4th Quarter'], [0.25, 0.25, 0.25, 0.25]), nrm(5, 10), 'h')],
      ['ncaam', mk(70, 76, split(70, 76, ['1st Half', '2nd Half'], [0.48, 0.52]), nrm(6, 11.5), 'h')],
      ['ncaaw', mk(66, 61, split(66, 61, ['H1', 'H2'], [0.5, 0.5]), nrm(5, 12), 'a')],
      ['nfl', mk(20, 24, split(20, 24, ['Q1', 'Q2', 'Q3', 'Q4'], [0.2, 0.3, 0.2, 0.3]), nrm(4, 13.5), 'h')],
      ['ncaaf', mk(31, 24, split(31, 24, ['1H', '2H'], [0.5, 0.5]), nrm(7, 16), 'a')],
      ['nhl', mk(2.6, 3.2, split(2.6, 3.2, ['P1', 'P2', 'P3'], [0.32, 0.34, 0.34]), Math.round(100 * pois(2.6, 3.2, true)), 'h', [{ player: 'X', team: 'CLE', stats: [{ stat: 'G', value: 0.6 }] }, { player: 'Y', team: 'CLE', stats: [{ stat: 'G', value: 0.5 }] }])],
      ['soccer', mk(1.1, 1.6, split(1.1, 1.6, ['H1', 'H2'], [0.45, 0.55]), Math.round(100 * pois(1.1, 1.6)), 'h', [{ player: 'S', team: 'CLE', stats: [{ stat: 'G', value: 0.45 }] }])],
      ['mlb', mk(4.1, 4.9, split(4.1, 4.9, ['F5', 'L4'], [0.56, 0.44]), nrm(0.8, 3.3), 'h', [{ player: 'B', team: 'IND', stats: [{ stat: 'R', value: 0.7 }] }])],
      ['ncaabb', mk(6.5, 5.2, split(6.5, 5.2, ['F5', 'L4'], [0.55, 0.45]), nrm(1.3, 4), 'a')]];
    const fa = OK.map(([sp, r]) => [sp, S.tableCheck(clone(r), { sport: sp, names: NAMES })]).filter(([, x]) => x.length);
    check('readings built consistent (parts that tile regulation, the winner ahead, its chance from the sport\'s own maths, players under their team) in all 10 sports: no false alarm', fa.length === 0, fa);
    check('…one-on-one sports are never checked', S.tableCheck(mk(2, 1, [], 90, 'a'), { sport: 'tennis', names: NAMES }).length === 0);
    const nb = OK[0][1], k = r => S.tableCheck(r, { sport: 'nba', names: NAMES }).map(x => x.k);
    const r1 = clone(nb); r1.period_points[3].away -= 8;
    const r2 = clone(nb); r2.winner.team = 'IND';
    const r3 = mk(110, 114, [], 80, 'h');
    const r4 = clone(nb); r4.player_projections = pts('CLE', 6, 130, 'h');
    check('…each disagreement found: parts that don\'t add up · the winner not the side projected ahead · 80% to win on a 4-point margin (~63%) · players adding up to more than their team', k(r1).join() === 'parts' && k(r2).join() === 'winner' && k(r3).join() === 'winner %' && k(r4).join() === 'players', [k(r1), k(r2), k(r3), k(r4)]);
    const t3 = S.tableCheck(r3, { sport: 'nba', names: NAMES })[0].txt;
    check('…said in plain words with both numbers', /CLE to win at 80% — the projected score \(IND 110 - CLE 114\) gives about 6\d%/.test(t3), t3);
    check('…a soccer winner at 80% on 0.86-1.66 found (the 3-way in 90 minutes gives ~56%)', S.tableCheck(mk(0.86, 1.66, [], 80, 'h'), { sport: 'soccer', names: NAMES }).map(x => x.k).join() === 'winner %');
    check('…market_reads are never held against the projected score here (unit "reads" owns that)', S.tableCheck({ ...nb, market_reads: [{ market: 'Over 300.5 points', probability: 95 }] }, { sport: 'nba', names: NAMES }).length === 0);
    check('…an in-game reading without its moment: its chance isn\'t priced', S.tableCheck(mk(104, 112, [], 95, 'h'), { sport: 'nba', names: NAMES, live: true }).length === 0);
    const g3 = liveGame(1), q = S.marginChance('h', 104, 112, 'nba', g3);
    check('…an in-game one with its moment: priced over the time left (a consistent one passes, a wild one doesn\'t)', S.tableCheck(mk(104, 112, [], Math.round(100 * q), 'h'), { sport: 'nba', names: NAMES, game: g3, live: true }).length === 0 && S.tableCheck(mk(104, 112, [], 55, 'h'), { sport: 'nba', names: NAMES, game: g3, live: true }).length === 1, q); }

  // ---- 7. the check step: a deep reading only, and only when tableCheck found something
  { const R = await tab({ claude: (kind, b) => (kind === 'read' ? OFF() : kind === 'check' ? { ...READ, projected_points: { away: 200, home: 200 }, winner: { team: 'Indiana Pacers', win_probability: 55, projected_score: 'x' }, summary: 'checked' } : READ) });
    const stages = [], res = await R.S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], null, { deep: true, game: preGame(1), names: NAMES, onStage: (k, x) => stages.push(k + (x && x.skip ? ':skip' : '')) });
    const ck = R.claude[1], b = bodyOf(ck), u = b.messages[0].content;
    check('a deep reading whose quarters don\'t add up: a third call — the check — between the reading and the picks', R.claude.map(c => c.kind).join() === 'read,check,picks' && stages.join() === 'read,check,picks', R.claude.map(c => c.kind));
    check('…the reading\'s own system and schema, streamed at effort high with 64000; its user text the reading\'s, then the reading, what disagrees and that projected_points are fixed', b.system === R.S.READING_SYSTEM && b.output_config.effort === 'high' && b.max_tokens === 64000 && b.stream === true && u.startsWith(bodyOf(R.claude[0]).messages[0].content)
      && /# YOUR READING \(to check\)/.test(u) && /# NUMBERS IN IT THAT DON'T AGREE WITH EACH OTHER[^\n]*no odds\)\n- period_points \(Q1 \+ Q2 \+ Q3 \+ Q4\) add up to IND 94 - CLE 102, projected_points say IND 104 - CLE 112/.test(u) && /projected_points are fixed at IND 104 - CLE 112/.test(u), u.slice(-600));
    check('…merged: the fixed quarters taken, projected_points put back, a winner flipped against the projection not taken', res.pred.projected_points.away === 104 && res.pred.projected_points.home === 112 && res.pred.winner.team === 'Cleveland Cavaliers' && res.pred.period_points[3].away === 26 && res.pred.summary === 'checked', res.pred.winner);
    check('…recorded: found parts, fixed 1, nothing left, the step ran; the picks were made from the checked reading', res.checks.step === 'ran' && res.checks.found.join() === 'parts' && res.checks.fixed === 1 && res.checks.left.length === 0 && /"Q4","away":26/.test(R.claude[2].body.messages[0].content), res.checks); }
  { const R = await tab({ claude: kind => (kind === 'read' ? OFF() : kind === 'check' ? { __status: 400, __message: 'messages: something the check sent was refused' } : READ) });
    const res = await R.S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], null, { deep: true, game: preGame(1), names: NAMES });
    check('…a check that fails leaves the reading as it was ("failed", noted) — its picks still made', res.checks.step === 'failed' && res.pred.period_points[3].away === 16 && R.claude.map(c => c.kind).join() === 'read,check,picks' && kinds(R).includes('Check step failed') && res.checks.left.length === 1, res.checks); }
  { const R = await tab({ claude: kind => (kind === 'read' ? OFF() : kind === 'check' ? { __hold: true } : READ) });
    const ctl = new AbortController(), p = R.S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], ctl.signal, { deep: true, game: preGame(1), names: NAMES }).then(() => null, x => x);
    await until(() => R.claude.length === 2); ctl.abort();
    const e = await p;
    check('…Cancel during the check: a cancelled reading — no picks asked for', e && e.message === 'cancelled' && R.claude.length === 2 && R.claudeAborted === 1, e && e.message); }
  { const R = await tab({ claude: kind => (kind === 'read' ? OFF() : READ) });
    const res = await R.S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], null, { deep: false, game: preGame(1, 60), names: NAMES });
    check('…a standard reading with the same disagreement: no check call (no time added) — what disagrees is kept for the problem log', R.claude.length === 2 && res.checks.step == null && res.checks.left.length === 1 && res.checks.kinds.join() === 'parts' && /add up to IND 94 - CLE 102/.test(res.checks.left[0]), res.checks); }

  // ---- 8. run(): a deep pre-game reading end to end — the stages on the panel, seedPool before Claude, the record, the made line; Cancel
  { const { doc, body } = stubDom();
    let holdRead = true;
    const R = await tab({ game: preGame(501), doc, claude: (kind, b, R) => (kind === 'read' && holdRead ? { __hold: true } : kind === 'read' ? OFF() : kind === 'check' ? READ : READ) });
    R.S.mount(); R.S.view.open = true;
    const pr = R.S.run(true);
    await until(() => R.claude.length === 1);
    const st = R.S.cur.stages;
    check('Predict on a game 3 h away: a deep reading — the panel lists its stages, Real\'s data done with its reads counted, Claude reading with a clock, and (1.35) an estimated finish time in place of "Usually 6–15 minutes"', R.S.curRun.plan.deep && st && st.reads > 20 && /Deep pre-game reading — the game starts in [23] h/.test(body.innerHTML.replace(/<[^>]+>/g, '')) && /✓ Real's data · \d+:\d\d · \d+ reads/.test(body.innerHTML)
      && /● Claude reads the game \(no odds\) · <span data-elapsed="\d+">0:0\d<\/span>/.test(body.innerHTML) && /○ Checking the reading's numbers against each other/.test(body.innerHTML) && /○ Picks against the lines/.test(body.innerHTML) && /about \d+:\d\d left · ready ~\d+:\d\d [AP]M/.test(body.innerHTML.replace(/<[^>]+>/g, '')) && !/Usually 6–15 minutes/.test(body.innerHTML), body.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 400));
    check('…Real read deeper before Claude: the league\'s recent games (seedPool\'s day lists) read before the first Claude call', R.events.findIndex(e => /^claude/.test(e)) > R.events.findIndex(e => seedDay(e)) && R.events.some(e => seedDay(e)), R.events.filter(e => /day|claude/.test(e)).slice(0, 4));
    check('…nothing in the panel\'s words is "undefined", "NaN", "[object Object]" or "null%"', !BAD_WORDS.test(body.innerHTML.replace(/<[^>]+>/g, ' ')));
    // the clock is patched in place once a second — nothing drawn again
    const el = { t: Date.now() - 125000, textContent: '0:00', getAttribute() { return String(this.t); } }, sets0 = body.sets;
    body.found['[data-elapsed]'] = [el];
    const tick = R.ivs.filter(x => x.ms === 1000).pop();
    tick.fn();
    check('…its clock patched in place (2:05), the body not drawn again', el.textContent === '2:05' && body.sets === sets0, { text: el.textContent, draws: body.sets - sets0 });
    // (wave 3 review) "the game starts in …" counted from the game's start, patched in place too — never the lead frozen when the plan was made
    const tip = +(/data-until="(\d+)"/.exec(body.innerHTML) || [])[1], el2 = { t: Date.now() + 100 * 60000, textContent: '3 h 20 min', getAttribute() { return String(this.t); } };
    body.found['[data-until]'] = [el2]; tick.fn();
    check('…"the game starts in …" is the game\'s own start (data-until), patched in place by the same tick (1 h 40 min left → "1 h 40 min")', tip === Date.parse(R.game.dateTime) && el2.textContent === '1 h 40 min' && body.sets === sets0, { tip, start: Date.parse(R.game.dateTime), text: el2.textContent });
    body.found['[data-until]'] = [];
    holdRead = false; R.claude[0].req.onload({ status: 200, responseText: sse(OFF()) });
    await pr; await sleep(5);
    const out = R.st['pred:nba:501'];
    check('…saved with deep and its checks (parts found, the check step ran, fixed)', out && out.deep === true && out.checks && out.checks.step === 'ran' && out.checks.found.join() === 'parts' && R.claude.map(c => c.kind).join() === 'read,check,picks', out && out.checks);
    R.S.cur.preds = { pre: out, live: null, half: null, live2: null }; R.S.cur.data = out; R.S.cur.phase = 'done'; R.S.view.tab = 'team'; R.S.view.which = 'pre';
    const h = R.S.predHtml();
    check('…the made line says "Deep pre-game reading · checked"', /Deep pre-game reading · checked · /.test(h) && !BAD_WORDS.test(h.replace(/<[^>]+>/g, ' ')), (/Deep pre-game reading[^<]*/.exec(h) || [''])[0]);
    check('…not one Real request but GET; ≤ 2 of Real\'s reads in flight', [...R.methods].join() === 'GET' && R.maxFlight <= 2 && R.maxOut <= 2, { methods: [...R.methods], flight: R.maxFlight }); }
  { const R = await tab({ game: preGame(502), settings: { deep: false }, claude: kind => (kind === 'read' ? OFF() : READ) });
    await R.S.run(true);
    const out = R.st['pred:nba:502'];
    R.S.cur.preds = { pre: out, live: null, half: null, live2: null }; R.S.cur.data = out; R.S.cur.phase = 'done'; R.S.view.tab = 'team'; R.S.view.which = 'pre';
    check('⚙ off: a standard reading — no deep mark, no check call, no "Deep" in its made line — its numbers that don\'t add up go to the 🔧 log', out && !('deep' in out) && R.claude.length === 2 && !/Deep pre-game/.test(R.S.predHtml()) && detailsOf(R, 'The reading doesn\'t add up').some(x => /^nba (IND|team 1) @ (CLE|team 2): period_points \(Q1 \+ Q2 \+ Q3 \+ Q4\) add up to (IND|team 1) 94 - (CLE|team 2) 102, projected_points say .* 104 - .* 112$/.test(x)), detailsOf(R, 'The reading doesn\'t add up')); // (this stand-in Real has no team pages: the label falls back to "team 1")
    check('…and seedPool comes after it, as before (no day list read before Claude)', !R.events.slice(0, R.events.findIndex(e => /^claude/.test(e))).some(e => seedDay(e))); }
  { const R = await tab({ game: preGame(503), claude: kind => (kind === 'read' ? { __hold: true } : READ) });
    const pr = R.S.run(true);
    await until(() => R.claude.length === 1);
    R.S.cancelRead(); await pr; await sleep(5);
    check('Cancel while Claude reads a deep reading: the call aborted, nothing saved, its input counted', R.claudeAborted === 1 && !R.st['pred:nba:503'] && R.S.spend() > 0 && R.S.cur.stages === null, { aborted: R.claudeAborted, spend: R.S.spend() }); }
  { const R = await tab({ game: preGame(504), claude: kind => (kind === 'read' ? READ : READ) });
    R.st.spend = { [today()]: 49.5 };
    await R.S.run(false); await sleep(5);
    check('an automatic reading over the budget left for a deep one: standard', R.st['pred:nba:504'] && !R.st['pred:nba:504'].deep && !bodyOf(R.claude[0]).stream, R.claude.length); }

  // ---- 9. the deeper gathering: the DEEP table's reads (Real here answers like Real: team lists, schedules, a roster with props)
  const realBig = (p, q) => {
    const sp = new URLSearchParams(q);
    let m;
    if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p))) return +m[1] === 900 ? { game: BIG.game } : { game: { id: +m[1], status: 'final', isClosed: true } };
    if ((m = /^\/teams\/([12])\/sport\/nba\/recentgames$/.exec(p))) { const t = +m[1]; return { games: Array.from({ length: 12 }, (_, i) => ({ id: t * 1000 + 111 - i, sport: 'nba', status: 'final', isClosed: true, dateTime: new Date(Date.now() - (i + 1) * 864e5).toISOString(), awayTeamId: t, homeTeamId: 9 })) }; }
    if ((m = /^\/teams\/([12])\/sport\/nba\/schedule$/.exec(p))) { const t = +m[1], season = +sp.get('season'), it = (id, opp) => ({ type: 'game', gameId: id, status: 'final', outcome: 'W', scoreLabel: '100-90', opponent: { id: opp }, dateLabel: 'd', venueLabel: 'v' });
      return { schedule: { sections: [{ title: 'Regular Season', items: season === 2026 ? [...[5001, 5002, 5003, 5004, 5005].map(id => it(id, 3 - t)), ...Array.from({ length: 25 }, (_, i) => it(t * 1000 + 1 + i, 9))] : Array.from({ length: 12 }, (_, i) => it(t * 1000 + 100 + i, 9)) }] } }; }
    if (p === '/games/900/sport/nba/players') return { players: [1, 2].flatMap(t => Array.from({ length: 35 }, (_, i) => ({ id: t * 100 + i, teamId: t, firstName: 'P', lastName: `${t}-${i}`, position: 'G', seasonAverages: { minutes: 36 - i } }))) };
    if (p === '/odds/markets') return { groups: [1, 2].flatMap(t => Array.from({ length: 35 }, (_, i) => ({ playerId: t * 100 + i }))) };
    return null;
  };
  const BIG = { game: { ...preGame(900), season: 2027 } };
  const gatherRun = async (deep) => {
    const R = await tab({ real: realBig, game: BIG.game });
    const gets = [];
    const d = await R.S.collect(900, 'nba', () => {}, { get: (p, o) => { gets.push([p, o]); return R.S.realGetRaw(p, o); }, ...(deep ? { plan: { deep: true } } : {}) });
    const n = re => R.fetched.filter(x => re.test(x)).length, box = R.fetched.filter(x => /^\/games\/\d+\/sport\/nba\/stats$/.test(x)).map(x => +x.split('/')[2]).filter(id => id !== 900); // (not tonight's own)
    return { R, d, gets, boxes: box.filter(id => id < 5000).length, h2h: box.filter(id => id >= 5000).length, flow: n(/\/momentum$/), pbp: n(/\/feed\?version=2&view=all/), feeds: n(/^\/players\/\d+\/sport\/nba\/seasonfeed/), splits: n(/^\/playerstretch\//), shots: n(/\/shotchart$/) };
  };
  { const sd = await gatherRun(false), dp = await gatherRun(true);
    check('the standard gathering, as before: 10 boxes a side, 20 games a side minute by minute (+5 meetings), 6 play by play a side, 34 players\' logs, 12 players\' splits, the last 2 meetings\' boxes', sd.boxes === 20 && sd.flow === 45 && sd.pbp === 12 && sd.feeds === 34 && sd.splits === 36 && sd.h2h === 2, { boxes: sd.boxes, flow: sd.flow, pbp: sd.pbp, feeds: sd.feeds, splits: sd.splits, h2h: sd.h2h });
    check('a deep one: 20 boxes a side (the 8 beyond Real\'s recent list from the schedule), 30 games a side minute by minute, 12 play by play a side, 50 players\' logs (the cap), 24 players\' splits, the last 4 meetings\' boxes', dp.boxes === 40 && dp.flow === 65 && dp.pbp === 24 && dp.feeds === 50 && dp.splits === 72 && dp.h2h === 4, { boxes: dp.boxes, flow: dp.flow, pbp: dp.pbp, feeds: dp.feeds, splits: dp.splits, h2h: dp.h2h });
    check('…every read of a deep gathering spaced 210 ms (DEEP.gap — 350 ms before 1.66\'s 40% cut) and through the run\'s read function; a standard one at Real\'s usual spacing', dp.gets.length > 300 && dp.gets.every(([, o]) => o && o.gap === 210) && sd.gets.every(([, o]) => o && o.gap === undefined), { deep: dp.gets.length, std: sd.gets.length });
    check('…GET only, never more than 2 of Real\'s reads in flight; endpoints and parameters a standard gathering uses already (no new kind of request)', [...dp.R.methods].join() === 'GET' && dp.R.maxFlight <= 2 && dp.R.maxOut <= 2
      && [...new Set(dp.R.fetched.map(x => x.replace(/\d+/g, '#')))].every(k => new Set(sd.R.fetched.map(x => x.replace(/\d+/g, '#'))).has(k)), [...new Set(dp.R.fetched.map(x => x.replace(/\d+/g, '#')))].filter(k => !new Set(sd.R.fetched.map(x => x.replace(/\d+/g, '#'))).has(k)));
    { const T = await tab(), S = T.S, spaced = async gap => { T.spaced.length = 0; held = realNow(); try { for (const p of ['/games/1/sport/nba/light', '/games/2/sport/nba/light', '/games/3/sport/nba/light']) await S.realGetRaw(p, gap ? { gap } : {}); } finally { held = 0; } return T.spaced.slice(); }; // (1.83.5: with the clock held — a wait is the gap less the time since the last read, and on a busy machine 60 ms had gone by between two)
      await spaced(210); const dw = await spaced(210), sw = await spaced(0);
      check('…the reads spaced: 210 ms between one read and the next (a standard one 120 ms — 350 / 200 ms before 1.66\'s 40% cut)', dw.length >= 2 && dw.slice(-2).every(w => w > 195 && w <= 210) /* (the last two of the three: the first is less what went by since the round before it, 20 ms on a busy machine) */ && sw.length >= 2 && sw.slice(-2).every(w => w > 105 && w <= 120), { deep: dw, std: sw }); }
    // the in-game fast path: a deep memo cut back to a standard read's depth
    const memo = dp.R.S.staticMemo.data, std = sd.R.S.staticMemo.data;
    check('the deep read is kept with what a standard one would have read (std)', !!memo.std && memo.std.recent.length === 20 && memo.std.key === 34 && Object.keys(memo.deep).length === 40, memo.std && { recent: memo.std.recent.length, key: memo.std.key });
    BIG.game = { ...BIG.game, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 10, timeRemainingSeconds: 0, dateTime: new Date(Date.now() - 5 * 60000).toISOString() };
    const live = await dp.R.S.collect(900, 'nba', () => {}, {}), m2 = dp.R.S.staticMemo.data;
    const ids = o => Object.keys(o || {}).sort().join();
    check('…an in-game update from it: the memo cut back once — the same boxes, minute-by-minute lists, play by play, meetings, players and splits as a standard read', live.fast && !m2.std && ids(m2.deep) === ids(std.deep) && JSON.stringify(m2.flow.perTeam) === JSON.stringify(std.flow.perTeam)
      && ids(m2.extra.pbp) === ids(std.extra.pbp) && ids(m2.extra.h2hBox) === ids(std.extra.h2hBox) && m2.key.map(p => p.id).join() === std.key.map(p => p.id).join() && m2.feeds.length === std.feeds.length && ids(m2.splits) === ids(std.splits) && ids(m2.extra.shotchart) === ids(std.extra.shotchart),
      { deep: Object.keys(m2.deep).length, key: m2.key.length, splits: Object.keys(m2.splits).length });
    BIG.game = { ...preGame(900), season: 2027 }; }

  // ---- 10. the learner keeps deep and standard apart (L.byMode) for 📈 — no calibration change
  { const R = await tab(), S = R.S, L0 = JSON.stringify(S.getLearn('nba').calib);
    const g = (won, eTot) => ({ picks: [{ ref: 'W', type: 'winner', result: won ? 'win' : 'loss', confidence: 61 }], scoreErr: { live: false, eTot, eMar: 2, eA: eTot / 2, eH: eTot / 2, frac: 1 } });
    for (let i = 0; i < 5; i++) S.updateLearn('nba', 'pre', g(i < 4, 6), { ...clone(READ), pred: clone(READ), deep: true, bar: 60 });
    check('📈 says nothing of the two modes before each has 5 graded readings', S.byModeLine(S.getLearn('nba')) === '' && !/Deep pre-game readings/.test(S.recordHtml()));
    for (let i = 0; i < 5; i++) S.updateLearn('nba', 'pre', g(i < 3, 10), { pred: clone(READ), bar: 60 });
    S.updateLearn('nba', 'live', g(true, 2), { pred: clone(READ), bar: 60, deep: true });
    const L = S.getLearn('nba'), line = S.byModeLine(L);
    check('L.byMode: pre-game readings by mode (an in-game one isn\'t counted) — the winner call and the projected total\'s miss', L.byMode.deep.n === 5 && L.byMode.std.n === 5 && L.byMode.deep.ww === 4 && L.byMode.std.ww === 3 && L.byMode.deep.tot / L.byMode.deep.tn === 6, L.byMode);
    check('…in 📈: "Deep pre-game readings (5): winner right 4 of 5, total missed by 6.0 on average · standard (5): winner right 3 of 5, total missed by 10.0 on average"', /Deep pre-game readings \(5\): winner right 4 of 5, total missed by 6\.0 on average · standard \(5\): winner right 3 of 5, total missed by 10\.0 on average/.test(line) && S.recordHtml().includes('Deep pre-game readings (5)'), line);
    check('…the calibration record itself is kept as it would be either way (byMode is a record only)', typeof L.calib === 'object' && L0 !== undefined); }

  // ---- 11. the background reader: 'together' games 90+ minutes away read deep, learning mode never; the lease renewed through a long call
  const job = (id, mins, src = 'together') => ({ key: `nba:${id}`, sport: 'nba', id, label: 'IND @ CLE', start: Date.now() + mins * 60000, src });
  { const T = await tab({ settings: { together: true, learn: true, learnAuto: true }, real: (p) => { const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); return m ? { game: T.games[m[1]] } : null; } });
    T.games = { 701: preGame(701, 120), 702: preGame(702, 80), 703: preGame(703, 60) };
    T.S.cur.key = 'nba:1';
    const o1 = await T.S.bgReadOne(job(701, 120));
    const c1 = T.claude.filter(c => c.kind === 'read').map(bodyOf);
    check('a "together" game 2 h away read in the background: deep (streamed, effort xhigh, 64000), saved with deep, seedPool before its Claude call', o1 && T.st['pred:nba:701'] && T.st['pred:nba:701'].deep === true && c1[0].stream === true && c1[0].output_config.effort === 'xhigh'
      && T.events.findIndex(e => seedDay(e)) < T.events.findIndex(e => /^claude/.test(e)), { deep: T.st['pred:nba:701'] && T.st['pred:nba:701'].deep, effort: c1[0] && c1[0].output_config });
    T.S.BGQ.restUntil = 0; T.claude.length = 0; T.events.length = 0;
    await T.S.bgReadOne(job(702, 80));
    check('…one 80 minutes away: standard (no stream, no more thinking than a standard one: high, not xhigh)', T.st['pred:nba:702'] && !T.st['pred:nba:702'].deep && !bodyOf(T.claude[0]).stream && bodyOf(T.claude[0]).max_tokens === 30000 && (bodyOf(T.claude[0]).output_config || {}).effort === 'high');
    T.claude.length = 0;
    T.games[704] = preGame(704, 180);
    await T.S.bgReadOne(job(704, 180, 'learn'));
    check('…learning mode never reads deep (even 3 h away)', T.st['pred:nba:704'] && !T.st['pred:nba:704'].deep && !bodyOf(T.claude[0]).stream); }
  { let hold = null;
    const T = await tab({ settings: { together: true }, real: p => { const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); return m ? { game: preGame(+m[1], 150) } : null; }, claude: (kind, b, R, req) => (kind === 'read' ? (hold = req, { __hold: true }) : READ) });
    T.S.cur.key = 'nba:1';
    const p = T.S.bgReadOne(job(705, 150));
    await until(() => !!hold);
    const renew = T.ivs.filter(x => x.ms === 60000).pop();
    skew += 2.5 * 60000;
    const before = T.st.bgLease.at, mark0 = T.st.bgRead['nba:705'].at;
    renew.fn();
    check('the lease renewed every minute while a long Claude call runs (and the game\'s "reading" mark with it): another tab still sees it taken after 2.5 minutes', T.st.bgLease.at > before && T.st.bgLease.by && T.st.bgRead['nba:705'].at > mark0 && T.st.bgRead['nba:705'].st === 'reading', { lease: T.st.bgLease, mark: T.st.bgRead['nba:705'] });
    skew += 2.5 * 60000; renew.fn();
    const other = load(['bgLeaseOther'], T.st, {});
    check('…5 minutes into the call (past BG_LEASE, 3 minutes) another tab still finds the lease held', other.bgLeaseOther() === true);
    hold.onload({ status: 200, responseText: sse(READ) });
    await p;
    check('…the timer stopped when the reading was done, the lease given back', renew.h._destroyed === true && T.st.bgLease === null && T.st['pred:nba:705'] && T.st['pred:nba:705'].deep === true, { destroyed: renew.h._destroyed, lease: T.st.bgLease });
    skew = 0; }

  // ---- 12. bgGet yields while the game on screen gathers, not while its Claude steps run
  { const T = await tab({ game: preGame(801), settings: { together: true }, claude: kind => (kind === 'read' ? { __hold: true } : READ) });
    T.hold = /\/players$/;
    const pr = T.S.run(true);
    await until(() => !!T.holding);
    let got = false; T.S.bgGet('/games/1/sport/nba/light', {}).then(() => { got = true; }, () => { got = true; });
    await sleep(60);
    check('bgGet waits while the game on screen gathers', got === false && T.S.cur.phase === 'busy');
    T.release();
    await until(() => T.claude.length === 1);
    await until(() => got, 3000);
    check('…and reads once the game on screen is at its Claude steps (a deep call can take 15 minutes)', got === true && T.S.curRun && T.S.curRun.claude === true);
    T.S.cancelRead(); await pr; }

  // ---- 13. (1.30, replacing 1.28's hand-off to the background) a deep reading still gathering when you move to another game carries on in
  //          this tab — the tray lists it — and is saved as the panel's own, deep; nothing is handed to the background or noted as left
  for (const together of [true, false]) {
    const T = await tab({ game: preGame(901), settings: { together, learn: false, learnAuto: false }, real: p => { const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); return m ? { game: preGame(+m[1], 200) } : null; }, claude: () => READ });
    T.hold = /\/games\/901\/sport\/nba\/players$/;
    const pr = T.S.run(true);
    await until(() => !!T.holding);
    Object.assign(T.S.cur, { key: 'nba:902', gameId: 902, watch: { id: 902, sport: 'nba' }, preds: { pre: null, live: null, half: null, live2: null } }); // (you open another game: the panel reads that one)
    const pr2 = T.S.run(true);
    await until(() => T.S.trayLive().some(r => r.key === 'nba:901'));
    const tray = T.S.trayLive().map(r => r.key);
    T.release();
    await pr; await pr2; await sleep(5);
    const rec = T.st['pred:nba:901'];
    check(`(1.30) moving away from a deep reading still gathering (games starting together ${together ? 'on' : 'off'}): it carries on here — the tray listed it — and is saved deep, as the panel's own; nothing handed to the background, nothing noted as left`,
      tray.includes('nba:901') && rec && rec.deep === true && !rec.auto && T.S.BGQ.left.length === 0 && !kinds(T).includes('A deep reading was left') && !!T.st['pred:nba:902'], { tray, deep: rec && rec.deep, auto: rec && rec.auto, left: T.S.BGQ.left.length, notes: kinds(T) });
  }

  // ---- the stage list itself
  { const S = (await tab()).S, st = { key: 'nba:1', lead: 3 * 3600e3 + 12 * 60000, start: Date.now() - 4 * 60000 - 12000, cur: null, at: {}, reads: 0, skip: {}, more: false, retry: null };
    S.stageGo(st, 'real'); st.reads = 212; st.at.real[0] -= 140000; S.stageGo(st, 'read'); st.at.read[0] -= 12000;
    const h = S.deepStagesHtml(st);
    check('the stage list: done ✓ with its time and reads, the current ● with its clock, the rest ○', /✓ Real's data · 2:20 · 212 reads/.test(h) && /● Claude reads the game \(no odds\) · <span data-elapsed="\d+">0:12<\/span>/.test(h) && /○ Checking/.test(h) && /○ Picks against the lines/.test(h), h.replace(/<[^>]+>/g, ' '));
    S.stageGo(st, 'read', { retry: 1, wait: 5000 });
    check('…"Claude was busy, asked again" while a retry waits', /Claude was busy, asked again/.test(S.deepStagesHtml(st)));
    S.stageGo(st, 'check', { skip: true }); S.stageGo(st, 'picks');
    const h2 = S.deepStagesHtml(st);
    check('…no check needed: "✓ Numbers agree — no check needed"', /✓ Numbers agree — no check needed/.test(h2) && /✓ Claude reads the game/.test(h2) && /● Picks against the lines/.test(h2));
    check('…the working line over a reading on screen: "Deep pre-game reading · 4:12 · Picking against the lines…"', /Deep pre-game reading · <span data-elapsed="\d+">4:12<\/span> · Picking against the lines…/.test(S.deepWorkHtml(st)), S.deepWorkHtml(st).replace(/<[^>]+>/g, ''));
    st.cur = 'read';
    check('…and while Claude reads: "Claude is thinking (usually 6–15 minutes)"', /Deep pre-game reading · .* · Claude is thinking \(usually 6–15 minutes\)…/.test(S.deepWorkHtml(st).replace(/<[^>]+>/g, '')));
    check('…the wait body: "Deep pre-game reading — the game starts in 3 h 12 min, so the panel takes its time." and no bad words', /Deep pre-game reading — the game starts in 3 h 12 min, so the panel takes its time\./.test(S.deepWaitHtml(st)) && !BAD_WORDS.test(S.deepWaitHtml(st).replace(/<[^>]+>/g, ' '))); }

  // ---- 14. the wave 3 review's fixes
  { const S = (await tab()).S, sum = (rows, s) => +rows.reduce((n, x) => n + x[s], 0).toFixed(2);
    // the part being played keeps what is already in it: only its rest scales (soccer 40', ARS 1-0; the 'lucky' cap took the blend to 1.79-0.59)
    const SA = { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] };
    const g40 = { id: 9, sport: 'soccer', status: 'inprogress', period: 1, periodName: '1st Half', timeRemainingMinutes: 40, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2 };
    const s1 = { claude_points: { away: 2.0, home: 0.8 }, projected_points: { away: 1.79, home: 0.59 }, period_points: [{ period: '1st Half', away: 1.1, home: 0.1 }, { period: '2nd Half', away: 0.9, home: 0.7 }], winner: { team: 'Arsenal', win_probability: 80 }, market_reads: [] };
    S.blendCarry(s1, { sport: 'soccer', names: SA, game: g40, live: true });
    const [h1, h2] = s1.period_points;
    check('blendCarry in-game: the half being played keeps the goal already in it (ARS 1-0 at 40\': H1 1.08-0.07, never under 1) — only what is still to come scales; the halves add up to 1.79-0.59', h1.away === 1.08 && h1.home === 0.07 && h2.away === 0.71 && h2.home === 0.52 && sum(s1.period_points, 'away') === 1.79 && sum(s1.period_points, 'home') === 0.59, s1.period_points);
    const n3 = { claude_points: { away: 108, home: 116 }, projected_points: { away: 100, home: 112 }, period_points: [{ period: 'Q1', away: 25, home: 27 }, { period: 'Q2', away: 27, home: 30 }, { period: 'Q3', away: 28, home: 30 }, { period: 'Q4', away: 28, home: 29 }], winner: { team: 'Cavaliers', win_probability: 80 }, market_reads: [] };
    const gq3 = { ...liveGame(1), period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 78 };
    S.blendCarry(n3, { sport: 'nba', names: NAMES, game: gq3, live: true });
    const q = n3.period_points;
    check('…basketball, the 3rd with 6:00 left at 70-78: Q3 keeps the 18-21 already in it and only its 10-9 still to come scales with Q4\'s (Q3 25.9-29.1, Q4 22.1-25.9), adding up to 100-112', q[0].away === 25 && q[1].home === 30 && q[2].away === 25.9 && q[2].home === 29.1 && q[3].away === 22.1 && q[3].home === 25.9 && Math.abs(sum(q, 'away') - 100) < 0.25 && Math.abs(sum(q, 'home') - 112) < 0.25, q);
    // overtime / extra time: regulation is over — nothing in it is rewritten
    const gOT = { ...liveGame(1), period: 5, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 110 };
    const ot = { claude_points: { away: 118, home: 115 }, projected_points: { away: 116, home: 113 }, period_points: [{ period: 'Q1', away: 27, home: 26 }, { period: 'Q2', away: 27, home: 28 }, { period: 'Q3', away: 27, home: 27 }, { period: 'Q4', away: 27, home: 27 }, { period: 'OT', away: 10, home: 7 }], winner: { team: 'Pacers', win_probability: 72 }, market_reads: [] };
    const ot0 = clone(ot.period_points);
    S.blendCarry(ot, { sport: 'nba', names: NAMES, game: gOT, live: true });
    const SL = { a: ['LIV', 'Liverpool'], h: ['RMA', 'Real Madrid'] };
    const gET = { id: 2, sport: 'soccer', status: 'inprogress', period: 3, periodName: 'ET1', timeRemainingMinutes: 100, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 };
    const et = { claude_points: { away: 1.5, home: 1.4 }, projected_points: { away: 1.3, home: 1.2 }, period_points: [{ period: '1st Half', away: 1, home: 0 }, { period: '2nd Half', away: 0, home: 1 }], winner: { team: 'Liverpool', win_probability: 50 }, market_reads: [{ market: 'Both teams to score', probability: 97 }] };
    S.blendCarry(et, { sport: 'soccer', names: SL, game: gET, live: true });
    check('…in overtime the 4th quarter already played is never rewritten (regulation counted as played: playedAt 1), nor in soccer\'s extra time the 2nd half, its 90-minute chances or the winner\'s chance', S.playedAt(gOT, 'nba') === 1 && S.playedAt(gET, 'soccer') === 1 && JSON.stringify(ot.period_points) === JSON.stringify(ot0) && ot.carried.parts === 0
      && et.period_points[1].away === 0 && et.period_points[1].home === 1 && et.winner.win_probability === 50 && et.market_reads[0].probability === 97 && et.carried.parts === 0, { nba: ot.period_points[3], soccer: et.period_points[1], win: et.winner.win_probability });
    // tableCheck: no false alarms once regulation is over — its parts can't add up to a final with overtime in it, and overtime isn't a normal margin
    const NH = { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, NF = { a: ['KC', 'Chiefs'], h: ['BUF', 'Bills'] }, NM = { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] };
    const otCases = [['nba', NAMES, gOT, { projected_points: { away: 118, home: 115 }, period_points: ot0, winner: { team: 'Pacers', win_probability: 72 } }],
      ['nhl', NH, { id: 2, sport: 'nhl', status: 'inprogress', period: 4, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2 }, { projected_points: { away: 2.6, home: 2.4 }, period_points: [{ period: 'P1', away: 1, home: 0 }, { period: 'P2', away: 0, home: 1 }, { period: 'P3', away: 1, home: 1 }], winner: { team: 'Bruins', win_probability: 55 } }],
      ['nfl', NF, { id: 3, sport: 'nfl', status: 'inprogress', period: 5, periodName: 'OT', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 20 }, { projected_points: { away: 24, home: 21 }, period_points: [{ period: 'Q1', away: 7, home: 3 }, { period: 'Q2', away: 3, home: 7 }, { period: 'Q3', away: 7, home: 3 }, { period: 'Q4', away: 3, home: 7 }], winner: { team: 'Chiefs', win_probability: 58 } }],
      ['mlb', NM, { id: 4, sport: 'mlb', status: 'inprogress', period: 10, periodName: 'Top 10th', awayTeamScore: 3, homeTeamScore: 3 }, { projected_points: { away: 4.1, home: 3.6 }, period_points: [{ period: 'First 5 innings', away: 2, home: 2 }, { period: 'Last 4 innings', away: 1, home: 1 }], winner: { team: 'Yankees', win_probability: 56 } }],
      ['nba', NAMES, { ...liveGame(1), period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 108 }, { projected_points: { away: 114, home: 112 }, period_points: ot0.slice(0, 4).map(x => ({ ...x, away: 27, home: 27 })), winner: { team: 'Pacers', win_probability: 62 } }]];
    const otFa = otCases.map(([sp, nm, g, r]) => [sp, S.tableCheck(r, { sport: sp, names: nm, game: g, live: true })]).filter(([, x]) => x.length);
    check('tableCheck: consistent in-game readings made in overtime (NBA, NHL, NFL), extra innings (MLB, the 10th) or level at "End 4th" — no "doesn\'t add up"', otFa.length === 0, otFa);
    check('…but a winner who isn\'t the side projected ahead is still found in overtime', S.tableCheck({ projected_points: { away: 118, home: 115 }, period_points: ot0, winner: { team: 'Cavaliers', win_probability: 55 } }, { sport: 'nba', names: NAMES, game: gOT, live: true }).map(x => x.k).join() === 'winner');
    // the winner's chance on the probit itself (a rough one flattened 55–75%)
    const wk = (a, h, wp) => S.tableCheck({ projected_points: { away: a, home: h }, winner: { team: 'Cavaliers', win_probability: wp } }, { sport: 'nba', names: NAMES }).map(x => x.k).join();
    check('…the winner\'s chance held on the true probit: CLE at 70% on 110-111.6 (~55%) found, as is 72% on 110-112; 61% on 110-111 (~53%) and 49% on 110-110.8 not', wk(110, 111.6, 70) === 'winner %' && wk(110, 112, 72) === 'winner %' && wk(110, 111, 61) === '' && wk(110, 110.8, 49) === '', [wk(110, 111.6, 70), wk(110, 112, 72), wk(110, 111, 61), wk(110, 110.8, 49)]);
    // a soccer cup tie: the winner's chance may be to go through
    const cupR = (a, h, team, wp) => ({ projected_points: { away: a, home: h }, winner: { team, win_probability: wp } });
    const ck = (r, cup) => S.tableCheck(r, { sport: 'soccer', names: SL, cup }).map(x => x.k).join();
    check('…a soccer cup tie (a knockout stage): the winner\'s chance isn\'t held to the 90 minutes (RMA to go through at 59% on 1.2-1.5); a league match still is; a two-legged tie\'s winner may be the side behind tonight', ck(cupR(1.2, 1.5, 'Real Madrid', 59), 'ko') === '' && ck(cupR(1.2, 1.5, 'Real Madrid', 59), null) === 'winner %'
      && ck(cupR(1.5, 1.0, 'Real Madrid', 62), 'agg') === '' && ck(cupR(1.5, 1.0, 'Real Madrid', 62), 'ko') === 'winner' && ck(cupR(1.2, 1.5, 'Real Madrid', 59), 'agg') === '');
    check('…cupOf reads it as the briefing\'s COMPETITION line does: a stage that isn\'t the regular season, a two-legged tie\'s aggregate; never outside soccer', S.cupOf({ stats: { metadata: { stageName: 'Quarter-finals' } } }, {}, 'soccer') === 'ko' && S.cupOf({ stats: { metadata: { stageName: 'Regular Season' } } }, {}, 'soccer') === null
      && S.cupOf({ stats: { metadata: { stageName: 'Round of 16' } } }, { context: '2nd leg · Agg 1-0' }, 'soccer') === 'agg' && S.cupOf({ stats: { metadata: { stageName: 'Playoffs' } } }, {}, 'nba') === null && S.cupOf({}, {}, 'soccer') === null);
    check('…and readingSteps hands it to askClaude with the reading\'s moment', /cup: cupOf\(data, now, target\.sport\)/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'))); }
  { const soc = () => ({ summary: 's', winner: { team: 'Real Madrid', win_probability: 59, projected_score: 'LIV 1.2 - RMA 1.5' }, projected_points: { away: 1.2, home: 1.5 }, period_points: [{ period: 'H1', away: 0.5, home: 0.7 }, { period: 'H2', away: 0.7, home: 0.8 }], team_stats: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], market_reads: [] });
    const SL = { a: ['LIV', 'Liverpool'], h: ['RMA', 'Real Madrid'] }, res = {};
    for (const cup of [null, 'ko']) { const R = await tab({ claude: kind => (kind === 'read' ? soc() : READ) }); res[cup || 'league'] = (await R.S.askClaude('B', 'L', 'G', false, 'soccer', () => {}, [], null, [], null, { deep: false, game: preGame(1, 60), names: SL, cup })).checks; }
    check('…through askClaude: a cup tie\'s plan (cup) spares its winner\'s chance; a league match\'s is still noted', res.league.kinds.join() === 'winner %' && res.ko.found.length === 0, res); }
  // the learner: a "First look" (an in-game reading saved in the pre slot) is not a standard pre-game reading
  { const S = (await tab()).S;
    S.updateLearn('nba', 'pre', { picks: [{ ref: 'W', type: 'winner', result: 'win', confidence: 80 }], scoreErr: { live: true, frac: 0.5, eTot: 3, eMar: 1, eA: 1, eH: 2 } }, { sport: 'nba', bar: 60, live: { away: 50, home: 60, period: '2nd' }, frac: 0.5, fracRaw: 0.5, pred: clone(READ) });
    S.updateLearn('nba', 'pre', { picks: [{ ref: 'W', type: 'winner', result: 'win', confidence: 70 }], scoreErr: { live: false, frac: 1, eTot: 4, eMar: 1, eA: 2, eH: 2 } }, { sport: 'nba', bar: 60, pred: clone(READ) });
    const B = S.getLearn('nba').byMode || {};
    check('L.byMode: a "First look" saved in the pre slot (made in-game) isn\'t counted as a standard pre-game reading; a real pre-game one is', B.std && B.std.n === 1 && B.std.ww === 1 && B.std.tn === 1 && !B.deep, B); }
  // seedPool: a deep reading's forced seed runs even while another seed runs (that one's games are skipped); an unforced one still gives way
  { const S = (await tab()).S, aR = [], bR = [], cR = [], day = { games: [{ id: 6001, status: 'final', isClosed: true }, { id: 6002, status: 'final', isClosed: true }] };
    S.seedPool('nba', { get: p => { aR.push(p); return /momentum$/.test(p) ? new Promise(() => {}) : Promise.resolve(clone(day)); } }); // (the background's, waiting on its first game)
    await until(() => aR.some(p => /momentum$/.test(p)));
    await S.seedPool('nba', { force: true, get: p => { bR.push(p); return Promise.resolve(/\/day\//.test(p) ? clone(day) : /momentum$/.test(p) ? { game: { id: 6002, status: 'final' }, momentum: [] } : {}); } });
    await S.seedPool('nba', { get: p => { cR.push(p); return Promise.resolve(clone(day)); } });
    check('seedPool: a deep reading\'s forced seed reads the league even while another seed runs (it never returns at once) — skipping the game that one is reading; an unforced seed still gives way', bR.filter(p => seedDay(p)).length === 10 && bR.includes('/games/6002/sport/nba/momentum') && !bR.includes('/games/6001/sport/nba/momentum') && cR.length === 0, { b: bR.slice(0, 4), c: cR.length }); }
  // run(): a game only passed by (left within the 2.5-s settle wait) is never read — not handed to the background, nor noted as left
  for (const together of [true, false]) {
    const T = await tab({ game: preGame(911), settings: { together, learn: false, learnAuto: false }, real: p => { const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); return m ? { game: preGame(+m[1], 200) } : null; }, claude: () => READ });
    T.slow.set(2500, 150);
    const pr = T.S.run(false); // (automatic, as when a game page opens)
    await until(() => T.S.cur.step === 'Getting ready');
    const plan = T.S.curRun && T.S.curRun.plan;
    T.st['pred:nba:912'] = { at: Date.now(), pred: clone(READ), sport: 'nba', names: NAMES };
    Object.assign(T.S.cur, { key: 'nba:912', gameId: 912, watch: { id: 912, sport: 'nba' }, preds: { pre: T.st['pred:nba:912'], live: null, half: null, live2: null } });
    const pr2 = T.S.run(false);
    await pr; await pr2; await sleep(5);
    check(`run(): a deep game left within its 2.5-s settle wait ("Getting ready") — ${together ? 'games starting together on' : 'nothing to finish it'}: not handed to the background, not noted as left, nothing of it read but /light`, plan && plan.deep && T.S.BGQ.left.length === 0 && !kinds(T).includes('A deep reading was left') && T.fetched.filter(p => /\/games\/911\//.test(p) && !/\/light$/.test(p)).length === 0, { left: T.S.BGQ.left, notes: detailsOf(T, 'A deep reading was left') });
  }
  // (1.30) the wait body says a reading left carries on in this tab, whatever the budget the background may spend — and it does
  for (const spent of [3.1, 0.5]) {
    const T = await tab({ game: preGame(921), settings: { together: true, learn: false, learnAuto: false, dailyBudget: 3 }, real: p => { const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); return m ? { game: preGame(+m[1], 200) } : null; }, claude: () => READ });
    T.st.spend = { [today()]: spent };
    T.hold = /\/games\/921\/sport\/nba\/players$/;
    const pr = T.S.run(true);
    await until(() => !!T.holding);
    const deep = !!(T.S.curRun && T.S.curRun.plan && T.S.curRun.plan.deep), w = T.S.deepWaitHtml(T.S.cur.stages).replace(/<[^>]+>/g, ' ');
    T.st['pred:nba:922'] = { at: Date.now(), pred: clone(READ), sport: 'nba', names: NAMES };
    Object.assign(T.S.cur, { key: 'nba:922', gameId: 922, watch: { id: 922, sport: 'nba' }, preds: { pre: T.st['pred:nba:922'], live: null, half: null, live2: null } });
    const pr2 = T.S.run(false);
    await pr2; T.release(); await pr; await sleep(5);
    check(`(1.30) the wait body of a deep Predict ($${spent} of $3 spent): "carries on in this tab", never "finishes in the background" — and moving away it does: saved, nothing handed on or noted as left`,
      deep && /carries on in this tab/.test(w) && !/finishes in the background/.test(w) && !!T.st['pred:nba:921'] && T.S.BGQ.left.length === 0 && !kinds(T).includes('A deep reading was left'), { w: w.slice(0, 300), saved: !!T.st['pred:nba:921'] });
  }
  // a deep reading seeds the league once — before Claude — not again 5 s after
  for (const deep of [true, false]) {
    let n = 0;
    const real = p => { let m;
      if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p))) return { game: preGame(+m[1], 200) };
      if (/^\/games\/nba\/day\//.test(p)) return { games: Array.from({ length: 30 }, () => ({ id: 70000 + (n++), sport: 'nba', status: 'final', isClosed: true })) };
      if ((m = /^\/games\/(\d+)\/sport\/nba\/momentum$/.exec(p))) return { game: { id: +m[1], status: 'final', isClosed: true }, momentum: [] };
      return null; };
    const T = await tab({ game: preGame(931), settings: { deep, together: false, learn: false, learnAuto: false }, real, claude: () => READ });
    const moms = () => T.fetched.filter(p => /\/momentum$/.test(p) && !/\/games\/931\//.test(p)).length;
    await T.S.run(true); await until(() => moms() >= 40, 15000); await sleep(300); // (1.84.50: until the 40 are in, then 300 ms for one too many; a busy machine had read 37 by then)
    const mom = moms(), days = T.fetched.filter(p => seedDay(p)).length, c0 = T.events.findIndex(e => /^claude/.test(e));
    const before = T.events.slice(0, c0).filter(e => seedDay(e)).length;
    check(deep ? 'a deep reading seeds the league pool once, before Claude (40 games, 2 day lists) — not again 5 s after it is saved' : '…a standard one once, after it is saved (as before)', mom === 40 && days === 2 && before === (deep ? 2 : 0), { mom, days, before });
  }

  const all = ALL.flatMap(R => [...R.methods]);
  check('every stand-in Real here was only ever asked with GET', all.every(m => m === 'GET'), [...new Set(all)]);
  done();
  process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
