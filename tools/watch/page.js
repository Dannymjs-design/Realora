// tools/watch/page.js — one page of the real script in headless Chrome, for the watch harnesses (gameslist.js, games.js): Tampermonkey's
// GM_* calls stood in for, Claude answered by the stand-in, "Real" answered from the snapshots (serve.js), everything else stopped here.
//
// Nothing leaves this machine:
//   - the page itself (www.realapp.com/<code>) is a stub this file writes: the game's title, and Real's app's first read of the game's feed
//     (so the panel hears a read and finds the game), then its /livefeed read every 45 s, as Real's signed-in page does;
//   - web.realapp.com: GETs answered from the snapshots; a request that is not a GET is answered 405 and listed (tab.real); OPTIONS 204;
//   - every other page request (fonts, images, Real's own hosts) is aborted and listed (tab.aborted);
//   - GM_xmlhttpRequest: api.anthropic.com/v1/messages → the stand-in Claude; /v1/messages/batches (the saver's reviews) → a batch kept here
//     (made, "ended" once its answer is in, its results as Anthropic's JSONL); anything else — the outside clocks (api-web.nhle.com,
//     site.api.espn.com, cdn.nba.com, sdataprod.ncaa.com), Kalshi, Edge — fails as offline and is counted by host (tab.offHosts).
'use strict';
const { pagePath, titleDate } = require('./serve.js');
const ROOT = 'document.getElementById("real-predictor")?.shadowRoot';
/**
 * The page's stand-ins, run before the script (evaluateOnNewDocument).
 *   off     ms the page's clock runs behind the real one (0: the real clock)
 *   store   the Tampermonkey storage to start from
 *   usage   'fixed' (20000 in / 5000 out a call — gameslist.js's) or 'len' (the request's length / 4 in, 4000 out: a spend like the real one)
 */
function initJs({ off = 0, store, version, usage = 'fixed', latency = 400 }) {
  return `(() => {
    ${off ? `const RD = Date, OFF = ${off}; class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() - OFF); else super(...a); } static now() { return RD.now() - OFF; } } D.UTC = RD.UTC; D.parse = RD.parse; window.Date = D;` : ''}
    try { Object.defineProperty(document, 'hidden', { get: () => false }); Object.defineProperty(document, 'visibilityState', { get: () => 'visible' }); document.hasFocus = () => true; } catch (e) {}
    try { Object.defineProperty(navigator, 'clipboard', { get: () => ({ writeText: t => { try { window.__clip(String(t)); } catch (e) {} return Promise.resolve(); } }) }); } catch (e) {}
    window.__store = ${JSON.stringify(store)};
    const put = (k, v) => { try { window.__gmSet(k, v === undefined ? null : JSON.stringify(v)); } catch (e) {} };
    window.GM_getValue = (k, d) => (k in window.__store ? JSON.parse(JSON.stringify(window.__store[k])) : d);
    window.GM_setValue = (k, v) => { window.__store[k] = JSON.parse(JSON.stringify(v)); put(k, v); };
    window.GM_deleteValue = k => { delete window.__store[k]; try { window.__gmDel(k); } catch (e) {} };
    window.GM_listValues = () => Object.keys(window.__store); window.unsafeWindow = window; window.GM_setClipboard = t => { try { window.__clip(String(t)); } catch (e) {} }; window.GM_notification = o => { try { window.__note(JSON.stringify(o && typeof o === 'object' ? { title: o.title, text: o.text } : { text: String(o) })); } catch (e) {} };
    window.GM_info = { script: { version: '${version}' } };
    const usageOf = (sys, msg) => (${JSON.stringify(usage)} === 'len' ? { input_tokens: Math.round((sys.length + msg.length) / 4), output_tokens: 4000 } : { input_tokens: 20000, output_tokens: 5000 });
    const flat = body => ({ sys: String(Array.isArray(body.system) ? body.system.map(x => x.text || '').join(' ') : body.system || ''), msg: (body.messages || []).map(m => typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(' ')).join(' ') });
    window.GM_xmlhttpRequest = o => {
      const url = String(o.url || '');
      if (/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/messages\\/batches/.test(url)) { // (the saver's reviews: a batch kept by the harness)
        let ab = false; const sub = url.replace(/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/messages\\/batches/, '');
        let body = null; try { body = o.data ? JSON.parse(o.data) : null; } catch (e) {}
        const req = body && body.requests && body.requests[0], f = req ? flat(req.params || {}) : null;
        window.__batch(String(o.method || 'GET'), sub, req ? JSON.stringify({ cid: req.custom_id, sys: f.sys, msg: f.msg, model: (req.params || {}).model, usage: usageOf(f.sys, f.msg) }) : '').then(r => setTimeout(() => { if (!ab) o.onload({ status: r.status, responseText: r.text }); }, 50));
        return { abort() { ab = true; o.onabort && o.onabort(); } };
      }
      if (!/^https:\\/\\/api\\.anthropic\\.com\\//.test(url)) { try { window.__offHost(url); } catch (e) {} setTimeout(() => o.onerror && o.onerror({ status: 0, error: 'offline in harness' }), 50); return { abort() {} }; }
      let body = {}; try { body = JSON.parse(o.data); } catch (e) {}
      const { sys, msg } = flat(body);
      let ab = false;
      window.__claudeAns(sys, msg).then(txt => setTimeout(() => { if (!ab) o.onload({ status: 200, responseText: JSON.stringify({ id: 'msg_standin', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', usage: usageOf(sys, msg), content: [{ type: 'text', text: txt }] }) }); }, ${latency}));
      return { abort() { ab = true; o.onabort && o.onabort(); } };
    };
  })();`;
}
/** The stub of Real's game page: the title Real gives it, the app's first read of the game's feed, its /livefeed read every 45 s. */
function stubHtml(title, sport, id) {
  const esc = s => String(s).replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));
  return `<!doctype html><html><head><title>${esc(title)}</title></head><body style="background:#000;color:#ddd"><h1>game</h1><script>const appFetch=window.fetch; const H={'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}; setTimeout(()=>appFetch('https://web.realapp.com/games/${id}/sport/${sport}/feed?x=1',{headers:H}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:H}),45000);</script></body></html>`;
}
const titleOf = (K, startMs) => `${K.an || K.a || 'Away'} vs ${K.hn || K.h || 'Home'} Predictions, Odds & Preview - ${titleDate(startMs || Date.now())} | Real Sports App`;
/**
 * Wires a page: the exposed functions, the requests, the stand-ins and the script. tab: the harness's record of the page —
 *   { store, off, errs, real, aborted, unknown, gets, claude, notes, offHosts, clip, alerts, dirty } (made here when missing)
 * opts: { serve, si (the stand-in), script, version, screen: { sport, id } (the game on the page), usage, vnow () → the page's clock }
 */
const batches = new Map(); // id → { cid, status, txt, at } (kept in this process: a page reload keeps its batches)
let bN = 0;
async function attach(page, tab, opts) {
  const { serve, si, script, version } = opts, vnow = opts.vnow || (() => Date.now() - (tab.off || 0));
  for (const k of ['errs', 'real', 'claude', 'notes', 'alerts']) tab[k] = tab[k] || [];
  tab.aborted = tab.aborted || new Set(); tab.unknown = tab.unknown || {}; tab.offHosts = tab.offHosts || {}; tab.gets = tab.gets || 0;
  page.on('pageerror', e => tab.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await page.exposeFunction('__gmSet', (k, v) => { tab.store[k] = v == null ? null : JSON.parse(v); tab.dirty = true; });
  await page.exposeFunction('__gmDel', k => { delete tab.store[k]; tab.dirty = true; });
  await page.exposeFunction('__clip', t => { tab.clip = t; });
  await page.exposeFunction('__note', t => { tab.alerts.push(`${new Date(vnow()).toISOString().slice(11, 19)} ${t}`); if (tab.alerts.length > 50) tab.alerts.shift(); });
  await page.exposeFunction('__offHost', u => { let h = '?'; try { h = new URL(u).host; } catch { /* below */ } tab.offHosts[h] = (tab.offHosts[h] || 0) + 1; });
  const claudeOf = (sys, msg) => {
    let a = { what: String(sys).slice(0, 24), g: null, o: null };
    try { a = si.answer(sys, msg, vnow()); } catch (e) { tab.notes.push(`stand-in failed: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
    tab.claude.push(`${a.what}${a.g ? ` ${a.g.sport}:${a.g.id}` : ''} @${new Date(vnow()).toISOString().slice(11, 16)}`);
    if (!a.o) { tab.notes.push(`stand-in had no answer for ${a.what} (${String(sys).slice(0, 40)})`); a.o = a.what === 'picks' ? { team_picks: [], player_props: [] } : { picks: [] };
      if (tab.dir) try { tab.unans = (tab.unans || 0) + 1; if (tab.unans <= 5) require('fs').writeFileSync(require('path').join(tab.dir, `unanswered-${tab.unans}.txt`), `${String(sys).slice(0, 300)}\n\n----- the message (first 6000 characters) -----\n${String(msg).slice(0, 6000)}\n`); } catch { /* no folder */ } }
    return JSON.stringify(a.o);
  };
  await page.exposeFunction('__claudeAns', (sys, msg) => claudeOf(sys, msg));
  await page.exposeFunction('__batch', (method, sub, reqJson) => {
    if (method === 'POST' && !sub) {
      let q = null; try { q = JSON.parse(reqJson); } catch { /* below */ }
      if (!q) return { status: 400, text: JSON.stringify({ error: { message: 'no request' } }) };
      const id = `msgbatch_standin${Date.now().toString(36)}${(++bN).toString(36)}`, txt = claudeOf(q.sys, q.msg);
      batches.set(id, { cid: q.cid, txt, model: q.model, usage: q.usage, at: Date.now() });
      tab.claude.push(`(as a batch: ${id})`);
      return { status: 200, text: JSON.stringify({ id, type: 'message_batch', processing_status: 'in_progress' }) };
    }
    const m = /^\/([A-Za-z0-9_-]+)(\/results)?$/.exec(sub), b = m && batches.get(m[1]);
    if (!b) return { status: 404, text: JSON.stringify({ error: { message: 'batch not found (the harness was restarted)' } }) };
    const ended = Date.now() - b.at > 20000; // (Anthropic answers most inside an hour; the harness after 20 s — the panel looks every 4 minutes)
    if (!m[2]) return { status: 200, text: JSON.stringify({ id: m[1], type: 'message_batch', processing_status: ended ? 'ended' : 'in_progress' }) };
    return { status: 200, text: JSON.stringify({ custom_id: b.cid, result: { type: 'succeeded', message: { id: 'msg_standin', type: 'message', role: 'assistant', model: b.model, stop_reason: 'end_turn', usage: b.usage, content: [{ type: 'text', text: b.txt }] } } }) + '\n' };
  });
  await page.setRequestInterception(true);
  page.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) {
      const sc = opts.screen(), S = serve.gameAt(sc.sport, sc.id, vnow()), G = S && S.G, K = G ? si.keysOf(sc.sport, G, S.feed) : { an: 'Away', hn: 'Home' };
      return r.respond({ contentType: 'text/html', body: stubHtml(titleOf(K, G && Date.parse(G.dateTime)), sc.sport, sc.id) }).catch(() => {});
    }
    if (!u.startsWith('https://web.realapp.com/')) { if (!u.startsWith('data:') && !u.startsWith('blob:')) tab.aborted.add(u.slice(0, 60)); return r.abort().catch(() => {}); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }).catch(() => {});
    const full = u.replace('https://web.realapp.com', '');
    if (r.method() !== 'GET') { tab.real.push(`${new Date(vnow()).toISOString().slice(11, 19)} ${r.method()} ${full}`); return r.respond({ status: 405, headers: cors, body: '{}' }).catch(() => {}); }
    tab.gets++;
    let body = {}; try { body = serve.answerReal(tab, full, vnow()); } catch (e) { tab.notes.push('answer failed ' + full + ': ' + e.message); }
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) }).catch(() => {});
  });
  await page.evaluateOnNewDocument(initJs({ off: tab.off || 0, store: tab.store, version, usage: opts.usage || 'fixed' }));
  await page.evaluateOnNewDocument(script);
}
/* the panel, read and pressed (inside its shadow root — the harnesses open it: attachShadow({ mode: 'open' })) */
const look = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n') : ''; });
const q = (page, sel) => page.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; return !!(r && r.querySelector(s)); }, sel);
const click = (page, sel) => page.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector(s); if (b) { b.click(); return true; } return false; }, sel);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(500); } return false; };
const back = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back|Close)\b/.test((x.innerText || '').trim()) && x.offsetParent); if (b) { b.click(); return true; } return false; });
/** The script as the harness runs it: its shadow root open, so the harness can read the panel. */
const openScript = txt => txt.replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
/** The problem report as the panel copies it (diagReport), worked out in plain Node from a store — no click, so nothing is marked "sent". */
function diagOf(loadFns, scriptTxt, version, store) {
  if (!loadFns) return '(diagReport unavailable: tests/_script.js not found)';
  try { const src = scriptTxt.replace("const VER = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) || '';", `const VER = ${JSON.stringify(version)};`); // (the script's own version: its SLOW MOMENTS are filed under it)
    const S = loadFns(['diagReport'], JSON.parse(JSON.stringify(store)), { src, saver: true }); return S.diagReport(); }
  catch (e) { return 'diagReport failed: ' + e.message; }
}
/** The memory of browsers' process trees: { procs, rss, pss (KB — PSS splits shared pages between their users, so it adds up), cpu (% of a
 *  core over each process's life, added up) } — Linux's ps and /proc; nothing where they are missing. */
function memTree(pids) {
  const out = { procs: 0, rss: 0, pss: 0, cpu: 0 };
  try { const { execSync } = require('child_process'), fs = require('fs');
    const ps = execSync('ps -eo pid,ppid,rss,pcpu', { encoding: 'utf8' }).trim().split('\n').slice(1).map(l => l.trim().split(/\s+/).map(Number)).map(([pid, ppid, rss, cpu]) => ({ pid, ppid, rss, cpu }));
    const keep = new Set(pids.filter(Boolean)); let grew = true; while (grew) { grew = false; for (const p of ps) if (!keep.has(p.pid) && keep.has(p.ppid)) { keep.add(p.pid); grew = true; } }
    for (const p of ps) if (keep.has(p.pid)) { out.procs++; out.rss += p.rss; out.cpu += p.cpu;
      try { const m = /^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${p.pid}/smaps_rollup`, 'utf8')); if (m) out.pss += +m[1]; } catch { /* not Linux */ } }
  } catch { /* no ps */ }
  return out;
}
const memTxt = m => (m.procs ? `${((m.pss || m.rss) / 1048576).toFixed(2)} GB${m.pss ? ' (PSS)' : ' RSS'} in ${m.procs} processes, ${m.cpu.toFixed(0)}% of a core over their lives` : 'not measured');
module.exports = { initJs, attach, stubHtml, titleOf, look, q, click, until, back, sleep, openScript, diagOf, pagePath, memTree, memTxt, ROOT };
