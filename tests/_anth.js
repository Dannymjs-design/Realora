// A stand-in Anthropic for the two savings' tests (v12sav_unit.js): /v1/messages (answers whole or streamed, its prompt cache, its bill)
// and /v1/messages/batches (made, looked at, answered, stopped). Nothing leaves the machine; every figure is made up.
//   const A = anth({ answer: (kind, body) => object, begin: 5, end: 30, progress: true });  load(…, { gm: A.gm })
// The cache is Anthropic's rule: a marked prompt can be read back only once the answer of the call that wrote it has begun — two marked
// calls sent together both write. A.calls: every straight call { kind, key, body (parsed as sent), at, usage, usd }; A.batches: id → { … }.
'use strict';
const PRICE = { 'claude-sonnet-5-6': [2, 10, 0.10], 'claude-opus-5-6': [4, 20, 0.20], 'claude-sonnet-5-5': [2, 10, 0.10], 'claude-haiku-5-5': [0.10, 0.50, 0.01], 'claude-opus-5-5': [4, 20, 0.20], 'claude-fable-5-2': [8, 40, 0.20] }; // $ a million: in, out, cache read (as the script's MODELS)
const tok = s => Math.ceil(String(s || '').length / 3.5);
const sysText = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join('') : String(b.system || '')), marked = b => Array.isArray(b.system) && b.system.some(x => x.cache_control);
const userText = b => { const c = b.messages[0].content; return Array.isArray(c) ? c.map(x => x.text).join('') : c; };
const kindOf = b => (/^You are a sharp/.test(sysText(b)) ? 'read' : /^You review your own/.test(sysText(b)) ? 'review' : 'picks');
const billOf = (u, m, half = 1) => { let [i, o, r] = PRICE[m] || PRICE['claude-sonnet-5-5']; if (m === 'claude-haiku-5-5' && u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens > 100000) { i = 0.5; o = 2.5; r = 0.05; } return half * (u.input_tokens * i + u.output_tokens * o + u.cache_read_input_tokens * r + u.cache_creation_input_tokens * i * 2) / 1e6; };
function sse(text, usage, model, stop = 'end_turn') {
  const ev = (type, d) => `event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`;
  return ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model, content: [], stop_reason: null, usage: { ...usage, output_tokens: 1 } } }) + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
    + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }) + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: stop }, usage: { output_tokens: usage.output_tokens } }) + ev('message_stop', {});
}
function anth(o = {}) {
  const A = { calls: [], batches: new Map(), posts: 0, gets: 0, cancels: [], usd: 0, flight: 0, max: 0, begin: o.begin ?? 5, end: o.end ?? 30, progress: o.progress !== false, out: { read: 9000, picks: 3000, review: 2000 }, fail: [], onCall: null, refuse: o.refuse || null, stop: o.stop || null, models: o.models || null, content: o.content || null, lists: [], cache: new Map() };
  // (v12sav, the models) A.refuse(model, kind, body, how) → { status, message, type }: a request Anthropic turns down for good — not billed (how: 'straight' | 'batch');
  // A.stop(kind, body, n) → a stop_reason of its own ('schema_enforcement_failed': billed, its text cut short), n: the calls of that kind before it;
  // …its error may carry details ({ error_code }) and headers; A.content(kind, body, text) → the answer's blocks, when it is more than the one
  // A.models: its list — [{ id, … }] — or a function → { status, message } | { data }; A.lists: when it was asked for, and by which key
  // A.fail: what the next straight calls answer instead ({ status, message, network, timeout, sse }) — shifted one a call; { only: 'read' } waits for its kind
  const answer = o.answer || (() => ({}));
  const usageOf = (b, key, cached) => {
    const S = tok(sysText(b)) + tok(JSON.stringify((b.output_config || {}).format || '')), U = tok(userText(b)) + (kindOf(b) === 'read' ? A.extraIn || 0 : 0), id = [key, b.model, sysText(b), JSON.stringify(b.output_config || {})].join('|');
    const u = { input_tokens: U + S, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, output_tokens: A.out[kindOf(b)] };
    if (!marked(b) || !cached) return u;
    if (A.noCache) return u; // (a marker it took no notice of)
    const e = A.cache.get(id); u.input_tokens = U;
    if (e && e.begun && Date.now() - e.at < 3600e3) { u.cache_read_input_tokens = S; e.at = Date.now(); } else { u.cache_creation_input_tokens = S; u.cache_creation = { ephemeral_1h_input_tokens: S, ephemeral_5m_input_tokens: 0 }; A.cache.set(id, u._e = { at: Date.now(), begun: false }); }
    return u;
  };
  const say = (q, status, body, headers = '') => q.onload({ status, responseHeaders: headers, responseText: typeof body === 'string' ? body : JSON.stringify(body) });
  function straight(q, key) {
    const b = JSON.parse(q.data), kind = kindOf(b), c = { kind, key, body: b, at: Date.now(), real: process.hrtime.bigint(), begun: false, over: false }; A.calls.push(c); A.flight++; A.max = Math.max(A.max, A.flight);
    let done = false; const end = () => { if (done) return false; done = true; c.over = true; A.flight--; return true; };
    const h = { abort() { if (end()) { c.aborted = true; if (q.onabort) q.onabort(); } } };
    if (A.onCall) A.onCall(c, q);
    const fi = A.fail.findIndex(f => !f.only || f.only === kind), f = fi < 0 ? null : A.fail.splice(fi, 1)[0];
    if (f && !f.sse) { setTimeout(() => { if (!end()) return; c.failed = true; if (f.network) q.onerror({}); else if (f.timeout) q.ontimeout(); else say(q, f.status, { error: { message: f.message || 'error', ...(f.type ? { type: f.type } : {}), ...(f.details ? { details: f.details } : {}) } }, f.headers); }, f.ms ?? 5); return h; }
    const no = A.refuse && A.refuse(b.model, kind, b, 'straight'); if (no) { setTimeout(() => { if (end()) { c.failed = true; say(q, no.status, { type: 'error', error: { type: no.type || 'invalid_request_error', message: no.message, ...(no.details ? { details: no.details } : {}) } }, no.headers); } }, 2); return h; }
    const stop = (A.stop && A.stop(kind, b, A.calls.filter(x => x.kind === kind && !x.failed).length - 1)) || 'end_turn'; c.stop = stop;
    const u = usageOf(b, key, true), e = u._e; delete u._e; c.usage = u;
    if (A.hold && A.hold(c)) return h; // (an answer that never begins)
    setTimeout(() => { if (done) return; c.begun = true; if (e) e.begun = true; if (A.progress && b.stream && q.onprogress) q.onprogress({ status: 200, responseText: sse('', u, b.model).slice(0, 200) }); }, A.begin);
    setTimeout(() => {
      if (!end()) return; const whole = JSON.stringify(answer(kind, b)), text = stop === 'schema_enforcement_failed' ? whole.slice(0, Math.floor(whole.length / 3)) : whole;
      if (f && f.sse) { say(q, 200, f.sse); return; }
      c.usd = billOf(u, b.model); A.usd += c.usd;
      say(q, 200, b.stream ? sse(text, u, b.model, stop) : { stop_reason: stop, usage: u, content: (A.content && A.content(kind, b, text)) || [{ type: 'text', text }] });
    }, A.end);
    return h;
  }
  function batch(q, key) {
    const sub = q.url.slice('https://api.anthropic.com/v1/messages/batches'.length); let m;
    const f = A.batchFail && A.batchFail(q.method, sub, key); if (f) { setTimeout(() => (f.network ? q.onerror({}) : f.timeout ? q.ontimeout() : say(q, f.status, { error: { message: f.message || 'error' } })), 2); if (!f.made) return { abort() {} }; }
    if (q.method === 'POST' && !sub && A.refuse) { const p = JSON.parse(q.data).requests[0].params, no = A.refuse(p.model, kindOf(p), p, 'batch'); if (no) { setTimeout(() => say(q, no.status, { type: 'error', error: { type: no.type || 'invalid_request_error', message: no.message, ...(no.details ? { details: no.details } : {}) } }), 2); return { abort() {} }; } }
    if (q.method === 'POST' && !sub) { A.posts++; const r = JSON.parse(q.data).requests; const id = `msgbatch_${String(A.batches.size + 1).padStart(8, '0')}`; A.batches.set(id, { id, key, cid: r[0].custom_id, params: r[0].params, n: r.length, st: 'in_progress', at: Date.now() }); if (!f) setTimeout(() => say(q, 200, { id, processing_status: 'in_progress' }), A.postMs ?? 2); return { abort() {} }; }
    if ((m = /^\/(\w+)\/cancel$/.exec(sub)) && q.method === 'POST') { const x = A.batches.get(m[1]); A.cancels.push(m[1]); if (x && x.st === 'in_progress') { x.st = 'canceling'; } setTimeout(() => say(q, 200, { id: m[1], processing_status: x.st }), 1); return { abort() {} }; }
    A.gets++;
    if ((m = /^\/(\w+)$/.exec(sub))) { const x = A.batches.get(m[1]); setTimeout(() => (x && x.key === key ? say(q, 200, { id: x.id, processing_status: x.st }) : say(q, 404, { error: { message: 'not found' } })), A.getMs ?? 1); return { abort() {} }; }
    if ((m = /^\/(\w+)\/results$/.exec(sub))) { const x = A.batches.get(m[1]); setTimeout(() => say(q, 200, JSON.stringify({ custom_id: x.cid, result: x.result }) + '\n'), 1); return { abort() {} }; }
    setTimeout(() => say(q, 404, {}), 1); return { abort() {} };
  }
  /** Anthropic is done with a batch: 'succeeded' (o.obj: the answer; o.raw: message fields) or 'errored' (raw.err: whose fault) | 'expired' | 'canceled' */
  A.finish = (id, type = 'succeeded', obj = null, raw = {}) => { const x = A.batches.get(id); x.st = 'ended'; if (type !== 'succeeded') { x.result = { type, ...(type === 'errored' ? { error: { type: 'error', error: { type: raw.err || 'invalid_request_error', message: raw.msg || 'made up', ...(raw.details ? { details: raw.details } : {}) } } } : {}) }; return 0; }
    const u = usageOf(x.params, x.key, false); x.usd = billOf(u, x.params.model, 0.5); A.usd += x.usd; x.result = { type, message: { stop_reason: 'end_turn', usage: u, content: [{ type: 'text', text: JSON.stringify(obj || answer('read', x.params)) }], ...raw } }; return x.usd; };
  A.gm = q => { const key = (q.headers || {})['x-api-key']; if (/^https:\/\/api\.anthropic\.com\/v1\/messages\/batches/.test(q.url)) return batch(q, key); if (q.url === 'https://api.anthropic.com/v1/messages') return straight(q, key);
    if (/^https:\/\/api\.anthropic\.com\//.test(q.url)) { A.lists.push({ url: q.url, method: q.method, key, at: Date.now(), data: q.data ?? null, headers: q.headers }); const m = typeof A.models === 'function' ? A.models() : A.models, a = Array.isArray(m) ? { data: m } : m; setTimeout(() => (!a ? q.onerror({}) : say(q, a.status || 200, a.status ? { type: 'error', error: { type: 'api_error', message: a.message || 'no' } } : { data: a.data, has_more: false })), 2); return { abort() {} }; }
    return undefined; };
  A.reads = () => A.calls.filter(c => c.kind === 'read'); A.picks = () => A.calls.filter(c => c.kind === 'picks');
  return A;
}
module.exports = { anth, sse, marked, sysText, userText, kindOf, billOf, tok, PRICE };
