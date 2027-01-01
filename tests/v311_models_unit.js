// 1.98.0 — the newest models, and the panel keeping them up to date by itself (the owner, Dec 24 2026, asked "Do you approve the switch to the 5.6
// models and the daily automatic check with your key?": "Yes"): what of it a saved line's reading goes by, now that no game is read whole.
//   T — one resolver: ⚙ keeps a kind; its version now and its prices; nothing else in the script names a version.
//   J — every schema sent holds JSON Schema's own words only.
//   B — an answer broken off by the schema's check: paid, never read, asked once more, then once at the version below, within the budget.
//   F — a model that can't be used: it rests for a day, the call goes on at the version below; never for anything else.
//   G — Anthropic's list: one GET a day over every tab, and when none.
//   R — a new version: found, tried on one saved line's reading, used, or left alone.
//   U — ⚙, 🔧 and the notice.  X — the JSON read from the last text block.
// Real is a stand-in (made-up games, GET only), Anthropic a stand-in with its bill and its list (tests/_anth.js). No key, no request.
//   node tests/v311_models_unit.js      (RP_FILE=<another copy of the script>; PART=<regex>)
'use strict';
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script'), { gitShow, noHistory } = require('./_git'), { anth, sysText, userText } = require('./_anth'), { M56, S56, O56, H55, S55, O55, F52 } = require('./_models');
const FX = require('../tools/preview/fixtures');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'); // (1.84.39, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
const hasName = (src, n) => new RegExp(`^ {2}(?:async function ${n}\\(|function ${n}\\(|(?:const|let) (?:[^\\n]*?[ ,])?${n}(?: = |[,;]))`, 'm').test(src); // (the script's own, two spaces in: never a name inside a function)
const realNow = Date.now; let skew = 0, frozen = 0; Date.now = () => (frozen || realNow()) + skew;
const noon = () => { frozen = 0; skew = new Date(realNow()).setHours(12, 0, 0, 0) - realNow(); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), MIN = 60000, HR = 3600000, DAY = 24 * HR;
const until = async (f, ms = 6000) => { const t0 = realNow(); while (realNow() - t0 < ms) { try { if (f()) return true; } catch { /* not yet */ } await sleep(4); } return false; };
const clone = x => JSON.parse(JSON.stringify(x)), near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const tryA = async f => { try { return await f(); } catch (e) { return { threw: String((e && e.message) || e), e }; } };
const ONLY = process.env.PART ? new RegExp(process.env.PART) : null;
const part = async (name, f) => { if (ONLY && !ONLY.test(name)) return; const t = realNow(); noon(); try { await f(); if (process.env.TIMES) console.log(`      (${name}: ${realNow() - t} ms)`); } catch (e) { check(`${name}: ran to its end`, false, String((e && e.stack) || e).slice(0, 400)); } };

const TM = [...FX.TEAMS.nba, ...FX.MORE.nba], sides = i => [TM[(2 * (i - 501)) % TM.length], TM[(2 * (i - 501) + 1) % TM.length]];
const PICK = () => ({ team_picks: [{ market: 'Total Points', pick: 'Over 214.5', confidence: 67, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: a slow night', risk_clear: 70 }], player_props: [] });
const READ = () => ({ summary: 's', winner: { team: 'Home', win_probability: 61, projected_score: '108-114' }, projected_points: { away: 108, home: 114 }, ...PICK(), player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] });
const OFFSUM = () => ({ ...READ(), period_points: [1, 2, 3, 4].map(q => ({ period: `Q${q}`, away: 20, home: 21 })) }); // (its quarters don't add up to its score: a deep reading is checked)
const GRADE = { picks: [{ ref: 'T1', type: 'team', market: 'Total Points', pick: 'Over 214.5', confidence: 67, result: 'win', actual: '222' }], projections: [], misses: [], reads: [], summary: 'Reviewed.', playbook: [] };
const NAMES = ['MODELS', 'MODEL_KIND', 'MODEL_KINDS', 'MOD_KEY', 'modelNow', 'modelOf', 'modelKeep', 'modelName', 'kindOf', 'priceOf', 'effortSaid', 'effortOf', 'modelFault', 'modelRest', 'modSt', 'modelNew', 'modelTrial', 'modelTried', 'modelBad', 'modelLine', 'modelReport', 'modelLook', 'modelListed', 'modelSay', 'modelSayTick', 'MODELS_URL', 'MOD_FIRST', 'byModelLine', 'antCall', 'rvbCall',
  'settings', 'claudeJson', 'usageCost', 'usageSaved', 'inputCostEst', 'PICKS_CHEAP', 'spend', 'spendToday', 'heldElse', 'spendHold', 'diag', 'diagReport', 'netWords', 'netOk', 'net', 'netFlush', 'settingsHtml', 'patchSettings', 'recordHtml', 'saveSettings', 'setNow', 'SET_NEW', 'DEFAULTS', 'SPEND_KINDS', 'keyPrint', 'answerJson', 'modelBroke',
  'cur', 'view', 'wrappedFetch', 'TAB_ID', 'noteShow',
  'HM_ASK_SCHEMA', 'SX_IN_SCHEMA', 'SXQ_SCHEMA', 'SXQ_WSCHEMA']; // (HM_ASK_SCHEMA: 1.81.0's main screen; SX_IN_SCHEMA: 1.84.5's insights; SXQ_…: 1.84.15's questions)
const namesIn = new Map(), namesOf = src => { if (!namesIn.has(src)) namesIn.set(src, [...NAMES.filter(n => hasName(src, n)), 'setBusy(v) { svrBusy = v; }']); return namesIn.get(src); };
/** A tab: o.games ({ id: minutes before the start }), o.anth, o.settings, o.st (a storage shared with another tab), o.src, o.A, o.saver */
async function tab(o = {}) {
  const src = o.src || SRC, st = o.st || {}, T = Date.now();
  if (!st.settings) st.settings = { minConf: 60, learn: true, learnAuto: false, learnPerDay: 4, apiKey: 'sk-ant-first', dailyBudget: 50, auto: true, together: false, deep: false, model: S55, open: true, pinned: true, ...(o.settings || {}) };
  const games = o.fx || Object.entries(o.games || { 501: 180, 502: 180, 503: 180 }).map(([id, m]) => { const [a, h] = sides(+id); return FX.makeGame({ sport: 'nba', id: +id, away: a, home: h, T0: Math.round((T + m * MIN) / MIN) * MIN, seed: +id }); });
  const A = o.A || anth({ begin: 1, end: 3, answer: k => (k === 'read' ? READ() : k === 'review' ? GRADE : PICK()), ...(o.anth || {}) });
  const R = { st, A, games, timers: [], real: [], onSet: null, doc: { hidden: false } };
  const f = url => { const u = new URL(typeof url === 'string' ? url : url.url), p = u.pathname; R.real.push(p); if (!o.still) skew += 100; let b = R.answers ? R.answers(p) : null; b = clone(b || FX.answer(games, p + u.search, {}) || {}); return sleep(1).then(() => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => b })); };
  const own = new Proxy(st, { set: (t, k, v) => { if (R.onSet) R.onSet(k, v); t[k] = v; return true; } });
  R.S = load(namesOf(src), own, { src, doc: R.doc, saver: o.saver ?? true, fetch: f, gm: q => A.gm(q), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } },
    setTimeout: (fn, ms) => { const at = new Error().stack || ''; R.timers.push({ fn, ms }); if (/\bbstHold\b/.test(at)) { const due = Date.now() + ms; return setTimeout(() => { if (Date.now() < due) skew += due - Date.now(); fn(); }, Math.max(1, ms / 100)); } // (a list's games waiting for the first one's answer to begin: the clock moved on with it)
      if (/\bthrottle\b/.test(at)) return setTimeout(fn, Math.min(ms, 3)); if (/\b(?:sleepFor|hplPost|squeezed)\b/.test(at)) return setTimeout(fn, Math.min(ms / 100, 60)); return ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)); }, setInterval: (fn, ms) => { R.timers.push({ fn, ms, every: true }); return 0; } });
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); R.real.length = 0;
  R.g = id => { const x = games.find(g => g.id === id); return { key: `nba:${id}`, sport: 'nba', id, label: `${x.a.key} @ ${x.h.key}`, start: x.T0 }; };
  R.notes = () => Object.values(R.S.diag.items).map(x => `${x.kind}: ${x.detail || ''}`); R.m = () => st.models || {};
  R.idle = () => until(() => !R.S.BGQ.run && !R.S.BGQ.lr.size && !R.S.BGQ.fin);
  R.ask = () => tryA(async () => { const tr = R.S.modelTrial('sv'), r = await R.S.claudeJson('You are a sharp test.', 'BRIEF', { type: 'object' }, 'hint', 1500, null, { what: 'saved lines', kind: 'sv', effort: 'medium', ...(tr ? { pin: { id: tr.id } } : {}) }); if (tr) R.S.modelTried({ pred: {}, model: r.model }, r.truncated ? [r.model] : []); return r; }); // (as svrRead asks: tests/v311_solo_read_unit.js has the whole of it)
  R.json = (o2 = {}, sys = 'You are a sharp test.') => tryA(() => R.S.claudeJson(sys, 'user', { type: 'object' }, 'hint', 1500, null, { what: 'home', ...o2 }));
  R.cost = () => A.calls.map(c => c.body.model);
  R.look = async (ids = null) => { if (ids) A.models = ids.map(x => (typeof x === 'string' ? { id: x, type: 'model', display_name: 'Made up <b>name</b>', created_at: '2027-01-01T00:00:00Z' } : x)); return R.S.modelLook(); };
  return R;
}
const LIST = [S56, S55, O56, O55, H55, F52]; // (Anthropic's list with nothing newer)
const refuse = (id, status, message, type) => m => (m === id ? { status, message, type } : null);
const NF = id => refuse(id, 404, `model: ${id}`, 'not_found_error');

(async () => {
  // ============ T — one resolver ============
  await part('T', async () => {
    const R = await tab(), { S } = R, u = { input_tokens: 1000, output_tokens: 100 };
    check('T ⚙ keeps a kind (the id every version of the script knows); a call goes to its newest version', S.modelNow('sonnet') === S56 && S.modelNow('opus') === O56 && S.modelNow('haiku') === H55 && S.modelNow('fable') === F52 && S.settings.model === S55 && S.modelNow() === S56, ['sonnet', 'opus', 'haiku', 'fable'].map(k => S.modelNow(k)));
    check('T the new versions cost what the ones before did ($2 / $10, $4 / $20; a cache read $0.10, $0.20), and those stay known', [[S56, 2, 10, 0.1], [O56, 4, 20, 0.2], [S55, 2, 10, 0.1], [O55, 4, 20, 0.2], [H55, 0.1, 0.5, 0.01], [F52, 8, 40, 0.2]].every(([id, i, o, c]) => S.MODELS[id] && S.MODELS[id].inUsd === i && S.MODELS[id].outUsd === o && S.MODELS[id].crUsd === c));
    check('T PICKS_CHEAP stands for the kind; usageCost and claudeJson make a version of it themselves', !S.MODELS[S.PICKS_CHEAP] && S.kindOf(S.PICKS_CHEAP) === 'haiku' && near(S.usageCost(u, S.PICKS_CHEAP), S.usageCost(u, H55)) && near(S.usageCost(u, H55), (1000 * 0.1 + 100 * 0.5) / 1e6), S.PICKS_CHEAP);
    const r = await R.json({ model: S.PICKS_CHEAP, kind: 'home' }, 'Another release\'s own prompt'); check('T …a call as the next release makes it: { model: PICKS_CHEAP, what, kind } → Haiku, its request as ever (no effort said)', r.model === H55 && R.A.calls[0].body.model === H55 && !('effort' in R.A.calls[0].body.output_config), R.A.calls[0] && R.A.calls[0].body.output_config);
    for (const [m, want] of [['claude-opus-5-5', O56], [O56, O56], [S56, S56], ['claude-haiku-5-5', H55], [F52, F52], ['', S56], [null, S56], ['claude-sonnet-4-1', S56], ['nonsense', S56]]) { S.settings.model = m; check(`T settings.model ${JSON.stringify(m)} → ${want}`, S.modelNow() === want, S.modelNow()); }
    S.settings.model = S55;
    // the script names a version in its table and in the kinds' own rows, nowhere else (a comment may)
    const code = SRC.replace(/\/\*[\s\S]*?\*\//g, x => x.replace(/[^\n]/g, ' ')), at = [...code.matchAll(/^.*claude-(?:sonnet|opus|haiku|fable)-\d.*$/gm)].map(x => x[0].trim()).filter(l => /claude-(?:sonnet|opus|haiku|fable)-\d/.test(l.replace(/\s\/\/ .*$/, '').replace(/^\/\/.*$/, '')));
    const okLine = l => /^'claude-[a-z]+-\d+-\d+': \{ .*inUsd/.test(l) || /^(sonnet|haiku|opus|fable): \{ id: 'claude-/.test(l) || /^const DEFAULTS = |model: 'claude-sonnet-5-5'/.test(l); check('T no second place in the script names a version', at.length >= 10 && at.every(okLine), at.filter(l => !okLine(l)).map(l => l.slice(0, 140)));
  });

  // ============ Q — every request ============

  // ============ J — the schemas ============
  await part('J', async () => {
    const { S } = await tab(), WORDS = new Set(['type', 'properties', 'items', 'required', 'additionalProperties', 'enum', 'const', 'description', 'anyOf', 'allOf', '$ref', '$defs', 'definitions', 'format', 'pattern', 'minItems', 'default', 'title']), TYPES = new Set(['object', 'array', 'string', 'integer', 'number', 'boolean', 'null']), bad = []; let n = 0;
    const walk = (x, at) => { if (!x || typeof x !== 'object' || Array.isArray(x)) { bad.push(`${at}: not a schema`); return; } n++;
      for (const [k, v] of Object.entries(x)) { if (!WORDS.has(k)) bad.push(`${at}.${k}`); if (k === 'type') for (const t of [].concat(v)) if (!TYPES.has(t)) bad.push(`${at}.type ${t}`); if (['properties', '$defs', 'definitions'].includes(k)) for (const [p, y] of Object.entries(v)) walk(y, `${at}.${p}`); if (k === 'items' || (k === 'additionalProperties' && v !== false)) walk(v, `${at}[]`); if (['anyOf', 'allOf'].includes(k)) v.forEach((y, i) => walk(y, `${at}|${i}`)); }
      if (x.type === 'object') { if (x.additionalProperties !== false) bad.push(`${at}: additionalProperties`); for (const r of x.required || []) if (!(x.properties || {})[r]) bad.push(`${at}: required ${r}`); } };
    const names = [...SRC.matchAll(/^ {2}const (\w+_SCHEMA) = /gm)].map(m => m[1]); check('J every schema of the script is walked here', names.length >= 3 && names.every(x => S[x]), names.filter(x => !S[x])); for (const x of names) if (S[x]) walk(S[x], x);
    check(`J every schema sent — ${names.join(', ')}, ${n} parts of them — holds JSON Schema's own words only (a "nullable" would be refused)`, !bad.length && n > 15, [n, bad.slice(0, 8)]);
  });

  // ============ B — broken off by the schema's check ============
  const STOP = 'schema_enforcement_failed', off = n => (k, b, i) => (i < n ? STOP : null);
  await part('B', async () => {
    const one = async (n, o = {}, x = {}) => { const R = await tab({ anth: { stop: off(n) }, ...o }); const r = await R.json(x); return { R, r, ms: R.cost(), eq: near(R.S.spend() - (o.sp || 0), R.A.usd) }; };
    const a = await one(1), b = await one(2), c = await one(9); check('B once: paid, not read, asked once more at the same version', a.r.json && a.r.json.winner && a.ms.join() === [S56, S56].join() && a.eq && near(a.r.cost, a.R.A.usd), [a.ms, a.R.S.spend(), a.R.A.usd]);
    check('B twice: then once at the version below — its answer, its price', b.r.json && b.r.model === S55 && b.ms.join() === [S56, S56, S55].join() && b.eq, b.ms); check('B three times: the call fails in plain words, all three paid for and no fourth', c.r.threw && /kept breaking off before it was whole/.test(c.r.threw) && c.ms.length === 3 && c.eq && near(c.r.e.cost, c.R.A.usd), [c.r.threw, c.ms, c.eq]);
    check('B …and the version that broke off twice in a row rests for a day, as one that can\'t be used — said once, in plain words', (c.R.m().rest[S56] || {}).why === 'schema' && near(c.R.m().rest[S56].until - c.R.m().rest[S56].at, DAY) && c.R.S.modelNow() === S55 && c.R.m().say.length === 1 && c.R.m().say[0].t === 'Sonnet 5.6 kept breaking its answers off — using Sonnet 5.5', c.R.m());
    const d = await one(9, { settings: { dailyBudget: 0.13 }, sp: 0 }); check('B only while today\'s budget takes one more like it', d.r.threw && /past today's budget/.test(d.r.threw) && d.ms.length === 1 && d.R.S.spend() <= 0.13, [d.r.threw, d.ms, d.R.S.spend()]);
    const e = await one(2, { settings: { model: H55 } }); check('B a kind with no version below: two asks in all, then the plain failure — no rest', !!e.r.threw && e.r.e.schema === true && e.ms.join() === [H55, H55].join() && !Object.keys(e.R.m().rest || {}).length && !!(await one(1, { settings: { model: H55 } })).r.json, [e.r.threw, e.ms]);
  });

  // ============ F — a model that can't be used ============
  await part('F', async () => {
    const RET = 'In order to access this model, your organization or workspace must have data retention enabled.';
    for (const [nm, f, why] of [['not offered (404)', NF(O56), 'gone'], ['no data retention (400)', refuse(O56, 400, RET, 'invalid_request_error'), 'retention'], ['not allowed for the key (403)', refuse(O56, 403, `Your API key does not have access to model ${O56}`, 'permission_error'), 'denied'], ['refused by name (400)', refuse(O56, 400, `${O56} is not available on this account`, 'invalid_request_error'), 'refused']]) {
      const R = await tab({ settings: { model: O55 }, anth: { refuse: f } }), r = await R.ask(), m = R.m(); check(`F ${nm}: the same reading goes on at once at the version below — nothing paid for the refusal, saved with the version that made it`, !r.threw && r.model === O55 && R.cost('read').join() === [O56, O55].join() && near(R.S.spend(), R.A.usd), [r.threw, r.model, R.cost()]);
      check('F …the version rests for a day (another tab goes straight below too), said once in plain words', m.rest && m.rest[O56] && m.rest[O56].why === why && near(m.rest[O56].until - m.rest[O56].at, DAY) && m.say.length === 1 && new RegExp(why === 'retention' ? '^Opus 5\\.6 needs 30-day data retention on your Anthropic account — using Opus 5\\.5$' : '^Opus 5\\.6 .+ — using Opus 5\\.5$').test(m.say[0].t), m);
      const T2 = await tab({ st: R.st, A: R.A }), n = R.A.calls.length; await T2.ask(); const mid = R.A.calls.slice(n).map(c => c.body.model); skew += DAY + MIN; R.A.refuse = null; await T2.ask(); check('F …and is asked for again a day later', mid.join() === O55 && T2.S.modelNow() === O56 && R.A.calls.pop().body.model === O56 && (R.m().say || []).length === 1, [mid, R.cost()]);
    }
    for (const [nm, f, n] of [['a rate limit (429)', { status: 429, message: `Number of requests to ${S56} has exceeded your rate limit` }, 1], ['Anthropic\'s own trouble (500)', { status: 500, message: 'Internal server error' }, 1], ['overloaded (529)', { status: 529, message: 'Overloaded' }, 1], ['a bad key (401)', { status: 401, message: 'invalid x-api-key' }, 1], ['no credit (400)', { status: 400, message: 'Your credit balance is too low to access the Anthropic API.' }, 1], ['a key not allowed (403, no model named)', { status: 403, message: 'Your account does not have access.' }, 1], ['the network', { network: true }, 1], ['a request too long (400)', { status: 400, message: 'prompt is too long: 1200000 tokens > 1000000 maximum' }, 1]]) {
      const R = await tab(); R.A.fail = Array(n).fill(f); const r = await R.json(); check(`F never for ${nm}: the call fails as ever, nothing rests`, !!r.threw && R.cost().every(m => m === S56) && !Object.keys(R.m().rest || {}).length && R.S.modelNow() === S56, [r.threw, R.cost(), R.m().rest]);
    }
    const E = await tab(); E.A.fail = [{ status: 400, message: 'output_config.effort: high is not supported by this model' }, { status: 400, message: 'output_config.format: schema not accepted' }]; const re = await E.json(); check('F a refused effort or format on a version the script knows is dropped as before (the part named, nothing else), never the model\'s', !re.threw && E.cost().join() === [S56, S56, S56].join() && !E.A.calls[1].body.output_config.effort && !!E.A.calls[1].body.output_config.format && !E.A.calls[2].body.output_config && !Object.keys(E.m().rest || {}).length, E.A.calls.map(c => c.body.output_config && Object.keys(c.body.output_config)));
    const N = await tab({ settings: { model: F52 }, anth: { refuse: NF(F52) } }), rn = await N.ask(); check('F none of its kind left: the error in plain words, never another kind', !!rn.threw && /Fable 5\.2 isn't offered to your Anthropic account — choose another model in ⚙/.test(rn.threw) && N.cost().join() === F52, [rn.threw, N.cost()]);
    const K = await tab({ settings: { apiKey2: 'sk-ant-second' }, anth: { refuse: NF(S56) } }); await K.json(); check('F the model\'s failure is not the key\'s: the backup key isn\'t tried for it, no key rests', K.A.calls.every(c => c.key === 'sk-ant-first') && !Object.keys(K.st.keyOff || {}).length, [K.A.calls.map(c => c.key), K.st.keyOff]);
  });

  // ============ K — a first step kept ============

  // ============ L — the record by model ============

  // ============ G — Anthropic's list, once a day ============
  await part('G', async () => {
    const R = await tab(), { S, A } = R, asked = () => A.lists.length; await R.look(LIST); const q = A.lists[0]; check('G one GET of exactly https://api.anthropic.com/v1/models?limit=100, the key in its header as for a batch, nothing sent with it', asked() === 1 && q.url === 'https://api.anthropic.com/v1/models?limit=100' && q.method === 'GET' && q.key === 'sk-ant-first' && !q.data && !A.calls.length, A.lists);
    await R.look(); const T2 = await tab({ st: R.st, A }); await T2.look(); skew += 23 * HR; const T3 = await tab({ st: R.st, A }); await T3.look(); await R.look(); check('G …once a day over two tabs and a reload', asked() === 1, asked()); skew += HR + MIN; await Promise.all([T3.look(), T2.look(), R.look()]); await sleep(20); check('G …and again the next day, once', asked() === 2, asked());
    { const st = {}, A2 = anth({ models: LIST.map(id => ({ id })) }), X = await tab({ st, A: A2 }), Y = await tab({ st, A: A2 }); let y = null; X.onSet = k => { if (k === 'models' && !y) { X.onSet = null; y = Y.S.modelLook(); } }; await X.S.modelLook(); await y; check('G two tabs in the very same moment: one asks', A2.lists.length === 1, A2.lists.length); }
    { const F = await tab({ anth: { models: () => ({ status: 500 }) } }); let at = null; F.onSet = (k, v) => { if (k === 'models' && at == null) at = F.A.lists.length; }; await F.look(); const t0 = F.m().look; check('G the time is written before the request; a failure waits for the next day too', at === 0 && F.A.lists.length === 1 && t0.st === 'failed' && (skew += 20 * HR, await F.look(), F.A.lists.length === 1) && (skew += 5 * HR, await F.look(), F.A.lists.length === 2) && F.S.modelNow() === S56, [at, t0]); }
    const none = async (nm, o, f = () => {}) => { const X = await tab(o); X.A.models = LIST.map(id => ({ id })); await f(X); await X.S.modelLook(); check(`G none ${nm}`, X.A.lists.length === 0 && !X.m().look?.at, X.A.lists.length); };
    await none('without a key', { settings: { apiKey: '' } }); await none('with ⚙\'s box off', { settings: { autoModel: false } }); await none('with the readings of saved lines off', { settings: { svRead: false } }); await none('in a tab not in front', {}, X => { X.doc.hidden = true; }); await none('while a saved line\'s game is being read', {}, X => { X.S.setBusy('nba:501'); }); await none('with a key Anthropic refused', {}, X => { X.st.gradingOffKey = X.S.keyPrint('sk-ant-first'); });
    const W = await tab(), t = W.timers.filter(x => x.ms === W.S.MOD_FIRST); check('G first a few minutes after the page loads, never at once', t.length === 1 && W.S.MOD_FIRST >= 2 * MIN && W.S.MOD_FIRST <= 10 * MIN && !W.A.lists.length, t.length); W.A.models = LIST.map(id => ({ id })); if (t[0]) t[0].fn(); await sleep(20); check('G …then', W.A.lists.length === 1);
    // what is kept of the answer
    const M = await tab(), junk = 'claude-sonnet-5-7<img src=x onerror=alert(1)>'; await M.look([S56, 'claude-haiku-5-5-20270101', { id: 'claude-sonnet-5-7', display_name: 'SECRET NAME', capabilities: { structured_outputs: { supported: true }, effort: { supported: true, high: { supported: true } } }, note: 'x' }, 'claude-sonnet-6-preview', 'claude-sonnet-5-8-20270301', 'claude-sonnet-100', 'claude-mythos-9', 'claude-3-5-sonnet-20241022', junk, { id: 7 }, null, { id: 'claude-sonnet-6', capabilities: { structured_outputs: { supported: false } } }, { id: 'claude-sonnet-6-1', capabilities: { effort: { supported: true, high: { supported: false } } } }, { id: 'claude-sonnet-6-2', capabilities: { effort: { supported: false } } }, { id: 'claude-opus-7' }]);
    check('G of the answer only the ids that count are kept: the four kinds\', no date (but the script\'s own under its date), no preview, none that says it can\'t take what the panel sends', JSON.stringify(M.m().ids) === JSON.stringify([S56, H55, 'claude-sonnet-5-7', 'claude-opus-7']) && !/SECRET|preview|mythos|img/.test(JSON.stringify(M.st.models)), M.m().ids);
    check('G the address is the only one its helper takes beside the batches\'', (await tryA(() => M.S.antCall('GET', 'https://api.anthropic.com/v1/models', 'k'))).threw && (await tryA(() => M.S.antCall('POST', M.S.MODELS_URL, 'k'))).threw && (await tryA(() => M.S.antCall('GET', 'https://api.anthropic.com/v1/models?limit=100&x=1', 'k'))).threw && (await tryA(() => M.S.antCall('GET', M.S.MODELS_URL, ''))).threw && M.A.lists.length === 1, M.A.lists.map(x => x.url));
    check('G the request record: an older tab reads it as the batches\' GET, this one says it', M.S.netOk({ 'GET api.anthropic.com': 1 }) && Object.keys(M.S.net.session).filter(k => /anthropic/.test(k)).join() === 'GET api.anthropic.com' && /once a day its list of models/.test(M.S.netWords({ 'GET api.anthropic.com': 1, 'POST api.anthropic.com': 1 })), M.S.net.session);
  });

  // ============ R — a new version ============
  const NEW = 'claude-sonnet-5-7', L7 = [...LIST, NEW];

  // ============ U — ⚙, 🔧, the notice ============
  await part('R', async () => {
    const R = await tab(), { S, A } = R; await R.look(L7); check('R a newer version of the kind in ⚙ is found, and not used yet; ⚙ says so', S.modelNow() === S56 && S.modelNew(S.modSt(), 'sonnet').id === NEW && !R.m().say.length && /Sonnet 5\.7 is out: tried on one reading first/.test(S.modelLine()), [R.m(), S.modelLine()]);
    await R.json(); check('R …an insight or a question never tries it', R.cost().join() === S56, R.cost()); const a = await R.ask(); check('R a saved line\'s reading does: made by it, and used from the next call on, everywhere', !a.threw && a.model === NEW && S.modelNow() === NEW && !!R.m().pass[NEW] && !R.m().trial[NEW], [a.threw, R.cost(), R.m()]);
    check('R …counted at the last known price of its kind, said once in plain words', near(S.priceOf(NEW).inUsd, 2) && near(S.priceOf(NEW).outUsd, 10) && near(S.spend(), A.usd) && R.m().say.length === 1 && /^Sonnet 5\.7 is out: its first reading went through, so the panel uses it from now on \(price taken as Sonnet 5\.6's, not confirmed\)$/.test(R.m().say[0].t), [S.spend(), A.usd, R.m().say]);
    const T2 = await tab({ st: R.st, A }); check('R …in every tab and after a reload; settings.model still an id an older version knows', T2.S.modelNow() === NEW && R.st.settings.model === S55); T2.S.settings.autoModel = false; T2.S.saveSettings(); check('R ⚙\'s box off: the script\'s own versions again, at once', T2.S.modelNow() === S56 && R.S.modelNow() === S56);
    T2.S.settings.autoModel = true; T2.S.saveSettings(); skew += DAY + MIN; await R.look(LIST); check('R gone from Anthropic\'s list: the newest of its kind that is on it', S.modelNow() === S56, S.modelNow());
    const Q = await tab({ anth: { refuse: refuse(NEW, 400, 'something this version does not take', 'invalid_request_error') } }); await Q.look(L7); const q = await Q.ask(); check('R a trial refused: that reading goes on at the version in use, nothing said on screen, one try counted', !q.threw && q.model === S56 && !(Q.m().say || []).length && Q.m().trial[NEW].n === 1 && /it didn't work once \(didn't take the request\), again tomorrow/.test(Q.S.modelLine()), [q.threw, Q.cost(), Q.S.modelLine()]);
    await Q.ask(); check('R …not tried again the same day', Q.cost().filter(m => m === NEW).length === 1 && Q.S.modelTrial('sv') === null, Q.cost()); for (let i = 0; i < 3; i++) { skew += DAY + MIN; await Q.look(L7); await Q.ask(); } check('R …a day later, three times at most, then left alone until a newer one', Q.cost().filter(m => m === NEW).length === 3 && /it didn't work 3 times .* — left alone until a newer one/.test(Q.S.modelLine()), [Q.cost(), Q.S.modelLine()]);
    const B = await tab({ anth: { stop: (k, b) => (b.model === NEW ? STOP : null) } }); await B.look(L7); const rb = await B.ask(); check('R broken off twice: that reading at the version in use, counted against the trial', !rb.threw && rb.model === S56 && B.cost().join() === [NEW, NEW, S56].join() && B.m().trial[NEW].why === 'schema', [rb.threw, B.cost(), B.m().trial]);
    const C = await tab(); await C.look(L7); C.A.fail = [{ status: 400, message: 'Your credit balance is too low to access the Anthropic API.' }]; const c = await C.ask(); check('R no credit left is not held against it', !!c.threw && C.m().trial[NEW].n === 0 && !Object.keys(C.m().rest || {}).length, [c.threw, C.m()]);
  });

  await part('U', async () => {
    const R = await tab(), { S } = R, H = () => S.settingsHtml(), opts = h => [...(/<select data-set="model">([\s\S]*?)<\/select>/.exec(h) || ['', ''])[1].matchAll(/<option value="([^"]+)"( selected)?[^>]*?(?: title="([^"]*)")?>([^<]*)</g)].map(m => ({ v: m[1], sel: /<option value="[^"]*" selected/.test(m[0]), t: m[3], x: m[4] }));
    const o = opts(H()); check('U ⚙\'s menu offers the four kinds at their newest, with their prices — the ids kept are ones an older version knows', o.map(x => x.v).join() === [S55, H55, O55, F52].join() && /^Sonnet 5\.6 — newest Sonnet \(recommended\) · \$2 in \/ \$10 out$/.test(o[0].t) && /^Sonnet 5\.6.*\$2\/\$10$/.test(o[0].x) && /^Opus 5\.6.*\$4\/\$20$/.test(o[2].x) && /^Haiku 5\.5/.test(o[1].x) && /^Fable 5\.2/.test(o[3].x) && o.every(x => x.x.length <= 40), o);
    check('U …one line under it, one box, on by default', /data-models>[^<]*list of models not looked at yet — once a day\.</.test(H()) && /<input type="checkbox" data-set="autoModel" checked> Use newer Claude models as they come out/.test(H()) && S.DEFAULTS.autoModel === true && S.SET_NEW.includes('autoModel'));
    await R.look(LIST); check('U …when it last looked and what it found', /Anthropic's list of models looked at today \d+:\d\d [AP]M: nothing newer\.$/.test(S.modelLine()), S.modelLine());
    R.st.models.pass[NEW] = Date.now(); R.st.models.ids.push(NEW); const p = opts(H()); check('U a price not confirmed is said: in the menu (~) and in the line', /^Sonnet 5\.7.*~\$2\/\$10$/.test(p[0].x) && /Sonnet 5\.7: price taken as Sonnet 5\.6's, not confirmed · /.test(S.modelLine()), [p[0], S.modelLine()]);
    const rep = S.diagReport().split('\n').filter(l => /^Claude models:/.test(l)); S.modelRest(O56, 'retention'); const rep2 = S.diagReport().split('\n').filter(l => /^Claude models:/.test(l)); check('U 🔧: one line — the kind and the version in use, the last look, what passed, what rests and why; no key, no list', rep.length === 1 && /sonnet → claude-sonnet-5-7 · insights: claude-haiku-5-5/.test(rep[0]) && /the list looked at 0(\.\d)? h ago \(ok\)/.test(rep[0]) && /claude-sonnet-5-7 passed/.test(rep[0]) && /claude-opus-5-6 rests until .* \(retention\)/.test(rep2[0]) && !/sk-ant|fable/.test(rep2[0]), [rep, rep2]);
    const old = S.modelLine.length; void old; R.st.settings = { ...R.st.settings, model: O55 }; const O = await tab({ st: R.st }); check('U a resting version is said in ⚙ until it is tried again', /Opus 5\.6 needs 30-day data retention on your Anthropic account — using Opus 5\.5 until /.test(O.S.modelLine()), O.S.modelLine());
    const X = await tab(); X.S.modelSay('a', 'First <b>line</b>'); X.S.modelSay('a', 'First again'); X.S.modelSay('b', 'Second'); check('U a line for the screen is said once', X.m().say.map(x => x.t).join('|') === 'First <b>line</b>|Second', X.m().say); X.doc.body = { appendChild() {} }; X.doc.hidden = true; X.S.modelSayTick(); const n1 = X.m().say.length; X.doc.hidden = false; X.S.modelSayTick(); check('U …by the tab in front', n1 === 2 && X.m().say.length === 1, [n1, X.m().say.length]);
    const junk = await tab({ st: { models: 'not an object', settings: { apiKey: 'k', model: S55, minConf: 60 } } }); check('U a spoiled record is no harm', junk.S.modelNow() === S56 && typeof junk.S.modelLine() === 'string' && junk.S.modelReport().startsWith('Claude models'));
  });
  // ============ X — the review of the models ============
  const tr = (R, id) => Object.values(R.m().trial || {}).find(t => t && t.id === id) || {}, rs = (R, id) => (R.m().rest || {})[id] || {};
  await part('X blocks', async () => {
    const T = t => ({ type: 'text', text: t }), J = x => JSON.stringify(x), one = READ(), two = { ...READ(), summary: 'the last one' };
    const F = [['one block: as ever', () => [T(J(two))]], ['words, then the JSON', () => [T('Here is the reading:\n'), T(J(two))]], ['the JSON twice: the last one', () => [T(J(one)), T(J(two))]], ['an empty last block', () => [T(J(two)), T('\n ')]], ['words with a brace in them, then the JSON', () => [T('In {short}: '), T(J(two))]], ['the JSON in two pieces: joined, as ever', () => [T(J(two).slice(0, 90)), T(J(two).slice(90))]], ['the JSON, then a number by itself', () => [T(J(two)), T('7')]], ['thinking and words after it', () => [{ type: 'thinking', thinking: '{"a":1}' }, T(J(two)), T('Good luck!')]], ['the JSON in a fence, after the JSON', () => [T(J(one)), T('```json\n' + J(two) + '\n```')]]];
    for (const [nm, f] of F) { const R = await tab({ anth: { content: f } }), r = await R.json(); check(`X8 ${nm} — a call`, !!r.json && r.json.summary === 'the last one' && R.A.calls.length === 1, [r.threw, r.json && r.json.summary]); }
    { const R = await tab({ anth: { content: (k, b, t) => [T('no JSON'), T('at all')] } }), r = await R.json(); check('X8 no JSON anywhere: none, as ever', !r.threw && r.json === null); }
  });
  Date.now = realNow; done();
})();

