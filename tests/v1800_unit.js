// The two savings (the owner, Dec 23 2026, asked "Do you approve both savings?": "Yes"):
//   S1 — a games list pays for its long instructions once: of several games read at once the first goes marked and streamed, the others
//        wait until its answer has begun, then read what it kept — and a list too short to earn it back sends them plain.
//   S2 — learning mode's own readings go through Anthropic's batch at half price: sent, waited for, finished; let go when the game is
//        opened, taken by a list or too late; never paid twice by choice, never past the day's budget.
//   R  — what its review found: an answer already there is used, a counted one kept, a game's own hold never in its way, what is held said.
//   P  — what Claude is told: every request of a list of 6 and of a learning day against the base's, byte for byte.
//   C  — what a made-up night costs, before and after.
// Real is a stand-in (made-up games, GET only), Anthropic a stand-in with its cache's own rule and its bill (tests/_anth.js).
//   node tests/v1800_unit.js      (RP_FILE=<another copy of the script>: its checks fail on the base — 13438ed)
'use strict';
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path');
const { M56 } = require('./_models'); // (1.80.0, the models: an older build's request as the newest models are asked)
const { load, check, done } = require('./_script'), { gitShow, noHistory } = require('./_git'), { anth, sse, marked, sysText, userText, billOf } = require('./_anth');
const FX = require('../tools/preview/fixtures');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const hasName = (src, n) => new RegExp(`\\b(?:const|let|function|async function) (?:[\\w$]+ = [^;\\n]*, )*${n.replace('$', '\\$')}\\b`).test(src) || new RegExp(`[,\\s]${n} = `).test(src);
const realNow = Date.now; let skew = 0, frozen = 0; Date.now = () => (frozen || realNow()) + skew;
const noon = () => { frozen = 0; skew = new Date(realNow()).setHours(12, 0, 0, 0) - realNow(); }; // (each part begins at noon: a game two hours on is on the same day's list, whenever the test is run)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 6000) => { const t0 = realNow(); while (realNow() - t0 < ms) { try { if (f()) return true; } catch { /* not yet */ } await sleep(4); } return false; };
const clone = x => JSON.parse(JSON.stringify(x)), MIN = 60000, SON = 'claude-sonnet-5-5', HAI = 'claude-haiku-5-5';
const tryA = async f => { try { return await f(); } catch (e) { return { threw: String((e && e.message) || e), e }; } };
/** each part on its own: one that crashes on another copy of the script is a failed check, never the file's stop */
const ONLY = process.env.PART ? new RegExp(process.env.PART) : null, T0 = realNow();
const part = async (name, f) => { if (ONLY && !ONLY.test(name)) return; const t = realNow(); noon(); try { await f(); if (process.env.TIMES) console.log(`      (${name}: ${realNow() - t} ms)`); } catch (e) { check(`${name}: ran to its end`, false, String((e && e.stack) || e).slice(0, 400)); } };

const ids = [501, 502, 503, 504, 505, 506], TM = [...FX.TEAMS.nba, ...FX.MORE.nba];
const sides = i => [TM[(2 * (i - 501)) % TM.length], TM[(2 * (i - 501) + 1) % TM.length]];
const PICK = t => ({ team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }], player_props: [] });
const READ = (a = 'Away', h = 'Home') => ({ summary: 's', winner: { team: h, win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 }, ...PICK(), player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] });
const NAMES = ['BGQ', 'showPinned', 'activate', 'hplCount', 'hplComing', 'HPL_HELD_TXT', 'HPL_COMING_TXT', 'hplKept', 'cancelRead', 'declinedHas', 'cur', 'view', 'bgTick', 'bgReadOne', 'bgNextLearn', 'bgGate', 'bgMay', 'multiMay', 'multiPut', 'multiGet', 'multiGames', 'multiProgress', 'multiStop', 'multiResume', 'bgHereClaude', 'multiTake', 'wrappedFetch', 'claudeJson', 'spend', 'heldElse', 'TAB_ID', 'bgReadAll', 'loadPreds', 'diag',
  'settings', 'mpState', 'mpSee', 'multiPar', 'run', 'bgLearnNow', 'learnModeHtml', 'settingsHtml', 'diagReport', 'netWords', 'netOk', 'READING_SYSTEM', 'READING_SCHEMA', 'READING_HINT', 'r1Kept', 'keyPrint', 'usageCost', 'spendToday', 'gameHeld', 'fgMark', 'bgRunOf', 'bgHere', 'storeFam', 'readingSteps',
  '~bstHeard', 'bstLead', 'bstRest', 'bstNeed', 'bstBegun', 'bstWorth', 'multiMore', 'BST_WAIT', 'BST_TXT', 'ccState', 'hplTick', 'hplLook', 'hplMem', 'hplGet', 'hplAll', 'hplPut', 'hplHeld', 'hplLetGo', 'hplOn', 'hplAway', 'hplReport', 'HPL_FAR', 'HPL_NEAR', 'HPL_USE', 'HPL_MAX', 'HPL_HB', 'hplWaitTxt',
  'hplTake', 'bgFind', 'bgNextLeft', 'bgLeave', 'boardGames', 'HPL_MIN', 'r1Keep', 'pickHtml', 'pickCost', 'multiHtml', 'multiHomeHtml', 'flWhy', 'bgFin', 'declined', 'HOLD_KEY', 'mxQueue', 'lnSnap', 'hplPosting', 'MULTI_OFF_TXT', 'BG_OFF_TXT'];
const namesIn = new Map(), namesOf = src => { if (!namesIn.has(src)) namesIn.set(src, NAMES.filter(n => hasName(src, n.replace('~', '')))); return namesIn.get(src); };
/** A tab: o.games ({ id: minutes before the start }), o.anth (the stand-in's options), o.settings, o.st (a storage shared with another tab), o.src */
async function tab(o = {}) {
  const src = o.src || SRC, st = o.st || {}, T = o.T0 || Date.now();
  if (!st.settings) st.settings = { minConf: 60, learn: true, learnAuto: true, learnPerDay: 4, apiKey: 'sk-ant-first', dailyBudget: 50, auto: true, together: false, deep: true, model: SON, open: true, pinned: true, ...(o.settings || {}) };
  const games = o.fx || Object.entries(o.games || Object.fromEntries(ids.map(i => [i, 180]))).map(([id, m]) => { const [a, h] = sides(+id); return FX.makeGame({ sport: 'nba', id: +id, away: a, home: h, T0: Math.round((T + m * MIN) / MIN) * MIN, seed: +id, ...(o.deepFx ? { deep: true } : {}) }); });
  const A = o.A || anth({ answer: (k, b) => (k === 'read' ? READ() : PICK()), ...(o.anth || {}) });
  const R = { st, A, games, fetched: [], methods: new Set(), waits: [], patch: {}, hide: [], dead: false }, never = () => new Promise(() => {}), live = fn => (...a) => (R.dead ? undefined : fn(...a));
  const f = (url, init = {}) => { if (R.dead) return never(); const u = new URL(url), p = u.pathname; if (!o.still) skew += 200; R.fetched.push(p + u.search); R.methods.add(init.method || 'GET'); let b = FX.answer(games, p + u.search, {}); b = clone(b || {});
    const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); if (m && R.patch[m[1]] && b.game) Object.assign(b.game, R.patch[m[1]]);
    return sleep(1).then(() => (R.dead ? never() : { status: 200, ok: true, headers: { get: () => null }, json: async () => b })); };
  const timers = (fn0, ms) => { const fn = live(fn0), at = new Error().stack || ''; if (/\bbstHold\b/.test(at)) { R.waits.push(ms); const due = Date.now() + ms; return setTimeout(() => { if (Date.now() < due) skew += due - Date.now(); fn(); }, R.holdMs ?? Math.max(1, ms / 100)); } // (S1's wait: 45 s → 450 ms, the clock moved on with it)
    if (/\bthrottle\b/.test(at)) return setTimeout(fn, 1); if (/\bhplTake\b/.test(at)) return setTimeout(fn, ms / 16); if (/\bsleepFor\b|\bhplPost\b/.test(at)) { R.slept = (R.slept || []).concat(ms); return setTimeout(fn, Math.min(ms / 100, 60)); } return ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)); };
  const own = new Proxy(st, { set: (t, k, v) => { if (!R.dead) t[k] = v; return true; }, deleteProperty: (t, k) => { if (!R.dead) delete t[k]; return true; } });
  R.S = load(namesOf(src), own, { src, saver: true, fetch: f, gm: q => (R.dead ? { abort() {} } : A.gm({ ...q, ...Object.fromEntries(['onload', 'onerror', 'ontimeout', 'onabort', 'onprogress'].filter(k => q[k]).map(k => [k, live(q[k])])) })), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} }, addEventListener: (t, fn) => { if (t === 'pagehide') R.hide.push(fn); } }, setTimeout: timers,
    setInterval: fn => (/\bfgWaitElse\b/.test(new Error().stack || '') ? setInterval(live(fn), 4).unref() : 0) }); // (the one interval that runs: the game on screen waiting for a reading made elsewhere; a page still waiting at the end never keeps the test alive)
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  R.fetched.length = 0; R.methods.clear();
  R.g = id => { const x = games.find(g => g.id === id); return { key: `nba:${id}`, sport: 'nba', id, label: `${x.a.key} @ ${x.h.key}`, start: x.T0 }; };
  R.list = (id, L) => R.S.multiPut({ id, made: Date.now(), games: L.map(R.g) });
  R.saved = L => L.filter(id => !!st[`pred:nba:${id}`]);
  R.spent = () => R.S.spend(); R.kinds = () => Object.values(R.S.diag.items).map(x => x.kind);
  R.leave = () => { for (const fn of R.hide) { try { fn({}); } catch { /* the page's own */ } } R.dead = true; }; // (the page reloaded or closed, whatever it was doing: nothing of it runs on)
  R.idle = () => until(() => !R.S.BGQ.run && !R.S.BGQ.lr.size && !R.S.BGQ.fin);
  return R;
}
/** the reader's minutes, one after another, until those games are read */
const turns = async (R, L, each = () => {}) => { for (let i = 0; i < 40 && R.saved(L).length < L.length; i++) { each(); await R.S.bgTick(); await R.idle(); skew += 20000; await sleep(4); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const writes = A => A.reads().filter(c => c.usage && c.usage.cache_creation_input_tokens > 0).length, readsBack = A => A.reads().filter(c => c.usage && c.usage.cache_read_input_tokens > 0).length;
const P_SYS = S => S.usageCost({ input_tokens: Math.ceil(S.READING_SYSTEM.length / 3.5) + Math.ceil(JSON.stringify({ type: 'json_schema', schema: S.READING_SCHEMA }).length / 3.5) }, SON);


// ============ S1 — a list's instructions paid for once ============
async function s1() {
  await part('S1 the arithmetic', async () => {
    const R = await tab(), S = R.S, MO = { [SON]: { inUsd: 2, crUsd: 0.10 }, opus: { inUsd: 4, crUsd: 0.20 }, fable: { inUsd: 8, crUsd: 0.20 } };
    check('S1 a write is twice the input price, a read a twentieth: 2 games must follow the first before it pays (Sonnet, Opus and Fable alike)', Object.values(MO).every(m => S.bstNeed(m) === 2), Object.values(MO).map(m => tryN(() => S.bstNeed(m))));
    check('…the reading\'s instructions are worth it on Sonnet (about 4¢), never on Haiku (a fifth of a cent)', S.bstWorth(S.READING_SYSTEM, MO[SON]) === true && S.bstWorth(S.READING_SYSTEM, { inUsd: 0.1, crUsd: 0.01 }) === false);
    check('…an answer\'s first bytes: its first event — not an error\'s body, an error event, nothing at all, or a refusal\'s status', S.bstBegun({ status: 200, responseText: 'event: message_start\ndata: {}' }) && S.bstBegun({ responseText: 'event: message_start' }) && S.bstBegun({ status: 200, loaded: 40 }) && !S.bstBegun({ status: 200, responseText: '{"type":"error"' }) && !S.bstBegun({ status: 200, responseText: 'event: error\ndata: {}' }) && !S.bstBegun({ status: 529, responseText: 'event: x' }) && !S.bstBegun({ status: 200, loaded: 0 }) && !S.bstBegun({}));
  });
  await part('S1 a list of 6', async () => {
    const R = await tab({ anth: { begin: 700, end: 750 } }), { S, A } = R; R.holdMs = 6000; R.list('m1', ids); let seen = null;
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await sleep(25);
    seen = { sent: A.reads().length, rows: S.multiGames(S.multiGet('m1')).map(g => g.step).filter(x => /^Waiting for another game's answer to begin/.test(x || '')).length, runs: S.BGQ.lr.size }; A.begin = 40; A.end = 90; // (only the first one slow: a busy machine sees the others wait all the same)
    await t; await until(() => R.saved(ids).length === 6); await R.idle();
    const L = A.reads();
    check('S1 a list of 6, four at once: one reading goes to Claude first — the other three wait until its answer has begun', seen.sent === 1 && seen.runs === 4, seen);
    check('…each waiting game\'s row says so ("Waiting for another game\'s answer to begin — the instructions are paid once")', seen.rows === 3, seen);
    check('…the first is marked and streamed, the rest marked and as they were (not streamed)', L.length === 6 && marked(L[0].body) && L[0].body.stream === true && L.slice(1).every(c => marked(c.body) && !('stream' in c.body)), L.map(c => [marked(c.body), !!c.body.stream]));
    check('…so the instructions are written once and read five times (before: each of the first four wrote them, or paid them whole)', writes(A) === 1 && readsBack(A) === 5, { writes: writes(A), reads: readsBack(A) });
    check('…every reading saved, its picks step as before (Haiku, never streamed), no game waiting on', R.saved(ids).length === 6 && A.picks().length === 6 && A.picks().every(c => c.body.model === HAI && !c.body.stream) && S.bstLead.size === 0, { saved: R.saved(ids).length, picks: A.picks().length });
    check('…and the panel\'s spend is Anthropic\'s own bill, to the cent\'s hundredth', near(R.spent(), A.usd, 1e-6), [R.spent(), A.usd]);
    check('…every hold given back', near(S.heldElse(null), 0), S.heldElse(null));
  });
  await part('S1 short lists', async () => {
    const two = await tab(); two.list('m2', [501, 502]); await two.S.bgTick(); await two.idle();
    check('S1 a list of 2 has one to follow: both go plain (2 prices — a marked first and a reader would be 2.05, and 1.76.0 paid 3)', two.A.reads().length === 2 && two.A.reads().every(c => !marked(c.body) && !c.body.stream) && !two.waits.length, two.A.reads().map(c => marked(c.body)));
    const three = await tab(); three.list('m3', [501, 502, 503]); await three.S.bgTick(); await three.idle();
    check('…a list of 3: one writes, two read', writes(three.A) === 1 && readsBack(three.A) === 2, { w: writes(three.A), r: readsBack(three.A) });
    const one = await tab({ games: { 501: 180 } }); one.list('m4', [501]); await one.S.bgTick(); await one.idle();
    check('…a list of 1: plain', one.A.reads().length === 1 && !marked(one.A.reads()[0].body));
  });
  await part('S1 no progress events', async () => {
    const R = await tab({ anth: { progress: false, begin: 40, end: 1500 } }), { S, A } = R; R.holdMs = 400; R.list('m5', [501, 502, 503]);
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await sleep(40); const n0 = A.reads().length;
    const go = await until(() => A.reads().length === 3, 1200), during = A.reads().filter(c => !c.over).length;
    check('S1 a browser that tells nothing until the answer is whole: the others wait 45 s at the most from the first\'s start, then go', n0 === 1 && go && during === 3 && R.waits.length === 2 && R.waits.every(ms => ms > 30000 && ms <= 45000) && marked(A.reads()[1].body), { n0, during, waits: R.waits });
    await t; await R.idle();
    check('…never a second wait on it: every game read', R.saved([501, 502, 503]).length === 3, R.saved([501, 502, 503]));
  });
  // …each choice on its own: one call at a time through claudeJson, as askClaude makes it
  const ask = (R, b = {}, o = {}, sig = null) => { const w = { said: [], sent: 0 }; const p = R.S.claudeJson(R.S.READING_SYSTEM, o.user || 'Briefing', R.S.READING_SCHEMA, R.S.READING_HINT, 30000, sig, { what: 'read', retries: 2, ...(o.model ? { model: o.model } : {}), burst: { more: () => b.more ?? 0, until: b.until ?? Date.now() + 3600e3, say: on => w.said.push(on), sent: () => { w.sent++; } } }); p.catch(() => {}); return Object.assign(p, { w }); };
  await part('S1 the limit, known to tell', async () => {
    const R = await tab({ anth: { begin: 900, end: 950 } }), { S, A } = R; const pre = ask(R, { more: 3 }); await until(() => S.bstHeard, 3000); await pre; // (this tab has been told of an answer's first bytes)
    skew += 56 * MIN; R.holdMs = 20; const a = ask(R, { more: 3 }); await until(() => A.reads().length === 2); skew += 0; const b = ask(R, { more: 2 }); await sleep(8); skew += 45001; await until(() => A.reads().length === 3);
    check('S1 …in a browser that does tell, 45 s without a word means nothing has begun: the others go plain, never a second write', !marked(A.reads()[2].body) && !A.reads()[1].begun, { marked: marked(A.reads()[2].body) }); await Promise.all([a, b]);
    const R2 = await tab({ st: R.st }); check('…kept: the next tab knows it too', R2.S.ccState().heard === 1);
  });
  await part('S1 the first fails', async () => {
    const R = await tab({ anth: { begin: 40, end: 60 } }), { S, A } = R; A.fail.push({ status: 529, only: 'read', message: 'Overloaded', ms: 400 }); R.list('m6', [501, 502, 503, 504]);
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await sleep(12); const n0 = A.reads().length; await until(() => A.reads().length >= 4);
    const L = A.reads(); check('S1 the first told to slow down (529): the others go at once, plain — the least a call can cost', n0 === 1 && L.length >= 4 && L.slice(1, 4).every(c => !marked(c.body) && !c.body.stream), L.map(c => [marked(c.body), c.failed || 0]));
    check('…the list steps down to 2 at once, as before', S.multiPar() === 2, S.multiPar()); await t; await R.idle(); await until(() => R.saved([501, 502, 503, 504]).length === 4);
    check('…and its own retry reads it: all four saved, nothing stuck', R.saved([501, 502, 503, 504]).length === 4 && S.bstLead.size === 0, R.saved([501, 502, 503, 504]));
  });
  await part('S1 an error in the stream', async () => {
    const R = await tab(), { A } = R; A.fail.push({ sse: 'event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n', only: 'read' });
    const a = ask(R, { more: 3 }), r = await a; check('S1 the first\'s stream ends in an error: retried, answered', r && r.json && r.json.winner && A.reads().length === 2, A.reads().length);
    const spent0 = R.spent(); const cut = 'event: message_start\ndata: {"type":"message_start","message":{"id":"m","type":"message","role":"assistant","content":[],"stop_reason":null,"usage":{"input_tokens":5,"output_tokens":1}}}\n\n'; skew += 56 * MIN;
    A.fail.push({ sse: cut, only: 'read' }); const usd0 = A.usd; const b = await ask(R, { more: 3 }); check('…a stream cut off on the way: asked again, what it may be billed counted (as every streamed call)', !!b.json && R.spent() - spent0 > (A.usd - usd0) + 0.03, [R.spent() - spent0, A.usd - usd0]);
  });
  await part('S1 the first stopped', async () => {
    const R = await tab({ anth: { begin: 2500, end: 2520 } }), { S, A } = R; R.holdMs = 6000; R.list('m7', [501, 502, 503, 504]);
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await until(() => [...S.BGQ.lr.values()].filter(r => r.step === S.BST_TXT).length === 3); const first = [...S.BGQ.lr.values()].find(r => r.step !== S.BST_TXT);
    const s = S.multiGet('m7'); s.games = s.games.filter(g => `nba:${g.id}` !== first.key); S.multiPut(s); A.begin = 10; A.end = 30; for (const r of S.BGQ.lr.values()) if (r === first) { r.why = 'stopped'; r.ctl.abort(); }
    const go = await until(() => A.reads().length === 4, 1500); check('S1 the first\'s game taken out of the list while they wait: it stops, the others go at once (plain)', go && A.reads()[0].aborted && A.reads().slice(1).every(c => !marked(c.body)), A.reads().map(c => [!!c.aborted, marked(c.body)])); await t; await R.idle();
    check('…and are read', R.saved(s.games.map(g => g.id)).length === 3);
  });
  await part('S1 Stop while they wait', async () => {
    const R = await tab({ anth: { begin: 2500, end: 2520 } }), { S, A } = R; R.holdMs = 6000; R.list('m8', [501, 502, 503, 504]);
    const t = S.bgTick(); await until(() => [...S.BGQ.lr.values()].filter(r => r.step === S.BST_TXT).length === 3); const t0 = realNow(); S.multiStop('m8'); await t; const B = S.bgReadAll();
    check('S1 Stop: every game stops at once, the waiting ones too — nothing more sent, no lead left behind', realNow() - t0 < 1500 && A.reads().length === 1 && [501, 502, 503, 504].every(i => B[`nba:${i}`].st === 'skipped' && B[`nba:${i}`].why === 'stopped') && S.bstLead.size === 0, { calls: A.reads().length, B: Object.values(B).map(x => x.why) });
    const est = A.reads()[0].body; check('…only the call that was out is counted (its input, as any call cut off)', R.spent() > 0.03 && near(R.spent(), JSON.stringify(est).length / 3.5 * 2 / 1e6, 1e-4), R.spent()); check('…every hold given back', near(S.heldElse(null), 0));
    A.begin = 10; A.end = 30; S.multiResume('m8'); skew += 60000; await turns(R, [501, 502, 503, 504]); check('…Resume: the four are read, one write', R.saved([501, 502, 503, 504]).length === 4 && writes(A) <= 2, { saved: R.saved([501, 502, 503, 504]).length, w: writes(A) });
  });
  await part('S1 when a game goes', async () => {
    const R = await tab({ anth: { begin: 1500, end: 1520 } }), { S, A } = R; const a = ask(R, { more: 3 }); await until(() => A.reads().length === 1);
    const late = ask(R, { until: Date.now() - 1 }); const g1 = await until(() => A.reads().length === 2, 1000); check('S1 a game at its last moment to be read (8 minutes before its start) never waits: it goes at once, plain', g1 && !marked(A.reads()[1].body) && !late.w.said.length);
    const soon = ask(R, { until: Date.now() + 2000 }); await sleep(60); check('…one 2 s from it waits 2 s, not 45', R.waits.length === 1 && R.waits[0] <= 2000 && A.reads().length === 3, R.waits);
    const ctl = new AbortController(), w = ask(R, {}, {}, ctl.signal); await until(() => w.w.said.length === 1); const n = A.reads().length; ctl.abort(); const e = await w.catch(x => x); check('…one stopped while it waits: a cancelled reading, nothing sent, nothing counted', e && /cancel/i.test(String(e.message || e)) && A.reads().length === n, String(e && e.message));
    await Promise.all([a, late, soon]);
  });
  await part('S1 what is already kept', async () => {
    const R = await tab(), { S, A } = R; await ask(R, { more: 2 }); const b = ask(R, { more: 0 }); await b;
    check('S1 the instructions kept within the hour: the next game reads them, with none to follow and no wait', marked(A.reads()[1].body) && !A.reads()[1].body.stream && A.reads()[1].usage.cache_read_input_tokens > 0 && !b.w.said.length);
    const R2 = await tab({ st: R.st, A }); await ask(R2, { more: 0 }); check('…another tab, or this one reloaded, too (the kind, the time and the key\'s print in storage — never the key)', A.reads()[2].usage.cache_read_input_tokens > 0 && !/sk-ant/.test(JSON.stringify(R.st.cc)), R.st.cc && R.st.cc.live);
    skew += 54 * MIN; await ask(R, { more: 0 }); check('…each read keeps them an hour more', A.reads()[3].usage.cache_read_input_tokens > 0); skew += 56 * MIN; await ask(R, { more: 0 }); check('…past that, with none to follow: plain', !marked(A.reads()[4].body));
    await ask(R, { more: 2 }); R.S.settings.apiKey = 'sk-ant-other'; R.st.settings.apiKey = 'sk-ant-other'; await ask(R, { more: 0 }); check('…and never counted on with another key (Anthropic keeps a prompt by account)', A.reads()[6].key === 'sk-ant-other' && !marked(A.reads()[6].body), A.reads()[6].key);
  });
  await part('S1 the backup key', async () => {
    const R = await tab({ settings: { apiKey2: 'sk-ant-second' } }), { S, A } = R; A.fail.push({ status: 400, message: 'Your credit balance is too low', only: 'read' });
    await ask(R, { more: 2 }); check('S1 the first key out of credit: the call goes with the other, and what it kept is known by that key', A.reads()[1].key === 'sk-ant-second' && Object.values(S.ccState().live).every(x => x.kp === S.keyPrint('sk-ant-second')), S.ccState().live); await ask(R, { more: 0 }); check('…the next game reads it', A.reads()[2].usage.cache_read_input_tokens > 0);
  });
  await part('S1 the other fallbacks', async () => {
    const R = await tab(), { S, A } = R; A.fail.push({ status: 400, message: 'output_config.format: not supported', only: 'read' }); const r = await ask(R, { more: 2 });
    check('S1 the answer\'s format refused (400): asked again as plain JSON, as before', !!r.json && A.reads().length === 2 && !(A.reads()[1].body.output_config || {}).format && S.bstLead.size === 0);
    const H = await tab(), h = ask(H, { more: 5 }, { model: HAI }); await h; check('S1 Haiku\'s instructions are never waited for (as before: the marker by what went before)', !h.w.said.length && h.w.sent === 0 && !H.A.reads()[0].body.stream);
    const Q = await tab(); Q.A.fail.push({ status: 401, message: 'invalid x-api-key', only: 'read' }); const x = await ask(Q, { more: 3 }).catch(e => e); check('S1 a refused key: thrown as ever, no lead left', x && x.status === 401 && Q.S.bstLead.size === 0);
  });
  await part('S1 deep readings', async () => {
    const R = await tab({ settings: { saver: false }, anth: { begin: 40, end: 60 } }), { S, A } = R; R.list('md', [501, 502, 503]); await turns(R, [501, 502, 503]); const L = A.reads();
    check('S1 a list read deep (the saver off): the same — one writes, two read; streamed as deep readings are, at their own effort', L.length === 3 && writes(A) === 1 && readsBack(A) === 2 && L.every(c => c.body.stream === true && c.body.output_config.effort === 'xhigh'), L.map(c => [marked(c.body), c.body.output_config.effort]));
  });
  await part('S1 one at a time', async () => {
    const R = await tab(), { S, A } = R; S.mpState.lv = 2; S.mpState.at = Date.now(); R.list('m9', [501, 502, 503, 504]); await turns(R, [501, 502, 503, 504], () => { S.mpState.lv = 2; S.mpState.at = Date.now(); }); const most = A.max;
    check('S1 slowed to one at a time: no wait at all, the first marked because enough follow within the hour, the rest read it', most === 1 && !R.waits.length && marked(A.reads()[0].body) && writes(A) === 1 && readsBack(A) === 3, { most, waits: R.waits, w: writes(A), r: readsBack(A) });
  });
  await part('S1 the budget', async () => {
    const R = await tab({ settings: { dailyBudget: 0.9 } }), { S, A } = R; R.list('mb', ids); await S.bgTick(); await R.idle();
    check('S1 a budget with room for the first few only: a game it can\'t pay for is never counted as one to follow', A.reads().length <= 3 && (A.reads().length < 3 ? writes(A) === 0 : true), { calls: A.reads().length, writes: writes(A), spent: R.spent() });
  });
}
const tryN = f => { try { return f(); } catch (e) { return String(e.message); } };
// ============ S2 — learning mode's own readings at half price ============
async function s2() {
  const lj = (R, id = 501, o = {}) => ({ ...R.g(id), src: 'learn', half: true, ...o });
  const L = async (o = {}) => { const R = await tab({ games: { 501: 110, 502: 115, 503: 118, 504: 119 }, anth: { begin: 2, end: 6 }, ...o }); R.send = (id = 501, x = {}) => R.S.bgReadOne(lj(R, id, x)); R.b = i => [...R.A.batches.values()][i]; R.mark = (id = 501) => (R.S.bgReadAll()[`nba:${id}`] || {}); R.e = (id = 501) => R.st[`hpl:nba:${id}`]; R.tick = async (min = 0) => { skew += min * MIN; await R.S.hplTick(); }; R.notes = () => Object.values(R.S.diag.items).map(x => JSON.stringify(x)).join(' | '); return R; };
  const D = R => R.S.bgLearnNow();
  await part('S2 sent, waited for, finished', async () => {
    const Z = await L(), T0 = Date.now(); frozen = T0 - skew; await Z.S.bgReadOne({ ...Z.g(501), src: 'learn' }); const straightBody = Z.A.reads()[0].body; skew += T0 - Date.now(); // (the same game, at the same moment, as learning mode reads it straight)
    const R = await L({ fx: Z.games }), { S, A } = R; await R.send(); const B = R.b(0), p = B && B.params; frozen = 0; skew = T0 + 60000 - realNow();
    check('S2 learning mode\'s own game: its first step goes to Anthropic as a batch of one — nothing straight', !!B && A.posts === 1 && B.n === 1 && A.calls.length === 0, { posts: A.posts, calls: A.calls.length });
    check('…the very request that would have gone straight: every field, every word (no marker, not streamed)', !!p && JSON.stringify(p) === JSON.stringify(straightBody), p && Object.keys(p));
    check('…its game marked as out ("batch"), a place in the day\'s count taken, the reader free for the next game', R.mark().st === 'batch' && D(R).t === 1 && D(R).n === 0 && !S.BGQ.run, { m: R.mark(), d: D(R) });
    const e = R.e(); check('…kept in storage: its id, the print of the key it went with, when, for whom — never a key, never what Claude is told', e && e.st === 'out' && e.b === B.id && e.kp === S.keyPrint('sk-ant-first') && Math.abs(e.at - T0) < 30 * MIN && !/sk-ant/.test(JSON.stringify(e)) && JSON.stringify(e).length < 500, e);
    check('…what it may cost at most held against the day\'s budget, in every gate', e.est > e.typ && near(S.heldElse(null), e.est) && near(S.hplHeld(), e.est), [e.est, e.typ, S.heldElse(null)]);
    check('…📈 says so: "1 waiting for a half-price answer"', /1 waiting for a half-price answer/.test(S.learnModeHtml()), S.learnModeHtml().replace(/<[^>]+>/g, ' ').slice(0, 200)); check('…and 🔧, with counts only', /Learning mode's half-price readings: 1 waiting for an answer/.test(S.diagReport()) && !/msgbatch/.test(S.diagReport()));
    await R.tick(1); check('…not asked about before 4 minutes', A.gets === 0, A.gets); await R.tick(4); check('…then once, and again 4 minutes on while it runs — nothing else sent', A.gets === 1 && A.calls.length === 0 && R.e().st === 'out', A.gets); await R.tick(2); check('…two minutes on: not asked again yet', A.gets === 1);
    const half = A.finish(B.id); R.fetched.length = 0; await R.tick(3); await R.idle(); const out = R.st['pred:nba:501'];
    check('S2 its answer back: the picks step goes straight (Haiku), the reading saved as learning mode\'s', !!out && out.auto === 'learn' && out.kind === 'pre' && A.reads().length === 0 && A.picks().length === 1 && A.picks()[0].body.model === HAI && R.mark().st === 'saved', { out: !!out, m: R.mark(), notes: R.notes().slice(0, 300) });
    check('…its time is when it was read — the moment it was sent —, not when its answer came (kept apart)', out && out.at === e.at && out.hpAt > out.at + 6 * MIN, out && [out.at - e.at, (out.hpAt - out.at) / MIN]);
    check('…one GET of Real\'s: has the game begun?', R.fetched.length === 1 && /\/games\/501\/sport\/nba\/light$/.test(R.fetched[0]) && [...R.methods].join() === 'GET', R.fetched);
    check('…paid: half the reading and the picks — Anthropic\'s own bill —, on learning mode; the other half shown as saved', near(R.spent(), A.usd) && near(S.spendToday('learn'), A.usd) && near(S.spendToday('k:learn'), A.usd) && near(S.spendToday('batch'), half) && near(out.cost, A.usd), { spent: R.spent(), bill: A.usd, half });
    check('…its entry and its hold gone, counted once: "1 game read on its own today"', !R.e() && near(S.heldElse(null), 0) && D(R).n === 1 && D(R).t === 1 && !/waiting for a half-price/.test(S.learnModeHtml()), D(R)); const gets = A.gets; await R.tick(10); check('…nothing asked again', A.gets === gets && A.posts === 1 && near(R.spent(), A.usd));
    check('…🔧\'s requests: "…a learning-mode reading sent as a batch…", nothing out of order', /learning-mode reading sent as a batch/.test(S.netWords({ 'GET api.anthropic.com': 1, 'POST api.anthropic.com': 1 })) && S.netOk({ 'GET api.anthropic.com': 1 }));
  });
  await part('S2 for nothing else', async () => {
    const R = await L(), { S, A } = R; R.list('l1', [501]); await S.bgTick(); await R.idle(); S.settings.together = R.st.settings.together = true; await S.bgReadOne({ ...R.g(502), src: 'together', half: true }); await S.bgReadOne({ ...R.g(503), src: 'left', half: true });
    check('S2 never for a list, the games starting with yours, a deep reading you left: straight, as before', A.posts === 0 && A.reads().length === 3 && R.saved([501, 502, 503]).length === 3, { posts: A.posts, reads: A.reads().length }); await S.bgReadOne({ ...R.g(504), src: 'learn' }); check('…nor a learning game too near its start to wait for one', A.posts === 0 && A.reads().length === 4);
    const Q = await L({ settings: { saver: false } }); await Q.send(); check('…nor with ⚙ "Cost saver" off', Q.A.posts === 0 && Q.A.reads().length === 1 && Q.saved([501]).length === 1);
  });
  await part('S2 which games', async () => {
    const at = m => ({ 501: m }), nx = async (m, o = {}) => { const R = await L({ games: at(m), ...o }); return R.S.bgNextLearn(); }; const j100 = await nx(100), j130 = await nx(130), j61 = await nx(62), j40 = await nx(40), j10 = await nx(10), off = await nx(100, { settings: { saver: false } });
    check('S2 learning mode takes a game 1–2 hours before its start for the batch, one 20–60 minutes off straight as before, none nearer or further', j100 && j100.half === true && j130 === null && j61 && j61.half === true && j40 && !j40.half && j10 === null, [j100, j130, j61, j40, j10].map(j => j && !!j.half)); check('…with the saver off: 20–75 minutes, as before', off === null);
    const R = await L({ games: { 501: 100, 502: 101, 503: 102, 504: 103 }, settings: { learnPerDay: 9 } }), { S, A } = R; for (let i = 0; i < 3; i++) { const j = await S.bgNextLearn(); if (j) await S.bgReadOne(j); } const j4 = await S.bgNextLearn();
    check('…3 out at once at most (what each was gathered from waits in the tab): the next waits', A.posts === 3 && S.hplMem.size === 3 && j4 === null, { posts: A.posts, j4 });
  });
  await part('S2 the game opened', async () => {
    const R = await L(), { S, A } = R; await R.send(); Object.assign(S.cur, { key: 'nba:501', gameId: 501, sport: 'nba', watch: { id: 501, sport: 'nba' }, game: null, preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'idle', step: '' });
    const p = S.run(true); const c = await until(() => A.cancels.length === 1); check('S2 the game opened while its batch is out: the batch is stopped at once…', c && A.cancels[0] === R.b(0).id && R.e().st === 'off', { cancels: A.cancels, e: R.e() && R.e().st }); await p; await until(() => R.saved([501]).length === 1);
    check('…and it is read here, straight, as today', A.reads().length === 1 && R.saved([501]).length === 1 && !R.st['pred:nba:501'].auto, { reads: A.reads().length });
    const s0 = R.spent(), rec = JSON.stringify(R.st['pred:nba:501']), usd = A.finish(R.b(0).id); await R.tick(5); check('…Anthropic had answered it already: what that cost is counted, once, and it changes nothing', near(R.spent() - s0, usd) && !R.e() && JSON.stringify(R.st['pred:nba:501']) === rec, [R.spent() - s0, usd]); await R.tick(9); check('…once', near(R.spent() - s0, usd));
    const Q = await L(); await Q.send(); Q.S.hplLetGo('nba:501', 'opened'); await sleep(5); Q.A.finish(Q.b(0).id, 'canceled'); await Q.tick(5); check('…stopped before it was answered: it costs nothing, and nothing is noted', Q.spent() === 0 && !Q.e() && !/half-price/.test(Q.notes()), Q.notes());
  });
  await part('S2 a list takes it', async () => {
    const R = await L(), { S, A } = R; await R.send(); check('S2 a game out at half price is still your list\'s to read — never the games starting with yours\', nor learning mode\'s again', S.multiMay('nba', 501) && !S.bgMay('nba', 501) && !S.bgMay('nba', 501, 'learn') && S.bgMay('nba', 501, 'left')); R.list('l2', [501, 502, 503]);
    skew += 20000; await S.bgTick(); await R.idle(); check('…the list reads it straight, the batch stopped', A.cancels.length === 1 && R.saved([501, 502, 503]).length === 3 && R.st['pred:nba:501'].auto === 'pick', { c: A.cancels.length, s: R.saved([501, 502, 503]) }); A.finish(R.b(0).id, 'canceled'); await R.tick(5); check('…the batch, once ended, is forgotten; the panel\'s spend is Anthropic\'s bill', !R.e() && near(R.spent(), A.usd));
  });
  await part('S2 too late', async () => {
    const R = await L(), { S, A } = R; await R.send(); const st = R.g(501).start; let looked = 0; while (R.e() && R.e().st === 'out') { const n = A.gets; await R.tick(1); if (A.gets > n) looked = (st - Date.now()) / MIN; }
    const left = (st - Date.now()) / MIN; check('S2 not back 5 minutes before the start: looked at once more just before, then let go — never asked again, straight or not', left < 5 && left > 3.5 && looked > 5 && looked <= 6.6 && A.cancels.length === 1 && A.calls.length === 0 && A.posts === 1, { left, looked, gets: A.gets }); check('…🔧 says so', /was not back in time/.test(R.notes()));
    check('…the game skipped for learning mode, its place in the day\'s count kept (never another sent in its stead)', R.mark().st === 'skipped' && R.mark().why === 'batch' && !S.bgMay('nba', 501, 'learn') && D(R).t === 1 && D(R).n === 0, { m: R.mark(), d: D(R) });
  });
  await part('S2 failures', async () => {
    const R = await L(), { S, A } = R; await R.send(); A.finish(R.b(0).id, 'expired'); await R.tick(5); check('S2 a batch that expired: it cost nothing, said once in 🔧, the game not asked again', R.spent() === 0 && !R.e() && near(S.heldElse(null), 0) && /came to nothing/.test(R.notes()) && /expired/.test(R.notes()) && R.mark().why === 'batch' && A.calls.length === 0, R.notes().slice(0, 200)); check('…the next game goes at half price as before', S.hplOn() === true);
    await R.send(502); A.finish(R.b(1).id, 'errored'); await R.tick(5); check('…one Anthropic couldn\'t process: nothing either — and learning mode reads straight for a day', R.spent() === 0 && !S.hplOn() && A.calls.length === 0); skew += 25 * 60 * MIN; check('…a day', S.hplOn());
    const W = await L(); await W.send(); W.A.finish(W.b(0).id, 'succeeded', { nothing: 1 }); await W.tick(5); check('…an answer that is no reading: paid (half), noted, never asked again', near(W.spent(), W.A.usd) && W.spent() > 0 && W.mark().st === 'skipped' && W.mark().why === 'batch' && !W.S.bgMay('nba', 501, 'learn') && W.A.calls.length === 0 && /unreadable/.test(W.notes()), W.notes().slice(0, 160));
    const V = await L(); await V.send(); V.A.finish(V.b(0).id, 'succeeded', READ(), { stop_reason: 'max_tokens' }); await V.tick(5); check('…one that ran out of room: the same', V.mark().st === 'skipped' && V.A.calls.length === 0 && V.saved([501]).length === 0);
  });
  await part('S2 on its way out', async () => {
    const F = f => ({ batchFail: f }), go = async (f, o = {}) => { const R = await L(o); let n = 0; R.A.batchFail = (m, sub, key) => (m === 'POST' && !sub ? f(++n, key) : null); await R.send(); R.n = n; return R; };
    const a = await go(() => ({ status: 400, message: 'requests.0.params: not supported' })); check('S2 a request Anthropic won\'t take as a batch (400: nothing made): read straight now, and for a day', a.A.reads().length === 1 && a.saved([501]).length === 1 && !a.S.hplOn() && !a.e() && a.S.hplMem.size === 0, { reads: a.A.reads().length, n: a.n });
    const b = await go((n, k) => (k === 'sk-ant-first' ? { status: 400, message: 'Your credit balance is too low' } : null), { settings: { apiKey2: 'sk-ant-second' } }); check('…the first key out of credit: the batch goes with the other — and is looked at with that one', b.A.posts === 1 && b.b(0).key === 'sk-ant-second' && b.e().kp === b.S.keyPrint('sk-ant-second'), b.n); b.A.finish(b.b(0).id); await b.tick(5); check('…and its reading saved', b.saved([501]).length === 1);
    const c = await go(n => (n < 3 ? { status: 429, message: 'rate' } : null)); check('…a rate limit: waited out (5 s, 20 s), sent once', c.A.posts === 1 && c.n === 3 && JSON.stringify(c.slept) === '[5000,20000]' && c.e().st === 'out', [c.n, c.slept]);
    const d = await go(() => ({ status: 529, message: 'Overloaded' })); check('…busy three times: as a reading Claude failed — never straight', d.n === 3 && d.A.calls.length === 0 && d.mark().st === 'failed' && !d.e() && d.spent() === 0 && !!d.st.bgBackoff, d.mark());
    const e = await go(() => ({ timeout: true, made: true })); check('…no answer whether it was made: never sent again, never straight; about what it usually costs is counted, and said', e.n === 1 && e.A.calls.length === 0 && e.spent() > 0.05 && e.spent() < 0.3 && !e.e() && !e.S.bgMay('nba', 501, 'learn') && /no answer whether it was taken/.test(e.notes()), e.spent());
    const g = await go(() => ({ network: true })); check('…no connection: nothing sent, nothing counted, never straight', g.A.calls.length === 0 && g.spent() === 0 && g.mark().st === 'failed' && !g.e());
    const h = await go(() => ({ status: 401, message: 'invalid x-api-key' })); check('…the key refused: as a refused key always is', h.A.calls.length === 0 && h.st.gradingOffKey && !h.e(), h.mark());
    const R = await L(), { S, A } = R; A.postMs = 600; const p = R.send(); await until(() => A.posts === 1); S.hplLetGo('nba:501', 'opened'); S.BGQ.run.why = 'opened'; S.BGQ.run.ctl.abort(); const t0 = realNow(); await p; const quick = realNow() - t0; await until(() => A.cancels.length === 1); check('…the game opened while it is being sent: the reader is free at once, the batch stopped the moment it is made', quick < 400 && A.cancels.length === 1 && R.e().st === 'off' && A.calls.length === 0, { quick, c: A.cancels.length });
  });
  await part('S2 looks that fail', async () => {
    const R = await L(), { A } = R; await R.send(); let n = 0; const how = [{ status: 429 }, { network: true }, { timeout: true }, { status: 500 }]; A.batchFail = m => (m === 'GET' && n < how.length ? how[n++] : null); for (let i = 0; i < 4; i++) await R.tick(5); check('S2 a look that meets a rate limit, no connection, a slow or a failing Anthropic: the batch is kept, looked at again 4 minutes on', n === 4 && R.e().st === 'out' && !R.notes().includes('nothing'), n); A.finish(R.b(0).id); await R.tick(5); check('…and its answer used', R.saved([501]).length === 1);
  });
  await part('S2 a reload, another tab', async () => {
    const R = await L(), { S, A } = R; await R.send(); const T = R.games, B = await tab({ st: R.st, fx: T, A }); await R.tick(1); await B.S.hplTick(); check('S2 another tab leaves a game whose tab is alive alone', R.e().st === 'out' && R.e().by === S.TAB_ID && A.cancels.length === 0); skew += 5 * MIN; await B.S.hplTick(); check('…never asks about it', A.gets === 0);
    skew += 2 * MIN; await B.S.hplTick(); await sleep(5); check('…its tab silent for 6 minutes (closed, a crash): let go, stopped — nothing gathered again, nothing asked again', R.e().st === 'off' && A.cancels.length === 1 && B.fetched.length === 0 && A.calls.length === 0 && R.mark().why === 'batch', R.e()); const usd = A.finish(R.b(0).id); skew += 2 * MIN; await B.S.hplTick(); check('…what it cost counted by the tab that is left', near(B.spent(), usd) && !R.e()); await R.tick(1); check('…the first tab, back: nothing twice', near(B.spent(), usd) && A.calls.length === 0 && R.saved([501]).length === 0);
    const Q = await L(); await Q.send(); Q.S.hplAway(); const N = await tab({ st: Q.st, fx: Q.games, A: Q.A }); await N.S.hplTick(); check('…a reload says so as the page goes: the new page lets it go at its first look', Q.e().st === 'off' && Q.A.cancels.length === 1);
    const K = await L(); await K.send(); skew += 14 * 60 * MIN; const usd2 = K.A.finish(K.b(0).id); const M = await tab({ st: K.st, fx: K.games, A: K.A }); await M.S.hplTick(); for (let i = 0; i < 3; i++) { skew += 2 * MIN; await M.S.hplTick(); } check('…the browser closed for the night: the next morning\'s page counts what it cost', near(M.spent(), usd2) && !K.e() && M.saved([501]).length === 0);
    const X = await L(); await X.send(); X.S.hplMem.delete('nba:501'); X.S.hplPut({ ...X.e(), st: 'post', b: null }); await X.tick(6); check('…a tab closed as it was being sent: about what one costs counted, the game never sent again', near(X.spent(), X.st.spendBy && Object.values(X.st.spendBy)[0].learn) && X.spent() > 0.05 && !X.e() && !X.S.bgMay('nba', 501, 'learn'), X.spent());
  });
  await part('S2 keys and switches', async () => {
    const R = await L(), { S, A } = R; await R.send(); R.st.settings.apiKey = S.settings.apiKey = 'sk-ant-new'; const typ = R.e().typ; await R.tick(5); check('S2 its key taken out of ⚙: nobody can ask any more — counted at about what one costs, said once', near(R.spent(), typ) && !R.e() && /no longer in ⚙/.test(R.notes()) && A.calls.length === 0, R.spent());
    const Q = await L(); await Q.send(); Q.st.settings.learnAuto = Q.S.settings.learnAuto = false; await Q.tick(1); check('…learning mode switched off: let go', Q.e().st === 'off' && Q.A.cancels.length === 1); Q.A.finish(Q.b(0).id, 'canceled'); await Q.tick(5); check('…stopped before it was answered: nothing paid, nothing left', !Q.e() && Q.spent() === 0);
    const W = await L(); await W.send(); W.st.settings.saver = W.S.settings.saver = false; W.A.finish(W.b(0).id); await W.tick(5); check('…the saver switched off: it is paid for, so it is finished', W.saved([501]).length === 1);
    const H = await L(); await H.send(); H.st.gamesHeld = 1; H.S.fgMark('nba:501', 1); await H.tick(1); const m1 = H.e().st, c1 = H.A.cancels.length;
    check('…read by the panel in any tab (its mark): left to that reading, which looks for the answer itself — not stopped, not finished beside it', m1 === 'out' && !c1 && !H.A.picks().length, { m1, c1 });
    skew += 110 * MIN - 4 * MIN; H.S.fgMark('nba:501', 1); await H.tick(0); check('…but never past the last moment it could be used', H.e().st === 'off' && H.A.cancels.length === 1, H.e().st);
    const J = await L(); await J.send(); J.st['pred:nba:501'] = { at: Date.now(), pred: {} }; await J.tick(1); check('…its reading saved: let go', J.e().st === 'off' && J.A.cancels.length === 1, J.e().st);
  });
  await part('S2 the budget', async () => {
    const day = new Date().toLocaleDateString('en-CA'), R = await L({ settings: { dailyBudget: 0.3 } }), { S } = R; await R.send(); const est = R.e().est;
    check('S2 what is out counts as spent in every gate: with $' + est.toFixed(2) + ' out, learning mode\'s half of a $0.30 day is taken — held, not spent', est > 0.15 && S.bgGate('learn', { sign: false }) === 'half' && S.bgGate('pick', { sign: false }) === '', est); check('…it never passes for "another reading with Claude now" (nothing waits minutes for it)', S.bgGate('learn', { sign: false, held: false }) === 'half');
    const Q = await L({ settings: { dailyBudget: +(2 * est - 0.004).toFixed(4) } }); Q.st.spend = { [day]: +(est - 0.003).toFixed(4) }; await Q.send(); check('…one that could go past the day\'s budget isn\'t sent — nor asked at the whole price', Q.A.posts === 0 && Q.A.calls.length === 0 && Q.mark().why === 'nobatch' && !Q.e() && !Q.S.bgMay('nba', 501, 'learn') && Q.S.bgMay('nba', 501) && Q.S.multiMay('nba', 501), { posts: Q.A.posts, calls: Q.A.calls.length, m: Q.mark() });
    const P = await L({ settings: { dailyBudget: 0.8 } }); await P.send(); P.list('lb', [502, 503, 504]); const n = P.S.multiTake().length, held = P.S.heldElse(null); const P0 = await L({ settings: { dailyBudget: 0.8 } }); P0.list('lb', [502, 503, 504]); const n0 = P0.S.multiTake().length; check('…a list beside it takes up its games as far as the day\'s budget goes, the batch counted', n === 2 && n0 === 2 && held <= 0.8 || (n < n0 && held <= 0.8), { n, n0, held });
  });
  await part('S2 at the finish', async () => {
    const R = await L(), { S, A } = R; await R.send(); R.patch[501] = { status: 'inprogress', period: 1 }; A.finish(R.b(0).id); await R.tick(5); check('S2 the game has begun by then (Real moved it up): no picks, nothing saved — a pre-game reading is never made after the start', R.saved([501]).length === 0 && A.calls.length === 0 && R.mark().why === 'batch' && near(R.spent(), A.usd));
    const Q = await L(); await Q.send(); Q.A.finish(Q.b(0).id); Q.A.end = 120; const p = Q.tick(5); await until(() => Q.A.picks().length === 1); check('…opened while its picks are made: seconds from saved and paid for — the panel waits for it, as for any the background has with Claude', Q.S.bgHere('nba:501') === true && !!Q.S.bgRunOf('nba:501') && Q.S.bgHereClaude('nba:501') && !Q.S.multiMay('nba', 501)); Q.list('lf', [502, 503]); const jobs = Q.S.multiTake(); check('…and a list doesn\'t wait for it', jobs.length === 2, jobs.length); await p; await Q.idle(); check('…saved', Q.saved([501]).length === 1 && !Q.S.BGQ.fin);
    const V = await L(); await V.send(); V.A.finish(V.b(0).id); V.A.fail.push({ network: true }, { network: true }, { network: true }, { network: true }, { network: true }, { network: true }); await V.tick(5); await V.idle(); check('…its picks step failing: the reading itself is kept as for any reading whose picks failed, no second first step ever', V.A.reads().length === 0 && V.A.posts === 1, { m: V.mark(), saved: V.saved([501]) });
    const W = await L({ settings: { minConf: 60 } }); await W.send(); W.st.settings.minConf = 72; W.A.finish(W.b(0).id); await W.tick(5); check('…your bar as it is when its picks are made', W.st['pred:nba:501'].bar === 72, W.st['pred:nba:501'] && W.st['pred:nba:501'].bar);
  });
  await part('S2 ⚙ and storage', async () => {
    const R = await L(), { S } = R; check('S2 ⚙ "Cost saver" says it: sent 1–2 hours before their start, half price', /games learning mode reads on its own \(sent 1–2 hours before their start; news after that is not in them\)/.test(S.settingsHtml())); check('…📈\'s storage list names its keys', S.storeFam('hpl:nba:501') === 'background reader' && S.storeFam('hplOff') === 'background reader');
  });
}
// ============ R — what the review of the two savings found (Dec 23 2026) ============
async function rev() {
  const T = m => { const T0 = Math.round((Date.now() + m * MIN) / MIN) * MIN; return id => { const [a, h] = sides(id); return FX.makeGame({ sport: 'nba', id, away: a, home: h, T0, seed: id }); }; };
  /** a tab with learning mode's games out: L([501, 502]) — R.b(i) the i-th batch, R.e(id) its entry, R.mark(id), R.round(n): n minutes of rounds */
  const L = async (send = [501], o = {}) => { const R = await tab({ games: { 501: 110, 502: 112, 503: 114, 504: 116 }, anth: { begin: 2, end: 6 }, ...o, settings: { learnPerDay: send.length, ...(o.settings || {}) } }), { S, A } = R; for (const id of send) await S.bgReadOne({ ...R.g(id), src: 'learn', half: true });
    return Object.assign(R, { b: i => [...A.batches.values()][i], e: (id = 501) => R.st[`hpl:nba:${id}`], mark: (id = 501) => S.bgReadAll()[`nba:${id}`] || {}, notes: () => Object.values(S.diag.items).map(x => JSON.stringify(x)).join(' | '), round: async (n = 1, X = [R]) => { for (let i = 0; i < n; i++) { skew += MIN; for (const x of X) await x.S.hplTick(); } for (const x of X) await x.idle(); } }); };
  const open = (R, id, force = false) => { Object.assign(R.S.cur, { key: `nba:${id}`, gameId: id, sport: 'nba', watch: { id, sport: 'nba' }, game: null, preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'idle', step: '' }); return R.S.run(force); };
  const lists = async (R, id, L2) => { R.list(id, L2); for (let i = 0; i < 6; i++) { await R.S.bgTick(); await R.idle(); skew += 20000; } }, day = () => new Date().toLocaleDateString('en-CA'), row = (R, id, k = 0) => (R.S.multiGames(R.S.multiGet(id))[k] || {}).state || '';

  await part('R1 the games starting with yours', async () => {
    const mk = T(110), fx = [501, 502, 504].map(mk), R = await L([501, 502], { fx, settings: { together: true } }), { S, A } = R; for (const b of [...A.batches.values()]) A.finish(b.id); skew += 3 * MIN; // (answered already, not looked at yet)
    await open(R, 504); await sleep(20); await S.bgFind(); const q = S.BGQ.queue.map(j => j.key); for (let i = 0; i < 3; i++) { await S.bgTick(); await R.idle(); skew += 20000; } await R.round(5);
    check('R1 the games starting with yours leave a game alone while its half-price answer is out — both of learning mode\'s are read once, at half price, none let go', !q.length && !A.cancels.length && A.reads().length === 1 && R.saved([501, 502, 504]).length === 3, { q, cancels: A.cancels.length, straight: A.reads().length, saved: R.saved([501, 502, 504]) });
    check('…and paid: one whole reading, two halves, three picks steps', near(R.spent(), A.usd) && near(S.spendToday('batch'), [...A.batches.values()].reduce((s, b) => s + b.usd, 0)), [R.spent(), A.usd]);
    const W = await L([501], { fx: [501, 504].map(mk), settings: { together: true } }), G = { k: 'g', keys: ['nba:501'], g: { 'nba:501': { start: W.g(501).start, label: 'x' } } }, w0 = (W.S.boardGames(G)[0] || {}).state; W.A.finish(W.b(0).id, 'expired'); await W.round(5); const w1 = (W.S.boardGames(G)[0] || {}).state;
    check('…the board says so: its half-price answer is on its way; come to nothing: skipped, said', /^waiting — its half-price answer is on its way$/.test(w0) && /half-price reading came to nothing/.test(w1) && !W.S.bgMay('nba', 501) && !W.e(), [w0, w1]);
  });
  await part('R1 a list you made', async () => {
    const R = await L([501]), { S, A } = R, e = { ...R.e() }, half = A.finish(R.b(0).id); skew += 90000; R.fetched.length = 0; await lists(R, 'a1', [501]);
    check('R1 your list takes a game whose half-price answer is there already: used — no second reading, no cancel, only the picks', !A.reads().length && !A.cancels.length && A.picks().length === 1 && R.saved([501]).length === 1, { reads: A.reads().length, cancels: A.cancels.length, picks: A.picks().length });
    const rec = R.st['pred:nba:501']; check('…from what it was read from: nothing gathered again, its time when it was sent, the list\'s own', rec && R.fetched.filter(p => !/\/light$/.test(p)).length === 0 && rec.at === e.at && rec.hpAt > rec.at && rec.auto === 'pick', rec && { f: R.fetched.length, at: rec.at - e.at, auto: rec.auto });
    check('…counted once: half and the picks', near(R.spent(), A.usd) && near(S.spendToday('batch'), half) && !R.e() && near(S.heldElse(null), 0) && S.hplMem.size === 0 && !R.st['r1:nba:501|pre'], [R.spent(), A.usd]);
    const Q = await L([501]); Q.A.finish(Q.b(0).id); const N = await tab({ st: Q.st, fx: Q.games, A: Q.A }); skew += 90000; await lists(N, 'a2', [501]); check('…in another tab (what it was read from waits in the first): gathered again there, only the picks paid', !Q.A.reads().length && !Q.A.cancels.length && Q.A.picks().length === 1 && N.saved([501]).length === 1 && near(N.spent(), Q.A.usd), { reads: Q.A.reads().length, picks: Q.A.picks().length });
    await Q.round(1); check('…and the first tab lets go of what it kept in memory', Q.S.hplMem.size === 0, Q.S.hplMem.size);
    const K = await L([501]); K.A.finish(K.b(0).id); K.A.getMs = 1500; skew += 90000; await lists(K, 'a3', [501]); check('…a look that takes too long (8 s): as none there — let go, read straight, at once', K.A.reads().length === 1 && K.A.cancels.length === 1 && K.saved([501]).length === 1);
    const X = await L([501]); X.A.finish(X.b(0).id); skew += 5 * MIN; X.list('a4', [501]); X.A.getMs = 8; const p1 = X.S.hplTick(), p2 = X.S.bgTick(); await Promise.all([p1, p2]); await X.idle(); for (let i = 0; i < 3 && !X.saved([501]).length; i++) { skew += 20000; await X.S.bgTick(); await X.idle(); } check('…taken in the very moment the minute\'s look finds it: counted once, read once', !X.A.reads().length && X.A.picks().length === 1 && X.saved([501]).length === 1 && near(X.spent(), X.A.usd), { r: X.A.reads().length, p: X.A.picks().length, s: [X.spent(), X.A.usd] });
  });
  await part('R1 a tap', async () => {
    const R = await L([501]), { S, A } = R, at = R.e().at; A.finish(R.b(0).id); skew += 90000; R.fetched.length = 0; await open(R, 501, true); await until(() => R.saved([501]).length === 1, 3000); await R.idle();
    check('R1 the game opened, its answer there already: used, finished in seconds — no second reading, no cancel', !A.reads().length && !A.cancels.length && A.picks().length === 1 && R.saved([501]).length === 1 && R.st['pred:nba:501'].at === at && near(R.spent(), A.usd), { r: A.reads().length, c: A.cancels.length, p: A.picks().length });
    check('…nothing of the game gathered again (its answer is looked for before)', R.fetched.length <= 3, R.fetched.length);
    check('…and on screen', !!(S.cur.preds && S.cur.preds.pre) && S.cur.phase === 'done', [S.cur.phase, S.cur.step]);
    const Q = await L([501]); Q.A.finish(Q.b(0).id); const N = await tab({ st: Q.st, fx: Q.games, A: Q.A }); skew += 90000; await open(N, 501, true); await until(() => N.saved([501]).length === 1, 3000); const rec = N.st['pred:nba:501'];
    check('…opened in another tab, 90+ minutes before the start: gathered there, only the picks paid; a standard reading, and it says so', !Q.A.reads().length && Q.A.picks().length === 1 && rec && !rec.deep && near(N.spent(), Q.A.usd), { r: Q.A.reads().length, p: Q.A.picks().length, deep: rec && rec.deep });
  });

  await part('R2 what is paid is kept', async () => {
    const R = await L([501]), { A } = R, nw = R.e() && R.e().nw; skew += 15 * MIN; const half = A.finish(R.b(0).id); R.S.hplAway(); const N = Object.assign(await tab({ st: R.st, fx: R.games, A })); for (let i = 0; i < 3; i++) { skew += MIN; await N.S.hplTick(); }
    check('R2 the page reloaded, the answer paid for: counted, and kept as the game\'s first step (with the news it was read with)', near(N.spent(), half) && !R.e() && !!nw && !!N.S.r1Kept('nba:501|pre', false, Date.now(), nw) && !N.S.r1Kept('nba:501|pre', false, Date.now(), 'other news') && !A.calls.length, { kept: !!N.st['r1:nba:501|pre'], spent: [N.spent(), half] });
    await lists(N, 'k1', [501]); check('…your list later: gathered again, only the picks paid', !A.reads().length && A.picks().length === 1 && N.saved([501]).length === 1 && near(N.spent(), A.usd), { r: A.reads().length, p: A.picks().length });
    const D = await L([501]); skew += 5 * MIN; D.A.finish(D.b(0).id); D.S.hplAway(); const E = await tab({ st: D.st, fx: D.games, A: D.A }); for (let i = 0; i < 3; i++) { skew += MIN; await E.S.hplTick(); } await open(E, 501, true); await until(() => E.saved([501]).length === 1, 3000); check('…a tap that would read it deep: the same, a standard reading — no second first step, no check step', !D.A.reads().length && D.A.picks().length === 1 && E.st['pred:nba:501'] && !E.st['pred:nba:501'].deep, D.A.calls.map(c => c.kind));
    const V = await L([501]); V.A.finish(V.b(0).id); for (let i = 0; i < 6; i++) V.A.fail.push({ status: 500, message: 'x' }); await V.round(5); const s = V.saved([501]).length, k = !!V.st['r1:nba:501|pre']; V.A.fail.length = 0; if (!s) { V.st.bgBackoff = null; skew += 3 * MIN; await lists(V, 'k2', [501]); }
    check('…its picks step failing: nothing is paid for a second time — the reading as kept, or its first step', !V.A.reads().length && V.A.posts === 1 && V.saved([501]).length === 1 && (s || k), { s, k, calls: V.A.calls.map(c => c.kind) });
    // (men's college: a quarter Claude writes is dropped from a kept step as from any)
    const C = await L([501]), e = C.e(); C.S.hplMem.delete('nba:501'); delete C.st['hpl:nba:501']; C.st['hpl:ncaam:9'] = { ...e, key: 'ncaam:9', sport: 'ncaam', id: 9, by: 'gone', hb: 0 }; C.S.hplAll(true); C.A.finish(C.b(0).id, 'succeeded', { ...READ(), period_points: [{ period: 'Q1', away: 20, home: 22 }, { period: 'H1', away: 40, home: 44 }] }); await C.round(3); const kj = C.S.r1Kept('ncaam:9|pre', false, Date.now(), e.nw);
    check('…men\'s college: kept without the quarters its league hasn\'t', !!kj && kj.json.period_points.map(x => x.period).join() === 'H1', kj && kj.json.period_points);
  });
  await part('R2 the machine asleep', async () => {
    const R = await L([501, 502, 503]), { A } = R, B = await tab({ st: R.st, fx: R.games, A }); await R.round(3, [R, B]); skew += 20 * MIN; for (const b of [...A.batches.values()]) A.finish(b.id);
    await B.S.hplTick(); await sleep(5); check('R2 two tabs, the machine asleep 20 minutes: the one that wakes first calls no tab gone yet', !A.cancels.length && [501, 502, 503].every(i => (R.e(i) || {}).st === 'out'), { c: A.cancels.length });
    await R.S.hplTick(); await R.round(4, [B, R]); check('…the other finishes what it sent: three readings, each paid once', R.saved([501, 502, 503]).length === 3 && !A.cancels.length && !A.reads().length && near(R.spent(), A.usd), { s: R.saved([501, 502, 503]), c: A.cancels.length });
    const Q = await L([501]), M = await tab({ st: Q.st, fx: Q.games, A: Q.A }); for (let i = 0; i < 10; i++) { skew += MIN; await M.S.hplTick(); } check('…a tab really gone is still called gone, by a tab that never slept', Q.e().st === 'off' && Q.A.cancels.length === 1, Q.e().st);
    const H = await L([501]), O = await tab({ st: H.st, fx: H.games, A: H.A }); for (let i = 0; i < 6; i++) { skew += 2 * MIN; await O.S.hplTick(); } check('…a hidden tab too, its rounds 2 minutes apart', H.e().st === 'off', H.e().st);
  });

  await part('R3 its own hold', async () => {
    const R = await L([501, 502, 503], { settings: { dailyBudget: 3 } }), { S, A } = R, held = S.hplHeld(); R.st.spend = { [day()]: 2.99 - held + 0.05 }; const sp = S.spend();
    await open(R, 501); await until(() => R.saved([501]).length === 1, 3000); check(`R3 $3 a day, $${sp.toFixed(2)} spent, three out: the game you open is read — its own hold is none of its budget`, R.saved([501]).length === 1 && A.reads().length === 1 && !/used up/.test(S.cur.step), { phase: S.cur.phase, step: S.cur.step, reads: A.reads().length });
    const Q = await L([501, 502, 503], { games: { 501: 110, 502: 112, 503: 114, 504: 116, 505: 118 }, settings: { dailyBudget: 3 } }), H = Q.S.hplHeld(); Q.st.spend = { [day()]: 3 - H + 0.01 }; await open(Q, 504); await sleep(10);
    check('…another one, the budget full only by what is held: not read by itself, and told why — held, never "used up"', !Q.A.reads().length && !Q.saved([504]).length && Q.S.cur.phase === 'ready' && /held for half-price readings/.test(Q.S.cur.step) && !/used up|raise/.test(Q.S.cur.step), Q.S.cur.step);
    check('…the free look still shows beside those words, as beside any that wait for you', Q.S.flWhy() === 'wait', Q.S.flWhy());
    Q.list('h1', [504, 505]); const w = row(Q, 'h1'); check('…your list: held, not spent, nothing to raise', /held for half-price readings/.test(w) && !/raise|is spent/.test(w), w); const html = Q.S.multiHomeHtml(); check('…Your lists too', /held for half-price readings/.test(html.replace(/<[^>]+>/g, ' ')) && !/budget spent/.test(html), html.replace(/<[^>]+>/g, ' ').slice(0, 300));
    Q.S.view.pick = null; Q.st.spend = { [day()]: 3.01 }; await open(Q, 504); await sleep(10); check('…really spent: "Today\'s budget is used up." and "raise it in ⚙", as ever', Q.S.cur.step === "Today's budget is used up." && /is spent[ —.]+raise it/i.test(row(Q, 'h1')), [Q.S.cur.step, row(Q, 'h1')]);
    await open(Q, 502); await sleep(10); check('…its own answer still on its way: said — it is paid for, and shows here once it is back', /half-price reading is on its way/.test(Q.S.cur.step) && !Q.A.cancels.length && Q.e(502).st === 'out' && Q.S.flWhy() === 'wait', Q.S.cur.step);
    Q.A.finish(Q.b(1).id); await Q.round(5); check('…and it does', Q.saved([502]).length === 1 && Q.S.cur.phase === 'done' && !!Q.S.cur.preds.pre, [Q.S.cur.phase, Q.S.cur.step]);
  });
  await part('R3 a list and its own hold', async () => {
    const R = await L([501, 502, 503], { settings: { dailyBudget: 3 } }), { S, A } = R, H = S.hplHeld(); R.st.spend = { [day()]: 3 - H + 0.01 }; R.list('o1', [504, 501]); const st = [row(R, 'o1', 0), row(R, 'o1', 1)]; skew += 20000; await lists(R, 'o1', [504, 501]);
    check('R3 a list shut by what is held: the game whose own reading is out is read all the same, the other waits and says why', R.saved([501, 504]).join() === '501' && /held for half-price/.test(st[0]) && st[1] === 'waiting', { saved: R.saved([501, 504]), st }); check('…never past the day\'s budget', S.spend() <= 3 + 1e-9, S.spend());
    const Q = await L([501, 502], { settings: { dailyBudget: 3, together: true } }), h = Q.S.hplHeld(); Q.st.spend = { [day()]: 3 * 0.85 - h + 0.01 }; const G = { k: 'g', keys: ['nba:504'], g: { 'nba:504': { start: Q.g(504).start, label: 'x' } } }, w = (Q.S.boardGames(G)[0] || {}).state; check('…the board of the games starting with yours: held, never "spent"', /held for half-price readings/.test(w) && !/is spent/.test(w), w); Q.S.BGQ.queue = [{ ...Q.g(504), src: 'together', group: 'g' }]; Q.st.settings.learnAuto = Q.S.settings.learnAuto = true; skew += 20000; await Q.S.bgTick(); await Q.idle(); check('…its games wait in their queue meanwhile, none read', Q.S.BGQ.queue.length === 1 && !Q.A.reads().length, [Q.S.BGQ.queue.length, Q.A.reads().length]); Q.S.BGQ.queue = [];
    const P = Q.S.view; P.pick = { step: 2, sports: ['nba'], sel: [{ sport: 'nba', id: 503, key: 'nba:503', label: 'x', start: Q.g(503).start }] }; const line = tryN(() => Q.S.pickHtml()).replace(/<[^>]+>/g, ' '); check('…the picker\'s cost line: what is held is said', /of it held for half-price readings/.test(line), (line.match(/Read \d.{0,260}/) || [line.slice(0, 200)])[0]);
    check('…⚙ too', /held for half-price readings/.test(Q.S.settingsHtml()));
  });
  await part('R4 cut off, refused', async () => {
    const R = await L([501]), { S, A } = R; A.finish(R.b(0).id, 'succeeded', null, { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"summary":"cut' }] }); await R.round(5); const m = { ...R.mark() }, no = A.reads().length; R.st.bgBackoff = null; await lists(R, 'c1', [501]);
    check('R4 a cut-off half-price answer: learning mode leaves the game, your list reads it', m.st === 'skipped' && !m.perm && !no && A.reads().length === 1 && R.saved([501]).length === 1, { m, row: row(R, 'c1') });
    const Q = await L([501]); Q.A.finish(Q.b(0).id, 'succeeded', {}, { stop_reason: 'refusal' }); await Q.round(5); const q = Q.mark(); Q.list('c2', [501]); check('…one Claude declined: a failure for good, as for any reading it declines — not asked again, and the list says so', q.st === 'failed' && q.perm === 1 && !Q.S.multiMay('nba', 501) && /the reading failed/.test(row(Q, 'c2')), { q, r: row(Q, 'c2') });
    const X = await L([501]); X.A.finish(X.b(0).id, 'succeeded', {}, { stop_reason: 'refusal' }); skew += 90000; await lists(X, 'c3', [501]); check('…found declined by the list\'s own look: the same, never asked whole', !X.A.reads().length && X.mark().perm === 1 && !X.e() && near(X.spent(), X.A.usd), [X.A.reads().length, X.mark()]);
  });

  await part('R5 the smaller ones', async () => {
    const R = await L([501]), { S, A } = R; A.finish(R.b(0).id, 'errored', null, { err: 'api_error' }); await R.round(5); check('R5a one batch lost to an error of Anthropic\'s own: the next game goes at half price as before', S.hplOn() === true && !R.e() && R.spent() === 0, R.st.hplOff); const q = await L([501]); q.A.finish(q.b(0).id, 'errored'); await q.round(5); check('…a request it can\'t take in a batch: straight for a day', q.S.hplOn() === false && !q.A.calls.length);
  });
  await part('R5 lost and found', async () => {
    const Z = await tab({ games: { 501: 110 }, anth: { begin: 2, end: 6 } }), B = await tab({ st: Z.st, fx: Z.games, A: Z.A }); await B.S.hplTick(); Z.A.postMs = 250; Z.A.extraIn = 80000; const p = Z.S.bgReadOne({ ...Z.g(501), src: 'learn', half: true }); await until(() => Z.A.posts === 1); skew += 6 * MIN; await Z.S.hplTick(); check('R5b still being sent (the machine asleep on the way): this tab never calls it lost', Z.spent() === 0 && !!Z.st['hpl:nba:501'], Z.spent());
    const v = Z.st['hpl:nba:501'], typ = v.typ; Z.S.hplPut({ ...v, hb: Date.now() - 20 * MIN }); for (let i = 0; i < 3; i++) { skew += MIN; await B.S.hplTick(); } const c1 = B.spent(); await p; await sleep(15); const half = Z.A.finish([...Z.A.batches.keys()][0]); skew += 5 * MIN; await Z.S.hplTick(); await Z.idle();
    check('…called lost by another tab, then there after all: what was counted is taken off what it cost — never both', near(c1, typ) && half > typ && near(Z.spent(), half) && Z.A.usd === half && !Z.st['hpl:nba:501'] && !!Z.st['r1:nba:501|pre'], { c1, typ, half, spent: Z.spent(), bill: Z.A.usd });
    const Y = await tab({ games: { 501: 110 }, anth: { begin: 2, end: 6 } }); Y.A.postMs = 250; const y = Y.S.bgReadOne({ ...Y.g(501), src: 'learn', half: true }); await until(() => Y.A.posts === 1); Y.S.hplLetGo('nba:501', 'opened'); skew += 6 * MIN; await Y.S.hplTick(); const y1 = Y.spent(); await y; await until(() => Y.A.cancels.length === 1, 1000); Y.A.finish([...Y.A.batches.keys()][0], 'canceled'); skew += 5 * MIN; await Y.S.hplTick(); check('…let go while it was being sent: not lost either — stopped once it is made, and it cost nothing', y1 === 0 && Y.A.cancels.length === 1 && Y.spent() === 0 && !Y.st['hpl:nba:501'], [y1, Y.A.cancels.length, Y.spent()]);
  });
  await part('R5 the news', async () => {
    const E = await L([501]), at = E.e().at; skew += 30 * MIN; E.A.finish(E.b(0).id); await E.S.hplTick(); await E.idle(); const rec = E.st['pred:nba:501']; check('R5e the news a reading was made with is dated when it was sent, as the reading is — the next look at the news is due by that', rec && rec.news0 && rec.news0.at === at && rec.at === at, rec && [rec.news0 && rec.news0.at - at, rec.at - at]);
  });
  await part('R5 a list of 2, more behind it', async () => {
    const go = async (tog, m = 104) => { const R = await tab({ games: { 501: 100, 502: 101, 503: 102, 504: m }, settings: { together: true }, anth: { begin: 10, end: 20 } }), { S, A } = R; S.BGQ.queue = tog.map(id => ({ ...R.g(id), src: 'together', group: 'g' })); R.list('t1', [501, 502]); await S.bgTick(); await R.idle(); return { R, A, S, W: writes(A), n: A.reads().length }; };
    const a = await go([503, 504]); check('R5d a list of 2 with games starting with yours queued behind it: its first game leads — one write, read back', a.n === 2 && a.W === 1 && readsBack(a.A) === 1, { n: a.n, w: a.W, r: readsBack(a.A) }); const j = a.S.BGQ.queue.shift(); if (j) await a.S.bgReadOne(j); check('…and the next of those reads them too', a.A.reads().length === 3 && a.W === 1 && writes(a.A) === 1 && readsBack(a.A) === 2, [writes(a.A), readsBack(a.A)]);
    const b = await go([]); check('…none behind it: both plain, as before', b.n === 2 && b.W === 0); const c = await go([504], 15); check('…one that starts too soon to get its turn is none', c.W === 0, c.W);
  });

  await part('R6 the guards', async () => {
    const R = await L([501]), { S, A } = R; let no = 1; A.batchFail = (m, sub) => (m === 'POST' && /cancel$/.test(sub) && no-- > 0 ? { status: 500, message: 'x' } : null); S.hplLetGo('nba:501', 'opened'); await sleep(10); const c0 = A.cancels.length; await R.round(3); check('R6 a cancel Anthropic didn\'t take is asked again at the next look, once it is taken no more', c0 === 0 && A.cancels.length === 1, [c0, A.cancels.length]); await R.round(5); check('…once', A.cancels.length === 1, A.cancels.length);
    const far = async m => { const Q = await tab({ games: { 501: m }, anth: { begin: 2, end: 6 } }); await Q.S.bgReadOne({ ...Q.g(501), src: 'learn', half: true }); return [Q.A.posts, Q.A.reads().length]; }; const f1 = await far(40), f2 = await far(50); check('…gathered too late to wait for a batch (under 45 minutes to its start): straight, at once', f1.join() === '0,1' && f2.join() === '1,0', [f1, f2]);
    const M = await L([501]); const t2 = new Date(Date.now() + 7 * MIN).toISOString(); M.patch[501] = { dateTime: t2 }; M.A.finish(M.b(0).id); await M.round(5); check('…Real moved the start up, 2 minutes from now by the finish: no picks, nothing saved as a pre-game reading; the answer counted', !M.A.calls.length && !M.saved([501]).length && near(M.spent(), M.A.usd) && M.S.hplMem.size === 0, { calls: M.A.calls.length, mem: M.S.hplMem.size });
    const H = await L([501]); H.st[H.S.HOLD_KEY || 'holdGames'] = { 'nba:501': Date.now() }; await H.round(1); check('…the game put on Hold: its batch is let go', H.S.gameHeld('nba:501') && H.e().st === 'off' && H.A.cancels.length === 1, H.e().st);
    const F = await L([501, 502]); F.A.finish(F.b(0).id); await F.round(5); const n1 = F.S.hplMem.size; F.A.finish(F.b(1).id, 'expired'); await F.round(5); check('…what a game was read from leaves the tab\'s memory once it is finished, or came to nothing', n1 === 1 && F.S.hplMem.size === 0, [n1, F.S.hplMem.size]);
    const O = await L([501, 502]), N = await tab({ st: O.st, fx: O.games, A: O.A }); for (const b of [...O.A.batches.values()]) O.A.finish(b.id); O.S.hplAway(); for (let i = 0; i < 4; i++) { skew += MIN; await N.S.hplTick(); } O.S.hplPut; for (let i = 0; i < 2; i++) { skew += MIN; await O.S.hplTick(); } check('…and when another tab settled it', !O.e(501) && !O.e(502) && O.S.hplMem.size === 0, O.S.hplMem.size);
    const U = await L([501]); U.S.hplMem.delete('nba:501'); U.S.hplPut({ ...U.e(), st: 'use', est: 0, by: 'gone' }); const X = await tab({ st: U.st, fx: U.games, A: U.A }); for (let i = 0; i < 5; i++) { skew += MIN; await X.S.hplTick(); } const held = !!U.e(); for (let i = 0; i < 12; i++) { skew += MIN; await X.S.hplTick(); } check('…a tab gone while the picks were made: its entry swept after 10 minutes, the game not learning mode\'s again, nothing counted twice', held && !U.e() && U.mark().st === 'skipped' && U.mark().why === 'batch' && U.spent() === 0, [held, U.e(), U.mark()]);
  });
  await part('R6 midnight', async () => {
    const D0 = Date; class D extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now()); } static now() { return D0.now(); } } // (the script's `new Date()` on the test's clock too)
    global.Date = D; try {
    const now = new Date(Date.now()), late = new Date(now); late.setHours(23, 50, 0, 0); skew += late - now; const R = await L([501]), { S, A } = R, d0 = S.bgLearnNow(); await R.round(12); A.finish(R.b(0).id); await R.round(5); const d1 = S.bgLearnNow();
    check('R6 sent at 23:50, saved after midnight: it took its place yesterday — none of today\'s', R.saved([501]).length === 1 && d0.t === 1 && d1.day !== d0.day && d1.n === 0 && d1.t === 0 && d1.total === d0.total + 1, [d0, d1]);
    } finally { global.Date = D0; }
  });
  await part('R6 the instructions', async () => {
    const ask = (R, more, o = {}) => { const p = R.S.claudeJson(R.S.READING_SYSTEM, 'Briefing', R.S.READING_SCHEMA, R.S.READING_HINT, 30000, null, { what: 'read', retries: 2, burst: { more: () => more, until: Date.now() + 3600e3, say() {}, sent() {} }, ...o }); p.catch(() => {}); return p; };
    const R = await tab(), { S, A } = R, u0 = A.gm; A.noCache = true; await ask(R, 3); const one = marked(A.reads()[0].body); await ask(R, 3); const two = marked(A.reads()[1].body); check('R6 a marked prompt Anthropic kept nothing of: the kind rests an hour — no lead, no wait, no marker', one && !two, [one, two]); skew += 61 * MIN; await ask(R, 3); check('…an hour', marked(A.reads()[2].body)); void u0; void S;
    const Q = await tab({ games: { 501: 100, 502: 200, 503: 200, 504: 200, 505: 200, 506: 300 }, settings: { saver: false } }), lead = { key: 'nba:501', deep: false, start: Q.g(501).start }; Q.list('q1', [502, 503, 504, 505, 506]); const deepLead = { ...lead, deep: true };
    check('R6 a standard reading never counts deep ones as following it, nor a deep one standard ones', Q.S.multiMore(lead) === 0 && Q.S.multiMore(deepLead) >= 2, [Q.S.multiMore(lead), Q.S.multiMore(deepLead)]); const soon = await tab({ games: { 501: 10, 502: 10, 503: 10, 504: 10, 505: 10, 506: 10 } }); soon.S.mpState.lv = 2; soon.S.mpState.at = Date.now(); soon.list('q2', ids); const all = [...soon.S.mxQueue({ id: '#more', games: [] }).values()], late = all.filter(x => x.late).length;
    check('…nor a game whose turn comes too late', late >= 3 && soon.S.multiMore({ key: 'x', deep: false, start: 0 }) === all.length - late, { all: all.length, late, more: soon.S.multiMore({ key: 'x', deep: false, start: 0 }) });
  });

  /* ---- the second look (Dec 23 2026) ---- */
  const spentAt = (R, x) => { R.st.spend = { [day()]: x }; }, screen = R => `${R.S.cur.phase}: ${R.S.cur.step}`, wait = (R, id, ms = 4000) => until(() => R.saved([id]).length === 1 && !!(R.S.cur.preds && R.S.cur.preds.pre), ms);
  const G3 = { 501: 110, 502: 112, 503: 114, 504: 150 }, held3 = async (o = {}) => { const R = await L([501, 502, 503], { games: G3, ...o, settings: { dailyBudget: 3, ...(o.settings || {}) } }); spentAt(R, 2.75); return R; };

  await part('R7 on its way, while it is', async () => {
    const R = await held3(), { S, A } = R; await open(R, 501); const s0 = screen(R); for (const b of A.batches.values()) A.finish(b.id, 'expired'); const c0 = A.calls.length; await R.round(5); await wait(R, 501); const s1 = screen(R);
    check('R7 the budget shut, its half-price reading on its way: said, and waited for; the batch comes to nothing: the game is looked at again by itself, and read', /^ready: Its half-price reading is on its way/.test(s0) && !c0 && R.saved([501]).length === 1 && A.reads().length === 1 && S.cur.phase === 'done' && !/on its way/.test(s1), { s0: s0.slice(0, 60), s1: s1.slice(0, 80), reads: A.reads().length });
    const Q = await held3(), B = await tab({ st: Q.st, fx: Q.games, A: Q.A }); await open(B, 501); const b0 = screen(B); Q.A.finish(Q.b(0).id); await Q.round(5, [Q, B]); await wait(B, 501);
    check('…opened in a second tab: the reading the first one saves shows there', /on its way/.test(b0) && Q.saved([501]).length === 1 && !!B.S.cur.preds.pre && B.S.cur.phase === 'done' && !Q.A.reads().length, { b0: b0.slice(0, 60), now: screen(B).slice(0, 80) });
    const H = await held3({}); spentAt(H, 2.55); await open(H, 504); const h0 = screen(H); await sleep(30); const none = H.A.reads().length; for (const b of H.A.batches.values()) H.A.finish(b.id); await H.round(5); await wait(H, 504);
    check('…another game, the budget only held: said, and read by itself once the half-price answers are back', /^ready: What is left of today's budget is held/.test(h0) && !none && H.saved([504]).length === 1 && H.S.cur.phase === 'done', { h0: h0.slice(0, 60), now: screen(H).slice(0, 80) });
    const X = await held3({}); await open(X, 504); for (const b of X.A.batches.values()) X.A.finish(b.id); spentAt(X, 2.95); await X.round(5); await sleep(40); const x1 = screen(X); spentAt(X, 0); await sleep(40); check('…back, and the budget really spent now: "used up", and nothing more is waited for', x1 === "ready: Today's budget is used up." && !X.A.reads().length && !X.saved([504]).length && screen(X) === x1, x1);
  });
  await part('R7 its tab gone', async () => {
    const R = await held3(), { A } = R; R.leave(); const N = await tab({ st: R.st, fx: R.games, A }); await open(N, 501); const s0 = screen(N), G = { k: 'g', keys: ['nba:501'], g: { 'nba:501': { start: N.g(501).start, label: 'x' } } }, bd = (N.S.boardGames(G)[0] || {}).state; await N.round; await N.S.hplTick(); await sleep(20); const c = A.cancels.length;
    for (const b of A.batches.values()) A.finish(b.id, 'canceled'); for (let i = 0; i < 4; i++) { skew += MIN; await N.S.hplTick(); } await wait(N, 501);
    check('R7 the page reloaded: its answer can\'t come by itself any more — never "on its way", here or on the board; the money held let go, the game is read by itself', !/on its way/.test(s0) && /held for half-price/.test(s0) && !/on its way/.test(bd) && c === 3 && N.saved([501]).length === 1 && N.S.cur.phase === 'done', { s0: s0.slice(0, 70), bd, c, now: screen(N).slice(0, 80) });
    const Q = await held3(), W = await tab({ st: Q.st, fx: Q.games, A: Q.A }); await open(W, 501); const w0 = screen(W); Q.leave(); await sleep(40); const w1 = screen(W); check('…closed while a second tab waits for it: the words change at once', /on its way/.test(w0) && !/on its way/.test(w1), [w0.slice(0, 50), w1.slice(0, 50)]);
    const K = await held3(), V = await tab({ st: K.st, fx: K.games, A: K.A }); await open(V, 501); K.dead = true; skew += 7 * MIN; await sleep(40); check('…nor once its tab has been silent 6 minutes', !/on its way/.test(screen(V)), screen(V).slice(0, 60));
    const F = await held3(); F.A.end = 300; F.A.finish(F.b(0).id); skew += 5 * MIN; F.S.hplTick(); await until(() => F.A.picks().length === 1); const F2 = await tab({ st: F.st, fx: F.games, A: F.A }); await open(F2, 501); const f0 = screen(F2); F.leave(); await sleep(40); const f1 = screen(F2); check('…nor when it closes while the picks are made', /on its way|read in the background/.test(f0) && !/on its way/.test(f1), [f0.slice(0, 60), f1.slice(0, 60)]);
  });
  await part('R7 yours to stop', async () => {
    const R = await held3(), { S, A } = R; await open(R, 501); await open(R, 502); for (const b of A.batches.values()) A.finish(b.id, 'expired'); await R.round(5); await wait(R, 502); await sleep(40); check('R7 another game opened meanwhile: only the one on screen is read', R.saved([501, 502]).join() === '502' && A.reads().length === 1, R.saved([501, 502, 503]));
    const H = await held3(); await open(H, 504); H.st.holdGames = { 'nba:504': Date.now() }; await sleep(60); check('…put on Hold while it waits: it says so at once, the money still held', /on hold/i.test(H.S.cur.step) && H.S.heldElse(null) > 0.1, H.S.cur.step); for (const b of H.A.batches.values()) H.A.finish(b.id, 'expired'); await H.round(5); await sleep(40); check('…put on Hold while it waits: not read', H.S.gameHeld('nba:504') && !H.A.reads().length && /on hold/i.test(H.S.cur.step), H.S.cur.step);
    const P = await held3(); await open(P, 501); const p = open(P, 501, true); await p; await wait(P, 501); for (const b of P.A.batches.values()) if (b.st !== 'ended') P.A.finish(b.id, 'canceled'); await P.round(4); check('…Predict pressed while it waits: read once, there and then', P.A.reads().length === 1 && P.saved([501]).length === 1 && near(P.spent() - 2.75, P.A.usd), { r: P.A.reads().length, d: P.spent() - 2.75, usd: P.A.usd });
    const Z = await held3(), Y = await tab({ st: Z.st, fx: Z.games, A: Z.A }); await open(Z, 504); await open(Y, 504); Z.A.end = 60; for (const b of Z.A.batches.values()) Z.A.finish(b.id, 'expired'); await Z.round(5); await wait(Z, 504); await wait(Y, 504); check('…two tabs waiting for the same money: one of them reads', Z.A.reads().length === 1 && !!Z.S.cur.preds.pre && !!Y.S.cur.preds.pre, Z.A.reads().length);
  });

  /** a game's half-price answer paid for and kept, its page gone: → the page that replaced it */
  const keptBy = async (o = {}, how = () => {}) => { const R = await L([501], { games: { 501: 110, 504: 110 }, ...o }), at = R.e().at; skew += 3 * MIN; R.A.finish(R.b(0).id); how(R); R.leave(); const N = await tab({ st: R.st, fx: R.games, A: R.A }); for (let i = 0; i < 4; i++) { skew += MIN; await N.S.hplTick(); } return Object.assign(N, { at, k: () => R.st['r1:nba:501|pre'], mark: () => N.S.bgReadAll()['nba:501'] || {} }); };
  const minutes = async (R, n = 4) => { for (let i = 0; i < n; i++) { await R.S.bgTick(); await R.idle(); skew += MIN; } };
  await part('R7 its page left', async () => {
    const src = SRC.replace('    mount(); render(); run(false); trayDraw();', '    render(); run(false); trayDraw();'); // (a game's page opened and left by the script's own activate / showPinned; there is no page here to draw on — tests/v1800.js has one)
    const go = (R, id) => R.S.activate({ id, sport: 'nba' }, '/game/' + id), off = R => { R.S.showPinned(); R.fetched.length = 0; return R.S.cur.offPage === true; }, asked = (R, id) => R.fetched.filter(x => x.includes(`/games/${id}/`)).length, reads = (R, id) => R.A.reads().length + (R.saved([id]).length ? 100 : 0);
    const R = await held3({ src }); spentAt(R, 2.55); go(R, 504); await until(() => /held for half-price/.test(screen(R))); const s0 = screen(R), o = off(R); for (const b of R.A.batches.values()) R.A.finish(b.id); await R.round(5); await sleep(150); const n0 = reads(R, 504) + asked(R, 504), sp = R.spent();
    check('R7 its page left for Real\'s feed while the money is held: once it is free the game is not read, nor gathered, by itself — nothing paid for it', /^ready: What is left of today's budget is held/.test(s0) && o && n0 === 0 && near(sp - 2.55, R.A.usd) && R.S.cur.key === 'nba:504' && R.S.cur.offPage, { s0: s0.slice(0, 50), o, n0, sp });
    go(R, 504); await wait(R, 504); check('…back on its page: opened again, read once', reads(R, 504) === 101 && R.S.cur.phase === 'done' && !R.S.cur.offPage, { n: reads(R, 504), now: screen(R).slice(0, 60) });
    const W = await held3({ src }); go(W, 501); await until(() => /on its way/.test(screen(W))); const o1 = off(W); for (const b of W.A.batches.values()) W.A.finish(b.id, 'expired'); await W.round(5); await sleep(150); const n1 = reads(W, 501) + asked(W, 501); go(W, 501); await wait(W, 501); check('…the same while its own half-price reading is on its way, and that comes to nothing', o1 && n1 === 0 && reads(W, 501) === 101, { o1, n1, n: reads(W, 501) });
    const Q = await tab({ games: { 501: 180 }, anth: { begin: 2, end: 6 }, src }), B = await tab({ st: Q.st, fx: Q.games, A: Q.A }); B.S.fgMark('nba:501', 3); go(Q, 501); await until(() => /another/.test(screen(Q))); const q0 = screen(Q), o2 = off(Q); B.S.fgMark('nba:501', 3, false); await sleep(150); const n2 = reads(Q, 501) + asked(Q, 501); go(Q, 501); await wait(Q, 501); check('…and while another tab reads it, that reading cancelled (1.76.0\'s wait): not read once its page is left; back on it: read', /another/.test(q0) && o2 && n2 === 0 && reads(Q, 501) === 101, { q0: q0.slice(0, 60), o2, n2, n: reads(Q, 501) });
    const V = await tab({ games: { 501: 180 }, anth: { begin: 2, end: 6 }, src }), C = await tab({ st: V.st, fx: V.games, A: V.A }); C.S.fgMark('nba:501', 3); go(V, 501); await until(() => /another/.test(screen(V))); C.S.fgMark('nba:501', 3, false); await wait(V, 501); check('…its page stayed on: read by itself, as ever', reads(V, 501) === 101, reads(V, 501));
  });
  await part('R8 only the picks left', async () => {
    const R = await keptBy(), { S, A } = R, u0 = A.usd, t0 = S.bgLearnNow(); await minutes(R); const rec = R.st['pred:nba:501'], t1 = S.bgLearnNow();
    check('R8 a half-price answer kept (the page reloaded): learning mode makes the reading itself, for the picks alone', !A.reads().length && A.posts === 1 && A.picks().length === 1 && !!rec && near(R.spent(), A.usd) && A.usd - u0 < 0.02, { r: A.reads().length, posts: A.posts, picks: A.picks().length, saved: !!rec });
    check('…the day\'s count, full already, takes no second place', t0.t === 1 && t1.t === 1 && t1.n === 1, [t0, t1]); check('…a reading of when Claude was asked, its picks\' time beside it', !!rec && rec.at === R.at && rec.hpAt > rec.at + 3 * MIN && rec.news0.at === R.at, rec && [rec.at - R.at, rec.hpAt - rec.at]);
    const Q = await keptBy({ settings: { together: true, learnAuto: true } }); Q.st.settings = { ...Q.st.settings, learnAuto: false }; Q.S.settings.learnAuto = false; Object.assign(Q.S.BGQ, { queue: [{ ...Q.g(501), src: 'together', group: 'g' }] }); const may = Q.S.bgMay('nba', 501); await minutes(Q);
    check('…"starting together" the same', may && !Q.A.reads().length && Q.A.posts === 1 && Q.A.picks().length === 1 && Q.saved([501]).length === 1 && near(Q.spent(), Q.A.usd), { may, r: Q.A.reads().length, picks: Q.A.picks().length, s: Q.saved([501]) });
    const B = await keptBy(), G = { k: 'g', keys: ['nba:501'], g: { 'nba:501': { start: B.g(501).start, label: 'x' } } }; B.st.settings = { ...B.st.settings, together: true }; B.S.settings.together = true; B.S.BGQ.queue = [{ ...B.g(501), src: 'together', group: 'g' }]; B.S.bgQueueSync && B.S.bgQueueSync(); const w = (B.S.boardGames(G)[0] || {}).state; check('…and the board says it waits — not that it came to nothing', /^waiting/.test(w), w);
  });
  await part('R8 whatever its share', async () => {
    const at = async (sp, o = {}) => { const N = await keptBy({ settings: { dailyBudget: 3, ...o } }); spentAt(N, sp); const g = N.S.bgGate('learn', { sign: false }); await minutes(N); return { N, g, ok: N.saved([501]).length === 1, r: N.A.reads().length, p: N.A.picks().length, d: N.spent() - sp }; };
    for (const sp of [1.6, 2.7]) { const x = await at(sp); check(`R8 learning mode's half of the day spent ($${sp} of $3): the answer kept is finished all the same — only its picks are paid`, x.g === 'budget' && x.ok && !x.r && x.p === 1 && x.d > 0 && x.d < 0.02, { g: x.g, ok: x.ok, r: x.r, p: x.p, d: x.d }); }
    const y = await at(3); check('…the day\'s own budget spent: it waits, nothing asked', y.g === 'budget' && !y.ok && !y.p && !y.r && !!y.N.k(), { ok: y.ok, p: y.p }); spentAt(y.N, 1.6); await minutes(y.N); check('…and is finished once there is room', y.N.saved([501]).length === 1 && y.N.A.picks().length === 1 && !y.N.A.reads().length, y.N.A.picks().length);
    const L1 = await tab({ games: { 501: 40, 502: 45 }, settings: { dailyBudget: 3 }, anth: { begin: 2, end: 6 } }); spentAt(L1, 1.6); await minutes(L1); check('…a game with none kept still keeps to its half: not read', !L1.A.calls.length && !L1.A.posts && !L1.saved([501, 502]).length, L1.A.calls.length);
  });
  await part('R8 or not at all', async () => {
    const N = await keptBy({ settings: { together: true } }); const k = N.k(); if (k) N.st['r1:nba:501|pre'] = { ...k, ns: 'moved' }; N.S.BGQ.queue = [{ ...N.g(501), src: 'together', group: 'g' }]; N.fetched.length = 0; await minutes(N, 6); const g1 = N.fetched.length; await minutes(N, 4);
    check('R8 a player\'s status moved since: neither reads the whole game by itself, nor gathers it over and over', !!k && !N.A.reads().length && N.A.posts === 1 && !N.saved([501]).length && g1 > 20 && g1 < 400 && N.fetched.length - g1 < 20 && N.mark().st === 'skipped', { k: !!k, r: N.A.reads().length, g1, more: N.fetched.length - g1, m: N.mark() });
    await lists(N, 'n1', [501]); check('…your list reads it', N.A.reads().length === 1 && N.saved([501]).length === 1);
    const O = await keptBy(); const m0 = O.S.bgMay('nba', 501, 'learn'), ok = O.k(); if (ok) O.st['r1:nba:501|pre'] = { ...ok, at: ok.at - 3 * 3600e3 }; const m1 = O.S.bgMay('nba', 501, 'learn'); if (ok) O.st['r1:nba:501|pre'] = ok; O.S.settings.model = 'claude-opus-5-5'; const m2 = O.S.bgMay('nba', 501); check('…nor over 3 hours old, nor for another model', m0 && !m1 && !m2, [m0, m1, m2]);
    const F = await keptBy({ settings: { together: true } }); F.S.BGQ.queue = [{ ...F.g(501), src: 'together', group: 'g' }]; F.patch[501] = { id: 999 }; await minutes(F, 1); F.patch[501] = null; const fm = F.mark(); delete F.st['r1:nba:501|pre']; F.st.bgBackoff = null; const again = F.S.bgMay('nba', 501); check('…Real failing it once, its kept answer gone by the next try: left alone', fm.st === 'failed' && fm.why === 'real' && !again, { fm, again });
  });

  await part('R9 a tap 90 minutes ahead', async () => {
    const R = await L([501], { games: { 501: 118 } }), { S, A } = R; A.extraIn = 80000; skew += 5 * MIN; await open(R, 501); await wait(R, 501); A.finish(R.b(0).id, 'canceled'); await R.round(4); const rec = R.st['pred:nba:501'], usd = A.usd;
    check('R9 a game opened 113 minutes before its start while its batch is out: read standard, not deep', !!rec && !rec.deep && A.reads().length === 1 && A.calls.length === 2, { deep: rec && rec.deep, calls: A.calls.map(c => c.kind) });
    const B = await tab({ games: { 501: 113 }, anth: { begin: 2, end: 6 } }); B.A.extraIn = 80000; await open(B, 501); await wait(B, 501); check('…so the tap costs no more than one of a game learning mode never sent (deep)', usd <= B.A.usd + 1e-9 && !!B.st['pred:nba:501'].deep, [usd, B.A.usd]);
    const K = await keptBy({ games: { 501: 118, 504: 118 } }), k = K.k(); K.S.settings.learnAuto = false; if (k) K.st['r1:nba:501|pre'] = { ...k, ns: 'moved' }; await open(K, 501); await wait(K, 501); check('…so is one whose answer is paid for and kept, when a player\'s status has moved since', !!k && K.saved([501]).length === 1 && !K.st['pred:nba:501'].deep && K.A.reads().length === 1, { k: !!k, deep: (K.st['pred:nba:501'] || {}).deep, r: K.A.reads().length });
    skew += MIN; await S.run(true); await until(() => (R.st['pred:nba:501'] || {}).at > rec.at, 4000); check('…Refresh makes the deep one, as ever', !!R.st['pred:nba:501'].deep, R.st['pred:nba:501'].deep);
    const D = await L([501], { games: { 501: 118, 504: 118 } }); D.st.settings.saver = D.S.settings.saver = false; skew += MIN; await lists(D, 'd', [501, 504]); await wait(D, 501); await wait(D, 504); const dp = i => (D.st['pred:nba:' + i] || {}).deep; check('…so with your list, "Cost saver" switched off since it was sent: that game standard, the other deep', D.saved([501, 504]).length === 2 && !dp(501) && !!dp(504) && D.A.cancels.length === 1, { a: dp(501), b: dp(504), c: D.A.cancels.length });
    const E = await L([501]), M = E.S.hplMem.get('nba:501'); E.A.finish(E.b(0).id); const Tk = await E.S.hplTake('nba:501'); await E.S.readingSteps({ target: { id: 501, sport: 'nba' }, kind: 'pre', game: M.game, data: M.data, predsThen: {}, opts: {}, signal: new AbortController().signal, onStep() {}, myKey: 'nba:501', readAt: Date.now(), atHalf: false, bg: true, label: 'x', plan: { deep: true, mode: 'deep', share: 1, usd: 0.3 } }); const er = E.st['pred:nba:501']; check('…and should a deep reading ever meet a kept half-price answer: used, it is paid for — the reading said to be standard', !!Tk && !E.A.reads().length && E.A.picks().length === 1 && !!er && !er.deep, { r: E.A.reads().length, p: E.A.picks().length, deep: er && er.deep });
  });

  await part('R10 the second look: a tap', async () => {
    for (const [w, f] of [['no answer', { network: true }], ['a 529', { status: 529 }], ['a 500', { status: 500 }]]) { const R = await L([501]), { A } = R; let n = 0; A.finish(R.b(0).id); A.batchFail = m => (m === 'GET' && n++ < 1 ? f : null); skew += 90000; await open(R, 501); await wait(R, 501); await R.idle(); check(`R10 one look at the batch failing (${w}) stops nothing: looked at again right before Claude is asked — used`, n >= 2 && !A.cancels.length && !A.reads().length && A.picks().length === 1 && R.saved([501]).length === 1 && near(R.spent(), A.usd), { n, c: A.cancels.length, r: A.reads().length }); }
    const R = await L([501]), { S, A } = R; skew += 210000; R.fetched.length = 0; const p = open(R, 501); await until(() => R.fetched.length > 40); const c0 = A.cancels.length; A.finish(R.b(0).id); skew += MIN; const g0 = A.gets; await S.hplTick(); const own = (R.e() || {}).st, g1 = A.gets; await p; await wait(R, 501); await R.idle();
    check('…its answer there while the game is gathered: used; the minute\'s look leaves a game being read alone', !c0 && own === 'out' && g1 === g0 && !A.cancels.length && !A.reads().length && A.picks().length === 1 && R.st['pred:nba:501'].at < R.st['pred:nba:501'].hpAt && near(R.spent(), A.usd), { c0, own, looks: g1 - g0, c: A.cancels.length, r: A.reads().length });
    const Q = await L([501]), B = await tab({ st: Q.st, fx: Q.games, A: Q.A }); skew += 210000; const q = open(B, 501); await until(() => B.fetched.length > 40); Q.A.finish(Q.b(0).id); skew += MIN; await Q.S.hplTick(); const st = (Q.e() || {}).st; await q; await wait(B, 501); await Q.idle(); check('…read in a second tab: the tab that sent it leaves it to that reading — used there, only the picks paid', st === 'out' && !Q.A.reads().length && !Q.A.cancels.length && Q.A.picks().length === 1 && near(B.spent(), Q.A.usd), { st, r: Q.A.reads().length, picks: Q.A.picks().length });
    const I = await L([501]); I.A.finish(I.b(0).id); I.A.getMs = 45; skew += 5 * MIN; const i0 = I.S.hplTick(); await sleep(5); I.S.fgMark('nba:501', 7); await i0; await I.idle(); const kept = !!I.st['r1:nba:501|pre'], ip = I.A.picks().length; I.S.fgMark('nba:501', 7, false); I.A.getMs = 1; await open(I, 501); await wait(I, 501); check('…a reading begun while the minute\'s look was on its way: nothing is finished beside it — the answer kept for it, one picks step', kept && !ip && I.A.picks().length === 1 && !I.A.reads().length && I.saved([501]).length === 1, { kept, ip, picks: I.A.picks().length });
    const N = await L([501]); let g = 0; N.A.onCall = () => { g = g || N.fetched.length; }; let gc = 0; N.A.batchFail = (m, sub) => { if (/cancel$/.test(sub)) gc = N.fetched.length; return null; }; skew += 90000; N.fetched.length = 0; await open(N, 501); await wait(N, 501); check('…none by then: stopped only as Claude is asked — the whole game gathered first', N.A.cancels.length === 1 && gc > 80 && gc === g && N.A.reads().length === 1 && N.saved([501]).length === 1, { gc, g });
    const C = await L([501]); skew += 90000; C.fetched.length = 0; const c = open(C, 501); await until(() => C.fetched.length > 40); C.S.cancelRead(); await c; await sleep(10); check('…the reading cancelled while it is gathered: the batch stopped with it — nothing of the game shows up later', C.A.cancels.length === 1 && C.e().st === 'off' && !C.A.calls.length, { c: C.A.cancels.length, st: (C.e() || {}).st });
  });
  await part('R10 the second look: a list', async () => {
    const R = await L([501, 502]), { A } = R; let n = 0; A.finish(R.b(0).id); A.batchFail = m => (m === 'GET' && n++ < 2 ? { status: 529 } : null); skew += 90000; await lists(R, 'z1', [501, 502]); if (R.b(1).st !== 'ended') A.finish(R.b(1).id, 'canceled'); await R.round(3);
    check('R10 your list, both looks failing at first: the answer there is used at the second, the other game read straight, its batch stopped', R.saved([501, 502]).length === 2 && A.reads().length === 1 && A.cancels.length === 1 && A.picks().length === 2 && near(R.spent(), A.usd), { r: A.reads().length, c: A.cancels.length, d: R.spent() - A.usd });
    const Q = await L([501]); skew += 210000; Q.list('z2', [501]); Q.fetched.length = 0; const p = Q.S.bgTick(); await until(() => Q.fetched.length > 40); const c0 = Q.A.cancels.length; Q.A.finish(Q.b(0).id); skew += MIN; await Q.S.hplTick(); const st = (Q.e() || {}).st; await p; await Q.idle(); const rec = Q.st['pred:nba:501']; check('…there while it is gathered: used', !c0 && st === 'out' && !Q.A.reads().length && !Q.A.cancels.length && Q.A.picks().length === 1 && !!rec && rec.at < rec.hpAt && rec.auto === 'pick', { c0, st, r: Q.A.reads().length, c: Q.A.cancels.length });
    const O = await L([501]), od = []; O.A.onCall = c => { od.push(c.kind); }; O.A.batchFail = (m, sub) => { if (/cancel$/.test(sub)) od.push('stopped'); return null; }; skew += 90000; await lists(O, 'z3', [501]); check('…none by then: its batch stopped as Claude is asked — not once the reading is saved (the longer it runs, the likelier it is billed)', od.length === 3 && od.indexOf('stopped') < od.indexOf('picks') && O.saved([501]).length === 1, od);
  });

  await part('R10 paid for, the budget shut by it', async () => {
    for (const late of [0, 1]) { const R = await L([501], { settings: { dailyBudget: 3 } }), { A } = R, half = A.finish(R.b(0).id); let n = 0; A.batchFail = m => (late && m === 'GET' && n++ < 1 ? { status: 529 } : null); spentAt(R, 3 - half / 2); skew += 90000; await lists(R, 'w1', [501]);
      check(`R10 your list, the half-price answer it finds taking the day to its budget (at the ${late ? 'second' : 'first'} look): it is paid for — finished, not thrown away`, R.saved([501]).length === 1 && !A.reads().length && A.picks().length === 1 && R.spent() > 3 && R.spent() < 3.1, { spent: R.spent(), picks: A.picks().length }); }
  });

  await part('R11 what is kept', async () => {
    const R = await keptBy(), { A } = R; check('R11 a kept answer is as old as Claude\'s reading of the game, not as its return: gone 3 hours after it was sent', !!R.k() && R.k().at === R.at, R.k() && R.k().at - R.at);
    skew += 6 * MIN; await open(R, 501, true); await wait(R, 501); const rec = R.st['pred:nba:501']; check('…a tap\'s reading made from it: of the moment Claude was asked, its picks\' time beside it, its news of then', !!rec && rec.at === R.at && rec.hpAt - rec.at > 9 * MIN && rec.news0.at === R.at && !A.reads().length, rec && [rec.at - R.at, rec.hpAt - rec.at]);
    const M = await keptBy({}, Q => { Q.st.settings = { ...Q.st.settings, model: 'claude-opus-5-5' }; }); check('…the model changed in ⚙ since it was sent: counted, not kept as the new model\'s', !M.k() && near(M.spent(), M.A.usd) && !M.st['hpl:nba:501'], { k: !!M.k(), d: M.spent() - M.A.usd });
    const D = await L([501]), e = { ...D.e() }, S = D.S; S.r1Keep('nba:501|pre', JSON.stringify(READ('Deep', 'Own')), SON, true, 'now'); S.hplLetGo('nba:501', 'opened'); D.A.finish(D.b(0).id); await D.round(4); const k = D.st['r1:nba:501|pre']; check('…a stopped batch answered after all: counted, and never put over the deep first step the game\'s own reading kept', near(D.spent(), D.A.usd) && !D.e() && !!k && k.deep === true && k.ns === 'now' && !k.hp, { k: k && { deep: k.deep, ns: k.ns, hp: k.hp }, sent: e.at });
    const P = await tab({ games: { 501: 60 }, anth: { begin: 2, end: 6 } }), nw = D.st['r1:nba:501|pre'] && e.nw; P.S.r1Keep('nba:501|pre', JSON.stringify(READ()), SON, false, nw); const at = Date.now(); skew += 5 * MIN; await open(P, 501); await wait(P, 501); const pr = P.st['pred:nba:501']; check('…1.76.0\'s own kept steps stay as they are: a reading made from one is of now, with no half-price time', !P.A.reads().length && !!pr && pr.at > at + 5 * MIN && pr.hpAt === undefined, pr && [P.A.reads().length, pr.at - at, pr.hpAt]);
  });

  await part('R12 a reload in the middle', async () => {
    const twice = (A, id) => A.reads().filter(c => c.usd && userText(c.body).includes(`${sides(id)[0].key} @ ${sides(id)[1].key}`)).length + [...A.batches.values()].filter(x => x.usd && x.cid.startsWith(`nba_${id}`)).length, seen = [];
    const go = async (name, o, begin, at, after) => { const R = await L(o.send || [501], { games: { 501: 110, 502: 112, 503: 114 }, ...o }), { A } = R; R.fetched.length = 0; const p = begin(R); if (p && p.catch) p.catch(() => {}); await until(() => at(R), 5000); R.leave(); const N = await tab({ st: R.st, fx: R.games, A }); await after(N, R);
      for (let i = 0; i < 8 && !N.saved([501]).length; i++) { await N.S.hplTick(); await N.S.bgTick(); await N.idle(); await sleep(8); skew += MIN; } for (const b of A.batches.values()) if (b.st !== 'ended') A.finish(b.id, 'canceled'); for (let i = 0; i < 12; i++) { skew += MIN; await N.S.hplTick(); }
      const r = { saved: N.saved([501]).length, whole: twice(A, 501), left: Object.keys(N.st).filter(k => /^hpl:/.test(k)).length, held: +N.S.heldElse(null).toFixed(4), d: +(N.spent() - A.usd).toFixed(4) }; seen.push([name, r]); return r; };
    const reopen = async N => { await open(N, 501); await sleep(30); };
    const a = await go('a tap gathering, its answer there', {}, R => open(R, 501), R => R.fetched.length > 40, async (N, R) => { R.A.finish(R.b(0).id); await reopen(N); }); check('R12 the page reloaded while a tap\'s reading is gathered: its half-price answer is still used — paid once', a.saved === 1 && a.whole === 1 && !a.left && !a.held && near(a.d, 0, 1e-3), a);
    const b = await go('a tap with Claude', { anth: { begin: 2, end: 250 } }, R => open(R, 501), R => R.A.reads().length === 1, reopen); check('…while Claude reads it: read again, as in 1.76.0 — once by the page that is there, nothing left behind', b.saved === 1 && b.whole <= 2 && !b.left && !b.held, b);
    const c = await go('a list gathering', {}, R => { R.list('y1', [501]); return R.S.bgTick(); }, R => R.fetched.length > 40, async (N, R) => { R.A.finish(R.b(0).id); }); check('…while your list gathers it: the same', c.saved === 1 && c.whole === 1 && !c.left && !c.held && near(c.d, 0, 1e-3), c);
    const d = await go('the picks being made', { anth: { begin: 2, end: 200 } }, R => { R.A.finish(R.b(0).id); skew += 5 * MIN; return R.S.hplTick(); }, R => R.A.picks().length === 1, async () => {}); check('…while the picks of its half-price reading are made: the kept answer is used, only the picks asked again', d.saved === 1 && d.whole === 1 && !d.left && !d.held, d);
    const e = await go('being sent', { send: [] }, R => { R.A.postMs = 400; R.A.end = 6; return R.S.bgReadOne({ ...R.g(501), src: 'learn', half: true }); }, R => R.A.posts === 1, async () => {}); check('…while it is sent to Anthropic: nobody knows — counted at about what it costs, never sent or read again by itself', e.whole === 0 && !e.saved && !e.left && !e.held && e.d > 0, e);
  });
  await part('R12 the budget shut in the middle of a day', async () => {
    const R = await L([501, 502], { games: { 501: 110, 502: 112, 503: 230, 504: 235 }, settings: { dailyBudget: 3, learnPerDay: 4 } }), { S, A } = R; spentAt(R, 2.70); R.list('m1', [503, 504, 501]); for (let i = 0; i < 4; i++) { await S.hplTick(); await S.bgTick(); await R.idle(); skew += MIN; } const s1 = R.saved([501, 503, 504]), sp1 = R.spent();
    for (const b of A.batches.values()) if (b.st !== 'ended') A.finish(b.id, b.st === 'canceling' ? 'canceled' : 'succeeded'); for (let i = 0; i < 12; i++) { await S.hplTick(); await S.bgTick(); await R.idle(); skew += MIN; }
    const all = R.saved([501, 502, 503, 504]), bill = A.usd, d = R.spent() - 2.70 - bill; check('R12 $3 a day, $2.70 spent, two batches out, then a list of 3: never past the budget, every dollar counted once, no game read twice, nothing held at the end', R.spent() <= 3.3 && near(d, 0, 1e-3) && near(S.heldElse(null), 0) && !Object.keys(R.st).some(k => /^hpl:/.test(k)) && A.reads().length + [...A.batches.values()].filter(x => x.usd).length <= 4, { s1, sp1, all, spent: R.spent(), d }); check('…what isn\'t read says why, and is read when tomorrow\'s budget opens', (() => { const left = [503, 504, 501].filter(i => !R.saved([i]).length); return !left.length || left.every(i => /budget|held/.test(row(R, 'm1', [503, 504, 501].indexOf(i)))); })(), [0, 1, 2].map(i => row(R, 'm1', i)));
    spentAt(R, 0); for (let i = 0; i < 6; i++) { await S.bgTick(); await R.idle(); skew += MIN; } check('…it is', R.saved([501, 503, 504]).length === 3, R.saved([501, 502, 503, 504]));
  });
}
// ============ P — what Claude is told; C — what a night costs ============
async function pc() {
  // the base: 1.79.0, the release before the two savings; and — for as long as that commit can be read or not — this very script with both hooks off
  const off = src => { const cut = [["const burst = o.burst && bstWorth(system, priceOf(model)) ? o.burst : null;", 'const burst = null;'], ["{ batch: plan.batch }", '{}'], ["const half = hplOn(), full", 'const half = false, full']]; for (const [a, b] of cut) { if (src.split(a).length !== 2) return null; src = src.replace(a, b); } return src; };
  const bases = [['1.79.0', gitShow('13438ed')], ['this script with both savings off', off(SRC)]].filter(x => { if (!x[1] && x[0] === '1.79.0') { noHistory(check, '13438ed', 'every request against 1.79.0\'s'); return false; } if (!x[1]) { check('P the two hooks to switch off for the comparison are in the script', false); return false; } return x; });
  /** a request as Claude reads it: the instructions' text, the messages, the format, the model, the room — without the three things that may differ */
  const told = (b, odd) => { const { stream, system, ...rest } = b; if (Array.isArray(system)) { if (system.length !== 1 || Object.keys(system[0]).sort().join() !== 'cache_control,text,type' || JSON.stringify(system[0].cache_control) !== '{"type":"ephemeral","ttl":"1h"}') odd.push('system'); } if (stream !== undefined && stream !== true) odd.push('stream'); return JSON.stringify(M56({ system: sysText(b), ...rest })); }; // (M56: the base's request on the newest models — the name, the level it had said)
  const night = async (src, fx, learnFx, o = {}) => {
    const R = await tab({ src, fx: [...fx, ...learnFx], still: true, anth: { begin: o.begin || 6, end: o.end || 14 }, settings: { learnPerDay: 9, dailyBudget: 90 } }), { S, A } = R; if (o.extra) A.extraIn = o.extra;
    R.list('n1', fx.map(g => g.id)); await turns(R, fx.map(g => g.id)); const list = A.usd, odd = [];
    const L = A.calls.map(c => told(c.body, odd)); const n0 = A.calls.length;
    for (const g of learnFx) { frozen = o.at; skew = 0; await S.bgReadOne({ ...R.g(g.id), src: 'learn', half: true }); }
    for (const b of [...A.batches.values()]) A.finish(b.id); if (A.batches.size) { skew += 5 * MIN; await S.hplTick(); }
    const D = [...A.calls.slice(n0).map(c => told(c.body, odd)), ...[...A.batches.values()].map(b => told(b.params, odd))];
    return { list, learn: A.usd - list, L: L.sort(), D: D.sort(), odd, R, A, spent: R.spent(), saved: R.saved([...fx, ...learnFx].map(g => g.id)).length };
  };
  await part('P', async () => {
    const T0 = realNow(), mk = (id, m) => { const [a, h] = sides(id); return FX.makeGame({ sport: 'nba', id, away: a, home: h, T0: Math.round((T0 + m * MIN) / MIN) * MIN, seed: id, deep: true }); }, list = ids.map(i => mk(i, 180)), learn = [507, 508].map(i => mk(i, 185)); frozen = T0; skew = 0; const here = await night(SRC, list, learn, { at: T0 });
    for (const [name, src] of bases) { frozen = T0; skew = 0; const was = await night(src, list, learn, { at: T0 });
      check(`P a list's games: every request to Claude is ${name}'s, byte for byte — but for the instructions' cache mark and "stream"`, here.L.length === 12 && was.L.length === 12 && JSON.stringify(here.L) === JSON.stringify(was.L) && !here.odd.length, { here: here.L.length, was: was.L.length, odd: here.odd, first: here.L.findIndex((x, i) => x !== was.L[i]) });
      check(`P learning mode's games: the same, the reading's now inside a batch — ${name}'s to the byte, its picks step too`, here.D.length === 4 && here.A.batches.size === 2 && JSON.stringify(here.D) === JSON.stringify(was.D), { here: here.D.length, was: was.D.length, batches: here.A.batches.size }); }
    check('P …the briefings are whole ones (a made-up season behind each side)', here.L.some(x => x.length > 60000), Math.max(...here.L.map(x => x.length)));
  });
  await part('C', async () => {
    const T0 = realNow(), mk = (id, m) => { const [a, h] = sides(id); return FX.makeGame({ sport: 'nba', id, away: a, home: h, T0: Math.round((T0 + m * MIN) / MIN) * MIN, seed: id }); }, list = ids.map(i => mk(i, 180)), learn = [507, 508, 509, 510].map(i => mk(i, 110));
    const cost = async src => { frozen = T0; skew = 0; return night(src, list, learn, { at: T0, extra: 80000, begin: 60, end: 90 }); }, a = await cost(bases[0][1]), b = await cost(SRC), f = x => +x.toFixed(3);
    check('C a made-up night — a list of 6 and 4 learning games, 80,000 more tokens of briefing each: the list pays for its instructions about once (4 prices or more less), learning mode about half', b.saved === 10 && a.saved === 10 && a.list - b.list > 0.15 && b.learn < a.learn * 0.62, { before: [f(a.list), f(a.learn)], now: [f(b.list), f(b.learn)], saves: f(a.list + a.learn - b.list - b.learn) });
    check('C …and the panel counts what Anthropic bills, on both', near(a.spent, a.A.usd, 1e-6) && near(b.spent, b.A.usd, 1e-6), [a.spent, a.A.usd, b.spent, b.A.usd].map(f));
  });
  // …and a night where a list you make and the games starting with yours meet games whose half-price reading is out: 501–503 learning mode's,
  // then 501, 502 and 504 on a list, 506 on screen (503 starts with it) — their answers there already (not looked at yet), or not yet
  await part('C met', async () => {
    const meet = async (src, there) => { noon(); const T0 = Math.round((Date.now() + 110 * MIN) / MIN) * MIN, fx = [501, 502, 503, 504, 506].map(id => { const [a, h] = sides(id); return FX.makeGame({ sport: 'nba', id, away: a, home: h, T0, seed: id }); });
      const R = await tab({ src, fx, settings: { together: true, deep: false, learnPerDay: 3, dailyBudget: 90 }, anth: { begin: 2, end: 6 } }), { S, A } = R; A.extraIn = 80000; for (const id of [501, 502, 503]) await S.bgReadOne({ ...R.g(id), src: 'learn', half: true });
      if (there) for (const b of [...A.batches.values()]) A.finish(b.id); skew += 3 * MIN; Object.assign(S.cur, { key: 'nba:506', gameId: 506, sport: 'nba', watch: { id: 506, sport: 'nba' }, game: null, preds: { pre: null, live: null, half: null, live2: null }, data: null, phase: 'idle', step: '' }); await S.run(false); await sleep(20); await S.bgFind();
      R.list('c2', [501, 502, 504]); for (let i = 0; i < 6; i++) { await S.bgTick(); await R.idle(); skew += 20000; } for (const b of [...A.batches.values()]) if (b.st !== 'ended') A.finish(b.id, b.st === 'canceling' ? 'canceled' : 'succeeded'); if (S.hplTick) for (let i = 0; i < 8; i++) { skew += MIN; await S.hplTick(); await R.idle(); }
      return { usd: +A.usd.toFixed(3), straight: A.reads().length, cancels: A.cancels.length, saved: R.saved([501, 502, 503, 504, 506]).length, ok: near(R.spent(), A.usd) }; };
    const was = await meet(bases[0][1], true), a = await meet(SRC, true), b = await meet(SRC, false);
    check('C a night where a list and the games starting with yours meet games out at half price, their answers there: every answer used — 3 of 5 games at half price', a.saved === 5 && was.saved === 5 && a.straight === 2 && !a.cancels && a.usd < was.usd * 0.75 && a.ok, { before: was, now: a });
    check('C …not there yet: the list\'s two are read at once, as before; the other is left to its half price — never dearer than 1.76.0', b.saved === 5 && b.straight === 4 && b.cancels === 2 && b.usd < was.usd && b.ok, b);
  });
}
(async () => { const only = process.argv[2] || ''; if (!only || /1/.test(only)) await s1(); if (!only || /2/.test(only)) await s2(); if (!only || /r/.test(only)) await rev(); if (!only || /p/.test(only)) await pc(); Date.now = realNow; done(); })();
