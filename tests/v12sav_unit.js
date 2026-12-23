// The two savings (the owner, Dec 23 2026, asked "Do you approve both savings?": "Yes"):
//   S1 — a games list pays for its long instructions once: of several games read at once the first goes marked and streamed, the others
//        wait until its answer has begun, then read what it kept — and a list too short to earn it back sends them plain.
//   S2 — learning mode's own readings go through Anthropic's batch at half price: sent, waited for, finished; let go when the game is
//        opened, taken by a list or too late; never paid twice by choice, never past the day's budget.
//   P  — what Claude is told: every request of a list of 6 and of a learning day against the base's, byte for byte.
//   C  — what a made-up night costs, before and after.
// Real is a stand-in (made-up games, GET only), Anthropic a stand-in with its cache's own rule and its bill (tests/_anth.js).
//   node tests/v12sav_unit.js      (RP_FILE=<another copy of the script>: its checks fail on the base — 2f25913)
'use strict';
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script'), { gitShow, noHistory } = require('./_git'), { anth, sse, marked, sysText, userText, billOf } = require('./_anth');
const FX = require('../tools/preview/fixtures');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const hasName = (src, n) => new RegExp(`\\b(?:const|let|function|async function) (?:[\\w$]+ = [^;\\n]*, )*${n.replace('$', '\\$')}\\b`).test(src) || new RegExp(`[,\\s]${n} = `).test(src);
const realNow = Date.now; let skew = 0, frozen = 0; Date.now = () => (frozen || realNow()) + skew;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 6000) => { const t0 = realNow(); while (realNow() - t0 < ms) { try { if (f()) return true; } catch { /* not yet */ } await sleep(4); } return false; };
const clone = x => JSON.parse(JSON.stringify(x)), MIN = 60000, SON = 'claude-sonnet-5-5', HAI = 'claude-haiku-5-5';
const tryA = async f => { try { return await f(); } catch (e) { return { threw: String((e && e.message) || e), e }; } };
/** each part on its own: one that crashes on another copy of the script is a failed check, never the file's stop */
const ONLY = process.env.PART ? new RegExp(process.env.PART) : null, T0 = realNow();
const part = async (name, f) => { if (ONLY && !ONLY.test(name)) return; const t = realNow(); try { await f(); if (process.env.TIMES) console.log(`      (${name}: ${realNow() - t} ms)`); } catch (e) { check(`${name}: ran to its end`, false, String((e && e.stack) || e).slice(0, 400)); } };

const ids = [501, 502, 503, 504, 505, 506], TM = [...FX.TEAMS.nba, ...FX.MORE.nba];
const sides = i => [TM[(2 * (i - 501)) % TM.length], TM[(2 * (i - 501) + 1) % TM.length]];
const PICK = t => ({ team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }], player_props: [] });
const READ = (a = 'Away', h = 'Home') => ({ summary: 's', winner: { team: h, win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 }, ...PICK(), player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] });
const NAMES = ['BGQ', 'cur', 'view', 'bgTick', 'bgReadOne', 'bgNextLearn', 'bgGate', 'bgMay', 'multiMay', 'multiPut', 'multiGet', 'multiGames', 'multiProgress', 'multiStop', 'multiResume', 'bgHereClaude', 'multiTake', 'wrappedFetch', 'claudeJson', 'spend', 'heldElse', 'TAB_ID', 'bgReadAll', 'loadPreds', 'diag',
  'settings', 'mpState', 'mpSee', 'multiPar', 'run', 'bgLearnNow', 'learnModeHtml', 'settingsHtml', 'diagReport', 'netWords', 'netOk', 'READING_SYSTEM', 'READING_SCHEMA', 'READING_HINT', 'r1Kept', 'keyPrint', 'usageCost', 'spendToday', 'gameHeld', 'fgMark', 'bgRunOf', 'bgHere', 'storeFam', 'readingSteps',
  '~bstHeard', 'bstLead', 'bstRest', 'bstNeed', 'bstBegun', 'bstWorth', 'multiMore', 'BST_WAIT', 'BST_TXT', 'ccState', 'hplTick', 'hplLook', 'hplMem', 'hplGet', 'hplAll', 'hplPut', 'hplHeld', 'hplLetGo', 'hplOn', 'hplAway', 'hplReport', 'HPL_FAR', 'HPL_NEAR', 'HPL_USE', 'HPL_MAX', 'HPL_HB', 'hplWaitTxt'];
const namesIn = new Map(), namesOf = src => { if (!namesIn.has(src)) namesIn.set(src, NAMES.filter(n => hasName(src, n.replace('~', '')))); return namesIn.get(src); };
/** A tab: o.games ({ id: minutes before the start }), o.anth (the stand-in's options), o.settings, o.st (a storage shared with another tab), o.src */
async function tab(o = {}) {
  const src = o.src || SRC, st = o.st || {}, T = o.T0 || Date.now();
  if (!st.settings) st.settings = { minConf: 60, learn: true, learnAuto: true, learnPerDay: 4, apiKey: 'sk-ant-first', dailyBudget: 50, auto: true, together: false, deep: true, model: SON, open: true, pinned: true, ...(o.settings || {}) };
  const games = o.fx || Object.entries(o.games || Object.fromEntries(ids.map(i => [i, 180]))).map(([id, m]) => { const [a, h] = sides(+id); return FX.makeGame({ sport: 'nba', id: +id, away: a, home: h, T0: Math.round((T + m * MIN) / MIN) * MIN, seed: +id, ...(o.deepFx ? { deep: true } : {}) }); });
  const A = o.A || anth({ answer: (k, b) => (k === 'read' ? READ() : PICK()), ...(o.anth || {}) });
  const R = { st, A, games, fetched: [], methods: new Set(), waits: [], patch: {} };
  const f = (url, init = {}) => { const u = new URL(url), p = u.pathname; if (!o.still) skew += 200; R.fetched.push(p + u.search); R.methods.add(init.method || 'GET'); let b = FX.answer(games, p + u.search, {}); b = clone(b || {});
    const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p); if (m && R.patch[m[1]] && b.game) Object.assign(b.game, R.patch[m[1]]);
    return sleep(1).then(() => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => b })); };
  const timers = (fn, ms) => { const at = new Error().stack || ''; if (/\bbstHold\b/.test(at)) { R.waits.push(ms); const due = Date.now() + ms; return setTimeout(() => { if (Date.now() < due) skew += due - Date.now(); fn(); }, R.holdMs ?? Math.max(1, ms / 100)); } // (S1's wait: 45 s → 450 ms, the clock moved on with it)
    if (/\bthrottle\b/.test(at)) return setTimeout(fn, 1); if (/\bsleepFor\b|\bhplPost\b/.test(at)) { R.slept = (R.slept || []).concat(ms); return setTimeout(fn, Math.min(ms / 100, 60)); } return ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)); };
  R.S = load(namesOf(src), st, { src, saver: true, fetch: f, gm: A.gm, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: timers });
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  R.fetched.length = 0; R.methods.clear();
  R.g = id => { const x = games.find(g => g.id === id); return { key: `nba:${id}`, sport: 'nba', id, label: `${x.a.key} @ ${x.h.key}`, start: x.T0 }; };
  R.list = (id, L) => R.S.multiPut({ id, made: Date.now(), games: L.map(R.g) });
  R.saved = L => L.filter(id => !!st[`pred:nba:${id}`]);
  R.spent = () => R.S.spend(); R.kinds = () => Object.values(R.S.diag.items).map(x => x.kind);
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
    const R = await tab({ anth: { begin: 40, end: 90 } }), { S, A } = R; R.list('m1', ids); let seen = null;
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await sleep(25);
    seen = { sent: A.reads().length, rows: S.multiGames(S.multiGet('m1')).map(g => g.step).filter(x => /^Waiting for another game's answer to begin/.test(x || '')).length, runs: S.BGQ.lr.size };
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
    const R = await tab({ anth: { progress: false, begin: 40, end: 1500 } }), { S, A } = R; R.holdMs = 120; R.list('m5', [501, 502, 503]);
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
    const R = await tab({ anth: { begin: 40, end: 60 } }), { S, A } = R; A.fail.push({ status: 529, only: 'read', message: 'Overloaded', ms: 30 }); R.list('m6', [501, 502, 503, 504]);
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
    const R = await tab({ anth: { begin: 400, end: 420 } }), { S, A } = R; R.list('m7', [501, 502, 503, 504]);
    const t = S.bgTick(); await until(() => A.reads().length >= 1); await until(() => [...S.BGQ.lr.values()].filter(r => r.step === S.BST_TXT).length === 3); const first = [...S.BGQ.lr.values()].find(r => r.step !== S.BST_TXT);
    const s = S.multiGet('m7'); s.games = s.games.filter(g => `nba:${g.id}` !== first.key); S.multiPut(s); for (const r of S.BGQ.lr.values()) if (r === first) { r.why = 'stopped'; r.ctl.abort(); }
    const go = await until(() => A.reads().length === 4, 300); check('S1 the first\'s game taken out of the list while they wait: it stops, the others go at once (plain)', go && A.reads()[0].aborted && A.reads().slice(1).every(c => !marked(c.body)), A.reads().map(c => [!!c.aborted, marked(c.body)])); await t; await R.idle();
    check('…and are read', R.saved(s.games.map(g => g.id)).length === 3);
  });
  await part('S1 Stop while they wait', async () => {
    const R = await tab({ anth: { begin: 500, end: 520 } }), { S, A } = R; R.list('m8', [501, 502, 503, 504]);
    const t = S.bgTick(); await until(() => [...S.BGQ.lr.values()].filter(r => r.step === S.BST_TXT).length === 3); const t0 = realNow(); S.multiStop('m8'); await t; const B = S.bgReadAll();
    check('S1 Stop: every game stops at once, the waiting ones too — nothing more sent, no lead left behind', realNow() - t0 < 300 && A.reads().length === 1 && [501, 502, 503, 504].every(i => B[`nba:${i}`].st === 'skipped' && B[`nba:${i}`].why === 'stopped') && S.bstLead.size === 0, { calls: A.reads().length, B: Object.values(B).map(x => x.why) });
    const est = A.reads()[0].body; check('…only the call that was out is counted (its input, as any call cut off)', R.spent() > 0.03 && near(R.spent(), JSON.stringify(est).length / 3.5 * 2 / 1e6, 1e-4), R.spent()); check('…every hold given back', near(S.heldElse(null), 0));
    A.begin = 10; A.end = 30; S.multiResume('m8'); skew += 60000; await turns(R, [501, 502, 503, 504]); check('…Resume: the four are read, one write', R.saved([501, 502, 503, 504]).length === 4 && writes(A) <= 2, { saved: R.saved([501, 502, 503, 504]).length, w: writes(A) });
  });
  await part('S1 when a game goes', async () => {
    const R = await tab({ anth: { begin: 300, end: 320 } }), { S, A } = R; const a = ask(R, { more: 3 }); await until(() => A.reads().length === 1);
    const late = ask(R, { until: Date.now() - 1 }); const g1 = await until(() => A.reads().length === 2, 100); check('S1 a game at its last moment to be read (8 minutes before its start) never waits: it goes at once, plain', g1 && !marked(A.reads()[1].body) && !late.w.said.length);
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
    check('S1 the answer\'s format refused (400): asked again as plain JSON, as before', !!r.json && A.reads().length === 2 && !A.reads()[1].body.output_config && S.bstLead.size === 0);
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
    const R = await L(), { S, A } = R; await R.send(); check('S2 a game out at half price is still your list\'s to read, and the games starting with yours\' — never learning mode\'s again', S.multiMay('nba', 501) && S.bgMay('nba', 501) && !S.bgMay('nba', 501, true)); R.list('l2', [501, 502, 503]);
    skew += 20000; await S.bgTick(); await R.idle(); check('…the list reads it straight, the batch stopped', A.cancels.length === 1 && R.saved([501, 502, 503]).length === 3 && R.st['pred:nba:501'].auto === 'pick', { c: A.cancels.length, s: R.saved([501, 502, 503]) }); A.finish(R.b(0).id, 'canceled'); await R.tick(5); check('…the batch, once ended, is forgotten; the panel\'s spend is Anthropic\'s bill', !R.e() && near(R.spent(), A.usd));
  });
  await part('S2 too late', async () => {
    const R = await L(), { S, A } = R; await R.send(); const st = R.g(501).start; let looked = 0; while (R.e() && R.e().st === 'out') { const n = A.gets; await R.tick(1); if (A.gets > n) looked = (st - Date.now()) / MIN; }
    const left = (st - Date.now()) / MIN; check('S2 not back 5 minutes before the start: looked at once more just before, then let go — never asked again, straight or not', left < 5 && left > 3.5 && looked > 5 && looked <= 6.6 && A.cancels.length === 1 && A.calls.length === 0 && A.posts === 1, { left, looked, gets: A.gets }); check('…🔧 says so', /was not back in time/.test(R.notes()));
    check('…the game skipped for learning mode, its place in the day\'s count kept (never another sent in its stead)', R.mark().st === 'skipped' && R.mark().why === 'batch' && !S.bgMay('nba', 501, true) && D(R).t === 1 && D(R).n === 0, { m: R.mark(), d: D(R) });
  });
  await part('S2 failures', async () => {
    const R = await L(), { S, A } = R; await R.send(); A.finish(R.b(0).id, 'expired'); await R.tick(5); check('S2 a batch that expired: it cost nothing, said once in 🔧, the game not asked again', R.spent() === 0 && !R.e() && near(S.heldElse(null), 0) && /came to nothing/.test(R.notes()) && /expired/.test(R.notes()) && R.mark().why === 'batch' && A.calls.length === 0, R.notes().slice(0, 200)); check('…the next game goes at half price as before', S.hplOn() === true);
    await R.send(502); A.finish(R.b(1).id, 'errored'); await R.tick(5); check('…one Anthropic couldn\'t process: nothing either — and learning mode reads straight for a day', R.spent() === 0 && !S.hplOn() && A.calls.length === 0); skew += 25 * 60 * MIN; check('…a day', S.hplOn());
    const W = await L(); await W.send(); W.A.finish(W.b(0).id, 'succeeded', { nothing: 1 }); await W.tick(5); check('…an answer that is no reading: paid (half), noted, never asked again', near(W.spent(), W.A.usd) && W.spent() > 0 && W.mark().st === 'failed' && !W.S.bgMay('nba', 501, true) && W.A.calls.length === 0 && /unreadable/.test(W.notes()), W.notes().slice(0, 160));
    const V = await L(); await V.send(); V.A.finish(V.b(0).id, 'succeeded', READ(), { stop_reason: 'max_tokens' }); await V.tick(5); check('…one that ran out of room: the same', V.mark().st === 'failed' && V.A.calls.length === 0 && V.saved([501]).length === 0);
  });
  await part('S2 on its way out', async () => {
    const F = f => ({ batchFail: f }), go = async (f, o = {}) => { const R = await L(o); let n = 0; R.A.batchFail = (m, sub, key) => (m === 'POST' && !sub ? f(++n, key) : null); await R.send(); R.n = n; return R; };
    const a = await go(() => ({ status: 400, message: 'requests.0.params: not supported' })); check('S2 a request Anthropic won\'t take as a batch (400: nothing made): read straight now, and for a day', a.A.reads().length === 1 && a.saved([501]).length === 1 && !a.S.hplOn() && !a.e() && a.S.hplMem.size === 0, { reads: a.A.reads().length, n: a.n });
    const b = await go((n, k) => (k === 'sk-ant-first' ? { status: 400, message: 'Your credit balance is too low' } : null), { settings: { apiKey2: 'sk-ant-second' } }); check('…the first key out of credit: the batch goes with the other — and is looked at with that one', b.A.posts === 1 && b.b(0).key === 'sk-ant-second' && b.e().kp === b.S.keyPrint('sk-ant-second'), b.n); b.A.finish(b.b(0).id); await b.tick(5); check('…and its reading saved', b.saved([501]).length === 1);
    const c = await go(n => (n < 3 ? { status: 429, message: 'rate' } : null)); check('…a rate limit: waited out (5 s, 20 s), sent once', c.A.posts === 1 && c.n === 3 && JSON.stringify(c.slept) === '[5000,20000]' && c.e().st === 'out', [c.n, c.slept]);
    const d = await go(() => ({ status: 529, message: 'Overloaded' })); check('…busy three times: as a reading Claude failed — never straight', d.n === 3 && d.A.calls.length === 0 && d.mark().st === 'failed' && !d.e() && d.spent() === 0 && !!d.st.bgBackoff, d.mark());
    const e = await go(() => ({ timeout: true, made: true })); check('…no answer whether it was made: never sent again, never straight; about what it usually costs is counted, and said', e.n === 1 && e.A.calls.length === 0 && e.spent() > 0.05 && e.spent() < 0.3 && !e.e() && !e.S.bgMay('nba', 501, true) && /no answer whether it was taken/.test(e.notes()), e.spent());
    const g = await go(() => ({ network: true })); check('…no connection: nothing sent, nothing counted, never straight', g.A.calls.length === 0 && g.spent() === 0 && g.mark().st === 'failed' && !g.e());
    const h = await go(() => ({ status: 401, message: 'invalid x-api-key' })); check('…the key refused: as a refused key always is', h.A.calls.length === 0 && h.st.gradingOffKey && !h.e(), h.mark());
    const R = await L(), { S, A } = R; A.postMs = 60; const p = R.send(); await until(() => A.posts === 1); S.hplLetGo('nba:501', 'opened'); S.BGQ.run.why = 'opened'; S.BGQ.run.ctl.abort(); const t0 = realNow(); await p; const quick = realNow() - t0; await until(() => A.cancels.length === 1); check('…the game opened while it is being sent: the reader is free at once, the batch stopped the moment it is made', quick < 40 && A.cancels.length === 1 && R.e().st === 'off' && A.calls.length === 0, { quick, c: A.cancels.length });
  });
  await part('S2 looks that fail', async () => {
    const R = await L(), { A } = R; await R.send(); let n = 0; const how = [{ status: 429 }, { network: true }, { timeout: true }, { status: 500 }]; A.batchFail = m => (m === 'GET' && n < how.length ? how[n++] : null); for (let i = 0; i < 4; i++) await R.tick(5); check('S2 a look that meets a rate limit, no connection, a slow or a failing Anthropic: the batch is kept, looked at again 4 minutes on', n === 4 && R.e().st === 'out' && !R.notes().includes('nothing'), n); A.finish(R.b(0).id); await R.tick(5); check('…and its answer used', R.saved([501]).length === 1);
  });
  await part('S2 a reload, another tab', async () => {
    const R = await L(), { S, A } = R; await R.send(); const T = R.games, B = await tab({ st: R.st, fx: T, A }); await R.tick(1); await B.S.hplTick(); check('S2 another tab leaves a game whose tab is alive alone', R.e().st === 'out' && R.e().by === S.TAB_ID && A.cancels.length === 0); skew += 5 * MIN; await B.S.hplTick(); check('…never asks about it', A.gets === 0);
    skew += 2 * MIN; await B.S.hplTick(); await sleep(5); check('…its tab silent for 6 minutes (closed, a crash): let go, stopped — nothing gathered again, nothing asked again', R.e().st === 'off' && A.cancels.length === 1 && B.fetched.length === 0 && A.calls.length === 0 && R.mark().why === 'batch', R.e()); const usd = A.finish(R.b(0).id); skew += 2 * MIN; await B.S.hplTick(); check('…what it cost counted by the tab that is left', near(B.spent(), usd) && !R.e()); await R.tick(1); check('…the first tab, back: nothing twice', near(B.spent(), usd) && A.calls.length === 0 && R.saved([501]).length === 0);
    const Q = await L(); await Q.send(); Q.S.hplAway(); const N = await tab({ st: Q.st, fx: Q.games, A: Q.A }); await N.S.hplTick(); check('…a reload says so as the page goes: the new page lets it go at its first look', Q.e().st === 'off' && Q.A.cancels.length === 1);
    const K = await L(); await K.send(); skew += 14 * 60 * MIN; const usd2 = K.A.finish(K.b(0).id); const M = await tab({ st: K.st, fx: K.games, A: K.A }); await M.S.hplTick(); skew += 2 * MIN; await M.S.hplTick(); check('…the browser closed for the night: the next morning\'s page counts what it cost', near(M.spent(), usd2) && !K.e() && M.saved([501]).length === 0);
    const X = await L(); await X.send(); X.S.hplMem.delete('nba:501'); X.S.hplPut({ ...X.e(), st: 'post', b: null }); await X.tick(6); check('…a tab closed as it was being sent: about what one costs counted, the game never sent again', near(X.spent(), X.st.spendBy && Object.values(X.st.spendBy)[0].learn) && X.spent() > 0.05 && !X.e() && !X.S.bgMay('nba', 501, true), X.spent());
  });
  await part('S2 keys and switches', async () => {
    const R = await L(), { S, A } = R; await R.send(); R.st.settings.apiKey = S.settings.apiKey = 'sk-ant-new'; const typ = R.e().typ; await R.tick(5); check('S2 its key taken out of ⚙: nobody can ask any more — counted at about what one costs, said once', near(R.spent(), typ) && !R.e() && /no longer in ⚙/.test(R.notes()) && A.calls.length === 0, R.spent());
    const Q = await L(); await Q.send(); Q.st.settings.learnAuto = Q.S.settings.learnAuto = false; await Q.tick(1); check('…learning mode switched off: let go', Q.e().st === 'off' && Q.A.cancels.length === 1); Q.A.finish(Q.b(0).id, 'canceled'); await Q.tick(5); check('…stopped before it was answered: nothing paid, nothing left', !Q.e() && Q.spent() === 0);
    const W = await L(); await W.send(); W.st.settings.saver = W.S.settings.saver = false; W.A.finish(W.b(0).id); await W.tick(5); check('…the saver switched off: it is paid for, so it is finished', W.saved([501]).length === 1);
    const H = await L(); await H.send(); H.st.gamesHeld = 1; H.S.fgMark('nba:501', 1); await H.tick(1); check('…read by the panel in any tab (its mark): let go', H.e().st === 'off');
  });
  await part('S2 the budget', async () => {
    const day = new Date().toLocaleDateString('en-CA'), R = await L({ settings: { dailyBudget: 0.3 } }), { S } = R; await R.send(); const est = R.e().est;
    check('S2 what is out counts as spent in every gate: with $' + est.toFixed(2) + ' out, learning mode\'s half of a $0.30 day is taken', est > 0.15 && S.bgGate('learn', { sign: false }) === 'budget' && S.bgGate('pick', { sign: false }) === '', est); check('…it never passes for "another reading with Claude now" (nothing waits minutes for it)', S.bgGate('learn', { sign: false, held: false }) === 'budget');
    const Q = await L({ settings: { dailyBudget: +(2 * est - 0.004).toFixed(4) } }); Q.st.spend = { [day]: +(est - 0.003).toFixed(4) }; await Q.send(); check('…one that could go past the day\'s budget isn\'t sent — nor asked at the whole price', Q.A.posts === 0 && Q.A.calls.length === 0 && Q.mark().why === 'batch' && !Q.e(), { posts: Q.A.posts, calls: Q.A.calls.length, m: Q.mark() });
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
// ============ P — what Claude is told; C — what a night costs ============
async function pc() {
  // the base: 1.76.0 as it stood before the two savings; and — for as long as that commit can be read or not — this very script with both hooks off
  const off = src => { const cut = [["const burst = o.burst && bstWorth(system, MODELS[model]) ? o.burst : null;", 'const burst = null;'], ["{ batch: plan.batch }", '{}'], ["const half = hplOn(), full", 'const half = false, full']]; for (const [a, b] of cut) { if (src.split(a).length !== 2) return null; src = src.replace(a, b); } return src; };
  const bases = [['1.76.0', gitShow('2f25913')], ['this script with both savings off', off(SRC)]].filter(x => { if (!x[1] && x[0] === '1.76.0') { noHistory(check, '2f25913', 'every request against 1.76.0\'s'); return false; } if (!x[1]) { check('P the two hooks to switch off for the comparison are in the script', false); return false; } return x; });
  /** a request as Claude reads it: the instructions' text, the messages, the format, the model, the room — without the three things that may differ */
  const told = (b, odd) => { const { stream, system, ...rest } = b; if (Array.isArray(system)) { if (system.length !== 1 || Object.keys(system[0]).sort().join() !== 'cache_control,text,type' || JSON.stringify(system[0].cache_control) !== '{"type":"ephemeral","ttl":"1h"}') odd.push('system'); } if (stream !== undefined && stream !== true) odd.push('stream'); return JSON.stringify({ system: sysText(b), ...rest }); };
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
}
(async () => { const only = process.argv[2] || ''; if (!only || /1/.test(only)) await s1(); if (!only || /2/.test(only)) await s2(); if (!only || /p/.test(only)) await pc(); Date.now = realNow; done(); })();
