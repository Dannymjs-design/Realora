// Replays a "Real's answers" file (🔧 Save Real's answers, 1.64.2 — a browser signed in to Real kept what Real answered the panel's reads)
// into the panel: the real script in headless Chrome, every read of Real's answered from the file — the copy kept latest at or before the
// replay's clock for that same read — and every Claude call written to a folder for an agent to answer in Claude's place, so no key and no
// credit is used. Nothing leaves this machine: Real is never asked (every request is answered here or aborted), nor Anthropic, Kalshi, Edge
// or an outside clock. See tools/watch/README.md ("A signed-in helper browser").
//
//   node tools/watch/answers.js <answers.jsonl>                    — the games in the file
//   GAME=nhl:2025020512 OUT=<dir> node tools/watch/answers.js <answers.jsonl>
//
// Env: GAME (sport:id), OUT (the folder: s00, s01… a step each, with panel2.txt, preds2.json, diag2.json, shot2.png; req_NN_<step>/ for
// each Claude call), FROM / TO (ISO times: the part of the file to replay; default from the end of the game's first gathering — its answers
// in the 3 minutes from its first — to 5 minutes after its last), STEP (seconds of the file a step, 240), WAIT (real seconds a step, 75), SCRIPT (a copy of real-predictor.user.js — the repository's
// by default), SETTINGS (a JSON object merged into the panel's settings; the replay's own: a stand-in key, the saver on, deep readings off
// — the file holds only what a standard reading gathers), CLAUDE ('bridge', the default: each call waits for OUT/req_NN_<step>/answer.json —
// the reading's or the picks step's JSON object as Claude would answer it; 'none': no key — the panel as the helper browser saw it).
// A request the file has no copy of is answered 404 (counted in OUT/unknown.json): a read the helper's panel never made.
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const FILE = process.argv[2];
if (!FILE || !fs.existsSync(FILE)) { console.error('usage: node tools/watch/answers.js <answers.jsonl>   (GAME=sport:id OUT=<dir> to replay one)'); process.exit(2); }
const E = process.env;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- the file: one answer a line, after a line saying what it is
const lines = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean);
let head = {}; try { head = JSON.parse(lines[0]); } catch { /* checked below */ }
if (head.realPredictorAnswers !== 1) { console.error('not a file of Real\'s answers (its first line should name realPredictorAnswers)'); process.exit(2); }
const rows = []; for (const ln of lines.slice(1)) { try { const x = JSON.parse(ln); if (x && typeof x.p === 'string' && Number.isFinite(+x.t) && (x.z || x.b !== undefined)) rows.push(x); } catch { /* a broken line is skipped */ } }
rows.sort((a, b) => a.t - b.t);
const norm = p => { const [a, q] = String(p).split('?'); if (!q) return a; return `${a}?${q.split('&').filter(Boolean).sort().join('&')}`; };
const byPath = new Map(); for (const r of rows) { const k = norm(r.p); if (!byPath.has(k)) byPath.set(k, []); byPath.get(k).push(r); }
const bodyOf = r => { if (r._j !== undefined) return r._j; try { r._j = r.z ? JSON.parse(zlib.gunzipSync(Buffer.from(r.z, 'base64')).toString('utf8')) : r.b; } catch { r._j = null; } return r._j; };
// the games in the file: every game whose light was kept
const games = new Map();
for (const r of rows) { const m = /^\/games\/(\d+)\/sport\/([a-z]+)\/light$/.exec(r.p); if (!m) continue; const k = `${m[2]}:${m[1]}`; const g = (bodyOf(r) || {}).game || {}; const e = games.get(k) || { k, first: r.t, n: 0 }; Object.assign(e, { last: r.t, n: e.n + 1, a: g.awayTeam?.key || e.a, h: g.homeTeam?.key || e.h, an: g.awayTeam?.name || e.an, hn: g.homeTeam?.name || e.hn, st: g.status, sc: `${g.awayTeamScore ?? '-'}-${g.homeTeamScore ?? '-'}`, start: g.dateTime }); games.set(k, e); }
if (!E.GAME) {
  console.log(`${FILE}: ${rows.length} answers, made by v${head.ver || '?'} on ${head.at || '?'}, from ${new Date(rows[0]?.t || 0).toISOString()} to ${new Date(rows[rows.length - 1]?.t || 0).toISOString()}`);
  for (const g of [...games.values()].sort((a, b) => a.first - b.first)) console.log(`  GAME=${g.k}  ${g.a} @ ${g.h}  starts ${g.start}  · ${g.n} looks, ${new Date(g.first).toISOString().slice(11, 16)}–${new Date(g.last).toISOString().slice(11, 16)} UTC · last ${g.st} ${g.sc}`);
  process.exit(0);
}
const G0 = games.get(E.GAME); if (!G0) { console.error(`no light of ${E.GAME} in the file — run without GAME to list its games`); process.exit(2); }
const [SPORT, GIDs] = E.GAME.split(':'), GID = +GIDs;
const OUT = E.OUT || path.join(process.cwd(), `replay-${SPORT}-${GID}`); fs.mkdirSync(OUT, { recursive: true });
const STEP = (+E.STEP || 240) * 1000, WAIT = (+E.WAIT || 75) * 1000, CLAUDE = E.CLAUDE || 'bridge';
const GATHERED = rows.reduce((m, r) => (r.t >= G0.first && r.t <= G0.first + 180000 ? Math.max(m, r.t) : m), G0.first) + 1000; // (a gathering takes a minute or two: what it read at its end is all there)
const FROM = E.FROM ? Date.parse(E.FROM) : GATHERED, TO = E.TO ? Date.parse(E.TO) : G0.last + 5 * 60000;
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; console.log(l); fs.appendFileSync(path.join(OUT, 'replay.log'), l + '\n'); };
let clock = FROM, STEPN = 's00';
// The game's own state never comes from the future: a read of it kept only later is answered 404 (as if Real had not answered); anything
// else (team pages, past games, standings, players' seasons) is served from its first copy when none is older.
const LIVE_PART = new RegExp(`^/games/${GID}/sport/${SPORT}/`);
// (1.84.53) The log of a player who sat out one of his side's last ten games is asked for with ?limit=40: a file kept before has it without a length, one kept since has that one alone, and its first ten rows are the answer without
const LOG = /^(\/players\/\d+\/sport\/\w+\/seasonfeed)(\?limit=40)?$/;
const answer = (p, first = false) => {
  const k = norm(p), lg = LOG.exec(k); let list = byPath.get(k), cut = false; if (!list && lg) { list = byPath.get(lg[2] ? lg[1] : `${lg[1]}?limit=40`); cut = !lg[2]; } if (!list) return null;
  let best = null; for (const r of list) { if (r.t <= clock) best = r; else break; }
  if (!best && (first || !LIVE_PART.test(k))) best = list[0]; // (first: the page itself names its game from the earliest copy)
  const j = best ? bodyOf(best) : null; return cut && j && Array.isArray(j.playerBoxScores) ? { ...j, playerBoxScores: j.playerBoxScores.slice(0, 10) } : j;
};
const unknown = {};

const script = fs.readFileSync(E.SCRIPT || path.join(__dirname, '..', '..', 'real-predictor.user.js'), 'utf8').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const VER = ((script.match(/^\/\/ @version\s+(\S+)/m) || [])[1]) || 'replay'; // (the panel says the version it is, as in the browser)
const settings = { apiKey: CLAUDE === 'none' ? '' : 'sk-ant-replay-stand-in', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 40, minConf: 60, learn: true, together: false, learnAuto: false, deep: false, saver: true, onStats: false, open: true, ...(CLAUDE === 'none' ? { keepAnswers: true } : {}), ...(E.SETTINGS ? JSON.parse(E.SETTINGS) : {}) }; // (CLAUDE=none: the helper's own panel — no key, Real's answers kept, as it ran)
const store = { settings };

const CHROME0 = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: E.PUPPETEER_EXECUTABLE_PATH || (fs.existsSync(CHROME0) ? CHROME0 : undefined) }); // (1.67.0: a machine without this container's Chromium — GitHub's runner — takes puppeteer's own)
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1000 });
  const errs = [], aborted = []; let reqN = 0, waiting = 0;
  p.on('pageerror', e => errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  // Claude, answered by an agent: the request written out, the answer read back (OUT/req_NN_<step>/answer.json)
  const batches = new Map();
  await p.exposeFunction('__claudeAsk', async (method, url, data) => {
    let body = {}; try { body = JSON.parse(data || '{}'); } catch { /* none */ }
    if (/\/batches/.test(url)) { // a review sent as a batch of one (the saver): made, ended once answered, its answer as Anthropic gives it
      if (method === 'POST') { const rq = (body.requests || [])[0] || {}, id = `msgbatch_replay${batches.size + 1}`; batches.set(id, { cid: rq.custom_id, ans: ask(rq.params || {}, 'review') }); return JSON.stringify({ status: 200, text: JSON.stringify({ id, processing_status: 'in_progress' }) }); }
      const m = /\/batches\/([A-Za-z0-9_-]+)(\/results)?$/.exec(url), bt = m && batches.get(m[1]); if (!bt) return JSON.stringify({ status: 404, text: '{"error":{"message":"no such batch"}}' });
      const done = await Promise.race([bt.ans, sleep(50).then(() => null)]);
      if (!m[2]) return JSON.stringify({ status: 200, text: JSON.stringify({ id: m[1], processing_status: done ? 'ended' : 'in_progress' }) });
      return JSON.stringify({ status: 200, text: JSON.stringify({ custom_id: bt.cid, result: { type: 'succeeded', message: { content: [{ type: 'text', text: done }], usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'end_turn', model: body.model } } }) + '\n' });
    }
    const txt = await ask(body);
    return JSON.stringify({ status: 200, text: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: txt }] }) });
  });
  function ask(body, kind) {
    const sys = Array.isArray(body.system) ? body.system.map(x => x.text || '').join('') : String(body.system || '');
    const user = (body.messages || []).map(m => (Array.isArray(m.content) ? m.content.map(x => x.text || '').join('') : String(m.content || ''))).join('\n---\n');
    const step = kind || (/^You turn a finished/.test(sys) ? 'picks' : /^You review your own/.test(sys) ? 'review' : /^You are a sharp/.test(sys) ? (/# YOUR READING \(to check\)/.test(user) ? 'check' : 'reading') : 'other');
    const d = path.join(OUT, `req_${String(++reqN).padStart(2, '0')}_${step}`); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'system.txt'), sys);
    for (let a = 0, k = 1; a < user.length; a += 80000, k++) fs.writeFileSync(path.join(d, `user_${k}.txt`), user.slice(a, a + 80000));
    const fmt = body.output_config && body.output_config.format;
    fs.writeFileSync(path.join(d, 'schema.json'), JSON.stringify((fmt && fmt.schema) || fmt || null, null, 1));
    fs.writeFileSync(path.join(d, 'meta.json'), JSON.stringify({ step, model: body.model, effort: body.output_config && body.output_config.effort, max_tokens: body.max_tokens, clock: new Date(clock).toISOString(), userChars: user.length }, null, 1));
    log(`Claude (${step}): waiting for ${d}/answer.json`); waiting++;
    return (async () => { const A = path.join(d, 'answer.json'); for (;;) { if (fs.existsSync(A)) { await sleep(1500); try { const t = fs.readFileSync(A, 'utf8'); JSON.parse(t); waiting--; log(`Claude (${step}): answered`); return t; } catch (e) { /* not whole yet */ } } await sleep(3000); } })();
  }
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) {
      const L = answer(`/games/${GID}/sport/${SPORT}/light`, true) || {}, g = L.game || {};
      return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>${(g.awayTeam?.name || G0.an || 'Away')} vs ${(g.homeTeam?.name || G0.hn || 'Home')} Predictions, Odds &amp; Preview | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>replay</h1><script>const appFetch=window.fetch; const H={headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/${SPORT}/feed?x=1',H),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',H),45000);</script></body></html>` });
    }
    if (!u.startsWith('https://web.realapp.com/')) { if (!u.startsWith('data:') && !u.startsWith('blob:')) aborted.push(u.slice(0, 80)); return r.abort(); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    if (r.method() !== 'GET') { aborted.push(`${r.method()} ${u.slice(0, 80)}`); return r.abort(); } // (the panel only ever reads)
    const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0];
    fs.appendFileSync(path.join(OUT, 'requests.log'), `${new Date(clock).toISOString().slice(11, 19)} ${STEPN} GET ${full}\n`); // (how often the panel reads: the replay clock jumps a step at a time, so timers fall due together)
    let body = null;
    if (pth === `/games/${GID}/sport/${SPORT}/feed` && /x=1/.test(full)) body = { game: (answer(`/games/${GID}/sport/${SPORT}/light`, true) || {}).game || null };
    else if (pth === '/livefeed/all/feed') body = {};
    else if (/^\/comments\//.test(pth)) body = { comments: [] }; // (Real's chat is never kept: none, as on a quiet game)
    else body = answer(full);
    if (body == null) { const k = norm(full).replace(/\d{3,}/g, '#'); unknown[k] = (unknown[k] || 0) + 1; return r.respond({ status: 404, contentType: 'application/json', headers: cors, body: '{"message":"not in the answers file"}' }); }
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  // the page's clock is the replay's (pre-game countdowns, "N min ago", the live clocks between reads)
  await p.evaluateOnNewDocument(`(() => { const RD = Date, rn = RD.now.bind(RD); let off = ${FROM} - rn();
    window.__setNow = t => { off = t - rn(); };
    function D(...a) { if (!new.target) return new RD(rn() + off).toString(); return a.length ? new RD(...a) : new RD(rn() + off); }
    D.prototype = RD.prototype; D.now = () => rn() + off; D.parse = RD.parse; D.UTC = RD.UTC; Object.setPrototypeOf(D, RD); window.Date = D; })();`);
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_notification=()=>{}; window.GM_info={script:{version:${JSON.stringify(VER)}}};
    window.GM_xmlhttpRequest=(o)=>{ if(!/^https:\\/\\/api\\.anthropic\\.com\\//.test(o.url||'')){ setTimeout(()=>o.onerror&&o.onerror({status:0,error:'offline in the replay'}),50); return {abort(){}}; }
      let ab=false; window.__claudeAsk(o.method||'POST', o.url, o.data||'').then(s=>{ const x=JSON.parse(s); setTimeout(()=>{ if(!ab) o.onload({status:x.status,responseText:x.text}); },200); }); return {abort(){ab=true; o.onabort&&o.onabort();}}; };`);
  await p.evaluateOnNewDocument(script);
  const panel = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return ''; return [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n'); });
  const clickSel = sel => p.evaluate(sel => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector(sel); if (b) { b.click(); return true; } return false; }, sel);
  const tabList = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('.tabs [data-tab]')].map(x => x.dataset.tab) : []; });
  const back = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bt = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back|Close)\b/.test((x.innerText || '').trim()) && x.offsetParent); if (bt) bt.click(); });
  const dumpAll = async (dir, note) => {
    fs.mkdirSync(dir, { recursive: true }); const views = {};
    for (const t of await tabList()) { await clickSel(`.tabs [data-tab="${t}"]`); await sleep(700); views[`MAIN/${t}`] = await panel(); }
    if (!Object.keys(views).length) views.MAIN = await panel();
    if (await clickSel('[data-act="record"]')) { await sleep(1200); views.RECORD = await panel(); await back(); await sleep(600); }
    if (await clickSel('[data-act="diag"]')) { await sleep(1200); views.DIAG = await panel(); await back(); await sleep(500); }
    await clickSel('.tabs [data-tab="team"]');
    await p.screenshot({ path: path.join(dir, 'shot2.png') });
    const out = await p.evaluate(() => window.__store);
    fs.writeFileSync(path.join(dir, 'preds2.json'), JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => /^pred:/.test(k))), null, 1));
    fs.writeFileSync(path.join(dir, 'diag2.json'), JSON.stringify(out.diag || {}, null, 1));
    const g = (answer(`/games/${GID}/sport/${SPORT}/light`) || {}).game || {};
    const txt = Object.entries(views).map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
    fs.writeFileSync(path.join(dir, 'panel2.txt'), `GAME ${g.status} ${g.periodName || ''} ${g.timeRemainingMinutes ?? ''}:${g.timeRemainingSeconds ?? ''} ${g.awayTeam?.key || G0.a} ${g.awayTeamScore ?? '-'}-${g.homeTeamScore ?? '-'} ${g.homeTeam?.key || G0.h} · replay clock ${new Date(clock).toISOString()} · ${note}\n${txt}`);
    fs.writeFileSync(path.join(OUT, 'unknown.json'), JSON.stringify(unknown, null, 1));
    const odd = txt.match(/.{0,60}(undefined|NaN|\[object Object\]|Infinity).{0,40}/g) || [];
    log(`${path.basename(dir)}: ${g.status} ${g.periodName || ''} ${g.awayTeamScore ?? '-'}-${g.homeTeamScore ?? '-'} · views ${Object.keys(views).length} · Claude calls ${reqN} (${waiting} waiting) · page errors ${errs.length} · odd text ${odd.length}${odd.length ? ' ' + odd.slice(0, 2).join(' ;; ') : ''} · non-GET or outside requests stopped ${aborted.length}`);
  };
  log(`replaying ${E.GAME} (${G0.a} @ ${G0.h}) from ${new Date(FROM).toISOString()} to ${new Date(TO).toISOString()}, ${STEP / 1000}s of the file every ${WAIT / 1000}s, Claude: ${CLAUDE}`);
  await p.goto(`https://www.realapp.com/${`Rp${GID}`.padEnd(8, 'x').slice(0, 16)}`); // (an address like Real's own short codes — 8 to 16 letters and digits: any other is no game's page to the panel)
  for (let i = 0; clock <= TO; i++) {
    STEPN = `s${String(i).padStart(2, '0')}`;
    await p.evaluate(t => window.__setNow && window.__setNow(t), clock).catch(() => {});
    await sleep(WAIT); while (waiting > 0) await sleep(3000); // (an agent answering: the clock waits for it)
    await dumpAll(path.join(OUT, `s${String(i).padStart(2, '0')}`), '');
    if (fs.existsSync(path.join(OUT, 'stop'))) break;
    if (fs.existsSync(path.join(OUT, 'read'))) { fs.unlinkSync(path.join(OUT, 'read')); const ok = await clickSel('[data-act="refresh"]'); log(`Refresh pressed: ${ok}`); }
    clock += STEP;
  }
  fs.writeFileSync(path.join(OUT, 'errors.json'), JSON.stringify({ errs, aborted: aborted.slice(0, 50), unknown }, null, 1));
  fs.writeFileSync(path.join(OUT, 'DONE'), new Date().toISOString());
  await b.close();
})().catch(e => { log('REPLAY CRASH ' + (e && e.stack || e)); process.exit(1); });
