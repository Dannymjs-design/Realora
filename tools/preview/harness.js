// tools/preview/harness.js — the real script in headless Chromium against the made-up games (fixtures.js) and the stand-in Claude
// (tools/watch/standin.js), for the panel preview (build.js).
//
// Nothing leaves this machine — every request the page makes is answered or stopped here:
//   - www.realapp.com/<code>: a stub page this file writes (a neutral dark backdrop in the shape of a game page, the game's title, and the
//     app's first read of the game's feed — so the panel hears a read and finds the game — then its /livefeed read every 45 s);
//   - web.realapp.com: GETs answered from fixtures.js; OPTIONS 204; anything that is not a GET is answered 405 and listed (realNonGet);
//   - media.realapp.com: a picture asked for by a made-up code is a grey face drawn here (fixtures.js) — any other address there is blocked;
//   - every other request the page makes is aborted and listed (blocked) — the preview's check fails on any;
//   - GM_xmlhttpRequest (Tampermonkey's own request): api.anthropic.com/v1/messages → the stand-in Claude, here in Node; anything else (the
//     outside clocks, Kalshi, Edge, the batches API) fails as offline at once inside the page and is counted by host (offHosts) — it never
//     reaches the network either.
// Tampermonkey's storage is kept here in Node (store), so a page for another phase of the game starts from what the last one left.
'use strict';
const fs = require('fs'), path = require('path');
const { makeStandIn } = require('../watch/standin.js');
const FX = require('./fixtures.js');

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT_FILE = process.env.RP_FILE ? path.resolve(process.env.RP_FILE) : path.join(ROOT, 'real-predictor.user.js'); // (RP_FILE: another copy of the script, as the tests take it)

/** The browser: Playwright's Chromium when it resolves (a cloud container has it), else puppeteer's (the CI's browser tests install
 *  puppeteer) — PUPPETEER_EXECUTABLE_PATH, else a Playwright Chromium under /opt/pw-browsers, else puppeteer's own. Never installs one.
 *  PREVIEW_BROWSER=puppeteer picks puppeteer where both resolve. → { kind, browser }, or throws with what to do. */
async function launch() {
  let pw = null, pp = null;
  if (process.env.PREVIEW_BROWSER !== 'puppeteer') { try { pw = require('playwright'); } catch { /* below */ } }
  if (pw) return { kind: 'playwright', browser: await pw.chromium.launch() };
  try { pp = require('puppeteer'); } catch { /* below */ }
  if (pp) {
    let exe = process.env.PUPPETEER_EXECUTABLE_PATH || null;
    if (!exe) { try { const d = '/opt/pw-browsers'; for (const x of fs.readdirSync(d).filter(n => /^chromium-\d+$/.test(n)).sort().reverse()) { const f = path.join(d, x, 'chrome-linux64', 'chrome'); if (fs.existsSync(f)) { exe = f; break; } } } catch { /* none there */ } }
    try { return { kind: 'puppeteer', browser: await pp.launch({ args: ['--no-sandbox'], ...(exe ? { executablePath: exe } : {}) }) }; }
    catch (e) { throw new Error(`puppeteer resolved but no browser started (${String(e.message).split('\n')[0]}) — set PUPPETEER_EXECUTABLE_PATH to a Chrome you have.`); }
  }
  throw new Error("no browser: neither require('playwright') nor require('puppeteer') resolved. A cloud container has Playwright and its Chromium; elsewhere `npm i --no-save puppeteer` (as the CI's browser tests do), or set PUPPETEER_EXECUTABLE_PATH to a Chrome you have. (Never `playwright install` in a cloud container.)");
}

/**
 * The script as the preview loads it. Only strings the browser tests already replace (CLAUDE.md "Testing"), so the script is never edited:
 *   attachShadow({ mode: 'closed' }) → open (the panel can be read and serialized)
 *   }, 36000);   the live check every 2.5 s (the game's phase changes are seen at once)
 *   const CLOCK_READ_MS = 9000;   the clock read every 2 s
 */
const SPEED = [["attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })"], ['}, 36000);', '}, 2500);'], ['const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 2000;']];
/** (1.84.27) build.js --twice: the panel drawn again in one held moment, and once more with what it remembers of its own drawings emptied (a fresh tab's first draw) → { again, fresh }: each text with a figure in it that came out otherwise, "was -> is" with its row. */
const TWICE = `
  window.__rpTwice = () => {
    const D = Date.now, P = performance.now, at = D(), pt = P.call(performance), RD = Date, R = () => ui.card.getRootNode();
    const grab = () => { const L = []; const w = document.createTreeWalker(R(), 4); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!e || e.closest('style,script') || !n.data.trim()) continue; L.push([n.data.replace(/\\s+/g, ' ').trim(), e]); } return L; };
    const rowOf = e => { const r = e.closest('.lr, .row, .wrow, .pm, tr, .lw, .tile, .sxk, .best') || e; return (r.innerText || r.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 130); };
    const diff = (A, B) => { const o = []; if (A.length === B.length) { A.forEach((x, i) => { if (x[0] !== B[i][0] && /\\d/.test(x[0] + B[i][0])) o.push(x[0].slice(0, 60) + ' -> ' + B[i][0].slice(0, 60) + '   [' + B[i][2] + ']'); }); return o; }
      const c = new Map(); for (const x of A) c.set(x[0], (c.get(x[0]) || 0) + 1); for (const x of B) { const n = c.get(x[0]) || 0; if (n) c.set(x[0], n - 1); else if (/\\d/.test(x[0])) o.push('(new) ' + x[0].slice(0, 70) + '   [' + x[2] + ']'); } for (const [k, n] of c) if (n && /\\d/.test(k)) o.push('(gone) ' + k.slice(0, 70)); return o; };
    const take = () => grab().map(([t, e]) => [t, e, rowOf(e)]);
    try {
      Date.now = () => at; performance.now = () => pt; renderNow0(); const a = take(); renderNow0(); const b = take(), again = diff(a, b); renderNow0(); for (const x of diff(b, take())) again.push('(third) ' + x);
      const MEM = [/*MEM*/], kept = MEM.map(m => [m, [...m]]); let f; for (const m of MEM) m.clear(); try { renderNow0(); f = take(); } finally { for (const [m, L] of kept) { m.clear(); for (const x of L) if (m instanceof Map) m.set(x[0], x[1]); else m.add(x); } } renderNow0(); return { again, fresh: diff(a, f) };
    } finally { Date.now = D; performance.now = P; }
  };`;
/** what the panel remembers of its own drawings, prices and look-ups (never Real's answers, a run under way, a simulation): the copies a fresh tab hasn't got */
const MEMS = ['tnPsMemo', 'tnImMemo', 'tnSiMemo', 'tnmMem', 'poolMemo', 'lrnMemo', 'elMemo', 'ENW_MEMO', 'NHQ_MEMO', 'gridCumMemo', 'gridDrivesMemo', 'sdMemo', 'lvlMemo', 'otZMem', 'lvlTickMemo', 'lvlOtMemo', 'tsLenMemo', 'partTwoMemo', 'noOutMemo', 'noScMemo', 'foulGFMemo', 'oppMem', 'gridMem', 'keyedPlans', 'holdMem', 'glideMem', 'otMem', 'bandMem', 'bandShown', 'hkProjMemo', 'hkLadMemo', 'tmMemo', 'prdHold', 'srMemo', 'lbLast', 'lbDoneMem', 'planMemo', 'tierMem', 'sldMem', 'mdlShown', 'nlFrom', 'sgpPropNow', 'flMemo', 'sxSerMemo', 'sxMdMem', 'sxCrMem', 'sxEkM', 'sxNbM', 'sxNuM', 'sxEnM', 'sxEnMnM', 'hmStM', 'hmMdlM', 'hmMdlNM', 'hmRdM', 'hmTrM', 'hmBoardM', 'hmDupM', 'spMemo', 'ndMem', 'ndMemo', 'multiOtMemo', 'mhMemo', 'mxMkMemo', 'mxHdMemo', 'mxHpMemo', 'mxHcMemo'];
function loadScript(extra = []) {
  let s = fs.readFileSync(SCRIPT_FILE, 'utf8');
  for (const [a, b] of [...SPEED, ...extra]) { if (!s.includes(a)) throw new Error(`the script no longer has the string the preview replaces: ${a} (see tools/preview/README.md)`); s = s.replace(a, b); }
  if (process.env.PV_TWICE) { const a = "  function render() { return slowTime('draw', renderNow); }"; if (!s.includes(a)) throw new Error('--twice: render() is not written as it was'); const on = MEMS.filter(n => new RegExp(`(?:const|let|,) ${n} = new (?:Map|Set)\\(\\)`).test(s)); s = s.replace(a, () => `${a}${TWICE.replace('/*MEM*/', on.join(', '))}\n`); }
  const v = (/^\/\/ @version\s+(\S+)/m.exec(s) || [])[1] || '0';
  return { script: s, version: v };
}

/* the backdrop behind the panel: a neutral dark page in the shape of a game page (no one's name, logo or brand) — shared with build.js's pages */
const BACKDROP_CSS = `html,body{margin:0;height:100%}body{background:#0b0c0f;color:#c9ced8;font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#bd-top{height:56px;border-bottom:1px solid #1d2028;display:flex;align-items:center;gap:18px;padding:0 24px;background:#101217}
#bd-top .bd-logo{width:28px;height:28px;border-radius:8px;background:#232733}#bd-top .bd-nav{width:64px;height:10px;border-radius:5px;background:#232733}
#bd-main{max-width:760px;margin:24px 0 0 48px;padding:0 0 40px}
#bd-main .bd-score{height:120px;border-radius:14px;background:#13151b;border:1px solid #1d2028;display:flex;align-items:center;justify-content:space-around;font-weight:650;font-size:22px;color:#e3e6ec}
#bd-main .bd-tabs{display:flex;gap:10px;margin:18px 0}#bd-main .bd-tabs span{width:72px;height:26px;border-radius:13px;background:#171a21}
#bd-main .bd-post{height:92px;border-radius:12px;background:#13151b;border:1px solid #1a1d24;margin:0 0 12px}
@media (max-width:600px){#bd-main{margin:16px 12px}}`;
const backdropHtml = (away, home) => `<div id="bd-top"><span class="bd-logo"></span><span class="bd-nav"></span><span class="bd-nav"></span><span class="bd-nav"></span></div>
<div id="bd-main"><div class="bd-score"><span>${away}</span><span>vs</span><span>${home}</span></div><div class="bd-tabs"><span></span><span></span><span></span></div><div class="bd-post"></div><div class="bd-post"></div><div class="bd-post"></div><div class="bd-post"></div></div>`;
const esc = s => String(s).replace(/[<&>"]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;' }[c]));
/** (1.81.0) A stand-in for Real's left side bar in its own shape — its ids, its accessibility words, its measures (S.rail: 'dark' | 'light') —, with shapes drawn here: nothing of Real's page is kept. The panel's button is put into it by the script itself. */
const RAIL = { dark: { ink: '#d9d9d9', page: '#000', line: '#151515' }, light: { ink: '#252829', page: '#fff', line: '#F0F4F5' } };
function railHtml(kind, inner) {
  const t = RAIL[kind], SH = { Home: 'M3 11 11 3l8 8v8H3z', Cards: 'M4 3h14v16H4z', Marketplace: 'M3 6h16l-2 13H5z', Groups: 'M11 3a8 8 0 1 0 .1 0z', Messages: 'M3 4h16v12H9l-5 4z', Activity: 'M11 19 3 11V5l4-2 4 3 4-3 4 2v6z', Menu: 'M2 4h18v3H2zM2 9.5h18v3H2zM2 15h18v3H2z', Settings: 'M8 2h6v5h5v7h-5v6H8v-6H3V7h5z', Profile: 'M11 1a10 10 0 1 0 .1 0z' };
  const item = (k, on) => `<div aria-label="${k}" tabindex="0" style="height:44px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none${k === 'Profile' ? ';margin-top:auto' : ''}"><svg width="22" height="22" viewBox="0 0 22 22" fill="${on ? '#0483D7' : t.ink}"><path d="${SH[k]}"/></svg></div>`, group = L => `<div style="margin-bottom:14px">${L.map(k => item(k, k === 'Home')).join('')}</div>`;
  return `<style>html,body{background:${t.page}!important}</style><div id="realweb"><div style="display:flex;justify-content:center;height:100vh;width:100%;background:${t.page}"><div id="bd-rail" style="position:relative;z-index:40;box-sizing:border-box;width:56px;flex:none;display:flex;flex-direction:column;padding:12px 6px 8px;border:solid ${t.line};border-width:0 1px"><div style="height:44px;margin-bottom:6px;display:flex;align-items:center;justify-content:center;flex:none"><svg width="22" height="22" viewBox="0 0 22 22" fill="${t.ink}"><path d="M2 3h18l-7 16-3-7z"/></svg></div>${group(['Home', 'Cards', 'Marketplace'])}${group(['Groups', 'Messages', 'Activity'])}${group(['Menu', 'Settings'])}${item('Profile')}</div><div id="realmain" style="width:1140px;overflow:hidden">${inner}</div></div></div>`;
}
/** The stub of a game page: the title Real gives one, the backdrop, the app's first read of the game's feed, its /livefeed read every 45 s. */
function stubHtml(fx, noSign, rail) {
  const title = `${fx.a.city} ${fx.a.name} vs ${fx.h.city} ${fx.h.name} Predictions, Odds & Preview - ${new Date(fx.T0).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' })} | Real Sports App`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${BACKDROP_CSS}</style></head><body>${rail ? railHtml(rail, backdropHtml(esc(fx.a.key), esc(fx.h.key))) : backdropHtml(esc(fx.a.key), esc(fx.h.key))}${noSign ? '' : `<script>const appFetch=window.fetch; const H={'Content-Type':'application/json','real-request-token':'tok'}; setTimeout(()=>appFetch('https://web.realapp.com/games/${fx.id}/sport/${fx.sport}/feed?x=1',{headers:H}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:H}),45000);</script>`}</body></html>`;
}
/** (1.81.0) A page of Real's with no game on it (S.home): the backdrop, the app's reads that say who is signed in — of no game. */
function homeHtml(rail) { const b = backdropHtml('', '').replace(/<div class="bd-score">[\s\S]*?<\/div>/, '<div class="bd-post"></div>'); return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Real Sports App</title><style>${BACKDROP_CSS}</style></head><body>${rail ? railHtml(rail, b) : b}<script>const appFetch=window.fetch; const H={'Content-Type':'application/json','real-request-token':'tok'}; const f=()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:H}); setTimeout(f,300); setInterval(f,45000);</script></body></html>`; }
/** A game page's address, 8–16 letters and digits as Real's own short codes are. */
const pagePath = fx => `/pv${fx.sport}${fx.id}`.replace(/[^A-Za-z0-9/]/g, '').padEnd(9, 'x');

/** Tampermonkey's GM_* calls stood in for, and the page's clock moved by `off` ms (the page's now = the real now + off). */
function initJs({ off, store, version }) {
  return `(() => {
    ${off ? `const RD = Date, OFF = ${off}; class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + OFF); else super(...a); } static now() { return RD.now() + OFF; } } D.UTC = RD.UTC; D.parse = RD.parse; window.Date = D;` : ''}
    try { Object.defineProperty(document, 'hidden', { get: () => !!window.__rpHid }); Object.defineProperty(document, 'visibilityState', { get: () => (window.__rpHid ? 'hidden' : 'visible') }); document.hasFocus = () => !window.__rpHid; } catch (e) {} // (always in front, but where a test hides the tab itself: window.__rpHid, tests/v324_race_hold.js)
    try { Object.defineProperty(navigator, 'clipboard', { get: () => ({ writeText: () => Promise.resolve() }) }); } catch (e) {}
    window.__store = ${JSON.stringify(store)};
    window.GM_getValue = (k, d) => (k in window.__store ? JSON.parse(JSON.stringify(window.__store[k])) : d);
    window.GM_setValue = (k, v) => { window.__store[k] = JSON.parse(JSON.stringify(v === undefined ? null : v)); try { window.__gmSet(k, JSON.stringify(v === undefined ? null : v)); } catch (e) {} };
    window.GM_deleteValue = k => { delete window.__store[k]; try { window.__gmDel(k); } catch (e) {} };
    window.GM_listValues = () => Object.keys(window.__store); window.unsafeWindow = window; window.GM_setClipboard = () => {}; window.GM_notification = () => {};
    window.GM_info = { script: { version: '${version}' } };
    window.GM_xmlhttpRequest = o => {
      const url = String(o.url || '');
      if (/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/messages\\/batches/.test(url)) { // (the cost saver's reviews: a batch of one, kept in Node)
        let ab = false; const sub = url.replace(/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/messages\\/batches/, '');
        window.__batch(String(o.method || 'GET'), sub, String(o.data || '')).then(r => setTimeout(() => { if (!ab) o.onload({ status: r.status, responseText: r.text }); }, 30));
        return { abort() { ab = true; o.onabort && o.onabort(); } };
      }
      if (/^https:\\/\\/edgehq\\.up\\.railway\\.app\\/api\\/realora\\/readings$/.test(url)) { (window.__edgeReads ||= []).push(String(o.data || '')); setTimeout(() => o.onload({ status: 200, responseText: '{"ok":true}' }), 30); return { abort() {} }; }
      if (/^https:\\/\\/edgehq\\.up\\.railway\\.app\\/api\\/realora\\/(?:lines|test)$/.test(url) && window.__edge) { window.__edge(String(o.data || '')).then(t => setTimeout(() => o.onload({ status: 200, responseText: t }), 30)); return { abort() {} }; } // (1.81.0, S.edge: the owner's own server stood in for — every line taken but those named)
      if (/^https:\\/\\/edgehq\\.up\\.railway\\.app\\/api\\/realora\\/board$/.test(url) && window.__board) { window.__board(String(o.data || '')).then(t => setTimeout(() => { const r = JSON.parse(t); o.onload({ status: r.status, responseText: JSON.stringify(r.json) }); }, 60)); return { abort() {} }; } // (1.97.0, S.board: the lines of the owner's apps, made up — board.js; with none set, an Edge that hasn't got them)
      if (!/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/messages$/.test(url)) { try { window.__offHost(url); } catch (e) {} setTimeout(() => o.onerror && o.onerror({ status: 0, error: 'offline in the preview' }), 20); return { abort() {} }; }
      let body = {}; try { body = JSON.parse(o.data); } catch (e) {}
      const sys = String(Array.isArray(body.system) ? body.system.map(x => x.text || '').join(' ') : body.system || ''), msg = (body.messages || []).map(m => typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(' ')).join(' ');
      let ab = false;
      const rel0 = window.__rel || 0, t0 = performance.now(); // (a long wait — S.stall — ends early when the build lets it go: S.release)
      window.__claudeAns(sys, msg).then(r => { const done = () => { if (!ab) o.onload({ status: 200, responseText: JSON.stringify({ id: 'msg_preview', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', usage: { input_tokens: 20000, output_tokens: 4000 }, content: [{ type: 'text', text: r.txt }] }) }); };
        if (r.ms <= 10000) { setTimeout(done, r.ms); return; }
        const poll = () => { if (ab) return; if (performance.now() - t0 >= r.ms || (window.__rel || 0) !== rel0) done(); else setTimeout(poll, 200); }; setTimeout(poll, 200); });
      return { abort() { ab = true; o.onabort && o.onabort(); } };
    };
  })();`;
}

/**
 * A preview session: one browser context (desktop or phone) and the made-up games.
 *   device: 'desktop' (1440×900) | 'phone' (390×844, touch — the script's own phone layout comes on by itself; PV_W=430 PV_H=932 for another size)
 */
const ALL = []; // (every session made: build.js reads their network records, a failed scenario's too)
/** (1.84.5) The stand-in's insights on a player's or a side's page: a sentence a row, from that row's own facts as the panel sends them — what Haiku is asked for, made by hand here. */
function insightOf(msg) {
  const num = (re, l) => (re.exec(l) || [])[1], out = [];
  for (const l of String(msg).split('\n').filter(x => /^S\d+:/.test(x))) {
    const ref = /^S\d+/.exec(l)[0], a5 = num(/averages ([\d.]+) over the last 5/, l), a10 = num(/([\d.]+) over the last 10/, l), szn = num(/([\d.]+) over \d+ games this season/, l), more = num(/and ([\d.]+) more from here/, l), band = /between ([\d.]+) and ([\d.]+) in (\d+) of the last (\d+)/.exec(l); if (!a5 || !a10) continue;
    const up = +a5 > +a10 ? 'up from' : +a5 < +a10 ? 'down from' : 'the same as'; out.push({ ref, text: more ? `The last 5 games average ${a5}, ${up} ${a10} over the last 10.` /* (in play: the usual from here is the panel's own to say) */ : `Averages ${a5} over the last 5, ${up} ${a10} over the last 10${band ? `, and landed between ${band[1]} and ${band[2]} in ${band[3]} of the last ${band[4]}` : szn ? ` and ${szn} over the season` : ''}.` });
  }
  return { lines: out, say: '' };
}
/** (1.99.0) The stand-in's reading of a game with saved lines in it: each numbered row a little off the panel's own number, by hand here. */
function savedOf(msg) {
  const players = [], model = /scoring model, (?:on path to|before the game): (.+?) ([\d.]+), (.+?) ([\d.]+)(?:;|$)/m.exec(msg) || [], on = /; on path to: .+? ([\d.]+), .+? ([\d.]+)$/m.exec(msg); let p = null;
  const W = [['More of the offense runs through them with a starter out, and the minutes have held at 36.', 'Two early fouls would cut the second half short.'], ['The pace is a little quicker than usual and the shots are there.', 'A lead of 20 would end the night early.'], ['Nothing in the numbers speaks against the usual game.', 'The opponent allows the fewest of these in the league.']];
  for (const l of String(msg).split('\n')) { const h = /^(P\d+), followed$/.exec(l); if (h) { players.push(p = { ref: h[1], stats: [], why: W[players.length % 3][0], risk: W[players.length % 3][1] }); continue; } if (/^(?:AWAY|HOME) SIDE$/.test(l)) p = null; const r = p && /^([ST]\d+) /.exec(l), v = r && (/on path to ([\d.]+)/.exec(l) || /projected ([\d.]+)/.exec(l) || /averages ([\d.]+)/.exec(l)); if (v) p.stats.push({ row: r[1], value: +(+v[1] * 1.08).toFixed(1) }); }
  const a = on ? +on[1] : +model[2] || 100, b = on ? +on[2] : +model[4] || 100; return { game: { away: Math.round(a + 2), home: Math.round(b + 3), winner: b + 3 > a + 2 ? 'home' : 'away', why: 'Both sides score freely and the home side is the deeper one.' }, players };
}
/** (1.84.15) The stand-in's answer to a question in the search bar: from the lines the panel sent with it, by hand. */
function askOf(msg) {
  const L = new Map(String(msg).split('\n').map(l => /^([A-Z]{1,2}\d{0,2}) (.+)$/.exec(l)).filter(Boolean).map(m => [m[1], m[2]])), q = (/^The question: «(.*)»$/m.exec(msg) || [])[1] || '', av = r => (/averages ([\d.]+) in (\d+) games?/.exec(L.get(r) || '') || []), me = (/^(?:Player|Side): ([^,(]+)/m.exec(msg) || [])[1].trim(), say = [], put = (text, ...at) => say.push({ text, at }), v1 = /last 10 (.+?) ([\d.]+) and (.+?) ([\d.]+) \(([\d.]+) more for (.+?)\)/.exec(L.get('V1') || '');
  if (v1) { put(`${v1[6]} has more, by ${v1[5]} a game over the last 10: ${v1[1]} averages ${v1[2]} and ${v1[3]} ${v1[4]}.`, 'V1', 'W10'); const s = /season (.+?) ([\d.]+) and (.+?) ([\d.]+) \(/.exec(L.get('V1')); if (s) put(`Over the season it is ${s[2]} against ${s[4]}.`, 'V1', 'B1'); return { say }; }
  if (/back.?to.?back|b2b/i.test(q) && L.has('BB')) { const [, v, n] = av('BB'), rest = /; after a day off or more: averages ([\d.]+)/.exec(L.get('BB')); if (v) { put(`On back to backs ${me} averages ${v}${rest ? `, against ${rest[1]} after a day off or more` : ''}.`, 'BB'); put(`That is only ${n} ${n === '1' ? 'game' : 'games'}, so it says little.`, 'BB'); return { say }; } put('None of these games came the day after another one, so there is nothing to go by.', 'BB'); }
  if (/\bhome\b|\baway\b/i.test(q) && L.has('HG')) { const [, a, n] = av('HG'), [, b] = av('AG'); put(`At home ${me} averages ${a} in ${n} games, and ${b} away.`, 'HG', 'AG'); }
  if (/^why/i.test(q) && L.has('G1')) { const g = /: ([\d.]+)/.exec(L.get('G1')), b = /FG (\d+) of (\d+) \(usually ([\d.]+) of ([\d.]+)\)/.exec(L.get('BX') || ''); if (g) put(`The last game was ${g[1]}, against ${av('WS')[1]} on average this season.`, 'G1', 'WS'); if (b) put(`${b[1]} of ${b[2]} shots went in, where ${b[3]} of ${b[4]} is usual.`, 'BX'); return { say }; }
  const [, v, n] = av('WS'), [, l] = av('W5'); put(`${me} averages ${v} in ${n} games this season${l ? `, and ${l} over the last 5` : ''}.`, 'WS', 'W5'); return { say };
}
async function session(B, { device, games, store = {}, speed = [] }) {
  const { script, version } = loadScript(speed); // (speed: a scenario's own replacements beside SPEED — build.js says which and why)
  const S = { device, games, store: JSON.parse(JSON.stringify(store.settings ? { ...store, settings: { onStats: false, preload: false, ...store.settings } } : store)) /* (1.87.0: a scenario starts on the game; one with onStats: true as he gets it) */, blocked: [], realNonGet: [], realGets: 0, offHosts: {}, unknown: {}, errs: [], claude: [], latency: 300, stall: false, version, page: null, off: 0 };
  const plan = () => games.map(g => ({ id: g.id, sport: g.sport, start: new Date(g.T0).toISOString(), label: g.label }));
  const gameAt = (sport, id) => { const fx = games.find(g => g.sport === sport && +g.id === +id); if (!fx) return null; const G = FX.gameOf(fx); return { G, feed: { game: G, players: FX.answer(games, `/games/${id}/sport/${sport}/players`).players, plays: [], posts: [] }, stats: FX.statsOf(fx), fin: fx.phase === 'final' }; };
  const si = makeStandIn({ gameAt, planGames: plan(), boxAware: true }); // (boxAware: an in-play reading's players from what each has in the box — with "30 minutes in all" for a man who has played 27, the cards' minutes left and "× normal" would be of a reading no one makes)
  S.si = si; ALL.push(S);
  const VIEW = device === 'phone' ? { width: +process.env.PV_W || 390, height: +process.env.PV_H || 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 2, isMobile: false, hasTouch: false };
  const fns = {}, expose = (name, f) => { fns[name] = f; };
  expose('__gmSet', (k, v) => { S.store[k] = v == null ? null : JSON.parse(v); });
  expose('__gmDel', k => { delete S.store[k]; });
  expose('__offHost', u => { let h = '?'; try { h = new URL(u).host; } catch { /* kept as ? */ } S.offHosts[h] = (S.offHosts[h] || 0) + 1; });
  expose('__claudeAns', (sys, msg) => {
    let a = { what: String(sys).slice(0, 24), o: null };
    try { a = /^You project one game for a fan/.test(String(sys)) ? { what: 'saved lines', o: (S.svText = msg, savedOf(msg)) } : /^You write the short insight/.test(String(sys)) ? { what: 'insight', o: insightOf(msg) } : /^You answer one question a fan/.test(String(sys)) ? { what: 'question', o: askOf(msg) } : /^You read one question a fan/.test(String(sys)) ? { what: 'question', o: { who: [1], names: [], stat: '', part: '', window: '', venue: '', opponent: '', without: '', about: [], hard: 1, league: false } } : si.answer(sys, msg, Date.now() + S.off); } catch (e) { S.errs.push(`stand-in: ${e.message}`); }
    S.claude.push(a.what);
    const o = a.o || (a.what === 'picks' ? { team_picks: [], player_props: [] } : { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] });
    return { txt: JSON.stringify(o), ms: S.stall ? 30 * 60000 : S.latency }; // (S.stall: the call waits until S.release — readings held in flight)
  });
  expose('__edge', d => { const b = JSON.parse(d); if (Object.keys(b).join() === 'v') return JSON.stringify({ ok: true, v: 1, phone: 'on', sent: 1, ...(S.edgeApp ? { app: S.edgeApp } : {}) }); /* (1.93.0: ⚙'s test to the phone) */ S.edgeSent = b; const L = b.games.flatMap(g => g.lines.map(l => [g, l])); return JSON.stringify({ ok: true, v: 1, rev: b.rev, stale: false, lines: L.length, phone: 'on', cant: L.filter(([, l]) => S.edgeCant && S.edgeCant(l)).map(([g, l]) => ({ game: `${g.sport}:${g.gameId}`, id: l.id, why: 'part' })) }); });
  expose('__board', d => { const b = JSON.parse(d); S.boardAsked = (S.boardAsked || 0) + 1; return JSON.stringify(S.board ? S.board(b, Date.now() + S.off) : { status: 404, json: { error: 'none' } }); }); // (1.97.0)
  const batches = new Map(); let bN = 0;
  expose('__batch', (method, sub, data) => {
    if (method === 'POST' && !sub) {
      let req = null; try { req = JSON.parse(data).requests[0]; } catch { /* below */ }
      if (!req) return { status: 400, text: JSON.stringify({ error: { message: 'no request' } }) };
      const P = req.params || {}, sys = String(Array.isArray(P.system) ? P.system.map(x => x.text || '').join(' ') : P.system || ''), msg = (P.messages || []).map(m => typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(' ')).join(' ');
      let a = { o: null }; try { a = si.answer(sys, msg, Date.now() + S.off); } catch (e) { S.errs.push(`stand-in: ${e.message}`); }
      S.claude.push(`${a.what || 'review'} (batch)`);
      const id = `msgbatch_preview${++bN}`; batches.set(id, { cid: req.custom_id, model: P.model, txt: JSON.stringify(a.o || { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] }) });
      return { status: 200, text: JSON.stringify({ id, type: 'message_batch', processing_status: 'in_progress' }) };
    }
    const m = /^\/([A-Za-z0-9_-]+)(\/results)?$/.exec(sub), b = m && batches.get(m[1]);
    if (!b) return { status: 404, text: JSON.stringify({ error: { message: 'batch not found' } }) };
    if (!m[2]) return { status: 200, text: JSON.stringify({ id: m[1], type: 'message_batch', processing_status: 'ended' }) };
    return { status: 200, text: JSON.stringify({ custom_id: b.cid, result: { type: 'succeeded', message: { id: 'msg_preview', type: 'message', role: 'assistant', model: b.model, stop_reason: 'end_turn', usage: { input_tokens: 20000, output_tokens: 4000 }, content: [{ type: 'text', text: b.txt }] } } }) + '\n' };
  });
  /** What a request of the page gets: { fulfill: { status, headers, contentType, body } } | { pass: 1 } | { stop: 1 } (listed in blocked). */
  const answerReq = (method, u) => {
    if (u.startsWith('https://www.realapp.com/')) { const fx = games.find(g => u.includes(pagePath(g))) || S.screen; return { fulfill: { status: 200, contentType: 'text/html', body: S.home ? homeHtml(S.rail) : stubHtml(fx, S.noSign, S.rail) } }; }
    if (u.startsWith('https://web.realapp.com/')) {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,OPTIONS' };
      if (method === 'OPTIONS') return { fulfill: { status: 204, headers: cors, body: '' } };
      const full = u.replace('https://web.realapp.com', '');
      if (method !== 'GET') { S.realNonGet.push(`${method} ${full}`); return { fulfill: { status: 405, headers: cors, body: '{}' } }; }
      S.realGets++; if (S.fail && S.fail.test(full)) return { fulfill: { status: 500, contentType: 'application/json', headers: cors, body: '{}' } }; // (S.fail: the paths Real doesn't answer)
      let body = {}; try { const ev = S.evening && !/^\/livefeed/.test(full) ? S.evening.answer(full) : null; body = ev && ev.st === 200 ? ev.body : S.evening ? {} : FX.faces(FX.answer(games, full, S.unknown), full); } catch (e) { S.errs.push(`fixture ${full}: ${e.message}`); } // (1.81.0: S.evening — evening.js — answers for the whole of Real)
      return { fulfill: { status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) }, ...(S.slow && S.slow(full) ? { wait: S.slow(full) } : {}) }; // (S.slow, 1.84.35: path → how many ms Real takes over it)
    }
    { const c = S.evening && method === 'GET' && /\/((?:av|tm)\d+)\.webp$/.exec(u), p = c && u.startsWith('https://media.realapp.com/assets/') ? S.evening.pic(c[1]) : null; if (p) return { fulfill: { status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: p } }; }
    { const m = FX.FACE_RE.exec(u); if (m && m[0] === u && method === 'GET') { S.faces = (S.faces || 0) + 1; return { fulfill: { status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: FX.faceOf(u) } }; } } // (1.78.0: the explorer's pictures — an address with a made-up code only: a grey face drawn here)
    if (u.startsWith('data:') || u.startsWith('blob:')) return { pass: 1 };
    S.blocked.push(u.slice(0, 120)); return { stop: 1 };
  };
  let ctx;
  if (B.kind === 'playwright') {
    ctx = await B.browser.newContext({ viewport: { width: VIEW.width, height: VIEW.height }, deviceScaleFactor: 2, isMobile: VIEW.isMobile, hasTouch: VIEW.hasTouch, timezoneId: 'America/New_York', locale: 'en-US' });
    for (const [k, f] of Object.entries(fns)) await ctx.exposeFunction(k, f);
    await ctx.route('**/*', async route => { const r = route.request(), a = answerReq(r.method(), r.url()); if (a.wait) await new Promise(f => setTimeout(f, a.wait)); return a.fulfill ? route.fulfill(a.fulfill) : a.pass ? route.continue() : route.abort(); });
  } else ctx = await (B.browser.createBrowserContext ? B.browser.createBrowserContext() : B.browser.createIncognitoBrowserContext());
  S.ctx = ctx;
  /** A fresh page on a game, its clock `off` ms from now (the store carried over). */
  S.open = async (fx, off = 0) => {
    if (S.page) { await S.page.close().catch(() => {}); S.page = null; }
    S.off = off; S.screen = fx;
    const page = await ctx.newPage(); S.page = page;
    page.on('pageerror', e => S.errs.push(String(e.stack || e).split('\n').slice(0, 2).join(' | ')));
    if (B.kind === 'playwright') {
      await page.addInitScript({ content: initJs({ off, store: S.store, version }) });
      await page.addInitScript({ content: script });
    } else { // (puppeteer: the same, set on each page)
      await page.setViewport(VIEW); await page.emulateTimezone('America/New_York');
      for (const [k, f] of Object.entries(fns)) await page.exposeFunction(k, f);
      await page.setRequestInterception(true);
      page.on('request', async r => { const a = answerReq(r.method(), r.url()); if (a.wait) await new Promise(f => setTimeout(f, a.wait)); const p = a.fulfill ? r.respond(a.fulfill) : a.pass ? r.continue() : r.abort(); Promise.resolve(p).catch(() => {}); });
      await page.evaluateOnNewDocument(initJs({ off, store: S.store, version }));
      await page.evaluateOnNewDocument(script);
    }
    await page.goto(`https://www.realapp.com${S.home ? '/home' : pagePath(fx)}`);
    return page;
  };
  /** Lets every call held by S.stall answer now (the next ones take S.latency). */
  S.release = async () => { S.stall = false; if (S.page) await S.page.evaluate(() => { window.__rel = (window.__rel || 0) + 1; }).catch(() => {}); };
  S.close = async () => { await ctx.close().catch(() => {}); };
  return S;
}

/* the panel, read and pressed (inside its shadow root, opened by the replacement above) */
const inRoot = (page, fn, arg) => page.evaluate(([f, a]) => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? new Function('r', 'a', `return (${f})(r, a)`)(r, a) : null; }, [fn.toString(), arg]);
const text = page => inRoot(page, r => [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n'));
const has = (page, sel) => inRoot(page, (r, s) => !!r.querySelector(s), sel);
const click = (page, sel, nth = 0) => inRoot(page, (r, a) => { const b = [...r.querySelectorAll(a.sel)].filter(x => x.offsetParent || x.getClientRects().length)[a.nth] || r.querySelectorAll(a.sel)[a.nth]; if (b) { b.click(); return true; } return false; }, { sel, nth });
const clickText = (page, sel, re) => inRoot(page, (r, a) => { const rx = new RegExp(a.re); const L = [...r.querySelectorAll(a.sel)], b = L.find(x => rx.test((x.innerText || x.textContent || '').trim())) || L.find(x => x.title && rx.test(x.title)) /* (1.84.2: 1.83.6's search page says a face's last name; the whole name is its title) */; if (b) { b.click(); return true; } return false; }, { sel, re: re.source });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 30000, step = 300) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch { /* the page between draws */ } await sleep(step); } return false; };

/* ---------- ways to a page (1.99.0: the panel is Stats, so a page is opened as he opens it: by the search) ---------- */
/** On a phone a page with nothing to show keeps the panel folded to a button (phoneHome): a tap on its head opens it. */
const unfold = S => inRoot(S.page, r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) { r.querySelector('.head').click(); return true; } return false; });
/** …and on a computer the button in Real's side bar does. Since 1.99.0 the panel stands there as it was left, open the first time: pressed only when it is folded, as the button folds an open one (the views of the main screen were pictures of a folded panel until this looked first). → whether it is open */
const byButton = async S => { const st = () => inRoot(S.page, r => { const w = r.querySelector('.wrap'); return !w ? '' : w.classList.contains('icf') ? 'folded' : 'open'; }); const s = await st(); if (s !== 'folded') return s === 'open'; await S.page.evaluate(() => { const b = document.getElementById('real-predictor-button'), e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); }); await sleep(300); return (await st()) === 'open'; };
const toSearch = async S => { for (let i = 0; i < 8 && !(await has(S.page, '[data-view="sx"] [data-act="sxPick"]')); i++) { if (await has(S.page, '[data-view="hm"]')) { await inRoot(S.page, r => { const f = r.querySelector('[data-sx]'); f.blur(); f.focus(); }); await sleep(700); continue; } /* (1.81.0: 🔍 opens on the main screen — a tap in the field, the search's own first page) */ await click(S.page, (await has(S.page, '[data-view="sx"]')) ? '[data-act="sxClose"]' : '[data-act="sxOpen"]'); await sleep(700); } };
/** (1.81.0) Somebody opened from the search's first page: among those looked at last (their "N more" too), else by the name typed — under the main screen's field that page lists tonight's games, the saved and the last alone. */
const pickName = async (S, re) => {
  const hit = (sel, re) => inRoot(S.page, (r, [sel, re]) => { const x = new RegExp(re), b = [...r.querySelectorAll(sel)].find(b => !b.classList.contains('sxgt') && x.test((b.innerText || b.textContent || '').replace(/\s+/g, ' '))); if (b) b.click(); return !!b; }, [sel, re.source]);
  if (await hit('[data-act="sxPick"]', re)) return true;
  await inRoot(S.page, (r, w) => { const e = r.querySelector('[data-sx]'); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }, re.source.replace(/\\/g, ''));
  await sleep(700); return until(() => hit('[data-act="sxPick"]', re), 6000, 300);
};
/** (1.99.0) Somebody's page, by the search: p of a made-up game's players. */
const toPlayer = async (S, p) => { await toSearch(S); await sleep(600); if (!(await pickName(S, new RegExp(`${p.firstName} ${p.lastName}`)))) console.log(`   (nobody called ${p.lastName} to open)`); await sleep(300); };

module.exports = { toSearch, pickName, toPlayer, unfold, byButton, ALL, launch, session, loadScript, SPEED, BACKDROP_CSS, backdropHtml, esc, pagePath, inRoot, text, has, click, clickText, sleep, until };
