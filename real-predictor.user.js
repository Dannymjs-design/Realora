// ==UserScript==
// @name         Real Predictor — AI picks for Real Sports games
// @namespace    https://github.com/vvloset
// @version      1.26.0
// @description  Opens with every game on realapp.com, every sport: Claude reads the game without any odds — polls, posts and chat, standings, rest, head-to-head, each side's recent games in full (period scores + box scores), how each side's last 20 games unfolded minute by minute (momentum, scoring times, comebacks) and every key player's game logs, then gives team picks, player prop picks and projected stats for every player. Pin the panel to keep it on screen. Saved per game; never runs on games that are over.
// @homepageURL  https://github.com/Dannymjs-design/Realora
// @updateURL    https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js
// @downloadURL  https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js
// @match        https://www.realapp.com/*
// @match        https://realapp.com/*
// @run-at       document-start
// @sandbox      JavaScript
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_listValues
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @connect      api.anthropic.com
// ==/UserScript==

(function () {
  'use strict';

  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const VER = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) || '';
  const API = 'https://web.realapp.com';

  /* ================================================================== */
  /*  Settings & storage (Tampermonkey storage — realapp.com can't read it) */
  /* ================================================================== */

  const MODELS = {
    'claude-sonnet-5-5': { label: 'Sonnet 5.5 (recommended)', inUsd: 2, outUsd: 10 },
    'claude-haiku-5-5': { label: 'Haiku 5.5 (cheapest)', inUsd: 0.10, outUsd: 0.50, bigAt: 100000, bigIn: 0.50, bigOut: 2.50 }, // a prompt past 100k tokens is billed at the higher rate
    'claude-opus-5-5': { label: 'Opus 5.5 (smartest, priciest)', inUsd: 4, outUsd: 20 },
  };
  const DEFAULTS = { apiKey: '', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 3, open: true, pinned: true, learn: true, minConf: 60 };
  const gv = (k, d) => { try { const v = GM_getValue(k); return v === undefined ? d : v; } catch { return d; } };
  const gs = (k, v) => { try { GM_setValue(k, v); } catch { /* ignore */ } };
  const settings = Object.assign({}, DEFAULTS, gv('settings', {}));
  let keySeen = settings.apiKey; // the key as stored when this tab last read or wrote it
  /** The API key, taken again from storage when another tab changed it (settings are read once, when the tab opens). */
  // (a key another tab cleared counts as a change too — but only when the stored settings were really read: a failed read never wipes the key)
  const keyNow = () => { const st = gv('settings', null); if (st && typeof st === 'object') { const k = st.apiKey || ''; if (k !== keySeen) { keySeen = k; settings.apiKey = k; } } return settings.apiKey; };
  const saveSettings = () => { const st = gv('settings', null); if (st && typeof st === 'object') { const k = st.apiKey || ''; if (k !== keySeen && settings.apiKey === keySeen) settings.apiKey = k; } keySeen = settings.apiKey; gs('settings', settings); }; // (another tab's new key is kept, not overwritten by this tab's old one)

  /* ================================================================== */
  /*  Problem log: anything that looks wrong while you use the panel —   */
  /*  errors, failed reads, picks the tracker can't read, picks that     */
  /*  disagree with their own reading, odd text on screen — collected    */
  /*  on its own, so it can go to Claude in one batch (🔧 → Copy).       */
  /*  Never holds your API key or Real's sign-in headers.                */
  /* ================================================================== */
  const diag = gv('diag', null) || { since: Date.now(), items: {} };
  let diagDirty = false, diagWhere = () => '';
  /** The script's own requests, counted by method and host — so the 🔧 report can show what the script itself sent (GET to Real,
   *  POST to Anthropic) without anyone having to read the browser's network log. Real's own page makes its own requests; those aren't
   *  counted here. Nothing about a request is kept except its method and host. Kept under its own key ('net', with the time counting
   *  began) and added to what's stored every few seconds, so tabs never write over each other's counts (the problem log itself is
   *  merged on write — diagMergeIn). */
  const NET_KEY = 'net', net = { session: {}, pending: {} };
  const netTally = (method, host) => { const k = `${method} ${host}`; net.session[k] = (net.session[k] || 0) + 1; net.pending[k] = (net.pending[k] || 0) + 1; };
  const netStored = () => { const t = gv(NET_KEY, null); return t && t.by && t.since ? t : { since: Date.now(), by: {} }; };
  const netFlush = () => { const ks = Object.keys(net.pending); if (!ks.length) return; const t = netStored(); for (const k of ks) t.by[k] = (t.by[k] || 0) + net.pending[k]; net.pending = {}; gs(NET_KEY, t); };
  /** Every tab's counts (stored) plus this tab's not yet written: { since, by }. */
  const netAll = () => { const t = netStored(), by = { ...t.by }; for (const [k, n] of Object.entries(net.pending)) by[k] = (by[k] || 0) + n; return { since: t.since, by }; };
  const netLine = tally => { const e = Object.entries(tally || {}).sort((a, b) => b[1] - a[1]); return e.length ? e.map(([k, n]) => `${k} ×${n}`).join(' · ') : 'none yet'; };
  const netOk = tally => Object.keys(tally || {}).every(k => k === 'GET web.realapp.com' || k === 'POST api.anthropic.com');
  const diagOnce = new Set();
  function note(kind, detail, ctx) {
    try {
      const d0 = String(detail ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), sig = kind + '|' + d0.replace(/\d+(\.\d+)?/g, '#').slice(0, 160);
      const it = (diag.items[sig] ||= { kind, detail: d0, n: 0, first: Date.now(), samples: [] });
      it.n++; it.last = Date.now(); it.ver = VER;
      if (it.samples.length < 3) it.samples.push(`${new Date().toISOString().slice(0, 16).replace('T', ' ')} ${diagWhere()}${ctx ? ' · ' + (typeof ctx === 'string' ? ctx : JSON.stringify(ctx)) : ''}`.slice(0, 400));
      const keys = Object.keys(diag.items);
      if (keys.length > 250) keys.sort((a, b) => diag.items[a].last - diag.items[b].last).slice(0, keys.length - 250).forEach(k => delete diag.items[k]);
      diagDirty = true;
    } catch { /* the problem log must never cause a problem */ }
  }
  /** Same, but only the first time in this page session (for things a live check would otherwise log every minute). */
  const noteOnce = (kind, detail, ctx) => { const k = kind + '|' + detail; if (diagOnce.has(k)) return; diagOnce.add(k); note(kind, detail, ctx); };
  /** Takes in what other Real tabs stored in the problem log (several tabs share it): their notes join this tab's, the counts and sent
   *  marks keep the higher, and nothing from before the last Clear (in any tab) comes back. */
  function diagMergeIn() {
    try {
      const st = gv('diag', null); if (!st || !st.items) return;
      const clearedAt = Math.max(+st.clearedAt || 0, +diag.clearedAt || 0);
      for (const [sig, it] of Object.entries(st.items)) {
        if (!it || (it.last || 0) <= clearedAt) continue;
        const m = diag.items[sig];
        if (!m) { diag.items[sig] = it; continue; }
        m.n = Math.max(m.n || 0, it.n || 0); m.last = Math.max(m.last || 0, it.last || 0); m.first = Math.min(m.first || Infinity, it.first || Infinity);
        for (const x of it.samples || []) if (m.samples.length < 3 && !m.samples.includes(x)) m.samples.push(x);
        if ((it.sent || 0) > (m.sent || 0)) { m.sent = it.sent; m.nSent = it.nSent; }
      }
      for (const [sig, it] of Object.entries(diag.items)) {
        if ((it.last || 0) <= clearedAt) { delete diag.items[sig]; continue; }
        if (clearedAt && (it.first || 0) <= clearedAt) { it.first = it.last; it.n = 1; it.samples = (it.samples || []).slice(-1); delete it.sent; delete it.nSent; } // seen before the Clear and again since: counted from the Clear
        if (it.sent && it.last <= it.sent && Date.now() - it.sent > 7 * 86400000) delete diag.items[sig]; // (sent a week ago and never seen again, as at load)
      }
      const ks = Object.keys(diag.items); if (ks.length > 250) ks.sort((a, b) => diag.items[a].last - diag.items[b].last).slice(0, ks.length - 250).forEach(k => delete diag.items[k]); // (the same cap as note())
      diag.clearedAt = clearedAt; diag.since = Math.max(+diag.since || 0, +st.since || 0) || diag.since; if ((+st.lastCopy || 0) > (+diag.lastCopy || 0)) diag.lastCopy = st.lastCopy;
    } catch { /* the problem log must never cause a problem */ }
  }
  const diagFlush = () => { try { netFlush(); } catch { /* counted next time */ } if (diagDirty) { diagDirty = false; diagMergeIn(); gs('diag', diag); } };
  setInterval(diagFlush, 4000);
  for (const [k, it] of Object.entries(diag.items)) if (it.sent && it.last <= it.sent && Date.now() - it.sent > 7 * 86400000) delete diag.items[k]; // sent a week ago and never seen again
  const diagNew = it => !it.sent || it.last > it.sent; // not sent yet, or it happened again after it was sent
  const diagCount = () => Object.values(diag.items).filter(diagNew).reduce((a, x) => a + (x.sent ? x.n - (x.nSent || 0) : x.n), 0);
  const errLine = e => `${(e && e.message) || e}${e && e.stack ? ' @ ' + String(e.stack).split('\n').slice(1, 3).map(x => x.trim().replace(/^at /, '')).join(' < ') : ''}`;
  function diagReport() {
    diagMergeIn();
    const fresh = Object.values(diag.items).filter(diagNew), items = (fresh.length ? fresh : Object.values(diag.items)).sort((a, b) => b.n - a.n || b.last - a.last);
    const out = [`REAL PREDICTOR PROBLEM REPORT · v${VER} · ${fresh.length ? `new since ${diag.lastCopy ? 'the last copy (' + new Date(diag.lastCopy).toLocaleString() + ')' : new Date(diag.since).toLocaleString()}` : 'nothing new since the last copy — this is everything again'} · ${items.length} kinds`,
      `Browser: ${navigator.userAgent.replace(/\s*\([^)]*KHTML[^)]*\)/, '').slice(0, 140)} · settings: ${settings.model}, auto ${settings.auto}, bar ${settings.minConf}%, learn ${settings.learn}, budget $${settings.dailyBudget}`,
      (na => `Requests the script itself made since ${new Date(na.since).toLocaleString()}: ${netLine(na.by)}${!Object.keys(na.by).length ? '' : netOk(na.by) ? ' — GET only to Real, POST only to Anthropic' : ' — ⚠ SOMETHING OTHER THAN GET TO REAL / POST TO ANTHROPIC'} (this page since it opened: ${netLine(net.session)}; the Anthropic calls go out through Tampermonkey, so a tab's network log never lists them; the browser itself sends an OPTIONS check ahead of some reads to Real — that's the browser asking permission, not a write)`)(netAll()), pageNetLine(), ''];
    try { // 1.22: what the reviews of missed picks asked for, per sport — readings to build or take deeper
      const learned = (GM_listValues() || []).filter(k => /^learn:/.test(k)).map(k => [k.slice(6), fixTop(getLearn(k.slice(6)), 8)]).filter(([, fx]) => fx);
      if (learned.length) out.push('READINGS THE MISSES ASKED FOR (from the reviews of missed picks, per sport)', ...learned.flatMap(([sp, fx]) => [
        ...fx.add.map(([k, e]) => `[${sp}] add / take deeper: ${k} ×${e.n} — ${e.what}${e.last ? ` (e.g. ${e.last})` : ''}`),
        ...fx.warned.map(([k, e]) => `[${sp}] would have warned: ${k} ×${e.n}${e.last ? ` (e.g. ${e.last})` : ''}`)]), '');
    } catch { /* the report goes out without it */ }
    for (const it of items) out.push(`[${it.kind}] ×${it.n}${it.sent ? ` (sent before, happened again)` : ''} (v${it.ver || '?'}) — ${it.detail}${it.samples.length ? '\n   ' + it.samples.join('\n   ') : ''}`);
    return out.join('\n').slice(0, 60000);
  }
  const today = () => new Date().toLocaleDateString('en-CA');
  const spend = () => { const s = gv('spend', {}); return s[today()] || 0; };
  const addSpend = usd => { const s = gv('spend', {}); s[today()] = (s[today()] || 0) + usd; for (const k of Object.keys(s)) if (Date.now() - new Date(k) > 40 * 864e5) delete s[k]; gs('spend', s); };
  const cacheKey = (sport, id) => `pred:${sport}:${id}`;
  // Each game keeps up to four readings, each under its own tab: before the game, live in the first half, the halftime second look,
  // and live in the second half. A new reading only replaces one of the same kind (that one stays tracked as an "earlier pick").
  const SLOT_KEYS = { pre: '', live: ':live', half: ':half', live2: ':live2' };
  const PRED_KEY_RE = /^pred:([a-z]+):(\d+)(:half|:live|:live2)?$/;
  const loadPreds = ck => Object.fromEntries(Object.entries(SLOT_KEYS).map(([sl, x]) => { const r = gv(ck + x, null); for (const q of r ? [r, ...(r.earlier || []), ...(r.against || [])] : []) if (q && q.pred && q.pred.betsV !== BETS_V) { try { tagBets(q.pred, q.names || r.names || namesOf(q) || namesOf(r), q.sport || r.sport); } catch { /* shown as before */ } } return [sl, r]; })); // (the copies inside a reading too)
  const emptyPreds = () => ({ pre: null, live: null, half: null, live2: null });
  const inGameRecs = P => ['live', 'half', 'live2'].map(sl => P?.[sl]).filter(Boolean).sort((a, b) => (a.at || 0) - (b.at || 0));
  const latestIn = P => inGameRecs(P).pop() || null;
  const latestRec = P => latestIn(P) || P?.pre || null;
  /** A halftime reading that really came at halftime (older versions sometimes made one early, or saved in-game updates there). */
  const realHalf = h => !!(h && h.atHalf && !((+(h.fracRaw ?? h.frac) || 1) > 0.6 && !h.trigger));

  /* ================================================================== */
  /*  Listen to the app's own requests (read-only).                       */
  /*  Real's server wants the app's sign-in headers on every call, and    */
  /*  its request token expires after a minute or two, so we keep the     */
  /*  newest headers the app used and borrow them for our own GETs.        */
  /* ================================================================== */

  /* 1.23.8 — the panel beside Real's page. Tampermonkey can run a script in its own space beside the page (an isolated world: the page's
   * DOM is shared, its JavaScript isn't). There the listening below and Real's own reader can't reach Real's page at all — nothing heard,
   * no reader found, nothing even reported as late (simulated on Real's live site: "×0", as in the reports after 1.23.4–1.23.7). So the
   * script first asks which space it runs in (a one-line probe script on the page reads a mark only the script's own window has), and when
   * it runs beside the page it puts a small listener into the page (`pageAgent`) that does there what the script does here: listens to
   * Real's requests (only the address and which kind of sign-in — never a value), reads with the sign-in it heard or through Real's own
   * reader (GET only), and hands back only the answers. Real's sign-in never leaves Real's page. */
  const bridge = { on: false, NS: '', app: false, ready: false, q: [], seq: 0, wait: new Map(), found: null, watching: null };
  // (asked as soon as the page has its root element — at document start it may have none yet; until then the script counts as in the page)
  let pageWorld = true, worldSeen = ''; // worldSeen: 'page' / 'beside' / 'unknown' (the probe never answered) — for the report
  const askWorld = () => {
    try {
      const k = 'rpw' + Math.random().toString(36).slice(2, 10), el = document.documentElement;
      W[k] = 1; // (a mark on the script's own window: the probe on the page sees it only if the page's window is the script's)
      const s = document.createElement('script');
      s.textContent = `document.documentElement.setAttribute('data-${k}', typeof window['${k}'])`;
      (document.head || el).appendChild(s); s.remove();
      const seen = el.getAttribute(`data-${k}`); el.removeAttribute(`data-${k}`); try { delete W[k]; } catch { /* only a mark */ }
      worldSeen = seen === null ? 'unknown' : seen === 'number' ? 'page' : 'beside';
      return seen === null || seen === 'number'; // (no answer — a page that runs no scripts of ours — counts as the same space, as before)
    } catch { worldSeen = 'unknown'; return true; }
  };
  /** The listener put into Real's page when the script runs beside it. Self-contained (it is sent to the page as text): no variable of the
   *  script's is reachable from it. Its messages are JSON strings on DOM events named after a random word (NS). */
  function pageAgent(NS, API) {
    // (no mark on the page's window: the event names stay known only to the panel and this listener)
    const send = o => { try { document.dispatchEvent(new CustomEvent(NS + ':s', { detail: JSON.stringify(o) })); } catch (e) { /* only a message */ } };
    const nf = window.fetch, nfb = nf.bind(window), ownRes = new WeakSet(), inFlight = new Map(), ctls = new Map();
    let hdrs = null, cookie = false, store = null, storeAt = 0, readerWhy = 'not looked for yet';
    const isApi = u => { try { return new URL(u).origin === API; } catch (e) { return false; } }; // (Real's data server exactly — never a look-alike address)
    const how = h => (!h ? null : Object.keys(h).some(k => /^real-/i.test(k)) ? 'real' : Object.keys(h).some(k => /^authorization$/i.test(k)) ? 'auth' : null);
    const hobj = h => { if (!h) return null; if (Array.isArray(h)) { const o = {}; for (const kv of h) if (kv && kv.length >= 2) o[kv[0]] = kv[1]; return o; } if (typeof h.forEach === 'function') { const o = {}; h.forEach((v, k) => { o[k] = v; }); return o; } return typeof h === 'object' ? h : null; };
    const KEEP_NOT = /^(content-type|content-length|real-turnstile-token)$/i; // (a GET carries none of these: never replayed)
    const seen = (url, h, cr, method) => {
      if (inFlight.get(url)) return; // (a read of the panel's own, through Real's reader, in flight)
      const w = how(h), get = !method || /^get$/i.test(method);
      if (get && isApi(url)) { // the sign-in, from Real's own GETs only — kept here, in Real's page
        if (w) { hdrs = {}; for (const k of Object.keys(h)) if (!KEEP_NOT.test(k)) hdrs[k] = h[k]; }
        else if (cr === 'include') cookie = true;
      }
      send({ t: 'seen', url, method: get ? 'GET' : String(method).toUpperCase(), how: w || (cr === 'include' ? 'creds' : 'bare') });
    };
    window.fetch = function (input, init) {
      try { const url = typeof input === 'string' ? input : input && (typeof input.url === 'string' ? input.url : typeof input.href === 'string' ? input.href : '') || '';
        if (/realapp\.com/.test(url)) { let h = hobj(init && init.headers); if (!h && input && typeof input !== 'string' && input.headers) h = hobj(input.headers);
          seen(String(url), h, (init && init.credentials) || (input && typeof input !== 'string' && typeof input.credentials === 'string' ? input.credentials : null), (init && init.method) || (input && typeof input !== 'string' && input.method) || 'GET'); }
      } catch (e) { /* never in Real's way */ }
      return nf.apply(this, arguments);
    };
    try {
      const XP = XMLHttpRequest.prototype, o0 = XP.open, s0 = XP.setRequestHeader, d0 = XP.send, sx = new WeakMap();
      XP.open = function (m, u) { try { const x = String(u || ''); if (/realapp\.com/.test(x)) sx.set(this, { u: x, m: String(m || 'GET'), h: {} }); else sx.delete(this); } catch (e) { /* */ } return o0.apply(this, arguments); };
      XP.setRequestHeader = function (k, v) { try { const x = sx.get(this); if (x) x.h[k] = v; } catch (e) { /* */ } return s0.apply(this, arguments); };
      XP.send = function () { try { const x = sx.get(this); if (x) { sx.delete(this); seen(x.u, x.h, this.withCredentials ? 'include' : null, x.m); } } catch (e) { /* */ } return d0.apply(this, arguments); };
    } catch (e) { /* never in Real's way */ }
    try {
      const RP = Response.prototype;
      for (const fn of ['json', 'text']) { const f0 = RP[fn]; if (typeof f0 !== 'function') continue;
        RP[fn] = function () { try { const u = String(this.url || ''); if (ownRes.has(this)) { /* the panel's own */ } else if (inFlight.get(u)) inFlight.set(u, Object.assign(inFlight.get(u), { st: this.status })); else if (/^https:\/\/(web|mobileweb)\.realapp\.com\//.test(u)) send({ t: 'answer', url: u, status: this.status }); } catch (e) { /* */ } return f0.apply(this, arguments); }; }
    } catch (e) { /* never in Real's way */ }
    const findStore = () => { // Real's own reader: the store Real's page reads with (it adds Real's whole sign-in itself), found in Real's webpack modules
      if (store) return store;
      if (Date.now() - storeAt < 30000) return null;
      storeAt = Date.now();
      try {
        const key = Object.keys(window).find(k => /^webpackChunk/.test(k)), arr = key && window[key];
        if (!arr || typeof arr.push !== 'function') { readerWhy = "Real's code isn't loaded yet"; return null; }
        let req = null; arr.push([[NS + Date.now()], {}, r => { req = r; }]);
        if (typeof req !== 'function' || !req.m) { readerWhy = "Real's code didn't hand its modules over"; return null; }
        const has = (f, ...w) => { try { const t = Function.prototype.toString.call(f); return w.every(x => t.indexOf(x) >= 0); } catch (e) { return false; } };
        for (const id of Object.keys(req.m)) { if (!has(req.m[id], 'ApiEndpoint', 'publicUrl', 'MobileWebApiEndpoint')) continue; let ex = null; try { ex = req(id); } catch (e) { continue; }
          for (const k of Object.keys(ex || {})) { const v = ex[k]; if (v && typeof v === 'object' && typeof v.GetUrl === 'function' && v.Game && typeof v.Game.Get === 'function') { store = v; readerWhy = 'found'; return store; } } }
        readerWhy = "Real's reader wasn't found in its code";
      } catch (e) { readerWhy = "Real's reader couldn't be looked for"; }
      return null;
    };
    const path = u => String(u).replace(/^https:\/\/(web|mobileweb)\.realapp\.com/, '');
    // Real's own live game store (1.24): Real's socket pushes each game update into it; watched for the game on the panel, what changed sent
    let games = null, gamesAt = 0, watchT = 0, lastG = '';
    const FIELDS = ['period', 'periodName', 'timeRemainingMinutes', 'timeRemainingSeconds', 'clockDecimal', 'status', 'awayTeamScore', 'homeTeamScore', 'isClosed', 'gameEndDateTime'];
    const findGames = () => {
      if (games) return games;
      if (Date.now() - gamesAt < 30000) return null;
      gamesAt = Date.now();
      try { const key = Object.keys(window).find(k => /^webpackChunk/.test(k)), arr = key && window[key]; if (!arr || typeof arr.push !== 'function') return null;
        let req = null; arr.push([[NS + 'g' + Date.now()], {}, r => { req = r; }]); if (typeof req !== 'function' || !req.m) return null;
        for (const id of Object.keys(req.m)) { let t = ''; try { t = Function.prototype.toString.call(req.m[id]); } catch (e) { continue; } if (t.indexOf('GetGame') < 0 || t.indexOf('AddGames') < 0) continue;
          let ex = null; try { ex = req(id); } catch (e) { continue; } for (const k of Object.keys(ex || {})) { const v = ex[k]; if (v && typeof v === 'object' && typeof v.GetGame === 'function') { games = v; return games; } } }
      } catch (e) { /* the panel reads the clock instead */ }
      return null;
    };
    document.addEventListener(NS + ':p', e => {
      let m; try { m = JSON.parse(e.detail); } catch (x) { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'find') { const st = findStore(); send({ t: 'found', ok: !!st, why: readerWhy, signed: !!(st && st.HasAuthInfo) }); return; }
      if (m.t === 'watch' && typeof m.sport === 'string') { clearInterval(watchT); lastG = '';
        watchT = setInterval(() => { try { const st = findGames(); if (!st) return; const g = st.GetGame({ sport: m.sport, gameId: m.id }); if (!g) return; const o = {};
          for (const k of FIELDS) { const v = g[k]; if (v !== undefined && (v === null || typeof v !== 'object')) o[k] = v; }
          const ai = g.additionalInfo; if (ai && ai.displayMinutes != null) o.additionalInfo = { displayMinutes: ai.displayMinutes, displaySeconds: ai.displaySeconds };
          const sig = JSON.stringify(o); if (sig !== lastG) { lastG = sig; send({ t: 'game', g: o, at: Date.now() }); } } catch (e) { /* only watching */ } }, 500); return; }
      if (m.t === 'unwatch') { clearInterval(watchT); watchT = 0; return; }
      if (m.t === 'abort') { const c = ctls.get(m.id); if (c) { ctls.delete(m.id); try { c.abort(); } catch (x) { /* */ } } return; }
      if (typeof m.url !== 'string' || !isApi(m.url)) return; // (Real's data server only)
      if (m.t === 'get') { // with the sign-in Real's page used (its headers, or its cookies when that is what the panel asks for), GET only
        const useCookie = m.how === 'creds';
        if (useCookie ? !cookie : !hdrs) { send({ t: 'got', id: m.id, status: -1 }); return; }
        const ctl = typeof AbortController === 'function' ? new AbortController() : null; if (ctl) ctls.set(m.id, ctl);
        nfb(m.url, Object.assign({ method: 'GET' }, useCookie ? { credentials: 'include' } : { headers: hdrs }, ctl ? { signal: ctl.signal } : {}))
          .then(r => { ownRes.add(r); return r.text().then(body => send({ t: 'got', id: m.id, status: r.status, ct: r.headers.get('content-type') || '', ra: r.headers.get('retry-after') || '', body })); })
          .catch(x => send({ t: 'got', id: m.id, status: 0, err: String(x && x.message || x).slice(0, 80) }))
          .then(() => ctls.delete(m.id));
      } else if (m.t === 'read') { // through Real's own reader, GET only
        const st = findStore();
        if (!st) { send({ t: 'read', id: m.id, status: -1 }); return; }
        const p = path(m.url), urls = [API + p, 'https://mobileweb.realapp.com' + p];
        for (const u of urls) inFlight.set(u, { n: ((inFlight.get(u) || {}).n || 0) + 1 });
        const done = () => setTimeout(() => { for (const u of urls) { const f = inFlight.get(u); if (f && f.n > 1) f.n--; else inFlight.delete(u); } }, 2000);
        const ctl = typeof AbortController === 'function' ? new AbortController() : null; if (ctl) ctls.set(m.id, ctl);
        Promise.resolve().then(() => st.Game.Get(p, ctl ? { signal: ctl.signal } : {}))
          .then(j => send({ t: 'read', id: m.id, status: 200, body: j === undefined ? 'null' : JSON.stringify(j) }))
          .catch(x => send({ t: 'read', id: m.id, status: +(x && x.statusCode) || urls.map(u => (inFlight.get(u) || {}).st).find(Boolean) || 0, err: String(x && x.message || x).slice(0, 80) }))
          .then(() => { ctls.delete(m.id); done(); });
      }
    });
    send({ t: 'ready', app: Object.keys(window).some(k => /^webpackChunk/.test(k)) });
  }
  /** A message from the listener in Real's page. Answers go to their waiting read at once; what Real's page did waits until the script is set up. */
  function fromPage(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'got' || m.t === 'read') { const f = bridge.wait.get(m.id); if (f) { bridge.wait.delete(m.id); f(m); } return; }
    if (m.t === 'found') { bridge.found = m; return; }
    if (m.t === 'ready') { bridge.app = !!m.app; return; }
    if (!bridge.ready) { if (bridge.q.length < 500) bridge.q.push(m); return; }
    try {
      if (m.t === 'seen') { const h = m.how === 'real' ? { 'real-seen': '1' } : m.how === 'auth' ? { authorization: '1' } : null, cr = m.how === 'creds' ? 'include' : null; // (which kind of sign-in only: its value stays in Real's page)
        seePage(m.url, h, cr); if (String(m.url).startsWith(API)) sawAppRequest(m.url, m.method && m.method !== 'GET' ? null : h, m.method && m.method !== 'GET' ? null : cr); } // (a sign-in only from Real's GETs)
      else if (m.t === 'answer') heardAnswer(m.url, m.status);
      else if (m.t === 'game') storeGame(m.g, +m.at || Date.now()); // (Real's live store, read in the page)
    } catch { /* only listening */ }
  }
  const toPage = o => { try { document.dispatchEvent(new CustomEvent(bridge.NS + ':p', { detail: JSON.stringify(o) })); } catch { /* the read is given up by its time limit */ } };
  /** A GET with the sign-in Real's page used, made in Real's page (the script never holds it): a Response-shaped answer. */
  function bridgeFetch(url, init) {
    return new Promise((res, rej) => {
      const id = ++bridge.seq, sig = init && init.signal;
      if (sig) sig.addEventListener('abort', () => { if (bridge.wait.delete(id)) { toPage({ t: 'abort', id }); rej(new Error('aborted')); } }, { once: true }); // (given up: stopped in the page too)
      bridge.wait.set(id, m => {
        if (m.status === -1) { rej(new Error('no sign-in heard in the page')); return; }
        if (!m.status) { rej(new Error(m.err || 'network error')); return; }
        res({ status: m.status, ok: m.status >= 200 && m.status < 300, headers: { get: k => (/content-type/i.test(k) ? m.ct || null : /retry-after/i.test(k) ? m.ra || null : null) }, json: async () => JSON.parse(m.body), text: async () => m.body });
      });
      toPage({ t: 'get', id, url: String(url), how: init && init.credentials === 'include' ? 'creds' : 'hdrs' }); // (the script's rule decides: headers, or cookies until Real refuses them)
    });
  }
  /** Real's own reader, used in Real's page: the answer, or an error with Real's status (as Real's reader throws it). */
  function bridgeRead(url, opts) {
    return new Promise((res, rej) => {
      const id = ++bridge.seq, sig = opts && opts.signal;
      if (sig) sig.addEventListener('abort', () => { if (bridge.wait.delete(id)) { toPage({ t: 'abort', id }); rej(new Error('aborted')); } }, { once: true });
      bridge.wait.set(id, m => { if (m.status === 200) { try { res(JSON.parse(m.body ?? 'null')); } catch (e) { rej(e); } } else rej(Object.assign(new Error(m.err || 'Request failed'), { statusCode: m.status > 0 ? m.status : 0 })); });
      toPage({ t: 'read', id, url: String(url) });
    });
  }
  const setupWorld = () => {
    pageWorld = askWorld();
    if (pageWorld) return;
    try {
      bridge.NS = 'rp' + Math.random().toString(36).slice(2, 12);
      document.addEventListener(bridge.NS + ':s', e => { try { fromPage(JSON.parse(e.detail)); } catch { /* not ours */ } });
      const s = document.createElement('script');
      s.textContent = `(${pageAgent.toString()})(${JSON.stringify(bridge.NS)}, ${JSON.stringify(API)});`;
      (document.head || document.documentElement).appendChild(s); s.remove();
      bridge.on = true;
      if (bridge.ready) { pageStart.app = bridge.app; checkLate(); } // (set up after the script: Real's code may have run first)
    } catch { /* the panel says it hears nothing, as before */ }
  };
  try {
    if (document.documentElement) setupWorld();
    else { const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); setupWorld(); } }); mo.observe(document, { childList: true }); }
  } catch { /* as before: in the page */ }

  const pageFetch = W.fetch.bind(W), nativeFetch = (url, init) => (bridge.on ? bridgeFetch(url, init) : pageFetch(url, init));
  let appHeaders = null, appHeadersAt = 0;
  /** When this tab was last in the background (1.23.1): Real's sign-in lapsing while the tab sleeps there is expected, not a problem to report. */
  let lastHiddenAt = typeof document !== 'undefined' && document.hidden ? Date.now() : 0;
  try { document.addEventListener('visibilitychange', () => { if (document.hidden) lastHiddenAt = Date.now(); }); } catch { /* no page */ }
  const hiddenSince = t => (typeof document !== 'undefined' && !!document.hidden) || lastHiddenAt >= t;
  const headerWaiters = [];
  const seenGames = []; // { id, sport, at, path }
  // A game page always loads its own feed: /games/{id}/sport/{sport}/feed. Post and player pages don't.
  const GAME_RE = /\/games\/(\d+)\/sport\/([a-z]+)\/feed\b/;

  /** Set by the live check: called the moment Real hands the page a sign-in again after it had lapsed, so the live lines catch up
   *  at once instead of at the next minute's check. */
  let onSignedIn = null;
  /** Headers in any of the shapes the app may pass them (Headers, a plain object, an array of pairs) → a plain object. */
  const headersObj = h => {
    if (!h) return null;
    if (Array.isArray(h)) { const o = {}; for (const kv of h) if (kv && kv.length >= 2) o[kv[0]] = kv[1]; return o; }
    if (typeof h.forEach === 'function') { const o = {}; h.forEach((v, k) => { o[k] = v; }); return o; }
    return typeof h === 'object' ? h : null;
  };
  /** 1.23.4 — what Real's own page sends to Real on this tab, counted (never a header's value): how many requests, how many with Real's own
   *  sign-in headers ("real-…"), with an Authorization header, or with only the browser's cookies ("credentials: include") — so a report shows
   *  at once why the panel has no sign-in to read with. Also the script's own reads Real refused. */
  const pageNet = { since: Date.now(), web: 0, real: 0, auth: 0, creds: 0, bare: 0, mobile: 0, other: 0, refused: 0, lastRefused: 0, credsAt: 0, answers: 0 };
  let appCreds = null, credsFailed = 0; // the app's own credentials mode when it signs with cookies only — mirrored on the script's GETs
  let signOkAt = 0, signOkWith = null; // the last read Real answered, and with which sign-in
  let refusedWith = null, refusedPats = new Set(), okPats = new Set(); // the reads Real refused with that sign-in since it last answered one, and the reads it answered with it (by path pattern)
  const signHow = h => (!h ? null : Object.keys(h).some(k => /^real-/i.test(k)) ? 'real' : Object.keys(h).some(k => /^authorization$/i.test(k)) ? 'auth' : null);
  function seePage(url, h, creds) {
    try {
      const host = new URL(url, location.href).host;
      if (!/(^|\.)realapp\.com$/.test(host)) return;
      if (host === new URL(API).host) { pageNet.web++; const how = signHow(h); if (how) pageNet[how]++; else if (creds === 'include') { pageNet.creds++; pageNet.credsAt = Date.now(); } else pageNet.bare++; }
      else if (/^mobileweb\./.test(host)) pageNet.mobile++; else pageNet.other++;
      if (host === new URL(API).host || /^mobileweb\./.test(host)) heardRequest(); // (in the way of Real's page after all: no late start)
    } catch { /* counting only */ }
  }
  const pageNetLine = () => `Real's sign-in on this tab — Real's page asked web.realapp.com ×${pageNet.web} (${pageNet.real} with its own sign-in headers, ${pageNet.auth} with an Authorization header, ${pageNet.creds} with cookies only, ${pageNet.bare} with neither)${pageNet.mobile ? `, mobileweb.realapp.com ×${pageNet.mobile} (Real's signed-out site)` : ''}${pageNet.other ? `, other realapp.com ×${pageNet.other}` : ''} since ${new Date(pageNet.since).toLocaleTimeString()} · the panel's sign-in: ${appHeaders ? `${appCreds ? 'cookies' : 'borrowed'}, ${Math.round((Date.now() - appHeadersAt) / 1000)} s old` : 'none'} · Real's own reader: ${realFn ? `${Date.now() - clientOff < 60000 ? 'found, refused just now' : `found (${clientOk.size} kinds of read answered through it)`}${realSigned() === true ? ", Real's page signed in" : realSigned() === false ? ", Real's page NOT signed in" : ''}` : realFnWhy} · its reads Real refused: ${pageNet.refused} · answers Real's page read: ${pageNet.answers} · the panel started ${startTxt()} · it runs ${bridge.on ? "beside Real's page (Tampermonkey's own space — it listens and reads through a listener it put in the page)" : worldSeen === 'page' ? "in Real's page" : worldSeen === 'unknown' ? "— couldn't tell where (the page ran no script of the panel's; taken as in Real's page)" : worldSeen === 'beside' ? "beside Real's page, without a way in" : "in Real's page (not asked yet)"}`;
  /** How the script started against Real's page (1.23.4): in time (it hears Real's page), late (Real's code ran first — see checkLate), or not known yet. */
  const startTxt = () => (lateSeen ? `LATE — after Real's page had loaded (page ${pageStart.ready}${pageStart.app ? ", Real's app already running" : ''}${pageStart.reads ? `, ${pageStart.reads} of Real's reads already made` : ''}${pageStart.nav ? `, this load: ${pageStart.nav}` : ''}) · ${lateAct || 'not reloaded'}` : heardCount() ? 'in time' : `— nothing heard yet (page ${pageStart.ready}${pageStart.nav ? `, this load: ${pageStart.nav}` : ''})`);
  /** One request the app made to Real: keep its sign-in (for our own GETs) and note which game page asked for its feed. */
  const KEEP_NOT = /^(content-type|content-length|real-turnstile-token)$/i; // (a GET carries none of these: never replayed)
  function sawAppRequest(url, h, creds, method) {
    if (!url || !url.startsWith(API)) return;
    if (method && !/^get$/i.test(method)) { h = null; creds = null; } // (the sign-in only from Real's own GETs: a PUT or POST carries a Turnstile token the panel must never replay)
    if (h) { const o = {}; for (const k of Object.keys(h)) if (!KEEP_NOT.test(k)) o[k] = h[k]; h = o; }
    // Real's sign-in: its own "real-…" headers, or an Authorization header (1.23.4); or, when the app signs with cookies only, the cookies —
    // the script then reads the way the app does (credentials: include), until Real refuses that
    const how = signHow(h), cookie = !how && creds === 'include' && credsFailed < 3;
    if (how || cookie) {
      appCreds = how ? null : 'include';
      const lapsed = !appHeaders;
      appHeaders = Object.assign({}, how ? h : {}); appHeadersAt = Date.now();
      headerWaiters.splice(0).forEach(fn => fn());
      if (lapsed && typeof onSignedIn === 'function') setTimeout(() => { try { onSignedIn(); } catch { /* only a catch-up */ } }, 600);
    }
    const m = GAME_RE.exec(url);
    if (m) seenGames.push({ id: +m[1], sport: m[2], at: Date.now(), path: location.pathname });
    if (seenGames.length > 50) seenGames.splice(0, seenGames.length - 50);
  }
  function wrappedFetch(input, init) {
    try {
      const url = typeof input === 'string' ? input : input && typeof input.url === 'string' ? input.url : input && typeof input.href === 'string' ? input.href : ''; // a Request, or a URL object
      if (url && /realapp\.com/.test(url) && !ownUrls.has(url)) { // (the panel's own reads through Real's reader go through here too: not Real's page's)
        let h = headersObj(init && init.headers);
        if (!h && input && typeof input !== 'string' && input.headers) h = headersObj(input.headers);
        const creds = (init && init.credentials) || (input && typeof input !== 'string' && typeof input.credentials === 'string' ? input.credentials : null);
        const method = (init && init.method) || (input && typeof input !== 'string' && input.method) || 'GET';
        seePage(url, h, creds);
        if (url.startsWith(API)) sawAppRequest(url, h, creds, method);
      }
    } catch { /* never get in the app's way */ }
    return pageFetch(input, init); // (the world's own fetch, never the bridge: only the script's own reads go through that)
  }
  try { W.fetch = wrappedFetch; } catch { /* ignore */ }
  // …and the same for anything the app sends with XMLHttpRequest. Only listened to: the request goes out exactly as the app made it.
  try {
    const XP = W.XMLHttpRequest && W.XMLHttpRequest.prototype, open0 = XP && XP.open, set0 = XP && XP.setRequestHeader, send0 = XP && XP.send;
    if (open0 && set0 && send0) {
      const seenX = new WeakMap(); // per request, out of the page's sight (nothing is added to the app's own objects)
      XP.open = function (method, url) { try { const u = String(url || ''); if (/realapp\.com/.test(u)) seenX.set(this, { url: u, m: String(method || 'GET'), h: {} }); else seenX.delete(this); } catch { /* ignore */ } return open0.apply(this, arguments); };
      XP.setRequestHeader = function (k, v) { try { const x = seenX.get(this); if (x) x.h[k] = v; } catch { /* ignore */ } return set0.apply(this, arguments); };
      XP.send = function () { try { const x = seenX.get(this); if (x) { seenX.delete(this); const creds = this.withCredentials ? 'include' : null; seePage(x.url, x.h, creds); if (x.url.startsWith(API)) sawAppRequest(x.url, x.h, creds, x.m); } } catch { /* ignore */ } return send0.apply(this, arguments); };
    }
  } catch { /* never get in the app's way */ }

  /* 1.23.4 — a late start. Real's app takes the browser's fetch ONCE, when its code loads (its bundle uses the node-fetch browser shim:
   * `module.exports = self.fetch`), so the listening above only hears Real's page when Tampermonkey runs the script before Real's code —
   * and Tampermonkey's document-start is only "as fast as possible". Started after it, the panel hears nothing at all: no sign-in, no game
   * feed (the 1.23.4 report: "Real's page asked web.realapp.com ×0" for 45 minutes, while a tab opened earlier worked). Then:
   *  - the answers Real's page reads are still heard (Response.prototype.json / .text are looked up at every call), which finds the game
   *    and tells a late start for sure — never a value, only the address;
   *  - the page is reloaded once, by itself, when that can't disturb anything (`lateReload`), and the panel says plainly what happened. */
  // Real's own reader (see realClient), declared here: the late start below asks for it from the script's first moment
  let realFn = null, realFnTried = 0, realFnWhy = 'not looked for yet', clientOff = 0, clientOkAt = 0, realSigned = () => null; // (realSigned: whether Real's page has its account sign-in — yes / no only)
  const ownStatus = new Map(); // the HTTP status of the reader's own answers (Real's reader drops it when an error's body isn't Real's JSON)
  const clientOk = new Set(), clientNo = new Set(); // path patterns Real answered / refused through it (the same rule as a borrowed sign-in's)
  const ownUrls = new Map(); // the reader's answers are the script's own, not Real's page reading (url → how many in flight)
  const dataHost = host => host === new URL(API).host || /^mobileweb\.realapp\.com$/.test(host); // Real's data (signed in / signed out)
  const pageStart = (() => {
    const o = { ready: '?', app: false, reads: 0, nav: '' };
    try { o.ready = document.readyState; } catch { /* no page */ }
    try { o.app = bridge.on ? bridge.app : Object.keys(W).some(k => /^webpackChunk/.test(k)); } catch { /* no page */ } // Real's code has already run (beside the page: as the page's listener saw it)
    try { o.reads = (performance.getEntriesByType('resource') || []).filter(e => { try { return /fetch|xmlhttprequest/.test(e.initiatorType) && dataHost(new URL(e.name).host); } catch { return false; } }).length; } catch { /* no timing */ }
    try { o.nav = (performance.getEntriesByType('navigation') || [])[0]?.type || ''; } catch { /* no timing */ }
    return o;
  })();
  try { // started late: the game feed Real's page had already loaded is in the browser's own list of what the page loaded (addresses only)
    const feeds = (performance.getEntriesByType('resource') || []).filter(e => /fetch|xmlhttprequest/.test(e.initiatorType) && String(e.name).startsWith(API) && GAME_RE.test(e.name)).sort((a, b) => a.startTime - b.startTime);
    const m = feeds.length ? GAME_RE.exec(feeds[0].name) : null; // (the first, as gameForPath takes it: a game page loads its own feed first)
    if (m) seenGames.push({ id: +m[1], sport: m[2], at: Date.now(), path: location.pathname });
  } catch { /* no timing */ }
  const ownResp = new WeakSet(); // the script's own reads: not Real's page
  // (firstVisibleAt: when the tab was first in front — the page's own start when it was in front from the start, so the 20 s are the page's)
  let lateSeen = 0, lateAct = '', lateTimer = 0, typedAt = 0, firstVisibleAt = (typeof document !== 'undefined' && document.hidden) ? 0 : ((typeof performance !== 'undefined' && +performance.timeOrigin) || Date.now());
  const heardCount = () => pageNet.web + pageNet.mobile; // requests to Real's data heard (pictures and other hosts aside)
  /** The load after a reload of ours (the stored marker, and a reload — or a browser that doesn't say): counted once, helped or not. */
  //  (also the user's own F5 within two minutes of a late load: a reload all the same, and it counts the same way)
  const ourReload = (() => { try { const L0 = gv('lateStart', null), rl = pageStart.nav === 'reload' || !pageStart.nav; if (L0 && rl && ((L0.pending && Date.now() - L0.pending < 90000) || (L0.lastLate && Date.now() - L0.lastLate < 120000))) { const ours = !!(L0.pending && Date.now() - L0.pending < 90000); gs('lateStart', { ...L0, pending: 0, lastLate: 0 }); return { settled: false, ours }; } } catch { /* only a tally */ } return null; })();
  function settleReload(ok) {
    if (!ourReload || ourReload.settled) return;
    ourReload.settled = true;
    try { const L = gv('lateStart', {}) || {}; gs('lateStart', { since: L.since || Date.now(), helped: (L.helped || 0) + (ok ? 1 : 0), failed: (L.failed || 0) + (ok ? 0 : 1), pending: 0, lastLate: L.lastLate || 0 }); } catch { /* only a tally */ }
    if (!ok) setTimeout(() => note('A reload didn\'t fix the late start', `Tampermonkey started the script after Real's page again (page ${pageStart.ready})`), 0);
  }
  /** A request to Real's data heard: the listening is in the way of Real's page after all — no late start (a reload not yet made is called off). */
  function heardRequest() {
    settleReload(true);
    if (!lateSeen) return;
    lateSeen = 0; if (lateTimer) { clearTimeout(lateTimer); lateTimer = 0; }
    try { gs('lateStart', { ...(gv('lateStart', {}) || {}), pending: 0, lastLate: 0 }); } catch { /* only a tally */ }
    lateAct = 'Real\'s page was heard after all';
  }
  function heardAnswer(url, status) {
    if (!url || !/realapp\.com/.test(url)) return;
    let host; try { host = new URL(url).host; } catch { return; }
    if (!dataHost(host)) return; // Real's data only (the same hosts as the requests heard — not its pictures or its own pages)
    if (ownUrls.has(url)) { if (status) ownStatus.set(url, +status); return; } // (the panel's own read through Real's reader — its status kept)
    pageNet.answers++;
    if (url.startsWith(API)) { // the game a page loads, found from its answer when its request went by unheard
      const m = GAME_RE.exec(url);
      if (m && !seenGames.some(x => x.id === +m[1] && x.sport === m[2] && x.path === location.pathname && Date.now() - x.at < 30000)) {
        seenGames.push({ id: +m[1], sport: m[2], at: Date.now(), path: location.pathname });
        if (seenGames.length > 50) seenGames.splice(0, seenGames.length - 50);
      }
    }
    checkLate();
  }
  try {
    const RP = W.Response && W.Response.prototype;
    for (const fn of ['json', 'text']) {
      const f0 = RP && RP[fn];
      if (typeof f0 !== 'function') continue;
      RP[fn] = function () { try { if (!ownResp.has(this)) heardAnswer(String(this.url || ''), this.status); } catch { /* only listening */ } return f0.apply(this, arguments); };
    }
  } catch { /* never get in the app's way */ }
  try { // typing into a field on Real's page: a reload of ours must never cost it (only whether, never what)
    const typed = e => { if (e && e.isTrusted !== false) typedAt = Date.now(); };
    W.addEventListener('beforeinput', typed, { capture: true, passive: true }); W.addEventListener('input', typed, { capture: true, passive: true }); // (typing into a field — no key is listened for)
  } catch { /* no page */ }
  try { document.addEventListener('visibilitychange', () => { if (!document.hidden && !firstVisibleAt) { firstVisibleAt = Date.now(); if (lateSeen) lateReload(); } }); } catch { /* no page */ }
  /** Late for sure: Real's code was running before the script (its webpack global, or its reads already made), or Real's page has read
   *  answers the listening never heard asked for — and nothing of Real's page has been heard (hearing it later calls it off: heardRequest). */
  function checkLate() {
    if (lateSeen || heardCount() > 0) return;
    if (!(pageStart.app || pageStart.reads > 0 || pageNet.answers >= 2)) return;
    lateSeen = Date.now();
    try { gs('lateStart', { ...(gv('lateStart', {}) || {}), lastLate: Date.now() }); } catch { /* only a tally */ }
    settleReload(false);
    lateReload();
  }
  /** The problem log's line about a late start: written once its outcome is final (a reload made, or why not — never one called off). */
  let lateNoted = false;
  function lateNote() {
    if (lateNoted || !lateSeen) return;
    if (/reads through Real's own reader/.test(lateAct)) { lateNoted = true; return; } // (1.24.1: handled — nothing to look into; the report's sign-in line says it)
    lateNoted = true;
    const why = pageNet.answers >= 1 && !heardCount() ? `Real's page read ${pageNet.answers} answer${pageNet.answers > 1 ? 's' : ''} the panel never heard asked for` : pageStart.reads ? `Real's page had already made ${pageStart.reads} reads` : "Real's app was already running";
    note('The panel started after Real\'s page', `${why} when Tampermonkey started the script (page ${pageStart.ready}${pageStart.app && pageNet.answers ? ", Real's app already running" : ''}) — Real's app keeps the browser's fetch from its own start, so the panel can't hear Real's sign-in on this load · ${lateAct || 'not reloaded'}`);
  }
  /** One reload, by itself, when it can't disturb anything: never on the load after a reload (ours or yours — so never twice in a row, and
   *  never a loop), only in the page's first 20 s in front, never after typing into a field, never while a field has the focus, and not in a
   *  browser where reloading hasn't helped (twice without once helping, these 3 days). */
  function lateReload() {
    if (lateAct && lateAct !== 'waiting for the tab to be in front') return;
    lateDecide();
    if (/^not reloaded/.test(lateAct)) lateNote(); // (final: noted now)
  }
  function lateDecide() {
    const L = (x => (x && Date.now() - (x.since || 0) < 3 * 864e5 ? x : { since: Date.now(), helped: 0, failed: 0 }))(gv('lateStart', null));
    const ed = (() => { try { const a = document.activeElement; return !!a && (/^(input|textarea|select)$/i.test(a.tagName) || a.isContentEditable); } catch { return false; } })();
    if (realClient()) { lateAct = "not reloaded: it reads through Real's own reader"; return; }
    if (pageStart.nav === 'reload' || ourReload) { lateAct = ourReload?.ours ? "not reloaded: the panel's own reload didn't help" : "not reloaded: a reload didn't help (this load was itself one)"; return; }
    if (L.failed >= 2 && !L.helped) { lateAct = "not reloaded: reloading hasn't helped in this browser"; return; }
    if (typedAt || ed) { lateAct = 'not reloaded: there was typing on the page'; return; }
    if (typeof document !== 'undefined' && document.hidden) { lateAct = 'waiting for the tab to be in front'; return; }
    if (!firstVisibleAt || Date.now() - firstVisibleAt > 20000) { lateAct = 'not reloaded: the page had been open a while'; return; }
    lateAct = 'reloaded once to start in time';
    gs('lateStart', { ...L, pending: Date.now() });
    // (900 ms when Real's page has already read an answer the panel never heard asked for; when only Real's code was there first, 2.5 s for
    // a request of Real's page to prove it otherwise — heardRequest calls the reload off)
    lateTimer = setTimeout(() => {
      lateTimer = 0;
      if (!lateSeen) return; // (called off: Real's page was heard after all)
      if (typedAt) { lateAct = 'not reloaded: there was typing on the page'; gs('lateStart', { ...L, pending: 0 }); lateNote(); return; }
      lateNote(); diagFlush(); // (the note and the request count go with it)
      try { W.location.reload(); } catch { /* the panel says so instead */ }
    }, pageNet.answers >= 1 ? 900 : 2500);
  }
  bridge.ready = true; for (const m of bridge.q.splice(0)) fromPage(m); // (what Real's page did before the script was set up)
  checkLate();
  /** What to do about a late start: reload — or, where a reload has already failed to help, reload to try again and send the report. One
   *  wording for the waiting screen, the paused line, the error and a game the panel can't look up (`what`: what the panel can't do). */
  const lateFailed = () => /didn't help|hasn't helped/.test(lateAct);
  const lateTxt = (what = 'hear Real\'s sign-in') => `Tampermonkey started the panel after Real's page had already loaded${lateFailed() ? ', even after a reload' : ''}, so the panel can't ${what} on this tab. ${lateFailed() ? 'Reload the page (F5) to try again — if it keeps happening, send the 🔧 report.' : 'Reload the page (F5) and it starts in time.'}`;

  let nudgedAt = 0, pathAt = 0; // pathAt: when the page's address last changed
  /** Real's sign-in on the page runs out now and then and is only renewed when Real's own app asks for something. This sends the app
   *  the events a return to the window would (at most every 20 seconds). Checked on Real's own pages (1.21): the app does not answer
   *  them — it reads again when you move between its pages or tabs, or come back to the browser tab after a while — so a lapse can
   *  last minutes; the panel says so (see liveCheck and pausedFor) and catches up the moment the app asks for anything again. */
  const nudgeApp = () => {
    if (Date.now() - nudgedAt < 20000 || Date.now() - pathAt < 6000 || W.document?.hidden) return;
    nudgedAt = Date.now();
    try { const E = W.Event || Event; W.dispatchEvent(new E('focus')); W.document.dispatchEvent(new E('visibilitychange')); W.dispatchEvent(new E('online')); } catch { /* only a nudge */ }
  };
  const waitForFreshHeaders = (ms = 12000) => new Promise(res => {
    const t = setTimeout(res, ms);
    headerWaiters.push(() => { clearTimeout(t); res(); });
    nudgeApp();
  });
  /** Resolves true once Real hands the page a fresh sign-in, false if it doesn't within ms. */
  const headersBack = ms => new Promise(res => {
    if (canRead()) { res(true); return; }
    let done = false, poll = 0; const end = ok => { if (done) return; done = true; clearTimeout(t); clearTimeout(poll); res(ok); };
    const t = setTimeout(() => end(false), ms);
    const look = () => { if (done) return; if (canRead()) end(true); else poll = setTimeout(look, 5000); }; poll = setTimeout(look, 5000); // (Real's own reader back after its minute aside)
    headerWaiters.push(() => end(true)); nudgeApp();
  });

  // Be gentle with Real's server: requests are spaced out, and if it says "slow down" (429) we wait and retry.
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let nextSlot = 0;
  async function throttle(gap = 200) {
    const now = Date.now();
    const at = Math.max(now, nextSlot);
    nextSlot = at + gap;
    if (at > now) await sleep(at - now);
  }

  /** GET from Real's data server with the app's headers. Read-only, never anything that changes your account. */
  /** How long one of the script's reads may take (the answer and its body) before it is given up — a connection that stalls after the
   *  computer sleeps or the network changes must never hold the live check (or a reading) up for good. */
  const READ_LIMIT = 25000;
  const withLimit = (p, onLate) => { let t; return Promise.race([Promise.resolve(p).finally(() => clearTimeout(t)), new Promise(res => { t = setTimeout(() => { try { onLate(); } catch { /* only a note */ } res(null); }, READ_LIMIT); })]); };
  /* 1.23.6 — Real's own reader. When the panel has no sign-in of Real's to read with (Tampermonkey started it after Real's page, so it
   * never heard one — the "still giving me issues" after 1.23.5 — or the one it heard has run out), it reads through the function Real's
   * own page reads with: Real's code puts Real's sign-in on each read itself (a fresh one every time), so the panel never sees, keeps or
   * makes one. Found once in Real's own code (its webpack modules: the one that sends Real's request and session headers), GET only,
   * spaced and pooled like every read. Falls back to waiting for Real's page (as before) when it can't be found or Real refuses it. */
  // (its state — realFn, clientOff, clientOk / clientNo, ownUrls — is declared with the late start's, which uses it from the script's start)
  function realClient() {
    if (realFn) return Date.now() - clientOff < 60000 ? null : realFn;
    if (Date.now() - realFnTried < 30000) return null; // (looked for at most every 30 s)
    realFnTried = Date.now();
    if (bridge.on) { // beside the page: the page's listener looks for it there (it answers at once)
      bridge.found = null; toPage({ t: 'find' });
      if (bridge.found && bridge.found.ok) { realFn = bridgeRead; realFnWhy = 'found'; realSigned = () => { bridge.found = null; toPage({ t: 'find' }); return bridge.found ? !!bridge.found.signed : null; }; return realFn; } // (asked afresh each time: the listener answers at once)
      realFnWhy = bridge.found ? String(bridge.found.why || 'not found') : "the listener in Real's page didn't answer";
      return null;
    }
    try {
      const key = Object.keys(W).find(k => /^webpackChunk/.test(k)), arr = key && W[key];
      if (!arr || typeof arr.push !== 'function') { realFnWhy = "Real's code isn't loaded yet"; return null; }
      let req = null;
      arr.push([['realPredictor' + Date.now()], {}, r => { req = r; }]); // (webpack hands its require to a chunk's start-up function — nothing is added)
      if (typeof req !== 'function' || !req.m) { realFnWhy = "Real's code didn't hand its modules over"; return null; }
      const has = (f, ...w) => { try { const t = Function.prototype.toString.call(f); return w.every(x => t.includes(x)); } catch { return false; } };
      // 1.23.9 — the store Real's page reads with (module: `new ApiDalStore(ApiEndpoint, { publicUrl: MobileWebApiEndpoint })`): its dals'
      // Get adds Real's WHOLE sign-in — the account part (real-auth-info) as well as the request and session parts. Calling the bare request
      // function under it (1.23.6–1.23.8) left the account part out, and Real answered 401 (the report's "Real refused a read … through
      // Real's own reader"). The store also picks Real's signed-out server for a page that isn't signed in, as Real's page does.
      for (const id of Object.keys(req.m)) {
        if (!has(req.m[id], 'ApiEndpoint', 'publicUrl', 'MobileWebApiEndpoint')) continue;
        let ex = null; try { ex = req(id); } catch { continue; }
        for (const k of Object.keys(ex || {})) {
          const st = ex[k];
          if (st && typeof st === 'object' && typeof st.GetUrl === 'function' && st.Game && typeof st.Game.Get === 'function') {
            realFn = (url, o = {}) => st.Game.Get(String(url).replace(/^https:\/\/(web|mobileweb)\.realapp\.com/, ''), o.signal ? { signal: o.signal } : {});
            realSigned = () => { try { return !!st.HasAuthInfo; } catch { return null; } };
            realFnWhy = 'found'; return realFn;
          }
        }
      }
      realFnWhy = "Real's reader wasn't found in its code";
    } catch (e) { realFnWhy = `Real's reader couldn't be looked for (${String(e && e.message || e).slice(0, 60)})`; }
    return null;
  }
  /** Can the panel read Real now: a sign-in heard from Real's page, or Real's own reader. */
  const canRead = () => !!appHeaders || !!realClient();
  async function realGetApp(path, fn, tries = 0) {
    const pat = path.split('?')[0].replace(/\d+/g, '#'), url = API + path;
    await throttle();
    netTally('GET', realSigned() === false ? 'mobileweb.realapp.com' : new URL(API).host); // (only ever GET; Real's store reads its signed-out server for a page that isn't signed in)
    let timedOut = false;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, late = () => { timedOut = true; ctl?.abort(); note('Real didn\'t answer in time', `${pat} — given up after ${READ_LIMIT / 1000} s (through Real's own reader)`); };
    const alt = 'https://mobileweb.realapp.com' + path, mark = u => ownUrls.set(u, (ownUrls.get(u) || 0) + 1); // (the store may read Real's signed-out server instead)
    mark(url); mark(alt); ownStatus.delete(url); ownStatus.delete(alt);
    let j = null, st = 0, err = null;
    try { j = await withLimit(fn(url, { method: 'GET', ...(ctl ? { signal: ctl.signal } : {}) }), late); }
    catch (e) { err = e; st = +(e && e.statusCode) || ownStatus.get(url) || ownStatus.get(alt) || 0; } // (an error whose body isn't Real's JSON: its status from the answer itself)
    finally { setTimeout(() => { for (const u of [url, alt]) { const n = (ownUrls.get(u) || 1) - 1; if (n > 0) ownUrls.set(u, n); else { ownUrls.delete(u); ownStatus.delete(u); } } }, 2000); }
    if (timedOut || (err && ctl?.signal.aborted)) return null; // (given up: neither answered nor refused)
    if (st === 429) {
      if (tries >= 3) { note('Real rate limit', pat); return null; }
      const wait = 1500 * 2 ** tries; nextSlot = Math.max(nextSlot, Date.now() + wait); await sleep(wait);
      return realGetApp(path, fn, tries + 1);
    }
    if (st === 401 || st === 403) {
      pageNet.refused++; pageNet.lastRefused = Date.now(); clientNo.add(pat);
      // the borrowed sign-in's rule: only ONE kind of read that never answered, refused within a minute of an answered read, is that endpoint
      // refusing (kept); anything else — a kind it answered before, a second kind since the last answer, or no answer for a minute (a page
      // Real hasn't signed in) — means Real isn't signing this tab in: set aside for a minute, and the read says so ('no-headers')
      const keep = Date.now() - clientOkAt < 60000 && !clientOk.has(pat) && clientNo.size < 2;
      note(keep ? 'Real refused one read' : 'Real refused a read', `${st} ${pat} · through Real's own reader${keep ? ' (kept: Real answered it a moment ago)' : ' — set aside for a minute'}`);
      if (keep) return null;
      clientOff = Date.now(); clientNo.clear();
      throw new Error('no-headers');
    }
    if (err) { // not Real's answer (a page in between, a network error): spaced a little further, never counted as answered
      note('Real read failed', `${st || errLine(err)} ${pat} · through Real's own reader`);
      if (st >= 500 || !st) nextSlot = Math.max(nextSlot, Date.now() + 1500);
      return null;
    }
    clientOk.add(pat); clientNo.clear(); clientOkAt = Date.now();
    return j;
  }
  async function realGetRaw(path, { retry = true, tries = 0 } = {}) {
    if (!appHeaders) { const fn = realClient(); if (fn) return realGetApp(path, fn, tries); } // (no sign-in heard: Real's own reader)
    if (!appHeaders) await waitForFreshHeaders(12000);
    if (!appHeaders) throw new Error('no-headers');
    const used = appHeaders, usedAt = appHeadersAt, pat = path.split('?')[0].replace(/\d+/g, '#');
    await throttle();
    // Only ever GET: the script reads, it never posts, votes, comments or touches predictions/wagers.
    netTally('GET', new URL(API).host);
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, late = () => { ctl?.abort(); note('Real didn\'t answer in time', `${pat} — given up after ${READ_LIMIT / 1000} s`); };
    const credsUsed = appCreds;
    const r = await withLimit(nativeFetch(API + path, { method: 'GET', headers: used, ...(credsUsed ? { credentials: credsUsed } : {}), ...(ctl ? { signal: ctl.signal } : {}) }).catch(e => { if (ctl?.signal.aborted) return null; throw e; }), late);
    if (!r) return null;
    try { ownResp.add(r); } catch { /* (not Real's page reading) */ }
    if (r.status === 429) {
      if (tries >= 3) { note('Real rate limit', path.split('?')[0].replace(/\d+/g, '#')); return null; }
      const after = +r.headers.get('retry-after');
      const wait = after > 0 ? Math.min(after * 1000, 15000) : 1500 * 2 ** tries;
      nextSlot = Math.max(nextSlot, Date.now() + wait); // everyone waits, not just this request
      await sleep(wait);
      return realGetRaw(path, { retry, tries: tries + 1 });
    }
    if (r.status === 401 || r.status === 403) pageNet.refused++, pageNet.lastRefused = Date.now();
    // 1.23.4 — one endpoint refusing isn't the sign-in expiring: a sign-in Real accepted within the last minute, and under ~4½ minutes old, is
    // kept (only this read is refused). Throwing it away there left the panel "waiting for Real's sign-in" until Real's page was used again.
    if (r.status === 401 || r.status === 403) { if (refusedWith !== used) { refusedWith = used; refusedPats = new Set(); } refusedPats.add(pat); }
    // (only ONE endpoint that never answered with this sign-in: a read it answered before now refused, or a second endpoint refused too, means
    // the sign-in itself has run out — dropped as before, and the live lines say they're paused)
    const keepSign = (r.status === 401 || r.status === 403) && retry && !credsUsed && signOkWith === used && Date.now() - signOkAt < 60000 && Date.now() - usedAt < 270000 && refusedPats.size < 2 && !okPats.has(pat);
    if ((r.status === 401 || r.status === 403) && credsUsed) { credsFailed++; if (appCreds === credsUsed && appHeaders === used) { appHeaders = null; appCreds = null; } } // (cookies weren't Real's sign-in after all: back to waiting for its headers)
    if (r.status === 401 || r.status === 403) { // what refused, and how old the sign-in was — never the sign-in itself
      const ct = String(r.headers?.get?.('content-type') || ''), what = /json/i.test(ct) ? "Real's own answer" : `not Real's JSON (${ct.split(';')[0] || 'no type'})`;
      const age = Math.round((Date.now() - usedAt) / 1000); // (Real's sign-in lasts about five minutes: an older one refused is just expired — only a younger one, or a fresh one refused too, is worth a note)
      if (!keepSign && (age < 270 || !retry)) note('Real refused a read', `${r.status} ${pat} · ${what} · the sign-in was ${age} s old${retry ? '' : ' · a fresh one was refused too'}`);
    }
    if (keepSign) { note('Real refused one read', `${r.status} ${pat} · the sign-in kept (Real accepted it ${Math.round((Date.now() - signOkAt) / 1000)} s ago)`); return null; }
    if ((r.status === 401 || r.status === 403) && retry) {
      // The token expired: wait for the app's next request to hand us a new one.
      if (appHeaders === used && realClient()) appHeaders = null; // (Real's own reader carries on at once)
      else if (appHeaders === used) { appHeaders = null; await waitForFreshHeaders(15000); } // (tests shorten this exact wait)
      return realGetRaw(path, { retry: false, tries });
    }
    if (!r.ok) { note('Real read failed', `${r.status} ${pat}`); return null; }
    if (signOkWith !== used) okPats = new Set();
    signOkAt = Date.now(); signOkWith = used; okPats.add(pat); if (refusedWith === used) refusedPats = new Set();
    return withLimit(r.json().catch(e => { if (ctl?.signal.aborted) return null; note('Real sent something that isn\'t JSON', pat); return null; }), late);
  }

  /** Runs async jobs a few at a time, so we don't flood Real's server. */
  async function pool(jobs, n = 2) {
    const out = new Array(jobs.length);
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => {
      while (i < jobs.length) { const k = i++; try { out[k] = await jobs[k](); } catch (e) { out[k] = null; if (!/cancelled/.test(e && e.message)) note('A read step crashed', errLine(e)); } }
    }));
    return out;
  }

  /* ================================================================== */
  /*  Collect everything Real has on a game, then boil it down to text    */
  /* ================================================================== */

  const ENDED = /final|closed|complete|cancel|postpon|abandon|forfeit|suspend/i;
  const isEnded = g => !!g && (ENDED.test(g.status || '') || g.isClosed === true || !!g.gameEndDateTime || !!g.closedAt);
  const isLive = g => !!g && !isEnded(g) && /progress|live|half|period|inning|quarter/i.test(g.status || '');

  const num = v => (v === null || v === undefined || v === '' ? null : +v);
  const fmtOdds = o => (o === null || o === undefined ? '' : (+o > 0 ? '+' + +o : String(+o)));
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const textOfNodes = nodes => (nodes || []).map(n => (n.text ? n.text : n.children ? textOfNodes(n.children) : '')).join(' ');
  const pname = p => (p ? (p.displayName || [p.firstName, p.lastName].filter(Boolean).join(' ') || p.label || '') : '');

  const SCORE_SPORTS = new Set(['soccer', 'nhl', 'mlb', 'ncaabb']); // low-scoring: every score changes the game, so in-game predictions follow the score
  const FOLLOW_SPORTS = new Set([...SCORE_SPORTS, 'nfl', 'ncaaf']);   // football too: a touchdown or field goal changes the game
  const INDIVIDUAL = new Set(['ufc', 'tennis', 'golf']); // the two "teams" are fighters / players (golf: a whole field)
  const PLAYERS_PER_TEAM = { nfl: 14, ncaaf: 14, soccer: 11, nhl: 10, mlb: 10, ncaabb: 10 };
  const DEEP_GAMES = 4;      // recent games per team shown in full (period scores + box scores)
  const DVP_GAMES = 10;      // recent games per team read to work out defense vs each position
  const FLOW_GAMES = 20;     // games per team (this season + last) read minute by minute for GAME FLOW
  const SPLIT_PLAYERS = 12;  // players who get home/away and vs-this-opponent splits (prop players first)
  const BRIEF_MAX = 600000;  // characters (~170k tokens; every model here reads 1M). Nothing is cut to save cost: only a briefing past this loses the tail of its player logs, and that is noted in the problem log

  /* ---------- game flow from Real's momentum feed (score at every point of the game, who was pushing, scoring times) */
  const LOW_SCORING = new Set(['soccer', 'nhl', 'mlb', 'ncaabb', 'nfl', 'ncaaf']); // where "who scored first" matters
  const PERIODS = { nba: 4, wnba: 4, ncaaw: 4, nfl: 4, ncaaf: 4, ncaam: 2, soccer: 2, nhl: 3, mlb: 9, ncaabb: 9, tennis: 3 };
  /** Boils one game's momentum feed down to a small summary (kept forever once the game is over). `sport` tells where regulation ends
   *  when Real labels the overtime like a period ("P4" in hockey, "Q5", the "10th" inning): after REG_PERIODS of them. */
  function flowSummary(j, sport) {
    const m = j && j.momentumInfo, g = j && j.game;
    if (!m || !g) return null;
    const fr = (m.scrubFrames || []).map(f => ({ x: +f.x, a: +f.awayScore || 0, h: +f.homeScore || 0 })).filter(f => Number.isFinite(f.x)).sort((p, q) => p.x - q.x);
    if (fr.length < 2) return null;
    const ax = (m.momentumAxis || []).map(a => ({ l: String(a.label || ''), x: +a.x / 100 })).filter(a => Number.isFinite(a.x)).sort((p, q) => p.x - q.x);
    const ht = ax.find(a => a.l === 'HT');
    const bounds = ht ? [0, ht.x] : ax.map(a => a.x);
    const labels = ht ? ['H1', 'H2'] : ax.map(a => a.l);
    if (!bounds.length) return null;
    // the score at x: Real writes each frame's x to 3 decimals ('0.308' for minute 20 of 65) but the axis exactly (0.307692), so a frame up
    // to half a thousandth past x is the one at x — never the next (frames are a minute or a half-inning apart: a hundredth or so of the axis)
    const at = x => { let s = { a: 0, h: 0 }; for (const f of fr) { if (f.x <= x + 5e-4 + 1e-9) s = f; else break; } return [s.a, s.h]; };
    // baseball: a frame is a half-inning — the score once it is over, the first one the top of the 1st — and an inning's axis mark sits on its
    // top half's frame, so the score after an inning is the frame half an inning before the next inning's mark (Real's MLB games on file:
    // the away side's runs always land on the even frames, the home side's on the odd; the mark itself would add the next top half's runs)
    const half = (sport === 'mlb' || sport === 'ncaabb') && !ht && ax.length >= 2 && ax[1].x > ax[0].x ? (ax[1].x - ax[0].x) / 2 : 0;
    const last = fr[fr.length - 1];
    const fin = [g.awayTeamScore != null ? +g.awayTeamScore : last.a, g.homeTeamScore != null ? +g.homeTeamScore : last.h];
    const cum = bounds.map((b, i) => (i === 0 ? [0, 0] : at(b - half))).concat([fin]);
    // momentum: average of Real's momentum line per period (positive = home side on top)
    const pts = (m.momentum || []).map(q => ({ x: +q.x, y: +q.y })).filter(q => Number.isFinite(q.x) && Number.isFinite(q.y));
    const mo = bounds.map((b, i) => { const e = i + 1 < bounds.length ? bounds[i + 1] : 2; const ys = pts.filter(q => q.x >= b && q.x < e).map(q => q.y); return ys.length ? +(ys.reduce((x, y) => x + y, 0) / ys.length).toFixed(2) : null; });
    // the scoreline as it moved: who scored first, biggest lead each way
    let first = null, maxA = 0, maxH = 0, prev = [0, 0];
    for (const f of fr.concat([{ a: fin[0], h: fin[1] }])) {
      if (!first && (f.a > prev[0] || f.h > prev[1])) first = f.h > prev[1] && !(f.a > prev[0]) ? 'h' : f.a > prev[0] && !(f.h > prev[1]) ? 'a' : null;
      maxA = Math.max(maxA, f.a - f.h); maxH = Math.max(maxH, f.h - f.a); prev = [f.a, f.h];
    }
    // scoring events: [minute (when Real gives a clock), side, period, type letter, how far into that period 0–1]
    const ev = (m.momentumEvents || []).filter(e => /goal|touchdown|field ?goal|safety/i.test(e.type || '')).map(e => {
      const x = +e.x;
      let k = 0; while (k + 1 < bounds.length && x >= bounds[k + 1] - 1e-6) k++;
      const span = (k + 1 < bounds.length ? bounds[k + 1] : 1) - bounds[k];
      const q = Number.isFinite(x) && span > 0 ? +((x - bounds[k]) / span).toFixed(3) : null;
      const per = +e.period || (q != null && q > 1.001 ? bounds.length + 1 : k + 1);
      return [e.totalTimeSec != null ? Math.round(+e.totalTimeSec / 60) : null, e.teamId === g.homeTeamId ? 'h' : 'a', per, String(e.type || '')[0], q];
    });
    // minute by minute: the score at every 1/16 of regulation (overtime excluded), momentum per eighth, the latest run. Regulation ends
    // at an overtime label (OT, SO, ET), at full time (soccer's FT), else at the start of the period after the sport's last (Real's
    // momentum axis calls hockey's overtime "P4": P1–P3 are regulation, and the 1/16 grid is 60 minutes, not 65)
    const P = REG_PERIODS[sport];
    const otLab = ax.find(a => /^(OT|SO|ET|\d+OT)/i.test(a.l)), pLab = !ht && P && ax.length > P ? ax[P] : null; // (whichever comes first: Real may call overtime "P4" and the shoot-out "SO")
    const regLab = otLab && pLab ? (otLab.x <= pLab.x ? otLab : pLab) : otLab || (ht ? ax.find(a => /^FT$/i.test(a.l)) : pLab);
    const regEnd = regLab && regLab.x > 0 && regLab.x <= 1 ? regLab.x - (regLab.x < 1 ? half : 0) : 1; // (baseball's extra innings: the frame after the 9th's bottom half)
    const tl = Array.from({ length: 17 }, (_, k) => (k === 0 ? [0, 0] : at((k / 16) * regEnd)));
    const ms = Array.from({ length: 8 }, (_, k) => { const b0 = (k / 8) * regEnd, b1 = ((k + 1) / 8) * regEnd, ys = pts.filter(q => q.x >= b0 && q.x < b1).map(q => q.y); return ys.length ? +(ys.reduce((x, y) => x + y, 0) / ys.length).toFixed(2) : null; });
    const xNow = +(last.x / regEnd).toFixed(3);
    const back = at(last.x - 0.1 * regEnd), run10 = [last.a - back[0], last.h - back[1]];
    return { a: g.awayTeamId, h: g.homeTeamId, t: g.dateTime, lab: labels, cum, fin, mo, first, maxA, maxH, ev, tl, ms, xNow, run10, fv: FLOW_FIX };
  }
  /** (1.25 review) flowSummary's version, kept on each summary: regulation's end by the period count and Real's 3-decimal frames. A summary
   *  saved before it (no fv) that this changes is read once more when a reading needs it (flowStale): a game with more periods than
   *  regulation (its 1/16 timeline had the overtime in it), and the sports whose period starts or 1/16 grid fall between Real's frames
   *  (NBA: every other 1/16 a minute early; hockey: the score after the 2nd; baseball: most innings' ends missed their bottom half).
   *  Football, men's and women's college basketball, the WNBA and soccer land on exact values — theirs stay (a soccer half-time that
   *  rounds up moves a goal only in the last added minute of the 1st half). Built from period scores (coarse) or none: nothing to change. */
  const FLOW_FIX = 1;
  const FLOW_ROUND = new Set(['nba', 'nhl', 'mlb', 'ncaabb']);
  const flowStale = (sm, sport) => !!sm && !sm.none && !sm.coarse && !sm.fv && Array.isArray(sm.lab) && (sm.lab.length > (REG_PERIODS[sport] || 99) || FLOW_ROUND.has(sport));
  /** Same shape as flowSummary, built from period-by-period scores (and the clock when live) — for games where Real has no
   *  minute-by-minute feed (college football, some others). Scoring is spread evenly within each period, so it's coarser. */
  const REG_PERIODS = { nba: 4, wnba: 4, ncaaw: 4, ncaam: 2, nfl: 4, ncaaf: 4, nhl: 3, soccer: 2, mlb: 9, ncaabb: 9 };
  const PERIOD_MIN = { nba: 12, wnba: 10, ncaaw: 10, ncaam: 20, nfl: 15, ncaaf: 15, nhl: 20, soccer: 45 };
  function periodSummary(stats, game, sport) {
    const per = (stats?.gameBoxScore?.periods || []).filter(p => p.awayTeamScore != null && p.homeTeamScore != null && !/^[a-z]$/i.test(String(p.label ?? '').trim())); // (baseball's "H" and "E" rows are hits and errors, not innings)
    const P = REG_PERIODS[sport];
    if (!per.length || !P || !game) return null;
    const ended = isEnded(game), p = Math.max(1, Math.min(P, +game.period || per.length));
    const reg = per.slice(0, ended ? P : p), lens = reg.map(() => 1); // live: only the periods played so far
    let xNow = 1;
    if (!ended) {
      const pm = PERIOD_MIN[sport], rem = (+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60;
      const part = pm ? Math.max(0.02, Math.min(1, 1 - rem / pm)) : 1;
      xNow = Math.min(1, (p - 1 + part) / P);
      if (lens.length) lens[lens.length - 1] = Math.max(0.02, xNow * P - (lens.length - 1));
    }
    const cum = [[0, 0]];
    for (const q of reg) { const l = cum[cum.length - 1]; cum.push([l[0] + (+q.awayTeamScore || 0), l[1] + (+q.homeTeamScore || 0)]); }
    const at = x => { const k = x * P, i = Math.max(0, Math.min(reg.length - 1, Math.floor(k))); if (k >= reg.length - 1 + lens[reg.length - 1]) return cum[reg.length]; const w = Math.max(0, Math.min(1, (k - i) / lens[i])); return [cum[i][0] + (cum[i + 1][0] - cum[i][0]) * w, cum[i][1] + (cum[i + 1][1] - cum[i][1]) * w]; };
    const fin = [+game.awayTeamScore || 0, +game.homeTeamScore || 0];
    const tl = Array.from({ length: 17 }, (_, k) => (k === 0 ? [0, 0] : at(Math.min(k / 16, xNow))));
    let maxA = 0, maxH = 0;
    for (const c of cum.concat([fin])) { maxA = Math.max(maxA, c[0] - c[1]); maxH = Math.max(maxH, c[1] - c[0]); }
    return { a: game.awayTeamId, h: game.homeTeamId, t: game.dateTime, lab: reg.map(q => q.label), cum: cum.slice(0, reg.length).concat([fin]), fin, mo: [], first: null, maxA, maxH, ev: [], tl, ms: [], xNow: +xNow.toFixed(3), run10: null, coarse: true };
  }

  /* ---------- play by play: Real's "All plays" feed (every shot, free throw, turnover, hit, pass, rush… with the clock),
     boiled down per side and per period — attempts of every kind, makes and misses, scoring droughts, runs, Real's play ratings. */
  const PBP_GAMES = 6;     // each side's most recent games read play by play
  const PBP_MORE = { mlb: 10, ncaabb: 10 }; // baseball: more games, so results against left- and right-handed pitching have a sample
  const TENNIS_MATCHES = 8; // each player's most recent matches read point by point (serve and return numbers)
  const FEED = view => `feed?version=2&view=${view}&viewFrame=default`;
  /** Real's label for a part of the game, as words: "1st" → "1st half" in men's college basketball, "1st quarter" in the NBA,
   *  "1st period" in hockey; "5" → "5th inning"; "H1" → "1st half". (In a sentence "after the 1st" reads as a quarter.) */
  function partWord(lab, sport) {
    const x = String(lab ?? '').trim(), REG = REG_PERIODS[sport] || 0, nth = n => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
    let m;
    if ((m = /^(\d+)(st|nd|rd|th)$/i.exec(x))) return REG ? `${x} ${REG === 2 ? 'half' : REG === 4 ? 'quarter' : REG === 3 ? 'period' : REG === 9 ? 'inning' : 'part'}` : x; // (tennis, UFC, golf: as Real writes it)
    if ((m = /^end\s+(?:of\s+(?:the\s+)?)?(\d+(?:st|nd|rd|th))$/i.exec(x))) return `end of the ${partWord(m[1], sport)}`;
    if ((m = /^H([12])$/i.exec(x))) return `${nth(+m[1])} half`;
    if ((m = /^Q([1-4])$/i.exec(x))) return `${nth(+m[1])} quarter`;
    if ((m = /^P([1-3])$/i.exec(x))) return `${nth(+m[1])} period`;
    if (/^\d+$/.test(x) && REG === 9) return `${nth(+x)} inning`;
    return x;
  }
  /** A part's label in a list or a header: a bare ordinal ("1st", "End 2nd") gets its word, anything else stays as Real writes it. */
  const partName = (lab, sport) => (/^(?:end\s+(?:of\s+(?:the\s+)?)?)?\d+(?:st|nd|rd|th)$/i.test(String(lab ?? '').trim()) ? partWord(String(lab).trim(), sport) : lab);
  const OT_MIN = { nba: 5, wnba: 5, ncaam: 5, ncaaw: 5, nhl: 5, nfl: 10, ncaaf: 15, soccer: 15 };
  const clockUp = gv('clockUp', {}); // sport → true once a live game shows Real's clock counting up (minutes played, not minutes left)
  const countsUp = sport => sport === 'soccer' || clockUp[sport] === true;
  /** Minutes into the game when a play (or the game clock) happened. */
  function playMinute(p, sport) {
    const pm = PERIOD_MIN[sport], regP = REG_PERIODS[sport];
    if (!pm || !regP) return null;
    const per = +p.period || 1, rem = (+p.timeRemainingMinutes || 0) + (+p.timeRemainingSeconds || 0) / 60;
    if (sport === 'soccer') return rem; // soccer's clock counts up
    const ot = OT_MIN[sport] || pm, len = per <= regP ? pm : ot, start = per <= regP ? (per - 1) * pm : regP * pm + (per - regP - 1) * ot;
    return start + Math.max(0, len - rem);
  }
  const DROUGHT_MIN = 3; // a "drought" = this many minutes or more without scoring (basketball)
  function pbpSummary(j, sport) {
    const g = j && j.game, P = (j && j.plays) || [];
    if (!g || !P.length) return null;
    const plays = P.filter(p => p.type !== 'Period').sort((x, y) => (+x.sequence || 0) - (+y.sequence || 0));
    const sideOf = p => (p.teamId === g.homeTeamId ? 'h' : p.teamId === g.awayTeamId ? 'a' : null);
    const regP = REG_PERIODS[sport] || 1, maxP = Math.max(regP, ...plays.map(p => +p.period || 1));
    const arr = () => Array(maxP).fill(0);
    const hoops = HOOPS.has(sport), foot = sport === 'nfl' || sport === 'ncaaf';
    const S = {};
    for (const s of ['a', 'h']) {
      S[s] = { c: {}, pts: arr(), v: {} }; // c: play type → count per period; v: play type → [count, Real rating sum]
      if (hoops) Object.assign(S[s], { fgm: arr(), fga: arr(), tpm: arr(), tpa: arr(), ftp: arr(), ftt: arr() });
      if (foot) Object.assign(S[s], { ryd: arr(), pyd: arr() });
    }
    const scoring = []; // [minute, side, points]
    const pl = {};      // player id → play type → [count, Real rating sum]
    for (const p of plays) {
      const s = sideOf(p);
      if (!s) continue;
      const k = Math.min(maxP, Math.max(1, +p.period || 1)) - 1, t = String(p.type || 'Other'), pts = +p.points || 0, val = Math.round((+p.value || 0) * 10) / 10;
      (S[s].c[t] ||= arr())[k]++;
      const vv = (S[s].v[t] ||= [0, 0]); vv[0]++; vv[1] = Math.round((vv[1] + val) * 10) / 10;
      if (pts > 0) { S[s].pts[k] += pts; const mi = playMinute(p, sport); if (mi != null) scoring.push([+mi.toFixed(2), s, pts]); }
      if (hoops) {
        const x = S[s];
        if (t === 'FieldGoalMade') { x.fgm[k]++; x.fga[k]++; if (pts === 3) { x.tpm[k]++; x.tpa[k]++; } }
        else if (t === 'FieldGoalMissed') { x.fga[k]++; if (+p.distance >= 22) x.tpa[k]++; }
        else if (t === 'FreeThrows') { x.ftt[k]++; x.ftp[k] += pts; } // one entry per trip to the line
      }
      if (foot && Number.isFinite(+p.distance)) { if (t === 'Rush') S[s].ryd[k] += +p.distance; else if (t === 'PassCompleted') S[s].pyd[k] += +p.distance; }
      if (p.primaryPlayerId) { const q = ((pl[p.primaryPlayerId] ||= {})[t] ||= [0, 0]); q[0]++; q[1] = Math.round((q[1] + val) * 10) / 10; }
    }
    const out = { a: g.awayTeamId, h: g.homeTeamId, P: maxP, S, pl, ended: isEnded(g) };
    // (stateExtras also gets Real's 'Period' plays — the end of each half carries its last added minute, 45:4 / 90:12 — when they have a place in the order)
    const all = STATE_CK[sport] ? P.filter(p => p.type !== 'Period' || (p.sequence != null && Number.isFinite(+p.sequence))).sort((x, y) => (+x.sequence || 0) - (+y.sequence || 0)) : null;
    try { Object.assign(out, pbpExtras(all ? Object.assign(plays.slice(), { all }) : plays, g, sport)); } catch (e) { note('Play-by-play detail could not be read', errLine(e)); }
    if (STATE_CK[sport]) out.stv = 1; // (1.25: read with the score states — set even when they couldn't be read, so a saved game is never asked for again because of it)
    if (PBP_V[sport]) out.pv = PBP_V[sport]; // (1.26: the sport's summary version — stamped even when the extras couldn't be read, as stv is)
    // scoring droughts, runs and the last minutes (basketball): from every scoring play's clock time
    if (hoops && scoring.length) {
      const regEnd = regP * PERIOD_MIN[sport], end = out.ended ? regEnd : Math.min(regEnd, playMinute(g, sport) ?? regEnd);
      const dr = {}, run = { a: 0, h: 0 }, late = { a: 0, h: 0 }, lastAt = {};
      for (const s of ['a', 'h']) {
        const times = scoring.filter(x => x[1] === s && x[0] <= regEnd).map(x => x[0]);
        const gaps = []; let prev = 0;
        for (const t of times) { gaps.push(t - prev); prev = t; }
        gaps.push(Math.max(0, end - prev));
        dr[s] = [+Math.max(...gaps).toFixed(1), gaps.filter(x => x >= DROUGHT_MIN).length, +(end / Math.max(1, times.length)).toFixed(2)]; // longest, how many 3+ min, avg minutes between scores
        lastAt[s] = times.length ? times[times.length - 1] : 0;
        late[s] = scoring.filter(x => x[1] === s && x[0] > regEnd - 4 && x[0] <= regEnd).reduce((a, x) => a + x[2], 0);
      }
      let cur = null, n = 0;
      for (const [, s, pts] of scoring) { if (s === cur) n += pts; else { cur = s; n = pts; } run[s] = Math.max(run[s], n); }
      Object.assign(out, { dr, run, late, lastAt, end: +end.toFixed(2) });
    }
    return out;
  }
  /** Who played (by minutes / Real rating) and who sat, per side, in one game's box score. */
  function slimLineup(st) {
    const out = {};
    for (const b of st?.playerBoxScores || []) {
      const t = (out[b.teamId] ||= { played: [], out: [] }), nm = `${b.player?.firstName || ''} ${b.player?.lastName || ''}`.trim();
      if (!nm) continue;
      if (b.didNotPlay || (b.minutes === 0 && !b.seconds) || /out|injur|dnp/i.test(b.injuryStatus || b.detail || '')) t.out.push(nm + (b.injuryDisplay || b.injuryStatus ? ` (${b.injuryDisplay || b.injuryStatus})` : ''));
      else t.played.push([nm, Math.round(+b.minutes || 0), Math.round((+b.value || 0) * 10) / 10]);
    }
    for (const t of Object.values(out)) { t.played.sort((x, y) => y[1] - x[1] || y[2] - x[2]); t.played = t.played.slice(0, 9); t.out = t.out.slice(0, 8); }
    return out;
  }
  /** Real's "Top plays" for a game: how many per period, per side. */
  function topSummary(j, sport) {
    const g = j && j.game, P = ((j && j.plays) || []).filter(p => p.type !== 'Period' && p.teamId);
    if (!g) return null;
    const maxP = Math.max(REG_PERIODS[sport] || 1, ...P.map(p => +p.period || 1)), arr = () => Array(maxP).fill(0);
    const t = { a: arr(), h: arr(), n: P.length, ended: isEnded(g) };
    for (const p of P) { const s = p.teamId === g.homeTeamId ? 'h' : 'a'; t[s][Math.min(maxP, Math.max(1, +p.period || 1)) - 1]++; }
    return t;
  }

  /* ---------- everything else Real's play-by-play carries (1.19). Added to each game's summary (and to tonight's when live):
     sc — every scoring play [minute (inning in baseball), side, points, Real's tag ids, distance]
     tg — per side, Real's tags on every play: tag id → [plays, plays that scored]
     x  — per side, by sport:
          football: by down (plays, yards, EPA, passes, conversions), 3rd down by distance, 4th-down decisions, drives, red zone,
                    explosive plays, EPA by pass/rush, where passes go, yards after catch, field goals, penalties
          hockey:   shots and goals by shot type, shot distance (close in, from the slot, from range), faceoff wins by zone,
                    penalties by kind and minutes, giveaways / takeaways / hits by zone
          baseball: batting against left- and right-handed pitchers, by the batter's own side, contact quality, runners in scoring
                    position; pit — every pitcher (hand, pitch mix, velocity, whiffs, first-pitch strikes, contact allowed, vs L/R
                    batters); bat — every batter against L and R pitching
          soccer:   every shot's xG, big chances, shots from inside 18 yards, headers, build-up (passes before the shot),
                    shots and xG by quarter-hour, cards by minute, substitution minutes, long possessions, VAR checks
          basketball: clutch time (last 5 minutes, within 5), assisted baskets, shots at the rim / mid-range / from three
     Finished games never change, so each is summarised once and kept. */
  const xgOf = p => { const e = (p.additionalInfo?.expectedValues || []).find(v => +v.statType === 23); return e && Number.isFinite(+e.value) ? +e.value : null; };
  const BB_NOPA = /stolen|caught|pick|wild|passed|balk|substitution|advance|defensive|eject|injur|review|challenge|timeout|visit|switch/i;
  const NHL_SHOT = { wrister: 'wrist', snapshot: 'snap', slapshot: 'slap', tip: 'tip-in', backhander: 'backhand', deflection: 'deflected', deflect: 'deflected', 'wrap-around': 'wraparound' };
  function pbpExtras(plays, g, sport) {
    const sideOf = tid => (tid === g.homeTeamId ? 'h' : tid === g.awayTeamId ? 'a' : null), other = s => (s === 'a' ? 'h' : 'a');
    const sc = [], tg = { a: {}, h: {} }, x = { a: {}, h: {} };
    const foot = sport === 'nfl' || sport === 'ncaaf', ball = sport === 'mlb' || sport === 'ncaabb', hoops = HOOPS.has(sport), regP = REG_PERIODS[sport] || 1;
    const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
    const drives = {}, pit = {}, bat = {}, clp = {};
    let plyErr = null; // (1.26: the first play the per-player football counter couldn't read — noted once, the rest of the summary kept)
    for (const p of plays) {
      const s = sideOf(p.teamId); if (!s) continue;
      const ai = p.additionalInfo || {}, pts = +p.points || 0, t = String(p.type || ''), lab = String(p.label || '');
      for (const id of p.tags || []) { const q = (tg[s][id] ||= [0, 0]); q[0]++; if (pts > 0) q[1]++; }
      if (pts > 0 && LOW_SCORING.has(sport)) sc.push([ball ? +p.period || 0 : r1(playMinute(p, sport) ?? 0), s, pts, (p.tags || []).slice(0, 10), Number.isFinite(+p.distance) ? +p.distance : null]);

      if (foot) {
        const o = sideOf(ai.possessionTeamId) || s, X = x[o], own = o === s, dn = +ai.down, togo = +ai.distanceToGo, yte = +ai.yardsToEndzone, gain = +p.distance || 0;
        // (1.26) an offence's touchdown is a pass or a run by Real's own subType first ('PassCompleted' / 'Rush'), by its label second
        const tdK = t === 'Touchdown' && own ? (p.subType === 'PassCompleted' ? 'p' : p.subType === 'Rush' ? 'r' : /catch|pass|rec|dot|grab/i.test(lab) ? 'p' : /run|rush|scramble|sneak|keeper|beast/i.test(lab) ? 'r' : null) : null;
        const isPass = /^Pass/.test(t) || t === 'Sack' || tdK === 'p';
        const isRush = t === 'Rush' || tdK === 'r';
        const scrim = (isPass || isRush) && !ai.kneel && !ai.noPlay && dn >= 1 && dn <= 4;
        if (ai.driveSequence != null) {
          const dv = (drives[o + ai.driveSequence] ||= { o, n: 0, pts: 0, punt: 0, rz: 0, td: 0, start: null });
          if (scrim) { dv.n++; if (dv.start == null && Number.isFinite(yte)) dv.start = yte; }
          if (own && pts > 0) dv.pts += pts;
          if (t === 'Punt') dv.punt = 1;
          if (Number.isFinite(yte) && yte <= 20 && (scrim || /^FieldGoal/.test(t))) dv.rz = 1;
          if (t === 'Touchdown' && own) dv.td = 1;
        }
        if (scrim) {
          const yds = t === 'PassIncomplete' || t === 'PassIntercepted' ? 0 : t === 'Sack' ? -Math.abs(gain) : gain, conv = t === 'Touchdown' || (togo > 0 && yds >= togo), epa = Number.isFinite(+ai.epa) && ai.epa != null ? +ai.epa : null;
          const e = ((X.dn ||= {})[dn] ||= [0, 0, 0, 0, 0, 0]); // plays, yards, plays with EPA, EPA sum, pass plays, gained the distance
          e[0]++; e[1] += yds; if (epa != null) { e[2]++; e[3] = r3(e[3] + epa); } if (isPass) e[4]++; if (conv) e[5]++;
          if (dn === 3) { const b = (X.t3 ||= { s: [0, 0], m: [0, 0], l: [0, 0] })[togo <= 3 ? 's' : togo <= 7 ? 'm' : 'l']; b[0]++; if (conv) b[1]++; }
          if (dn === 4) { const f = (X.d4 ||= [0, 0, 0, 0, 0]); f[0]++; if (conv) f[1]++; } // went for it, made it, punts, field-goal tries, made
          const E = (X.ep ||= [0, 0, 0, 0, 0, 0]); // pass plays with EPA, EPA sum, rushes with EPA, EPA sum, successful passes (EPA above 0), successful rushes
          if (epa != null) { if (isPass) { E[0]++; E[1] = r3(E[1] + epa); if (epa > 0) E[4]++; } else { E[2]++; E[3] = r3(E[3] + epa); if (epa > 0) E[5]++; } }
          const B = (X.ex ||= [0, 0, 0, 0]); // rushes of 10+, pass plays of 20+, rushes, pass plays
          if (isPass) { B[3]++; if (yds >= 20) B[1]++; } else { B[2]++; if (yds >= 10) B[0]++; }
          if (isPass && ai.fieldLocation && t !== 'Sack') { const l = ((X.loc ||= {})[String(ai.fieldLocation)] ||= [0, 0, 0]); l[0]++; if (t === 'PassCompleted' || t === 'Touchdown') { l[1]++; l[2] += yds; } } // throws, caught, yards
          if (ai.yac != null && Number.isFinite(+ai.yac) && (t === 'PassCompleted' || t === 'Touchdown')) { const y = (X.yac ||= [0, 0, 0]); y[0]++; y[1] += +ai.yac; y[2] += yds; } // catches, yards after the catch, yards
          if (Number.isFinite(yte) && yte <= 20) { const z = (X.rzp ||= [0, 0, 0]); z[0]++; if (isPass) z[1]++; if (t === 'Touchdown') z[2]++; } // red-zone plays, passes, touchdowns
          // (1.26) ply — every ball carrier and target of the offence, by player id: [targets, catches, receiving yards, carries, rushing yards,
          // inside the 20: targets, carries, TDs, inside the 10: targets, carries, TDs, TDs anywhere]. On a pass the receiver is the primary
          // player (the passer is the secondary); on an interception the intended receiver is the tertiary (the primary is the defender who
          // caught it); a sack is no target. RED-ZONE TOUCHES and college targets in TARGET & CARRY SHARE read it (PBP_V football 1).
          try {
            const rid = t === 'PassIntercepted' ? p.tertiaryPlayerId : isPass && t !== 'Sack' ? p.primaryPlayerId : null, cid = isRush ? p.primaryPlayerId : null, id = rid || cid;
            if (id && id !== p.secondaryPlayerId) {
              const u = ((X.ply ||= {})[id] ||= [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), td = t === 'Touchdown' && own;
              if (rid) { u[0]++; if (t === 'PassCompleted' || td) { u[1]++; u[2] += yds; } } else { u[3]++; u[4] += yds; }
              if (Number.isFinite(yte) && yte <= 20) { u[rid ? 5 : 6]++; if (td) u[7]++; if (yte <= 10) { u[rid ? 8 : 9]++; if (td) u[10]++; } }
              if (td) u[11]++;
            }
          } catch (e) { plyErr ||= e; }
        }
        if (dn === 4 && !ai.noPlay && (t === 'Punt' || /^FieldGoal/.test(t))) { const f = (X.d4 ||= [0, 0, 0, 0, 0]); if (t === 'Punt') f[2]++; else { f[3]++; if (pts > 0) f[4]++; } }
        if (/^FieldGoal/.test(t) && !ai.noPlay) { const k = (X.fg ||= [0, 0, 0, 0]); k[0]++; if (pts > 0) k[1]++; if (gain >= 50) { k[2]++; if (pts > 0) k[3]++; } } // tries, made, tries from 50+, made from 50+
        if (t === 'Penalty') { const pn = (x[s].pen ||= [0, 0]); pn[0]++; pn[1] += Math.abs(gain); }
      }

      if (sport === 'nhl') {
        const X = x[s];
        if (t === 'ShotOnGoal' || t === 'Goal') {
          let k = String(p.detail || '').toLowerCase() || ((/(wrister|wrist|snapshot|snap|slapshot|slap|tip-?in|tip|backhander|backhand|deflect\w*|wrap-?around|poke|bat)/i.exec(lab) || [''])[0]).toLowerCase() || 'other';
          k = NHL_SHOT[k] || k;
          const e = ((X.sh ||= {})[k] ||= [0, 0]); e[0]++; if (t === 'Goal') e[1]++; // shots on goal, goals
          const dist = +p.distance, D = (X.ds ||= [0, 0, 0, 0, 0, 0, 0, 0]); // shots with a distance, distance sum, from 20 ft or closer, goals from there, from 40 ft or more, goals from there, from the slot, goals from the slot
          if (Number.isFinite(dist) && dist > 0 && dist < 100) { D[0]++; D[1] += dist; if (dist <= 20) { D[2]++; if (t === 'Goal') D[3]++; } if (dist >= 40) { D[4]++; if (t === 'Goal') D[5]++; } if (dist <= 30 && Math.abs(+ai.y || 0) <= 22) { D[6]++; if (t === 'Goal') D[7]++; } }
        }
        if (t === 'Faceoff' && ai.zone) { const z = (X.fz ||= {}); z[ai.zone] = (z[ai.zone] || 0) + 1; }
        if (t === 'Penalty') { const k = String(p.detail || 'other'); (X.pn ||= {})[k] = (X.pn[k] || 0) + 1; X.pim = (X.pim || 0) + (+ai.penaltyMinutes || 0); }
        if (t === 'Giveaway' || t === 'Takeaway' || t === 'Hit') { const z = /^offensive/i.test(lab) ? 0 : /^neutral/i.test(lab) ? 1 : /^defensive/i.test(lab) ? 2 : -1; if (z >= 0) ((X.zn ||= {})[t] ||= [0, 0, 0])[z]++; } // offensive zone, neutral, defensive
      }

      if (ball && ai.pitchHand && ai.batSide && !BB_NOPA.test(t)) {
        const X = x[s], ph = ai.pitchHand === 'L' ? 'L' : 'R', bs = ai.batSide === 'L' ? 'L' : 'R';
        const tb = { Single: 1, Double: 2, Triple: 3, HomeRun: 4 }[t] || 0, hit = tb > 0 || ai.isHit === true, k = /^Strikeout/.test(t), bb = /Walk/.test(t), noAB = bb || /HitByPitch|Sacrifice|^Sac|Interference/.test(t);
        const z = () => [0, 0, 0, 0, 0, 0, 0]; // plate appearances, at-bats, hits, total bases, home runs, strikeouts, walks
        const add = e => { e[0]++; if (!noAB) e[1]++; if (hit) e[2]++; e[3] += tb; if (t === 'HomeRun') e[4]++; if (k) e[5]++; if (bb) e[6]++; };
        add(((X.vh ||= {})[ph] ||= z())); add(((X.bs ||= {})[bs] ||= z()));
        if (p.primaryPlayerId) add(((bat[p.primaryPlayerId] ||= { s })[ph] ||= z()));
        const hd = ai.hitData, ev = hd && Number.isFinite(+hd.exitVelocity) && hd.exitVelocity != null ? +hd.exitVelocity : null;
        if (ev != null) { const c = (X.ct ||= [0, 0, 0, 0, 0, 0, 0]); c[0]++; c[1] = r1(c[1] + ev); if (ev >= 95) c[2]++; c[3] = r3(c[3] + (+hd.xba || 0)); if (hd.trajectory === 'ground_ball') c[4]++; else if (hd.trajectory === 'line_drive') c[5]++; else if (/fly/.test(hd.trajectory || '')) c[6]++; } // balls in play, exit-velocity sum, hit 95+ mph, expected-average sum, grounders, line drives, fly balls
        if ((ai.runners || []).some(r => /^(2B|3B)$/.test(r.startBase || ''))) { const r = (X.risp ||= [0, 0, 0]); r[0]++; if (!noAB) r[1]++; if (hit) r[2]++; } // with a runner on second or third: plate appearances, at-bats, hits
        const pid = p.secondaryPlayerId;
        if (pid) {
          const P = (pit[pid] ||= { s: other(s), h: ph, o: +p.sequence || 0, pa: 0, k: 0, bb: 0, hit: 0, hr: 0, n: 0, sw: 0, cs: 0, fps: [0, 0], mix: {}, ct: [0, 0, 0, 0, 0], vs: { L: [0, 0, 0, 0], R: [0, 0, 0, 0] } });
          P.pa++; if (k) P.k++; if (bb) P.bb++; if (hit) P.hit++; if (t === 'HomeRun') P.hr++;
          const v = P.vs[bs]; v[0]++; if (hit) v[1]++; if (k) v[2]++; if (bb) v[3]++; // batters faced on that side, hits, strikeouts, walks
          (ai.pitches || []).forEach((pc, i) => {
            const c = String(pc.call || '').replace('*', ''), l = String(pc.label || ''), sw = /swinging/i.test(l) || /^[SWMQ]$/.test(c), cs = /called strike/i.test(l) || c === 'C';
            P.n++; if (sw) P.sw++; if (cs) P.cs++;
            if (i === 0) { P.fps[0]++; if (sw || cs || /foul|in play/i.test(l) || /^[FTLXDE]$/.test(c)) P.fps[1]++; }
            if (pc.type) { const m = (P.mix[pc.type] ||= [0, 0, 0, 0]); m[0]++; if (Number.isFinite(+pc.speed) && pc.speed != null) { m[1] = r1(m[1] + +pc.speed); m[2]++; } if (sw) m[3]++; } // thrown, speed sum, with a speed, swings and misses
          });
          if (ev != null) { P.ct[0]++; P.ct[1] = r1(P.ct[1] + ev); if (ev >= 95) P.ct[2]++; P.ct[3] = r3(P.ct[3] + (+hd.xba || 0)); if (hd.trajectory === 'ground_ball') P.ct[4]++; }
        }
      }

      if (sport === 'soccer') {
        const X = x[s], shot = t === 'ShotOnGoal' || t === 'ShotOffTarget' || t === 'Goal', mi = Math.max(0, Math.min(89, +p.timeRemainingMinutes || 0)), q = Math.floor(mi / 15);
        if (shot && !/own goal/i.test(lab)) {
          const xg = xgOf(p), dist = +p.distance, np = ai.numPasses == null ? NaN : +ai.numPasses;
          const S2 = (X.sh ||= [0, 0, 0, 0, 0, 0, 0, 0, 0]); // shots, on target, goals, shots with an xG, xG sum, big chances (xG 0.3+), from 18 yards or closer, headers, best single chance
          S2[0]++; if (t === 'Goal' || (t !== 'ShotOffTarget' && !/blocked/i.test(lab))) S2[1]++; if (t === 'Goal') S2[2]++; // (a blocked shot is typed ShotOnGoal — "28-yd shot blocked" — but Real's own sot leaves it out)
          if (xg != null) { S2[3]++; S2[4] = r3(S2[4] + xg); if (xg >= 0.3) S2[5]++; S2[8] = Math.max(S2[8], r3(xg)); }
          if (Number.isFinite(dist) && dist <= 18) S2[6]++; if (/header/i.test(lab)) S2[7]++;
          (X.q ||= [0, 0, 0, 0, 0, 0])[q]++; if (xg != null) { const QX = (X.qx ||= [0, 0, 0, 0, 0, 0]); QX[q] = r3(QX[q] + xg); }
          if (Number.isFinite(np)) { const b = (X.bu ||= [0, 0, 0, 0, 0, 0]), k2 = np <= 2 ? 0 : np <= 7 ? 2 : 4; b[k2]++; if (t === 'Goal') b[k2 + 1]++; } // shots and goals after 0–2 passes (direct: counters, set pieces, turnovers high up), after 3–7, after 8+ (patient build-up)
        }
        if (t === 'Card') (X.cd ||= []).push([mi, /red|second/i.test(lab) ? 'R' : 'Y']);
        if (t === 'Substitution') (X.sb ||= []).push(mi);
        if (t === 'Possession') X.lp = (X.lp || 0) + 1;
        if (t === 'VAR') X.var = (X.var || 0) + 1;
      }

      if (hoops) {
        const X = x[s], per = +p.period || 1, rem = (+p.timeRemainingMinutes || 0) + (+p.timeRemainingSeconds || 0) / 60;
        const made = t === 'FieldGoalMade', fg = made || t === 'FieldGoalMissed';
        let hs = +p.homeTeamScore || 0, as = +p.awayTeamScore || 0; if (pts > 0) { if (s === 'h') hs -= pts; else as -= pts; }
        if (per >= regP && rem <= 5 && Math.abs(hs - as) <= 5) { // clutch time: last five minutes (or overtime) with the score within five before the play
          const c = (X.cl ||= [0, 0, 0, 0, 0, 0, 0, 0]); // shots, made, threes tried, threes made, trips to the line, points, turnovers, plays
          c[7]++; c[5] += pts;
          if (fg) { c[0]++; if (made) c[1]++; if (pts === 3 || (!made && +p.distance >= 22)) { c[2]++; if (made) c[3]++; } }
          if (t === 'FreeThrows') c[4]++; if (t === 'Turnover') c[6]++;
          if (p.primaryPlayerId && (fg || t === 'FreeThrows')) { const q2 = (clp[p.primaryPlayerId] ||= [0, 0, 0]); if (fg) { q2[0]++; if (made) q2[1]++; } q2[2] += pts; } // his clutch shots, makes, points
        }
        if (made) { const a = (X.as ||= [0, 0]); a[0]++; if (p.secondaryPlayerId) a[1]++; } // baskets, baskets with a second player credited (the pass)
        if (fg && Number.isFinite(+p.distance) && p.distance != null) { const r = (X.rg ||= [0, 0, 0, 0, 0, 0]), k2 = +p.distance <= 4 ? 0 : pts === 3 || +p.distance >= 22 ? 4 : 2; r[k2]++; if (made) r[k2 + 1]++; } // at the rim (4 ft or closer): tries, makes; mid-range; from three
      }
    }
    if (foot) for (const dv of Object.values(drives)) {
      if (!dv.n && !dv.pts) continue;
      const D = (x[dv.o].dr ||= [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // drives, plays, points, scoring drives, three-and-outs, touchdown drives, red-zone drives, red-zone touchdowns, starting distance from the end zone (sum), drives with a start
      D[0]++; D[1] += dv.n; D[2] += dv.pts; if (dv.pts > 0) D[3]++; if (dv.n <= 3 && dv.punt) D[4]++; if (dv.td) D[5]++; if (dv.rz) { D[6]++; if (dv.td) D[7]++; } if (dv.start != null) { D[8] += dv.start; D[9]++; }
    }
    const out = { sc, tg, x };
    if (ball && Object.keys(pit).length) { out.pit = pit; out.bat = bat; }
    if (hoops && Object.keys(clp).length) out.clp = clp;
    if (plyErr) note('Play-by-play detail could not be read', `football touches by player: ${errLine(plyErr)}`);
    // (1.25) soccer and hockey: the score state of every shot, checkpoints, every goal with its scorer, penalties — in its own try, so a
    // feed it can't read still keeps everything above
    if (STATE_CK[sport]) try { Object.assign(out, stateExtras(plays.all || plays, g, sport)); } catch (e) { note('Play-by-play detail could not be read', `score states: ${errLine(e)}`); }
    return out;
  }
  /* ---------- (1.25) the score state of every shot (soccer, hockey), added to a game's play-by-play summary by pbpExtras:
     st — per side, five score states from that side's view [behind 2+, behind 1, level, ahead 1, ahead 2+]:
          m minutes spent in it (regulation only; soccer's added time — Real's clock stops at 45' / 90' and its 'seconds' are the added
          minute — is credited to the state it was played in, so these are real minutes), s shots (hockey: shots on goal),
          o on target (soccer), x xG (soccer), g goals scored in it (each shot and goal counted in the state before it)
     sn — checkpoints [minute, away score, home score, away xG / shots on goal so far, home …] at 15/30/45/60/75' (hockey 20/40/50/55')
     rf — regulation score, cf — xG (soccer) / shots on goal (hockey) over regulation, tn — minutes covered (live: so far)
     gl — every regulation goal [minute, side, scorer id, Real's tag ids] (own goals: no scorer)
     pk — soccer: penalty kicks [side, taker id, scored 1/0, minute] — Real's label / play type says penalty, or a shot from
          11–13 yards with an xG of 0.70–0.82 (the penalty spot's value); shoot-outs and extra time are left out
     The score comes from Real's own running score on each play (so an own goal lands on the right side), else from the play's points;
     a carried score that goes down or jumps by more than 2 is ignored. A summary saved before 1.25 has none of this (no `stv`): collect()
     reads such a game once more (soccer, hockey). */
  const STATE_CK = { soccer: [15, 30, 45, 60, 75], nhl: [20, 40, 50, 55] };
  /** (1.26) The play-by-play summary's version, per sport: a saved `pbp2:` summary older than its sport's number is read once more (collect),
   *  through the same pool, and saved again. A sport not listed has no version: its saved summaries are used as they are. Raise a sport's
   *  number when its summary gains a field (one bump, in one place). 1.25's soccer and hockey summaries (`stv`, the score states) count as 1.
   *  Football 1 (1.26): `x[side].ply`, every carrier's and target's touches inside the 20 and the 10 — a football summary saved before 1.26
   *  is read once more (each side's last PBP_GAMES: at most 12 GETs for a game's first reading, once ever; a failed read keeps the old one). */
  const PBP_V = { soccer: 1, nhl: 1, nfl: 1, ncaaf: 1 }; // (football 1 = 1.26: ply, each player's carries and targets inside the 20 and the 10)
  const pbpV = c => c?.pv ?? (c?.stv ? 1 : 0);
  /** Tonight's all-plays summary for a live reading — or null when, in soccer or hockey, its regulation score (rf) is not the game's own.
   *  The feed is read before the players' logs, splits and run()'s refresh (or is the last reading's, when the quick path's read failed),
   *  so a goal since then leaves it behind LIVE NOW: every TONIGHT line built from it is left out then (soccer's extra time too: rf leaves
   *  its goals out). One rule for stateReadings, playReadings and PLAY BY PLAY (1.25 review: SHOTS IN DETAIL kept a 0-1 summary at 1-1). */
  function pbpNowOf(d, game, sport) {
    const p = d && d.live ? d.extra?.pbpNow : null;
    if (!p || !STATE_CK[sport]) return p || null;
    const sc = [+game?.awayTeamScore || 0, +game?.homeTeamScore || 0];
    return (p.rf || [0, 0]).every((v, j) => v === sc[j]) ? p : null;
  }
  function stateExtras(plays, g, sport) {
    const CK = STATE_CK[sport];
    if (!CK) return null;
    const soc = sport === 'soccer', REG = soc ? 90 : 60, r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
    const sideOf = tid => (tid === g.homeTeamId ? 'h' : tid === g.awayTeamId ? 'a' : null);
    const clk = p => { // regulation minute (overtime / extra time → null: not part of these numbers)
      const per = +p.period || 1;
      if (soc) { if (per > 2) return null; const m = (+p.timeRemainingMinutes || 0) + (+p.timeRemainingSeconds || 0) / 60; return per === 1 ? Math.min(45, m) : Math.max(45, Math.min(90, m)); } // (soccer's clock counts up)
      if (per > 3) return null; const m = playMinute(p, sport); return m == null ? null : Math.max(0, Math.min(REG, m));
    };
    const z5 = () => [0, 0, 0, 0, 0], one = () => ({ m: z5(), s: z5(), o: z5(), x: z5(), g: z5() });
    const st = { a: one(), h: one() }, sc = [0, 0], cum = [0, 0], sn = [], gl = [], pk = [];
    let t0 = 0, k = 0;
    const addSeen = [0, 0, 0]; // soccer: the added minute reached in each half so far
    const idx = s => { const df = s === 'a' ? sc[0] - sc[1] : sc[1] - sc[0]; return df <= -2 ? 0 : df === -1 ? 1 : df === 0 ? 2 : df === 1 ? 3 : 4; };
    const pass = t => { // the clock runs on to minute t at the current score
      t = Math.max(t0, Math.min(REG, t));
      while (k < CK.length && CK[k] <= t) { sn.push([CK[k], sc[0], sc[1], r3(cum[0]), r3(cum[1])]); k++; }
      if (t > t0) { for (const s of ['a', 'h']) st[s].m[idx(s)] += t - t0; t0 = t; }
    };
    for (const p of plays) {
      const t = clk(p); if (t == null) continue;
      pass(t);
      if (soc) { // added time: 45:4 is the 4th added minute of the 1st half — the minutes since the last one seen go to the score state they were played in
        const per = +p.period || 1, mm = +p.timeRemainingMinutes || 0, add = mm >= (per === 1 ? 45 : 90) ? Math.min(30, +p.timeRemainingSeconds || 0) : 0;
        if (add > addSeen[per]) { for (const s of ['a', 'h']) st[s].m[idx(s)] += add - addSeen[per]; addSeen[per] = add; }
      }
      if (String(p.type || '') === 'Period') continue; // (the end of a half: its clock only)
      const s = sideOf(p.teamId), type = String(p.type || ''), lab = String(p.label || ''), pts = +p.points || 0;
      if (s) {
        const shot = soc ? (type === 'ShotOnGoal' || type === 'ShotOffTarget' || type === 'Goal') && !/own goal/i.test(lab) : type === 'ShotOnGoal' || type === 'Goal';
        const X = st[s], i = idx(s), xg = soc ? xgOf(p) : null;
        if (shot) { X.s[i]++; if (soc) { if (type === 'Goal' || (type !== 'ShotOffTarget' && !/blocked/i.test(lab))) X.o[i]++; /* (blocked: typed ShotOnGoal, not on target in Real's sot) */ if (xg != null) { X.x[i] = r3(X.x[i] + xg); cum[s === 'a' ? 0 : 1] += xg; } } else cum[s === 'a' ? 0 : 1]++; }
        const dist = +p.distance;
        if (soc && (shot || /penalt/i.test(type)) && !/shoot-?out/i.test(lab) && (/penalt/i.test(lab) || /penalt/i.test(type) || (xg != null && xg >= 0.7 && xg <= 0.82 && dist >= 11 && dist <= 13)))
          pk.push([s, p.primaryPlayerId || null, type === 'Goal' ? 1 : 0, Math.round(t)]);
      }
      // the score after the play: Real's own when the play carries it (so an own goal lands on the right side), else this play's points
      const ah = [+p.awayTeamScore, +p.homeTeamScore], has = p.awayTeamScore != null && p.homeTeamScore != null && ah.every(Number.isFinite);
      let nx = has && ah[0] >= sc[0] && ah[1] >= sc[1] && ah[0] + ah[1] - sc[0] - sc[1] <= 2 ? ah : sc.slice();
      if (pts > 0 && s && nx[0] + nx[1] === sc[0] + sc[1]) nx = s === 'a' ? [sc[0] + pts, sc[1]] : [sc[0], sc[1] + pts]; // (a scoring play whose carried score hasn't moved yet)
      for (const [j, w] of [[0, 'a'], [1, 'h']]) while (sc[j] < nx[j]) { st[w].g[idx(w)]++; gl.push([r1(t), w, w === s && !/own goal/i.test(lab) ? p.primaryPlayerId || null : null, (p.tags || []).slice(0, 10)]); sc[j]++; }
    }
    pass(isEnded(g) ? REG : t0);
    for (const s of ['a', 'h']) st[s].m = st[s].m.map(r1);
    const out = { st, sn, rf: sc.slice(), cf: cum.map(r3), tn: r1(t0), gl };
    if (soc) out.pk = pk;
    return out;
  }
  /** Tennis on Real: the two "teams" of a match are the players' flags — USA, Spain — and a flag's team id is not the player (two
   *  Americans meet as "USA vs USA"); the players themselves are awayPlayerId / homePlayerId. Everything downstream tells the two
   *  sides apart by team id and names them by team, so a tennis game is re-pointed here: each side's team id becomes its player's id
   *  and its team becomes the player (key "C. Alcaraz", name "Carlos Alcaraz"). `who` (player id → player) is filled along the way. */
  function playerSides(g, who = {}) {
    if (!g || g.awayPlayerId == null || g.homePlayerId == null || g.sidesArePlayers || (g.sport && g.sport !== 'tennis')) return g;
    const side = (pid, pl, team) => {
      if (pl && pl.id != null && !who[pl.id]) who[pl.id] = pl;
      const p = pl || who[pid] || {}, full = [p.firstName, p.lastName].filter(Boolean).join(' ') || p.displayName || '', short = p.displayName || full, flag = team?.name || team?.key || '';
      return { id: pid, sport: 'tennis', key: short || (flag ? `opponent from ${flag}` : `player ${pid}`), name: full || short || (flag ? `opponent from ${flag}` : `player ${pid}`), lastName: p.lastName || '', country: flag || null, rank: p.overallRank ?? null };
    };
    return { ...g, countryIds: [g.awayTeamId, g.homeTeamId], awayTeamId: g.awayPlayerId, homeTeamId: g.homePlayerId, awayTeam: side(g.awayPlayerId, g.awayPlayer, g.awayTeam), homeTeam: side(g.homePlayerId, g.homePlayer, g.homeTeam), sidesArePlayers: true };
  }
  /** …the same for a tennis box score (g = the re-pointed match it belongs to) and for a player's game log. */
  function playerStats(st, g, who = {}) {
    if (!st) return st;
    for (const b of st.playerBoxScores || []) if (b.playerId != null && b.teamId !== b.playerId) { b.countryTeamId = b.teamId; b.teamId = b.playerId; }
    if (g?.sidesArePlayers) {
      const map = g.countryIds[0] !== g.countryIds[1] ? { [g.countryIds[0]]: g.awayTeamId, [g.countryIds[1]]: g.homeTeamId } : null;
      for (const tb of st.gameBoxScore?.teamBoxScores || []) if (map && map[tb.teamId] != null) tb.teamId = map[tb.teamId];
      const cmp = st.gameTeamComparison;
      if (cmp) { if (cmp.awayTeamStandings) cmp.awayTeamStandings.teamId = g.awayTeamId; if (cmp.homeTeamStandings) cmp.homeTeamStandings.teamId = g.homeTeamId; if (Array.isArray(cmp.previousMeetings)) cmp.previousMeetings = cmp.previousMeetings.map(x => playerSides(x, who)); }
    }
    return st;
  }
  function playerLog(f, who = {}) {
    for (const b of f?.playerBoxScores || []) {
      if (b.homePlayerId == null || b.awayPlayerId == null || b.sidesArePlayers) continue;
      const r = playerSides({ ...b, sport: 'tennis' }, who);
      Object.assign(b, { homeTeamId: r.homeTeamId, awayTeamId: r.awayTeamId, homeTeam: r.homeTeam, awayTeam: r.awayTeam, sidesArePlayers: true });
      if (b.playerId != null) b.teamId = b.playerId;
    }
    return f;
  }
  /** One tennis match from Real's All plays feed: each player's serve and return numbers — first serves in, points won behind the
      first and second serve, aces, double faults, service games held, break points faced and saved — plus sets and tiebreaks. */
  function tennisSummary(j) {
    const g = j && playerSides(j.game), P = (j && j.plays) || []; // the two sides by player, not by flag
    if (!g || !P.length) return null;
    const z = () => ({ sg: 0, held: 0, sp: 0, spw: 0, f1: 0, f1w: 0, s2: 0, s2w: 0, ace: 0, df: 0, bpf: 0, bps: 0 });
    const out = { a: g.awayTeamId, h: g.homeTeamId, ended: isEnded(g), S: { away: z(), home: z() }, sets: [], games: 0 };
    const seen = new Set();
    for (const p of P) {
      const ai = p.additionalInfo || {};
      if (seen.has(p.id)) continue; seen.add(p.id);
      if (p.type === 'Set' && ai.setNumber != null && ai.setGamesAway != null) out.sets.push([+ai.setNumber, +ai.setGamesAway || 0, +ai.setGamesHome || 0, ai.isTiebreak ? 1 : 0, ai.durationDisplay || '']);
      if (p.type !== 'Game' || !ai.server) continue;
      out.games++;
      const sv = ai.server === 'home' ? 'home' : 'away';
      if (!ai.isTiebreak) { out.S[sv].sg++; if (!ai.isBreak) out.S[sv].held++; }
      const pts = ai.points || [];
      if (!pts.length) { out.S[sv].ace += +ai.aceCount || 0; out.S[sv].df += +ai.doubleFaultCount || 0; continue; }
      let a = 0, h = 0;
      for (const pt of pts) {
        const psv = pt.server === 'home' ? 'home' : 'away', S = out.S[psv], won = pt.winner === psv;
        if (!ai.isTiebreak) { const mine = psv === 'home' ? h : a, his = psv === 'home' ? a : h; if (his >= 3 && his - mine >= 1) { S.bpf++; if (won) S.bps++; } } // the receiver needed one more point for the game
        S.sp++; if (won) S.spw++; if (pt.isAce) S.ace++; if (pt.isDoubleFault) S.df++;
        if (!pt.firstServeFault) { S.f1++; if (won) S.f1w++; } else { S.s2++; if (won) S.s2w++; }
        a = +pt.awayScore || 0; h = +pt.homeScore || 0;
      }
    }
    out.sets.sort((p, q) => p[0] - q[0]);
    return out.games ? out : null;
  }
  /** How many games a match had (from its sets; a tiebreak is one game), and whether the points Real listed cover all of them.
      Real's main feed lists only a match's notable games — breaks, tiebreaks, long holds — so a count of aces or breaks is only
      a count when every game is there. */
  const tnGames = tn => (tn?.sets || []).reduce((n, r) => n + (+r[1] || 0) + (+r[2] || 0), 0);
  const tnWhole = tn => !!tn && !!tn.ended && tnGames(tn) > 0 && (+tn.games || 0) >= tnGames(tn);
  /** Real's names for its play tags (corner kick, power play, pull-up, pick six…): asked for once each and kept for good.
      At most TAG_NEW at a time, the ones on scoring plays first, then the most common. */
  const TAG_NEW = 90;
  async function tagNames(sport, pbp, realGet, onStep, badges = []) {
    let dict = {}; try { dict = JSON.parse(GM_getValue(`tags:${sport}`, '{}')) || {}; } catch { dict = {}; }
    const need = {};
    for (const sm of Object.values(pbp || {})) {
      if (!sm) continue;
      for (const row of sm.sc || []) for (const id of row[3] || []) if (dict[id] == null) need[id] = (need[id] || 0) + 1000;
      for (const s of ['a', 'h']) for (const [id, v] of Object.entries(sm.tg?.[s] || {})) if (dict[id] == null) need[id] = (need[id] || 0) + v[0];
    }
    for (const id of badges) if (id != null && dict[id] == null) need[id] = (need[id] || 0) + 50;
    const miss = Object.keys(need).sort((p, q) => need[q] - need[p]).slice(0, TAG_NEW);
    if (miss.length) {
      onStep?.(`Reading the names of ${miss.length} of Real's play tags (kept for good)`);
      const got = await pool(miss.map(id => () => realGet(`/tags/${id}/sport/${sport}/info`).catch(() => null)), 2);
      let added = 0;
      miss.forEach((id, i) => { const t = got[i]?.tag; if (t && (t.hashTag || t.label)) { dict[id] = [String(t.hashTag || t.label).toLowerCase(), String(t.label || t.hashTag), +got[i].count || 0]; added++; } });
      if (added) try { GM_setValue(`tags:${sport}`, JSON.stringify(dict)); } catch { /* storage full — use them this time only */ }
    }
    return dict;
  }

  /* ---------- basketball scoring model: the script's own numbers from Real's results (no odds). Backtested on ~120 recent
     NBA, men's and women's college games: before tip it matched the sportsbook total's accuracy (each side's season scoring
     averaged with what the opponent allows); in-game, the rest of the game follows the pre-game rate far more than tonight's
     pace ("on pace for" missed by 12–18 at halftime vs 8–13 for this), and men's college second halves score more than first. */
  const HOOPS_MODEL = { nba: { K: 40, ot: 22, reg: 48, home: 2.5 }, wnba: { K: 50, ot: 18, reg: 40, home: 2.5 }, ncaam: { K: 60, ot: 18, reg: 40, home: 3 }, ncaaw: { K: 60, ot: 16, reg: 40, home: 3 } };
  const schedScore = it => { const m = /^(\d+)-(\d+)$/.exec(String(it.sc || '')); if (!m) return null; const x = +m[1], y = +m[2], us = it.o === 'W' ? Math.max(x, y) : it.o === 'L' ? Math.min(x, y) : x; return { us, them: x + y - us }; };
  /** Share of regulation scoring done by each 1/16 of the game, averaged over every game of this sport on file. */
  function scoringShape(sport, sums) {
    const pool = flowPool(sport, sums).filter(sm => sm.tl && sm.tl[16] && sm.tl[16][0] + sm.tl[16][1] > 0);
    const g = Array.from({ length: 17 }, (_, k) => (pool.length ? pool.reduce((a, sm) => a + (sm.tl[k][0] + sm.tl[k][1]) / (sm.tl[16][0] + sm.tl[16][1]), 0) / pool.length : k / 16));
    return { g, n: pool.length };
  }
  const levelOdds = (m, sd) => Math.exp(-(m * m) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)); // chance regulation ends level
  function hoopsModel(d, sport) {
    const M = HOOPS_MODEL[sport], game = d.game;
    if (!M || !d.flow?.sched) return null;
    const side = tid => {
      const all = (d.flow.sched[tid] || []).map(it => ({ ...schedScore(it), s: it.s })).filter(x => Number.isFinite(x.us));
      const cur = all.filter(x => x.s === game.season);
      const list = cur.length >= 3 ? cur : all.filter(x => x.s !== game.season).slice(-Math.max(0, 6 - 2 * cur.length)).concat(cur);
      if (!list.length) return null;
      const n = list.length;
      return { n, cur: cur.length, f: list.reduce((a, x) => a + x.us, 0) / n, ag: list.reduce((a, x) => a + x.them, 0) / n };
    };
    const [sa, sh] = d.teamIds.map(side);
    if (!sa || !sh) return null;
    const expA = (sa.f + sh.ag) / 2, expH = (sh.f + sa.ag) / 2, T = expA + expH, msd = MARGIN_SD[sport], m0 = expH - expA + M.home;
    const out = { sides: [sa, sh], reg: M.reg, pre: { a: expA, h: expH, T, otPts: levelOdds(m0, msd) * M.ot, margin: m0, sd: learnedSd(sport, 'tot', 1) } };
    out.pre.final = T + out.pre.otPts;
    if (d.live) {
      const sc = [+game.awayTeamScore || 0, +game.homeTeamScore || 0], tot = sc[0] + sc[1];
      const regP = REG_PERIODS[sport], inOT = +game.period > regP;
      if (inOT) {
        const left = (+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60;
        const ra = (left * expA) / M.reg, rh = (left * expH) / M.reg;
        out.live = { f: 1, ot: true, sc, a: sc[0] + ra, h: sc[1] + rh, T: tot + ra + rh, otPts: 0, sd: learnedSd(sport, 'tot', Math.max(0.03, left / M.reg)), ppmNow: null };
      } else {
        const fNow = d.flow?.now?.xNow > 0 ? d.flow.now.xNow : 1 - fracLeft(game, sport);
        const f = Math.max(0.02, Math.min(0.999, fNow)), shape = scoringShape(sport, d.flow.sums);
        const k = f * 16, lo = Math.floor(k), gPool = shape.g[lo] + (shape.g[Math.min(16, lo + 1)] - shape.g[lo]) * (k - lo);
        const share = Math.max(0.02, Math.min(0.999, (shape.n * gPool + 40 * f) / (shape.n + 40))); // shrunk toward an even spread while the pool is small
        const el = f * M.reg, w = el / (el + M.K);
        const ra = (1 - share) * (w * (sc[0] / share) + (1 - w) * expA), rh = (1 - share) * (w * (sc[1] / share) + (1 - w) * expH);
        const mNow = sc[1] + rh - (sc[0] + ra);
        out.live = { f, share, w, shapeN: shape.n, sc, a: sc[0] + ra, h: sc[1] + rh, T: tot + ra + rh, otPts: levelOdds(mNow, msd * Math.sqrt(1 - f)) * M.ot, sd: learnedSd(sport, 'tot', 1 - f), ppmNow: tot / Math.max(0.5, el) };
      }
      out.live.final = out.live.T + out.live.otPts;
    }
    return out;
  }
  /** (1.26) The chance a basketball game is one-sided — one side 15+ ahead after three quarters (men's college: with 10 minutes left),
   *  when starters usually sit the rest. The model's part: the SCORING MODEL's margin (home − away, from results only — never a line)
   *  scaled to that point, ±learnedSd(…, 0.75); blended with each side's own timelines (the HALVES filter: whole, newest 20; men's college
   *  not coarse) — half and half when both sides have 8+, a quarter when either has 4–7, none below 4. Women's college adds a 20+ figure.
   *  Live (before the ¾ mark, not in overtime): from here, the score now carried toward the projected final — no records. Returns
   *  { blow: { p, pA, pH, model, emp, nA, nH, w, live? }, lines } — lines use {0} / {1} for the away / home key. */
  function blowChance(d, sport, mdl) {
    const P = mdl?.pre, game = d.game;
    if (!P || !HOOPS.has(sport) || !Number.isFinite(P.margin)) return null;
    const B = 15, mu = 0.75 * P.margin, sd = learnedSd(sport, 'mar', 0.75), f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), pc = v => `${Math.round(100 * v)}%`, sg = v => (v >= 0 ? '+' : '') + f1(v);
    if (!(sd > 0)) return null;
    const at3 = (b, m, s) => ({ pH: 1 - phi((b - m) / s), pA: phi((-b - m) / s) });
    const recs = tid => { // this side's own timelines: [n, led by B+ at ¾, trailed by B+ there] (and the same at 20+)
      const rows = (d.flow?.perTeam?.[tid] || []).map(id => d.flow?.sums?.[id]).filter(sm => wholeTl(sm) && (sm.a === tid || sm.h === tid) && !(sport === 'ncaam' && sm.coarse))
        .sort((x, y) => new Date(y.t || 0) - new Date(x.t || 0)).slice(0, 20).map(sm => { const me = sm.h === tid ? 1 : 0; return sm.tl[12][me] - sm.tl[12][1 - me]; });
      return { n: rows.length, led: rows.filter(m => m >= B).length, tr: rows.filter(m => m <= -B).length, led20: rows.filter(m => m >= 20).length, tr20: rows.filter(m => m <= -20).length };
    };
    const [ra, rh] = (d.teamIds || [game.awayTeamId, game.homeTeamId]).map(recs), mod = at3(B, mu, sd);
    const w = Math.min(ra.n, rh.n) < 4 ? 1 : ra.n >= 8 && rh.n >= 8 ? 0.5 : 0.75;
    const eH = w < 1 ? (rh.led / rh.n + ra.tr / ra.n) / 2 : null, eA = w < 1 ? (ra.led / ra.n + rh.tr / rh.n) / 2 : null;
    const pH = w * mod.pH + (1 - w) * (eH ?? 0), pA = w * mod.pA + (1 - w) * (eA ?? 0), p = pH + pA;
    const blow = { p, pA, pH, model: mod.pH + mod.pA, emp: w < 1 ? eH + eA : null, nA: ra.n, nH: rh.n, w };
    const when = sport === 'ncaam' ? 'with 10 minutes left' : 'after the 3rd quarter', fav = P.margin >= 0 ? 1 : 0;
    const lines = [`One-sided game: ${pc(p)} chance one side leads by ${B}+ ${when} ({0} ${pc(pA)}, {1} ${pc(pH)}) — the model's ${pc(blow.model)} (projected margin {${fav}} ${sg(Math.abs(P.margin))} → ${sg(Math.abs(mu))} at that point, ±${f1(sd)})${w < 1 ? ` blended with the records' ${pc(blow.emp)} ({1} led by ${B}+ there in ${rh.led}/${rh.n} of its games and trailed by ${B}+ in ${rh.tr}/${rh.n}; {0} led in ${ra.led}/${ra.n}, trailed in ${ra.tr}/${ra.n})` : ` (too few timelines on file for the records: the model alone)`}. In such games the starters usually sit the rest — see MINUTES BY GAME SCRIPT.`];
    if (sport === 'ncaaw') { const m20 = at3(20, mu, sd), e20 = w < 1 ? (rh.led20 / rh.n + ra.tr20 / ra.n + ra.led20 / ra.n + rh.tr20 / rh.n) / 2 : 0; lines.push(`  by 20+ ${when}: ${pc(w * (m20.pH + m20.pA) + (1 - w) * e20)}`); }
    if (mdl.live && !mdl.live.ot && Number.isFinite(mdl.live.f) && mdl.live.f < 0.75) {
      const Lv = mdl.live, f = Lv.f, mN = Lv.sc[1] - Lv.sc[0], mF = Lv.h - Lv.a, m2 = mN + ((mF - mN) * (0.75 - f)) / (1 - f), s2 = learnedSd(sport, 'mar', 0.75 - f), x = at3(B, m2, s2);
      blow.live = { p: x.pH + x.pA, pA: x.pA, pH: x.pH };
      lines.push(`  from here: ${pc(x.pH + x.pA)} ({0} ${pc(x.pA)}, {1} ${pc(x.pH)}) — the margin now ${mN ? `{${mN > 0 ? 1 : 0}} +${Math.abs(mN)}` : 'level'}, heading for {${m2 >= 0 ? 1 : 0}} ${sg(Math.abs(m2))} ${when} (±${f1(s2)})`);
    }
    return { blow, lines };
  }
  /** (1.26) REST & SCHEDULE's rest nights (NBA / WNBA): on a side's back-to-back second night, or its 3rd game in 4 nights, each of its key
   *  players' (usual 15+ min, at most 8) record on the earlier such nights this season — played, sat with no injury listed (rest: he
   *  played the night before and wasn't listed hurt the next game), sat hurt, or not on file — his minutes there against 1+ days' rest,
   *  and a rest risk. US evening games are grouped by their day 5 hours earlier. From the team's games (recent + season feed), his log and
   *  the games read in full; no request. Never says he sits — it says to check INJURIES / STATUS. */
  function restNights(d, sport, when, tk) {
    const out = [], game = d.game, day = t => Math.floor((new Date(t).getTime() - 5 * 3600e3) / 864e5), D0 = day(when), f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-');
    (d.teamIds || []).forEach((tid, i) => {
      const seen = new Set(), gs = [...(d.teamData?.[i * 3 + 1]?.games || []), ...(d.teamFeeds?.[i]?.games || [])]
        .filter(x => x && x.id != null && x.id !== game.id && x.dateTime && (x.homeTeamId === tid || x.awayTeamId === tid) && (game.season == null || x.season == null || x.season === game.season) && isEnded(x) && new Date(x.dateTime) < when && !seen.has(x.id) && seen.add(x.id))
        .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
      const days = new Set(gs.map(x => day(x.dateTime))), b2b = days.has(D0 - 1), three = [1, 2, 3].filter(k => days.has(D0 - k)).length >= 2;
      if (!b2b && !three) return;
      const zero = gs.filter(x => days.has(day(x.dateTime) - 1)), rest = x => (days.has(day(x.dateTime) - 1) ? 0 : 1);
      const rows = [];
      (d.key || []).forEach((p, k) => {
        if (p.teamId !== tid || rows.length >= 8) return;
        const ld = minLoad(d, k, { sport }); if (!(ld.usual >= 15)) return;
        const log = d.feeds?.[k]?.playerBoxScores || [];
        const rowOf = x => log.find(b => b.gameId != null && b.gameId === x.id) || log.find(b => b.dateTime && day(b.dateTime) === day(x.dateTime)) || (d.deep?.[x.id]?.playerBoxScores || []).find(b => pidOf(b) === p.id) || null;
        const playedB = b => !!b && b.played !== false && !b.didNotPlay && (boxMin(b) || 0) > 0, hurtB = b => !!b && !!(b.injuryStatus || b.injuryDisplay);
        const idx = x => gs.indexOf(x);
        const st = zero.map(x => {
          const b = rowOf(x); if (!b) return 'unknown';
          if (playedB(b)) return 'played';
          if (hurtB(b)) return 'hurt';
          const prev = gs[idx(x) - 1], next = gs[idx(x) + 1], pb = prev ? rowOf(prev) : null, nb = next ? rowOf(next) : null;
          return pb && playedB(pb) && !(nb && hurtB(nb)) ? 'rest' : 'hurt';
        });
        const known = st.filter(x => x !== 'unknown').length, played = st.filter(x => x === 'played').length, sat = st.filter(x => x === 'rest').length, hurt = st.filter(x => x === 'hurt').length;
        if (!zero.length) return;
        const mm = r0 => { const v = gs.filter(x => rest(x) === r0).map(rowOf).filter(playedB).map(boxMin); return { n: v.length, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN }; };
        const m0 = mm(0), m1 = mm(1);
        const card = (d.players?.players || []).find(q => q.id === p.id) || {}, bd = p.birthDate || card.birthDate, age = bd ? Math.floor((when - new Date(bd)) / (365.25 * 864e5)) : null;
        const zp = zero.map(rowOf).filter(playedB), sh = b => { const m = statMap(b.statValues), fg = parseStat(m.fg); return { pts: firstNum(m.pts) || 0, min: boxMin(b) || 0, fgm: fg?.[0] || 0, fga: fg?.[1] || 0 }; };
        let eff = '';
        if (zp.length >= 3) { const z = zp.map(sh), o = gs.filter(x => rest(x)).map(rowOf).filter(playedB).map(sh), S = (a, k) => a.reduce((q, r) => q + r[k], 0);
          if (o.length) eff = `, ${(S(z, 'pts') / S(z, 'min')).toFixed(2)} pts a minute vs ${(S(o, 'pts') / S(o, 'min')).toFixed(2)}${S(z, 'fga') && S(o, 'fga') ? `, FG ${Math.round((100 * S(z, 'fgm')) / S(z, 'fga'))}% vs ${Math.round((100 * S(o, 'fgm')) / S(o, 'fga'))}%` : ''}`; }
        const high = (known >= 2 && sat / known >= 0.5) || (age >= 33 && sat >= 1), med = !high && ((sat === 1 && known >= 3) || (age >= 32 && m0.n >= 2 && m1.n && m1.avg - m0.avg >= 3));
        const risk = high ? 'rest risk HIGH' : med ? 'rest risk MEDIUM' : known < 2 ? 'thin — too few such nights on file' : sat ? 'rest risk low' : 'has played them';
        rows.push(`${pname(p)}${age ? ` (age ${age})` : ''} on 0 rest this season played ${played} of ${known}${sat || hurt ? ` (sat ${sat + hurt}${sat ? `, ${sat} with no injury listed${sat > 1 ? ' each time' : ''}` : ''}${hurt ? `, ${hurt} hurt` : ''})` : ''}${known < zero.length ? `, ${zero.length - known} not on file` : ''}${m0.n ? `, ${f1(m0.avg)} min vs ${f1(m1.avg)} on 1+ rest (${m0.n} game${m0.n === 1 ? ' — thin' : 's'})` : ''}${eff} → ${risk}: check INJURIES / STATUS`);
      });
      if (rows.length) out.push(`${tk(tid)} — ${b2b ? '2nd night of a back-to-back' : '3rd game in 4 nights'} tonight: ${rows.join(' · ')}`);
    });
    return out;
  }
  /* ---------- soccer goals model: the script's own expected goals from Real's results and xG (no odds), the way basketball has its
     scoring model. Each side's attack and defence against the league average — goals and xG blended, because xG says more about what
     comes next — home and away, pulled toward average while matches are few. In-game it is NOT "the goals so far plus the pre-match
     rate": see soccerRest (the shape of a match, game state, red cards) and xgTempo (chances created — never the goals themselves). */
  const GOALS_LG = 1.35;         // goals per side per match when the league table isn't on hand
  const HOME_EDGE = [0.9, 1.1];  // [away, home]: the home side scores about a fifth more than the visitors
  function goalsModel(d) {
    const game = d.game;
    if (!d.flow?.sched) return null;
    const tables = Object.values(d.extra?.standings?.tables || {});
    let lg = GOALS_LG, lgN = 0; // the league both sides play in: goals per side per match, from its table
    for (const t of tables) { const rows = (t.rows || []).filter(r => r.gf != null && r.w + r.l + r.t > 0); if (rows.length < 6 || !rows.some(r => d.teamIds.includes(r.id))) continue; const gp = rows.reduce((x, r) => x + r.w + r.l + r.t, 0), gf = rows.reduce((x, r) => x + +r.gf, 0); if (gp >= 20 && gf > 0) { lg = Math.max(0.9, Math.min(1.9, gf / gp)); lgN = gp; break; } }
    const tableRow = tid => { for (const t of tables) { const r = (t.rows || []).find(x => x.id === tid); if (r) return r; } return null; };
    const side = (tid, atHome) => {
      const all = (d.flow.sched[tid] || []).map(it => ({ ...schedScore(it), s: it.s, home: it.v === 'vs' ? true : it.v === '@' ? false : null })).filter(x => Number.isFinite(x.us));
      const cur = all.filter(x => x.s === game.season), list = cur.length >= 5 ? cur : all.filter(x => x.s !== game.season).slice(-Math.max(0, 10 - 2 * cur.length)).concat(cur);
      if (!list.length) return null;
      const n = list.length, avg = (arr, k) => arr.reduce((x, y) => x + y[k], 0) / arr.length, ven = list.filter(x => x.home === atHome);
      const xs = []; // xG for and against, from the team boxes of the recent matches read in full
      for (const full of Object.values(d.deep || {})) { const tb = full?.gameBoxScore?.teamBoxScores || [], me = tb.find(t => t.teamId === tid), op = tb.find(t => t.teamId !== tid); if (!me || !op) continue; const f = firstNum(statMap(me.statValues).xG), a = firstNum(statMap(op.statValues).xG); if (f != null && a != null && f + a > 0) xs.push([f, a]); }
      const row = tableRow(tid), gp = row ? row.w + row.l + row.t : 0, per = v => (v == null || !gp ? null : +v > 6 ? +v / gp : +v); // the table's xG is a season total in some leagues, per match in others
      const o = { n, cur: cur.length, gf: avg(list, 'us'), ga: avg(list, 'them'), vn: ven.length, vgf: ven.length ? avg(ven, 'us') : null, vga: ven.length ? avg(ven, 'them') : null,
        xn: xs.length, xgf: xs.length ? xs.reduce((x, y) => x + y[0], 0) / xs.length : null, xga: xs.length ? xs.reduce((x, y) => x + y[1], 0) / xs.length : null, sxg: row ? per(row.xg) : null, sxga: row ? per(row.xgc) : null };
      const xf = o.sxg ?? o.xgf, xa = o.sxga ?? o.xga, xw = xf == null ? 0 : o.sxg != null ? 0.6 : 0.6 * (o.xn / (o.xn + 4)), shrink = r => (n * r + 6) / (n + 6);
      o.att = shrink(((1 - xw) * o.gf + xw * (xf ?? o.gf)) / lg); o.def = shrink(((1 - xw) * o.ga + xw * (xa ?? o.ga)) / lg);
      // at this venue: better or worse than its overall, against what's usual for home / away — pulled in while matches are few
      const vf = o.vn && o.gf > 0 ? o.vgf / o.gf / HOME_EDGE[atHome ? 1 : 0] : 1, vd = o.vn && o.ga > 0 ? o.vga / o.ga / HOME_EDGE[atHome ? 0 : 1] : 1;
      o.venF = Math.max(0.85, Math.min(1.15, (o.vn * vf + 10) / (o.vn + 10))); o.venD = Math.max(0.85, Math.min(1.15, (o.vn * vd + 10) / (o.vn + 10)));
      return o;
    };
    const sa = side(game.awayTeamId, false), sh = side(game.homeTeamId, true);
    if (!sa || !sh) return null;
    const lim = v => Math.max(0.2, Math.min(4, v)), expA = lim(lg * HOME_EDGE[0] * sa.att * sa.venF * sh.def * sh.venD), expH = lim(lg * HOME_EDGE[1] * sh.att * sh.venF * sa.def * sa.venD);
    const pois = (m, k) => { let q = Math.exp(-m); for (let i = 1; i <= k; i++) q *= m / i; return q; };
    let hw = 0, dr = 0, aw = 0, o25 = 0, bt = 0;
    for (let i = 0; i <= 9; i++) for (let j = 0; j <= 9; j++) { const q = pois(expA, i) * pois(expH, j); if (i > j) aw += q; else if (i < j) hw += q; else dr += q; if (i + j > 2.5) o25 += q; if (i > 0 && j > 0) bt += q; }
    const out = { soccer: true, sides: [sa, sh], lg, lgN, reg: 90, pre: { a: expA, h: expH, T: expA + expH, otPts: 0, final: expA + expH, sd: learnedSd('soccer', 'tot', 1), hw, dr, aw, o25, bt } };
    if (d.live) {
      const sc = [+game.awayTeamScore || 0, +game.homeTeamScore || 0], f = Math.max(0, Math.min(1, d.flow?.now?.xNow > 0 ? d.flow.now.xNow : 1 - fracLeft(game, 'soccer')));
      const tb = d.stats?.gameBoxScore?.teamBoxScores, val = (id, lab) => teamStatValue(tb, id, [[lab]]), both = lab => [val(game.awayTeamId, lab), val(game.homeTeamId, lab)];
      const xg = both('xG'), rc = d.stats?.metadata?.scorers?.redCards || game.scorers?.redCards || {};
      const reds = [val(game.awayTeamId, 'red') ?? (rc.away || []).length, val(game.homeTeamId, 'red') ?? (rc.home || []).length];
      const xgKnown = xg[0] != null && xg[1] != null && (xg[0] + xg[1] > 0 || sc[0] + sc[1] === 0), ahead = xgKnown ? sc[0] + sc[1] - xg[0] - xg[1] : null, lucky = ahead != null && ahead >= 1;
      // the chances created so far nudge each side's rate — but when the goals are already well ahead of the chances, only downward
      const tempo = [xgTempo(xg[0], expA * goalCurve(f), f * 90), xgTempo(xg[1], expH * goalCurve(f), f * 90)].map(v => (lucky ? Math.min(1, v) : v));
      const x = soccerRest(expA, expH, 0, 0, sc[0], sc[1], 1, 1 - f, { redA: reds[0], redH: reds[1], tempoA: tempo[0], tempoH: tempo[1] });
      out.live = { f, sc, rest: [x.ra, x.rh], a: sc[0] + x.ra, h: sc[1] + x.rh, T: sc[0] + sc[1] + x.ra + x.rh, otPts: 0, final: sc[0] + sc[1] + x.ra + x.rh, left: 1 - goalCurve(f),
        xg: xgKnown ? xg : null, sot: both('sot'), shots: both('chance'), pos: both('pos'), cor: both('cor'), reds, tempo, state: [stateMult(sc[0], sc[1]), stateMult(sc[1], sc[0])], ahead, lucky, sd: learnedSd('soccer', 'tot', Math.max(0.03, 1 - f)) };
    }
    return out;
  }
  /** How much the shown projected total leans on the model vs Claude: learned from both one's misses on your graded games
   *  (starts at 60% model — the backtests favour it), never below 20% or above 85% either way. */
  function modelWeight(sport, live) {
    const prior = TOTAL_SD[sport] || 15, mx = getLearn(sport).mix?.[live ? 'live' : 'pre'], k = 10;
    const doubt = sport === 'soccer' && live ? 2.5 : 1.5; // soccer in-game starts further toward the model (about 70%): a flurry of goals pulls a reading up more than it should
    const mseC = ((mx?.c || 0) + k * prior * prior * doubt) / ((mx?.n || 0) + k), mseM = ((mx?.m || 0) + k * prior * prior) / ((mx?.n || 0) + k);
    return Math.max(0.2, Math.min(0.85, mseC / (mseC + mseM)));
  }

  // Small summaries of finished games are kept (they never change), so each game is read from Real only once.
  const cacheGet = key => { try { const v = GM_getValue(key, null); return v ? JSON.parse(v) : null; } catch { return null; } };
  const flowGet = (sport, id) => cacheGet(`flow2:${sport}:${id}`);
  const flowPut = (sport, id, v) => cachePut(`flow2:${sport}:${id}`, v);
  /** Every finished game of this sport whose minute-by-minute summary is saved (grows as you browse), plus the ones given. */
  function flowPool(sport, extra) {
    const out = new Map(), pre = `flow2:${sport}:`;
    let idx = [];
    try { idx = JSON.parse(GM_getValue('flowidx', '[]')); } catch { /* none yet */ }
    // (a summary saved before 1.25's regulation fix of a game with more periods than regulation stays out: its 1/16 timeline has the
    // overtime in it — until seedPool or a reading reads it again; the other old ones are off by a minute at most and stay in)
    const ok = v => v && v.tl && !(flowStale(v, sport) && v.lab.length > (REG_PERIODS[sport] || 99));
    for (const k of idx.slice(-2500)) if (k.startsWith(pre)) { const v = cacheGet(k); if (ok(v)) out.set(k, v); }
    for (const [id, v] of Object.entries(extra || {})) if (ok(v)) out.set(pre + id, v);
    return [...out.values()];
  }
  /** (1.25) …the same for the play-by-play summaries that carry the score states (soccer's league pool for XG & COMEBACKS and
   *  TRAILING-SIDE PRESSURE): the most recent `max` saved, plus the ones given. */
  function pbpPool(sport, extra, max = 400) {
    const out = new Map(), pre = `pbp2:${sport}:`;
    let idx = [];
    try { idx = JSON.parse(GM_getValue('flowidx', '[]')); } catch { /* none yet */ }
    for (const k of idx.filter(x => x.startsWith(pre)).slice(-max)) { const v = cacheGet(k); if (v && v.st) out.set(k, v); }
    for (const [id, v] of Object.entries(extra || {})) if (v && v.st) out.set(pre + id, v);
    return [...out.values()];
  }
  function cachePut(key, v) {
    try {
      GM_setValue(key, JSON.stringify(v));
      const idx = JSON.parse(GM_getValue('flowidx', '[]'));
      const was = idx.indexOf(key); if (was >= 0) idx.splice(was, 1); // (a key saved again — a summary re-read in 1.25 — moves to the end: listed twice, trimming the old entry would delete the new value)
      idx.push(key);
      while (idx.length > 3000) { const old = idx.shift(); try { GM_deleteValue(old); } catch { /* ignore */ } }
      GM_setValue('flowidx', JSON.stringify(idx));
    } catch { /* storage full or unavailable — just don't cache */ }
  }
  /** A team's finished games from its schedule (last season + this season), oldest first. */
  const schedGames = sch => (sch?.schedule?.sections || []).filter(sec => !/pre-?season|off-?season|all-?star/i.test(sec.title || ''))
    .flatMap(sec => sec.items || []).filter(it => it && it.type === 'game' && it.gameId && /final|closed|complete/i.test(it.status || '') && it.outcome);

  /* ---------- basketball shot charts → shot profile by zone */
  const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']);
  const ZONES = ['rim', 'paint', 'mid', 'corner3', 'arc3'];
  function shotSummary(j, sport) {
    const shots = j?.shots || [];
    if (!shots.length) return { none: 1 };
    const arc = sport === 'nba' ? 23.75 : 22.15, corner = sport === 'nba' ? 22 : 21.65;
    const out = {};
    for (const sh of shots) {
      const dx = sh.x - 43, dy = sh.y * 0.5 - 25, dist = Math.hypot(dx, dy); // half court: basket at x≈43 ft, y = % of 50 ft
      const z = Math.abs(dy) >= corner - 0.3 && sh.x >= 33 ? 'corner3' : dist >= arc - 0.3 ? 'arc3' : dist < 4 ? 'rim' : dist < 10 ? 'paint' : 'mid';
      const t = (out[sh.teamId] ||= Object.fromEntries(ZONES.map(k => [k, [0, 0]])));
      t[z][0]++; if (sh.isMadeShot) t[z][1]++;
    }
    return out;
  }

  /* ---------- baseball scorebook → plate appearances by time through the order, batted-ball mix, lineup slots */
  const PA_HIT = { '1B': 1, '2B': 2, '3B': 3, HR: 4 };
  function scorebookSummary(j) {
    const sb = j?.scorebooks;
    if (!sb || !sb.away || !sb.home) return { none: 1 };
    const side = x => {
      const o = { team: null, tto: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], bb: { gb: 0, fb: 0, ld: 0, pu: 0 }, first: +(x.inningTotals?.['1']?.runs) || 0, lineup: [] };
      for (const b of x.batters || []) {
        const starter = (b.players || [])[0];
        if (starter) { o.team ||= starter.teamId; }
        const pas = Object.entries(b.cells || {}).flatMap(([inn, cs]) => (cs || []).map(c => ({ inn: +inn, ...c }))).sort((p, q) => (p.playId || 0) - (q.playId || 0));
        let n = 0;
        for (const c of pas) {
          const nt = String(c.notation || '').toUpperCase();
          if (!nt || nt === 'GR') continue;
          const k = Math.min(n, 3); n++;
          const hit = PA_HIT[nt] || 0, onb = hit || /^(BB|IBB|HBP|HP)$/.test(nt);
          const row = o.tto[k]; row[0]++; if (onb) row[1]++; if (hit) row[2]++; if (/^K/.test(nt)) row[3]++; if (nt === 'HR') row[4]++;
          if (/^\d(-\d)+$|U$/.test(nt)) o.bb.gb++; else if (/^F\d|^FO/.test(nt)) o.bb.fb++; else if (/^L\d/.test(nt)) o.bb.ld++; else if (/^P\d/.test(nt)) o.bb.pu++;
        }
        if (starter) o.lineup.push([b.lineupSlot, starter.id, starter.displayName || starter.lastName || '', pas.filter(c => !c.playerId || c.playerId === starter.id).length]);
      }
      return o;
    };
    return { a: side(sb.away), h: side(sb.home) };
  }

  /* ---------- baseball hit charts → contact quality (exit velocity, launch angle, expected average) */
  function hitSummary(j) {
    const b = j?.hitChartInfo?.battedBalls || [];
    if (b.length < 8) return null;
    const f = list => {
      const ev = list.map(x => +x.exitVelocity).filter(Number.isFinite), la = list.map(x => +x.launchAngle).filter(Number.isFinite), xb = list.map(x => +x.xba).filter(Number.isFinite);
      const pct = (arr, fn) => (arr.length ? Math.round((100 * arr.filter(fn).length) / arr.length) : null);
      const avgv = arr => (arr.length ? arr.reduce((p, q) => p + q, 0) / arr.length : null);
      return { n: list.length, ev: avgv(ev)?.toFixed(1), hard: pct(ev, v => v >= 95), sweet: pct(la, v => v >= 8 && v <= 32), gb: pct(la, v => v < 10), fb: pct(la, v => v >= 25 && v <= 50), xba: avgv(xb)?.toFixed(3), ba: (list.filter(x => x.isHit).length / list.length).toFixed(3), hr: list.filter(x => x.isHit && x.distance >= 330 && x.launchAngle >= 20).length };
    };
    return { season: f(b), last: f(b.slice(-40)), max: Math.max(...b.map(x => +x.exitVelocity || 0)) };
  }

  /* ---------- small stat helpers shared by the readings */
  const parseStat = v => { const t = String(v ?? '').trim(); let m; if ((m = /^(-?[\d.]+)\s*\/\s*(-?[\d.]+)$/.exec(t))) return [+m[1], +m[2]]; if ((m = /^(-?[\d.]+)\s*-\s*(\d+)$/.exec(t))) return [+m[1], +m[2]]; const x = parseFloat(t); return Number.isFinite(x) ? [x] : null; };
  const firstNum = v => { const a = parseStat(v); return a ? a[0] : null; };
  const toMin = v => { const m = /^(\d+):(\d{2})$/.exec(String(v ?? '').trim()); return m ? +m[1] + +m[2] / 60 : firstNum(v); };
  const statMap = list => Object.fromEntries((list || []).map(q => [q.label, q.value]));
  const pidOf = b => b.playerId || b.player?.id;
  const appeared = b => !!b && !b.didNotPlay && b.played !== false && (b.minutes == null ? (b.statValues || []).length > 0 : +b.minutes > 0);

  /* ---------- (1.26) basketball helpers shared by the readings (Grok's readings). Everything here reads what collect() already has —
     the games read in full (d.deep), the key players' logs (d.feeds), the timelines (d.flow) — no request of its own. */
  const isStarter = b => !!b && (b.started === 1 || b.started === true);
  /** A box or log row's minutes: Real's "min" (mm:ss or a number; hockey's "toi"), else its minutes + seconds. */
  const boxMin = b => { const m = statMap(b?.statValues || []); return toMin(m.min ?? m.toi) ?? (Number.isFinite(+b?.minutes) ? +b.minutes + (+b.seconds || 0) / 60 : null); };
  /** One side's starters in one game (its rows): the ones Real marks, else — college boxes often mark none — its top five by minutes. */
  const startersOf = rows => {
    const r = (rows || []).filter(b => b && !b.didNotPlay && b.played !== false), m = r.filter(isStarter);
    return m.length ? m : r.filter(b => (boxMin(b) || 0) > 0).sort((x, y) => boxMin(y) - boxMin(x)).slice(0, 5);
  };
  /** Each game read in full of a side (G: tid → moreReadings' games), summed from its PLAYERS' rows — college team boxes add team rebounds
   *  and team turnovers, so a player's share has to be of the players' sum: minutes, rebounds, made / tried baskets, assists, points, and
   *  each player's own line (pl: id → { name, pos, min, reb, oreb, dreb, ast, fgm, fga, tpm, tpa, pts, pf, st }). */
  const teamSums = (G, tid) => (G?.[tid] || []).map(g => {
    const out = { id: g.id, g, min: 0, reb: 0, oreb: 0, dreb: 0, fgm: 0, fga: 0, ast: 0, pts: 0, pl: new Map() };
    for (const b of (g.full?.playerBoxScores || []).filter(b => b.teamId === tid && appeared(b))) {
      const m = statMap(b.statValues), fg = parseStat(m.fg) || [0, 0], t3 = parseStat(m['3fg']) || [0, 0], min = boxMin(b) || 0;
      const x = { name: pname(b.player), pos: String(b.position || b.player?.position || ''), min, reb: firstNum(m.reb) || 0, oreb: firstNum(m.oreb) || 0, dreb: firstNum(m.dreb) || 0, ast: firstNum(m.ast) || 0,
        fgm: fg[0] || 0, fga: fg[1] || 0, tpm: t3[0] || 0, tpa: t3[1] || 0, pts: firstNum(m.pts) || 0, pf: firstNum(m.pf), st: isStarter(b) };
      out.pl.set(pidOf(b), x);
      for (const k of ['min', 'reb', 'oreb', 'dreb', 'ast', 'fgm', 'fga', 'pts']) out[k] += x[k];
    }
    return out;
  });
  /** A key player's minutes from his season log (d.feeds[i]) — what MINUTES WATCH, MINUTES BY GAME SCRIPT and MINUTES FROM HERE share:
   *  his usual, the last 3, the most in his last 10, his minutes in one-sided (15+; hockey / soccer 3+) and closer games, his starts.
   *  `rows`: the newest rows read (MINUTES WATCH: 14, the games he missed among them); `played`: the newest games he played instead. */
  function minLoad(d, i, { rows = 14, played: firstPlayed = 0, sport = d?.game?.sport } = {}) {
    const all = d?.feeds?.[i]?.playerBoxScores || [], hoops = HOOPS.has(sport);
    const played = b => !!b && b.played !== false && !b.didNotPlay && (boxMin(b) || 0) > 0;
    const log = firstPlayed ? all.filter(played).slice(0, firstPlayed) : all.slice(0, rows);
    const P = log.filter(played), ms = P.map(boxMin).filter(Number.isFinite), av = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
    const margin = b => { if (b.homeTeamScore != null && b.awayTeamScore != null) return Math.abs(+b.homeTeamScore - +b.awayTeamScore); const m = /(\d+)\s*-\s*(\d+)/.exec(String(b.gameResultLabel || '')); return m ? Math.abs(+m[1] - +m[2]) : null; }, big = hoops ? 15 : 3;
    const blow = P.filter(b => (margin(b) ?? 0) >= big).map(boxMin).filter(Number.isFinite), close = P.filter(b => margin(b) != null && margin(b) < big).map(boxMin).filter(Number.isFinite);
    return { log, P, ms, played, big, usual: av(ms), l3: av(ms.slice(0, 3)), mx10: ms.length ? Math.max(...ms.slice(0, 10)) : NaN, blow: av(blow), blowN: blow.length, close: av(close), closeN: close.length, starts: P.filter(isStarter).length, n: ms.length };
  }
  /** League baselines for basketball (approximate; pace = possessions a game, rtg = points per 100, tor / ftp = turnovers / free throws tried
   *  per own possession, p2 / p3 / ft = shooting, ftr = free throws tried per shot) — shrunk toward the games read in full (d.deep, every
   *  team box of them: k = 60 team-games). No storage of its own. */
  const LG_HOOPS = { nba: { pace: 99.5, rtg: 115, tor: 0.14, ftp: 0.22, p2: 0.54, p3: 0.36, ft: 0.78, ftr: 0.245 }, wnba: { pace: 80, rtg: 103, tor: 0.17, ftp: 0.24, p2: 0.49, p3: 0.34, ft: 0.8, ftr: 0.27 },
    ncaam: { pace: 68, rtg: 107, tor: 0.175, ftp: 0.29, p2: 0.51, p3: 0.34, ft: 0.72, ftr: 0.34 }, ncaaw: { pace: 70, rtg: 93, tor: 0.21, ftp: 0.24, p2: 0.46, p3: 0.31, ft: 0.71, ftr: 0.33 } };
  /** A basketball team box's numbers (made / tried as two numbers). */
  const hoopsBox = t => { const m = statMap(t?.statValues), fg = parseStat(m.fg) || [0, 0], tp = parseStat(m['3fg']) || [0, 0], ft = parseStat(m.fts) || [0, 0]; return { fgm: fg[0] || 0, fga: fg[1] || 0, tpm: tp[0] || 0, tpa: tp[1] || 0, ftm: ft[0] || 0, fta: ft[1] || 0, oreb: firstNum(m.oreb) || 0, dreb: firstNum(m.dreb) || 0, to: firstNum(m.to) || 0, pot: firstNum(m.pot) || 0 }; };
  const hoopsPoss = x => x.fga + 0.44 * x.fta - x.oreb + x.to;
  function lgHoops(sport, d) {
    const C = LG_HOOPS[sport];
    if (!C) return null;
    let n = 0; const s = { P: 0, pts: 0, to: 0, fta: 0, ftm: 0, fga: 0, fgm: 0, tpm: 0, tpa: 0 }, seen = new Set();
    for (const [id, full] of Object.entries(d?.deep || {})) {
      if (+id === d?.game?.id || seen.has(String(id))) continue; seen.add(String(id));
      const tb = full?.gameBoxScore?.teamBoxScores || []; if (tb.length !== 2) continue;
      const [a, b] = tb.map(hoopsBox); if (!a.fga || !b.fga) continue;
      const P = (hoopsPoss(a) + hoopsPoss(b)) / 2; if (!(P > 0)) continue;
      for (const x of [a, b]) { n++; s.P += P; s.pts += 2 * x.fgm + x.tpm + x.ftm; for (const k of ['to', 'fta', 'ftm', 'fga', 'fgm', 'tpm', 'tpa']) s[k] += x[k]; }
    }
    const k = 60, sh = (v, c) => (n && Number.isFinite(v) ? (n * v + k * c) / (n + k) : c), q = (a, b) => (b > 0 ? a / b : NaN);
    return { n, pace: sh(q(s.P, n), C.pace), rtg: sh(q(100 * s.pts, s.P), C.rtg), tor: sh(q(s.to, s.P), C.tor), ftp: sh(q(s.fta, s.P), C.ftp),
      p2: sh(q(s.fgm - s.tpm, s.fga - s.tpa), C.p2), p3: sh(q(s.tpm, s.tpa), C.p3), ft: sh(q(s.ftm, s.fta), C.ft), ftr: sh(q(s.fta, s.fga), C.ftr), tries3: s.tpa };
  }
  /** (1.26) MINUTES FROM HERE (basketball, live): each key player's minutes so far and what is left for him — the regulation minutes left ×
   *  his usual share of a game (his log: minLoad), then, in this order: gone (fouled out, or hurt tonight and not back) → nothing more;
   *  foul trouble (the stretch he sits: the rest of the half with early fouls, the closing minutes only with one foul left…) at a fraction
   *  of his share; garbage time in a blowout's 2nd half (starters ×0.35, the bench lifted) or a blowout watch (starters ×0.8); a night far
   *  ahead of his usual capped near his most, one far behind cut ("out of the rotation tonight?"). In overtime: the overtime's minutes
   *  left × 0.9 for a starter, × 0.2 for anyone else. Returns the section's lines (none before the game or without a clock). */
  function minutesFromHere(d, { tk, sport, game, nameOf = pname, lim = FOUL_LIMIT[sport] } = {}) {
    const P = REG_PERIODS[sport], pm = PERIOD_MIN[sport], per = +game?.period || 0;
    if (!d?.live || !HOOPS.has(sport) || !P || !pm || !per || game.timeRemainingMinutes == null || !d.key?.length) return [];
    const REG = P * pm, ot = per > P, clk = Math.max(0, Math.min(ot ? OT_MIN[sport] || 5 : pm, (+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60));
    const r = ot ? clk : (P - per) * pm + clk, el = ot ? REG : REG - r, half2 = !ot && per > P / 2, pro = sport === 'nba' || sport === 'wnba';
    const sc = [+game.awayTeamScore || 0, +game.homeTeamScore || 0], M = Math.abs(sc[1] - sc[0]), lead = sc[1] > sc[0] ? game.homeTeamId : game.awayTeamId;
    const box = d.stats?.playerBoxScores || [], inj = d.stats?.stats?.injuries || [], f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), half = v => String(Math.round(v * 2) / 2);
    const garbage = half2 && (M >= 25 || (M >= 20 && r <= 12) || (M >= 16 && r <= 5)), watch = half2 && !garbage && M >= 12 && M <= 19 && r <= 12;
    // the stretches a player in foul trouble sits most of: [down to this many minutes left, the share of his usual minutes he plays there, why]
    const foulRules = pf => {
      const R = [];
      if (pro) {
        if ((per === 1 && pf >= 2) || (per === 2 && pf >= 3)) R.push([REG / 2, 0.25, 'sits the rest of the half']);
        if (per === 3 && pf === 4) R.push([pm, 0.4, '4 fouls: sits much of the 3rd']);
        if (pf === lim - 1) R.push([6, 0.2, 'closing minutes only']);
      } else if (sport === 'ncaam') {
        if (per === 1 && pf >= 2) R.push([REG / 2, 0.2, 'sits the rest of the half']);
        if (per === 2 && pf === 3 && r > 10) R.push([10, 0.7, '3 fouls: eased in until the last 10 minutes']);
        if (per >= 2 && pf === lim - 1) R.push([5, 0.3, 'closing minutes only']);
      } else {
        if ((per === 1 && pf >= 2) || (per === 2 && pf >= 3)) R.push([REG / 2, 0.25, 'sits the rest of the half']);
        if (pf === lim - 1) R.push([5, 0.3, 'closing minutes only']);
      }
      return R.filter(x => x[0] < r);
    };
    const share = (R, rr) => { // the minutes he plays of the rr left, at his full share = 1 outside the rules' stretches
      const pts = [...new Set([0, rr, ...R.map(x => x[0]).filter(x => x > 0 && x < rr)])].sort((a, b) => a - b);
      let m = 0; for (let k = 1; k < pts.length; k++) { const mid = (pts[k - 1] + pts[k]) / 2; m += (pts[k] - pts[k - 1]) * Math.min(1, ...R.filter(x => mid > x[0]).map(x => x[1])); }
      return m;
    };
    const out = {};
    d.key.forEach((p, i) => {
      if (p.teamId == null || (out[p.teamId] ||= []).length >= 8) return;
      const b = box.find(x => pidOf(x) === p.id); if (!b) return;
      const mm = statMap(b.statValues); if (b.minutes == null && mm.min == null) return; // (Real's college live boxes may carry no minutes)
      const so = boxMin(b) || 0, st = isStarter(b); if (!st && so < 5) return;
      const ld = minLoad(d, i, { sport }); if (!(ld.n >= 3) || !Number.isFinite(ld.usual)) return;
      const usual = ld.usual, s = Math.min(0.95, usual / REG), pf = firstNum(mm.pf) || 0, why = [], starter = st || usual >= 28;
      let rem;
      const gone = goneFor(b, sport), hurt = inj.find(x => (x.player?.id != null && x.player.id === p.id) || (pname(x.player) && pname(x.player) === pname(p)));
      if (gone) { rem = 0; why.push(gone); }
      else if (hurt && !/returned|back/i.test(`${hurt.status || ''} ${hurt.boxScoreLabel || ''}`)) {
        if (/question|doubt|probable/i.test(`${hurt.status || ''} ${hurt.boxScoreLabel || ''}`)) { rem = 0.5 * s * r; why.push(`hurt tonight (${hurt.boxScoreLabel || hurt.status}): half his share`); }
        else { rem = 0; why.push(`hurt tonight (${hurt.boxScoreLabel || hurt.status || 'out'})`); }
      } else if (ot) { rem = (starter ? 0.9 : 0.2) * r; why.push(starter ? 'overtime: a starter plays most of it' : 'overtime: the starters play it'); }
      else {
        const R = foulRules(pf); rem = s * share(R, r);
        for (const x of R) why.push(x[2]);
        if (garbage) {
          if (starter) { rem *= 0.35; why.push('garbage time: the starters sit'); }
          else if (usual < 20) { rem = Math.min(rem * 1.6, 0.8 * r); why.push('garbage time: the bench plays'); }
        } else if (watch && starter) { rem *= 0.8; why.push("blowout watch: starters' minutes trimmed"); }
        if ((garbage || watch) && ld.blowN >= 2) why.push(`his minutes in games decided by ${ld.big}+ ${f1(ld.blow)} vs ${f1(usual)} usual`);
        const exp = s * el;
        if (so >= exp + 4) { const cap = Math.max(ld.mx10 + 2, usual + 4); if (so + rem > cap) { rem = Math.max(0, cap - so); why.push(`well ahead of his usual load: kept near his most (${Math.round(ld.mx10)} in his last 10)`); } }
        else if (half2 && !R.length && so <= exp - 6) { rem *= 0.6; why.push('short night — out of the rotation tonight?'); }
      }
      out[p.teamId].push(`${nameOf(p)}${st ? '' : ' (bench)'} ${f1(so)} min, ${pf} PF → about ${half(so + rem)} total${why.length ? ` (${why.join('; ')})` : ''}`);
    });
    const rows = (d.teamIds || []).filter(t => out[t]?.length).map(t => `${tk(t)}: ${out[t].join(' · ')}`);
    if (!rows.length) return [];
    const cs = Math.round(clk * 60), clock = `${Math.floor(cs / 60)}:${String(cs % 60).padStart(2, '0')}`;
    return [`LIVE ${ot ? 'overtime' : partWord(['', '1st', '2nd', '3rd', '4th'][per] || `${per}th`, sport)} ${clock}, ${M ? `${tk(lead)} up ${M}` : 'level'} — ${f1(r)} ${ot ? 'overtime' : 'regulation'} minutes left${garbage ? ' · a blowout: garbage time' : watch ? ' · blowout watch' : ''}`, ...rows];
  }
  /** A whole 17-point timeline (flowSummary's tl) of a side's game: from 0-0, never going down, scoring after the half (a cut-off feed
   *  would read as a scoreless 2nd half). */
  const wholeTl = sm => !!sm && !sm.none && Array.isArray(sm.tl) && sm.tl.length === 17 && sm.tl.every((x, k) => Array.isArray(x) && (k ? x[0] >= sm.tl[k - 1][0] && x[1] >= sm.tl[k - 1][1] : x[0] === 0 && x[1] === 0)) && sm.tl[16][0] + sm.tl[16][1] > sm.tl[8][0] + sm.tl[8][1];

  /* ---------- standings: both sides' conference/league tables (+ the college Top 25), kept for 3 hours */
  const CONF_ALIAS = { big10: 'b10', bigten: 'b10', big12: 'b12', pac12: 'p12', sunbelt: 'sbc', american: 'aac', americanathletic: 'aac', mountainwest: 'mwc', cusa: 'cusa', conferenceusa: 'cusa', midamerican: 'mac', atlanticcoast: 'acc', southeastern: 'sec', westcoast: 'wcc', atlantic10: 'a10', missourivalley: 'mvc' };
  const confKey = x => { const k = String(x || '').toLowerCase().replace(/conference/g, '').replace(/[^a-z0-9]/g, ''); return CONF_ALIAS[k] || k; };
  const slimRow = r => ({ id: r.teamId, name: r.name || null, w: +r.wins || 0, l: +r.losses || 0, t: +r.ties || 0, pct: r.percentage ?? null, pts: r.points ?? null, gb: r.gamesBack ?? null, rk: r.conferenceRank ?? null,
    l10: r.lastTenWins != null ? [+r.lastTenWins || 0, +r.lastTenLosses || 0, +r.lastTenTies || 0] : null, st: r.streakDescription || null,
    gd: r.additionalInfo?.goalDiff ?? null, gf: r.goals ?? r.additionalInfo?.goalsFor ?? null, ga: r.goalsConceded ?? null,
    xg: r.expectedGoals != null ? +r.expectedGoals : null, xgc: r.expectedGoalsConceded != null ? +r.expectedGoalsConceded : null });
  async function standingsFor(sport, season, confNames, realGet) {
    let info = cacheGet(`standinfo:${sport}`);
    if (!info || !('divs' in info) || Date.now() - info.at > 24 * 3600e3) {
      const j = await realGet(`/teamstandings/sport/${sport}`);
      if (!j?.info) return null;
      info = { at: Date.now(), confs: (j.info.conferences || []).map(c => ({ id: String(c.id), label: c.label || '', abbr: c.abbr || '' })), divs: j.info.showDivisions ? j.info.divisionConferenceMap || null : null };
      try { GM_setValue(`standinfo:${sport}`, JSON.stringify(info)); } catch { /* ignore */ }
    }
    const real = info.confs.filter(c => !/^(t25|playoffs|draft order)$/i.test(c.id) && !/playoff|draft/i.test(c.label));
    const match = n => real.find(c => [c.id, c.label, c.abbr].some(x => x && confKey(x) === confKey(n)))?.id;
    let ids;
    if (/^ncaa/.test(sport)) ids = [...new Set(confNames.map(match).filter(Boolean)), ...(info.confs.some(c => c.id === 'T25') ? ['T25'] : [])];
    else if (sport === 'soccer') ids = [...new Set(confNames.map(match).filter(Boolean))];
    else { // pro leagues: every conference (each division where the league is split into them), so every opponent's record is known
      ids = [];
      for (const c of real.slice(0, 4)) { const dv = info.divs?.[c.id]; if (Array.isArray(dv) && dv.length) for (const v of dv) ids.push(`${c.id}|${v}`); else ids.push(c.id); }
    }
    const tables = {};
    for (const id of ids) {
      const key = `stand:${sport}:${id}`;
      let t = cacheGet(key);
      if (!t || Date.now() - t.at > 3 * 3600e3) {
        const [conf, div] = id.split('|');
        const j = await realGet(`/teamstandings/sport/${sport}/conference/${encodeURIComponent(conf)}/division/${encodeURIComponent(div || 'all')}?season=${season}&expanded=true`);
        if (!j?.teamStandings?.length) continue;
        t = { at: Date.now(), legend: j.legend || [], rows: j.teamStandings.map(slimRow) };
        try { GM_setValue(key, JSON.stringify(t)); } catch { /* ignore */ }
      }
      tables[id] = t;
    }
    const labels = Object.fromEntries(info.confs.map(c => [c.id, c.label || c.id]));
    for (const id of Object.keys(tables)) if (id.includes('|')) { const [conf, div] = id.split('|'); labels[id] = `${labels[conf] || conf} — ${div}`; }
    return { tables, labels };
  }

  let collectToken = 0;
  let staticMemo = null; // the full read of the last game, so in-game updates only re-read what changes
  async function collect(gameId, sport, onStep) {
    // If you open another game meanwhile, this one stops asking Real for more (keeps us well under Real's rate limits).
    const token = ++collectToken;
    const realGet = path => { if (token !== collectToken) return Promise.reject(new Error('cancelled')); return realGetRaw(path); };
    const g = `/games/${gameId}/sport/${sport}`;
    onStep('Reading the game');
    const light = await realGet(`${g}/light`);
    let game = light && light.game;
    if (!game) throw new Error('game-not-found');
    if (isEnded(game)) return { game, ended: true };
    const live = isLive(game);
    // Real's live situational insights (e.g. NFL personnel, run/pass rate by down, success rate) — the details behind up to three of them
    const siItems = live ? (game.situationalInsights?.items || []).filter(x => x?.detailRef?.id).slice(0, 3) : [];
    const siDetail = siItems.length ? (await pool(siItems.map(x => () => realGet(`${g}/situational-insight?id=${encodeURIComponent(x.detailRef.id)}&revision=${encodeURIComponent(x.detailRef.revision || '')}`).catch(() => null)), 2)).map(j => j?.detail).filter(Boolean) : [];

    // In-game update of a game already read in full this session: history doesn't change mid-game, so only the live parts are re-read (seconds, not a minute).
    const memo = staticMemo && staticMemo.key === `${sport}:${gameId}` && Date.now() - staticMemo.at < 6 * 3600e3 ? staticMemo.data : null;
    if (memo && live) {
      onStep('Reading the game so far (everything else is already loaded)');
      const [stats, players, posts, markets, comments, lineup, plays, nowMom, fans, liveShots] = await pool([
        () => realGet(`${g}/stats`), () => realGet(`${g}/players`), () => realGet(`${g}/posts`),
        () => realGet(`/odds/markets?sport=${sport}&gameId=${gameId}`), () => realGet(`/comments/type/game/entity/${gameId}?sport=${sport}`),
        () => realGet(`${g}/gamelineup`), () => realGet(`${g}/plays`), () => realGet(`${g}/momentum`), () => realGet(`${g}/teamselect`),
        () => (HOOPS.has(sport) ? realGet(`${g}/shotchart`) : null),
      ], 2);
      const [na, nt] = INDIVIDUAL.has(sport) ? [sport === 'tennis' ? await realGet(`${g}/${FEED('all')}`).catch(() => null) : null, null] : await pool([() => realGet(`${g}/${FEED('all')}`), () => realGet(`${g}/${FEED('top')}`)], 2);
      memo.extra = { ...memo.extra, pbpNow: (!INDIVIDUAL.has(sport) && pbpSummary(na, sport)) || memo.extra?.pbpNow, topNow: topSummary(nt, sport) || memo.extra?.topNow, siDetail, tennisNow: (sport === 'tennis' && tennisSummary(na)) || memo.extra?.tennisNow };
      if (memo.extra.pbpNow && memo.extra.pbp) { try { memo.extra.tags = await tagNames(sport, { now: memo.extra.pbpNow }, realGet); } catch { /* keep the names already known */ } }
      if (memo.whoIs) { game = playerSides(game, memo.whoIs); playerStats(stats, game, memo.whoIs); for (const q of players?.players || []) if (q.id === game.awayTeamId || q.id === game.homeTeamId) { q.teamId = q.id; q.team = q.id === game.awayTeamId ? game.awayTeam : game.homeTeam; } }
      return { ...memo, game, live, stats: stats || memo.stats, players: players || memo.players, posts: posts || memo.posts, markets: markets || memo.markets, comments: comments || memo.comments, lineup, plays,
        flow: memo.flow ? { ...memo.flow, now: (nowMom && flowSummary(nowMom, sport)) || periodSummary(stats, game, sport) || memo.flow.now } : memo.flow, extra: { ...memo.extra, fans: fans || memo.extra?.fans, liveShots: liveShots ? shotSummary(liveShots, sport) : null }, fast: true };
    }

    onStep('Reading odds, polls, posts and players');
    const [stats, players, posts, markets, comments, lineup, plays] = await pool([
      () => realGet(`${g}/stats`),
      () => realGet(`${g}/players`),
      () => realGet(`${g}/posts`),
      () => realGet(`/odds/markets?sport=${sport}&gameId=${gameId}`),
      () => realGet(`/comments/type/game/entity/${gameId}?sport=${sport}`),
      () => realGet(`${g}/gamelineup`),
      () => (live ? realGet(`${g}/plays`) : null),
    ], 2);

    // Tennis: the sides are the two players, not their flags (see playerSides). Names come from the game, the player list, or the match's own feed.
    let whoIs = null, ownFeed = null;
    if (sport === 'tennis' && game.awayPlayerId != null && game.homePlayerId != null) {
      whoIs = {};
      for (const q of players?.players || []) if (q && q.id != null) whoIs[q.id] = q;
      if ((!game.awayPlayer && !whoIs[game.awayPlayerId]) || (!game.homePlayer && !whoIs[game.homePlayerId])) { ownFeed = await realGet(`${g}/${FEED('all')}`).catch(() => null); for (const k of ['awayPlayerBoxScore', 'homePlayerBoxScore']) { const pl = ownFeed?.matchPlayerBoxScores?.[k]?.player; if (pl && pl.id != null) whoIs[pl.id] = pl; } }
      game = playerSides(game, whoIs); playerStats(stats, game, whoIs);
      for (const q of players?.players || []) if (q.id === game.awayTeamId || q.id === game.homeTeamId) { q.teamId = q.id; q.team = q.id === game.awayTeamId ? game.awayTeam : game.homeTeam; }
    }
    const teamIds = [game.awayTeamId, game.homeTeamId].filter(Boolean);
    const apiTeam = t => (whoIs ? game.countryIds[t === game.awayTeamId ? 0 : 1] : t); // Real's team pages are still asked for by its own team id
    const solo = INDIVIDUAL.has(sport);
    onStep(solo ? 'Reading both sides\' history' : 'Reading both teams');
    const teamData = await pool(teamIds.flatMap(t => [
      () => (solo ? null : realGet(`/teams/${t}/sport/${sport}/roster/stats?gameId=${gameId}`)),
      () => realGet(`/teams/${apiTeam(t)}/sport/${sport}/recentgames`),
      () => realGet(`/teams/${apiTeam(t)}/sport/${sport}`), // city and full name ("Cleveland", "Cleveland Cavaliers") — the team inside a game only has "CLE / Cavaliers"
    ]), 2);

    if (whoIs) teamIds.forEach((pid, i) => {
      const list = (teamData[i * 3 + 1]?.games || []).map(x => playerSides({ ...x, sport: 'tennis' }, whoIs)); // (every match passes through, so opponents' names are learnt)
      teamData[i * 3 + 1] = { ...(teamData[i * 3 + 1] || {}), games: list.filter(x => x.sidesArePlayers && (x.awayTeamId === pid || x.homeTeamId === pid)) };
      teamData[i * 3 + 2] = { team: pid === game.awayTeamId ? game.awayTeam : game.homeTeam };
    });
    // Polls, the comments under them, and how the main lines moved.
    const pollIds = [...new Set((posts?.posts || []).flatMap(p => [p.additionalInfo?.pollId, ...(p.content?.nodes || []).map(n => n.pollId)]).filter(Boolean))].slice(0, 12);
    const talked = (posts?.posts || []).filter(p => p.commentCount > 0).sort((a, b) => b.commentCount - a.commentCount).slice(0, 6);
    onStep('Reading polls and comments');
    // (No line-movement or odds history: the reading is made without odds. Lines are only read as targets for the picks.)
    const [polls, postComments] = await Promise.all([
      pool(pollIds.map(id => () => realGet(`/polls/${id}`))),
      pool(talked.map(p => () => realGet(`/comments/type/post/entity/${p.id}?sport=${sport}`))),
    ]);
    const history = [];
    postComments.forEach((c, i) => { if (c) c.post = talked[i]; });

    // Deep dive: the last few games of each side in full — period-by-period scoring and box scores.
    const recentIds = [];
    teamIds.forEach((tid, i) => {
      const rg = (teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id)
        .sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, sport === 'golf' ? 0 : sport === 'ufc' ? 8 : solo ? DEEP_GAMES : DVP_GAMES);
      for (const x of rg) if (!recentIds.includes(x.id)) recentIds.push(x.id);
    });
    if (sport === 'golf' && stats?.previousYearGame?.id) recentIds.push(stats.previousYearGame.id);
    onStep(`Reading ${recentIds.length} recent games in full`);
    const deepList = await pool(recentIds.map(id => () => realGet(`/games/${id}/sport/${sport}/stats`)), 2);
    const deep = {};
    recentIds.forEach((id, i) => { if (deepList[i]) deep[id] = deepList[i]; });
    if (whoIs) for (const [id, st] of Object.entries(deep)) playerStats(st, teamData.flatMap(td => td?.games || []).find(x => x.id === +id) || null, whoIs);

    // Game flow: each side's last FLOW_GAMES games minute by minute (this season + last), head-to-head over both seasons.
    let flow = null;
    if (!solo) {
      onStep('Reading how both sides\' recent games unfolded');
      const seasonNow = game.season;
      const sched = await pool(teamIds.flatMap(t => [
        () => realGet(`/teams/${t}/sport/${sport}/schedule?season=${seasonNow - 1}`),
        () => realGet(`/teams/${t}/sport/${sport}/schedule?season=${seasonNow}`),
      ]), 2);
      const perTeam = {}, h2h = [], schedOut = {};
      teamIds.forEach((tid, i) => {
        const opp = teamIds[1 - i];
        const list = [...schedGames(sched[i * 2]).map(it => ({ ...it, season: seasonNow - 1 })), ...schedGames(sched[i * 2 + 1]).map(it => ({ ...it, season: seasonNow }))].filter(it => it.gameId !== game.id);
        if (i === 0) for (const it of list) if (it.opponent?.id === opp) h2h.push({ id: it.gameId, season: it.season, date: it.dateLabel, venue: it.venueLabel, outcome: it.outcome, score: it.scoreLabel });
        // fall back to (or top up with) the recent-games list when the schedule is thin
        const ids = list.map(it => it.gameId);
        const rg = (teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id).sort((x, y) => new Date(x.dateTime) - new Date(y.dateTime));
        for (const x of rg) if (!ids.includes(x.id)) ids.push(x.id);
        perTeam[tid] = ids.slice(-FLOW_GAMES);
        schedOut[tid] = list.filter(it => it.scoreLabel).map(it => ({ g: it.gameId, s: it.season, sc: it.scoreLabel, o: it.outcome, opp: it.opponent?.id, v: it.venueLabel, d: it.dateLabel }));
      });
      const want = [...new Set([...Object.values(perTeam).flat(), ...h2h.map(x => x.id)])];
      const sums = {};
      const missing = [], staleF = {}; // (a summary saved before 1.25's regulation fix that it changes — flowStale — is read once more, through the same pool; Real not answering keeps the old one)
      for (const id of want) { const c = flowGet(sport, id); if (c && !flowStale(c, sport)) sums[id] = c; else { if (c) staleF[id] = c; missing.push(id); } }
      if (missing.length) onStep(`Reading ${missing.length} games minute by minute${want.length - missing.length ? ` (${want.length - missing.length} already saved)` : ''}`);
      const got = await pool(missing.map(id => () => realGet(`/games/${id}/sport/${sport}/momentum`)), 2);
      const noFeed = [];
      missing.forEach((id, i) => {
        const j = got[i];
        if (!j || !j.game) { if (staleF[id]) sums[id] = staleF[id]; return; }
        const s2 = flowSummary(j, sport);
        if (!s2 && isEnded(j.game)) { noFeed.push([id, j.game]); return; }
        if (isEnded(j.game)) flowPut(sport, id, s2 || { none: 1 }); // finished games never change, so each is read only once
        sums[id] = s2 || { none: 1 };
      });
      if (noFeed.length) { // no minute-by-minute feed for these: build the timeline from their period scores instead
        onStep(`Reading ${noFeed.length} games period by period`);
        const st = await pool(noFeed.map(([id]) => () => realGet(`/games/${id}/sport/${sport}/stats`)), 2);
        noFeed.forEach(([id, gm], i) => { const s2 = periodSummary(st[i], gm, sport) || staleF[id] || { none: 1 }; if (s2 !== staleF[id]) flowPut(sport, id, s2); sums[id] = s2; });
      }
      const nowMom = live ? await realGet(`${g}/momentum`) : null;
      flow = { perTeam, sums, h2h, sched: schedOut, now: live ? (nowMom && flowSummary(nowMom, sport)) || periodSummary(stats, game, sport) : null };
    }

    // Sport-specific deep data on the same recent games: shot charts (basketball), scorebooks (baseball).
    const extra = { siDetail };
    const perKind = sport === 'mlb' || sport === 'ncaabb' ? 'scorebook' : HOOPS.has(sport) ? 'shotchart' : null;
    if (perKind) {
      const ids = recentIds.filter(id => deep[id]);
      const res = {}, miss = [];
      for (const id of ids) { const c = cacheGet(`${perKind}:${sport}:${id}`); if (c) res[id] = c; else miss.push(id); }
      if (miss.length) onStep(`Reading ${miss.length} ${perKind === 'scorebook' ? 'scorebooks (every plate appearance)' : 'shot charts (every shot)'}`);
      const got = await pool(miss.map(id => () => realGet(`/games/${id}/sport/${sport}/${perKind}`)), 2);
      miss.forEach((id, i) => { if (!got[i]) return; const v = perKind === 'scorebook' ? scorebookSummary(got[i]) : shotSummary(got[i], sport); res[id] = v; cachePut(`${perKind}:${sport}:${id}`, v); });
      extra[perKind] = res;
    }
    // Play by play: every play of each side's last PBP_GAMES games (kept once read), Real's top plays, tonight's when live.
    if (!solo) {
      const pbpIds = [...new Set(teamIds.flatMap(t => (flow?.perTeam?.[t]?.length ? flow.perTeam[t] : recentIds).slice(-(PBP_MORE[sport] || PBP_GAMES))))];
      const pbp = {}, top = {}, miss = [], missTop = [], stale = {};
      for (const id of pbpIds) {
        // (1.26) a summary saved under an older version of its sport's summary (PBP_V; 1.25's soccer / hockey score states count as 1) is
        // read once more — through the same pool, two at a time — and saved again; until that read works the old summary is used as it is
        const c = cacheGet(`pbp2:${sport}:${id}`); if (c && pbpV(c) >= (PBP_V[sport] || 0)) pbp[id] = c; else { if (c) stale[id] = c; miss.push(id); }
        const t = cacheGet(`top1:${sport}:${id}`); if (t) top[id] = t; else missTop.push(id);
      }
      if (miss.length) onStep(`Reading ${miss.length} games play by play (every play, run and drought${Object.keys(stale).length ? `; ${Object.keys(stale).length} saved before the newest play-by-play readings, read once more` : ''})`);
      const gotP = await pool(miss.map(id => () => realGet(`/games/${id}/sport/${sport}/${FEED('all')}`)), 2);
      miss.forEach((id, i) => { const v = pbpSummary(gotP[i], sport); if (!v) { if (stale[id]) pbp[id] = stale[id]; return; } pbp[id] = v; if (v.ended) cachePut(`pbp2:${sport}:${id}`, v); });
      const gotT = await pool(missTop.map(id => () => realGet(`/games/${id}/sport/${sport}/${FEED('top')}`)), 2);
      missTop.forEach((id, i) => { const v = topSummary(gotT[i], sport); if (!v) return; top[id] = v; if (v.ended) cachePut(`top1:${sport}:${id}`, v); });
      extra.pbp = pbp; extra.top = top;
      if (live) { const [na, nt] = await pool([() => realGet(`${g}/${FEED('all')}`), () => realGet(`${g}/${FEED('top')}`)], 2); extra.pbpNow = pbpSummary(na, sport); extra.topNow = topSummary(nt, sport); }
      // Real's own names for the tags on those plays (corner kick, power play, pick six…) — each asked for once, then kept
      const badges = Object.values(deep).flatMap(full => [...(full?.gameBoxScore?.teamBoxScores || []), ...(full?.playerBoxScores || [])].flatMap(b => b.performanceTags || []));
      try { extra.tags = await tagNames(sport, { ...pbp, now: extra.pbpNow }, realGet, onStep, badges); } catch { extra.tags = {}; }
      // What people said in each side's last two games (kept once read) — injuries, who sat, who looked off
      const talkIds = [...new Set(teamIds.flatMap(t => (flow?.perTeam?.[t] || []).slice(-2)))];
      const past = {}, missC = [];
      for (const id of talkIds) { const c = cacheGet(`cmt2:${sport}:${id}`); if (c) past[id] = c; else missC.push(id); }
      const gotC = await pool(missC.map(id => () => realGet(`/comments/type/game/entity/${id}?sport=${sport}`)), 2);
      missC.forEach((id, i) => {
        const list = (gotC[i]?.comments || []).map(c => clip(c.plainText || c.text || (typeof c.content === 'string' ? c.content : textOfNodes(c.content?.nodes)) || '', 240)).filter(Boolean).slice(0, 30);
        past[id] = list; if (gotC[i]) cachePut(`cmt2:${sport}:${id}`, list);
      });
      extra.pastTalk = past;
      // Head-to-head: who played and who sat in the last two meetings
      const h2hIds = (flow?.h2h || []).map(x => x.id).slice(-2);
      const hb = {}, missH = [];
      for (const id of h2hIds) { const c = cacheGet(`h2hbox:${sport}:${id}`); if (c) hb[id] = c; else if (deep[id]) hb[id] = slimLineup(deep[id]); else missH.push(id); }
      const gotH = await pool(missH.map(id => () => realGet(`/games/${id}/sport/${sport}/stats`)), 2);
      missH.forEach((id, i) => { if (!gotH[i]) return; hb[id] = slimLineup(gotH[i]); cachePut(`h2hbox:${sport}:${id}`, hb[id]); });
      extra.h2hBox = hb;
    }
    // Tennis: each player's last matches point by point (serve and return numbers, breaks, tiebreaks) — kept once a match is over.
    if (sport === 'tennis') {
      const ids = [...new Set(teamIds.flatMap((tid, i) => (teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id).sort((p, q) => new Date(q.dateTime) - new Date(p.dateTime)).slice(0, TENNIS_MATCHES).map(x => x.id)))];
      const res = {}, miss = [];
      for (const id of ids) { const c = cacheGet(`tn2:${id}`); if (c) res[id] = c; else miss.push(id); }
      if (miss.length) onStep(`Reading ${miss.length} matches point by point (serve and return)`);
      const got = await pool(miss.map(id => () => realGet(`/games/${id}/sport/${sport}/${FEED('all')}`).catch(() => null)), 2);
      miss.forEach((id, i) => { const v = tennisSummary(got[i]); if (!v) return; res[id] = v; if (v.ended) cachePut(`tn2:${id}`, v); });
      extra.tennis = res;
      if (live) extra.tennisNow = tennisSummary(ownFeed || (await realGet(`${g}/${FEED('all')}`).catch(() => null)));
    }
    // Real's power ratings (7-day, 30-day, season) for teams and players, kept for 3 hours per sport.
    if (sport !== 'ufc') {
      const rk = cacheGet(`rank:${sport}`);
      if (rk && Date.now() - rk.at < 3 * 3600e3) extra.ranks = rk;
      else {
        onStep('Reading Real\'s power ratings');
        const tabs = ['tertiary', 'secondary', 'primary'];
        const got = await pool(tabs.flatMap(t => [() => realGet(`/rankings/sport/${sport}/entity/team/ranking/${t}`), () => realGet(`/rankings/sport/${sport}/entity/player/ranking/${t}`)]), 2);
        const slim = (j, player) => (j?.items || []).map((x, k) => [x.id, k + 1, Math.round(+x.rating * 10) / 10, player ? `${x.firstName || ''} ${x.lastName || ''}`.trim() : x.name, x.teamId || null]);
        const v = { at: Date.now() };
        tabs.forEach((t, k) => { v[t] = { team: slim(got[k * 2], false), player: slim(got[k * 2 + 1], true) }; });
        try { GM_setValue(`rank:${sport}`, JSON.stringify(v)); } catch { /* ignore */ }
        extra.ranks = v;
      }
    }
    // Which side Real's fans are backing.
    extra.fans = await realGet(`${g}/teamselect`).catch(() => null);
    if (live && HOOPS.has(sport)) { const j = await realGet(`${g}/shotchart`).catch(() => null); extra.liveShots = j ? shotSummary(j, sport) : null; }
    if (!solo) {
      onStep('Reading the standings');
      const confOf = tid => { for (const td of teamData) for (const x of td?.games || []) for (const t of [x.homeTeam, x.awayTeam]) if (t && t.id === tid && t.conference) return t.conference; return null; };
      try { extra.standings = await standingsFor(sport, game.season, teamIds.map(confOf), realGet); } catch { /* standings are a bonus */ }
    }

    // Game logs for the players that matter: everyone with a prop, then the biggest roles on each team.
    const allPlayers = players?.players || [];
    const propIds = new Set((markets?.groups || []).map(x => x.playerId).filter(Boolean));
    const byTeam = {};
    for (const p of allPlayers) (byTeam[p.teamId] ||= []).push(p);
    const per = PLAYERS_PER_TEAM[sport] || 9;
    const key = [];
    for (const list of Object.values(byTeam)) {
      const ranked = list.filter(p => !/^out$|injured reserve|suspend/i.test(p.injuryStatus || ''))
        .sort((a, b) => (propIds.has(b.id) - propIds.has(a.id)) || ((b.seasonAverages?.minutes || b.seasonAverages?.timePerGame || 0) - (a.seasonAverages?.minutes || a.seasonAverages?.timePerGame || 0)) || ((a.primaryRanking || 9999) - (b.primaryRanking || 9999)));
      key.push(...ranked.slice(0, per));
    }
    for (const id of propIds) if (!key.some(p => p.id === id)) { const p = allPlayers.find(x => x.id === id); if (p) key.push(p); }
    const keyPlayers = key.slice(0, 34);
    onStep(`Reading ${keyPlayers.length} players' game logs`);
    const feeds = await pool(keyPlayers.map(p => () => realGet(`/players/${p.id}/sport/${sport}/seasonfeed`)), 2);
    if (whoIs) feeds.forEach(f => playerLog(f, whoIs));
    if (sport === 'mlb') { // every batted ball this season: exit velocity, launch angle, expected average
      const bats = keyPlayers.filter(p => !/^(P|SP|RP)$/i.test(p.position || '')).slice(0, 14);
      onStep(`Reading ${bats.length} hitters' batted balls`);
      const hc = await pool(bats.map(p => () => realGet(`/players/${p.id}/sport/mlb/hitchart?season=${game.season}`)), 2);
      extra.hits = {};
      bats.forEach((p, i) => { const v = hitSummary(hc[i]); if (v) extra.hits[p.id] = v; });
    }

    // Team strength with league ranks, home/away team splits, Real's own prediction market.
    const season = game.season, st = game.seasonType || 'regularseason';
    const [a, h] = [game.awayTeamId, game.homeTeamId];
    onStep('Reading team rankings, splits and Real\'s prediction market');
    const [compare, awayFeed, homeFeed, awayRoad, homeHome, awayL10, homeL10, predMarkets] = await pool([
      () => (solo ? null : realGet(`/teams/sport/${sport}/compare?firstTeamId=${a}&secondTeamId=${h}&firstTeamSeason=${season}&secondTeamSeason=${season}&firstTeamSeasonType=${st}&secondTeamSeasonType=${st}`)),
      () => (solo ? null : realGet(`/teams/${a}/sport/${sport}/seasonfeed?season=${season}`)),
      () => (solo ? null : realGet(`/teams/${h}/sport/${sport}/seasonfeed?season=${season}`)),
      () => (solo ? null : realGet(`/teamstretch/${a}/stats?sport=${sport}&numGames=1000&location=away&season=${season}`)),
      () => (solo ? null : realGet(`/teamstretch/${h}/stats?sport=${sport}&numGames=1000&location=home&season=${season}`)),
      () => (solo ? null : realGet(`/teamstretch/${a}/stats?sport=${sport}&numGames=10&location=allLocations&season=${season}`)),
      () => (solo ? null : realGet(`/teamstretch/${h}/stats?sport=${sport}&numGames=10&location=allLocations&season=${season}`)),
      () => null, // Real's prediction market is odds too — not read
    ], 2);

    // Player splits: this venue (home/away) this season, and vs tonight's opponent this season and last.
    const splitFor = keyPlayers.filter(p => propIds.has(p.id)).concat(keyPlayers.filter(p => !propIds.has(p.id))).slice(0, solo ? 0 : SPLIT_PLAYERS);
    onStep(`Reading ${splitFor.length} players' splits`);
    const splitRaw = await pool(splitFor.flatMap(p => {
      const atHome = p.teamId === h, opp = atHome ? a : h;
      return [
        () => realGet(`/playerstretch/${p.id}/stats?sport=${sport}&numGames=1000&location=${atHome ? 'home' : 'away'}&season=${season}`),
        () => realGet(`/playerstretch/${p.id}/stats?sport=${sport}&numGames=1000&location=allLocations&season=${season}&opponentTeamId=${opp}`),
        () => realGet(`/playerstretch/${p.id}/stats?sport=${sport}&numGames=1000&location=allLocations&season=${season - 1}&opponentTeamId=${opp}`),
      ];
    }), 2);
    const splits = {};
    splitFor.forEach((p, i) => { splits[p.id] = { venue: splitRaw[i * 3], vsNow: splitRaw[i * 3 + 1], vsLast: splitRaw[i * 3 + 2], home: p.teamId === h }; });

    const result = { game, live, stats, players, posts, markets, comments, postComments, lineup, plays, teamIds, teamData, polls, history, deep, key: keyPlayers, feeds, whoIs,
      compare, teamFeeds: [awayFeed, homeFeed], teamSplits: { awayRoad, homeHome, awayL10, homeL10 }, predMarkets, splits, flow, extra };
    staticMemo = { key: `${sport}:${gameId}`, at: Date.now(), data: result };
    return result;
  }

  /* ================================================================== */
  /*  More readings (1.19) — built from what's already been read: each   */
  /*  side's recent games in full (line-ups, benches, substitutions,     */
  /*  scorers and minutes, every team-box number), the season's scores,  */
  /*  minute-by-minute timelines, scoring plays with Real's play tags,   */
  /*  the game's own details (stage, venue, weather, officials) and, for */
  /*  tennis, the match set-up and set scores. Every section says what   */
  /*  it is for, so each projection can draw on it.                      */
  /* ================================================================== */
  const WEATHER_RE = /\d+\s?°?\s?[FC]\b|\bmph\b|\bwind\b|\broof\b|\bdome\b|\brain|\bsnow|\bcloud|\bsunny|\bclear\b|\bovercast|\bdrizzle|\bfog|\bhumid/i;
  /** Minute a soccer event happened, from Real's "45'+2" / "67'" strings. */
  const minOf = v => { const m = /(\d+)\s*'?\s*(?:\+\s*(\d+))?/.exec(String(v ?? '')); return m ? +m[1] + (+m[2] || 0) : null; };
  /** …the same minute for putting goals in order: added time stays inside its half — "45'+2" → 45.02, before a 2nd-half goal at 46'
   *  (minOf's 47 sorts after it); its whole part is the half's own minute (Math.floor → 45: a 1st-half goal). */
  const minOrd = v => { const m = /(\d+)\s*'?\s*(?:\+\s*(\d+))?/.exec(String(v ?? '')); return m ? +m[1] + Math.min(99, +m[2] || 0) / 100 : null; };
  function moreReadings(d, L, { tk, when, sport, solo, game }) {
    const meta = {};
    for (const td of [...(d.teamData || []), ...(d.teamFeeds || [])]) for (const x of td?.games || []) if (x && x.id != null) meta[x.id] = { ...(meta[x.id] || {}), ...x };
    // every game Real lists for a side: the recent ones plus its season feed (which also has what is coming up, and each game's competition)
    const allGames = i => { const seen = new Set(), tid = d.teamIds[i]; return [...(d.teamData?.[i * 3 + 1]?.games || []), ...(d.teamFeeds?.[i]?.games || [])].filter(x => x && x.id != null && x.dateTime && (x.homeTeamId === tid || x.awayTeamId === tid) && !seen.has(x.id) && seen.add(x.id)).map(x => meta[x.id] || x); };
    const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), f2 = v => (Number.isFinite(v) ? v.toFixed(2) : '-');
    const avg = arr => (arr.length ? arr.reduce((x, y) => x + y, 0) / arr.length : NaN), pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-');
    const sd = arr => { if (arr.length < 3) return NaN; const m = avg(arr); return Math.sqrt(avg(arr.map(x => (x - m) * (x - m)))); };
    const nameOf = p => (p ? p.displayName || [p.firstName, p.lastName].filter(Boolean).join(' ') || '' : '');
    // each side's recent games read in full, newest first: the game, both team boxes, who was at home, the score
    const gamesOf = tid => Object.entries(d.deep || {}).map(([id, full]) => {
      const m = meta[id], tb = full?.gameBoxScore?.teamBoxScores || [], me = tb.find(t => t.teamId === tid), opp = tb.find(t => t.teamId != null && t.teamId !== tid);
      if (!m || !me || !opp || +id === game.id) return null;
      const home = m.homeTeamId === tid;
      return { id: +id, m, full, me, opp, home, us: +(home ? m.homeTeamScore : m.awayTeamScore) || 0, them: +(home ? m.awayTeamScore : m.homeTeamScore) || 0, sm: statMap(me.statValues), so: statMap(opp.statValues), at: new Date(m.dateTime), oppId: home ? m.awayTeamId : m.homeTeamId };
    }).filter(Boolean).sort((a, b) => b.at - a.at);
    const G = Object.fromEntries((d.teamIds || []).map(t => [t, solo ? [] : gamesOf(t)]));
    const v1 = (map, lab) => firstNum(map[lab]), v2 = (map, lab) => parseStat(map[lab]);
    const side = tid => (tid === game.awayTeamId ? 'away' : 'home');
    const tbNow = tid => (d.stats?.gameBoxScore?.teamBoxScores || []).find(t => t.teamId === tid);
    const details = (d.stats?.metadata?.details || []).map(x => (x && (x.label || x)) || '').filter(x => typeof x === 'string' && x);

    // ---------- weather, venue and officials — whenever Real lists them in the game's details (baseball always; others when it does)
    {
      const wx = details.filter(x => WEATHER_RE.test(x)), ump = details.filter(x => /official|referee|umpire|home plate|first base|second base|third base|left field|right field|crew chief/i.test(x)), rest = details.filter(x => !wx.includes(x) && !ump.includes(x));
      const out = [];
      if (wx.length) out.push(`Weather / roof (from Real): ${wx.join(' · ')}${/mlb|ncaabb/.test(sport) ? ' — wind and heat move run scoring and home runs; a closed roof or dome takes them out of it' : /nfl|ncaaf/.test(sport) ? ' — wind and rain cut passing and long kicks; cold slows scoring a little' : ''}`);
      if (ump.length) out.push(`Officials: ${ump.join(' · ')}`);
      if (rest.length) out.push(`Venue / occasion: ${rest.join(' · ')}`);
      if (out.length) L.push(`\n# WEATHER, VENUE & OFFICIALS (what Real lists for this game)\n` + out.join('\n'));
    }

    // ---------- results profile: how each side's games tend to finish (this season's scores)
    if (!solo && d.flow?.sched) {
      const RL = [], close = { soccer: 1, nhl: 1, mlb: 1, ncaabb: 1, nfl: 7, ncaaf: 7 }[sport] ?? 5, blow = { soccer: 3, nhl: 3, mlb: 5, ncaabb: 5, nfl: 17, ncaaf: 21 }[sport] ?? 15;
      for (const tid of d.teamIds) {
        const list = (d.flow.sched[tid] || []).filter(it => it.s === game.season).map(it => ({ ...schedScore(it), o: it.o, home: it.v === 'vs' ? true : it.v === '@' ? false : null })).filter(x => x && Number.isFinite(x.us));
        if (list.length < 3) continue;
        const n = list.length, cnt = f => list.filter(f).length, rate = f => pct(cnt(f), n), tot = x => x.us + x.them;
        const wl = arr => { const w = arr.filter(x => x.us > x.them).length, l = arr.filter(x => x.us < x.them).length, dr = arr.filter(x => x.us === x.them).length; return sport === 'soccer' ? `W${w} D${dr} L${l}` : `${w}-${l}${dr ? '-' + dr : ''}`; };
        const cl = list.filter(x => Math.abs(x.us - x.them) <= close), hm = list.filter(x => x.home === true), aw = list.filter(x => x.home === false), l5 = list.slice(-5);
        const parts = [`${n} games, average score ${f1(avg(list.map(x => x.us)))}-${f1(avg(list.map(x => x.them)))} (total ${f1(avg(list.map(tot)))}${Number.isFinite(sd(list.map(tot))) ? `, swing ±${f1(sd(list.map(tot)))}` : ''})`, `last 5: ${f1(avg(l5.map(x => x.us)))}-${f1(avg(l5.map(x => x.them)))} (${wl(l5)})`,
          hm.length ? `at home ${f1(avg(hm.map(x => x.us)))}-${f1(avg(hm.map(x => x.them)))} (${wl(hm)})` : '', aw.length ? `away ${f1(avg(aw.map(x => x.us)))}-${f1(avg(aw.map(x => x.them)))} (${wl(aw)})` : '',
          `decided by ${close} or fewer: ${rate(x => Math.abs(x.us - x.them) <= close)} (${wl(cl)} in those)`, `by ${blow}+: ${rate(x => Math.abs(x.us - x.them) >= blow)}`];
        if (sport === 'soccer') parts.push(`both teams scored ${rate(x => x.us > 0 && x.them > 0)}`, `clean sheets ${rate(x => x.them === 0)}`, `failed to score ${rate(x => x.us === 0)}`, `over 1.5 / 2.5 / 3.5 goals ${rate(x => tot(x) > 1.5)} / ${rate(x => tot(x) > 2.5)} / ${rate(x => tot(x) > 3.5)}`, `draws ${rate(x => x.us === x.them)}`, `0-0 ${rate(x => tot(x) === 0)}`);
        else if (sport === 'nhl') parts.push(`over 5.5 / 6.5 goals ${rate(x => tot(x) > 5.5)} / ${rate(x => tot(x) > 6.5)}`, `shut out ${cnt(x => x.us === 0)} time(s), shutouts ${cnt(x => x.them === 0)}`, `scored 4+ ${rate(x => x.us >= 4)}`, `allowed 4+ ${rate(x => x.them >= 4)}`);
        else if (/mlb|ncaabb/.test(sport)) parts.push(`over 7.5 / 8.5 / 9.5 runs ${rate(x => tot(x) > 7.5)} / ${rate(x => tot(x) > 8.5)} / ${rate(x => tot(x) > 9.5)}`, `scored 5+ ${rate(x => x.us >= 5)}`, `held to 2 or fewer ${rate(x => x.us <= 2)}`);
        else { const med = list.map(tot).sort((x, y) => x - y)[Math.floor(n / 2)]; parts.push(`middle game total ${med}`, `highest / lowest total ${Math.max(...list.map(tot))} / ${Math.min(...list.map(tot))}`, `scored ${f1(avg(list.map(x => x.us)) + sd(list.map(x => x.us)))}+ on a good night, ${f1(avg(list.map(x => x.us)) - sd(list.map(x => x.us)))} on a poor one`); }
        RL.push(`${tk(tid)}: ${parts.filter(Boolean).join(' · ')}`);
      }
      if (RL.length) L.push(`\n# RESULTS PROFILE (this season's scores — how often each side's games are close, lopsided, high or low; use for spreads, totals, team totals${sport === 'soccer' ? ', both teams to score, clean sheets, win to nil and the draw' : ''})\n` + RL.join('\n'));
    }

    // ---------- travel and schedule squeeze (every team sport): road trips, home stands, three-in-four, what's next
    if (!solo) {
      const TL = [];
      d.teamIds.forEach((tid, i) => {
        const gs = allGames(i).sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime)), before = gs.filter(x => new Date(x.dateTime) < when && x.id !== game.id), after = gs.filter(x => new Date(x.dateTime) > when && x.id !== game.id);
        if (!before.length) return;
        const isHome = x => x.homeTeamId === tid, homeNow = game.homeTeamId === tid;
        let run = 1; for (let k = before.length - 1; k >= 0 && isHome(before[k]) === homeNow; k--) run++;
        const within = dys => before.filter(x => when - new Date(x.dateTime) < dys * 864e5).length, comps = [...new Set(before.slice(-8).concat(after.slice(0, 2)).map(x => x.conference).filter(Boolean))];
        const last = before[before.length - 1], nx = after[0], gap = Math.round((when - new Date(last.dateTime)) / 864e5), nxGap = nx ? Math.round((new Date(nx.dateTime) - when) / 864e5) : null;
        const nth = k => `${k}${['th', 'st', 'nd', 'rd'][k % 10 > 3 || (k > 10 && k < 14) ? 0 : k % 10]}`;
        const sq = /^(nba|wnba|nhl|ncaam|ncaaw|mlb|ncaabb)$/.test(sport) ? `tonight is its ${nth(within(4) + 1)} game in 4 nights and ${nth(within(7) + 1)} in 7` : `${within(8)} game(s) in the 8 days before this one, ${within(15)} in the 15 before`;
        TL.push(`${tk(tid)}: ${run > 1 ? `${nth(run)} straight ${homeNow ? 'home' : 'road'} game` : `first ${homeNow ? 'home' : 'road'} game after ${isHome(last) ? 'a home' : 'a road'} game`} · ${sq} · last played ${gap} day(s) ago ${isHome(last) ? 'at home' : 'away'}${last.conference && comps.length > 1 ? ` (${last.conference})` : ''}${nx ? ` · next in ${nxGap} day(s) ${isHome(nx) ? 'at home' : 'away'}${nx.conference && comps.length > 1 ? ` (${nx.conference})` : ''}${nxGap <= 3 && sport === 'soccer' ? ' — a quick turnaround: rotation and early substitutions are likelier' : ''}` : ''}${comps.length > 1 ? ` · playing in ${comps.length} competitions (${comps.join(', ')})` : ''}`);
      });
      if (TL.length) L.push(`\n# TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next — tired legs show late in games and in minutes)\n` + TL.join('\n'));
    }

    // ================= soccer =================
    if (sport === 'soccer') {
      // ---- line-ups, formation and bench: tonight's (once Real has them) against each side's usual eleven
      const LU = [];
      for (const tid of d.teamIds) {
        const gs = G[tid], starts = new Map(), forms = {};
        for (const g of gs) { for (const p of Object.values(g.me.lineup || {})) { const e = starts.get(p.id) || { n: 0, name: nameOf(p) }; e.n++; starts.set(p.id, e); } if (g.me.formationUsed) forms[g.me.formationUsed] = (forms[g.me.formationUsed] || 0) + 1; }
        const withXI = gs.filter(g => Object.keys(g.me.lineup || {}).length >= 10).length, usual = [...starts.entries()].sort((x, y) => y[1].n - x[1].n).slice(0, 11);
        const now = tbNow(tid), xi = Object.values(now?.lineup || {}), bench = now?.bench || [], fm = f => String(f).split('').join('-');
        const formTxt = Object.entries(forms).sort((x, y) => y[1] - x[1]).map(([f, c]) => `${fm(f)} ×${c}`).join(', ');
        if (xi.length >= 10) {
          const ids = new Set(xi.map(p => p.id)), fresh = xi.filter(p => withXI >= 3 && (starts.get(p.id)?.n || 0) <= withXI * 0.34), missing = usual.filter(([id, e]) => !ids.has(id) && e.n >= Math.max(2, withXI * 0.6));
          const st = d.players?.players || [], why = id => { const pl = st.find(q => q.id === id); return bench.some(b => b.id === id) ? 'on the bench' : pl?.injuryStatus && !/^active$/i.test(pl.injuryStatus) ? pl.injuryStatus : 'not in the squad'; };
          LU.push(`${tk(tid)} — CONFIRMED XI${now.formationUsed ? ` (${fm(now.formationUsed)})` : ''}: ${xi.map(p => `${nameOf(p)}${withXI >= 3 ? ` ${starts.get(p.id)?.n || 0}/${withXI}` : ''}`).join(', ')}${withXI >= 3 ? ' (starts in the recent matches read)' : ''}`
            + (missing.length ? `\n  usual starters NOT starting: ${missing.map(([id, e]) => `${e.name} (${e.n}/${withXI} starts — ${why(id)})`).join(', ')}` : withXI >= 3 ? '\n  no regular starter is missing' : '')
            + (fresh.length ? `\n  starting tonight but rarely lately: ${fresh.map(p => `${nameOf(p)} (${starts.get(p.id)?.n || 0}/${withXI})`).join(', ')}` : '')
            + (bench.length ? `\n  bench: ${bench.map(p => `${nameOf(p)}${p.subOnMinute ? ` (on ${p.subOnMinute})` : ''}`).join(', ')}` : '')
            + (formTxt ? `\n  formations lately: ${formTxt}${now.formationUsed && forms[now.formationUsed] == null && withXI >= 3 ? ' — tonight\'s is a change of shape' : ''}` : ''));
        } else if (usual.length >= 8) LU.push(`${tk(tid)} — line-up not posted yet. Usual eleven (starts in the last ${withXI}): ${usual.map(([, e]) => `${e.name} ${e.n}`).join(', ')}${formTxt ? ` · formations lately: ${formTxt}` : ''}`);
      }
      if (LU.length) L.push(`\n# LINE-UPS, FORMATION & BENCH (soccer: who starts tonight against each side's usual eleven — a missing regular or a changed shape moves the goals, the props of whoever takes the minutes, and the minutes themselves)\n` + LU.join('\n'));

      // ---- substitutions: when each side changes things, who comes off and who comes on
      const SB = [];
      for (const tid of d.teamIds) {
        const gs = G[tid].filter(g => (g.me.bench || []).some(p => p.subOnMinute)), firsts = [], counts = [], on = new Map(), off = new Map(), early = [];
        for (const g of gs) {
          const ons = (g.me.bench || []).filter(p => p.subOnMinute).map(p => ({ p, m: minOf(p.subOnMinute) })).filter(x => x.m != null).sort((x, y) => x.m - y.m);
          if (!ons.length) continue;
          firsts.push(ons[0].m); counts.push(ons.length); early.push(ons.filter(x => x.m <= 60).length);
          for (const x of ons) { const e = on.get(x.p.id) || { n: 0, name: nameOf(x.p), ms: [] }; e.n++; e.ms.push(x.m); on.set(x.p.id, e); }
          for (const p of Object.values(g.me.lineup || {})) { const m = minOf(g.me.subMinutes?.[p.id]?.subOffMinute); if (m == null) continue; const e = off.get(p.id) || { n: 0, name: nameOf(p), ms: [] }; e.n++; e.ms.push(m); off.set(p.id, e); }
        }
        if (!counts.length) continue;
        const top = mp => [...mp.values()].sort((x, y) => y.n - x.n).slice(0, 5).map(e => `${e.name} ×${e.n} (~${Math.round(avg(e.ms))}')`).join(', ');
        const now = tbNow(tid), made = (now?.bench || []).filter(p => p.subOnMinute);
        SB.push(`${tk(tid)} (last ${counts.length}): ${f1(avg(counts))} subs a match, first one around ${Math.round(avg(firsts))}' (earliest ${Math.min(...firsts)}'), ${f1(avg(early))} made by the hour · usually come off: ${top(off) || '-'} · usually come on: ${top(on) || '-'}${d.live && made.length ? ` · TONIGHT so far: ${made.map(p => `${nameOf(p)} on ${p.subOnMinute}`).join(', ')}` : d.live ? ' · tonight: no change yet' : ''}`);
      }
      if (SB.length) L.push(`\n# SUBSTITUTIONS (soccer: when each side changes, who is taken off and who comes on — a starter who is usually off by 65' rarely clears a high shots or passes line; a regular impact sub is a live scorer late)\n` + SB.join('\n'));

      // ---- goals: when they come and how (scorers' minutes from each recent match; play tags where Real gives them)
      const GW = [];
      for (const tid of d.teamIds) {
        const gs = G[tid].filter(g => g.full?.metadata?.scorers?.goals);
        if (gs.length < 2) continue;
        const bins = ['1-15', '16-30', '31-45+', '46-60', '61-75', '76-90+'], bf = bins.map(() => 0), ba = bins.map(() => 0), firstFor = [], firstAg = []; let scoredFirst = 0, concFirst = 0, h1f = 0, h1a = 0, tf = 0, ta = 0, lateF = 0, lateA = 0, sfW = 0, cfW = 0, cfD = 0;
        const bin = (m, late) => (m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 || late === 1 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5);
        for (const g of gs) {
          // (minOrd: a goal in 1st-half added time — "45'+2" — is a 1st-half goal in the 31-45+ bin, and comes before one at 46')
          const sc = g.full.metadata.scorers.goals, mine = (sc[g.home ? 'home' : 'away'] || []).flatMap(x => (x.minutes || []).map(minOrd)).filter(x => x != null), theirs = (sc[g.home ? 'away' : 'home'] || []).flatMap(x => (x.minutes || []).map(minOrd)).filter(x => x != null);
          for (const m of mine) { bf[bin(Math.floor(m))]++; tf++; if (Math.floor(m) <= 45) h1f++; if (m >= 76) lateF++; } for (const m of theirs) { ba[bin(Math.floor(m))]++; ta++; if (Math.floor(m) <= 45) h1a++; if (m >= 76) lateA++; }
          const mf = mine.length ? Math.min(...mine) : null, ma = theirs.length ? Math.min(...theirs) : null;
          if (mf != null) firstFor.push(mf); if (ma != null) firstAg.push(ma);
          if (mf != null && (ma == null || mf < ma)) { scoredFirst++; if (g.us > g.them) sfW++; } else if (ma != null) { concFirst++; if (g.us > g.them) cfW++; else if (g.us === g.them) cfD++; }
        }
        const n = gs.length;
        GW.push(`${tk(tid)} (last ${n}): scored ${tf}, conceded ${ta} · by quarter-hour ${bins.map((b, k) => `${b}' ${bf[k]}–${ba[k]}`).join(', ')} (for–against) · first halves ${h1f}–${h1a}, second halves ${tf - h1f}–${ta - h1a} · from the 76th minute on ${lateF}–${lateA}`
          + `\n  first goal of the match: ${tk(tid)} got it in ${scoredFirst}/${n}${scoredFirst ? ` (won ${sfW} of those)` : ''}, conceded it in ${concFirst}/${n}${concFirst ? ` (still won ${cfW}, drew ${cfD})` : ''}, ${n - scoredFirst - concFirst} goalless · its own first goal comes around ${firstFor.length ? Math.round(avg(firstFor)) + "'" : '-'}, the first it concedes around ${firstAg.length ? Math.round(avg(firstAg)) + "'" : '-'}`);
      }
      if (GW.length) L.push(`\n# GOALS: WHEN THEY COME (soccer, from the scorers' minutes of each recent match — use for 1st-half and 2nd-half markets, first goal, late goals, and how a side reacts to going behind)\n` + GW.join('\n'));

      // ---- discipline: cards for and against, sendings-off, and tonight's referee
      const DC = [], ref = details.find(x => /official|referee/i.test(x));
      for (const tid of d.teamIds) {
        const gs = G[tid].filter(g => v1(g.sm, 'yellow') != null);
        if (gs.length < 2) continue;
        const y = gs.map(g => v1(g.sm, 'yellow') || 0), yo = gs.map(g => v1(g.so, 'yellow') || 0), r = gs.reduce((x, g) => x + (v1(g.sm, 'red') || 0), 0), ro = gs.reduce((x, g) => x + (v1(g.so, 'red') || 0), 0), tot = gs.map((g, k) => y[k] + yo[k] + (v1(g.sm, 'red') || 0) + (v1(g.so, 'red') || 0));
        DC.push(`${tk(tid)} (last ${gs.length}): ${f1(avg(y))} yellows a match (range ${Math.min(...y)}–${Math.max(...y)}), opponents ${f1(avg(yo))} · reds ${r} for, ${ro} against · cards in its matches, both sides: ${f1(avg(tot))} (4+ in ${gs.filter((g, k) => tot[k] >= 4).length}/${gs.length}, 6+ in ${gs.filter((g, k) => tot[k] >= 6).length}/${gs.length}) · tackles ${f1(avg(gs.map(g => v1(g.sm, 'tkl') || 0)))} a match`);
      }
      if (DC.length) L.push(`\n# DISCIPLINE (soccer: cards for and against — for total-cards and team-cards lines; a red card changes every goal market)${ref ? `\nTonight's referee: ${ref.replace(/^.*?-\s*/, '')} (Real gives no card record for referees)` : ''}\n` + DC.join('\n'));

      // ---- competition: league or cup, the stage, two-legged ties, and how each side has done in each competition
      const CP = [], stage = d.stats?.metadata?.stageName;
      if (stage || game.conference || game.context) CP.push(`This match: ${[game.conference, stage, game.context ? String(game.context).replace(/\n/g, ' · ') : ''].filter(Boolean).join(' · ')}${/agg/i.test(String(game.context || '')) ? ' — a two-legged tie: the aggregate score, not this match alone, decides how each side plays' : ''}${stage && !/regular/i.test(stage) ? ' — knockout or cup football: line-ups rotate, favourites start slowly, and a level match can go to extra time' : ''}`);
      d.teamIds.forEach((tid, i) => {
        const gs = allGames(i).filter(x => isEnded(x) && x.id !== game.id && x.homeTeamScore != null), by = {};
        for (const x of gs) { const c = x.conference || '?', home = x.homeTeamId === tid, us = +(home ? x.homeTeamScore : x.awayTeamScore) || 0, them = +(home ? x.awayTeamScore : x.homeTeamScore) || 0, e = (by[c] ||= { w: 0, d: 0, l: 0, gf: 0, ga: 0, n: 0 }); e.n++; e.gf += us; e.ga += them; if (us > them) e.w++; else if (us < them) e.l++; else e.d++; }
        if (Object.keys(by).length > 1) CP.push(`${tk(tid)} by competition (this season on Real): ${Object.entries(by).map(([c, e]) => `${c} W${e.w} D${e.d} L${e.l}, goals ${e.gf}-${e.ga}`).join(' · ')}`);
      });
      const statsOf2 = si => (Array.isArray(si?.stats) ? si.stats : Object.values(si?.stats || {}).flat()).filter(q => q && q.value != null && q.value !== '');
      d.teamIds.forEach((tid, i) => {
        const by = d.teamFeeds?.[i]?.statsInfoByConference;
        if (!Array.isArray(by) || !by.length) return;
        CP.push(`${tk(tid)} season numbers by competition (rank within that competition in brackets): ` + by.map(x => `${x.conference || x.statsInfo?.conference || '?'} (${x.statsInfo?.games ?? '?'} matches${x.statsInfo?.total ? `, ${x.statsInfo.total} teams` : ''}): ${statsOf2(x.statsInfo).slice(0, 24).map(q => `${q.label} ${q.display ?? q.value}${q.rank ? ` (#${q.rank})` : ''}`).join(', ')}`).join(' | '));
      });
      const PC = [];
      (d.key || []).forEach((p, i) => { const by = d.feeds?.[i]?.statsInfoByConference; if (!Array.isArray(by) || by.length < 2) return; PC.push(`  ${nameOf(p)} (${tk(p.teamId)}): ` + by.map(x => `${x.conference || '?'} — ${statsOf2(x.statsInfo).slice(0, 12).map(q => `${q.label} ${q.display ?? q.value}`).join(', ')}`).join(' | ')); });
      if (PC.length) CP.push(`Players by competition (a man who only plays the cup games, or scores only in the league, shows here):\n` + PC.join('\n'));
      if (CP.length) L.push(`\n# COMPETITION (soccer: league or cup, the stage, and each side's results and season numbers by competition)\n` + CP.join('\n'));
    }

    // ---------- how the goals / scores came, from Real's play tags on every scoring play of the recent games (soccer, hockey, football, baseball)
    if (!solo && d.extra?.pbp && d.extra?.tags && LOW_SCORING.has(sport)) {
      const TG = d.extra.tags, skip = /^(firsthalf|secondhalf|goal|firstperiod|secondperiod|thirdperiod|overtime|score|scoring|play|period|q[1-4]|firstquarter|secondquarter|thirdquarter|fourthquarter|touchdown|run|inning\d*|top|bottom)$/i, HL = [], nice = {};
      for (const tid of d.teamIds) {
        const f = {}, a = {}; let nf = 0, na = 0, ng = 0; const df = [], da = [];
        for (const x of Object.values(d.extra.pbp)) { if (!x || !x.sc || (x.a !== tid && x.h !== tid)) continue; ng++; const me = x.a === tid ? 'a' : 'h';
          for (const [, s2, , tags, dist] of x.sc) { const mine = s2 === me, acc = mine ? f : a; if (mine) { nf++; if (dist > 0) df.push(dist); } else { na++; if (dist > 0) da.push(dist); } for (const t of tags || []) { const h = TG[t]?.[0]; if (h && !skip.test(h)) { acc[h] = (acc[h] || 0) + 1; nice[h] = TG[t][1] || h; } } } }
        if (!ng || nf + na < 3) continue;
        const top = acc => Object.entries(acc).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([h, c]) => `${String(nice[h] || h).toLowerCase()} ${c}`).join(', ') || '-', setp = acc => Object.entries(acc).filter(([h]) => /corner ?kick|freekick|penalt|setpiece|throwin/i.test(h)).reduce((x, [, c]) => x + c, 0);
        HL.push(`${tk(tid)} (${ng} games played by play): its ${nf} scores — ${top(f)}${df.length ? ` · average distance ${f1(avg(df))}` : ''}\n  the ${na} it conceded — ${top(a)}${da.length ? ` · average distance ${f1(avg(da))}` : ''}${sport === 'soccer' ? `\n  set pieces and penalties (corner, free kick, penalty tags): ${setp(f)} of its ${nf}, ${setp(a)} of the ${na} conceded` : sport === 'nhl' ? `\n  special situations (power-play, short-handed, empty-net tags): for ${Object.entries(f).filter(([h]) => /powerplay|shorthand|emptynet/i.test(h)).map(([h, c]) => `${String(nice[h] || h).toLowerCase()} ${c}`).join(', ') || 'none'} · against ${Object.entries(a).filter(([h]) => /powerplay|shorthand|emptynet/i.test(h)).map(([h, c]) => `${String(nice[h] || h).toLowerCase()} ${c}`).join(', ') || 'none'}` : ''}`);
      }
      if (HL.length) L.push(`\n# HOW THE SCORES CAME (Real's own tags on every scoring play of the recent games — ${sport === 'soccer' ? 'corners, free kicks, penalties, headers, shots from distance, counters: for corners and set-piece lines, penalty risk, and which defenders and forwards the goals run through' : sport === 'nhl' ? 'power play, empty net, tips, one-timers, rebounds: for team totals, power-play scoring, and late empty-net goals that push totals over' : 'the kinds of scoring plays each side makes and gives up'})\n` + HL.join('\n'));
    }

    // ================= basketball =================
    if (HOOPS.has(sport)) {
      const lim = sport === 'nba' || sport === 'wnba' ? 6 : 5, BL = [], TV = [], CL = [];
      const outTonight = id => { const p = (d.players?.players || []).find(q => q.id === id); return p?.injuryStatus && /^out\b|doubtful|injured reserve|suspend/i.test(p.injuryStatus) ? ` [${p.injuryStatus} tonight]` : ''; };
      for (const tid of d.teamIds) {
        const gs = G[tid]; if (gs.length < 2) continue;
        // ---- starters, bench and the rotation
        const st = new Map(); let benchPts = 0, benchMin = 0, teamPts = 0, teamMin = 0, deep10 = 0, unmarked = 0;
        for (const g of gs) {
          // (1.26) the starters through startersOf: college boxes often mark none — then the game's top five by minutes start (before, every
          // player of such a game counted as bench: "bench … 100% of the scoring")
          const rows = (g.full.playerBoxScores || []).filter(b => b.teamId === tid && !b.didNotPlay && +b.minutes > 0), five = new Set(startersOf(rows));
          if (rows.length && !rows.some(isStarter)) unmarked++;
          for (const b of rows) {
            const m = statMap(b.statValues), pts = firstNum(m.pts) || 0, min = +b.minutes || 0, e = st.get(pidOf(b)) || { name: nameOf(b.player), gp: 0, gs: 0, min: 0, mx: 0, pts: 0 }, on = five.has(b);
            e.gp++; if (on) e.gs++; e.min += min; e.mx = Math.max(e.mx, min); e.pts += pts; st.set(pidOf(b), e);
            teamPts += pts; teamMin += min; if (!on) { benchPts += pts; benchMin += min; } if (min >= 10) deep10++;
          }
        }
        const n = gs.length, rot = [...st.values()].sort((x, y) => y.min / y.gp - x.min / x.gp), usual = [...st.values()].filter(e => e.gs >= Math.max(2, n * 0.5)).sort((x, y) => y.gs - x.gs || y.min - x.min).slice(0, 5);
        const now = (d.stats?.playerBoxScores || []).filter(b => b.teamId === tid && b.started), nowIds = new Set(now.map(pidOf));
        const miss = now.length >= 5 ? usual.filter(e => ![...st.entries()].some(([id, x]) => x === e && nowIds.has(id))) : [];
        BL.push(`${tk(tid)} (last ${n}${unmarked ? `; Real marks no starters in ${unmarked === n ? 'these games' : `${unmarked} of them`} — there the top five by minutes are taken as the starters` : ''}): usual starters ${usual.map(e => `${e.name} ${e.gs}/${n} starts, ${f1(e.min / e.gp)} min`).join(', ') || '-'} · bench ${f1(benchPts / n)} points a game (${pct(benchPts, teamPts)} of the scoring, ${pct(benchMin, teamMin)} of the minutes) · ${f1(deep10 / n)} players get 10+ minutes · top three in minutes: ${rot.slice(0, 3).map(e => `${e.name} ${f1(e.min / e.gp)} (most ${e.mx})`).join(', ')}`
          + (now.length >= 5 ? `\n  TONIGHT's starters: ${now.map(b => nameOf(b.player)).join(', ')}${miss.length ? ` — NOT starting: ${miss.map(e => e.name).join(', ')}` : ' — the usual five'}` : ''));
        // ---- threes, free throws and where the points come from
        const row = g => { const t3 = v2(g.sm, '3fg') || [0, 0], fg = v2(g.sm, 'fg') || [0, 0], ft = v2(g.sm, 'fts') || [0, 0], o3 = v2(g.so, '3fg') || [0, 0], ofg = v2(g.so, 'fg') || [0, 0], oft = v2(g.so, 'fts') || [0, 0]; return { t3, fg, ft, o3, ofg, oft }; };
        const rs = gs.map(row), sum = (k, i) => rs.reduce((x, r) => x + r[k][i], 0), p3 = rs.filter(r => r.t3[1] > 0).map(r => (100 * r.t3[0]) / r.t3[1]), m3 = rs.map(r => r.t3[0]);
        const paint = avg(gs.map(g => v1(g.sm, 'pip') || 0)), fb = avg(gs.map(g => v1(g.sm, 'fbp') || 0)), sc2 = avg(gs.map(g => v1(g.sm, 'scp') || 0)), pot = avg(gs.map(g => v1(g.sm, 'pot') || 0));
        TV.push(`${tk(tid)} (last ${n}): threes ${f1(sum('t3', 0) / n)}/${f1(sum('t3', 1) / n)} a game (${pct(sum('t3', 0), sum('t3', 1))}; ${pct(sum('t3', 1), sum('fg', 1))} of its shots are threes) — made threes ${Number.isFinite(sd(m3)) ? `swing ±${f1(sd(m3))} game to game` : 'ran'} (${Math.min(...m3)} to ${Math.max(...m3)}), its 3P% from ${Math.round(Math.min(...p3))}% to ${Math.round(Math.max(...p3))}% · opponents shot ${pct(sum('o3', 0), sum('o3', 1))} from three on ${f1(sum('o3', 1) / n)} tries (opponents' 3P% is mostly luck: expect it nearer the league's)`
          + `\n  free throws ${f1(sum('ft', 0) / n)}/${f1(sum('ft', 1) / n)} (${Math.round((100 * sum('ft', 1)) / Math.max(1, sum('fg', 1)))} tries per 100 shots), opponents ${f1(sum('oft', 1) / n)} tries · fouls ${f1(avg(gs.map(g => v1(g.sm, 'pf') || 0)))} committed, ${f1(avg(gs.map(g => v1(g.so, 'pf') || 0)))} drawn${paint || fb || sc2 ? ` · points in the paint ${f1(paint)} (allows ${f1(avg(gs.map(g => v1(g.so, 'pip') || 0)))}), fast break ${f1(fb)} (allows ${f1(avg(gs.map(g => v1(g.so, 'fbp') || 0)))}), second chance ${f1(sc2)} (allows ${f1(avg(gs.map(g => v1(g.so, 'scp') || 0)))}), off turnovers ${f1(pot)} (allows ${f1(avg(gs.map(g => v1(g.so, 'pot') || 0)))})` : ''}`);
        // ---- close games: how each side does when it's tight late (from the minute-by-minute timelines)
        const fl = (d.flow?.perTeam?.[tid] || []).map(id => d.flow.sums?.[id]).filter(sm => sm && sm.tl && sm.fin && (sm.a === tid || sm.h === tid));
        if (fl.length >= 4) {
          const me = sm => (sm.h === tid ? 1 : 0), mar = (sm, k) => sm.tl[k][me(sm)] - sm.tl[k][1 - me(sm)], finM = sm => sm.fin[me(sm)] - sm.fin[1 - me(sm)];
          const tight = fl.filter(sm => Math.abs(mar(sm, 15)) <= 5), led = fl.filter(sm => mar(sm, 12) >= 10), trail = fl.filter(sm => mar(sm, 12) <= -10), w = arr => `${arr.filter(sm => finM(sm) > 0).length}-${arr.filter(sm => finM(sm) < 0).length}`;
          CL.push(`${tk(tid)} (last ${fl.length} on file): within 5 with about ${Math.round(PERIOD_MIN[sport] * REG_PERIODS[sport] / 16)} minutes left in ${tight.length} — went ${w(tight)} in those, outscoring opponents by ${f1(avg(tight.map(sm => finM(sm) - mar(sm, 15))))} from there · up 10+ after three quarters of the game in ${led.length} (${w(led)}), down 10+ in ${trail.length} (${w(trail)}) · last sixteenth of all games: ${f1(avg(fl.map(sm => finM(sm) - mar(sm, 15))))} net`);
        }
      }
      if (BL.length) L.push(`\n# STARTERS, BENCH & ROTATION (basketball: who starts, how deep the bench goes, who carries the minutes — a starter out moves his minutes and shots to named players; a thin bench fades in the second night of a back-to-back)\n` + BL.join('\n'));
      if (TV.length) L.push(`\n# THREES, FREE THROWS & WHERE POINTS COME FROM (basketball: three-point volume and how much it swings — the main source of a total's spread — free-throw rate, fouls, paint / fast-break / second-chance points, for and against)\n` + TV.join('\n'));
      if (CL.length) L.push(`\n# CLOSE GAMES (basketball: what each side does when it's tight late — for moneylines in games projected close, late-game fouling that lifts totals, and live reads in the 4th)\n` + CL.join('\n'));
      // ---- (1.26) FOUL LOAD: who gets into foul trouble and the minutes it costs him, from the games read in full (pf is not in the season
      // logs on file); the same numbers are each listed player's norm in FOUL TROUBLE RIGHT NOW
      const foulNorm = new Map();
      try {
        const FL = [], tr = lim - 1;
        for (const tid of d.teamIds) {
          const by = new Map();
          for (const g of G[tid] || []) for (const b of (g.full.playerBoxScores || []).filter(b => b.teamId === tid && appeared(b))) {
            const pf = firstNum(statMap(b.statValues).pf), min = boxMin(b); if (pf == null || !(min > 0)) continue;
            const e = by.get(pidOf(b)) || { id: pidOf(b), name: nameOf(b.player), rows: [] }; e.rows.push({ pf, min }); by.set(pidOf(b), e);
          }
          const list = [...by.values()].map(e => { const M = e.rows.reduce((x, r) => x + r.min, 0), F = e.rows.reduce((x, r) => x + r.pf, 0); return { ...e, M, F, per36: (36 * F) / M, n: e.rows.length, trouble: e.rows.filter(r => r.pf >= tr), out: e.rows.filter(r => r.pf >= lim).length }; })
            .filter(e => e.n >= 3 && e.M >= 100);
          for (const e of list) foulNorm.set(e.id, e);
          const show = list.filter(e => e.per36 >= 4).sort((x, y) => y.per36 - x.per36).slice(0, 4);
          if (!show.length) continue;
          FL.push(`${tk(tid)} (last ${(G[tid] || []).length} read in full): ${show.map(e => {
            const rest = e.rows.filter(r => r.pf < tr), split = e.trouble.length >= 2 && rest.length >= 2 ? `, ${f1(avg(e.trouble.map(r => r.min)))} min in those against ${f1(avg(rest.map(r => r.min)))} otherwise` : '';
            return `${e.name}${outTonight(e.id)} ${f1(e.per36)} fouls per 36${e.per36 >= 5 ? ' (foul-prone)' : ''} — ${tr}+ fouls in ${e.trouble.length} of ${e.n}${e.out ? ` (fouled out ${e.out === 1 ? 'once' : e.out + ' times'})` : ''}${split}`;
          }).join(' · ')}`);
        }
        if (FL.length) L.push(`\n# FOUL LOAD (basketball, the games read in full: each player's fouls per 36 minutes, how often he reaches ${tr}+ fouls (${lim} and he is out) and the minutes he plays in those games against the others — trim MIN for a foul-prone player, more so against a side that draws many free throws)\n` + FL.join('\n'));
      } catch (e) { note('A reading section crashed', `FOUL LOAD: ${errLine(e)}`); }
      // ---- live: foul trouble and minutes so far
      if (d.live) {
        const per = +game.period || 1, half1 = per <= REG_PERIODS[sport] / 2, FT = [];
        const norm = id => { const e = foulNorm.get(id); return e ? ` (usually ${f1(e.per36)} per 36; ${lim - 1}+ fouls in ${e.trouble.length} of his last ${e.n})` : ''; };
        for (const tid of d.teamIds) {
          const rows = (d.stats?.playerBoxScores || []).filter(b => b.teamId === tid && +b.minutes > 0).map(b => ({ b, pf: firstNum(statMap(b.statValues).pf) || 0 })).filter(x => x.pf >= (half1 ? lim - 3 : lim - 2)).sort((x, y) => y.pf - x.pf);
          if (rows.length) FT.push(`${tk(tid)}: ${rows.map(x => `${nameOf(x.b.player)} ${x.pf} fouls in ${x.b.minutes} min${x.pf >= lim ? ' (FOULED OUT)' : x.pf === lim - 1 ? ' (one from fouling out)' : ''}${norm(pidOf(x.b))}`).join(', ')}`);
        }
        if (FT.length) L.push(`\n# FOUL TROUBLE RIGHT NOW (basketball, live: ${lim} fouls and a player is out — one in foul trouble sits, so price his props and his side's scoring down for the minutes he loses)\n` + FT.join('\n'));
        // (1.26) MINUTES FROM HERE: each key player's minutes so far and what the clock, the margin and his fouls leave him
        try { const MF = minutesFromHere(d, { tk, sport, game, nameOf, lim }); if (MF.length) L.push(`\n# MINUTES FROM HERE (basketball, live: each key player's minutes so far and the minutes the clock, the margin and his fouls leave him — the regulation time left × his usual share of it, cut for foul trouble (a starter with early fouls sits the rest of the half), for garbage time in a blowout (starters sit, the bench plays) and for a short night; in-game, set MIN from this)\n` + MF.join('\n')); }
        catch (e) { note('A reading section crashed', `MINUTES FROM HERE: ${errLine(e)}`); }
      }
      // ---- (1.25) minutes by game script, three-point variance and free throws, how steals and assists divide. All from what collect()
      // already read (season logs, the games read in full): no request of their own. Each in its own try — one that trips over an odd box
      // never takes the rest of the briefing with it. (The helpers stay inside this block.)
      {
        const sum = arr => arr.reduce((x, y) => x + y, 0), sg = v => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(1) : '-');
        const rec = rs => `${rs.filter(r => r.us > r.them).length}-${rs.filter(r => r.us < r.them).length}`, few = k => `${k} game${k === 1 ? ' — small sample' : 's'}`;
        // MINUTES BY GAME SCRIPT: each key player's minutes when his side won or lost by 20+, in games within 6 at the end and at the half
        if (d.key?.length && d.feeds) try {
          const MS = [], BLOW = 20, CLOSE = 6, half = REG_PERIODS[sport] / 2;
          const minsOf = boxMin, played = b => !!b && b.played !== false && !b.didNotPlay && (minsOf(b) || 0) > 0;
          const signed = b => { // his side's final margin from his own log: the two scores when Real gives them, else its "W 110-104"
            if (b.homeTeamScore != null && b.awayTeamScore != null && b.teamId != null && b.homeTeamId != null) { const h = +b.homeTeamScore - +b.awayTeamScore; return b.teamId === b.homeTeamId ? h : -h; }
            const m = /^\s*([WL])\w*\s+(\d+)\s*-\s*(\d+)/i.exec(String(b.gameResultLabel || '')); return m ? (m[1].toUpperCase() === 'W' ? 1 : -1) * Math.abs(+m[2] - +m[3]) : null;
          };
          const halfOf = g => { // the margin at the half of a game read in full: its period rows, else its timeline
            const per = (g.full?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null && !/^[a-z]$/i.test(String(q.label ?? '').trim()));
            if (per.length >= half) { const s = per.slice(0, half).reduce((acc, q) => [acc[0] + (+q.awayTeamScore || 0), acc[1] + (+q.homeTeamScore || 0)], [0, 0]); return g.home ? s[1] - s[0] : s[0] - s[1]; }
            const tl = d.flow?.sums?.[g.id]?.tl?.[8]; return Array.isArray(tl) ? (g.home ? tl[1] - tl[0] : tl[0] - tl[1]) : null;
          };
          // (1.26) the margin after three quarters (men's college: with 10 minutes left — the timeline's tl[12], never a coarse one) of a game
          // read in full, from this side's view; a game that went to overtime is left out (overtime inflates close-game minutes)
          const q3Txt = sport === 'ncaam' ? 'with 10 minutes left' : 'after the 3rd', BIG3 = 15, bp = d.model?.blow?.p;
          const q3Of = g => {
            const per = (g.full?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null && !/^[a-z]$/i.test(String(q.label ?? '').trim()));
            if (per.length > REG_PERIODS[sport]) return null;
            if (sport === 'ncaam') { const sm = d.flow?.sums?.[g.id], tl = sm?.tl?.[12]; return sm && !sm.coarse && !(Array.isArray(sm.lab) && sm.lab.length > 2) && Array.isArray(tl) ? (g.home ? tl[1] - tl[0] : tl[0] - tl[1]) : null; }
            if (per.length < 3) return null;
            const s3 = per.slice(0, 3).reduce((acc, q) => [acc[0] + (+q.awayTeamScore || 0), acc[1] + (+q.homeTeamScore || 0)], [0, 0]); return g.home ? s3[1] - s3[0] : s3[0] - s3[1];
          };
          // "within 6 / 15+ after the 3rd" for minutes rows { min, q }, and — with the SCORING MODEL's one-sided-game chance — about how many tonight
          const q3Line = (qr, who) => {
            const qc = qr.filter(r => Math.abs(r.q) <= CLOSE), qb = qr.filter(r => Math.abs(r.q) >= BIG3), qn = qr.filter(r => Math.abs(r.q) < BIG3);
            if (!qc.length && !qb.length) return '';
            const Y = avg(qb.map(r => r.min)), Z = avg(qn.map(r => r.min)), E = Number.isFinite(bp) && qb.length >= 2 && qn.length >= 2 ? bp * Y + (1 - bp) * Z : null;
            return `\n  ${q3Txt}${who}: ${[qc.length ? `within ${CLOSE} ${f1(avg(qc.map(r => r.min)))} (${few(qc.length)})` : `never within ${CLOSE}`, qb.length ? `${BIG3}+ either way ${f1(Y)} (${few(qb.length)})` : `never ${BIG3}+ either way`].join(' · ')} (of ${qr.length} read in full, no overtime)${E != null ? ` → about ${f1(E)} tonight at the SCORING MODEL's ${Math.round(100 * bp)}% one-sided-game chance${Z - Y >= (sport === 'nba' ? 5 : 4) ? ' (blowout-sensitive)' : ''}` : ''}`;
          };
          // the side's starters together, from the games read in full (1.26: startersOf — where Real marks none, the top five by minutes)
          for (const tid of d.teamIds) {
            let guessed = 0;
            const rows = (G[tid] || []).map(g => { const bx = (g.full.playerBoxScores || []).filter(b => b.teamId === tid && played(b)), st = startersOf(bx); if (st.length && !bx.some(isStarter)) guessed++; return st.length >= 4 ? { st: avg(st.map(minsOf)), bench: sum(bx.filter(b => !st.includes(b)).map(minsOf)), mar: g.us - g.them, q: q3Of(g) } : null; }).filter(Boolean);
            if (rows.length < 3) continue;
            const cl = rows.filter(r => Math.abs(r.mar) <= CLOSE), bw = rows.filter(r => Math.abs(r.mar) >= BLOW);
            const q3 = q3Line(rows.filter(r => r.q != null).map(r => ({ min: r.st, q: r.q })), ', each');
            if (!cl.length && !bw.length && !q3) continue;
            MS.push(`${tk(tid)} starters (last ${rows.length} read in full${guessed ? `; ${guessed === rows.length ? 'Real marks none' : `Real marks none in ${guessed}`} — the top five by minutes taken as the starters` : ''}): ${cl.length ? `${f1(avg(cl.map(r => r.st)))} min each in games within ${CLOSE} at the end (${few(cl.length)})` : `no game within ${CLOSE}`} · ${bw.length ? `${f1(avg(bw.map(r => r.st)))} in games decided by ${BLOW}+ (${few(bw.length)})` : `no game decided by ${BLOW}+`}${cl.length && bw.length ? ` — ${f1(avg(cl.map(r => r.st)) - avg(bw.map(r => r.st)))} fewer each in a blowout; the bench plays ${f1(avg(bw.map(r => r.bench)) - avg(cl.map(r => r.bench)))} more minutes` : ''}${q3}`);
          }
          d.key.forEach((p, i) => {
            if (p.teamId == null) return;
            const log = minLoad(d, i, { played: 15, sport }).log; if (log.length < 4) return; // (1.26: minLoad — the newest 15 games he played, as before)
            const usual = avg(log.map(minsOf)), rows = log.map(b => ({ min: minsOf(b), mar: signed(b) })).filter(r => r.mar != null);
            const bw = rows.filter(r => r.mar >= BLOW), bl = rows.filter(r => r.mar <= -BLOW), cl = rows.filter(r => Math.abs(r.mar) <= CLOSE);
            if (!bw.length && !bl.length && !cl.length) return;
            const part = (lab, rs) => (rs.length ? `${lab} ${f1(avg(rs.map(r => r.min)))} (${few(rs.length)}, ${sg(avg(rs.map(r => r.min)) - usual)})` : null);
            const hr = (G[p.teamId] || []).map(g => { const b = (g.full.playerBoxScores || []).find(x => pidOf(x) === p.id), hm = halfOf(g); return played(b) && hm != null ? { min: minsOf(b), hm } : null; }).filter(Boolean);
            const hc = hr.filter(r => Math.abs(r.hm) <= CLOSE), hb = hr.filter(r => Math.abs(r.hm) >= 15);
            const parts = [part(`won by ${BLOW}+`, bw), part(`lost by ${BLOW}+`, bl), part(`within ${CLOSE} at the end`, cl),
              hc.length ? `within ${CLOSE} at the half ${f1(avg(hc.map(r => r.min)))} (${hc.length} of the last ${hr.length} read in full)` : null, hb.length ? `15+ either way at the half ${f1(avg(hb.map(r => r.min)))} (${hb.length})` : null].filter(Boolean);
            const blow = [...bw, ...bl], cut = blow.length && cl.length ? avg(cl.map(r => r.min)) - avg(blow.map(r => r.min)) : null;
            const flag = cut == null ? '' : cut >= 3 ? ` — a blowout costs him about ${f1(cut)} minutes (${pct(cut, avg(cl.map(r => r.min)))} of his close-game load, and his counting stats with it)` : cut <= -3 ? ` — he gains about ${f1(-cut)} minutes in blowouts (he plays the garbage time)` : ' — the score barely moves his minutes';
            // his role: Real leaves `started` at 0 where it doesn't fill it (both men's college boxes on file, one women's, players' season
            // rows) — so a log without a start says nothing; then only the games read in full whose box names the starters (4+) can tell
            // (1.25 review: college starters playing 35 minutes were called "off the bench")
            const isSt = b => !!b && (b.started === 1 || b.started === true), starts = log.filter(isSt).length;
            const named = (G[p.teamId] || []).filter(g => (g.full.playerBoxScores || []).filter(b => b.teamId === p.teamId && isSt(b)).length >= 4).map(g => (g.full.playerBoxScores || []).find(x => pidOf(x) === p.id)).filter(played);
            const role = starts ? `, started ${starts}/${log.length}` : !named.length ? '' : named.some(isSt) ? `, started ${named.filter(isSt).length} of the ${named.length} read in full` : `, off the bench in the ${named.length} read in full`;
            const qr = (G[p.teamId] || []).map(g => { const b = (g.full.playerBoxScores || []).find(x => pidOf(x) === p.id), q = q3Of(g); return played(b) && q != null ? { min: minsOf(b), q } : null; }).filter(Boolean);
            MS.push(`${nameOf(p)} (${tk(p.teamId)}${role})${outTonight(p.id)}: usual ${f1(usual)} min over his last ${log.length}${log.length < 8 ? ' (few games logged — small sample)' : ''} · ${parts.join(' · ')}${flag}${q3Line(qr, '')}`);
          });
          if (MS.length) L.push(`\n# MINUTES BY GAME SCRIPT (basketball: each key player's minutes when his side won or lost by ${BLOW}+, in games within ${CLOSE} at the end and at the half, and the starters' together — a projected blowout takes minutes, and every counting stat with them, from the starters and gives them to the bench; a close game adds them. "small sample" = one game: lean on it lightly)\n` + MS.join('\n'));
        } catch (e) { note('A reading section crashed', `MINUTES BY GAME SCRIPT: ${errLine(e)}`); }

        // THREE-POINT VARIANCE & FREE THROWS: 3P% game by game, how often it goes cold and what that costs; free-throw attempts drawn and conceded
        try {
          const TF = [];
          for (const tid of d.teamIds) {
            const rows = (G[tid] || []).map(g => {
              const t3 = v2(g.sm, '3fg'), o3 = v2(g.so, '3fg'), ft = v2(g.sm, 'fts'), oft = v2(g.so, 'fts'), ofg = v2(g.so, 'fg');
              return t3 && t3[1] > 0 ? { p3: (100 * t3[0]) / t3[1], m3: t3[0], o3: o3 && o3[1] > 0 ? (100 * o3[0]) / o3[1] : null, fta: ft && ft[1] != null ? ft[1] : null, ofta: oft && oft[1] != null ? oft[1] : null, ofga: ofg && ofg[1] != null ? ofg[1] : null, us: g.us, them: g.them } : null;
            }).filter(Boolean);
            const n = rows.length; if (n < 4) continue;
            const c25 = rows.filter(r => r.p3 < 25), c20 = rows.filter(r => r.p3 < 20), hot = rows.filter(r => r.p3 >= 40), warm = rows.filter(r => r.p3 >= 25), op3 = rows.filter(r => r.o3 != null), oc = op3.filter(r => r.o3 < 25);
            const pts = sum(rows.map(r => r.us)), out = [`${tk(tid)} (last ${n}): 3P% game by game, newest first: ${rows.map(r => Math.round(r.p3)).join(', ')} · under 25% in ${c25.length}/${n}${c25.length ? ` (${rec(c25)}, scoring ${f1(avg(c25.map(r => r.us)))}${warm.length ? ` against ${f1(avg(warm.map(r => r.us)))} otherwise` : ''})` : ''} · under 20% in ${c20.length}/${n}${c20.length ? ` (${rec(c20)})` : ''} · 40%+ in ${hot.length}/${n}${hot.length ? ` (${rec(hot)})` : ''} · threes are ${pct(3 * sum(rows.map(r => r.m3)), pts)} of its points${op3.length ? ` · opponents under 25% in ${oc.length}/${op3.length}` : ''}`];
            const fr = rows.filter(r => r.fta != null && r.ofta != null);
            if (fr.length >= 4) {
              const dr = fr.map(r => r.fta), cn = fr.map(r => r.ofta), more = fr.filter(r => r.fta > r.ofta), sh = sum(fr.filter(r => r.ofga).map(r => r.ofga));
              out.push(`  free-throw attempts drawn, newest first: ${dr.join(', ')} (avg ${f1(avg(dr))}, ${Math.min(...dr)}–${Math.max(...dr)}) · conceded: ${cn.join(', ')} (avg ${f1(avg(cn))}, ${Math.min(...cn)}–${Math.max(...cn)}${sh ? `; ${f2(sum(fr.filter(r => r.ofga).map(r => r.ofta)) / sh)} per opponent shot` : ''}) · drew more than it conceded in ${more.length}/${fr.length}${more.length ? ` (${rec(more)})` : ''}`);
            }
            TF.push(out.join('\n'));
          }
          // (1.26) tonight's expected threes for each side: its tries blended with what the other side allows, its own % pulled toward the
          // league's (250 tries' worth) and the other side's % allowed counted for little (750) — opponents' 3P% is mostly luck — and the
          // 10th–90th percentile of makes on those tries (both sides need 4+ games read in full)
          try {
            const X = d.teamIds.map(tid => { const rs = (G[tid] || []).map(g => ({ t3: v2(g.sm, '3fg'), o3: v2(g.so, '3fg') })).filter(r => r.t3 && r.t3[1] > 0 && r.o3 && r.o3[1] > 0); return { n: rs.length, m3: sum(rs.map(r => r.t3[0])), a3: sum(rs.map(r => r.t3[1])), om3: sum(rs.map(r => r.o3[0])), oa3: sum(rs.map(r => r.o3[1])) }; });
            const lg = lgHoops(sport, d), Lp = lg?.p3;
            if (Lp && X.every(x => x.n >= 4)) d.teamIds.forEach((tid, i) => {
              const me = X[i], op = X[1 - i], tries = 0.6 * (me.a3 / me.n) + 0.4 * (op.oa3 / op.n);
              const pOwn = (me.m3 + 250 * Lp) / (me.a3 + 250), pDef = (op.om3 + 750 * Lp) / (op.oa3 + 750), p3 = Math.max(0.05, Math.min(0.7, pOwn + (pDef - Lp)));
              const E = tries * p3, sdv = Math.sqrt(tries * p3 * (1 - p3)), z = 1.2816;
              TF.push(`${tk(tid)} tonight: ~${f1(E)} threes on ~${f1(tries)} tries (${f1(100 * p3)}% — its own ${f1((100 * me.m3) / me.a3)}% on ${me.a3} tries pulled toward the league's ${f1(100 * Lp)}%; ${tk(d.teamIds[1 - i])} allows ${f1((100 * op.om3) / op.oa3)}%, which counts for little) · 10th–90th percentile ${Math.max(0, Math.round(E - z * sdv))}–${Math.round(E + z * sdv)} made: threes alone move ${tk(tid)}'s points by about ±${Math.round(3 * z * sdv)}`);
            });
          } catch (e) { note('A reading section crashed', `THREE-POINT VARIANCE & FREE THROWS (expected threes): ${errLine(e)}`); }
          if (TF.length) L.push(`\n# THREE-POINT VARIANCE & FREE THROWS (basketball, each side's last games read in full: its 3P% game by game, how often it goes cold — under 25% / 20% — and its record and scoring when it does, how much of its scoring is threes; free-throw attempts drawn and conceded game by game; tonight's expected threes for each side and their 10th–90th percentile range — for the low end of team totals and the total, spreads against a side that lives on threes, threes made and free throws in team_stats)\n` + TF.join('\n'));
        } catch (e) { note('A reading section crashed', `THREE-POINT VARIANCE & FREE THROWS: ${errLine(e)}`); }

        // STEALS & ASSISTS SPREAD: how each side's steals and assists divide among its players
        try {
          const SA = [];
          for (const tid of d.teamIds) {
            const gs = G[tid] || [], n = gs.length; if (n < 3) continue;
            const out = [];
            for (const [k, word, many] of [['stl', 'steals', 2], ['ast', 'assists', 5]]) {
              const by = new Map(), tot = [];
              for (const g of gs) { // (a player's share is of his team's in the games he played — e.T — not of every game read: one back from injury for the last 3 of 10 is his share in those 3)
                const rows = (g.full.playerBoxScores || []).filter(b => b.teamId === tid && appeared(b)).map(b => [b, firstNum(statMap(b.statValues)[k])]).filter(r => r[1] != null), t = sum(rows.map(r => r[1]));
                for (const [b, v] of rows) { const e = by.get(pidOf(b)) || { id: pidOf(b), name: nameOf(b.player), v: 0, gp: 0, many: 0, T: 0 }; e.v += v; e.T += t; e.gp++; if (v >= many) e.many++; by.set(pidOf(b), e); }
                tot.push(t);
              }
              const T = sum(tot); if (!T) continue;
              const list = [...by.values()].sort((x, y) => y.v - x.v), top = list.filter(e => e.T && e.v / e.T >= 0.08).slice(0, 6), rest = T - sum(top.map(e => e.v)), restN = list.filter(e => !top.includes(e) && e.v > 0).length;
              out.push(`${word} ${f1(T / n)} a game (${Math.min(...tot)}–${Math.max(...tot)}) — ${top.map(e => `${e.name}${outTonight(e.id)} ${pct(e.v, e.T)} (${f1(e.v / e.gp)} a game in ${e.gp}${e.many ? `, ${many}+ in ${e.many}` : ''})`).join(', ')}${rest > 0 ? ` · ${pct(rest, T)} spread over ${restN} other${restN === 1 ? '' : 's'}` : ''}`);
            }
            if (out.length) SA.push(`${tk(tid)} (last ${n} read in full): ${out.join('\n  ')}`);
          }
          if (SA.length) L.push(`\n# STEALS & ASSISTS SPREAD (basketball: how each side's steals and assists divide among its players over the games read in full (a player's % is his share of the team's in the games he played; "spread over" is of all the games) — a team's steals or assists live with one or two players or are spread thin; for steals and assists props, the team numbers, and who picks up the share of a player who is out)\n` + SA.join('\n'));
        } catch (e) { note('A reading section crashed', `STEALS & ASSISTS SPREAD: ${errLine(e)}`); }

        // (1.26) REBOUND & ASSIST CHANCES: tonight's rebound chances (both sides' misses) and made baskets against each side's usual, and
        // each player's share of his side's boards and baskets while he is on the floor — from the players' rows (college team boxes add
        // team rebounds, so the team box can't give a player's share)
        try {
          const RA = [], TM = {};
          for (const tid of d.teamIds) { const rs = (G[tid] || []).map(g => ({ fg: v2(g.sm, 'fg'), ofg: v2(g.so, 'fg') })).filter(r => r.fg && r.fg[1] > 0 && r.ofg && r.ofg[1] > 0); TM[tid] = { n: rs.length, miss: avg(rs.map(r => r.fg[1] - r.fg[0])), missA: avg(rs.map(r => r.ofg[1] - r.ofg[0])), made: avg(rs.map(r => r.fg[0])), madeA: avg(rs.map(r => r.ofg[0])) }; }
          d.teamIds.forEach((tid, i) => {
            const oid = d.teamIds[1 - i], me = TM[tid], op = TM[oid], sums = teamSums(G, tid);
            if (me.n < 2 || sums.length < 2) return;
            const both = me.n >= 4 && op.n >= 4, out = [];
            if (both) { const dch = (op.miss + me.missA) / 2, och = (me.miss + op.missA) / 2; out.push(`defensive-rebound chances tonight ~${f1(dch)} (${tk(oid)} miss ${f1(op.miss)} a game, ${tk(tid)}'s opponents ${f1(me.missA)}) against ${tk(tid)}'s usual ${f1(me.missA)} → ×${f2(dch / me.missA)} · offensive chances ~${f1(och)} against its own ${f1(me.miss)} → ×${f2(och / me.miss)}`); }
            else out.push(`misses ${f1(me.miss)} a game, its opponents ${f1(me.missA)} (too few games read in full on one side for tonight's factor)`);
            const by = new Map();
            for (const gm of sums) for (const [pid, x] of gm.pl) { const e = by.get(pid) || { id: pid, name: x.name, min: 0, reb: 0, dreb: 0, oreb: 0, ast: 0, tD: 0, tO: 0, tF: 0, tM: 0 }; e.min += x.min; e.reb += x.reb; e.dreb += x.dreb; e.oreb += x.oreb; e.ast += x.ast; e.tD += gm.dreb; e.tO += gm.oreb; e.tF += gm.fgm; e.tM += gm.min; by.set(pid, e); }
            const pl = [...by.values()].filter(e => e.min >= 150 && e.tM > 0), on = e => e.tM / 5; // (team minutes / 5: the minutes the side had on the floor)
            const shD = e => (e.tD > 0 ? e.dreb / e.min / (e.tD / on(e)) : 0), shO = e => (e.tO > 0 ? e.oreb / e.min / (e.tO / on(e)) : 0), small = e => (e.min < 250 ? ', small sample' : '');
            const rb = pl.filter(e => e.tD > 0).sort((x, y) => shD(y) - shD(x)), top = [...rb.slice(0, 5), ...pl.filter(e => !rb.slice(0, 5).includes(e) && shO(e) >= 0.08)];
            if (top.length) out.push(`on the floor, share of ${tk(tid)}'s defensive / offensive boards: ${top.map(e => `${e.name}${outTonight(e.id)} ${Math.round(100 * shD(e))}% / ${Math.round(100 * shO(e))}% (${f1((36 * e.reb) / e.min)} reb per 36${small(e)})`).join(', ')}`);
            const F = sum(sums.map(x => x.fgm)), Aa = sum(sums.map(x => x.ast)), per100 = e => (e.tF > 0 ? (100 * e.ast) / e.min / (e.tF / on(e)) : 0);
            const ps = pl.filter(e => e.tF > 0 && e.ast > 0).sort((x, y) => per100(y) - per100(x)).slice(0, 3);
            const made = both ? `${tk(tid)} makes ${f1(me.made)} baskets a game, ${tk(oid)} allows ${f1(op.madeA)} → ~${f1((me.made + op.madeA) / 2)} tonight (×${f2((me.made + op.madeA) / 2 / me.made)})` : `${tk(tid)} makes ${f1(me.made)} baskets a game`;
            out.push(`${made}${F ? `, ${pct(Aa, F)} of them assisted` : ''}${ps.length ? ` · per 100 ${tk(tid)} baskets with him on the floor: ${ps.map(e => `${e.name}${outTonight(e.id)} ${Math.round(per100(e))} assists (${f1((36 * e.ast) / e.min)} per 36${small(e)})`).join(', ')}` : ''}`);
            RA.push(`${tk(tid)} (last ${sums.length} read in full): ${out.join('\n  ')}`);
          });
          if (RA.length) L.push(`\n# REBOUND & ASSIST CHANCES (basketball, the games read in full: tonight's rebound chances — the other side's misses — and made baskets against each side's usual, and each player's share of his side's boards and assists while he is on the floor — rebounds and assists follow the chances: his share × the minutes you give him × tonight's factor, for rebounds / assists props, PRA, team rebounds and assists)\n` + RA.join('\n'));
        } catch (e) { note('A reading section crashed', `REBOUND & ASSIST CHANCES: ${errLine(e)}`); }

        // (1.26) SHOOTING VS VOLUME: each scorer's shots and free throws a minute (sticky) apart from his shooting % (noisy) — a volume line
        // from his attempts a minute × the % expected (his own pulled toward the league's) × his minutes, free throws scaled by what the
        // opponent concedes; hot / cold stretches and a change in his shots flagged. From his season log (d.feeds); no request.
        if (d.key?.length && d.feeds) try {
          const SV = {}, lg = lgHoops(sport, d), pc = v => (Number.isFinite(v) ? `${(100 * v).toFixed(1)}%` : '-');
          if (lg) d.key.forEach((p, i) => {
            if (p.teamId == null || (SV[p.teamId] ||= []).length >= 7) return;
            const ld = minLoad(d, i, { sport }); if (!(ld.usual >= 12)) return;
            const rows = (d.feeds[i]?.playerBoxScores || []).filter(b => ld.played(b) && (boxMin(b) || 0) >= 5).slice(0, 20).map(b => {
              const m = statMap(b.statValues), fg = parseStat(m.fg), t3 = parseStat(m['3fg']) || [0, 0], ft = parseStat(m.fts) || [0, 0];
              return fg ? { min: boxMin(b), pts: firstNum(m.pts) || 0, fgm: fg[0] || 0, fga: fg[1] || 0, tpm: t3[0] || 0, tpa: t3[1] || 0, ftm: ft[0] || 0, fta: ft[1] || 0 } : null;
            }).filter(Boolean);
            if (rows.length < 6) return;
            const l5 = rows.slice(0, 5), S = (k, rs = rows) => rs.reduce((x, r) => x + r[k], 0);
            if (!(S('min') > 0) || !(S('min', l5) > 0)) return;
            const p2m = S('fgm') - S('tpm'), p2a = S('fga') - S('tpa');
            const e2 = (p2m + 150 * lg.p2) / (p2a + 150), e3 = (S('tpm') + 250 * lg.p3) / (S('tpa') + 250), eF = (S('ftm') + 100 * lg.ft) / (S('fta') + 100);
            const rate = (v5, vAll) => 0.6 * (v5 / S('min', l5)) + 0.4 * (vAll / S('min'));
            const r2 = rate(S('fga', l5) - S('tpa', l5), p2a), r3 = rate(S('tpa', l5), S('tpa')), rF = rate(S('fta', l5), S('fta'));
            const opp = p.teamId === game.homeTeamId ? game.awayTeamId : game.homeTeamId, og = (G[opp] || []).map(g => ({ ft: v2(g.so, 'fts'), fg: v2(g.so, 'fg') })).filter(r => r.ft && r.fg && r.fg[1] > 0);
            let oppF = 1;
            if (og.length && lg.ftr > 0) { const raw = sum(og.map(r => r.ft[1])) / sum(og.map(r => r.fg[1])) / lg.ftr; if (raw > 0) oppF = 1 + (Math.pow(raw, 0.7) - 1) * (og.length / (og.length + 6)); }
            const M = Number.isFinite(ld.l3) && Math.abs(ld.l3 - ld.usual) >= 3 ? 0.5 * ld.usual + 0.5 * ld.l3 : ld.usual;
            const vol = M * (r2 * e2 * 2 + r3 * e3 * 3 + rF * oppF * eF);
            const fga36 = (36 * S('fga')) / S('min'), fga36L = (36 * S('fga', l5)) / S('min', l5); if (!(fga36 >= 8)) return;
            const f5 = S('fga', l5), efg5 = f5 ? (S('fgm', l5) + 0.5 * S('tpm', l5)) / f5 : NaN, x5 = f5 ? (e2 * (f5 - S('tpa', l5)) + 1.5 * e3 * S('tpa', l5)) / f5 : NaN;
            const a2 = f5 - S('tpa', l5), flags = [];
            if (efg5 >= x5 + 0.06 && Math.abs(fga36L / fga36 - 1) <= 0.12) flags.push('hot shooting — expect some cooling');
            else if (efg5 <= x5 - 0.06) flags.push('cold — expect a bounce');
            if (fga36L >= 1.15 * fga36 && S('min', l5) / l5.length >= S('min') / rows.length - 1) flags.push('more shots lately (role up — this sticks)');
            else if (fga36L <= 0.85 * fga36) flags.push('fewer shots lately');
            if (S('fga') < 60) flags.push(`thin: ${S('fga')} shots logged`);
            SV[p.teamId].push(`${nameOf(p)}${outTonight(p.id)}: last 5 ${f1(S('pts', l5) / l5.length)} pts on ${f1(fga36L)} FGA/36 (his last ${rows.length}: ${f1(fga36)}), 3PA ${f1(S('tpa', l5) / l5.length)}, FTA ${f1(S('fta', l5) / l5.length)} a game · eFG ${pc(efg5)} vs ${pc(x5)} expected (2P ${a2 ? pc((S('fgm', l5) - S('tpm', l5)) / a2) : '-'} → ${pc(e2)}, 3P ${S('tpa', l5) ? pc(S('tpm', l5) / S('tpa', l5)) : '-'} → ${pc(e3)})${flags.length ? ` → ${flags.join('; ')}` : ''} · volume line at ${f1(M)} min: ${f1(vol)} pts (${tk(opp)} concedes free throws at ${f2(oppF)}× the league's rate)`);
          });
          const SVL = d.teamIds.filter(t => SV[t]?.length).map(t => `${tk(t)}: ${SV[t].join('\n  ')}`);
          if (SVL.length) L.push(`\n# SHOOTING VS VOLUME (basketball, each scorer's season log: shots and free throws a minute — they hold — apart from his shooting %, which is noisy; his volume line = his attempts a minute × the % expected (his own pulled toward the league's) × his minutes, free throws scaled by what the opponent concedes — start a scorer's points from it; a hot or cold stretch mostly evens out, a change in his shots sticks)\n` + SVL.join('\n'));
        } catch (e) { note('A reading section crashed', `SHOOTING VS VOLUME: ${errLine(e)}`); }

        // (1.26) THIN-SAMPLE PLAYERS: a player with under 5 games or 80 minutes in the games read in full (a call-up, a rookie, a new signing)
        // gets what his side gets from his position — per 36, blended with his own little sample — and minutes if he starts tonight
        try {
          const TS = [], keyN = id => { const i = (d.key || []).findIndex(p => p.id === id); return i >= 0 && d.feeds ? minLoad(d, i, { sport }).n : 0; };
          const letter = x => { const c = String(x || '').trim().toUpperCase()[0]; return 'GFC'.includes(c || '-') ? c : null; };
          for (const tid of d.teamIds) {
            const sums = teamSums(G, tid); if (sums.length < 5) continue;
            const app = new Map();
            for (const gm of sums) for (const [pid, x] of gm.pl) { const e = app.get(pid) || { n: 0, min: 0, pts: 0, reb: 0, ast: 0, tpm: 0, pos: {}, name: x.name }; e.n++; e.min += x.min; e.pts += x.pts; e.reb += x.reb; e.ast += x.ast; e.tpm += x.tpm; if (letter(x.pos)) e.pos[letter(x.pos)] = (e.pos[letter(x.pos)] || 0) + 1; app.set(pid, e); }
            const card = id => (d.players?.players || []).find(q => q.id === id), now = (d.stats?.playerBoxScores || []).filter(b => b.teamId === tid);
            const cand = new Map();
            for (const p of (d.players?.players || []).filter(q => q.teamId === tid)) cand.set(p.id, pname(p));
            for (const b of now) cand.set(pidOf(b), pname(b.player));
            for (const p of (d.key || []).filter(q => q.teamId === tid)) cand.set(p.id, pname(p));
            const out = [];
            for (const [id, name] of cand) {
              if (out.length >= 4 || !name || outTonight(id)) continue;
              const nb = now.find(b => pidOf(b) === id), startsTonight = isStarter(nb), inKey = (d.key || []).some(p => p.id === id);
              if (!(startsTonight || inKey || sums[0].pl.has(id))) continue;
              const e = app.get(id) || { n: 0, min: 0, pts: 0, reb: 0, ast: 0, tpm: 0, pos: {}, name };
              if (!(e.n < 5 || e.min < 80) || (inKey && keyN(id) >= 5)) continue;
              const grp = Object.entries(e.pos).sort((x, y) => y[1] - x[1])[0]?.[0] || letter(card(id)?.position) || letter(nb?.position); if (!grp) continue;
              const G0 = { min: 0, pts: 0, reb: 0, ast: 0, tpm: 0 }, stMin = [];
              for (const gm of sums) {
                for (const [pid, x] of gm.pl) if (pid !== id && letter(x.pos) === grp) for (const k of Object.keys(G0)) G0[k] += x[k];
                const rows = (gm.g.full?.playerBoxScores || []).filter(b => b.teamId === tid && appeared(b)), marked = rows.some(isStarter);
                const inGrp = (marked ? startersOf(rows) : rows).filter(b => pidOf(b) !== id && letter(b.position || b.player?.position) === grp).map(boxMin).filter(v => v > 0);
                if (inGrp.length) { if (marked) stMin.push(...inGrp); else stMin.push(Math.max(...inGrp)); }
              }
              if (!(G0.min > 0)) continue;
              const w = e.min / (e.min + 150), per = (x, k) => (x.min > 0 ? (36 * x[k]) / x.min : 0), bl = k => w * per(e, k) + (1 - w) * per(G0, k);
              const firstStart = !sums.some(gm => isStarter((gm.g.full?.playerBoxScores || []).find(b => pidOf(b) === id)));
              let mins = null, minTxt;
              if (startsTonight && stMin.length) { mins = Math.max(4, avg(stMin) - (firstStart ? 3 : 0)); minTxt = `starting tonight — ${tk(tid)}'s starting ${grp} plays ${f1(avg(stMin))}${firstStart ? ' (his first start: −3)' : ''} → ~${f1(mins)} min`; }
              else if (e.n >= 2) { mins = e.min / e.n; minTxt = `${f1(mins)} min a game in his ${e.n}`; }
              else minTxt = `no minutes to go on — set them from STARTERS, BENCH & ROTATION`;
              const k4 = ['pts', 'reb', 'ast', 'tpm'], tr = x => k4.map(k => f1(x(k))).join(' / ');
              out.push(`${name} (${grp}; ${e.n} game${e.n === 1 ? '' : 's'}, ${Math.round(e.min)} min read in full): ${minTxt} · per 36 (pts / reb / ast / threes): his own ${e.min > 0 ? tr(k => per(e, k)) : 'none yet'}; ${tk(tid)}'s ${grp} group ${tr(k => per(G0, k))} → blended (${Math.round(100 * w)}% his own) ${tr(bl)}${mins ? ` → at ${f1(mins)} min about ${f1((bl('pts') * mins) / 36)} pts, ${f1((bl('reb') * mins) / 36)} reb, ${f1((bl('ast') * mins) / 36)} ast` : ''} (keep the range wide: half to one and a half times this covers the 20th–80th)`);
            }
            if (out.length) TS.push(`${tk(tid)}: ${out.join('\n  ')}`);
          }
          if (TS.length) L.push(`\n# THIN-SAMPLE PLAYERS (basketball: a player with under 5 games or 80 minutes in the games read in full — a call-up, a rookie, a new signing — gets what his side gets from his position per 36, blended with his own little sample, and minutes from the side's starters at his position when he starts tonight — start his MIN and per-minute numbers here, not from his short log, and keep his range wide)\n` + TS.join('\n'));
        } catch (e) { note('A reading section crashed', `THIN-SAMPLE PLAYERS: ${errLine(e)}`); }
      }
    }

    // ================= football =================
    if (sport === 'nfl' || sport === 'ncaaf') {
      const SF = [], GS = [], SK = {};
      const sg1 = v => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(1) : '-'), isQB = b => /^QB$/i.test(String(b?.position || b?.player?.position || ''));
      // (1.26) a side's dropbacks in one game: its quarterbacks' throws and the sacks they took, and their pressured % (NFL, Real's advanced columns)
      const qbLoad = (g, tid) => { let db = 0, sk = 0, pw = 0, pd = 0; for (const b of (g.full.playerBoxScores || []).filter(x => x.teamId === tid && isQB(x))) { const m = statMap(b.statValues), c = parseStat(m['c/att']), k = firstNum(m.sack) || 0, x = (c && c[1] != null ? c[1] : 0) + k, pu = firstNum(statMap(b.advancedStatValues)['pup%']); db += x; sk += k; if (pu != null && x > 0) { pw += pu * x; pd += x; } } return { db, sk, pw, pd }; };
      let LSK = null; // the league's sack rate per dropback: every quarterback in every game read in full (fallback 6.5%)
      const lgSack = () => { if (LSK != null) return LSK; let s0 = 0, n0 = 0; for (const [id, full] of Object.entries(d.deep || {})) { if (+id === game.id) continue; for (const b of (full?.playerBoxScores || []).filter(isQB)) { const m = statMap(b.statValues), c = parseStat(m['c/att']), k = firstNum(m.sack) || 0; s0 += k; n0 += (c && c[1] != null ? c[1] : 0) + k; } } LSK = n0 >= 200 ? s0 / n0 : 0.065; return LSK; };
      for (const tid of d.teamIds) {
        const gs = G[tid].filter(g => v1(g.sm, 'yds') != null); if (gs.length < 2) continue;
        const n = gs.length, a = (map, lab) => avg(gs.map(g => v1(g[map], lab) || 0)), l3 = gs.slice(0, 3), a3 = (map, lab) => avg(l3.map(g => v1(g[map], lab) || 0));
        SF.push(`${tk(tid)} (last ${n}): third down ${f1(a('sm', '3d%'))}% (allows ${f1(a('so', '3d%'))}%; last 3: ${f1(a3('sm', '3d%'))}%) · red zone ${f1(a('sm', 'rz%'))}% (allows ${f1(a('so', 'rz%'))}%) · turnovers ${f1(a('sm', 'to'))} given away, ${f1(a('so', 'to'))} taken (margin ${(a('so', 'to') - a('sm', 'to') >= 0 ? '+' : '') + f1(a('so', 'to') - a('sm', 'to'))} a game) · sacks ${f1(a('sm', 'sack'))} made, ${f1(a('so', 'sack'))} allowed · QB hits ${f1(a('sm', 'qbh'))} made, ${f1(a('so', 'qbh'))} taken · penalties ${f1(a('sm', 'pty'))} for ${f1(a('sm', 'ptyyds'))} yards (opponents ${f1(a('so', 'pty'))}) · time of possession ${f1(a('sm', 'top'))} min · yards per rush ${f1(a('sm', 'ruavg'))} (allows ${f1(a('so', 'ruavg'))}), per pass ${f1(a('sm', 'pavg'))} (allows ${f1(a('so', 'pavg'))})`);
        // ---- (1.26) turnovers split: interceptions and fumbles, and the recoveries — a lost fumble is the box's turnovers less the
        // interceptions thrown; a side's `fr` counts every recovery it made, its own fumbles included; at an even split of loose balls
        // each side would keep half of every fumble. Box only.
        try {
          let iT = 0, iG = 0, fL = 0, oFL = 0, rO = 0, F = 0, mF = 0, oF = 0, to = 0, oto = 0;
          for (const g of gs) {
            const v = (map, lab) => v1(g[map], lab) || 0;
            const intThrown = v('so', 'int'), fumLost = Math.max(0, v('sm', 'to') - intThrown), intTaken = v('sm', 'int'), oppFumLost = Math.max(0, v('so', 'to') - intTaken), recOwn = v('sm', 'fr'), recOpp = v('so', 'fr');
            iT += intTaken; iG += intThrown; fL += fumLost; oFL += oppFumLost; rO += recOwn; to += v('sm', 'to'); oto += v('so', 'to');
            F += Math.max(recOwn + recOpp, fumLost + oppFumLost); mF += fumLost + Math.max(0, recOwn - oppFumLost); oF += oppFumLost + Math.max(0, recOpp - fumLost);
          }
          const exp = (iT - iG + 0.5 * (oF - mF)) / n;
          SF[SF.length - 1] += `\n  turnovers: margin ${sg1((oto - to) / n)} a game = interceptions ${sg1((iT - iG) / n)} (took ${f1(iT / n)}, threw ${f1(iG / n)}) + fumbles ${sg1((oFL - fL) / n)} (took ${f1(oFL / n)}, lost ${f1(fL / n)})`
            + (F >= 8 ? ` · recovered ${rO} of the ${F} fumbles in its games (${pct(rO, F)}) · at an even split of loose balls the margin would be ${sg1(exp)} a game — the rest is recovery luck that rarely carries over` : ` · ${F} fumble${F === 1 ? '' : 's'} in its games: too few for a recovery rate — read the fumble part loosely`);
        } catch (e) { note('A reading section crashed', `SITUATIONAL FOOTBALL (turnovers): ${errLine(e)}`); }
        // ---- (1.26) sacks per dropback, allowed and made (each pulled toward the league's rate by 50 dropbacks), NFL pressure from the
        // quarterbacks' own pressured % (Real's defenders' pressures count one pressure more than once); tonight's matchup after both sides
        try {
          let db = 0, sk = 0, pw = 0, pd = 0, odb = 0, opw = 0, opd = 0, made = 0;
          for (const g of gs) { const me = qbLoad(g, tid), op = qbLoad(g, g.opp.teamId); db += me.db; sk += me.sk; pw += me.pw; pd += me.pd; odb += op.db; opw += op.pw; opd += op.pd; made += v1(g.sm, 'sack') || 0; }
          if (db >= 40 && odb >= 40) {
            const Lr = lgSack(), rA = (sk + 50 * Lr) / (db + 50), rC = (made + 50 * Lr) / (odb + 50);
            SK[tid] = { rA, rC, dbg: db / n, at: SF.length - 1 };
            SF[SF.length - 1] += `\n  sacks: allows one on ${(100 * sk / db).toFixed(1)}% of its ${db} dropbacks${pd ? ` (pressured on ${Math.round(pw / pd)}%)` : ''}, gets one on ${(100 * made / odb).toFixed(1)}% of the opponents' ${odb}${opd ? ` (pressures ${Math.round(opw / opd)}%)` : ''}`;
          }
        } catch (e) { note('A reading section crashed', `SITUATIONAL FOOTBALL (sacks): ${errLine(e)}`); }
        // ---- game script: how the play-calling shifts with the scoreboard
        const rows = gs.map(g => { let pa = 0, ca = 0; for (const b of (g.full.playerBoxScores || []).filter(b => b.teamId === tid)) { const m = statMap(b.statValues), c = parseStat(m['c/att']); if (c && c[1] != null) pa += c[1]; ca += firstNum(m.car) || 0; } const per = (g.full.gameBoxScore?.periods || []).filter(p => /^(1st|2nd|1|2|q1|q2)$/i.test(String(p.label))), hm = per.reduce((x, p) => x + ((+(g.home ? p.homeTeamScore : p.awayTeamScore) || 0) - (+(g.home ? p.awayTeamScore : p.homeTeamScore) || 0)), 0); return { pa, ca, win: g.us > g.them, hm, tot: g.us + g.them }; }).filter(r => r.pa + r.ca > 20);
        if (rows.length >= 3) { const pr = arr => (arr.length ? `${Math.round((100 * arr.reduce((x, r) => x + r.pa, 0)) / arr.reduce((x, r) => x + r.pa + r.ca, 0))}% pass (${f1(avg(arr.map(r => r.pa)))} throws, ${f1(avg(arr.map(r => r.ca)))} runs)` : '-'), W = rows.filter(r => r.win), Lz = rows.filter(r => !r.win), up = rows.filter(r => r.hm > 0), dn = rows.filter(r => r.hm < 0);
          GS.push(`${tk(tid)} (last ${rows.length}): overall ${pr(rows)} · in wins ${pr(W)} · in losses ${pr(Lz)} · ahead at the half ${pr(up)} · behind at the half ${pr(dn)}`); }
      }
      try { // (1.26) tonight's sacks: each quarterback's rate allowed × the other defence's rate made ÷ the league's, × his side's dropbacks a game
        const [A0, H0] = d.teamIds;
        if (SK[A0] && SK[H0]) { const Lr = lgSack(); for (const [me, op] of [[A0, H0], [H0, A0]]) { const r = (SK[me].rA * SK[op].rC) / Lr; SF[SK[me].at] += ` · tonight vs ${tk(op)}: ≈${(100 * r).toFixed(1)}% of ≈${f1(SK[me].dbg)} dropbacks → about ${f1(r * SK[me].dbg)} sacks taken (both rates pulled toward the league's ${(100 * Lr).toFixed(1)}% by sample)`; } }
      } catch (e) { note('A reading section crashed', `SITUATIONAL FOOTBALL (sack matchup): ${errLine(e)}`); }
      if (SF.length) L.push(`\n# SITUATIONAL FOOTBALL (third down, red zone, turnovers, sacks and pressure, penalties, possession — for and against; red-zone and third-down rates decide whether yards become points, the turnover margin swings spreads, sacks allowed cap a quarterback's props. The turnover margin is split into interceptions and fumbles with the share of loose balls recovered — close to a coin flip, so the margin at an even split is the one to carry forward; sacks per dropback allowed and made, and tonight's sack matchup)\n` + SF.join('\n'));
      if (GS.length) L.push(`\n# GAME SCRIPT (football: how each side's run/pass split moves with the scoreboard — a side expected to trail throws more: more attempts, completions and receiving yards, fewer carries; the side ahead runs the clock)\n` + GS.join('\n'));
      // ---- (1.26) QUARTERBACK STARTS: who started each of the last 10 games read in full (the quarterback with the most throws, 5 at
      // least — Real's football boxes mark no starter) and how the offence did under each; tonight's starter when the usual one is not
      // active; printed only when a side had two starters, its usual one is listed with an injury, or a backup came on in the last 3.
      // Box and /players only — no request of its own.
      try {
        const QS = [], sum = arr => arr.reduce((x, y) => x + y, 0), posB = b => String(b?.position || b?.player?.position || '').toUpperCase();
        const card = id => (d.players?.players || []).find(q => String(q.id) === String(id)), stOf = id => String(card(id)?.injuryStatus || '').trim();
        const gone = st => /^out\b|doubtful|injured reserve|suspend/i.test(st), ago = gi => (gi === 0 ? 'the last game' : `${gi + 1} games ago`);
        for (const tid of d.teamIds) {
          const gs = (G[tid] || []).slice(0, 10), starts = [], relief = [];
          gs.forEach((g, gi) => {
            const rows = (g.full.playerBoxScores || []).filter(b => b.teamId === tid);
            const qbs = rows.filter(isQB).map(b => { const m = statMap(b.statValues), c = parseStat(m['c/att']) || []; return { id: pidOf(b), name: nameOf(b.player), cmp: c[0] || 0, att: c[1] || 0, pyds: firstNum(m.pyds) || 0, sack: firstNum(m.sack) || 0, int: firstNum(m.int) || 0, car: firstNum(m.car) || 0, ruyds: firstNum(m.ruyds) || 0 }; }).sort((x, y) => y.att - x.att);
            if (!qbs.length || qbs[0].att < 5) return;
            let pa = 0, ca = 0, lead = 0, tTop = 0, tAll = 0;
            for (const b of rows) { const m = statMap(b.statValues), c = parseStat(m['c/att']), car = firstNum(m.car) || 0, tg = firstNum(m.tgt) || 0; if (c && c[1] != null) pa += c[1]; ca += car; if (/^(RB|FB|HB)$/.test(posB(b))) lead = Math.max(lead, car); tTop = Math.max(tTop, tg); tAll += tg; }
            starts.push({ g, gi, q: qbs[0], pa, ca, lead, tTop, tAll });
            for (const r of qbs.slice(1)) if (r.att >= 8) relief.push({ gi, q: r });
          });
          if (starts.length < 2) continue;
          const by = new Map(); for (const st of starts) { const k = String(st.q.id); if (!by.has(k)) by.set(k, []); by.get(k).push(st); }
          const groups = [...by.values()].sort((x, y) => y.length - x.length || x[0].gi - y[0].gi); // the most starts; a tie: the most recent
          const reg = groups[0][0].q, regSt = stOf(reg.id), regAway = !!regSt && !/^(active|probable)\b/i.test(regSt);
          const nowQ = d.live ? (d.stats?.playerBoxScores || []).filter(b => b.teamId === tid && isQB(b)).map(b => { const c = parseStat(statMap(b.statValues)['c/att']) || []; return { name: nameOf(b.player), cmp: c[0] || 0, att: c[1] || 0 }; }).filter(x => x.att > 0).sort((x, y) => y.att - x.att) : [];
          if (!(groups.length >= 2 || regAway || relief.some(r => r.gi < 3) || nowQ.length >= 2)) continue;
          const rowOf = list => {
            const k = list.length, q = list.map(x => x.q), w = list.filter(x => x.g.us > x.g.them).length, l = list.filter(x => x.g.us < x.g.them).length, t = k - w - l;
            const att = sum(q.map(x => x.att)), cmp = sum(q.map(x => x.cmp)), sk = sum(q.map(x => x.sack)), pa = sum(list.map(x => x.pa)), ca = sum(list.map(x => x.ca)), tAll = sum(list.map(x => x.tAll));
            return `${q[0].name} started ${k} (${w}-${l}${t ? '-' + t : ''}, ${f1(avg(list.map(x => x.g.us)))}-${f1(avg(list.map(x => x.g.them)))}; ${f1(att / k)} throws, ${pct(cmp, att)} completed, ${f1(sum(q.map(x => x.pyds)) / Math.max(1, att))} yds a throw, sacked on ${att + sk ? ((100 * sk) / (att + sk)).toFixed(1) : '-'}% of dropbacks, ${f1(sum(q.map(x => x.int)) / k)} int, ${f1(sum(q.map(x => x.car)) / k)} carries for ${Math.round(sum(q.map(x => x.ruyds)) / k)} yds; team ${pct(pa, pa + ca)} pass, lead back ${pct(sum(list.map(x => x.lead)), ca)} of the carries${tAll ? `, top target ${pct(sum(list.map(x => x.tTop)), tAll)}` : ''})`;
          };
          const out = [`${tk(tid)} (last ${gs.length} read in full): ${groups.map(rowOf).join(' · ')}`];
          const rel = relief.filter(r => r.gi < 3);
          if (rel.length) out.push(`  in relief lately: ${rel.map(r => `${r.q.name} ${r.q.cmp}/${r.q.att} (${ago(r.gi)})`).join(', ')}`);
          if (regAway) {
            const other = groups.slice(1)[0];
            const reliefBy = new Map(); for (const r of relief) if (String(r.q.id) !== String(reg.id)) reliefBy.set(String(r.q.id), { q: r.q, att: (reliefBy.get(String(r.q.id))?.att || 0) + r.q.att });
            const nextUp = [...reliefBy.values()].sort((x, y) => y.att - x.att)[0] || null;
            const listed = (d.players?.players || []).filter(p => String(p.teamId) === String(tid) && /^QB$/i.test(String(p.position || '')) && String(p.id) !== String(reg.id) && !gone(String(p.injuryStatus || '')));
            const word = gone(regSt) ? `is ${regSt} —` : `is listed ${regSt} — if he sits,`;
            if (other) out.push(`  tonight: ${reg.name} ${word} ${other[0].q.name}'s ${other.length} start${other.length === 1 ? '' : 's'} above ${other.length === 1 ? 'is' : 'are'} the sample${other.length < 3 ? ' (small)' : ''}`);
            else { const nm = nextUp?.q.name || (listed[0] ? nameOf(listed[0]) : null); out.push(`  tonight: ${reg.name} ${word} ${nm ? `no start by ${nm} in these games (${nextUp ? `${nextUp.att} passes in relief` : 'no passes in them'})` : 'no other quarterback has started in these games'} — a first start by a backup usually means fewer points, a lower yards-a-throw and more sacks: keep the team total lower and the ranges wider`); }
          }
          if (nowQ.length >= 2) out.push(`  TONIGHT: ${nowQ.map(x => `${x.name} ${x.cmp}/${x.att}`).join(', ')}`);
          QS.push(out.join('\n'));
        }
        if (QS.length) L.push(`\n# QUARTERBACK STARTS (football, each side's last 10 games read in full: who started at quarterback — the one with the most throws — and how the offence did under each: record, points for and against, throws, completion %, yards a throw, sacks per dropback, interceptions, his runs, the team's pass rate and how the carries and targets were shared; tonight's starter when the usual one is out or listed — his starts are the sample for the team total, spread, passing props and the receivers' shares; a backup with none: lower them and widen the ranges)\n` + QS.join('\n'));
      } catch (e) { note('A reading section crashed', `QUARTERBACK STARTS: ${errLine(e)}`); }
      // ---- (1.25) TARGET & CARRY SHARE: each receiver's share of the targets and each back's share of the carries over the last five games
      // read in full (no request of its own; in its own try). College boxes carry no targets: the share of the catches is used, and said so.
      // (1.26) NFL: targets a route and the share of the dropbacks he runs a route on (Real's advanced `rout`); college: the targets from
      // the play-by-play (`ply`, every target of 3+ games) instead of the catches; a receiver or back out tonight gets a "without" line — the
      // games he missed first, else an estimate of where his share goes.
      try {
        const sum = arr => arr.reduce((x, y) => x + y, 0);
        const outTonight = id => { const p = (d.players?.players || []).find(q => String(q.id) === String(id)); return p?.injuryStatus && /^out\b|doubtful|injured reserve|suspend/i.test(p.injuryStatus) ? ` [${p.injuryStatus} tonight]` : ''; };
        const posOf = b => String(b?.position || b?.player?.position || '').toUpperCase();
        const nmOf = {}, psOf = {};
        for (const p of d.players?.players || []) { nmOf[p.id] = nameOf(p); if (p.position) psOf[p.id] = String(p.position).toUpperCase(); }
        for (const full of Object.values(d.deep || {})) for (const b of full?.playerBoxScores || []) { const id = pidOf(b); if (b.player && !nmOf[id]) nmOf[id] = nameOf(b.player); if (posOf(b) && !psOf[id]) psOf[id] = posOf(b); }
        const TC = [];
        for (const tid of d.teamIds) {
          const gs = (G[tid] || []).slice(0, 5), n = gs.length; if (n < 2) continue;
          const P = new Map(), team = []; // per game: the team's targets, catches, carries
          gs.forEach((g, gi) => {
            const all = (g.full.playerBoxScores || []).filter(b => b.teamId === tid);
            const D = sum(all.filter(b => posOf(b) === 'QB').map(b => { const m = statMap(b.statValues), c = parseStat(m['c/att']); return (c && c[1] != null ? c[1] : 0) + (firstNum(m.sack) || 0); })); // (1.26) the team's dropbacks: its quarterbacks' throws and sacks taken
            const rows = all.map(b => { const m = statMap(b.statValues), a = statMap(b.advancedStatValues); return { b, tgt: firstNum(m.tgt), rec: firstNum(m.rec), car: firstNum(m.car), reyds: firstNum(m.reyds), ruyds: firstNum(m.ruyds), rout: firstNum(a.rout) }; }).filter(r => r.tgt || r.rec || r.car);
            const t = { tgt: sum(rows.map(r => r.tgt || 0)), rec: sum(rows.map(r => r.rec || 0)), car: sum(rows.map(r => r.car || 0)) }; team.push(t);
            for (const r of rows) {
              const id = pidOf(r.b), e = P.get(id) || { id, name: nameOf(r.b.player), pos: posOf(r.b), gp: 0, tgt: 0, rec: 0, car: 0, reyds: 0, ruyds: 0, reN: 0, ruN: 0, T: 0, R: 0, C: 0, t2: 0, T2: 0, rout: 0, Dp: 0, tR: 0 };
              e.gp++; e.tgt += r.tgt || 0; e.rec += r.rec || 0; e.car += r.car || 0; e.T += t.tgt; e.R += t.rec; e.C += t.car; // the team's numbers in the games HE played
              if (r.reyds != null) { e.reyds += r.reyds; e.reN++; } if (r.ruyds != null) { e.ruyds += r.ruyds; e.ruN++; } // (yards only where the box has them)
              if (gi < 2) { e.t2 += r.tgt || 0; e.T2 += t.tgt; }
              if (r.rout != null && D > 0) { e.rout += r.rout; e.Dp += D; e.tR += r.tgt || 0; } // (1.26) routes, the team's dropbacks and his targets in the games Real counts his routes
              P.set(id, e);
            }
          });
          const T = sum(team.map(t => t.tgt)), R = sum(team.map(t => t.rec)), C = sum(team.map(t => t.car)), useT = T > 0;
          // (1.26) college (no targets in the box): the targets from the play-by-play of 3+ games — each game's `ply` on this side
          const plyG = useT ? [] : Object.values(d.extra?.pbp || {}).filter(sm => sm?.x && pbpV(sm) >= 1 && (sm.a === tid || sm.h === tid)).map(sm => sm.x[sm.a === tid ? 'a' : 'h']?.ply).filter(o => o && Object.keys(o).length);
          const usePly = plyG.length >= 3 && sum(plyG.map(o => sum(Object.values(o).map(u => +u[0] || 0)))) / plyG.length >= 10; // (a feed of Real's top plays only — a signed-out tab — holds a few targets a game: the catches then)
          let recv, shareOf, perG, recWord;
          if (usePly) {
            const Q = new Map(); let TT = 0;
            for (const o of plyG) {
              const tg = sum(Object.values(o).map(u => +u[0] || 0)); TT += tg;
              for (const [id, u] of Object.entries(o)) { if (!(+u[0] > 0)) continue; const e = Q.get(id) || { id: +id || id, name: nmOf[id] || `player ${id}`, pos: psOf[id] || '', gp: 0, tgt: 0, rec: 0, yds: 0, T: 0 }; e.gp++; e.tgt += +u[0] || 0; e.rec += +u[1] || 0; e.yds += +u[2] || 0; e.T += tg; Q.set(id, e); }
            }
            recv = [...Q.values()].sort((x, y) => y.tgt / y.T - x.tgt / x.T).slice(0, 6); shareOf = e => e.tgt / e.T; perG = TT / plyG.length; recWord = 'targets';
          } else {
            recv = [...P.values()].filter(e => (useT ? e.tgt : e.rec) > 0).sort((x, y) => (useT ? y.tgt / y.T - x.tgt / x.T : y.rec / y.R - x.rec / x.R)).slice(0, 6);
            shareOf = e => (useT ? e.tgt / e.T : e.rec / e.R); perG = (useT ? T : R) / n; recWord = useT ? 'targets' : 'catches';
          }
          const backs = [...P.values()].filter(e => e.car > 0).sort((x, y) => y.car / y.C - x.car / x.C).slice(0, 4);
          const route = e => (useT && e.rout >= 40 ? `, ${f2(e.tR / e.rout)} targets a route, routes on ${Math.min(100, Math.round((100 * e.rout) / e.Dp))}% of dropbacks` : '');
          const lines = [], woR = [], woB = [];
          // (1.26) WITHOUT: a listed receiver (10%+ of the looks) or back (15%+ of the carries) out tonight — the games he missed (2+ with him
          // and 2+ without, over the last 10 read in full) first; else an estimate: his share goes to the listed players not out, weighted
          // by their own share (1.5× at his position), the unlisted rest taking its part; several out: one after another, the largest first.
          // Backs: his carries go to the other backs (RB / FB) pro rata — the quarterback's stay as they are.
          try {
            const g10 = (G[tid] || []).slice(0, 10), keyOf = usePly ? 'rec' : useT ? 'tgt' : 'rec';
            const missLine = (who0, list, k) => {
              const has = g => (g.full.playerBoxScores || []).some(b => String(pidOf(b)) === String(who0.id) && b.teamId === tid && !b.didNotPlay);
              const wo = g10.filter(g => !has(g)), wi = g10.filter(has);
              if (wo.length < 2 || wi.length < 2) return null;
              const val = (g, id) => sum((g.full.playerBoxScores || []).filter(b => b.teamId === tid && (id == null || String(pidOf(b)) === String(id))).map(b => firstNum(statMap(b.statValues)[k]) || 0));
              const sh = (set, id) => { const tt = sum(set.map(g => val(g))); return tt ? sum(set.map(g => val(g, id))) / tt : NaN; };
              const others = list.filter(e => String(e.id) !== String(who0.id)).map(e => `${e.name} ${Number.isFinite(sh(wo, e.id)) ? Math.round(100 * sh(wo, e.id)) + '%' : '-'} (${Number.isFinite(sh(wi, e.id)) ? Math.round(100 * sh(wi, e.id)) + '%' : '-'} with him)`);
              const tw = sum(wo.map(g => val(g))) / wo.length, tw2 = sum(wi.map(g => val(g))) / wi.length;
              return `without ${who0.name}${outTonight(who0.id)}: in the ${wo.length} games he missed (last ${g10.length} read in full, ${k === 'car' ? 'carries' : k === 'tgt' ? 'targets' : 'catches'}): ${others.join(', ')} — ${tk(tid)} ${f1(tw)} a game without him, ${f1(tw2)} with him${wo.length < 3 ? ' (small sample)' : ''}`;
            };
            // receivers
            const outR = recv.filter(e => outTonight(e.id) && shareOf(e) >= 0.1).sort((x, y) => shareOf(y) - shareOf(x)), estR = [];
            for (const e of outR) { const l = missLine(e, recv, keyOf); if (l) woR.push(l); else estR.push(e); }
            if (estR.length) {
              const live = recv.filter(e => !outTonight(e.id)), s0 = new Map(live.map(e => [e, shareOf(e)])), s1 = new Map(s0);
              let rest = Math.max(0, 1 - sum(recv.map(shareOf)));
              for (const o of estR) {
                const V = shareOf(o), w = new Map(live.map(e => [e, s1.get(e) * (e.pos && e.pos === o.pos ? 1.5 : 1)])), den = sum([...w.values()]) + rest;
                if (!(den > 0)) continue;
                for (const e of live) s1.set(e, s1.get(e) + (V * w.get(e)) / den);
                rest += (V * rest) / den;
              }
              if (live.length) woR.push(`without ${estR.map(e => e.name).join(', ')} (${estR.map(e => outTonight(e.id).replace(/^ \[| tonight\]$/g, '')).join(', ')} tonight): est. ${live.map((e, k) => `${e.name} ${Math.round(100 * s0.get(e))}%→${Math.round(100 * s1.get(e))}% (≈${f1(s1.get(e) * perG)}${k ? '' : ` ${recWord} at ${tk(tid)}'s ${f1(perG)} a game`})`).join(', ')} — ${estR.length > 1 ? 'their positions' : 'his position'} weighted 1.5×${n < 3 ? ' (small sample)' : ''}`);
            }
            // backs
            const outB = backs.filter(e => outTonight(e.id) && e.car / e.C >= 0.15).sort((x, y) => y.car / y.C - x.car / x.C), estB = [];
            for (const e of outB) { const l = missLine(e, backs, 'car'); if (l) woB.push(l); else estB.push(e); }
            if (estB.length) {
              const rb = backs.filter(e => !outTonight(e.id) && /^(RB|FB|HB)$/.test(e.pos)), s0 = new Map(rb.map(e => [e, e.car / e.C])), s1 = new Map(s0);
              for (const o of estB) { const V = o.car / o.C, den = sum([...s1.values()]); if (!(den > 0)) continue; for (const e of rb) s1.set(e, s1.get(e) + (V * s1.get(e)) / den); }
              if (rb.length) woB.push(`without ${estB.map(e => e.name).join(', ')} (${estB.map(e => outTonight(e.id).replace(/^ \[| tonight\]$/g, '')).join(', ')} tonight): est. carries ${rb.map((e, k) => `${e.name} ${Math.round(100 * s0.get(e))}%→${Math.round(100 * s1.get(e))}% (≈${f1((s1.get(e) * C) / n)}${k ? '' : ` at ${tk(tid)}'s ${f1(C / n)} a game`})`).join(', ')} — the backs share his carries, the quarterback's stay as they are${n < 3 ? ' (small sample)' : ''}`);
            }
          } catch (e) { note('A reading section crashed', `TARGET & CARRY SHARE (without): ${errLine(e)}`); }
          if (recv.length && usePly) lines.push(`targets ${f1(perG)} a game (from the play-by-play, last ${plyG.length} games — Real's college boxes have none) — ${recv.map(e => `${e.name}${e.pos ? ' ' + e.pos : ''}${outTonight(e.id)} ${pct(e.tgt, e.T)} (${f1(e.tgt / e.gp)} a game in ${e.gp}, caught ${pct(e.rec, e.tgt)}, ${f1(e.yds / e.tgt)} yds a target)`).join(', ')}`);
          else if (recv.length) lines.push(`${useT ? `targets ${f1(T / n)} a game` : `catches ${f1(R / n)} a game (no targets in this box: share of the catches)`} — ${recv.map(e => `${e.name}${e.pos ? ' ' + e.pos : ''}${outTonight(e.id)} ${useT ? pct(e.tgt, e.T) : pct(e.rec, e.R)} (${f1((useT ? e.tgt : e.rec) / e.gp)} a game in ${e.gp}${useT ? `, caught ${pct(e.rec, e.tgt)}${e.reN ? `, ${f1(e.reyds / e.tgt)} yds a target` : ''}${route(e)}${e.T2 && n >= 4 ? `, ${pct(e.t2, e.T2)} in the last 2` : ''}` : e.reN ? `, ${f1(e.reyds / e.rec)} yds a catch` : ''})`).join(', ')}`);
          if (backs.length) lines.push(`carries ${f1(C / n)} a game — ${backs.map(e => `${e.name}${e.pos ? ' ' + e.pos : ''}${outTonight(e.id)} ${pct(e.car, e.C)} (${f1(e.car / e.gp)} a game in ${e.gp}${e.ruN ? `, ${f1(e.ruyds / e.car)} yds a carry` : ''})`).join(', ')}`);
          if (recv.length) lines.splice(1, 0, ...woR); // (the receivers' line, its "without" lines, the backs' line, theirs)
          lines.push(...woB);
          if (lines.length) TC.push(`${tk(tid)} (last ${n}${n < 3 ? ' — small sample' : ''}): ${lines.join('\n  ')}`);
        }
        if (TC.length) L.push(`\n# TARGET & CARRY SHARE (football, each side's last 5 games read in full: each receiver's share of the team's targets in the games he played — with how often he catches them, yards a target, NFL targets a route and how often he runs one, and his share in the last two (college: targets from the play-by-play) — and each back's share of the carries; for receptions, receiving-yards, rushing and anytime-touchdown props; a player out tonight: the "without" line — the games he missed, else where his share goes)\n` + TC.join('\n'));
      } catch (e) { note('A reading section crashed', `TARGET & CARRY SHARE: ${errLine(e)}`); }
    }

    // ================= halves & lead swings, scoring bursts (basketball and football, 1.25) =================
    // From each side's last ~20 timelines (d.flow: this season and last — already read for GAME FLOW, no request of their own). Each section
    // in its own try. Only whole timelines count: from 0-0, never going down, and scoring after the half (a cut-off feed would read as a
    // scoreless 2nd half).
    if (!solo && (HOOPS.has(sport) || sport === 'nfl' || sport === 'ncaaf') && d.flow?.sums) {
      const FOOT = sport === 'nfl' || sport === 'ncaaf', P = REG_PERIODS[sport];
      const sum = arr => arr.reduce((x, y) => x + y, 0), sg = v => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(1) : '-');
      // the score [away, home] at the end of regulation period k of P: the period's own boundary when the timeline is cut by period, else
      // Real's 1/16 grid; at the end of regulation the start of the first overtime when there is one (cum[P] — as goalsOf), else tl[16]
      // (never fin, which has the overtime in it; nor tl[16] of a summary saved before 1.25's fix, whose grid ran through the overtime)
      const at = (sm, k) => { if (k <= 0) return [0, 0]; if (k >= P) return Array.isArray(sm.lab) && sm.lab.length > P && Array.isArray(sm.cum?.[P]) ? sm.cum[P] : sm.tl[16]; if (Number.isInteger(k) && Array.isArray(sm.cum) && Array.isArray(sm.lab) && sm.lab.length >= P && sm.cum[k]) return sm.cum[k]; return sm.tl[Math.round((16 * k) / P)]; };
      const rowsOf = tid => (d.flow.perTeam?.[tid] || []).map(id => d.flow.sums[id])
        .filter(sm => wholeTl(sm) && (sm.a === tid || sm.h === tid)) // (1.26: wholeTl — the same filter, shared with the league line and the SCORING MODEL's one-sided-game records)
        .sort((x, y) => new Date(y.t || 0) - new Date(x.t || 0)).slice(0, 20).map(sm => {
          const me = sm.h === tid ? 1 : 0, op = 1 - me, H = at(sm, P / 2), Q = at(sm, (3 * P) / 4), R = at(sm, P), F = sm.fin || R, m = x => x[me] - x[op];
          return { h1f: H[me], h1a: H[op], h2f: R[me] - H[me], h2a: R[op] - H[op], mH: m(H), mQ: m(Q), mR: m(R), m1: P === 4 ? m(at(sm, 1)) : null, us: F[me], them: F[op], late: !(sm.coarse && P === 2), // (men's college: a coarse timeline has nothing exact with 10 minutes left)
            q: FOOT ? [1, 2, 3, 4].map(k => [at(sm, k)[me] - at(sm, k - 1)[me], at(sm, k)[op] - at(sm, k - 1)[op]]) : null }; // (quarter by quarter: football only)
        }).filter(r => [r.h1f, r.h1a, r.h2f, r.h2a, r.mQ].every(Number.isFinite) && r.h1f + r.h1a + r.h2f + r.h2a > 0);

      // HALVES & LEAD SWINGS: 1st half against 2nd, leads at the half kept or given back, a big late lead, the 2nd half when behind
      try {
        const HS = [], BIG_H = 10, BIG_L = FOOT ? 14 : 15;
        const lateTxt = sport === 'ncaam' ? 'with 10 minutes left' : 'after the 3rd quarter', lastTxt = sport === 'ncaam' ? 'the last 10 minutes' : 'the 4th quarter';
        const tonightHalf = (() => { // tonight's score at the half (live, from the break on — Real still gives the 1st half's last period then, named "Half" / at 0:00: pastHalfway), from Real's period rows
          if (!d.live || !((+game.period || 0) > P / 2 || pastHalfway({ ...game, sport: game.sport || sport }))) return null;
          const per = (d.stats?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null && !/^[a-z]$/i.test(String(q.label ?? '').trim()));
          if (per.length < P / 2) return null;
          return per.slice(0, P / 2).reduce((acc, q) => [acc[0] + (+q.awayTeamScore || 0), acc[1] + (+q.homeTeamScore || 0)], [0, 0]);
        })();
        for (const tid of d.teamIds) {
          const rows = rowsOf(tid), n = rows.length; if (n < 4) continue;
          const W = rs => rs.filter(r => r.us > r.them).length, Lo = rs => rs.filter(r => r.us < r.them).length, A = (rs, f) => avg(rs.map(f));
          const H1 = sum(rows.map(r => r.h1f)), H2 = sum(rows.map(r => r.h2f)), won2 = rows.filter(r => r.h2f > r.h2a).length, lost2 = rows.filter(r => r.h2f < r.h2a).length;
          const out = [`${tk(tid)} (last ${n}${n < 8 ? ' — few games on file, read loosely' : ''}): 1st half ${f1(A(rows, r => r.h1f))}-${f1(A(rows, r => r.h1a))}, 2nd half ${f1(A(rows, r => r.h2f))}-${f1(A(rows, r => r.h2a))} (regulation) · ${pct(H1, H1 + H2)} of its points come in the 1st half · game total ${f1(A(rows, r => r.h1f + r.h1a))} in the 1st half, ${f1(A(rows, r => r.h2f + r.h2a))} in the 2nd (the 2nd half higher in ${rows.filter(r => r.h2f + r.h2a > r.h1f + r.h1a).length}/${n}) · won the 2nd half ${won2}, lost it ${lost2}${n - won2 - lost2 ? `, level ${n - won2 - lost2}` : ''}`];
          const up = rows.filter(r => r.mH >= BIG_H), dn = rows.filter(r => r.mH <= -BIG_H), shr = up.filter(r => r.mR < r.mH);
          out.push(`  at the half: up ${BIG_H}+ in ${up.length}${up.length ? ` → won ${W(up)}, the 2nd half went ${sg(A(up, r => r.mR - r.mH))} on average, the lead shrank in ${shr.length}/${up.length}${shr.length ? ` (by ${f1(A(shr, r => r.mH - r.mR))} when it did)` : ''}, given up entirely in ${Lo(up)}` : ''} · down ${BIG_H}+ in ${dn.length}${dn.length ? ` → won ${W(dn)}, the 2nd half went ${sg(A(dn, r => r.mR - r.mH))} on average, gained ground in ${dn.filter(r => r.mR > r.mH).length}/${dn.length}` : ''}`);
          const lr = rows.filter(r => r.late), ahead = lr.filter(r => r.mQ > 0), big = lr.filter(r => r.mQ >= BIG_L), behind = lr.filter(r => r.mQ < 0), bigT = lr.filter(r => r.mQ <= -BIG_L), q4 = r => r.mR - r.mQ;
          if (lr.length >= 4) out.push(`  ${lateTxt}: ahead in ${ahead.length}${ahead.length ? ` — ${lastTxt} went ${sg(A(ahead, q4))} on average, the lead shrank in ${ahead.filter(r => q4(r) < 0).length}/${ahead.length}` : ''}${big.length ? `; up ${BIG_L}+ in ${big.length} → ${lastTxt} ${sg(A(big, q4))}, shrank in ${big.filter(r => q4(r) < 0).length}/${big.length}, won ${W(big)}` : ''} · behind in ${behind.length}${behind.length ? ` — ${lastTxt} went ${sg(A(behind, q4))}` : ''}${bigT.length ? `; down ${BIG_L}+ in ${bigT.length} → ${lastTxt} ${sg(A(bigT, q4))}, won ${W(bigT)}` : ''}`);
          const tr = rows.filter(r => r.mH < 0), ld = rows.filter(r => r.mH > 0);
          if (tr.length && ld.length) out.push(`  the 2nd half by the score at the half: trailing (${tr.length}) it scored ${f1(A(tr, r => r.h2f))} and the 2nd half totalled ${f1(A(tr, r => r.h2f + r.h2a))} · leading (${ld.length}) ${f1(A(ld, r => r.h2f))} and ${f1(A(ld, r => r.h2f + r.h2a))}`);
          if (!FOOT) { // (1.26) where a rout is built: how much of a 15+ final margin it already had at the half (and after the 1st quarter)
            const rout = (rs, word, verb) => (rs.length >= 3 ? `in its ${word} by 15+ (${rs.length}) it ${verb} by ${f1(Math.abs(A(rs, r => r.mH)))} at the half — ${pct(sum(rs.map(r => r.mH)), sum(rs.map(r => r.mR)))} of the final margin${P === 4 && rs.every(r => Number.isFinite(r.m1)) ? ` (after the 1st quarter ${pct(sum(rs.map(r => r.m1)), sum(rs.map(r => r.mR)))})` : ''}` : null);
            const rw = [rout(rows.filter(r => r.mR >= 15), 'wins', 'led'), rout(rows.filter(r => r.mR <= -15), 'losses', 'trailed')].filter(Boolean);
            if (rw.length) out.push(`  ${rw.join(' · ')}`);
          }
          if (tonightHalf) {
            const hm = game.homeTeamId === tid ? tonightHalf[1] - tonightHalf[0] : tonightHalf[0] - tonightHalf[1], sim = rows.filter(r => Math.sign(r.mH) === Math.sign(hm) && Math.abs(r.mH - hm) <= 4);
            out.push(`  TONIGHT: ${hm > 0 ? `up ${hm}` : hm < 0 ? `down ${-hm}` : 'level'} at the half — in these ${n} games it stood within 4 of that at the half ${sim.length} time(s)${sim.length ? `: won ${W(sim)}, the 2nd half went ${sg(A(sim, r => r.mR - r.mH))} on average` : ''}`);
          }
          HS.push(out.join('\n'));
        }
        // (1.26) the league line (basketball): every game of the sport on file (60+), from the leader's side — what a 10+ lead at the half and
        // a 15+ lead after the 3rd did next, and how much of the final margin is already there at the half: the base rate when a side's own
        // games are few
        if (!FOOT) try {
          const pool = flowPool(sport, d.flow.sums).filter(wholeTl);
          if (pool.length >= 60) {
            const g = pool.map(sm => { const H = at(sm, P / 2), Q = at(sm, (3 * P) / 4), R = at(sm, P), F = sm.fin || R, m = x => x[1] - x[0]; return { mH: m(H), mQ: m(Q), mR: m(R), m1: P === 4 ? m(at(sm, 1)) : null, mF: m(F), late: !(sm.coarse && P === 2) }; })
              .filter(r => [r.mH, r.mQ, r.mR, r.mF].every(Number.isFinite));
            const sg1 = v => Math.sign(v), up = g.filter(r => Math.abs(r.mH) >= BIG_H), lq = g.filter(r => r.late && Math.abs(r.mQ) >= BIG_L);
            const ratio = (rs, k) => { const den = sum(rs.map(r => r.mR * r.mR)); return den > 0 ? sum(rs.map(r => r[k] * r.mR)) / den : NaN; }, big = g.filter(r => Math.abs(r.mR) >= 15);
            const parts = [];
            if (up.length) parts.push(`a ${BIG_H}+ lead at the half (${up.length}) → the 2nd half went ${sg(avg(up.map(r => sg1(r.mH) * r.mR - Math.abs(r.mH))))} for the leader on average; the leader won ${pct(up.filter(r => sg1(r.mH) * r.mF > 0).length, up.length)} and finished under 5 ahead (or lost) in ${pct(up.filter(r => sg1(r.mH) * r.mF < 5).length, up.length)}`);
            if (lq.length) parts.push(`a ${BIG_L}+ lead ${lateTxt} (${lq.length}) → ${lastTxt} ${sg(avg(lq.map(r => sg1(r.mQ) * (r.mR - r.mQ))))}, won ${pct(lq.filter(r => sg1(r.mQ) * r.mF > 0).length, lq.length)}`);
            parts.push(`the half-time margin is ${f2(ratio(g, 'mH'))} of the final margin on average${big.length >= 10 ? ` (${f2(avg(big.map(r => r.mH / r.mR)))} in games decided by 15+` : ''}${P === 4 && g.every(r => Number.isFinite(r.m1)) ? `${big.length >= 10 ? '; ' : ' ('}the 1st quarter alone ${f2(ratio(g, 'm1'))})` : big.length >= 10 ? ')' : ''}`);
            HS.push(`All ${sport.toUpperCase()} games on file (${g.length}): ${parts.join(' · ')}`);
          }
        } catch (e) { note('A reading section crashed', `HALVES & LEAD SWINGS (league line): ${errLine(e)}`); }
        if (HS.length) L.push(`\n# HALVES & LEAD SWINGS (each side's last ~20 games, this season and last: 1st half against 2nd, leads at the half kept or given back, ${lastTxt} with a big lead, the 2nd half when behind — for half and quarter lines, second-half totals and spreads, live reads at the break, and how much a big lead shrinks late${FOOT ? '' : '; in basketball also where a rout is built — how much of a 15+ margin is there at the half — and the league line from every game on file, the base rate when a side\'s own games are few'})\n` + HS.join('\n'));
      } catch (e) { note('A reading section crashed', `HALVES & LEAD SWINGS: ${errLine(e)}`); }

      // SCORING BURSTS (football): quarters of 14+ points for and against, two-score swings inside a quarter, scoreless quarters
      if (FOOT) try {
        const SB = [], QN = ['1st', '2nd', '3rd', '4th'];
        for (const tid of d.teamIds) {
          const rows = rowsOf(tid), n = rows.length; if (n < 4) continue;
          const qs = rows.flatMap(r => r.q.map((x, k) => ({ k, f: x[0], a: x[1], r })));
          const by = arr => QN.map((w, k) => `${w} ${arr.filter(x => x.k === k).length}`).join(', '), games = arr => new Set(arr.map(x => x.r)).size;
          const bf = qs.filter(x => x.f >= 14), ba = qs.filter(x => x.a >= 14), zero = qs.filter(x => x.f === 0), sw = qs.filter(x => x.f - x.a >= 14), swa = qs.filter(x => x.a - x.f >= 14);
          SB.push(`${tk(tid)} (last ${n}${n < 8 ? ' — few games on file' : ''}): scored 14+ in a quarter ${bf.length} time(s) in ${games(bf)}/${n} games (${by(bf)}) · allowed 14+ ${ba.length} time(s) in ${games(ba)}/${n} · a 14+ quarter either way in ${games([...bf, ...ba])}/${n} games · won a quarter by 14+ ${sw.length} time(s), lost one by 14+ ${swa.length} · scoreless in ${zero.length} of ${qs.length} quarters (${by(zero)})`);
        }
        if (SB.length) L.push(`\n# SCORING BURSTS (football: quarters of 14+ points for and against, two-score swings inside a quarter and scoreless quarters over each side's last ~20 games — for quarter and half totals, team totals, comebacks and live reads after a quick 14)\n` + SB.join('\n'));
      } catch (e) { note('A reading section crashed', `SCORING BURSTS: ${errLine(e)}`); }
    }

    // ================= hockey =================
    if (sport === 'nhl') {
      const HK = [], GR = [];
      for (const tid of d.teamIds) {
        const gs = G[tid].filter(g => v1(g.sm, 'sog') != null); if (gs.length < 2) continue;
        const n = gs.length, a = (map, lab) => avg(gs.map(g => v1(g[map], lab) || 0)), sf = a('sm', 'sog'), sa = a('so', 'sog'), bf = a('sm', 'blks'), ba = a('so', 'blks');
        HK.push(`${tk(tid)} (last ${n}): shots on goal ${f1(sf)} for, ${f1(sa)} against (${Math.round((100 * sf) / (sf + sa))}% of the shots) · attempts that got blocked ${f1(ba)} of its own, ${f1(bf)} of the opponents' (shot attempts incl. blocks: ${Math.round((100 * (sf + ba)) / (sf + ba + sa + bf))}%) · faceoffs ${f1(a('sm', 'fo%'))}% · power plays ${f1(a('sm', 'ppo'))} a game at ${f1(a('sm', 'pp%'))}%, short-handed ${f1(a('so', 'ppo'))} times a game, killing ${f1(100 - a('so', 'pp%'))}% · penalty minutes ${f1(a('sm', 'pim'))} (opponents ${f1(a('so', 'pim'))}) · hits ${f1(a('sm', 'hits'))} · giveaways ${f1(a('sm', 'gva'))}, takeaways ${f1(a('sm', 'tka'))} · goals per shot ${pct(avg(gs.map(g => g.us)), sf)} for, ${pct(avg(gs.map(g => g.them)), sa)} against`);
        // ---- who has been in net, and how rested
        const starts = G[tid].map(g => { const gl = (g.full.playerBoxScores || []).filter(b => b.teamId === tid && /^G$/i.test(b.position || b.player?.position || '')).map(b => ({ b, toi: toMin(statMap(b.statValues).toi) || +b.minutes || 0, sv: parseStat(statMap(b.statValues)['sv/s']) })).sort((x, y) => y.toi - x.toi)[0]; return gl ? { g, name: nameOf(gl.b.player), sv: gl.sv } : null; }).filter(Boolean);
        if (starts.length) { const dy = s => Math.round((when - s.g.at) / 864e5), who = {}; for (const s of starts) (who[s.name] ||= []).push(s);
          GR.push(`${tk(tid)} in net lately: ${starts.slice(0, 6).map(s => `${s.name} ${dy(s)}d ago${s.sv ? ` (${s.sv[0]}/${s.sv[1]})` : ''}`).join(', ')} · ${Object.entries(who).map(([nm, l]) => `${nm} started ${l.length}/${starts.length}, save rate ${pct(l.reduce((x, s) => x + (s.sv ? s.sv[0] : 0), 0), l.reduce((x, s) => x + (s.sv ? s.sv[1] : 0), 0))}`).join(' · ')}${dy(starts[0]) <= 1 ? ` — played ${dy(starts[0]) <= 0 ? 'today' : 'yesterday'} with ${starts[0].name} in net: on the second night of a back-to-back the other goalie usually starts (check LINEUP INFO and the chatter)` : ''}`); }
      }
      if (HK.length) L.push(`\n# SHOTS, FACEOFFS & DISCIPLINE (hockey: share of the shots and shot attempts, faceoffs, penalties taken and drawn, finishing — for shots-on-goal lines, saves, power-play points and totals)\n` + HK.join('\n'));
      if (GR.length) L.push(`\n# GOALIE REST (hockey: who has started and when — a tired or back-up goalie moves the total, the moneyline and both sides' saves lines)\n` + GR.join('\n'));
    }

    // ================= baseball =================
    if ((sport === 'mlb' || sport === 'ncaabb') && d.extra?.scorebook) {
      const BO = [];
      for (const tid of d.teamIds) {
        const slots = {}; let n = 0;
        for (const sb of Object.values(d.extra.scorebook)) for (const s2 of [sb?.a, sb?.h]) if (s2 && s2.team === tid && s2.lineup?.length) { n++; for (const [slot, , nm] of s2.lineup) if (slot >= 1 && slot <= 9 && nm) ((slots[slot] ||= {})[nm] = (slots[slot][nm] || 0) + 1); }
        if (n >= 2) BO.push(`${tk(tid)} batting order over the last ${n}: ${Object.entries(slots).map(([s2, m]) => { const [nm, c] = Object.entries(m).sort((x, y) => y[1] - x[1])[0]; return `${s2}. ${nm} ${c}/${n}`; }).join(', ')} — top-of-the-order hitters get about one more plate appearance than the bottom third: it matters for hits, total bases and runs`);
      }
      if (BO.length) L.push(`\n# BATTING ORDER (baseball: who usually hits where)\n` + BO.join('\n'));
    }

    // ================= tennis =================
    if (sport === 'tennis') {
      const ai = game.additionalInfo || {}, SU = [];
      if (ai.tournamentName || ai.groupSubLabel || ai.bestOf) SU.push(`${[ai.tournamentName, ai.tournamentLevel ? String(ai.tournamentLevel).replace(/_/g, ' ') : '', game.conference].filter(Boolean).join(' · ')} — surface ${ai.groupSubLabel || 'not given'} · best of ${ai.bestOf || '?'} · round ${ai.round || ai.roundDisplay || '?'}${ai.isQualifying ? ' (qualifying)' : ''}${ai.awaySeed || ai.homeSeed ? ` · seeds: ${tk(game.awayTeamId)} ${ai.awaySeed ?? 'unseeded'}, ${tk(game.homeTeamId)} ${ai.homeSeed ?? 'unseeded'}` : ''}${ai.resumedAt ? ' · a resumed match' : ''}`);
      const setsOf = (x, tid) => { const mine = x.homeTeamId === tid ? x.additionalInfo?.homeScoreInfo : x.additionalInfo?.awayScoreInfo, theirs = x.homeTeamId === tid ? x.additionalInfo?.awayScoreInfo : x.additionalInfo?.homeScoreInfo; return mine?.setScores && theirs?.setScores ? mine.setScores.map((s2, k) => ({ me: +s2.games || 0, op: +theirs.setScores[k]?.games || 0, tb: s2.tiebreak != null || theirs.setScores[k]?.tiebreak != null, won: !!s2.isWinner })) : null; };
      if (d.live) { const cur2 = d.teamIds.map(tid => { const s2 = setsOf(game, tid), inf = game.homeTeamId === tid ? ai.homeScoreInfo : ai.awayScoreInfo; return s2 ? `${tk(tid)} ${s2.map(x => x.me).join(' ')}${inf?.gameScore != null ? ` (${inf.gameScore})` : ''}${inf?.isServing ? ' serving' : ''}` : null; }).filter(Boolean); if (cur2.length) SU.push(`Right now: ${cur2.join(' | ')}`); }
      d.teamIds.forEach((tid, i) => {
        const ms = (d.teamData[i * 3 + 1]?.games || []).filter(x => x && isEnded(x) && x.id !== game.id).map(x => ({ x, sets: setsOf(x, tid) })).filter(m => m.sets && m.sets.length).sort((p, q) => new Date(q.x.dateTime) - new Date(p.x.dateTime)).slice(0, 15);
        if (ms.length < 2) return;
        const all = ms.flatMap(m => m.sets), won = m => m.sets.filter(s2 => s2.won).length > m.sets.length / 2, tbs = all.filter(s2 => s2.tb), dec = ms.filter(m => m.sets.length === (+m.x.additionalInfo?.bestOf || 3)), surf = ai.groupSubLabel ? ms.filter(m => m.x.additionalInfo?.groupSubLabel === ai.groupSubLabel) : [];
        SU.push(`${tk(tid)} — last ${ms.length} matches ${ms.filter(won).length}-${ms.filter(m => !won(m)).length} · sets ${all.filter(s2 => s2.won).length}-${all.filter(s2 => !s2.won).length} · games ${all.reduce((x, s2) => x + s2.me, 0)}-${all.reduce((x, s2) => x + s2.op, 0)} (${f1(avg(ms.map(m => m.sets.reduce((x, s2) => x + s2.me + s2.op, 0))))} games a match) · tiebreaks ${tbs.filter(s2 => s2.won).length}-${tbs.filter(s2 => !s2.won).length} · deciding sets ${dec.filter(won).length}-${dec.filter(m => !won(m)).length} · straight-set wins ${ms.filter(m => won(m) && m.sets.every(s2 => s2.won)).length}, straight-set losses ${ms.filter(m => !won(m) && m.sets.every(s2 => !s2.won)).length}${surf.length ? ` · on ${ai.groupSubLabel}: ${surf.filter(won).length}-${surf.filter(m => !won(m)).length}` : ''} · first sets ${ms.filter(m => m.sets[0].won).length}-${ms.filter(m => !m.sets[0].won).length}`
          + `\n  recent: ${ms.slice(0, 6).map(m => `${won(m) ? 'W' : 'L'} ${m.sets.map(s2 => `${s2.me}-${s2.op}${s2.tb ? '*' : ''}`).join(' ')}${m.x.additionalInfo?.groupSubLabel ? ` (${m.x.additionalInfo.groupSubLabel}${m.x.additionalInfo.roundDisplay ? ', ' + m.x.additionalInfo.roundDisplay : ''})` : ''}`).join(' | ')}  (* = tiebreak)`);
      });
      const prev = (d.stats?.gameTeamComparison?.previousMeetings || []).map(x => ({ x, s2: setsOf(x, game.awayTeamId) })).filter(m => m.s2);
      if (prev.length) SU.push(`Head to head, set by set (${tk(game.awayTeamId)} first): ${prev.slice(0, 8).map(m => `${m.x.day || ''} ${m.s2.map(s2 => `${s2.me}-${s2.op}${s2.tb ? '*' : ''}`).join(' ')}${m.x.additionalInfo?.groupSubLabel ? ` (${m.x.additionalInfo.groupSubLabel})` : ''}`).join(' | ')}`);
      if (SU.length) L.push(`\n# MATCH SET-UP, SETS & TIEBREAKS (tennis: surface, format and round; each player's sets, games, tiebreaks, deciding sets and record on this surface; meetings set by set — for the winner, set score, total games, a tiebreak in the match, first-set winner)\n` + SU.join('\n'));
    }

    // ---------- stakes and setting: kind of game (pre-season, regular season, play-offs), series state, rankings, how many of the games read were pre-season
    {
      const ST = [], g = game, kind = String(g.seasonType || '').toLowerCase();
      const bits = [];
      if (kind && kind !== 'regularseason') bits.push(kind === 'postseason' ? 'a play-off / post-season game — rotations shorten, starters play more, defence tightens' : kind === 'preseason' ? 'a PRE-SEASON game — starters play little, results and totals mean little' : kind);
      if (g.week != null && /nfl|ncaaf/.test(sport)) bits.push(`week ${g.week}`);
      if (g.seriesTotalGames && (g.seriesWins != null || g.seriesLosses != null)) {
        const w = +g.seriesWins || 0, l = +g.seriesLosses || 0, need = Math.ceil(g.seriesTotalGames / 2);
        bits.push(`series (best of ${g.seriesTotalGames}): ${g.seriesLeader ? `${g.seriesLeader} lead ${Math.max(w, l)}-${Math.min(w, l)}` : `level ${w}-${l}`}${Math.max(w, l) === need - 1 ? ` — ${g.seriesLeader || 'either side'} can close it out${Math.min(w, l) === need - 1 ? ' (a deciding game)' : `; the other side faces elimination`}` : ''}`);
      }
      if (g.awayTeamRank || g.homeTeamRank) bits.push(`rankings: ${tk(g.awayTeamId)} ${g.awayTeamRank ? '#' + g.awayTeamRank : 'unranked'}, ${tk(g.homeTeamId)} ${g.homeTeamRank ? '#' + g.homeTeamRank : 'unranked'}`);
      if (g.context && sport !== 'soccer') bits.push(String(g.context).replace(/\n/g, ' · '));
      if (g.channel) bits.push(`on ${g.channel}`);
      if (bits.length) ST.push(`This game: ${bits.join(' · ')}`);
      if (!solo) d.teamIds.forEach(tid => {
        const read = Object.keys(d.deep || {}).map(id => meta[id]).filter(x => x && (x.homeTeamId === tid || x.awayTeamId === tid)), pre = read.filter(x => /pre/i.test(x.seasonType || '')), post = read.filter(x => /post/i.test(x.seasonType || ''));
        if (pre.length || post.length) ST.push(`${tk(tid)}: of the ${read.length} recent games read in full, ${pre.length ? `${pre.length} were pre-season (weigh them lightly)` : ''}${pre.length && post.length ? ' and ' : ''}${post.length ? `${post.length} were play-off games` : ''}`);
      });
      if (ST.length) L.push(`\n# STAKES & SETTING (what kind of game this is — play-off series state, rankings, pre-season — and what kind of games the recent form came from)\n` + ST.join('\n'));
    }

    // ---------- minutes watch: each key player's recent minutes against his usual, a cap in sight, a return from time out, what blowouts do to him
    if (!solo && d.key?.length && d.feeds && (HOOPS.has(sport) || sport === 'soccer' || sport === 'nhl')) {
      const MW = [];
      d.key.forEach((p, i) => {
        // (1.26: the minutes from minLoad, shared with MINUTES BY GAME SCRIPT and MINUTES FROM HERE — the text as before)
        const ld = minLoad(d, i, { sport }), { log, P, ms, played, usual, l3, starts } = ld, mx = ld.mx10; if (log.length < 3 || ms.length < 3) return;
        let out = 0; while (out < log.length && !played(log[out])) out++;       // games missed right now (newest first)
        let since = 0, gap = 0;
        if (!out) { while (since < log.length && played(log[since])) since++; while (since + gap < log.length && !played(log[since + gap])) gap++; }
        const flags = [];
        if (out) flags.push(`has not played in his last ${out} game(s) on Real`);
        else if (gap >= 2 && since <= 3) flags.push(`back ${since} game(s) after missing ${gap}: ${ms.slice(0, since).map(v => Math.round(v)).join(', ')} min since — ${avg(ms.slice(0, since)) < usual * 0.85 ? 'still short of his usual, likely a minutes limit' : 'already back to his usual load'}`);
        if (!out && l3 < usual * 0.85 && !(gap >= 2 && since <= 3)) flags.push(`minutes down lately (${f1(l3)} over his last 3 against ${f1(usual)})`);
        if (!out && l3 > usual * 1.12) flags.push(`minutes up lately (${f1(l3)} over his last 3 against ${f1(usual)})`);
        if (ld.blowN >= 2 && ld.closeN >= 2 && Math.abs(ld.blow - ld.close) >= (HOOPS.has(sport) ? 3 : 8)) flags.push(`${f1(ld.blow)} min in one-sided games (${ld.blowN}) against ${f1(ld.close)} in close ones`);
        const st = HOOPS.has(sport) && starts && starts < P.length ? ` · started ${starts}/${P.length}` : '';
        if (flags.length || HOOPS.has(sport)) MW.push(`${nameOf(p)} (${tk(p.teamId)}): usual ${f1(usual)} min · last ${Math.min(5, ms.length)}: ${ms.slice(0, 5).map(v => Math.round(v)).join(', ')} · most in his last ${Math.min(10, ms.length)}: ${Math.round(mx)}${st}${flags.length ? ' — ' + flags.join('; ') : ''}`);
      });
      if (MW.length) L.push(`\n# MINUTES WATCH (each key player's recent minutes against his usual — a ceiling he has not gone past, a return from time out with a limit, what one-sided games do to his minutes. Every counting stat in player_projections scales with the minutes you give him, so set MIN from this first)\n` + MW.join('\n'));
    }

    // ---------- hockey: who Real named the stars of each side's recent games
    if (sport === 'nhl') {
      const TS = [];
      for (const tid of d.teamIds) {
        const cnt = {}; let n = 0;
        for (const g2 of G[tid]) { const st = g2.full?.metadata?.threeStars; if (!st?.length) continue; n++; for (const s2 of st) if (s2.teamId === tid) { const nm = `${s2.firstName || ''} ${s2.lastName || ''}`.trim(), e = (cnt[nm] ||= [0, 0]); e[0]++; if (s2.star === 1) e[1]++; } }
        const list = Object.entries(cnt).sort((p, q) => q[1][0] - p[1][0]).slice(0, 6).map(([nm, e]) => `${nm} ×${e[0]}${e[1] ? ` (first star ${e[1]})` : ''}`);
        if (list.length) TS.push(`${tk(tid)} (last ${n}): ${list.join(', ')}`);
      }
      if (TS.length) L.push(`\n# THREE STARS (hockey: who was named a star of each side's recent games — the players driving results right now)\n` + TS.join('\n'));
    }

    // ---------- Real's own badges on each side's recent games and on its key players (named through the tag dictionary)
    if (!solo && d.extra?.tags && Object.keys(d.extra.tags).length) {
      const TGS = d.extra.tags, BD = [];
      for (const tid of d.teamIds) {
        const team = {}, pl2 = {};
        for (const g2 of G[tid]) {
          for (const id of g2.me.performanceTags || []) if (TGS[id]) team[TGS[id][1]] = (team[TGS[id][1]] || 0) + 1;
          for (const b of (g2.full.playerBoxScores || []).filter(b => b.teamId === tid)) for (const id of b.performanceTags || []) if (TGS[id]) { const nm = nameOf(b.player); if (nm) ((pl2[nm] ||= {})[TGS[id][1]] = (pl2[nm][TGS[id][1]] || 0) + 1); }
        }
        const t1 = Object.entries(team).sort((p, q) => q[1] - p[1]).slice(0, 10).map(([k, v]) => `${k} ×${v}`).join(', ');
        const p1 = Object.entries(pl2).map(([nm, o]) => [nm, Object.entries(o).sort((p, q) => q[1] - p[1]).slice(0, 4)]).sort((p, q) => q[1].reduce((x, y) => x + y[1], 0) - p[1].reduce((x, y) => x + y[1], 0)).slice(0, 10).map(([nm, o]) => `${nm}: ${o.map(([k, v]) => `${k} ×${v}`).join(', ')}`).join(' | ');
        if (t1 || p1) BD.push(`${tk(tid)} (last ${G[tid].length}):${t1 ? ` team — ${t1}` : ''}${p1 ? `${t1 ? ' ·' : ''} players — ${p1}` : ''}`);
      }
      if (BD.length) L.push(`\n# REAL'S BADGES (the labels Real itself put on each side's recent performances and players — a quick read of who has been doing what)\n` + BD.join('\n'));
    }

    // ---------- who the key players are: age, size, stronger foot or hand, experience — when Real's player cards carry them
    if (d.key?.length) {
      const PF = [], card = id => (d.players?.players || []).find(q => q.id === id);
      for (const p0 of d.key) {
        const p = { ...(card(p0.id) || {}), ...p0, additionalInfo: p0.additionalInfo || card(p0.id)?.additionalInfo }, bits = [];
        for (const k of ['birthDate', 'height', 'weight', 'experience', 'debutYear']) if (p[k] == null) p[k] = card(p0.id)?.[k];
        if (p.birthDate) { const age = (when - new Date(p.birthDate)) / (365.25 * 864e5); if (age > 14 && age < 60) bits.push(`age ${Math.floor(age)}`); }
        if (+p.height > 36) bits.push(`${Math.floor(p.height / 12)}'${Math.round(p.height % 12)}"`);
        if (+p.weight > 60) bits.push(`${Math.round(p.weight)} lb`);
        const det = (p.additionalInfo?.details || []).filter(x => typeof x === 'string' && x).slice(0, 4);
        if (det.length) bits.push(det.join(', ')); else if (p.additionalInfo?.foot) bits.push(`${p.additionalInfo.foot}-footed`);
        if (p.experience != null && p.experience !== '') bits.push(`experience ${p.experience}`); else if (p.debutYear) bits.push(`debut ${p.debutYear}`);
        if (bits.length) PF.push(`${nameOf(p)} (${[solo ? '' : tk(p.teamId), p.position || ''].filter(Boolean).join(' ')}): ${bits.join(' · ')}`.replace(' ()', ''));
      }
      if (PF.length >= 2) L.push(`\n# PLAYER PROFILES (age, height and weight, stronger foot or hand, experience — from Real's player cards: age and miles on the legs for minutes and back-to-backs, size for rebounds, headers and the serve, the hand for left / right match-ups)\n` + PF.join('\n'));
    }
  }

  /** Readings from the deeper play-by-play (see pbpExtras / tennisSummary / tagNames): every one is built from Real's own plays. */
  function playReadings(d, L, { tk, sport, solo, game }) {
    const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), f2 = v => (Number.isFinite(v) ? v.toFixed(2) : '-'), f3 = v => (Number.isFinite(v) ? v.toFixed(3).replace(/^0\./, '.') : '-');
    const pc = (a, b) => (b > 0 ? `${Math.round((100 * (a || 0)) / b)}%` : '-'), sg = v => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(2) : '-');
    const pl = (n, w) => `${n || 0} ${w}${(n || 0) === 1 ? '' : 's'}`, tonight = t => t.replace(/ a (game|match)\b/g, '');
    const nameOf = p => (p ? p.displayName || [p.firstName, p.lastName].filter(Boolean).join(' ') || '' : '');
    const who = {};
    for (const p of d.players?.players || []) who[p.id] = nameOf(p);
    for (const full of [d.stats, ...Object.values(d.deep || {})]) for (const b of full?.playerBoxScores || []) if (b.player && !who[pidOf(b)]) who[pidOf(b)] = nameOf(b.player);
    for (const p of d.key || []) if (!who[p.id]) who[p.id] = nameOf(p);
    const TG = d.extra?.tags || {};
    const rowsOf = tid => Object.values(d.extra?.pbp || {}).filter(sm => sm && sm.x && (sm.a === tid || sm.h === tid)).map(sm => ({ sm, me: sm.a === tid ? 'a' : 'h', op: sm.a === tid ? 'h' : 'a' }));
    const addA = (acc, arr) => { (arr || []).forEach((v, i) => { acc[i] = (acc[i] || 0) + (+v || 0); }); return acc; };
    const addO = (acc, obj, fn) => { for (const [k, v] of Object.entries(obj || {})) acc[k] = fn(acc[k], v); return acc; };
    const sumArr = (rows, side, key) => rows.reduce((acc, r) => addA(acc, r.sm.x[r[side]]?.[key]), []);
    const sumMap = (rows, side, key, fn) => rows.reduce((acc, r) => addO(acc, r.sm.x[r[side]]?.[key], fn), {});
    const arrAdd = (x, y) => addA(x || [], y), numAdd = (x, y) => (x || 0) + (+y || 0);
    const nowP = pbpNowOf(d, game, sport); // (soccer, hockey: not when it is behind the score)

    // ================= football: down by down, drives, big plays =================
    if ((sport === 'nfl' || sport === 'ncaaf') && d.extra?.pbp) {
      const FL = [];
      const one = (rows, side, n, label) => {
        const dn = sumMap(rows, side, 'dn', arrAdd), t3 = sumMap(rows, side, 't3', arrAdd), d4 = sumArr(rows, side, 'd4'), dr = sumArr(rows, side, 'dr'), ex = sumArr(rows, side, 'ex'), ep = sumArr(rows, side, 'ep'), loc = sumMap(rows, side, 'loc', arrAdd), yac = sumArr(rows, side, 'yac'), rzp = sumArr(rows, side, 'rzp'), fg = sumArr(rows, side, 'fg'), pen = sumArr(rows, side, 'pen');
        if (!dn[1] && !dr[0]) return null;
        const out = [];
        const downs = [1, 2, 3, 4].filter(k => dn[k]?.[0]).map(k => `${['', '1st', '2nd', '3rd', '4th'][k]} down ${f1(dn[k][1] / dn[k][0])} yds a play, ${pc(dn[k][4], dn[k][0])} pass${dn[k][2] ? `, EPA ${sg(dn[k][3] / dn[k][2])}` : ''}${k >= 3 ? `, converted ${pc(dn[k][5], dn[k][0])} of ${dn[k][0]}` : k === 1 ? `, ${pc(dn[k][5], dn[k][0])} gain the full distance` : ''}`);
        if (downs.length) out.push(`  ${label} by down: ${downs.join(' · ')}`);
        const t3t = [['s', 'short (1–3)'], ['m', 'medium (4–7)'], ['l', 'long (8+)']].filter(([k]) => t3[k]?.[0]).map(([k, nm]) => `${nm} ${pc(t3[k][1], t3[k][0])} of ${t3[k][0]}`);
        if (t3t.length || d4.length) out.push(`  third down by distance: ${t3t.join(', ') || '-'}${d4.length ? ` · fourth down: went for it ${f1((d4[0] || 0) / n)} a game (made ${d4[1] || 0} of ${d4[0] || 0}), punted ${f1((d4[2] || 0) / n)}, kicked ${f1((d4[3] || 0) / n)}` : ''}`);
        if (dr[0]) out.push(`  drives: ${f1(dr[0] / n)} a game, ${f1(dr[1] / dr[0])} plays and ${f2(dr[2] / dr[0])} points each, scored on ${pc(dr[3], dr[0])}, three-and-out on ${pc(dr[4], dr[0])}, touchdown on ${pc(dr[5], dr[0])}${dr[9] ? `, average start ${Math.round(dr[8] / dr[9])} yards from the end zone` : ''} · red zone: ${f1(dr[6] / n)} trips a game, touchdown on ${pc(dr[7], dr[6])}${rzp[0] ? `, ${pc(rzp[1], rzp[0])} of red-zone plays are passes` : ''}`);
        if (ex.length) out.push(`  big plays: runs of 10+ ${f1(ex[0] / n)} a game (${pc(ex[0], ex[2])} of runs), pass plays of 20+ ${f1(ex[1] / n)} (${pc(ex[1], ex[3])} of pass plays)${ep[0] || ep[2] ? ` · EPA per pass play ${sg(ep[1] / ep[0])} (${pc(ep[4], ep[0])} successful), per run ${sg(ep[3] / ep[2])} (${pc(ep[5], ep[2])})` : ''}`);
        const lt = Object.entries(loc).sort((p, q) => q[1][0] - p[1][0]), ltN = lt.reduce((s2, [, v]) => s2 + v[0], 0);
        if (lt.length || yac[0] || fg[0] || pen[0]) out.push(`  ${lt.length ? `throws ${lt.map(([k, v]) => `${k} ${pc(v[0], ltN)} (caught ${pc(v[1], v[0])}, ${f1(v[2] / Math.max(1, v[0]))} yds a throw)`).join(', ')}` : ''}${yac[0] ? `${lt.length ? ' · ' : ''}yards after the catch ${f1(yac[1] / yac[0])} a catch (${pc(yac[1], yac[2])} of receiving yards)` : ''}${fg[0] ? ` · field goals ${fg[1]}/${fg[0]}${fg[2] ? `, from 50+ ${fg[3]}/${fg[2]}` : ''}` : ''}${pen[0] ? ` · penalties flagged in the feed ${f1(pen[0] / n)} a game` : ''}`.replace(/^ {2} · /, '  '));
        return out.join('\n');
      };
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid); if (rows.length < 2) continue;
        const off = one(rows, 'me', rows.length, 'offence'), def = one(rows, 'op', rows.length, 'DEFENCE allows');
        if (off || def) FL.push(`${tk(tid)} — last ${rows.length} games, every play:\n${[off, def].filter(Boolean).join('\n')}`);
      }
      if (nowP?.x) { const t = ['a', 'h'].map(s2 => { const o = one([{ sm: nowP, me: s2, op: s2 === 'a' ? 'h' : 'a' }], 'me', 1, 'offence'); return o ? `TONIGHT so far — ${tk(nowP[s2])}:\n${tonight(o)}` : null; }).filter(Boolean); if (t.length) FL.push(t.join('\n')); }
      if (FL.length) L.push(`\n# DOWN BY DOWN, DRIVES & BIG PLAYS (football, from every play of the recent games: yards and EPA by down, third down by distance, fourth-down decisions, points per drive, three-and-outs, starting field position, red-zone touchdown rate, explosive plays, where the throws go, yards after the catch, field-goal range — offence and what the defence allows. Use for the total and team totals (points per drive × drives), spreads, passing/rushing/receiving props, longest-play and kicking props)\n` + FL.join('\n'));

      // (1.26) RED-ZONE TOUCHES: who gets the carries and the targets inside the 20 and the 10, and the touchdowns there — each play's `ply`
      // counter (summaries made at football's summary version 1; collect() reads a game saved before 1.26 once more), 3 such games a side
      // at least; what each defence allows from the same games; live, tonight's. No request of its own.
      try {
        const RZ = [], pos = {}, Z = () => Array(12).fill(0);
        const sumPly = (list, side) => { const o = {}; for (const r of list) for (const [id, u] of Object.entries(r.sm.x[r[side]]?.ply || {})) { const a = (o[id] ||= Z()); (u || []).forEach((v, i) => { a[i] += +v || 0; }); } return o; };
        const tot = o => Object.values(o).reduce((a, u) => { u.forEach((v, i) => { a[i] += v; }); return a; }, Z());
        for (const p of d.players?.players || []) if (p.position) pos[p.id] = String(p.position).toUpperCase();
        for (const full of [d.stats, ...Object.values(d.deep || {})]) for (const b of full?.playerBoxScores || []) { const ps = b.position || b.player?.position; if (ps && !pos[pidOf(b)]) pos[pidOf(b)] = String(ps).toUpperCase(); }
        const outTonight = id => { const p = (d.players?.players || []).find(q => String(q.id) === String(id)); return p?.injuryStatus && /^out\b|doubtful|injured reserve|suspend/i.test(p.injuryStatus) ? ` [${p.injuryStatus} tonight]` : ''; };
        const nm = id => `${who[id] || `player ${id}`}${pos[id] ? ' ' + pos[id] : ''}`;
        for (const tid of d.teamIds) {
          const rows = rowsOf(tid).filter(r => pbpV(r.sm) >= 1), n = rows.length; if (n < 3) continue;
          const mine = sumPly(rows, 'me'), T = tot(mine), n20 = T[5] + T[6], n10 = T[8] + T[9], op = tot(sumPly(rows, 'op'));
          const list = Object.entries(mine).filter(([, u]) => u[5] + u[6] >= 2).sort((x, y) => y[1][5] + y[1][6] - (x[1][5] + x[1][6]) || y[1][8] + y[1][9] - (x[1][8] + x[1][9])).slice(0, 6);
          const ppl = list.map(([id, u]) => `${nm(id)}${outTonight(id)} ${u[6]} / ${u[5]} (${pc(u[5] + u[6], n20)}), inside the 10 ${u[9]} / ${u[8]}${u[8] + u[9] ? ` (${pc(u[8] + u[9], n10)})` : ''}${u[7] ? `, ${u[7]} TD inside the 20${u[11] > u[7] ? ` (+${u[11] - u[7]} from further out)` : ''}` : u[11] ? `, ${u[11]} TD from further out` : ''}`);
          RZ.push(`${tk(tid)} — last ${n} games, ${n20} touch${n20 === 1 ? '' : 'es'} inside the 20 (${f1(n20 / n)} a game), ${n10} inside the 10 (carries / targets): ${ppl.join(' · ') || 'nobody with 2 or more'}${n20 < 10 ? ' — thin: lean on the season touchdowns in KEY PLAYERS' : ''}`
            + `\n  defence: allows ${f1((op[5] + op[6]) / n)} touches a game inside its 20 (${f1((op[8] + op[9]) / n)} inside the 10), ${pl(op[7], 'touchdown')} there in ${n} games`);
        }
        if (nowP?.x && pbpV(nowP) >= 1) for (const s2 of ['a', 'h']) {
          const o = nowP.x[s2]?.ply || {}, T = tot(o), n20 = T[5] + T[6]; if (!n20) continue;
          const top = Object.entries(o).filter(([, u]) => u[5] + u[6] > 0).sort((x, y) => y[1][5] + y[1][6] - (x[1][5] + x[1][6])).slice(0, 4);
          RZ.push(`TONIGHT so far — ${tk(nowP[s2])}: ${n20} touch${n20 === 1 ? '' : 'es'} inside the 20, ${T[8] + T[9]} inside the 10 — ${top.map(([id, u]) => `${nm(id)} ${u[6]} / ${u[5]}${u[7] ? `, ${u[7]} TD` : ''}`).join(' · ')}`);
        }
        if (RZ.length) L.push(`\n# RED-ZONE TOUCHES (football, every play of the recent games: who gets the carries and the targets inside the 20 and inside the 10, and the touchdowns there — for anytime-touchdown and player-touchdown props and team touchdowns; a share of the touches inside the 10 is a share of the likeliest touchdowns. Scale by the team's red-zone trips and the opponent's red-zone defence in DOWN BY DOWN, DRIVES & BIG PLAYS; a player out tonight leaves his touches to the next man in TARGET & CARRY SHARE)\n` + RZ.join('\n'));
      } catch (e) { note('A play-by-play reading crashed', `RED-ZONE TOUCHES: ${errLine(e)}`); }
    }

    // ================= hockey: shot types, distance, zones, penalties =================
    if (sport === 'nhl' && d.extra?.pbp) {
      const HL = [];
      const shots = (rows, side, n) => {
        const sh = sumMap(rows, side, 'sh', arrAdd), ds = sumArr(rows, side, 'ds');
        const types = Object.entries(sh).sort((p, q) => q[1][0] - p[1][0]).slice(0, 7);
        if (!types.length) return '';
        return `${types.map(([k, v]) => `${k} ${f1(v[0] / n)} a game${v[1] ? ` (${pl(v[1], 'goal')}, ${pc(v[1], v[0])})` : ''}`).join(', ')}${ds[0] ? ` · average shot from ${Math.round(ds[1] / ds[0])} ft; ${pc(ds[2], ds[0])} from 20 ft or closer (scoring on ${pc(ds[3], ds[2])}), ${pc(ds[6], ds[0])} from the slot (${pc(ds[7], ds[6])}), ${pc(ds[4], ds[0])} from 40 ft or more (${pc(ds[5], ds[4])})` : ''}`;
      };
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid); if (rows.length < 2) continue;
        const n = rows.length, mine = shots(rows, 'me', n), theirs = shots(rows, 'op', n), fz = sumMap(rows, 'me', 'fz', numAdd), fzo = sumMap(rows, 'op', 'fz', numAdd), pn = sumMap(rows, 'me', 'pn', numAdd), pno = sumMap(rows, 'op', 'pn', numAdd), zn = sumMap(rows, 'me', 'zn', arrAdd);
        const pim = rows.reduce((s2, r) => s2 + (r.sm.x[r.me]?.pim || 0), 0), pimo = rows.reduce((s2, r) => s2 + (r.sm.x[r.op]?.pim || 0), 0);
        const pl = o => Object.entries(o).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, v]) => `${k.toLowerCase()} ${f1(v / n)}`).join(', ');
        const out = [];
        if (mine) out.push(`  shots on goal by type: ${mine}`);
        if (theirs) out.push(`  allows: ${theirs}`);
        const bits = [];
        if (Object.keys(fz).length) bits.push(`faceoff wins by zone: ${['offensive', 'neutral', 'defensive'].filter(k => fz[k] || fzo[k]).map(k => `${k} ${f1((fz[k] || 0) / n)} (opponents ${f1((fzo[k] || 0) / n)})`).join(', ')}`);
        if (Object.keys(pn).length) bits.push(`penalties taken a game: ${pl(pn)} — ${f1(pim / n)} minutes (opponents ${f1(pimo / n)}: ${pl(pno) || '-'})`);
        if (zn.Giveaway || zn.Takeaway || zn.Hit) bits.push(['Giveaway', 'Takeaway', 'Hit'].filter(k => zn[k]).map(k => `${k.toLowerCase()}s a game: offensive zone ${f1(zn[k][0] / n)}, neutral ${f1(zn[k][1] / n)}, own zone ${f1(zn[k][2] / n)}`).join(' · '));
        if (bits.length) out.push('  ' + bits.join(' · '));
        if (out.length) HL.push(`${tk(tid)} — last ${n} games, every play:\n${out.join('\n')}`);
      }
      if (nowP?.x) for (const s2 of ['a', 'h']) { const t = shots([{ sm: nowP, me: s2 }], 'me', 1); if (t) HL.push(`TONIGHT so far — ${tk(nowP[s2])}: ${tonight(t)}${nowP.x[s2].pim ? ` · ${nowP.x[s2].pim} penalty minutes` : ''}`); }
      if (HL.length) L.push(`\n# SHOT QUALITY, ZONES & PENALTIES (hockey, from every play of the recent games: what kind of shots each side takes and allows, from how far, how many from the slot and close in — tips and shots from in close score far more often than wristers from range — plus zone faceoffs, the penalties each side takes, and where pucks are given away. Use for the total and team totals, shots-on-goal and saves lines, power-play chances and goalie props)\n` + HL.join('\n'));
    }

    // ================= baseball: left / right splits, pitch mix, contact =================
    if ((sport === 'mlb' || sport === 'ncaabb') && d.extra?.pbp) {
      const BL = [];
      const slash = e => (e && e[0] ? `${f3(e[2] / Math.max(1, e[1]))} avg / ${f3(e[3] / Math.max(1, e[1]))} slg, strikeouts ${pc(e[5], e[0])}, walks ${pc(e[6], e[0])}, ${e[4]} HR in ${e[0]} PA` : null);
      const contact = c => (c && c[0] ? `average exit velocity ${f1(c[1] / c[0])} mph, ${pc(c[2], c[0])} hit 95+, expected average ${f3(c[3] / c[0])}${c.length > 5 ? `, grounders ${pc(c[4], c[0])} / line drives ${pc(c[5], c[0])} / fly balls ${pc(c[6], c[0])}` : `, grounders ${pc(c[4], c[0])}`} (${c[0]} balls in play)` : null);
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid).filter(r => r.sm.x[r.me]?.vh || r.sm.x[r.op]?.vh); if (rows.length < 2) continue;
        const n = rows.length, vh = sumMap(rows, 'me', 'vh', arrAdd), bs = sumMap(rows, 'me', 'bs', arrAdd), ct = sumArr(rows, 'me', 'ct'), risp = sumArr(rows, 'me', 'risp');
        const avh = sumMap(rows, 'op', 'bs', arrAdd), act = sumArr(rows, 'op', 'ct'), arisp = sumArr(rows, 'op', 'risp');
        const out = [`${tk(tid)} — last ${n} games, every plate appearance:`];
        out.push(`  bats against right-handed pitching: ${slash(vh.R) || 'none seen'} · against left-handed: ${slash(vh.L) || 'none seen'}`);
        out.push(`  its left-handed batters: ${slash(bs.L) || '-'} · right-handed: ${slash(bs.R) || '-'}${contact(ct) ? ` · contact: ${contact(ct)}` : ''}${risp[1] ? ` · with a runner on second or third ${f3(risp[2] / risp[1])} (${risp[1]} AB)` : ''}`);
        out.push(`  its pitchers allow — to left-handed batters: ${slash(avh.L) || '-'} · to right-handed: ${slash(avh.R) || '-'}${contact(act) ? ` · contact allowed: ${contact(act)}` : ''}${arisp[1] ? ` · with a runner on second or third ${f3(arisp[2] / arisp[1])} (${arisp[1]} AB)` : ''}`);
        // every pitcher this side has used: the first one each game is the starter
        const P = {};
        for (const r of rows) { const mineP = Object.entries(r.sm.pit || {}).filter(([, v]) => v.s === r.me), first = mineP.slice().sort((p, q) => p[1].o - q[1].o)[0]?.[0];
          for (const [id, v] of mineP) { const e = (P[id] ||= { g: 0, gs: 0, h: v.h, pa: 0, k: 0, bb: 0, hit: 0, hr: 0, n: 0, sw: 0, cs: 0, fps: [0, 0], mix: {}, ct: [], vs: { L: [], R: [] } }); e.g++; if (id === first) e.gs++; for (const k of ['pa', 'k', 'bb', 'hit', 'hr', 'n', 'sw', 'cs']) e[k] += v[k] || 0; addA(e.fps, v.fps); addA(e.ct, v.ct); addA(e.vs.L, v.vs?.L); addA(e.vs.R, v.vs?.R); for (const [t, m] of Object.entries(v.mix || {})) e.mix[t] = addA(e.mix[t] || [], m); } }
        const list = Object.entries(P).filter(([, e]) => e.pa >= 6).sort((p, q) => q[1].gs - p[1].gs || q[1].pa - p[1].pa).slice(0, 9);
        for (const [id, e] of list) {
          const mix = Object.entries(e.mix).sort((p, q) => q[1][0] - p[1][0]).slice(0, 6).map(([t, m]) => `${t} ${pc(m[0], e.n)}${m[2] ? ` ${f1(m[1] / m[2])} mph` : ''}${m[3] ? `, misses ${pc(m[3], m[0])}` : ''}`).join(' · ');
          out.push(`  ${who[id] || 'pitcher ' + id} (${e.h === 'L' ? 'left' : 'right'}-handed; ${e.gs ? `started ${e.gs}${e.g > e.gs ? `, ${e.g - e.gs} in relief` : ''}` : `${e.g} in relief`}): ${e.pa} batters, strikeouts ${pc(e.k, e.pa)}, walks ${pc(e.bb, e.pa)}, ${e.hr} HR · ${e.n} pitches, swings and misses ${pc(e.sw, e.n)}, called strikes ${pc(e.cs, e.n)}, first-pitch strikes ${pc(e.fps[1], e.fps[0])}${mix ? ` · mix: ${mix}` : ''}${e.ct[0] ? ` · contact allowed ${f1(e.ct[1] / e.ct[0])} mph, ${pc(e.ct[2], e.ct[0])} hard, grounders ${pc(e.ct[4], e.ct[0])}` : ''} · left-handed batters ${e.vs.L[0] ? `${e.vs.L[1]} hits, ${e.vs.L[2]} K in ${e.vs.L[0]}` : '-'}, right-handed ${e.vs.R[0] ? `${e.vs.R[1]} hits, ${e.vs.R[2]} K in ${e.vs.R[0]}` : '-'}`);
        }
        // tonight's key hitters against each hand
        const B = {};
        for (const r of rows) for (const [id, v] of Object.entries(r.sm.bat || {})) if (v.s === r.me) { const e = (B[id] ||= { L: [], R: [] }); addA(e.L, v.L); addA(e.R, v.R); }
        const hitters = (d.key || []).filter(p => p.teamId === tid && B[p.id]).map(p => { const e = B[p.id], one = (x, nm) => (x[0] ? `${nm} ${x[2]}-for-${x[1]}${x[4] ? `, ${x[4]} HR` : ''}, ${x[5]} K, ${x[6]} BB` : null); return `${who[p.id] || nameOf(p)}: ${[one(e.R, 'vs right-handers'), one(e.L, 'vs left-handers')].filter(Boolean).join(' · ')}`; });
        if (hitters.length) out.push(`  hitters against each hand (these ${n} games): ${hitters.join(' | ')}`);
        BL.push(out.join('\n'));
      }
      if (nowP?.pit) { const t = Object.entries(nowP.pit).sort((p, q) => q[1].pa - p[1].pa).slice(0, 6).map(([id, e]) => `${who[id] || 'pitcher ' + id} (${tk(nowP[e.s])}, ${e.h === 'L' ? 'left' : 'right'}-handed): ${pl(e.pa, 'batter')}, ${e.k} K, ${e.bb} BB, ${pl(e.hit, 'hit')}, ${pl(e.n, 'pitch').replace(/pitchs$/, 'pitches')}, misses ${pc(e.sw, e.n)}${Object.keys(e.mix).length ? ` · ${Object.entries(e.mix).sort((p, q) => q[1][0] - p[1][0]).slice(0, 4).map(([ty, m]) => `${ty} ${pc(m[0], e.n)}${m[2] ? ` ${f1(m[1] / m[2])} mph` : ''}`).join(', ')}` : ''}${e.ct[0] ? ` · contact allowed ${f1(e.ct[1] / e.ct[0])} mph` : ''}`); if (t.length) BL.push(`TONIGHT so far, pitch by pitch:\n  ${t.join('\n  ')}\n  (a starter whose fastball is down a mile or two from his usual, or whose swings-and-misses have dried up, is tiring)`); }
      if (BL.length) L.push(`\n# LEFT / RIGHT SPLITS, PITCH MIX & CONTACT (baseball, from every pitch of the recent games: how each side hits left- and right-handed pitching, how its pitchers do against batters from each side, every pitcher's hand, pitch mix, velocity, swings-and-misses and first-pitch strikes, contact quality for and against, hitting with runners in scoring position. Match tonight's starters' hands (PITCHING STAFF, LINEUP INFO) to these splits — for the moneyline, total, team totals, first-5-innings markets, strikeout props, hits / total bases / home-run props)\n` + BL.join('\n'));
    }

    // ================= soccer: every shot =================
    if (sport === 'soccer' && d.extra?.pbp) {
      const SL = [], Q = ["1-15'", "16-30'", "31-45'", "46-60'", "61-75'", "76-90'"];
      const one = (rows, side, n) => {
        const sh = sumArr(rows, side, 'sh'), bu = sumArr(rows, side, 'bu'), q = sumArr(rows, side, 'q'), qx = sumArr(rows, side, 'qx');
        if (!sh[0]) return '';
        const buN = (bu[0] || 0) + (bu[2] || 0) + (bu[4] || 0);
        return `${f1(sh[0] / n)} shots a match, ${f1(sh[1] / n)} on target${sh[3] ? `, xG ${f2(sh[4] / n)} (${f3(sh[4] / sh[3])} a shot), ${f1(sh[5] / n)} big chances (xG 0.3+)` : ''}, ${pc(sh[6], sh[0])} from 18 yards or closer, headers ${f1(sh[7] / n)}, goals from ${pc(sh[2], sh[0])} of shots${buN ? ` · build-up before the shot: 0–2 passes ${pc(bu[0], buN)} (${pl(bu[1], 'goal')}), 3–7 passes ${pc(bu[2], buN)} (${bu[3] || 0}), 8+ passes ${pc(bu[4], buN)} (${bu[5] || 0})` : ''}${q.length ? ` · shots by quarter-hour ${Q.map((nm, k) => `${nm} ${f1((q[k] || 0) / n)}${qx[k] ? ` (xG ${f2(qx[k] / n)})` : ''}`).join(', ')}` : ''}`;
      };
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid).filter(r => r.sm.x[r.me]?.sh || r.sm.x[r.op]?.sh); if (rows.length < 2) continue;
        const n = rows.length, mine = one(rows, 'me', n), theirs = one(rows, 'op', n), out = [];
        if (mine) out.push(`  takes: ${mine}`);
        if (theirs) out.push(`  allows: ${theirs}`);
        const cards = rows.flatMap(r => (r.sm.x[r.me]?.cd || [])), oc = rows.flatMap(r => (r.sm.x[r.op]?.cd || [])), firsts = rows.map(r => Math.min(...[...(r.sm.x[r.me]?.cd || []), ...(r.sm.x[r.op]?.cd || [])].map(c => c[0]))).filter(Number.isFinite);
        const subs = rows.flatMap(r => r.sm.x[r.me]?.sb || []), lp = rows.reduce((s2, r) => s2 + (r.sm.x[r.me]?.lp || 0), 0), lpo = rows.reduce((s2, r) => s2 + (r.sm.x[r.op]?.lp || 0), 0), vr = rows.reduce((s2, r) => s2 + (r.sm.x[r.me]?.var || 0) + (r.sm.x[r.op]?.var || 0), 0);
        const bits = [];
        if (cards.length || oc.length) bits.push(`cards: ${f1(cards.length / n)} a match (opponents ${f1(oc.length / n)}), ${pc(cards.filter(c => c[0] < 45).length, cards.length)} of its own before half-time, ${pc(cards.filter(c => c[0] >= 75).length, cards.length)} from the 75th minute${firsts.length ? `, first card of its matches around ${Math.round(firsts.reduce((x, y) => x + y, 0) / firsts.length)}'` : ''}, reds ${cards.filter(c => c[1] === 'R').length} for / ${oc.filter(c => c[1] === 'R').length} against`);
        const firstSub = rows.map(r => Math.min(...(r.sm.x[r.me]?.sb || []))).filter(Number.isFinite);
        if (firstSub.length) bits.push(`first change around ${Math.round(firstSub.reduce((x, y) => x + y, 0) / firstSub.length)}' (earliest ${Math.min(...firstSub)}'), ${f1(subs.filter(m => m <= 60).length / n)} made by the hour, ${f1(subs.length / n)} in all`);
        if (lp || lpo) bits.push(`long passing moves Real singles out: ${f1(lp / n)} a match (opponents ${f1(lpo / n)})`);
        if (vr) bits.push(`VAR checks ${f1(vr / n)} a match`);
        if (bits.length) out.push('  ' + bits.join(' · '));
        if (out.length) SL.push(`${tk(tid)} — last ${n} matches, every shot:\n${out.join('\n')}`);
      }
      if (nowP?.x) for (const s2 of ['a', 'h']) { const t = one([{ sm: nowP, me: s2 }], 'me', 1), X = nowP.x[s2]; if (t) SL.push(`TONIGHT so far — ${tk(nowP[s2])}: ${tonight(t)}${X.cd?.length ? ` · cards at ${X.cd.map(c => `${c[0]}'${c[1] === 'R' ? ' (RED)' : ''}`).join(', ')}` : ''}`); }
      if (SL.length) L.push(`\n# SHOTS IN DETAIL (soccer, from every shot of the recent matches: how good the chances are — xG a shot, big chances — where they come from, whether they follow quick breaks or long build-up, when in the match they come, for and against; plus when the cards and changes come. Use for goals totals and team totals, both teams to score, shots and shots-on-target props, cards markets, half markets; in a live read, tonight's shot quality tells you whether the score flatters either side)\n` + SL.join('\n'));
    }

    // ================= basketball: clutch, assists, shot range =================
    if (HOOPS.has(sport) && d.extra?.pbp) {
      const CL = [];
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid); if (rows.length < 2) continue;
        const n = rows.length, clR = rows.filter(r => r.sm.x[r.me]?.cl || r.sm.x[r.op]?.cl), cl = sumArr(clR, 'me', 'cl'), clo = sumArr(clR, 'op', 'cl'), as = sumArr(rows, 'me', 'as'), aso = sumArr(rows, 'op', 'as'), rg = sumArr(rows, 'me', 'rg'), rgo = sumArr(rows, 'op', 'rg');
        const range = (r, m) => (r.length ? `at the rim ${f1((r[0] || 0) / m)} tries (${pc(r[1], r[0])}), mid-range ${f1((r[2] || 0) / m)} (${pc(r[3], r[2])}), threes ${f1((r[4] || 0) / m)} (${pc(r[5], r[4])})` : '');
        const out = [];
        if (clR.length) out.push(`  clutch time (last 5 minutes or overtime, score within 5) in ${clR.length} of ${n} games: shot ${cl[1] || 0}/${cl[0] || 0} (${pc(cl[1], cl[0])}), threes ${cl[3] || 0}/${cl[2] || 0}, ${f1((cl[4] || 0) / clR.length)} trips to the line and ${f1((cl[5] || 0) / clR.length)} points a clutch game, ${f1((cl[6] || 0) / clR.length)} turnovers — opponents shot ${clo[1] || 0}/${clo[0] || 0} (${pc(clo[1], clo[0])}), ${f1((clo[5] || 0) / clR.length)} points`);
        else out.push(`  no clutch time (last 5 minutes within 5) in any of its last ${n} games`);
        const cp = {}; for (const r of rows) for (const [id, v] of Object.entries(r.sm.clp || {})) if ((d.key || []).some(p => p.id == id && p.teamId === tid)) cp[id] = addA(cp[id] || [], v);
        const cpl = Object.entries(cp).sort((p, q) => q[1][2] - p[1][2]).slice(0, 5).map(([id, v]) => `${who[id] || id} ${v[1]}/${v[0]}, ${v[2]} pts`);
        if (cpl.length) out.push(`  who takes the clutch shots: ${cpl.join(' · ')}`);
        if (as[0]) out.push(`  ${pc(as[1], as[0])} of its baskets come off a pass (opponents ${pc(aso[1], aso[0])}) · shots by range: ${range(rg, n)} — allows ${range(rgo, n)}`);
        CL.push(`${tk(tid)} — last ${n} games, every play:\n${out.join('\n')}`);
      }
      if (nowP?.x) for (const s2 of ['a', 'h']) { const X = nowP.x[s2] || {}; if (X.rg) CL.push(`TONIGHT so far — ${tk(nowP[s2])}: at the rim ${X.rg[1]}/${X.rg[0]}, mid-range ${X.rg[3]}/${X.rg[2]}, threes ${X.rg[5]}/${X.rg[4]}${X.as ? ` · ${pc(X.as[1], X.as[0])} of baskets off a pass` : ''}${X.cl ? ` · in clutch time ${X.cl[1]}/${X.cl[0]}, ${X.cl[5]} points` : ''}`); }
      if (CL.length) L.push(`\n# CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (basketball, from every play of the recent games: what each side does in the last five minutes of a close game and who takes those shots, how much of its scoring comes off the pass, how much at the rim, mid-range and from three — for and against. Use for close-game moneylines, late-game totals, assists props (assisted share), points props for the clutch shot-takers, and whether tonight's hot or cold shooting is sustainable)\n` + CL.join('\n'));
    }

    // ================= tennis: serve and return, point by point =================
    if (sport === 'tennis' && d.extra?.tennis) {
      const TL = [];
      const line = (S, R) => { const rg = R.sg, rgw = R.sg - R.held; return `first serve in ${pc(S.f1, S.sp)}, wins ${pc(S.f1w, S.f1)} of points behind it and ${pc(S.s2w, S.s2)} behind the second; ${f2(S.ace / Math.max(1, S.sg))} aces and ${f2(S.df / Math.max(1, S.sg))} double faults a service game; holds ${pc(S.held, S.sg)} (${pl(S.sg, 'service game')}); ${S.bpf ? `saves ${pc(S.bps, S.bpf)} of ${pl(S.bpf, 'break point')}` : 'has faced no break point'} · returning: wins ${pc(R.sp - R.spw, R.sp)} of return points, breaks in ${pc(rgw, rg)} of return games, ${R.bpf ? `converts ${pc(R.bpf - R.bps, R.bpf)} of ${pl(R.bpf, 'break point')}` : 'has had no break point'}`; };
      const zero = () => ({ sg: 0, held: 0, sp: 0, spw: 0, f1: 0, f1w: 0, s2: 0, s2w: 0, ace: 0, df: 0, bpf: 0, bps: 0 });
      for (const tid of d.teamIds) {
        const ms = Object.values(d.extra.tennis).filter(m => m && (m.a === tid || m.h === tid)); if (!ms.length) continue;
        const S = zero(), R = zero(); let tbW = 0, tbL = 0, sets = 0;
        for (const m of ms) { const me = m.a === tid ? 'away' : 'home', op = me === 'away' ? 'home' : 'away'; for (const k of Object.keys(S)) { S[k] += m.S[me][k] || 0; R[k] += m.S[op][k] || 0; } for (const st of m.sets || []) { sets++; if (st[3]) { const won = me === 'away' ? st[1] > st[2] : st[2] > st[1]; if (won) tbW++; else tbL++; } } }
        if (S.sp + R.sp < 20) continue;
        const listed = ms.reduce((n, m) => n + (+m.games || 0), 0), played = ms.reduce((n, m) => n + tnGames(m), 0), part = played > 0 && listed < played * 0.9;
        if (part) noteOnce('Tennis point-by-point is partial', `Real listed ${listed} of ${played} games over ${ms.length} matches — serve and return numbers come from the notable games only`);
        TL.push(`${tk(tid)} — last ${ms.length} matches point by point: ${line(S, R)}${sets ? ` · tiebreaks ${tbW}-${tbL} in ${sets} sets` : ''}${part ? `\n  NOTE: Real listed only ${listed} of the ${played} games of these matches point by point — the notable ones (breaks, tiebreaks, long games). Read these rates as a sample that leans to the tight moments, not as his full-match numbers; the hold and break rates above are not his real ones.` : ''}`);
      }
      const now = d.live ? d.extra.tennisNow : null;
      if (now) TL.push(`TONIGHT so far — ${tk(now.a)}: ${line(now.S.away, now.S.home)}\nTONIGHT so far — ${tk(now.h)}: ${line(now.S.home, now.S.away)}${now.sets?.length ? `\n  sets (${tk(now.a)}–${tk(now.h)}): ${now.sets.map(st => `${st[1]}-${st[2]}${st[3] ? ' (tiebreak)' : ''}${st[4] ? ` in ${st[4]}` : ''}`).join(', ')}` : ''}`);
      if (TL.length) L.push(`\n# SERVE & RETURN (tennis, from every point of each player's recent matches on Real: first serves in, points won behind the first and second serve, aces and double faults, service games held, break points saved and converted, return points won, tiebreaks. A big hold rate on both sides means tight sets, tiebreaks and overs on total games; a weak second serve against a strong returner means breaks. Use for the winner, set score, total games, tiebreak and ace / double-fault props; live, compare tonight's numbers with each player's usual)\n` + TL.join('\n'));
    }

    // ================= every sport: Real's own tags on the plays =================
    if (!solo && d.extra?.pbp && Object.keys(TG).length) {
      const skip = /^(firsthalf|secondhalf|firstperiod|secondperiod|thirdperiod|firstquarter|secondquarter|thirdquarter|fourthquarter|overtime|extratime|regulation|q[1-4]|h[12]|p[1-3]|top|bottom|inning\d*|home|away|play|tag)$/i, PT = [];
      for (const tid of d.teamIds) {
        const rows = rowsOf(tid).filter(r => r.sm.tg); if (rows.length < 2) continue;
        const n = rows.length, tot = side => rows.reduce((acc, r) => addO(acc, r.sm.tg[r[side]], arrAdd), {});
        const mine = tot('me'), theirs = tot('op');
        const fmt = (o, o2) => Object.entries(o).filter(([id, v]) => TG[id] && !skip.test(TG[id][0]) && v[0] >= Math.max(2, n * 0.4)).sort((p, q) => q[1][0] - p[1][0]).slice(0, 26).map(([id, v]) => `${TG[id][1]} ${f1(v[0] / n)}${v[1] ? ` (${pc(v[1], v[0])} scored)` : ''}${o2 ? ` [opp ${f1((o2[id]?.[0] || 0) / n)}]` : ''}`).join(' · ');
        const a = fmt(mine, theirs); if (a) PT.push(`${tk(tid)} per game over its last ${n} (Real's tag, how many of its plays carry it, how often those scored, and the opponents' count): ${a}`);
      }
      if (nowP?.tg) for (const s2 of ['a', 'h']) { const t = Object.entries(nowP.tg[s2] || {}).filter(([id]) => TG[id] && !skip.test(TG[id][0])).sort((p, q) => q[1][0] - p[1][0]).slice(0, 16).map(([id, v]) => `${TG[id][1]} ${v[0]}${v[1] ? ` (${v[1]} scored)` : ''}`).join(' · '); if (t) PT.push(`TONIGHT so far — ${tk(nowP[s2])}: ${t}`); }
      if (PT.length) L.push(`\n# REAL'S PLAY TAGS (how Real itself labels each side's plays — the kinds of shots, runs, passes, set pieces and situations — per game, with how often they scored and how many the opponents had. Small things live here: corner-kick shots, power-play goals, drives to the rim, pull-ups, screens, deep balls, bunts. Use them to check every projection that depends on HOW a side plays)\n` + PT.join('\n'));
    }
  }

  /* ================================================================== */
  /*  1.25 — soccer and hockey by the score: the readings the misses     */
  /*  kept asking for (xG gaps and comebacks, the trailing side's        */
  /*  pressure, penalty takers, keepers against expected, shot volume    */
  /*  by score state, the special-teams matchup, late goals and empty    */
  /*  nets). Built from what collect() already reads — each side's games */
  /*  minute by minute (flowSummary), read in full (/stats) and play by  */
  /*  play (pbpSummary with stateExtras) — and the league pools of games */
  /*  on file. No odds. Each section runs in its own try.                */
  /* ================================================================== */
  /** Every regulation goal of one game's minute-by-minute summary (flowSummary) as { m, s, p }, checked against the score: from
   *  Real's scoring events when they add up to it, else from the 1/16 timeline (coarse); null when neither does. */
  function goalsOf(sm, sport) {
    const P = sport === 'soccer' ? 2 : 3, REG = sport === 'soccer' ? 90 : 60, plen = REG / P;
    if (!sm || sm.none || !sm.fin) return null;
    const reg = sm.lab && sm.lab.length > P && sm.cum?.[P] ? sm.cum[P] : sm.fin; // (overtime / a shoot-out adds to the final, not to regulation)
    const at = e => { const p = e[2], q = e[4];
      if (sport === 'soccer' && e[0] != null) { const m = p >= 2 && e[0] < 45 ? 45 + e[0] : e[0]; return p === 1 ? Math.min(45, m) : Math.max(45, Math.min(90, m)); }
      return q != null ? (p - 1) * plen + Math.min(1, Math.max(0, q)) * plen : null; };
    const ev = (sm.ev || []).filter(e => e[2] >= 1 && e[2] <= P).map(e => ({ m: at(e), s: e[1], p: e[2] })).filter(e => e.m != null);
    const fits = (gs, r) => gs.filter(x => x.s === 'a').length === r[0] && gs.filter(x => x.s === 'h').length === r[1];
    if (fits(ev, reg)) return { reg, goals: ev.sort((x, y) => x.m - y.m) };
    if (!Array.isArray(sm.tl) || sm.tl.length !== 17) return null;
    const goals = [], r = sm.tl[16].map(Math.round);
    for (let k = 1; k <= 16; k++) for (const [j, s] of [[0, 'a'], [1, 'h']]) for (let q = Math.round(sm.tl[k - 1][j]); q < Math.round(sm.tl[k][j]); q++) goals.push({ m: ((k - 0.5) * REG) / 16, s, p: Math.min(P, Math.floor(((k - 0.5) * P) / 16) + 1) });
    return fits(goals, r) ? { reg: r, goals, coarse: true } : null;
  }
  /** The seven sections (soccer: XG & COMEBACKS, TRAILING-SIDE PRESSURE, PENALTIES & SET-PIECE TAKERS, KEEPERS VS EXPECTED; hockey:
   *  SHOT VOLUME & SCORE STATE, SPECIAL TEAMS MATCHUP, LATE GOALS & EMPTY NETS). pools.pbp — soccer's play-by-play summaries on file
   *  (pbpPool), pools.flow — hockey's minute-by-minute ones (flowPool). A section with too little to say says nothing. */
  function stateReadings(d, L, { tk, sport, solo, game, pools = {} }) {
    if (solo || (sport !== 'soccer' && sport !== 'nhl')) return;
    const soc = sport === 'soccer', REG = soc ? 90 : 60;
    const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), f2 = v => (Number.isFinite(v) ? v.toFixed(2) : '-'), sg = (v, k = 1) => (Number.isFinite(v) ? (v >= 0 ? '+' : '') + v.toFixed(k) : '-');
    const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), sum = a => a.reduce((x, y) => x + (+y || 0), 0);
    const pc = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-'), of = (a, b) => `${a} of ${b}${b ? ` (${Math.round((100 * a) / b)}%)` : ''}`;
    const nameOf = p => (p ? p.displayName || [p.firstName, p.lastName].filter(Boolean).join(' ') || '' : '');
    const who = {};
    for (const p of d.players?.players || []) who[p.id] = nameOf(p);
    for (const full of [d.stats, ...Object.values(d.deep || {})]) for (const b of full?.playerBoxScores || []) if (b.player && !who[pidOf(b)]) who[pidOf(b)] = nameOf(b.player);
    for (const p of d.key || []) if (!who[p.id]) who[p.id] = nameOf(p);
    const TG = d.extra?.tags || {}, tagIs = (ids, re) => (ids || []).some(t => re.test(TG[t]?.[0] || '') || re.test(TG[t]?.[1] || ''));
    // each listed game's date, sides and score — nothing else is taken from those rows (a season-feed row also carries Real's lines)
    const meta = {}, META_KEYS = ['dateTime', 'homeTeamId', 'awayTeamId', 'homeTeamScore', 'awayTeamScore'];
    for (const td of [...(d.teamData || []), ...(d.teamFeeds || [])]) for (const x of td?.games || []) if (x && x.id != null) { const m = (meta[x.id] ||= { id: x.id }); for (const k of META_KEYS) if (x[k] != null) m[k] = x[k]; }
    // each side's recent games read in full, newest first (as moreReadings' gamesOf) — the date, who was at home and the score only
    const deepOf = tid => Object.entries(d.deep || {}).map(([id, full]) => {
      const m = meta[id], tb = full?.gameBoxScore?.teamBoxScores || [], me = tb.find(t => t.teamId === tid), opp = tb.find(t => t.teamId != null && t.teamId !== tid);
      if (!m || !me || !opp || +id === game.id) return null;
      const home = m.homeTeamId === tid;
      return { id: +id, m, full, home, us: +(home ? m.homeTeamScore : m.awayTeamScore) || 0, them: +(home ? m.awayTeamScore : m.homeTeamScore) || 0, sm: statMap(me.statValues), so: statMap(opp.statValues), at: new Date(m.dateTime) };
    }).filter(Boolean).sort((a, b) => b.at - a.at);
    // each side's last games minute by minute (FLOW_GAMES, this season + last): its goals and the opponent's, in order
    const flowOf = tid => (d.flow?.perTeam?.[tid] || []).map(id => d.flow.sums?.[id]).filter(sm => sm && !sm.none && (sm.a === tid || sm.h === tid)).map(sm => {
      const gg = goalsOf(sm, sport); if (!gg) return null;
      const me = sm.h === tid ? 'h' : 'a', j = me === 'h' ? 1 : 0;
      return { sm, goals: gg.goals.map(x => ({ m: x.m, p: x.p, us: x.s === me })), us: gg.reg[j], them: gg.reg[1 - j], fin: [sm.fin[j], sm.fin[1 - j]], coarse: !!gg.coarse, me };
    }).filter(Boolean);
    const scoreAt = (r, m) => { let u = 0, t = 0; for (const x of r.goals) { if (x.m > m) break; if (x.us) u++; else t++; } return [u, t]; };
    // each side's last games play by play (PBP_GAMES), with the score-state numbers (stateExtras); a summary saved before 1.25 has none
    const pbpOf = tid => Object.values(d.extra?.pbp || {}).filter(sm => sm && sm.st && (sm.a === tid || sm.h === tid)).map(sm => ({ sm, me: sm.a === tid ? 'a' : 'h', op: sm.a === tid ? 'h' : 'a' }));
    // tonight's feed summary only while its regulation score is the game's own (pbpNowOf: a goal since it was read leaves its score
    // state behind LIVE NOW, so no TONIGHT line then)
    const nowRaw = pbpNowOf(d, game, sport), nowP = nowRaw?.st ? nowRaw : null;
    const STATES = ['behind by 2+', 'behind by 1', 'level', 'ahead by 1', 'ahead by 2+'];
    const stateOf = df => (df <= -2 ? 0 : df === -1 ? 1 : df === 0 ? 2 : df === 1 ? 3 : 4);
    const per = (n, mins, unit) => (mins >= (soc ? 30 : 20) ? (n * unit) / mins : NaN); // a rate per `unit` minutes, once there are enough minutes to say
    const stSum = (rows, side) => { const o = { m: [0, 0, 0, 0, 0], s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] }; for (const r of rows) { const X = r.sm.st[r[side]]; if (X) for (const k of Object.keys(o)) (X[k] || []).forEach((v, i) => { o[k][i] += +v || 0; }); } return o; };
    const mirror = i => 4 - i; // a side's own state is the mirror of the other's: its "behind by 1" minutes are the opponent's "ahead by 1"
    const crashed = (name, e) => note('A reading section crashed', `${name}: ${errLine(e)}`);

    if (soc) {
      // ---------------- XG & COMEBACKS
      try {
        const XC = [];
        for (const tid of d.teamIds) {
          const rows = flowOf(tid), parts = [];
          if (rows.length >= 5) {
            let tr = 0, again = 0, two = 0, lev = 0, won = 0, drew = 0, b60 = 0, b60s = 0, b60l = 0, a60 = 0, a60c = 0, a60w = 0;
            const b60g = [];
            for (const r of rows) {
              let u = 0, t = 0, fell = null;
              for (const x of r.goals) { if (x.us) u++; else t++; if (fell == null && u < t) fell = { u, t, m: x.m }; }
              if (fell) {
                tr++; const after = r.goals.filter(x => x.us && x.m >= fell.m).length; if (after) again++; if (after >= 2) two++;
                let uu = 0, tt = 0, lv = false; for (const x of r.goals) { if (x.us) uu++; else tt++; if (x.m >= fell.m && uu === tt) lv = true; } if (lv) lev++;
                if (r.us > r.them) won++; else if (r.us === r.them) drew++;
              }
              const [u60, t60] = scoreAt(r, 60), more = r.goals.filter(x => x.m > 60);
              if (u60 < t60) { b60++; const mine = more.filter(x => x.us).length; b60g.push(mine); if (mine) b60s++; if (r.us >= r.them) b60l++; }
              if (u60 > t60) { a60++; if (more.some(x => !x.us)) a60c++; if (r.us > r.them) a60w++; }
            }
            parts.push(`${tk(tid)} (last ${rows.length}, minute by minute${rows.some(r => r.coarse) ? '; a few from the score timeline only' : ''}): went behind in ${tr}${tr ? ` — scored again in ${of(again, tr)}, 2+ after going behind in ${of(two, tr)}, levelled in ${lev}, won ${won}, drew ${drew}` : ''}`
              + ` · behind at 60' in ${b60}${b60 ? ` — scored again in ${of(b60s, b60)} (${f1(avg(b60g))} goals a match after 60'), took a point or more in ${b60l}` : ''} · ahead at 60' in ${a60}${a60 ? ` — conceded again in ${of(a60c, a60)}, won ${a60w}` : ''}`);
          }
          // xG over the match (team box) in the games read in full: did out-creating the opponent bring the goals back?
          const gs = deepOf(tid).filter(x => firstNum(x.sm.xG) != null && firstNum(x.so.xG) != null);
          if (gs.length >= 3) {
            const xf = gs.map(x => firstNum(x.sm.xG)), xa = gs.map(x => firstNum(x.so.xG));
            const mins = list => (list || []).flatMap(y => (y.minutes || []).map(minOrd)).filter(v => v != null).sort((a, b) => a - b); // (in order: 45'+2 before 46')
            const behind = gs.map(x => {
              const sc = x.full?.metadata?.scorers?.goals, mine = mins(sc?.[x.home ? 'home' : 'away']), theirs = mins(sc?.[x.home ? 'away' : 'home']);
              if (mine.length + theirs.length !== x.us + x.them) return null; // (the scorers' minutes must add up to the score)
              const ev = [...mine.map(m => ({ m, us: 1 })), ...theirs.map(m => ({ m, us: 0 }))].sort((a, b) => a.m - b.m || b.us - a.us);
              let u = 0, t = 0, fell = null; for (const e of ev) { if (e.us) u++; else t++; if (fell == null && u < t) fell = e.m; }
              return fell == null ? { x, fell: null } : { x, fell, again: mine.filter(m => m >= fell).length };
            }).filter(Boolean);
            const tb = behind.filter(b => b.fell != null), up = tb.filter(b => firstNum(b.x.sm.xG) >= firstNum(b.x.so.xG)), dn = tb.filter(b => firstNum(b.x.sm.xG) < firstNum(b.x.so.xG));
            const res = list => `scored again in ${list.filter(b => b.again).length} (2+ in ${list.filter(b => b.again >= 2).length}), avoided defeat in ${list.filter(b => b.x.us >= b.x.them).length}`;
            parts.push(`  xG (last ${gs.length} read in full): ${f2(avg(xf))} a match for, ${f2(avg(xa))} against; out-created the opponent in ${gs.filter((x, i) => xf[i] > xa[i]).length}${tb.length ? ` · of the ${tb.length} it went behind in: ahead on xG over the match in ${up.length}${up.length ? ` — ${res(up)}` : ''}; behind on xG in ${dn.length}${dn.length ? ` — ${res(dn)}` : ''}` : ' · never went behind in these'}`);
          }
          if (parts.length) XC.push(parts.join('\n'));
        }
        // the xG gap at the checkpoints of every match on file played by play: a side behind with twice the leader's xG
        const gap = list => {
          const out = { big: [0, 0, 0], less: [0, 0, 0], n: 0 };
          for (const { sm, side } of list) {
            if (!sm?.sn?.length || !sm.rf) continue;
            for (const cls of ['big', 'less']) {
              for (const [m, a, h, xa, xh] of sm.sn) {
                if (m < 30 || m > 75) continue;
                const hit = (side ? [side] : ['a', 'h']).find(s => { const me = s === 'a' ? 0 : 1, sc = [a, h], xg = [xa, xh]; if (sc[me] >= sc[1 - me]) return false; const ratio = xg[me] / Math.max(0.05, xg[1 - me]); return cls === 'big' ? ratio >= 2 && xg[me] >= 0.5 : ratio < 1; });
                if (!hit) continue;
                const me = hit === 'a' ? 0 : 1, more = sm.rf[me] - (me ? h : a); // goals the side behind added after the checkpoint
                out[cls][0]++; if (more >= 1) out[cls][1]++; if (more >= 2) out[cls][2]++;
                break; // (one checkpoint per match per kind: the first)
              }
            }
            out.n++;
          }
          return out;
        };
        const gtxt = (g, lab) => (g.big[0] + g.less[0] >= 3 ? `${lab}: behind with 2x+ the leader's xG (0.5+) — scored again in ${of(g.big[1], g.big[0])}, 2+ more in ${g.big[2]} · behind and out-created — scored again in ${of(g.less[1], g.less[0])}, 2+ more in ${g.less[2]}` : null);
        const own = gtxt(gap(d.teamIds.flatMap(tid => pbpOf(tid).map(r => ({ sm: r.sm, side: r.me })))), `${d.teamIds.map(tk).join(' and ')}'s own last matches play by play (the first checkpoint at 30', 45', 60' or 75' with that side behind)`);
        const pool = gap((pools.pbp || []).map(sm => ({ sm })));
        const lg = pool.n >= 15 ? gtxt(pool, `All soccer matches on file played by play (${pool.n})`) : null;
        if (own) XC.push(own); if (lg) XC.push(lg);
        if (nowP?.sn) { const fx = nowP.cf || [0, 0], sc = nowP.rf || [0, 0], b = sc[0] < sc[1] ? 0 : 1; XC.push(`TONIGHT so far (${f1(nowP.tn)}'): ${tk(nowP.a)} ${sc[0]}-${sc[1]} ${tk(nowP.h)}, xG ${f2(fx[0])}-${f2(fx[1])}${sc[0] !== sc[1] ? ` — the side behind has ${f1(fx[b] / Math.max(0.05, fx[1 - b]))}x the leader's xG` : ''}`); }
        if (XC.length) L.push(`\n# XG & COMEBACKS (soccer: how each side answers going behind — scoring again, levelling, 2+ after falling behind, behind or ahead at 60' — and whether out-creating the leader on xG brings the goals back. For the draw, double chance, both teams to score, the trailing side's goals and, live, the next goal: a side behind with twice the leader's xG scores again far more often than one behind and out-created)\n` + XC.join('\n'));
      } catch (e) { crashed('XG & COMEBACKS', e); }

      // ---------------- TRAILING-SIDE PRESSURE
      try {
        const TP = [], fmt = (o, i) => { const s15 = per(o.s[i], o.m[i], 15); return Number.isFinite(s15) ? `${STATES[i]} ${f1(s15)} shots, ${f1(per(o.o[i], o.m[i], 15))} on target, xG ${f2(per(o.x[i], o.m[i], 15))}` : null; };
        for (const tid of d.teamIds) {
          const rows = pbpOf(tid); if (rows.length < 2) continue;
          const mine = stSum(rows, 'me'), theirs = stSum(rows, 'op');
          const opp = { m: theirs.m.slice().reverse(), s: theirs.s.slice().reverse(), o: theirs.o.slice().reverse(), x: theirs.x.slice().reverse() }; // the opponent's numbers by THIS side's state
          const fr = [0, 1, 2, 3, 4].map(i => fmt(mine, i)).filter(Boolean), ag = [0, 1, 2, 3, 4].map(i => fmt(opp, i)).filter(Boolean);
          if (!fr.length && !ag.length) continue;
          const beh = { s: mine.s[0] + mine.s[1], o: mine.o[0] + mine.o[1], m: mine.m[0] + mine.m[1] }, lift = per(beh.s, beh.m, 15) / per(mine.s[2], mine.m[2], 15), liftO = per(beh.o, beh.m, 15) / per(mine.o[2], mine.m[2], 15);
          const g90 = i => per(mine.g[i], mine.m[i], 90);
          TP.push(`${tk(tid)} (last ${rows.length}, every shot; ${STATES.map((s, i) => `${Math.round(mine.m[i])}' ${s}`).filter((x, i) => mine.m[i] >= 1).join(', ')}): per 15 minutes — ${fr.join(' · ') || '-'}`
            + `${Number.isFinite(lift) ? ` → behind, it shoots ${f2(lift)}x as often as when level${Number.isFinite(liftO) ? ` (on target ${f2(liftO)}x)` : ''}` : ''}${[1, 2, 3].some(i => Number.isFinite(g90(i))) ? ` · goals per 90: ${[1, 2, 3].filter(i => Number.isFinite(g90(i))).map(i => `${STATES[i]} ${f1(g90(i))}`).join(', ')}` : ''}`
            + `\n  what it allows, by its own score state: ${ag.join(' · ') || '-'}`);
        }
        const pool2 = (pools.pbp || []).filter(sm => sm?.st);
        if (pool2.length >= 10) { const o = stSum(pool2.flatMap(sm => [{ sm, me: 'a' }, { sm, me: 'h' }]), 'me'), t = [0, 1, 2, 3, 4].map(i => fmt(o, i)).filter(Boolean); if (t.length) TP.push(`All soccer matches on file play by play (${pool2.length}) — per 15 minutes: ${t.join(' · ')}`); }
        if (nowP) for (const s of ['a', 'h']) { const X = nowP.st[s], sc = nowP.rf || [0, 0], i = stateOf(s === 'a' ? sc[0] - sc[1] : sc[1] - sc[0]); if (X) TP.push(`TONIGHT — ${tk(nowP[s])} is ${STATES[i]} (${sc[s === 'a' ? 0 : 1]}-${sc[s === 'a' ? 1 : 0]}); in that state tonight: ${X.s[i]} shots, ${X.o[i]} on target, xG ${f2(X.x[i])} in ${Math.round(X.m[i])}'${X.m[i] >= 10 ? ` (${f1((X.s[i] * 15) / X.m[i])} shots per 15')` : ''}`); }
        if (TP.length) L.push(`\n# TRAILING-SIDE PRESSURE (soccer, from every shot: shots, shots on target and xG per 15 minutes by the score (real minutes: added time counted in the score state it was played in) — behind by 2+, behind by 1, level, ahead by 1, ahead by 2+ — for each side and what it allows; a side behind pushes, a side ahead sits deeper. For shots and shots-on-target lines and the trailing side's goals; live, project the rest of the match from the rate in tonight's score state, not the whole-match average)\n` + TP.join('\n'));
      } catch (e) { crashed('TRAILING-SIDE PRESSURE', e); }

      // ---------------- PENALTIES & SET-PIECE TAKERS
      try {
        const PK = [], SP_RE = { penalty: /penalt/i, 'free kick': /free ?kick/i, corner: /corner ?kick/i, header: /header|head/i }; // (corner KICK: Real also tags where a shot went in — #bottomcorner — on open-play goals)
        for (const tid of d.teamIds) {
          const rows = Object.values(d.extra?.pbp || {}).filter(sm => sm && (sm.a === tid || sm.h === tid) && (sm.pk || sm.gl));
          if (rows.length < 2) continue;
          const me = sm => (sm.a === tid ? 'a' : 'h'), takers = {}, against = { n: 0, g: 0 }, byScorer = {};
          let taken = 0, scored = 0;
          for (const sm of rows) {
            for (const [s, pid, gl] of sm.pk || []) { if (s === me(sm)) { taken++; scored += gl; const e = (takers[pid || 0] ||= [0, 0]); e[0]++; e[1] += gl; } else { against.n++; against.g += gl; } }
            for (const [, s, pid, tags] of sm.gl || []) {
              if (s !== me(sm) || !pid) continue;
              for (const [kind, re] of Object.entries(SP_RE)) if (tagIs(tags, re)) { const e = (byScorer[pid] ||= {}); e[kind] = (e[kind] || 0) + 1; }
            }
          }
          // Real's own play types per player that name a set piece (if its feed has them: corner / free-kick / penalty plays)
          const kinds = {}, mineP = new Set([...(d.players?.players || []), ...(d.key || [])].filter(p => p.teamId === tid).map(p => p.id));
          for (const sm of rows) for (const [pid, types] of Object.entries(sm.pl || {})) if (mineP.has(+pid)) for (const [ty, v] of Object.entries(types || {})) if (/corner|free ?kick|penalt|set ?piece/i.test(ty)) { const e = (kinds[ty] ||= {}); e[pid] = (e[pid] || 0) + (+v?.[0] || 0); }
          const name = pid => (+pid ? who[pid] || `player ${pid}` : 'unnamed');
          const tk1 = Object.entries(takers).sort((a, b) => b[1][0] - a[1][0]).map(([pid, e]) => `${name(pid)} ${e[0]} (scored ${e[1]})`).join(', ');
          const sp = Object.entries(byScorer).sort((a, b) => sum(Object.values(b[1])) - sum(Object.values(a[1]))).slice(0, 6).map(([pid, e]) => `${name(pid)} ${Object.entries(e).map(([k, v]) => `${k} ${v}`).join(', ')}`).join(' · ');
          const ty = Object.entries(kinds).map(([k, e]) => `${k}: ${Object.entries(e).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([pid, v]) => `${name(pid)} ${v}`).join(', ')}`).join(' · ');
          PK.push(`${tk(tid)} (last ${rows.length}, every play): penalties ${taken ? `taken ${taken}, scored ${scored} — by ${tk1}` : 'none taken'} · conceded ${against.n}${against.n ? ` (opponents scored ${against.g})` : ''}${sp ? `\n  goals from set pieces, penalties and headers (Real's tags) by scorer: ${sp}` : ''}${ty ? `\n  Real's own set-piece plays by player: ${ty}` : ''}`);
        }
        // season columns on the key players' feeds whose name says penalty (if Real lists any)
        const SEAS = [];
        (d.key || []).forEach((p, i) => { const st = d.feeds?.[i]?.statsInfo?.stats, list = (Array.isArray(st) ? st : Object.values(st || {}).flat()).filter(Boolean); const hit = list.filter(q => /^(pk|pen|pkg|pka|pkatt)\b|penalt/i.test(String(q.label || ''))).map(q => `${q.label} ${q.display ?? q.value}`); if (hit.length) SEAS.push(`${nameOf(p)} (${tk(p.teamId)}): ${hit.join(', ')}`); });
        if (SEAS.length) PK.push(`Season penalty numbers Real lists: ${SEAS.join(' · ')}`);
        if (PK.length) L.push(`\n# PENALTIES & SET-PIECE TAKERS (soccer, from every play of the recent matches: who takes each side's penalties and whether he scores, penalties won and conceded, and which players' goals come from set pieces, penalties and headers — for the penalty taker's anytime-scorer and shots props, the "a penalty" read, and who a set-piece goal is likeliest to come from)\n` + PK.join('\n'));
      } catch (e) { crashed('PENALTIES & SET-PIECE TAKERS', e); }

      // ---------------- KEEPERS VS EXPECTED
      try {
        // Real's box gives xGOTA 0 where a league has no xGOT (Liga MX: both keepers 'ga 2, save 1, xGOTA 0'); a goal or a save always carries xGOT above 0, so a 0 beside one is missing, not a number
        const noXgot = m => firstNum(m.xGOTA) === 0 && ((firstNum(m.ga) || 0) > 0 || (firstNum(m.save) || 0) > 0);
        const KP = [], isGK = b => { const m = statMap(b.statValues); return /^(G|GK|GKP|goalkeeper)$/i.test(String(b.position || b.player?.position || '')) || m.xGOTA != null || m.save != null; };
        for (const tid of d.teamIds) {
          const by = {}, games = deepOf(tid);
          for (const x of games) {
            const gk = (x.full.playerBoxScores || []).filter(b => b.teamId === tid && isGK(b)).map(b => ({ b, m: statMap(b.statValues) })).sort((p, q) => (toMin(q.m.min) || +q.b.minutes || 90) - (toMin(p.m.min) || +p.b.minutes || 90))[0];
            if (!gk) continue;
            const sv = firstNum(gk.m.save), ga = firstNum(gk.m.ga) ?? x.them, e = (by[pidOf(gk.b)] ||= { name: nameOf(gk.b.player) || who[pidOf(gk.b)] || 'keeper', n: 0, sv: 0, ga: 0, xg: 0, nx: 0, gaX: 0, ph: false, ms: [], last: [] });
            e.n++; e.sv += sv || 0; e.ga += ga || 0; e.ms.push([firstNum(gk.m.xGOTA), ga || 0]); if (firstNum(gk.m.xGOTA) === 0 && ((ga || 0) > 0 || (sv || 0) > 0)) e.ph = true;
          }
          // the xGOT sums once each keeper's matches are all in: one placeholder 0 (beside a goal or a save) says his league gives none, so
          // every 0 of his is one — a goalless, save-less match included (1.25 review: Liga MX's 0/0/0 match was read as "0.0 xGOT faced"
          // and set against the goals of every match)
          for (const e of Object.values(by)) for (const [xgot0, ga] of e.ms) {
            const xgot = xgot0 == null || (xgot0 === 0 && e.ph) ? null : xgot0;
            if (xgot != null) { e.xg += xgot; e.nx++; e.gaX += ga; }
            if (e.last.length < 5) e.last.push(xgot != null ? xgot - ga : null);
          }
          const list = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
          if (!list.length) continue;
          const lines = list.map(([pid, e], k) => {
            const faced = e.sv + e.ga, prev = e.xg - e.gaX, l5 = e.last.filter(v => v != null);
            // his whole season, from his own game log when he is one of the key players (a placeholder 0 anywhere in it: every 0 is one)
            const ki = (d.key || []).findIndex(p => p.id === +pid), log0 = ki >= 0 ? (d.feeds?.[ki]?.playerBoxScores || []).filter(b => b.played !== false && !b.didNotPlay).map(b => statMap(b.statValues)) : [];
            const ph = log0.some(noXgot), log = log0.filter(m => m.xGOTA != null && !(ph ? firstNum(m.xGOTA) === 0 : noXgot(m)));
            const sGa = sum(log.map(m => firstNum(m.ga))), sX = sum(log.map(m => firstNum(m.xGOTA))), sSv = sum(log.map(m => firstNum(m.save)));
            // goals prevented over the matches with xGOT only, with the goals of those same matches (never every match's against some's xGOT)
            const xc = e.nx ? `${e.nx < e.n ? ` · in the ${e.nx} with xGOT: ${e.gaX}` : ''} from ${f1(e.xg)} xGOT faced → ${sg(prev)} goals prevented (${sg(prev / e.nx, 2)} a match)` : '';
            return `${k ? '  ' : ''}${e.name} (${e.n} of the last ${games.length} read in full): conceded ${e.ga}${xc} · saved ${of(e.sv, faced)} on target · faces ${f1(faced / e.n)} on target a match`
              + `${l5.length >= 3 ? ` · last ${l5.length}: ${l5.map(v => sg(v)).join(', ')}` : ''}${log.length >= 5 ? ` · season (his game log, ${log.length} matches): conceded ${sGa} from ${f1(sX)} xGOT (${sg(sX - sGa)}), ${f1(sSv / log.length)} saves a match` : ''}${e.nx >= 3 && Math.abs(prev / e.nx) >= 0.3 ? ` — ${prev > 0 ? 'stopping far more than expected: that tends to fade' : 'conceding far more than expected: that tends to bounce back'}` : ''}`;
          });
          // tonight's keeper, once the eleven is posted (a G position, else the eleven's slot 1)
          const tb = (d.stats?.gameBoxScore?.teamBoxScores || []).find(t => t.teamId === tid), xi = Object.values(tb?.lineup || {}).filter(Boolean);
          const gkNow = xi.find(p => /^(G|GK)$/i.test(String(p.position || ''))) || (xi.length >= 10 ? tb.lineup['1'] || null : null);
          const known = gkNow && list.some(([pid]) => +pid === gkNow.id);
          KP.push(`${tk(tid)} — ${lines.join('\n')}${gkNow ? `\n  tonight's keeper (posted XI): ${nameOf(gkNow)}${known ? '' : ' — not one of the keepers above: little to go on'}` : ''}`);
        }
        if (KP.length) L.push(`\n# KEEPERS VS EXPECTED (soccer: each keeper's goals conceded against the xGOT — expected goals on target — of the shots he faced, i.e. goals prevented, his saves and save rate, and how many shots on target he faces a match. For saves props, goals against, clean sheets and the total; a keeper far above expected tends to come back toward it, one far below tends to recover)\n` + KP.join('\n'));
      } catch (e) { crashed('KEEPERS VS EXPECTED', e); }
      return;
    }

    // ================= hockey =================
    // ---------------- SHOT VOLUME & SCORE STATE
    try {
      const SV = [];
      for (const tid of d.teamIds) {
        const gs = deepOf(tid).filter(x => firstNum(x.sm.sog) != null && firstNum(x.so.sog) != null), parts = [];
        if (gs.length >= 3) {
          const sf = gs.map(x => firstNum(x.sm.sog)), sa = gs.map(x => firstNum(x.so.sog)), l3 = Math.min(3, gs.length);
          const os = gs.filter((x, i) => sa[i] - sf[i] >= 10), ow = gs.filter((x, i) => sf[i] - sa[i] >= 10), rec = l => `${l.filter(x => x.us > x.them).length}-${l.filter(x => x.us < x.them).length}`;
          const bl = gs.map(x => firstNum(x.sm.blks)).filter(v => v != null), blo = gs.map(x => firstNum(x.so.blks)).filter(v => v != null);
          const t3 = avg(sf.slice(0, l3)) - avg(sf), a3 = avg(sa.slice(0, l3)) - avg(sa);
          parts.push(`${tk(tid)} (last ${gs.length} read in full): shots on goal ${f1(avg(sf))} for, ${f1(avg(sa))} against (${pc(sum(sf), sum(sf) + sum(sa))} of the shots; for ranges ${Math.min(...sf)}–${Math.max(...sf)}, against ${Math.min(...sa)}–${Math.max(...sa)})`
            + ` · last ${l3}: ${f1(avg(sf.slice(0, l3)))}-${f1(avg(sa.slice(0, l3)))}${Math.abs(t3) >= 3 || Math.abs(a3) >= 3 ? ` (${Math.abs(t3) >= 3 ? `taking ${t3 > 0 ? 'more' : 'fewer'}` : ''}${Math.abs(t3) >= 3 && Math.abs(a3) >= 3 ? ', ' : ''}${Math.abs(a3) >= 3 ? `allowing ${a3 > 0 ? 'more' : 'fewer'}` : ''} lately)` : ''}`
            + ` · outshot by 10+ in ${os.length}${os.length ? ` (went ${rec(os)}, scored ${f1(avg(os.map(x => x.us)))} a game)` : ''} · outshot the opponent by 10+ in ${ow.length}${ow.length ? ` (went ${rec(ow)})` : ''}`
            + `${bl.length >= 3 ? ` · blocked ${f1(avg(bl))} of the opponents' attempts a game (${Math.min(...bl)}–${Math.max(...bl)})${blo.length ? `, had ${f1(avg(blo))} of its own blocked` : ''}` : ''}`);
        }
        const rows = pbpOf(tid);
        if (rows.length >= 2) {
          const mine = stSum(rows, 'me'), theirs = stSum(rows, 'op');
          const lines = [0, 1, 2, 3, 4].map(i => { const f = per(mine.s[i], mine.m[i], 60), a = per(theirs.s[mirror(i)], mine.m[i], 60); return Number.isFinite(f) ? `${STATES[i]} ${f1(f)} for / ${f1(a)} against (${pc(f, f + a)})` : null; }).filter(Boolean);
          const g60 = [1, 2, 3].map(i => [i, per(mine.g[i], mine.m[i], 60)]).filter(([, v]) => Number.isFinite(v));
          if (lines.length) parts.push(`  by the score (last ${rows.length}, every shot; ${STATES.map((s, i) => `${Math.round(mine.m[i])}' ${s}`).filter((x, i) => mine.m[i] >= 1).join(', ')}): shots on goal per 60 — ${lines.join(' · ')}${g60.length ? ` · goals per 60: ${g60.map(([i, v]) => `${STATES[i]} ${f1(v)}`).join(', ')}` : ''}`);
        }
        if (parts.length) SV.push(parts.join('\n'));
      }
      if (nowP) { const sc = nowP.rf || [0, 0], sh = nowP.cf || [0, 0]; SV.push(`TONIGHT so far (${f1(nowP.tn)}'): ${tk(nowP.a)} ${sc[0]}-${sc[1]} ${tk(nowP.h)}, shots on goal ${sh[0]}-${sh[1]}${['a', 'h'].map(s => { const X = nowP.st[s], i = stateOf(s === 'a' ? sc[0] - sc[1] : sc[1] - sc[0]); return X && X.m[i] >= 5 ? ` · ${tk(nowP[s])} ${STATES[i]}: ${X.s[i]} shots on goal in ${Math.round(X.m[i])}' (${f1((X.s[i] * 60) / X.m[i])} per 60)` : ''; }).join('')}`); }
      if (SV.length) L.push(`\n# SHOT VOLUME & SCORE STATE (hockey: shots on goal for and against, the recent trend, games outshot by 10+ and how they went, blocked shots, and — from every shot — shots per 60 minutes by the score: a side behind pushes, a side ahead sits back. For shots-on-goal and saves lines, blocked shots, team totals; live, the rest of the game at tonight's score state)\n` + SV.join('\n'));
    } catch (e) { crashed('SHOT VOLUME & SCORE STATE', e); }

    // ---------------- SPECIAL TEAMS MATCHUP
    try {
      const ST = [], pp = {};
      const pctOf = v => { const x = firstNum(v); return x == null ? null : x <= 1 ? x * 100 : x; }; // (a pp% at or below 1 is a fraction)
      const season = (i, re) => {
        const st = d.teamFeeds?.[i]?.statsInfo?.stats, list = (Array.isArray(st) ? st : Object.values(st || {}).flat()).filter(Boolean), q = list.find(x => re.test(String(x.label || '')));
        if (q) return `${q.label} ${q.display ?? q.value}${q.rank ? ` (#${q.rank})` : ''}`;
        const cs = d.compare, c = (cs?.comparisonStats || []).find(x => re.test(String(x.displayLabel || x.label || ''))); if (!c) return null;
        const v = ((i ? cs.secondTeamCompareStats : cs.firstTeamCompareStats) || []).find(x => x.stat === c.stat);
        return v ? `${c.displayLabel || c.label} ${v.value}${v.rank ? ` (#${v.rank})` : ''}` : null;
      };
      d.teamIds.forEach((tid, i) => {
        const gs = deepOf(tid).filter(x => firstNum(x.sm.ppo) != null && firstNum(x.so.ppo) != null);
        if (gs.length < 3) return;
        const ppg = x => Math.round(((pctOf(x.sm['pp%']) || 0) * (firstNum(x.sm.ppo) || 0)) / 100), oppg = x => Math.round(((pctOf(x.so['pp%']) || 0) * (firstNum(x.so.ppo) || 0)) / 100); // power-play goals = pp% × chances
        const t = l => ({ n: l.length, g: sum(l.map(ppg)), o: sum(l.map(x => firstNum(x.sm.ppo))), ag: sum(l.map(oppg)), ao: sum(l.map(x => firstNum(x.so.ppo))) });
        const all = t(gs), l5 = t(gs.slice(0, 5)), pr = t(gs.slice(5));
        pp[tid] = all;
        const sPP = season(i, /^pp%$|power ?play ?%|power ?play pct/i), sPK = season(i, /^pk%$|penalty ?kill/i);
        ST.push(`${tk(tid)} power play (last ${all.n}): ${all.g} goals on ${all.o} chances (${pc(all.g, all.o)}), ${f1(all.o / all.n)} chances and ${f2(all.g / all.n)} power-play goals a game, scored on the power play in ${gs.filter(x => ppg(x) > 0).length} of ${all.n}${pr.n >= 3 ? ` · last 5 ${l5.g}/${l5.o} (${pc(l5.g, l5.o)}) against ${pr.g}/${pr.o} (${pc(pr.g, pr.o)}) before` : ''}${sPP ? ` · season: ${sPP}` : ''}`
          + `\n  ${tk(tid)} penalty kill (last ${all.n}): killed ${all.ao - all.ag} of ${all.ao} (${pc(all.ao - all.ag, all.ao)}), short-handed ${f1(all.ao / all.n)} times a game${pr.n >= 3 ? ` · last 5 ${pc(l5.ao - l5.ag, l5.ao)}, before ${pc(pr.ao - pr.ag, pr.ao)}` : ''}${sPK ? ` · season: ${sPK}` : ''}`);
      });
      // tonight's power play against the other side's kill
      const [A, H] = d.teamIds;
      if (pp[A] && pp[H]) for (const [me, op] of [[A, H], [H, A]]) {
        const P = pp[me], O = pp[op], ch = (P.o / P.n + O.ao / O.n) / 2, ownR = P.o ? P.g / P.o : 0.2, oppR = O.ao ? O.ag / O.ao : 0.2;
        const LG = 0.2, w = n => n / (n + 40), r = (w(P.o) * ownR + (1 - w(P.o)) * LG + w(O.ao) * oppR + (1 - w(O.ao)) * LG) / 2, xg = ch * r; // each rate pulled toward the league's ~20% by how many chances it rests on
        ST.push(`Tonight — ${tk(me)}'s power play against ${tk(op)}'s kill: about ${f1(ch)} chances (${tk(me)} draws ${f1(P.o / P.n)} a game, ${tk(op)} is short-handed ${f1(O.ao / O.n)}) at ~${Math.round(r * 100)}% (${tk(me)} converts ${Math.round(ownR * 100)}%, ${tk(op)} allows ${Math.round(oppR * 100)}%; both pulled toward the league's ~20% by sample) → ~${f2(xg)} power-play goals, at least one in ~${Math.round(100 * (1 - Math.exp(-xg)))}%`);
      }
      // short-handed goals from Real's tags (play by play)
      for (const tid of d.teamIds) { const rows = Object.values(d.extra?.pbp || {}).filter(sm => sm?.gl && (sm.a === tid || sm.h === tid)); if (rows.length < 2) continue; let f = 0, a = 0; for (const sm of rows) for (const [, s, , tags] of sm.gl) if (tagIs(tags, /short.?hand/i)) { if (s === (sm.a === tid ? 'a' : 'h')) f++; else a++; } if (f || a) ST.push(`${tk(tid)} short-handed goals (last ${rows.length} play by play, Real's tags): scored ${f}, allowed ${a}`); }
      if (ST.length) L.push(`\n# SPECIAL TEAMS MATCHUP (hockey: each side's power play and penalty kill — recent, the last 5 against the games before, and the season where Real lists it — and tonight's power play against the other side's kill: expected chances and power-play goals. For team totals, power-play points props and the "power-play goal" read)\n` + ST.join('\n'));
    } catch (e) { crashed('SPECIAL TEAMS MATCHUP', e); }

    // ---------------- LATE GOALS & EMPTY NETS
    try {
      const LT = [];
      // only timelines Real gave minute by minute: one built from period scores (periodSummary, sm.coarse — Real had no momentum feed for
      // that game) spreads each period's goals evenly, so a lone 3rd-period goal always "came" at 50.6' — never in the last 5 minutes, and
      // its "ahead by one with 5 minutes left" states are made up (1.25 review). Left out of every count here: each side's, RIGHT NOW's and
      // the league's. (A real feed whose events don't add up still reads its own 1/16 timeline: those minutes are Real's, to ±2.)
      const minRows = tid => flowOf(tid).filter(r => !r.sm.coarse);
      const lateOf = rows => {
        const o = { n: rows.length, p3: [0, 0], l10: [0, 0], l5: [0, 0], w1: 0, w1g: 0, b1: 0, b1t: 0, a1: 0, a1add: 0, a1tie: 0, ot: 0, otw: 0, after40: [] };
        for (const r of rows) {
          for (const x of r.goals) { if (x.p === 3) o.p3[x.us ? 0 : 1]++; if (x.m > 50) o.l10[x.us ? 0 : 1]++; if (x.m > 55) o.l5[x.us ? 0 : 1]++; }
          const [u, t] = scoreAt(r, 55), more = r.goals.filter(x => x.m > 55);
          if (Math.abs(u - t) <= 1) { o.w1++; if (more.length) o.w1g++; }
          if (u - t === -1) { o.b1++; if (more.filter(x => x.us).length >= 1 && r.us >= r.them) o.b1t++; }
          if (u - t === 1) { o.a1++; if (more.some(x => x.us)) o.a1add++; if (more.some(x => !x.us) && r.us <= r.them) o.a1tie++; }
          if (r.us === r.them) { o.ot++; if (r.fin[0] > r.fin[1]) o.otw++; }
          o.after40.push(r.goals.filter(x => x.m > 40).length);
        }
        return o;
      };
      for (const tid of d.teamIds) {
        const rows = minRows(tid); if (rows.length < 5) continue;
        const o = lateOf(rows), a40 = o.after40;
        LT.push(`${tk(tid)} (last ${o.n}, minute by minute): 3rd periods ${f2(o.p3[0] / o.n)}-${f2(o.p3[1] / o.n)} a game · last 10 minutes of regulation ${o.l10[0]}-${o.l10[1]} in all, last 5 ${o.l5[0]}-${o.l5[1]} · goals still to come after two periods (both teams): ${f1(avg(a40))} a game — none in ${a40.filter(v => v === 0).length}, 2+ in ${a40.filter(v => v >= 2).length} · level after 60' in ${o.ot}${o.ot ? ` (won ${o.otw} in overtime / the shoot-out)` : ''}`
          + `\n  with 5 minutes left: within a goal in ${o.w1} — another goal came in ${of(o.w1g, o.w1)}${o.b1 ? ` · behind by one in ${o.b1}: tied it (or better) in ${o.b1t}` : ''}${o.a1 ? ` · ahead by one in ${o.a1}: added one in ${o.a1add} (with the other goalie pulled, usually an empty net), let in the tying goal in ${o.a1tie}` : ''}`);
      }
      // the league's base rate (every NHL game on file minute by minute), each game seen from the side ahead by one with 5 minutes left (else the home side)
      const all = (pools.flow || []).filter(sm => sm && !sm.coarse).map(sm => {
        const gg = goalsOf(sm, sport); if (!gg) return null;
        const a55 = gg.goals.filter(x => x.m <= 55 && x.s === 'a').length, h55 = gg.goals.filter(x => x.m <= 55 && x.s === 'h').length, me = a55 - h55 === 1 ? 'a' : 'h', j = me === 'h' ? 1 : 0;
        return { goals: gg.goals.map(x => ({ m: x.m, p: x.p, us: x.s === me })), us: gg.reg[j], them: gg.reg[1 - j], fin: [sm.fin[j], sm.fin[1 - j]], me };
      }).filter(Boolean);
      if (all.length >= 15) { const o = lateOf(all); LT.push(`All NHL games on file (${o.n}): within a goal with 5 minutes left in ${o.w1} — another goal came in ${pc(o.w1g, o.w1)}; the side ahead by one added one in ${pc(o.a1add, o.a1)}, let in the tying goal in ${pc(o.a1tie, o.a1)} · goals still to come after two periods ${f1(avg(o.after40))} a game`); }
      // empty-net goals (Real's tags on the goals of the games read play by play)
      for (const tid of d.teamIds) { const rows = Object.values(d.extra?.pbp || {}).filter(sm => sm?.gl && (sm.a === tid || sm.h === tid)); if (rows.length < 2) continue; let f = 0, a = 0; for (const sm of rows) for (const [, s, , tags] of sm.gl) if (tagIs(tags, /empty.?net/i)) { if (s === (sm.a === tid ? 'a' : 'h')) f++; else a++; } LT.push(`${tk(tid)} empty-net goals (last ${rows.length} play by play, Real's tags): scored ${f}, allowed ${a}`); }
      // live: the goals still to come from this minute, in each side's games
      const nowF = d.live ? d.flow?.now : null;
      if (nowF && !(+game.period > 3) && nowF.xNow > 0.05 && nowF.xNow < 1) { // (not in overtime: Real's momentum axis calls it P4 — flowSummary ends regulation before it, so xNow runs past 1 there — and the next goal ends it)
        const m = nowF.xNow * REG, sc = [+game.awayTeamScore || 0, +game.homeTeamScore || 0], gap = Math.abs(sc[0] - sc[1]);
        const lines = d.teamIds.map(tid => {
          const rows = minRows(tid); if (rows.length < 5) return null;
          const rest = rows.map(r => r.goals.filter(x => x.m > m).length);
          const close = rows.filter(r => { const [u, t] = scoreAt(r, m); return Math.abs(u - t) === gap || (Math.abs(u - t) <= 1 && gap <= 1); }).map(r => r.goals.filter(x => x.m > m).length);
          return `${tk(tid)}'s games: ${f1(avg(rest))} more (none in ${rest.filter(x => !x).length} of ${rows.length}, 2+ in ${rest.filter(x => x >= 2).length})${close.length >= 3 ? ` — in the ${close.length} that stood within the same margin: ${f1(avg(close))}` : ''}`;
        }).filter(Boolean);
        if (lines.length) LT.push(`RIGHT NOW (${Math.round(m)}' played, ${sc[0]}-${sc[1]}): goals still to come in regulation from this minute — ${lines.join(' · ')}`);
      }
      if (LT.length) L.push(`\n# LATE GOALS & EMPTY NETS (hockey, each side's last games minute by minute: 3rd-period scoring, goals in the last 10 and 5 minutes, what happened within a goal with 5 minutes left, goals still to come after two periods, overtime, empty-net goals — for the total and 3rd-period lines, the puck line, the empty-net and overtime reads; live, the goals still to come from this minute)\n` + LT.join('\n'));
    } catch (e) { crashed('LATE GOALS & EMPTY NETS', e); }
  }

  /** Turns the raw data into a compact briefing (a fraction of the size, same information). */
  function brief(d) {
    const { game } = d;
    const sport = game.sport;
    const solo = INDIVIDUAL.has(sport);
    const teams = {};
    const addTeam = t => { if (!t || !t.id) return; if (!teams[t.id]) teams[t.id] = { ...t }; else for (const [k, v] of Object.entries(t)) if (teams[t.id][k] == null && v != null) teams[t.id][k] = v; };
    d.teamIds.forEach((tid, i) => addTeam(d.teamData[i * 3 + 2]?.team || d.teamData[i * 3 + 2]));
    for (const p of d.players?.players || []) addTeam(p.team);
    for (const td of d.teamData) for (const x of td?.games || []) { addTeam(x.homeTeam); addTeam(x.awayTeam); }
    for (const f of d.feeds || []) for (const b of f?.playerBoxScores || []) { addTeam(b.homeTeam); addTeam(b.awayTeam); }
    const tk = id => (teams[id] ? (solo ? teams[id].name || teams[id].key : teams[id].key || teams[id].name) : `team ${id}`);
    const tn = id => (teams[id] ? `${teams[id].name || ''}${teams[id].key && !solo ? ` (${teams[id].key})` : ''}` : `team ${id}`);
    const sv = list => (list || []).filter(s => s && s.value !== null && s.value !== undefined && s.value !== '').map(s => `${s.label} ${s.value}`).join(', ');
    const periodsLine = (periods, a, h) => (periods || []).filter(p => p.awayTeamScore != null || p.homeTeamScore != null).map(p => `${partName(p.label, sport)} ${p.awayTeamScore ?? '-'}-${p.homeTeamScore ?? '-'}`).join(' · ') + (periods?.length ? ` (${tk(a)}-${tk(h)})` : '');
    const L = [];
    const when = new Date(game.dateTime);

    // ---------- the game itself
    const meta = d.stats?.metadata || {};
    L.push(`# GAME (${sport.toUpperCase()}${game.seasonType ? ', ' + game.seasonType : ''})`);
    if (sport === 'golf') L.push(`${meta.tournamentName || 'Tournament'} — ${meta.courseName || ''} ${meta.city || ''} ${meta.countryCode || ''} — starts ${when.toUTCString()} — purse ${meta.purse || '?'} — status ${game.status}${meta.champion ? ` — defending champion ${meta.champion}` : ''}`);
    else L.push(`${tn(game.awayTeamId)} ${solo ? 'vs' : '@'} ${tn(game.homeTeamId)} — ${when.toUTCString()} — status: ${game.status}${game.context ? ` — ${game.context.replace(/\n/g, ' · ')}` : ''}`);
    // 1.24.1 — the start on the user's own clock and its part of the day there ("it says shooting night and it's the morning"): the readings
    // say "tonight" for "this game", and Claude took a morning tip-off for a night game. The user's clock, not the venue's: for wording only.
    { const ls = localStart(when); if (ls) L.push(ls); }
    if (meta.eventName) L.push(`Event: ${meta.eventName}${meta.segment ? ` (${meta.segment} card)` : ''}${meta.possibleRounds ? `, ${meta.possibleRounds} rounds` : ''}`);
    if (!solo && (game.seriesWins != null || game.channel)) L.push(`${game.seriesWins != null ? `Series ${game.seriesWins}-${game.seriesLosses}` : ''}${game.channel ? `${game.seriesWins != null ? ', ' : ''}TV ${game.channel}` : ''}`);
    const details = (meta.details || []).map(x => x && (x.label || x)).filter(x => typeof x === 'string');
    if (details.length) L.push('Details: ' + details.join(' · '));
    if (game.awayTeamRank || game.homeTeamRank) L.push(`Rankings: ${tk(game.awayTeamId)} ${game.awayTeamRank ? '#' + game.awayTeamRank : 'unranked'}, ${tk(game.homeTeamId)} ${game.homeTeamRank ? '#' + game.homeTeamRank : 'unranked'}`);

    // ---------- live: the game so far
    if (d.live) {
      L.push(`\n# LIVE NOW — ${tk(game.awayTeamId)} ${game.awayTeamScore ?? '-'} - ${game.homeTeamScore ?? '-'} ${tk(game.homeTeamId)}, ${game.periodName ? partName(game.periodName, sport) : 'period ' + game.period}, clock ${game.timeRemainingMinutes ?? ''}:${String(game.timeRemainingSeconds ?? '').padStart(2, '0')}`);
      L.push('By period: ' + periodsLine(d.stats?.gameBoxScore?.periods, game.awayTeamId, game.homeTeamId));
      for (const t of d.stats?.gameBoxScore?.teamBoxScores || []) L.push(`${tk(t.teamId)} team: ${sv(t.statValues)}`);
      const leaders = (d.stats?.playerBoxScores || []).slice().sort((a, b) => (+b.value || 0) - (+a.value || 0)).slice(0, 12);
      for (const b of leaders) L.push(`${pname(b.player)} (${tk(b.teamId)}): ${sv(b.statValues)}`);
      const playTxt = p => { const lab = p.label && !/^(play|period)$/i.test(p.label) ? p.label : p.description || (/^(start|end) of/i.test(p.detail || '') ? '' : p.detail); const who = p.primaryPlayer ? pname(p.primaryPlayer) || p.primaryPlayer.lastName : ''; return lab ? `${lab}${who ? ` — ${who}` : ''}${p.team?.key ? ` (${p.team.key})` : ''}` : ''; };
      const pl = (d.plays?.plays || []).filter(p => playTxt(p)).sort((x, y) => (+x.sequence || 0) - (+y.sequence || 0)).slice(-20);
      const fn = d.flow?.now;
      if (fn) {
        const lab = fn.lab.slice(0, fn.cum.length - 1);
        const pmin = { nhl: 20, nfl: 15, ncaaf: 15 }[sport];
        const evs = (fn.ev || []).map(e => `${e[0] != null ? e[0] + "'" : `${partName(fn.lab[e[2] - 1], sport) || 'OT'}${pmin && e[4] != null ? ` ~${Math.round(Math.min(e[4], 1) * pmin)}'` : ''}`} ${tk(e[1] === 'h' ? fn.h : fn.a)}${e[3] && e[3] !== 'G' ? ' (' + ({ T: 'TD', F: 'FG', S: 'safety' }[e[3]] || e[3]) + ')' : ''}`);
        const mo = lab.map((l, k) => (fn.mo?.[k] == null ? null : `${partName(l, sport)} ${tk(fn.mo[k] >= 0 ? fn.h : fn.a)} on top (${Math.abs(fn.mo[k]).toFixed(2)})`)).filter(Boolean);
        L.push(`Flow so far: ${fn.first ? `${tk(fn.first === 'h' ? fn.h : fn.a)} scored first · ` : ''}biggest lead ${tk(fn.a)} ${fn.maxA} / ${tk(fn.h)} ${fn.maxH}${evs.length ? ` · scoring times: ${evs.join(', ')}` : ''}${mo.length ? ` · Real momentum by period: ${mo.join(' · ')}` : ''}`);
      }
      if (pl.length) L.push('Recent plays: ' + pl.map(p => `[P${p.period} ${p.timeRemainingMinutes ?? ''}:${String(p.timeRemainingSeconds ?? '').padStart(2, '0')} ${p.awayTeamScore}-${p.homeTeamScore}] ${clip(playTxt(p), 180)}`).join(' | '));
      { // Real's live game state: ball, down and distance, notices, situational insights, injuries in this game, runs and hot hands
        const ai = game.additionalInfo || {}, S = [], st2 = d.stats?.stats || {};
        const poss = game.possessionTeamId || game.contextInfo?.possessionTeamId || ai.possessionTeamId;
        const ord = n => ['', '1st', '2nd', '3rd', '4th'][n] || `${n}th`;
        if (poss) S.push(`Ball: ${tk(poss)}${ai.down ? ` · ${ord(+ai.down)} & ${ai.distanceToGo ?? '?'}` : ''}${ai.yardline != null ? ` at ${ai.yardlineTerritory ? ai.yardlineTerritory + ' ' : ''}${ai.yardline}` : ''}${ai.yardsToEndzone != null ? ` (${ai.yardsToEndzone} yards to the end zone)` : ''}${game.urgentPossession || ai.urgentPossession ? ' · urgent possession' : ''}`);
        if (game.display?.isClutchTime) S.push('Clutch time (Real flags the game as close and late)');
        if (ai.ephemeralInfo?.display) S.push(`Right now: ${ai.ephemeralInfo.display}`);
        if (game.awayInBonus || game.homeInBonus) S.push(`In the bonus: ${[game.awayInBonus ? tk(game.awayTeamId) : '', game.homeInBonus ? tk(game.homeTeamId) : ''].filter(Boolean).join(', ')}`);
        if (game.awayTimeoutsLeft != null || game.homeTimeoutsLeft != null) S.push(`Timeouts left: ${tk(game.awayTeamId)} ${game.awayTimeoutsLeft ?? '?'}, ${tk(game.homeTeamId)} ${game.homeTimeoutsLeft ?? '?'}`);
        const si = (game.situationalInsights?.items || []).map(x => `${x.subject?.name ? x.subject.name + ' ' : ''}${x.label || ''} ${x.value ?? ''}${x.context ? ` (${x.context})` : ''}${(x.players || []).length ? ` — on the field: ${x.players.map(q => q.name).join(', ')}` : ''}`.trim()).filter(Boolean);
        if (si.length) S.push(`Real's situational insights: ${si.join(' · ')}`);
        for (const dt of d.extra?.siDetail || []) { const rows = (dt.rows || []).map(r => `${r.label} ${r.value ?? ''}${r.secondaryValue ? '/' + r.secondaryValue : ''}${r.selected ? ' (now)' : ''}`); if (rows.length) S.push(`  ${dt.title || dt.type || 'insight'}${dt.subtitle ? ` — ${dt.subtitle}` : ''}${dt.legend?.length ? ` [${dt.legend.join('/')}]` : ''}: ${rows.join(' · ')}${dt.rows?.[0]?.sample ? ` (${dt.rows[0].sample})` : ''}`); }
        const inj = (st2.injuries || []).map(x => `${pname(x.player) || x.player?.displayName || '?'} (${tk(x.player?.teamId)}): ${x.boxScoreLabel || x.status}${(x.timeline || []).length > 1 ? ` — ${x.timeline.map(t => `${t.display || t.status} ${t.time || ''}`.trim()).join(' → ')}` : ''}`);
        if (inj.length) S.push(`Injuries in this game: ${inj.join(' · ')}`);
        const runs = (st2.runs || []).slice(-4).map(r => `${r.playGroupDetail || `${r.scoreDiff}-point swing`}${r.displayTime ? ` (${r.displayTime})` : ''}`);
        if (runs.length) S.push(`Scoring runs so far (Real): ${runs.join(' · ')}`);
        const hot = [st2.awayPlayerRun, st2.homePlayerRun].filter(x => x?.player && +x.run > 0).map(x => `${pname(x.player) || x.player.displayName} (${x.team?.key || tk(x.player.teamId)}) ${x.run}-point personal run`);
        if (hot.length) S.push(`Personal scoring runs (Real): ${hot.join(' · ')}`);
        const tp = (Array.isArray(game.topPerformers) ? game.topPerformers : game.topPerformers?.items || []).slice(0, 6).map(x => `${x.name || pname(x.player) || ''} ${x.detail || x.label || x.value || ''}`.trim()).filter(Boolean);
        if (tp.length) S.push(`Top performers (Real): ${tp.join(' · ')}`);
        if (S.length) L.push(`\n# LIVE SITUATION (Real's live game state — who has it, where, what Real's insights say, who's hurt, who's hot)\n` + S.join('\n'));
      }
    }

    // ---------- the script's own scoring model (basketball): the anchor for projected_points
    if (!solo && HOOPS.has(sport)) {
      const mdl = hoopsModel(d, sport);
      d.model = mdl ? { ...mdl, keys: [tk(game.awayTeamId), tk(game.homeTeamId)] } : null;
      if (mdl) {
        const A = game.awayTeamId, H = game.homeTeamId, f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-');
        const P = mdl.pre, [sa, sh] = mdl.sides, band = (c, sd) => `${Math.round(c - 0.674 * sd)}–${Math.round(c + 0.674 * sd)}`;
        const ML = [`Before tip: ${tk(A)} ${f1(P.a)} – ${tk(H)} ${f1(P.h)}, total ${f1(P.T)}${P.otPts >= 0.3 ? ` (+${f1(P.otPts)} for the chance of overtime → ${f1(P.final)})` : ''} · typical miss ±${f1(P.sd)}, so the middle half of outcomes is ${band(P.final, P.sd)}`,
          `  from ${tk(A)} scoring ${f1(sa.f)} and allowing ${f1(sa.ag)} (${sa.n} games${sa.cur < 3 ? ', topped up with last season' : ''}) and ${tk(H)} scoring ${f1(sh.f)} and allowing ${f1(sh.ag)} (${sh.n} games${sh.cur < 3 ? ', topped up with last season' : ''}) · ${(P.T / mdl.reg).toFixed(2)} points per minute expected combined`];
        // (1.26) the one-sided-game chance: how likely one side leads by 15+ after three quarters (men's college: with 10 minutes left) —
        // when the starters usually sit the rest. The model's (its projected margin at that point, ±the learned margin spread) blended with
        // both sides' own timelines (how often each led / trailed by that much there); kept on d.model.blow for MINUTES BY GAME SCRIPT
        try { const B = blowChance(d, sport, mdl); if (B) { d.model.blow = B.blow; ML.push(...B.lines.map(x => x.replace(/\{(\d+)\}/g, (_, k) => tk(k === '0' ? A : H)))); } }
        catch (e) { note('A reading section crashed', `SCORING MODEL (one-sided-game chance): ${errLine(e)}`); }
        if (mdl.live) {
          const Lv = mdl.live;
          ML.push(`Right now (${Lv.ot ? 'overtime' : Math.round(Lv.f * 100) + '% of regulation played'}, ${tk(A)} ${Lv.sc[0]}-${Lv.sc[1]} ${tk(H)}): projected final ${tk(A)} ${f1(Lv.a)} – ${tk(H)} ${f1(Lv.h)}, total ${f1(Lv.T)}${Lv.otPts >= 0.3 ? ` (+${f1(Lv.otPts)} for the chance of overtime → ${f1(Lv.final)})` : ''} · typical miss ±${f1(Lv.sd)} → middle half ${band(Lv.final, Lv.sd)}`);
          if (!Lv.ot) ML.push(`  how: the score so far, plus the rest of the game mostly at the pre-game rate — tonight's pace gets ${Math.round(Lv.w * 100)}% weight, because it barely predicts the rest — with ${Math.round((1 - Lv.share) * 100)}% of a game's scoring still to come from this point (${Lv.shapeN ? `measured on ${Lv.shapeN} games on file` : 'even spread until games are on file'}) · points per minute tonight ${Lv.ppmNow.toFixed(2)} vs ${(P.T / mdl.reg).toFixed(2)} expected`);
        }
        ML.push(`RULE: use this for projected_points unless something specific moves it — a key player out that the season numbers don't already reflect, a lineup change, a blowout's garbage time — and then move it by a measured amount and say why in key_factors. Never project the rest of a game from tonight's pace alone. (Backtested on ~120 recent NBA and college games from Real: before tip it missed by 11–18 points on average, as good as the best pre-game numbers; at halftime it missed by 8–13 where "on pace for" missed by 12–18.)`);
        L.push(`\n# SCORING MODEL (the script's own numbers from Real's results)\n` + ML.join('\n'));
      }
    }

    // ---------- the script's own goals model (soccer): the anchor for projected_points, pre-game and in-game
    if (sport === 'soccer') {
      const mdl = goalsModel(d);
      d.model = mdl ? { ...mdl, keys: [tk(game.awayTeamId), tk(game.homeTeamId)] } : null;
      if (mdl) {
        const A = game.awayTeamId, H = game.homeTeamId, f2 = v => (Number.isFinite(v) ? v.toFixed(2) : '-'), pc = v => `${Math.round(100 * v)}%`, P = mdl.pre, [sa, sh] = mdl.sides;
        const src = (s2, where) => `scoring ${f2(s2.gf)} and conceding ${f2(s2.ga)} a match (${s2.n} matches${s2.cur < 5 ? ', topped up with last season' : ''})${s2.sxg != null ? `, season xG ${f2(s2.sxg)} for / ${f2(s2.sxga)} against` : s2.xn ? `, xG ${f2(s2.xgf)} for / ${f2(s2.xga)} against over the ${s2.xn} read in full` : ', no xG on hand'}${s2.vn ? `, ${where} ${f2(s2.vgf)} / ${f2(s2.vga)} (${s2.vn})` : ''}`;
        const ML = [`Before kick-off: ${tk(A)} ${f2(P.a)} – ${tk(H)} ${f2(P.h)} goals, total ${f2(P.T)} · the model's own chances from those: ${tk(H)} win ${pc(P.hw)}, draw ${pc(P.dr)}, ${tk(A)} win ${pc(P.aw)} · over 2.5 goals ${pc(P.o25)} · both teams to score ${pc(P.bt)}`,
          `  from ${tk(A)} ${src(sa, 'away from home')} and ${tk(H)} ${src(sh, 'at home')} · league average ${f2(mdl.lg)} goals per side per match${mdl.lgN ? ` (${mdl.lgN} team-matches in the table)` : ' (a usual figure: the table wasn\'t on hand)'} · home sides score about a fifth more than visitors`];
        if (mdl.live) {
          const Lv = mdl.live, min = Math.round(Lv.f * 90), st = (k, id) => (Lv.state[k] === 1 ? '' : `${tk(id)} ×${Lv.state[k].toFixed(2)}`);
          ML.push(`Right now (${min}' played, ${tk(A)} ${Lv.sc[0]}-${Lv.sc[1]} ${tk(H)}): expected from here ${tk(A)} +${f2(Lv.rest[0])}, ${tk(H)} +${f2(Lv.rest[1])} (${f2(Lv.rest[0] + Lv.rest[1])} more goals) → projected final ${tk(A)} ${f2(Lv.a)} – ${tk(H)} ${f2(Lv.h)}, total ${f2(Lv.T)}`);
          ML.push(`  how: the pre-match rates for what's left (${pc(Lv.left)} of a match's goals are still to come at this point — later minutes carry more) × game state (${[st(0, A), st(1, H)].filter(Boolean).join(', ') || 'level: no change'} — a side in front slows down, two up right down; the side behind pushes a little)${Lv.reds[0] || Lv.reds[1] ? ` × red cards (${tk(A)} ${Lv.reds[0] || 0}, ${tk(H)} ${Lv.reds[1] || 0}: a side a player down scores about a third less, the other about a fifth more)` : ''}${Lv.xg ? ` × chances created so far (xG ${tk(A)} ${f2(Lv.xg[0])}, ${tk(H)} ${f2(Lv.xg[1])} → ×${Lv.tempo[0].toFixed(2)} / ×${Lv.tempo[1].toFixed(2)}; early on this barely counts${Lv.lucky ? ', and with the goals ahead of the chances it is never allowed to raise the rate' : ''})` : ''}`);
          if (Lv.xg) ML.push(`  luck check: ${Lv.sc[0] + Lv.sc[1]} goal${Lv.sc[0] + Lv.sc[1] === 1 ? '' : 's'} from ${f2(Lv.xg[0] + Lv.xg[1])} xG${Lv.lucky ? ` — the scoring is ${f2(Lv.ahead)} goals AHEAD of the chances created. That is finishing luck, not a faster game: do not raise the rate for the rest because of it` : Lv.ahead <= -1 ? ` — the scoring is ${f2(-Lv.ahead)} goals behind the chances created: the chances say more than the scoreline` : ' — in line with the chances created'}.`);
          const more = ['sot', 'shots', 'cor', 'pos'].filter(k => Lv[k][0] != null && Lv[k][1] != null).map(k => `${{ sot: 'shots on target', shots: 'shots', cor: 'corners', pos: 'possession %' }[k]} ${Lv[k][0]}-${Lv[k][1]}`);
          if (more.length) ML.push(`  tonight so far (${tk(A)}-${tk(H)}): ${more.join(' · ')}`);
        }
        ML.push(`RULE: start projected_points here. Move away only for something specific these numbers don't already include — a key player missing or just gone off, a confirmed line-up that changes a side, a red card that has just happened, a side resting players — by a measured amount, and say why in key_factors.${mdl.live ? ' In-game, NEVER project the rest of the match from how fast the goals have come: a side two up slows down, the side chasing pushes a little, and goals far above xG are luck, not a new rate. "Expected from here" above is the base for every pick that needs more goals.' : ''}`);
        L.push(`\n# SCORING MODEL (the script's own goals model, from Real's results and xG — not odds)\n` + ML.join('\n'));
      }
    }

    // ---------- records and standings
    const cmp = d.stats?.gameTeamComparison;
    if (cmp) {
      L.push(solo ? '\n# RECORDS' : '\n# STANDINGS');
      for (const [side, s] of [['away', cmp.awayTeamStandings], ['home', cmp.homeTeamStandings]]) {
        if (!s || (sport === 'golf')) continue;
        const parts = [`${side} ${tk(s.teamId)}: ${s.wins}-${s.losses}${s.ties ? '-' + s.ties : ''}`];
        if (!solo) parts.push(`home ${s.homeWins}-${s.homeLosses}`, `away ${s.awayWins}-${s.awayLosses}`, `last10 ${s.lastTenWins}-${s.lastTenLosses}`, `streak ${s.streakDescription || s.streak}`, `conf rank ${s.conferenceRank ?? '?'} (${s.conference || ''})`, `div rank ${s.divisionRank ?? '?'}`, `GB ${s.gamesBack ?? '?'}`);
        if (s.pointsPerGameFor) parts.push(`PPG ${s.pointsPerGameFor} / allowed ${s.pointsPerGameAgainst}`);
        if (s.statValues?.length) parts.push(sv(s.statValues));
        L.push(parts.join(' | '));
      }
      const prev = cmp.previousMeetings || [];
      if (prev.length && sport !== 'golf') L.push('Head to head (past meetings): ' + prev.slice(0, 10).map(m => `${m.day || ''} ${tk(m.awayTeamId)} ${m.awayTeamScore}-${m.homeTeamScore} ${tk(m.homeTeamId)}`).join('; '));
    }
    const py = d.stats?.previousYearGame;
    if (py && sport !== 'golf' && py.homeTeamScore != null) L.push(`Same matchup last year: ${tk(py.awayTeamId)} ${py.awayTeamScore}-${py.homeTeamScore} ${tk(py.homeTeamId)}`);

    // ---------- fighters / players (individual sports)
    if (solo && sport !== 'golf') {
      L.push(`\n# ${sport === 'ufc' ? 'FIGHTERS' : 'PLAYERS'}`);
      d.teamIds.forEach((tid, i) => {
        const t = d.teamData[i * 3 + 2]?.team || teams[tid] || {};
        if (game.sidesArePlayers) { const pl = (d.players?.players || []).find(q => q.id === tid) || d.whoIs?.[tid] || {}; L.push(`${t.name || tid}${t.key && t.key !== t.name ? ` (${t.key})` : ''}${t.country ? ` · ${t.country}` : ''}${t.rank ? ` · #${t.rank} in Real's player ranking` : ''}${pl.additionalInfo?.details?.length ? ' · ' + pl.additionalInfo.details.join(' · ') : ''}`); return; }
        L.push(`${t.name || tid}: record ${t.wins ?? '?'}-${t.losses ?? '?'}${t.conference ? ` · ${t.conference}` : ''}${t.city ? ` · ${t.city}` : ''}${t.additionalInfo?.details?.length ? ' · ' + t.additionalInfo.details.join(' · ') : ''}`);
      });
    }

    // ---------- rest and schedule
    if (!solo) {
      const restLines = [];
      d.teamIds.forEach((tid, i) => {
        const gs = (d.teamData[i * 3 + 1]?.games || []).slice().sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
        const before = gs.filter(x => new Date(x.dateTime) < when && x.id !== game.id);
        const last = before[before.length - 1];
        const next = gs.find(x => new Date(x.dateTime) > when && x.id !== game.id);
        const days = last ? Math.round((when - new Date(last.dateTime)) / 864e5) : null;
        const week = before.filter(x => when - new Date(x.dateTime) < 7 * 864e5).length, fortnight = before.filter(x => when - new Date(x.dateTime) < 14 * 864e5).length;
        restLines.push(`${tk(tid)}: ${days != null ? `${days} day(s) since last game${days <= 1 ? ' (back-to-back)' : ''}` : 'no recent game'}, ${week} game(s) in the past 7 days, ${fortnight} in the past 14${next ? `, next: ${next.day} ${next.homeTeamId === tid ? 'vs' : '@'} ${tk(next.homeTeamId === tid ? next.awayTeamId : next.homeTeamId)}` : ''}`);
      });
      // (1.26) NBA / WNBA, only on a back-to-back's second night or a 3rd game in 4 nights: each key player's own record on such nights
      if (sport === 'nba' || sport === 'wnba') try { restLines.push(...restNights(d, sport, when, tk)); } catch (e) { note('A reading section crashed', `REST & SCHEDULE (rest nights): ${errLine(e)}`); }
      L.push('\n# REST & SCHEDULE\n' + restLines.join('\n'));
    }

    // ---------- team strength: season stats with league ranks, differentials, home/road splits
    const [A, H] = [game.awayTeamId, game.homeTeamId];
    const cs = d.compare;
    if (cs?.comparisonStats?.length) {
      const fa = cs.firstTeamCompareStats || [], fh = cs.secondTeamCompareStats || [];
      const rows = cs.comparisonStats.map(c => {
        const x = fa.find(q => q.stat === c.stat), y = fh.find(q => q.stat === c.stat);
        return x || y ? `${c.displayLabel || c.label}: ${tk(A)} ${x?.value ?? '-'}${x?.rank ? ` (#${x.rank})` : ''} | ${tk(H)} ${y?.value ?? '-'}${y?.rank ? ` (#${y.rank})` : ''}` : null;
      }).filter(Boolean);
      if (rows.length) L.push('\n# TEAM STRENGTH (season; league rank in brackets, #1 = best)\n' + rows.join('\n'));
    }
    (d.teamFeeds || []).forEach((f, i) => {
      if (!f) return;
      const tid = d.teamIds[i], cats = f.statsInfo?.stats;
      if (cats) {
        const groups = Array.isArray(cats) ? [['Season', cats]] : Object.entries(cats);
        L.push(`${tk(tid)} ${groups.map(([c, l]) => `${c.toLowerCase()}: ` + (l || []).map(q => `${q.label} ${q.value}${q.rank ? ` (#${q.rank})` : ''}`).join(', ')).join(' · ')}`);
      }
      const diff = f.diffData?.data?.[0]?.data;
      if (diff?.length) L.push(`${tk(tid)} recent point differentials: ` + diff.map(x => `${x.displayValue ?? x.value} ${x.primaryLabel || ''} ${x.subLabel || ''}`.replace(/\s+/g, ' ').trim()).join(', '));
    });
    const stretch = (j, t) => (j && j.averageStats && !/·\s*0 games/.test(j.firstSectionTitle || '') ? `${t} — ${String(j.firstSectionTitle || '').replace(/^Averages\s*·\s*/, '')}: ${j.averageStats.filter(q => q.value !== '-' && q.value != null).map(q => `${q.label} ${q.value}`).join(', ')}` : null);
    const ts = d.teamSplits || {};
    const tsl = [stretch(ts.awayRoad, `${tk(A)} on the road`), stretch(ts.homeHome, `${tk(H)} at home`), stretch(ts.awayL10, `${tk(A)} last 10`), stretch(ts.homeL10, `${tk(H)} last 10`)].filter(Boolean);
    if (tsl.length) L.push('\n# TEAM SPLITS\n' + tsl.join('\n'));

    // ---------- defense vs position: what opponents' players at each position did against each team (recent games)
    if (!solo) {
      const dvpLines = [];
      for (const tid of d.teamIds) {
        const agg = {}; let n = 0;
        for (const full of Object.values(d.deep || {})) {
          const rows = full.playerBoxScores || [];
          if (!rows.some(b => b.teamId === tid)) continue;
          const opp = rows.filter(b => b.teamId !== tid && b.played !== false && b.didNotPlay !== true);
          if (!opp.length) continue;
          n++;
          for (const b of opp) {
            const pos = String(b.player?.position || b.position || '?').toUpperCase().replace(/[^A-Z]/g, '') || '?';
            const bucket = (agg[pos] ||= {});
            for (const q of b.statValues || []) {
              if (/%|\+\/-|^min|pct|rating|value/i.test(q.label)) continue;
              let v = q.value;
              if (typeof v === 'string') v = v.includes('/') ? +v.split('/')[0] : parseFloat(v);
              if (Number.isFinite(v)) bucket[q.label] = (bucket[q.label] || 0) + v;
            }
          }
        }
        if (!n) continue;
        const parts = Object.entries(agg).sort((x, y) => Object.values(y[1]).reduce((s, v) => s + v, 0) - Object.values(x[1]).reduce((s, v) => s + v, 0)).slice(0, 8)
          .map(([pos, st2]) => `${pos}: ` + Object.entries(st2).slice(0, sport === 'nfl' || sport === 'ncaaf' ? 14 : 9).map(([l, v]) => `${l} ${(v / n).toFixed(1)}`).join(', ')); // (1.26: football keeps 14 labels a position — 9 cut the QB's rushing TDs, sacks and lost fumbles, and the RB's targets)
        dvpLines.push(`${tk(tid)} defense, last ${n} games — allowed per game to each opposing position (x/y stats count the made ones):\n  ` + parts.join('\n  '));
      }
      if (dvpLines.length) L.push('\n# DEFENSE VS POSITION\n' + dvpLines.join('\n'));
    }

    // ---------- Real's power ratings (their own team/player ratings over 7 days, 30 days, the season)
    const rk = d.extra?.ranks;
    if (rk) {
      const tabs = [['tertiary', '7-day'], ['secondary', '30-day'], ['primary', 'season']];
      const find = (list, id) => (list || []).find(x => x[0] === id);
      const rl = [];
      for (const tid of d.teamIds) {
        const parts = tabs.map(([t, lab]) => { const x = find(rk[t]?.team, tid); return x ? `${lab} #${x[1]} (${x[2]})` : `${lab} not in top ${(rk[t]?.team || []).length}`; });
        if (tabs.some(([t]) => (rk[t]?.team || []).length)) rl.push(`${tk(tid)}: ${parts.join(' · ')}`);
      }
      const pl = [];
      for (const p of d.key || []) {
        const parts = tabs.map(([t, lab]) => { const x = find(rk[t]?.player, p.id); return x ? `${lab} #${x[1]}` : null; }).filter(Boolean);
        if (parts.length) pl.push(`${pname(p)} (${tk(p.teamId)}): ${parts.join(' · ')}`);
      }
      if (rl.length || pl.length) L.push(`\n# REAL POWER RATINGS (Real's own form ratings; 7-day = hot right now)\n` + rl.concat(pl.length ? ['Players in Real\'s top lists: ' + pl.join(' | ')] : []).join('\n'));
    }
    const fans = d.extra?.fans?.info;
    if (fans && (fans.homeCount || fans.awayCount)) { const tot = (fans.homeCount || 0) + (fans.awayCount || 0); L.push(`Real fans backing: ${tk(game.awayTeamId)} ${Math.round((100 * (fans.awayCount || 0)) / tot)}% · ${tk(game.homeTeamId)} ${Math.round((100 * (fans.homeCount || 0)) / tot)}% (${tot} fans)`); }

    // ---------- team box averages over the recent games read in full: what each side does and allows per game
    {
      const parseV = v => { const t = String(v ?? '').trim(); let m; if ((m = /^(-?[\d.]+)\s*\/\s*(-?[\d.]+)$/.exec(t))) return [+m[1], +m[2]]; if ((m = /^(\d+):(\d{2})$/.exec(t))) return [+m[1] * 60 + +m[2]]; const x = parseFloat(t); return Number.isFinite(x) ? [x] : null; };
      const fmtV = (lab, arr, n, clock) => (arr.length === 2 ? `${(arr[0] / n).toFixed(1)}/${(arr[1] / n).toFixed(1)}` : clock ? `${Math.floor(arr[0] / n / 60)}:${String(Math.round((arr[0] / n) % 60)).padStart(2, '0')}` : (arr[0] / n).toFixed(/%|pct|avg|xg|xa/i.test(lab) ? 2 : 1));
      const box = [];
      for (const tid of d.teamIds) {
        const us = {}, them = {}; let n = 0; const clock = new Set(), tds = [0, 0, 0];
        for (const full of Object.values(d.deep || {})) {
          const tb = full?.gameBoxScore?.teamBoxScores || [];
          const mine = tb.find(t => t.teamId === tid), opp = tb.find(t => t.teamId !== tid);
          if (!mine || !mine.statValues?.length) continue;
          n++;
          if ((sport === 'nfl' || sport === 'ncaaf') && opp) { const f = footballTds(full.playerBoxScores, tb, mine.teamId), a = footballTds(full.playerBoxScores, tb, opp.teamId); if (f != null && a != null) { tds[0] += f; tds[1] += a; tds[2]++; } }
          for (const [src, acc] of [[mine, us], [opp, them]]) for (const q of src?.statValues || []) {
            const v = parseV(q.value); if (!v) continue;
            if (/:/.test(String(q.value))) clock.add(q.label);
            const a = (acc[q.label] ||= v.map(() => 0)); if (a.length !== v.length) continue; v.forEach((x, k) => { a[k] += x; });
          }
        }
        if (n < 2) continue;
        const line = (acc, k) => Object.entries(acc).map(([l, a]) => `${l} ${fmtV(l, a, n, clock.has(l))}`).concat(tds[2] >= 2 ? [`touchdowns ${(tds[k] / tds[2]).toFixed(1)}`] : []).join(', ');
        box.push(`${tk(tid)} — avg over last ${n} games: ${line(us, 0)}\n  opponents vs ${tk(tid)}: ${line(them, 1)}`);
      }
      const KEY = { soccer: 'cor = corners, yellow/red = cards, sot = shots on target, xG = expected goals, tkl = tackles, pos = possession', nhl: 'sog = shots on goal, pim = penalty minutes, blks = blocked shots, gva/tka = giveaways/takeaways, fo% = faceoffs won', nfl: 'yds = total yards, ruyds/pyds = rushing/passing yards, fd = first downs, to = turnovers it gave away, pty = penalties, top = time of possession; sack / int / tfl / pd / qbh / ff / fr = what its DEFENCE did; td = DEFENSIVE touchdowns only — "touchdowns" at the end of each line is every touchdown the team scored', ncaaf: 'yds = total yards, ruyds/pyds = rushing/passing yards, fd = first downs, to = turnovers it gave away, pty = penalties; sack / int / tfl / pd / qbh / ff / fr = what its DEFENCE did; td = DEFENSIVE touchdowns only — "touchdowns" at the end of each line is every touchdown the team scored' };
      const key = KEY[sport] || (/^(nba|wnba|ncaam|ncaaw)$/.test(sport) ? '3fg = threes, reb = rebounds, to = turnovers, pot = points off turnovers, pip = points in the paint, fbp = fast-break points, scp = second-chance points, pf = fouls' : '');
      if (box.length) L.push(`\n# TEAM BOX AVERAGES (per game, for and allowed; x/y = made/attempted${key ? `; ${key}` : ''} — use these for team-stat picks like corners, cards, shots, sacks, threes)\n` + box.join('\n'));
    }

    // ---------- basketball: shot profile by zone, taken and allowed
    if (d.extra?.shotchart) {
      const SH = d.extra.shotchart, lines = [];
      const zl = { rim: 'at the rim', paint: 'paint 4-10ft', mid: 'midrange', corner3: 'corner 3', arc3: 'above-break 3' };
      for (const tid of d.teamIds) {
        const us = Object.fromEntries(ZONES.map(z => [z, [0, 0]])), them = Object.fromEntries(ZONES.map(z => [z, [0, 0]])); let n = 0;
        for (const sm of Object.values(SH)) {
          if (!sm || sm.none || !sm[tid]) continue;
          n++;
          const oppId = Object.keys(sm).find(k => +k !== tid);
          for (const z of ZONES) { us[z][0] += sm[tid][z][0]; us[z][1] += sm[tid][z][1]; if (oppId) { them[z][0] += sm[oppId][z][0]; them[z][1] += sm[oppId][z][1]; } }
        }
        if (n < 2) continue;
        const fmt = acc => { const tot = ZONES.reduce((x, z) => x + acc[z][0], 0) || 1; return ZONES.map(z => `${zl[z]} ${(acc[z][0] / n).toFixed(1)} att/g (${Math.round((100 * acc[z][0]) / tot)}% of shots), ${acc[z][0] ? Math.round((100 * acc[z][1]) / acc[z][0]) : 0}%`).join(' · '); };
        lines.push(`${tk(tid)} — last ${n} games, shots taken: ${fmt(us)}\n  shots allowed: ${fmt(them)}`);
      }
      if (lines.length) L.push(`\n# SHOT PROFILE (from Real's shot charts: where each team shoots and what it allows; attempts per game, share, FG%)\n` + lines.join('\n'));
    }

    // ---------- baseball: plate appearances (time through the order), batted-ball mix, first inning, lineup slots, contact quality
    if (d.extra?.scorebook) {
      const SB = d.extra.scorebook, lines = [];
      const pct = (a, b) => (b ? (a / b).toFixed(3).replace(/^0/, '') : '-');
      for (const tid of d.teamIds) {
        const bat = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], pit = bat.map(r => r.slice());
        const mix = { gb: 0, fb: 0, ld: 0, pu: 0 }; let n = 0, s1 = 0, a1 = 0, any1 = 0;
        const slots = {};
        for (const sm of Object.values(SB)) {
          if (!sm || sm.none) continue;
          const mine = sm.a?.team === tid ? sm.a : sm.h?.team === tid ? sm.h : null, opp = mine === sm.a ? sm.h : sm.a;
          if (!mine) continue;
          n++;
          mine.tto.forEach((r, k) => r.forEach((v, j) => { bat[k][j] += v; }));
          opp.tto.forEach((r, k) => r.forEach((v, j) => { pit[k][j] += v; }));
          for (const k of Object.keys(mix)) mix[k] += mine.bb[k] || 0;
          if (mine.first) s1++; if (opp.first) a1++; if (mine.first || opp.first) any1++;
          for (const [slot, pid, nm, pa] of mine.lineup) { const x = (slots[pid] ||= { nm, s: {}, g: 0, pa: 0 }); x.s[slot] = (x.s[slot] || 0) + 1; x.g++; x.pa += pa; }
        }
        if (n < 2) continue;
        const tto = rows => rows.map((r, k) => `${['1st', '2nd', '3rd', '4th+'][k]} time ${r[0]} PA: OBP ${pct(r[1], r[0])}, hits/PA ${pct(r[2], r[0])}, K% ${r[0] ? Math.round((100 * r[3]) / r[0]) : 0}, HR ${r[4]}`).join(' · ');
        const bbTot = mix.gb + mix.fb + mix.ld + mix.pu || 1;
        const order = Object.values(slots).sort((x, y) => y.g - x.g).slice(0, 12).map(x => { const top = Object.entries(x.s).sort((p, q) => q[1] - p[1])[0]; return `${x.nm} bats ${top[0]} (${top[1]}/${x.g} g, ${(x.pa / x.g).toFixed(1)} PA/g)`; });
        lines.push(`${tk(tid)} — last ${n} games\n  hitting by time through the order: ${tto(bat)}\n  their pitchers vs opponents by time through the order: ${tto(pit)}\n  outs in play: ground ${Math.round((100 * mix.gb) / bbTot)}%, fly ${Math.round((100 * mix.fb) / bbTot)}%, line ${Math.round((100 * mix.ld) / bbTot)}%, pop ${Math.round((100 * mix.pu) / bbTot)}%\n  1st inning: scored in ${s1}/${n}, allowed in ${a1}/${n}, a run by either side in ${any1}/${n}\n  lineup: ${order.join('; ')}`);
      }
      if (lines.length) L.push(`\n# PLATE APPEARANCES (from Real's scorebooks: every PA of the recent games)\n` + lines.join('\n'));
    }
    if (d.extra?.hits && Object.keys(d.extra.hits).length) {
      const lines = Object.entries(d.extra.hits).map(([pid, v]) => {
        const p = (d.key || []).find(x => String(x.id) === pid);
        const f = x => `${x.n} BB, avg EV ${x.ev}, hard-hit ${x.hard}%, sweet-spot ${x.sweet}%, GB ${x.gb}%, FB ${x.fb}%, xBA ${x.xba} vs actual ${x.ba}`;
        return `${p ? pname(p) : pid} (${p ? tk(p.teamId) : ''}): season ${f(v.season)} · last 40 batted balls ${f(v.last)} · max EV ${v.max}`;
      });
      L.push(`\n# CONTACT QUALITY (every batted ball this season from Real's hit charts; xBA above actual = due for more hits, below = running lucky)\n` + lines.join('\n'));
    }

    // ---------- deeper readings: standings & schedule strength, with/without, and each sport's own
    {
      const gmeta = {};
      for (const td of d.teamData || []) for (const x of td?.games || []) gmeta[x.id] = x;
      const teamGames = tid => Object.keys(d.deep || {}).map(Number).filter(id => { const x = gmeta[id]; return x && id !== game.id && isEnded(x) && (x.homeTeamId === tid || x.awayTeamId === tid); })
        .sort((a, b) => new Date(gmeta[b].dateTime) - new Date(gmeta[a].dateTime));
      const resOf = (x, tid) => { const home = x.homeTeamId === tid, us = +(home ? x.homeTeamScore : x.awayTeamScore) || 0, them = +(home ? x.awayTeamScore : x.homeTeamScore) || 0; return { us, them, r: us > them ? 'W' : us < them ? 'L' : 'D' }; };
      const wdl = list => { const w = list.filter(r => r === 'W').length, dr = list.filter(r => r === 'D').length, l = list.filter(r => r === 'L').length; return `${w}-${dr ? dr + '-' : ''}${l}`; };
      const avgOf = arr => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
      const f1 = (v, k = 1) => (v == null || !Number.isFinite(v) ? '-' : v.toFixed(k));
      const sideBox = (full, tid) => { const tb = full?.gameBoxScore?.teamBoxScores || []; return [tb.find(t => t.teamId === tid), tb.find(t => t.teamId !== tid)]; };
      const ST = d.extra?.standings;
      // (1.26: hoisted from SCORING BASELINE, unchanged — PACE & EFFICIENCY's schedule-adjusted ratings and football's yards a play by tier
      // use them too) each team's standings row by id; Real's own rated teams; an opponent's tier: strong (ranked when they played, above
      // .500, or in Real's rated list), mid, or — in college — a smaller program Real barely covers
      const recAll = {};
      if (ST) for (const cid of Object.keys(ST.tables || {}).sort((a, b) => (a === 'T25') - (b === 'T25'))) for (const r of ST.tables[cid].rows) if (!recAll[r.id]) recAll[r.id] = r;
      const rated = new Set(['primary', 'secondary'].flatMap(t => (d.extra?.ranks?.[t]?.team || []).map(x => x[0])));
      const tierOf = (oppId, rank) => {
        if (rank) return 'strong';
        const r = recAll[oppId];
        if (r) { const gp = r.w + r.l + (r.t || 0); return gp && (r.w + 0.5 * (r.t || 0)) / gp > 0.5 ? 'strong' : 'mid'; }
        if (rated.has(oppId)) return 'strong';
        return /^ncaa/.test(sport) ? 'small' : 'mid';
      };

      // standings + strength of schedule
      if (!solo && ST && Object.keys(ST.tables || {}).length) {
        const order = Object.keys(ST.tables).sort((a, b) => (a === 'T25') - (b === 'T25'));
        const recOf = {};
        for (const cid of order) for (const r of ST.tables[cid].rows) if (!recOf[r.id]) recOf[r.id] = r;
        const nm = r => (teams[r.id] ? tk(r.id) : r.name || `team ${r.id}`);
        const soc = sport === 'soccer';
        const wlt = (w, l, t) => (soc ? `${w}-${t}-${l}` : `${w}-${l}${t ? '-' + t : ''}`); // soccer reads W-D-L
        const l10 = r => (Array.isArray(r.l10) ? wlt(...r.l10) : r.l10);
        const rec = r => `${wlt(r.w, r.l, r.t)}${r.pts != null && (soc || sport === 'nhl') ? ` · ${r.pts} pts` : r.pct != null && +r.pct ? ` (${r.pct})` : ''}${r.gb != null && +r.gb ? ` · GB ${r.gb}` : ''}${r.l10 ? ` · L10 ${l10(r)}` : ''}${r.st ? ` · ${r.st}` : ''}${r.gd != null ? ` · GD ${r.gd}` : ''}`;
        const SL = [];
        for (const cid of order) {
          const t = ST.tables[cid], ours = t.rows.filter(r => d.teamIds.includes(r.id));
          if (cid === 'T25') { SL.push(`Top 25: ${ours.length ? ours.map(r => `${nm(r)} #${r.rk}`).join(', ') : 'neither team is ranked'}`); continue; }
          if (!ours.length) continue;
          SL.push(`${ST.labels[cid] || cid}${soc ? ' (W-D-L)' : ''}${t.legend?.length ? ` (zones: ${t.legend.join(' · ')})` : ''}:`);
          for (const r of t.rows.slice(0, 32)) SL.push(`  ${r.rk ?? '?'}. ${nm(r)}${d.teamIds.includes(r.id) ? ' ◀' : ''} ${rec(r)}`);
        }
        d.teamIds.forEach((tid, i) => {
          const list = (d.teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id).sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, 10);
          const rows = list.map(x => { const opp = x.homeTeamId === tid ? x.awayTeamId : x.homeTeamId, o = recOf[opp], gp = o ? o.w + o.l + (o.t || 0) : 0; return { r: resOf(x, tid).r, pct: gp ? (o.w + 0.5 * (o.t || 0)) / gp : null, rank: x.homeTeamId === tid ? x.awayTeamRank : x.homeTeamRank }; });
          const known = rows.filter(x => x.pct != null), parts = [];
          if (known.length >= 3) {
            parts.push(`opponents' average win rate ${Math.round(100 * avgOf(known.map(x => x.pct)))}% (${known.length} of ${rows.length} known)`);
            parts.push(`vs teams above .500: ${wdl(known.filter(x => x.pct > 0.5).map(x => x.r))} · vs .500 or below: ${wdl(known.filter(x => x.pct <= 0.5).map(x => x.r))}`);
          }
          if (/^ncaa/.test(sport)) { const rk = rows.filter(x => x.rank); parts.push(`vs ranked teams: ${rk.length ? wdl(rk.map(x => x.r)) : 'none played'}`); }
          if (parts.length) SL.push(`${tk(tid)} — schedule strength, last ${rows.length}: ${parts.join(' · ')}`);
        });
        if (SL.length) L.push(`\n# STANDINGS & STRENGTH OF SCHEDULE\n` + SL.join('\n'));
      }

      // scoring baseline: each side's scoring vs opponents like tonight's (college schedules are full of blowouts of small schools) + data coverage
      if (!solo) {
        const college = /^ncaa/.test(sport);
        const S = d.teamIds.map((tid, i) => {
          const list = (d.teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id).sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, 15);
          const by = { strong: [], mid: [], small: [] };
          for (const x of list) { const opp = x.homeTeamId === tid ? x.awayTeamId : x.homeTeamId, rank = x.homeTeamId === tid ? x.awayTeamRank : x.homeTeamRank; by[tierOf(opp, rank)].push(resOf(x, tid)); }
          return { n: list.length, by, all: list.map(x => resOf(x, tid)) };
        });
        const tonight = [tierOf(game.homeTeamId, game.homeTeamRank), tierOf(game.awayTeamId, game.awayTeamRank)]; // the tier of each side's opponent tonight
        const word = { strong: 'a strong opponent', mid: college ? 'an average or losing-record opponent' : 'a .500-or-worse opponent', small: 'a smaller program Real barely covers' };
        const fmt = rs => (rs.length ? `${rs.length}g ${f1(avgOf(rs.map(r => r.us)))}-${f1(avgOf(rs.map(r => r.them)))} (total ${f1(avgOf(rs.map(r => r.us + r.them)))})` : '—');
        const BL = d.teamIds.map((tid, i) => `${tk(tid)} — ${S[i].n} finished game${S[i].n === 1 ? '' : 's'} on Real this season: vs strong opponents ${fmt(S[i].by.strong)} · vs ${college ? 'average' : '.500-or-worse'} ${fmt(S[i].by.mid)}${college ? ` · vs smaller programs ${fmt(S[i].by.small)}` : ''} · all ${fmt(S[i].all)}`);
        const TYPICAL = { nba: 228, wnba: 165, ncaam: 145, ncaaw: 135, nfl: 44, ncaaf: 53, nhl: 6, mlb: 8.8, ncaabb: 11, soccer: 2.7 }[sport];
        const SPREAD = { nba: 18, wnba: 16, ncaam: 18, ncaaw: 18, nfl: 13, ncaaf: 16, nhl: 2.3, mlb: 4.3, ncaabb: 6, soccer: 1.6 }[sport];
        // each side's expected score: what it scores vs opponents like tonight's and what tonight's opponent allows vs teams like it,
        // weighted by how many games back each up, plus a little of its overall scoring and the sport's typical score (so one game can't swing it)
        const exp = d.teamIds.map((tid, i) => {
          const j = 1 - i, mine = S[i].by[tonight[i]], theirs = S[j].by[tonight[j]], w = [], v = [];
          if (mine.length) { w.push(mine.length); v.push(avgOf(mine.map(r => r.us))); }
          if (theirs.length) { w.push(theirs.length); v.push(avgOf(theirs.map(r => r.them))); }
          if (S[i].all.length) { w.push(1); v.push(avgOf(S[i].all.map(r => r.us))); }
          if (TYPICAL) { w.push(1); v.push(TYPICAL / 2); }
          const W = w.reduce((a, b) => a + b, 0);
          return W ? v.reduce((a, x, k) => a + x * w[k], 0) / W : null;
        });
        if (exp.every(v => v != null)) BL.push(`Baseline tonight (from results only): ${tk(A)} ${f1(exp[0])} – ${tk(H)} ${f1(exp[1])}, total ${f1(exp[0] + exp[1])}${TYPICAL ? ` · a typical ${sport.toUpperCase()} game totals about ${TYPICAL}` : ''}${SPREAD ? `, and totals land within about ±${SPREAD} of expectation in two of three games` : ''} · ${tk(A)} faces ${word[tonight[0]]}, ${tk(H)} faces ${word[tonight[1]]} · venue not included`);
        // relative strength on a common measure: both sides' average margin vs the same kind of opponent
        for (const tier of ['strong', 'mid', 'small']) {
          const a = S[0].by[tier], b = S[1].by[tier];
          if (a.length >= 2 && b.length >= 2) { const ma = avgOf(a.map(r => r.us - r.them)), mb = avgOf(b.map(r => r.us - r.them)); BL.push(`Common measure — margin vs ${tier === 'strong' ? 'strong opponents' : tier === 'mid' ? (college ? 'average opponents' : '.500-or-worse opponents') : 'smaller programs'}: ${tk(A)} ${ma >= 0 ? '+' : ''}${f1(ma)} a game (${a.length}g), ${tk(H)} ${mb >= 0 ? '+' : ''}${f1(mb)} (${b.length}g) → ${tk(ma >= mb ? A : H)} about ${f1(Math.abs(ma - mb))} better on neutral terms`); break; }
        }
        // (1.26) college: conference and non-conference games apart (both team objects' conference, from Real's season-feed rows — read for
        // teams, ids, scores and days only, never the rows' lines), and which kind tonight is
        if (/^ncaa[mw]$/.test(sport)) try {
          const confOfT = t => (t && t.conference ? String(t.conference) : null), kindOf = x => { const a = confOfT(x.awayTeam), h = confOfT(x.homeTeam); return a && h && confKey(a) === confKey(h) ? a : null; };
          const tonightRow = gmeta[game.id] || game, tonightConf = kindOf(tonightRow) || kindOf(game);
          d.teamIds.forEach((tid, i) => {
            const seen = new Set(), rows = [...(d.teamFeeds?.[i]?.games || []), ...(d.teamData?.[i * 3 + 1]?.games || [])]
              .filter(x => x && x.id != null && x.id !== game.id && isEnded(x) && (game.season == null || x.season == null || x.season === game.season) && (x.homeTeamId === tid || x.awayTeamId === tid) && !seen.has(x.id) && seen.add(x.id));
            const conf = rows.filter(x => kindOf(x)), non = rows.filter(x => !kindOf(x)), name = conf.length ? kindOf(conf[0]) : tonightConf;
            const fmt = list => { const rs = list.map(x => resOf(x, tid)), h1 = list.map(x => d.flow?.sums?.[x.id]?.tl?.[8]).filter(t => Array.isArray(t)).map(t => t[0] + t[1]); return `${f1(avgOf(rs.map(r => r.us)))}-${f1(avgOf(rs.map(r => r.them)))} (${(x => (x >= 0 ? '+' : '') + f1(x))(avgOf(rs.map(r => r.us - r.them)))}, total ${f1(avgOf(rs.map(r => r.us + r.them)))}${h1.length ? `, 1st half ${f1(avgOf(h1))}` : ''})`; };
            if (conf.length >= 4 && non.length >= 4) BL.push(`${tk(tid)} — non-conference (${non.length}): ${fmt(non)} · ${name} (${conf.length}): ${fmt(conf)}${tonightConf ? ` → tonight is a ${tonightConf} game: lean on the conference row` : ' → tonight is a non-conference game'}`);
            else if (conf.length) BL.push(`${tk(tid)} — conference play: ${conf.length} game${conf.length === 1 ? '' : 's'} so far — not enough yet to set apart from its ${non.length} non-conference game${non.length === 1 ? '' : 's'}`);
          });
        } catch (e) { note('A reading section crashed', `SCORING BASELINE & DATA COVERAGE (conference rows): ${errLine(e)}`); }
        d.teamIds.forEach((tid, i) => { if (S[i].n <= 2) BL.push(`⚠ DATA COVERAGE: Real has only ${S[i].n} finished game${S[i].n === 1 ? '' : 's'} for ${tk(tid)} this season${college ? ' — usually a smaller program Real barely tracks' : ''}. Lean on the opponent's results vs similar teams and the typical total, keep ranges wide, and flag it in risks.`); });
        L.push(`\n# SCORING BASELINE & DATA COVERAGE (start projected_points here, then adjust)\n` + BL.join('\n'));
      }

      // with / without: recent games a side played without a key player, and how teammates' numbers moved
      const WW = { nba: ['min', 'pts', 'reb', 'ast', '3fg'], wnba: ['min', 'pts', 'reb', 'ast', '3fg'], ncaam: ['min', 'pts', 'reb', 'ast', '3fg'], ncaaw: ['min', 'pts', 'reb', 'ast', '3fg'], nfl: ['tgt', 'rec', 'reyds', 'car', 'ruyds', 'pyds'], ncaaf: ['rec', 'reyds', 'car', 'ruyds', 'pyds'], nhl: ['toi', 'sog', 'pts'], soccer: ['min', 'sot', 'xG', 'goal'] }[sport];
      if (WW) {
        const WL = [];
        for (const tid of d.teamIds) {
          const ids = teamGames(tid);
          if (ids.length < 3) continue;
          const playedIn = {}, stat = {}, weight = {}, names = {}, posN = {}, most = {};
          for (const id of ids) {
            const set = (playedIn[id] = new Set());
            for (const b of d.deep[id].playerBoxScores || []) {
              if (b.teamId !== tid || !appeared(b)) continue;
              const bpos = String(b.position || b.player?.position || '');
              { const pid0 = pidOf(b), mn = toMin(statMap(b.statValues).min ?? b.minutes); if (bpos) ((posN[pid0] ||= {})[bpos[0].toUpperCase()] = (posN[pid0]?.[bpos[0].toUpperCase()] || 0) + 1); if (Number.isFinite(mn)) most[pid0] = Math.max(most[pid0] || 0, mn); }
              if ((sport === 'nhl' || sport === 'soccer') && /^G(K)?$/i.test(bpos)) continue;
              if ((sport === 'nfl' || sport === 'ncaaf') && bpos && !/^(QB|RB|FB|WR|TE)$/i.test(bpos)) continue;
              const pid = pidOf(b); set.add(pid); names[pid] ||= pname(b.player);
              const m = statMap(b.statValues);
              (stat[pid] ||= {})[id] = Object.fromEntries(WW.map(k => [k, k === 'toi' || k === 'min' ? toMin(m[k] ?? b.minutes) : firstNum(m[k])]));
              weight[pid] = (weight[pid] || 0) + Math.max(0, +b.value || 0) + 0.01;
            }
          }
          const regulars = Object.keys(weight).map(Number).sort((a, b) => weight[b] - weight[a]).slice(0, 8);
          const keyIds = new Set((d.key || []).filter(p => p.teamId === tid).map(p => p.id));
          const hurt = (d.players?.players || []).filter(p => p.teamId === tid && p.injuryStatus && !/^active$/i.test(p.injuryStatus) && !((sport === 'nhl' || sport === 'soccer') && /^G(K)?$/i.test(p.position || '')) && !((sport === 'nfl' || sport === 'ncaaf') && p.position && !/^(QB|RB|FB|WR|TE)$/i.test(p.position)) && (regulars.includes(p.id) || keyIds.has(p.id)));
          const subjects = new Map();
          for (const p of hurt) subjects.set(p.id, { id: p.id, name: pname(p), status: p.injuryStatus });
          for (const pid of regulars) if (!subjects.has(pid) && ids.some(id => !playedIn[id].has(pid))) subjects.set(pid, { id: pid, name: names[pid], status: null });
          const subj = [...subjects.values()].sort((a, b) => (weight[b.id] || 0) - (weight[a.id] || 0)).slice(0, 4);
          // (1.26) the missing-man share-out (basketball): a player Out or Doubtful tonight with at most one game without him on file — the
          // commonest case, a fresh injury — gets a role split of his minutes: his own position first, then the next one, by each teammate's
          // usual minutes and never past the most he has played; two out, the one with the most minutes first
          const split = {};
          if (HOOPS.has(sport)) try {
            const outNow = pid => { const p = (d.players?.players || []).find(q => q.id === pid); return !!p && /^out\b|doubtful/i.test(p.injuryStatus || ''); };
            const av = (pid, list, k) => avgOf(list.map(id => stat[pid]?.[id]?.[k]).filter(v => v != null && Number.isFinite(v)));
            const grp = pid => Object.entries(posN[pid] || {}).sort((x, y) => y[1] - x[1])[0]?.[0] || String((d.players?.players || []).find(q => q.id === pid)?.position || '?')[0].toUpperCase();
            const due = subj.map(sj => ({ sj, withIt: ids.filter(id => playedIn[id].has(sj.id)), without: ids.filter(id => !playedIn[id].has(sj.id)) }))
              .filter(x => x.sj.status && /^out\b|doubtful/i.test(x.sj.status) && x.without.length <= 1 && x.withIt.length >= 2)
              .map(x => ({ ...x, M: av(x.sj.id, x.withIt, 'min') })).filter(x => x.M >= (/^ncaa/.test(sport) ? 12 : 15)).sort((a, b) => b.M - a.M);
            const rc = Object.keys(weight).map(Number).filter(pid => ids.filter(id => playedIn[id].has(pid)).length >= ids.length / 2 && !outNow(pid) && !due.some(x => x.sj.id === pid))
              .map(pid => { const m = av(pid, ids.filter(id => playedIn[id].has(pid)), 'min'); return { pid, g: grp(pid), m, room: Math.max(0, (most[pid] || 0) - m), got: 0 }; }).filter(r => Number.isFinite(r.m) && r.m > 0);
            const ORDER = { G: ['G', 'F', 'C'], C: ['C', 'F', 'G'], F: ['F', 'CG'] };
            for (const x of due) {
              const g0 = grp(x.sj.id), give = {}, steps = ORDER[g0] || [];
              let left = x.M;
              for (const step of [...steps, 'GFC?']) { // a group (or two together, split by minutes), then everyone left
                let pool = rc.filter(r => step.includes(r.g) && r.room > 0.01);
                while (left > 0.01 && pool.length) {
                  const tot = pool.reduce((a, r) => a + r.m, 0); let used = 0;
                  for (const r of pool) { const want = (left * r.m) / tot, g = Math.min(want, r.room); r.room -= g; r.m += g; give[r.pid] = (give[r.pid] || 0) + g; used += g; }
                  left -= used; pool = pool.filter(r => r.room > 0.01); if (used < 1e-6) break;
                }
              }
              const P0 = av(x.sj.id, x.withIt, 'pts'), R0 = av(x.sj.id, x.withIt, 'reb'), A0 = av(x.sj.id, x.withIt, 'ast');
              const per = (pid, k) => { const w = ids.filter(id => playedIn[id].has(pid) && playedIn[id].has(x.sj.id)), mm = w.reduce((a, id) => a + (stat[pid]?.[id]?.min || 0), 0); return mm > 0 ? w.reduce((a, id) => a + (stat[pid]?.[id]?.[k] || 0), 0) / mm : 0; };
              const recv = Object.entries(give).map(([pid, g]) => ({ pid: +pid, g })).filter(r => r.g >= 2).sort((a, b) => b.g - a.g);
              const cov = k => recv.reduce((a, r) => a + per(r.pid, k) * r.g, 0);
              const gave = Object.values(give).reduce((a, v) => a + v, 0);
              split[x.sj.id] = `role split of his ${f1(x.M)} min (${g0}): ${recv.length ? recv.map(r => `${names[r.pid]} +${f1(r.g)} min (≈ +${f1(per(r.pid, 'pts') * r.g)} pts, +${f1(per(r.pid, 'reb') * r.g)} reb, +${f1(per(r.pid, 'ast') * r.g)} ast, ${grp(r.pid)})`).join(', ') : 'no teammate has the room'}${x.M - gave >= 0.5 ? ` · ≈${f1(x.M - gave)} min to players outside the rotation` : ''} · covers ${f1(cov('pts'))} of his ${f1(P0)} pts, ${f1(cov('reb'))} of ${f1(R0)} reb, ${f1(cov('ast'))} of ${f1(A0)} ast — the rest goes to usage (more shots for the starters) or is lost (lost rebounds partly to the opponent's offensive boards) (estimated from roles${x.without.length ? '' : ' (no games without him on file)'} — the coach may change the shape instead)`;
            }
          } catch (e) { note('A reading section crashed', `WITH / WITHOUT (role split): ${errLine(e)}`); }
          for (const sj of subj) {
            const without = ids.filter(id => !playedIn[id].has(sj.id)), withIt = ids.filter(id => playedIn[id].has(sj.id));
            if (split[sj.id] && !without.length) { WL.push(`${tk(tid)} without ${sj.name} (${sj.status} tonight): no game without him among the last ${ids.length} read in full — ${split[sj.id]}`); continue; }
            if (!without.length) continue;
            if (!withIt.length) { WL.push(`${tk(tid)} without ${sj.name}${sj.status ? ` (${sj.status} tonight)` : ''}: has missed all of the last ${ids.length}, so their recent form already reflects his absence`); continue; }
            const team = list => { const rs = list.map(id => resOf(gmeta[id], tid)); return `${wdl(rs.map(x => x.r))} (avg ${f1(avgOf(rs.map(x => x.us)))}-${f1(avgOf(rs.map(x => x.them)))})`; };
            const mates = Object.keys(weight).map(Number).filter(pid => pid !== sj.id).sort((a, b) => weight[b] - weight[a]).slice(0, 5).map(pid => {
              const av = (list, k) => avgOf(list.map(id => stat[pid]?.[id]?.[k]).filter(v => v != null && Number.isFinite(v)));
              const parts = WW.map(k => { const a = av(without, k), b = av(withIt, k); return a == null || b == null ? null : `${k} ${f1(a)} vs ${f1(b)}`; }).filter(Boolean);
              return parts.length ? `${names[pid]}: ${parts.join(', ')}` : null;
            }).filter(Boolean);
            WL.push(`${tk(tid)} without ${sj.name}${sj.status ? ` (${sj.status} tonight)` : ''}: missed ${without.length} of the last ${ids.length}${split[sj.id] ? ' (one game — read loosely)' : ''} — team ${team(without)} without him vs ${team(withIt)} with him${mates.length ? `\n  teammates without → with: ${mates.join(' | ')}` : ''}${split[sj.id] ? `\n  ${split[sj.id]}` : ''}`);
          }
        }
        if (WL.length) L.push(`\n# WITH / WITHOUT (recent games each side played without a key player, and how teammates' numbers moved${HOOPS.has(sport) ? '; in basketball, a player out tonight with no game without him on file gets a role split of his minutes — an estimate from positions and minutes' : ''})\n` + WL.join('\n'));
      }

      // basketball: pace, efficiency and the four factors from the box scores
      if (HOOPS.has(sport)) {
        const PL = [], SIDE = {};
        // (1.26) each game's possessions, ratings and turnovers / free throws are kept (SIDE) for the schedule-adjusted ratings and the MATCHUP
        // line; an opponent's strength is its standings record (regressed: (w + 4) / (games + 8)) — never a line
        const SCALE = { nba: 30, wnba: 30, ncaam: 40, ncaaw: 45 }[sport], HCA = HOOPS_MODEL[sport]?.home || 0, sgn = v => (v >= 0 ? '+' : '') + v.toFixed(1), f2 = v => f1(v, 2);
        for (const tid of d.teamIds) {
          let n = 0; const s = { P: 0, myP: 0, oP: 0, pts: 0, opts: 0, fgm: 0, fga: 0, tpm: 0, fta: 0, oreb: 0, dreb: 0, to: 0, ofgm: 0, ofga: 0, otpm: 0, ofta: 0, ooreb: 0, odreb: 0, oto: 0, pot: 0 }, rows = [];
          for (const id of teamGames(tid)) {
            const [me, op] = sideBox(d.deep[id], tid);
            if (!me || !op) continue;
            const a = hoopsBox(me), b = hoopsBox(op);
            if (!a.fga || !b.fga) continue;
            const poss = hoopsPoss;
            n++; s.P += (poss(a) + poss(b)) / 2; s.myP += poss(a); s.oP += poss(b);
            s.pts += 2 * a.fgm + a.tpm + a.ftm; s.opts += 2 * b.fgm + b.tpm + b.ftm; s.pot += a.pot;
            for (const k of ['fgm', 'fga', 'tpm', 'fta', 'oreb', 'dreb', 'to']) { s[k] += a[k]; s['o' + k] += b[k]; }
            const x = gmeta[id];
            rows.push({ id, home: x?.homeTeamId === tid, opp: x ? (x.homeTeamId === tid ? x.awayTeamId : x.homeTeamId) : null, P: (poss(a) + poss(b)) / 2, pts: 2 * a.fgm + a.tpm + a.ftm, opts: 2 * b.fgm + b.tpm + b.ftm });
          }
          if (n < 2) continue;
          const pc = v => `${(100 * v).toFixed(1)}%`;
          // schedule-adjusted ratings: each game's ratings moved by half the opponent's strength (net per 100) and by half the home edge
          let adj = null, adjTxt = '';
          try {
            const known = rows.filter(r => r.opp != null && recAll[r.opp] && recAll[r.opp].w + recAll[r.opp].l + (recAll[r.opp].t || 0) > 0);
            if (SCALE && known.length >= 6) {
              let O = 0, D = 0, W = 0, wr = 0;
              for (const r of known) {
                const o = recAll[r.opp], gp = o.w + o.l + (o.t || 0), net = ((o.w + 4) / (gp + 8) - 0.5) * SCALE, h = (HCA * 100) / r.P, side = r.home ? -1 : 1;
                O += ((100 * r.pts) / r.P + net / 2 + (side * h) / 2) * r.P; D += ((100 * r.opts) / r.P - net / 2 - (side * h) / 2) * r.P; W += r.P; wr += (o.w + 0.5 * (o.t || 0)) / gp;
              }
              adj = { O: O / W, D: D / W };
              const raw = (100 * (s.pts - s.opts)) / s.P, an = adj.O - adj.D, dif = raw - an;
              adjTxt = ` · net ${sgn(raw)} raw → ${sgn(an)} adjusted for opponents (their win rate ${(wr / known.length).toFixed(2).replace(/^0/, '')} on average, ${rows.filter(r => r.home).length} home games)${dif >= 2 ? ` — schedule-inflated by ${dif.toFixed(1)}` : dif <= -2 ? ` — schedule-deflated by ${(-dif).toFixed(1)}` : ''}`;
            } else if (SCALE) adjTxt = ` (${known.length} of ${n} opponents' records known — not adjusted)`;
          } catch (e) { note('A reading section crashed', `PACE & EFFICIENCY (adjusted ratings): ${errLine(e)}`); }
          SIDE[tid] = { n, s, rows, adj };
          PL.push(`${tk(tid)} — last ${n}: pace ${(s.P / n).toFixed(1)} possessions/game · offensive rating ${(100 * s.pts / s.P).toFixed(1)} · defensive rating ${(100 * s.opts / s.P).toFixed(1)} · net ${(100 * (s.pts - s.opts) / s.P).toFixed(1)} · four factors (own / allowed): eFG ${pc((s.fgm + 0.5 * s.tpm) / s.fga)} / ${pc((s.ofgm + 0.5 * s.otpm) / s.ofga)}, turnover rate ${pc(s.to / s.myP)} / ${pc(s.oto / s.oP)}, off. rebound rate ${pc(s.oreb / (s.oreb + s.odreb))} / ${pc(s.ooreb / (s.ooreb + s.dreb))}, free-throw rate ${(s.fta / s.fga).toFixed(2)} / ${(s.ofta / s.ofga).toFixed(2)}${adjTxt}`);
        }
        // (1.26) MATCHUP tonight: possessions from both sides' pace (by venue), each offence against the other side's defence, turnovers and
        // free throws expected — a second estimate beside the SCORING MODEL, and the base for turnovers and free throws in team_stats
        try {
          const lg = lgHoops(sport, d), [A, H] = [game.awayTeamId, game.homeTeamId], a = SIDE[A], h = SIDE[H];
          if (lg && a && h && a.n >= 4 && h.n >= 4) {
            const paceOf = (x, home) => { const v = x.rows.filter(r => r.home === home), raw = v.length >= 4 ? v.reduce((q, r) => q + r.P, 0) / v.length : x.s.P / x.n; return { v: x.n < 6 ? 0.7 * raw + 0.3 * lg.pace : raw, where: v.length >= 4 ? (home ? ' (its home games)' : ' (its road games)') : '' }; };
            const pa = paceOf(a, false), ph = paceOf(h, true), poss = (pa.v * ph.v) / lg.pace, both = !!(a.adj && h.adj);
            const rtg = x => (both ? x.adj : { O: (100 * x.s.pts) / x.s.P, D: (100 * x.s.opts) / x.s.P });
            const RA = rtg(a), RH = rtg(h), hh = ((HCA / 2) * 100) / poss, oA = (RA.O * RH.D) / lg.rtg - hh, oH = (RH.O * RA.D) / lg.rtg + hh;
            const ptA = (poss * oA) / 100, ptH = (poss * oH) / 100, T = ptA + ptH;
            const share1 = avgOf([A, H].flatMap(t => (d.flow?.perTeam?.[t] || []).map(id => d.flow?.sums?.[id]).filter(sm => wholeTl(sm) && (sm.a === t || sm.h === t)).map(sm => (sm.tl[8][0] + sm.tl[8][1]) / (sm.tl[16][0] + sm.tl[16][1]))));
            const shr = (r, n) => (n < 6 ? 0.6 * r + 0.4 * lg.tor : r), torA = shr(a.s.to / a.s.myP, a.n), torH = shr(h.s.to / h.s.myP, h.n), fA = shr(h.s.oto / h.s.oP, h.n), fH = shr(a.s.oto / a.s.oP, a.n);
            const tA = ((torA * fA) / lg.tor) * poss, tH = ((torH * fH) / lg.tor) * poss;
            const potA = a.s.pot > 0 && a.s.oto > 0 ? a.s.pot / a.s.oto : null, potH = h.s.pot > 0 && h.s.oto > 0 ? h.s.pot / h.s.oto : null; // (points a side scores per turnover it forces; college boxes carry none)
            const ftA = (((a.s.fta / a.s.myP) * (h.s.ofta / h.s.oP)) / lg.ftp) * poss, ftH = (((h.s.fta / h.s.myP) * (a.s.ofta / a.s.oP)) / lg.ftp) * poss;
            const M = d.model?.pre?.final, coll = (t, tor) => (t >= 1.15 * tor * poss ? ' — a turnover collision' : '');
            PL.push(`MATCHUP tonight${both ? ' (schedule-adjusted ratings)' : ''}: pace ${tk(A)} ${f1(pa.v)}${pa.where} × ${tk(H)} ${f1(ph.v)}${ph.where} ÷ league ${f1(lg.pace)} → ${f1(poss)} possessions · ${tk(A)} offence ${f1(RA.O)} vs ${tk(H)}'s defence ${f1(RH.D)} → ${f1(oA)} (away −${f1(hh)}), ${tk(H)} ${f1(RH.O)} vs ${tk(A)}'s ${f1(RA.D)} → ${f1(oH)} (home +${f1(hh)}) → ${tk(A)} ${f1(ptA)} – ${tk(H)} ${f1(ptH)}, total ${f1(T)}${Number.isFinite(share1) ? ` (1st half ~${f1(T * share1)}, 2nd ~${f1(T * (1 - share1))} by their timelines)` : ''}${Number.isFinite(M) ? ` (SCORING MODEL ${f1(M)})` : ''}`
              + ` · turnovers ${tk(A)} ${f1(tA)} (${tk(H)} forces ${f2(fA / lg.tor)}× the league)${coll(tA, torA)}, ${tk(H)} ${f1(tH)} (${tk(A)} forces ${f2(fH / lg.tor)}×)${coll(tH, torH)}${potA != null || potH != null ? ` → points off turnovers ${tk(A)} ${potA != null ? f1(tH * potA) : '-'}, ${tk(H)} ${potH != null ? f1(tA * potH) : '-'}` : ''} · free throws tried ${tk(A)} ${f1(ftA)}, ${tk(H)} ${f1(ftH)}`
              + (Number.isFinite(M) && Math.abs(T - M) >= 6 ? ` — this and the SCORING MODEL differ by ${f1(Math.abs(T - M))} on the total: say in key_factors which you trust and why` : ''));
          }
        } catch (e) { note('A reading section crashed', `PACE & EFFICIENCY (matchup): ${errLine(e)}`); }
        if (PL.length) L.push(`\n# PACE & EFFICIENCY (per 100 possessions, computed from the recent box scores; adjusted for the opponents' records when 6+ are known; the MATCHUP line multiplies the two sides together — possessions, each offence against the other's defence, turnovers and free throws expected)\n` + PL.join('\n'));
      }

      // minutes / ice time / role trend for the key players
      const MIN_KEY = HOOPS.has(sport) || sport === 'soccer' ? 'min' : sport === 'nhl' ? 'toi' : null;
      if (MIN_KEY) {
        const ML = [];
        (d.key || []).forEach((p, i) => {
          const games = (d.feeds?.[i]?.playerBoxScores || []).filter(b => b.played !== false).slice(0, 10);
          const mins = games.map(b => toMin(statMap(b.statValues)[MIN_KEY] ?? b.minutes)).filter(v => v != null && Number.isFinite(v));
          if (mins.length < 4) return;
          const l3 = avgOf(mins.slice(0, 3)), rest = avgOf(mins.slice(3));
          const starts = games.filter(b => b.started === 1 || b.started === true).length, hasStart = starts > 0;
          ML.push(`${pname(p)} (${tk(p.teamId)}): ${sport === 'soccer' ? `last 5: ${mins.slice(0, 5).map(v => Math.round(v)).join(' ')} min · ` : ''}last 3 ${f1(l3)} vs previous ${mins.length - 3} ${f1(rest)}${Math.abs(l3 - rest) >= 3 ? (l3 > rest ? ' ↑ more' : ' ↓ less') : ''}${hasStart ? ` · started ${starts}/${games.length}` : ''}`);
        });
        if (ML.length) L.push(`\n# ${MIN_KEY === 'toi' ? 'ICE TIME' : 'MINUTES'} & ROLE TREND (last 3 games vs the ones before; ↑↓ = a change of 3+)\n` + ML.join('\n'));
      }

      // football: usage trend (NFL snaps/routes/air yards from Real's advanced stats) + per-play efficiency
      if (sport === 'nfl' || sport === 'ncaaf') {
        const UL = [];
        (d.key || []).forEach((p, i) => {
          const games = (d.feeds?.[i]?.playerBoxScores || []).filter(b => b.played !== false).slice(0, 10);
          if (games.length < 3) return;
          const val = (b, k) => firstNum({ ...statMap(b.statValues), ...statMap(b.advancedStatValues) }[k]);
          const keys = ['osnp', 'rout', 'tgt', 'car', 'rec', 'rair%', 'ruyoe', 'pup%'].filter(k => { const vs = games.map(b => val(b, k)).filter(v => v != null); return vs.length && (/%|oe$/.test(k) || vs.reduce((a, b) => a + b, 0) / vs.length >= 0.5) && !(k === 'rec' && sport === 'nfl'); });
          if (!keys.length) return;
          UL.push(`${pname(p)} (${tk(p.teamId)} ${p.position || ''}): ` + keys.map(k => { const vs = games.map(b => val(b, k)).filter(v => v != null); return `${k} ${f1(avgOf(vs.slice(0, 3)))} last 3 vs ${f1(avgOf(vs))} last ${vs.length}`; }).join(', '));
        });
        if (UL.length) L.push(`\n# USAGE TREND (${sport === 'nfl' ? 'osnp = offensive snaps, rout = routes run, tgt = targets, car = carries, rair% = share of team air yards, ruyoe = rush yards over expected, pup% = QB pressured %' : 'targets and carries'})\n` + UL.join('\n'));
        const EL = [], PV = {}, college = sport === 'ncaaf';
        // (pass attempts and carries of one side in one box: plays = the two together)
        const passRun = (full, team) => (full.playerBoxScores || []).filter(b => b.teamId === team).reduce((acc, b) => { const m = statMap(b.statValues); acc[0] += (parseStat(m['c/att']) || [0, 0])[1] || 0; acc[1] += firstNum(m.car) || 0; return acc; }, [0, 0]);
        for (const tid of d.teamIds) {
          let n = 0; const s = { yds: 0, plays: 0, oyds: 0, oplays: 0, to: 0, oto: 0, pts: 0, opts: 0, pa: 0, ca: 0 }, byT = {};
          for (const id of teamGames(tid)) {
            const full = d.deep[id], [me, op] = sideBox(full, tid);
            if (!me || !op) continue;
            const [pa, ca] = passRun(full, tid), a = pa + ca, b = passRun(full, op.teamId).reduce((x, y) => x + y, 0);
            if (!a || !b) continue;
            const mm = statMap(me.statValues), om = statMap(op.statValues), r = resOf(gmeta[id], tid);
            n++; s.yds += firstNum(mm.yds) || 0; s.oyds += firstNum(om.yds) || 0; s.plays += a; s.oplays += b; s.to += firstNum(mm.to) || 0; s.oto += firstNum(om.to) || 0; s.pts += r.us; s.opts += r.them; s.pa += pa; s.ca += ca;
            if (college) { const x = gmeta[id], home = x.homeTeamId === tid, tr = tierOf(home ? x.awayTeamId : x.homeTeamId, home ? x.awayTeamRank : x.homeTeamRank), q = (byT[tr] ||= { n: 0, yds: 0, plays: 0, oyds: 0, oplays: 0 }); q.n++; q.yds += firstNum(mm.yds) || 0; q.plays += a; q.oyds += firstNum(om.yds) || 0; q.oplays += b; } // (an opponent's tier from the teams and its rank only — never the row's lines)
          }
          if (n < 2) continue;
          const tm = (s.oto - s.to) / n;
          EL.push(`${tk(tid)} — last ${n}: yards/play ${(s.yds / s.plays).toFixed(2)} (allowed ${(s.oyds / s.oplays).toFixed(2)}) · plays/game ${(s.plays / n).toFixed(1)} (opponents ${(s.oplays / n).toFixed(1)}) · points/play ${(s.pts / s.plays).toFixed(3)} (allowed ${(s.opts / s.oplays).toFixed(3)}) · turnover margin ${tm >= 0 ? '+' : ''}${tm.toFixed(1)}/game`);
          PV[tid] = { n, ppg: s.plays / n, opg: s.oplays / n, pa: s.pa, ca: s.ca, ypp: s.yds / s.plays };
          // (1.26) college: yards a play for and against by the kind of opponent (SCORING BASELINE's tiers), tiers with 2+ games
          if (college) try {
            const NM = { strong: 'strong', mid: 'average', small: 'smaller programs' }, op = d.teamIds.find(t => t !== tid), opHome = op === game.homeTeamId;
            const rows = ['strong', 'mid', 'small'].filter(k => byT[k]?.n >= 2 && byT[k].plays > 0 && byT[k].oplays > 0).map(k => `vs ${NM[k]} (${byT[k].n}g) ${(byT[k].yds / byT[k].plays).toFixed(1)} yds a play, allowed ${(byT[k].oyds / byT[k].oplays).toFixed(1)}`);
            if (rows.length >= 2) EL[EL.length - 1] += `\n  by opponent: ${rows.join(' · ')} — tonight it faces ${(t => (t === 'mid' ? 'an average' : `a ${NM[t]}`))(tierOf(op, opHome ? game.homeTeamRank : game.awayTeamRank))} opponent`.replace('a smaller programs opponent', 'a smaller program');
          } catch (e) { note('A reading section crashed', `PER-PLAY EFFICIENCY (by opponent): ${errLine(e)}`); }
        }
        // (1.26) tonight's plays from both sides' tempo: its plays a game × the other side's opponents' plays a game ÷ the league's (every
        // team in every game read in full, 10+ team-games; else NFL 61, college 70), and its pass rate on them before the game script
        try {
          const [A0, H0] = d.teamIds;
          if (PV[A0] && PV[H0]) {
            const tg = []; for (const [id, full] of Object.entries(d.deep || {})) { if (+id === game.id) continue; for (const tb of full?.gameBoxScore?.teamBoxScores || []) { const p2 = passRun(full, tb.teamId).reduce((x, y) => x + y, 0); if (p2 > 0) tg.push(p2); } }
            const lg = tg.length >= 10 ? avgOf(tg) : college ? 70 : 61, src = tg.length >= 10 ? `${f1(lg)} typical in every game read (${tg.length} team-games)` : `${lg} typical (${college ? 'college' : 'NFL'})`;
            for (const [me, op] of [[A0, H0], [H0, A0]]) {
              const P = PV[me], x = (P.ppg * PV[op].opg) / lg, pr = P.pa / Math.max(1, P.pa + P.ca);
              EL.push(`${tk(me)} plays tonight ≈ ${f1(x)} (its ${f1(P.ppg)} a game × ${tk(op)}'s opponents ${f1(PV[op].opg)} / ${src}) · passes on ${Math.round(100 * pr)}% → ≈ ${f1(x * pr)} throws, ${f1(x * (1 - pr))} runs before the game script · × its ${P.ypp.toFixed(2)} yards a play ≈ ${Math.round(x * P.ypp)} yards`);
            }
          }
        } catch (e) { note('A reading section crashed', `PER-PLAY EFFICIENCY (plays tonight): ${errLine(e)}`); }
        if (EL.length) L.push(`\n# PER-PLAY EFFICIENCY (plays = pass attempts + carries; tonight's plays from both sides' tempo — × yards a play for team yards, × the pass rate for throws and runs${college ? '; by opponent: yards a play against each kind of opponent' : ''})\n` + EL.join('\n'));
      }

      // hockey: goalies, special teams and shooting/save luck
      if (sport === 'nhl') {
        const GL = [];
        for (const tid of d.teamIds) {
          const ids = teamGames(tid).slice().reverse();
          const gz = {}; let prev = null, n = 0;
          const s = { ppg: 0, ppo: 0, oppg: 0, oppo: 0, gf: 0, ga: 0, sog: 0, osog: 0 };
          for (const id of ids) {
            const full = d.deep[id], x = gmeta[id], day = new Date(x.dateTime), b2b = prev && (day - prev) / 864e5 < 1.6; prev = day;
            const goalies = (full.playerBoxScores || []).filter(b => b.teamId === tid && statMap(b.statValues)['sv%'] != null);
            const st = goalies.slice().sort((a, b) => (toMin(statMap(b.statValues).toi) || 0) - (toMin(statMap(a.statValues).toi) || 0))[0];
            if (st) {
              const ss = parseStat(statMap(st.statValues)['sv/s']) || [0, 0], r = (gz[pidOf(st)] ||= { name: pname(st.player), starts: 0, sv: 0, sh: 0, b2b: 0, last: null });
              r.starts++; r.sv += ss[0]; r.sh += ss[1]; if (b2b) r.b2b++; r.last = x.day || String(x.dateTime || '').slice(0, 10);
            }
            const [me, op] = sideBox(full, tid);
            if (me && op) {
              const mm = statMap(me.statValues), om = statMap(op.statValues), ppo = firstNum(mm.ppo) || 0, oppo = firstNum(om.ppo) || 0, r = resOf(x, tid);
              s.ppo += ppo; s.ppg += Math.round(((firstNum(mm['pp%']) || 0) * ppo) / 100); s.oppo += oppo; s.oppg += Math.round(((firstNum(om['pp%']) || 0) * oppo) / 100);
              s.sog += firstNum(mm.sog) || 0; s.osog += firstNum(om.sog) || 0; s.gf += r.us; s.ga += r.them; n++;
            }
          }
          const gl = Object.values(gz).sort((a, b) => b.starts - a.starts).map(r => `${r.name} ${r.starts} start${r.starts > 1 ? 's' : ''}, save ${r.sh ? (r.sv / r.sh).toFixed(3).replace(/^0/, '') : '-'}, ${((r.sh - r.sv) / r.starts).toFixed(2)} goals against/start${r.b2b ? `, ${r.b2b} on back-to-backs` : ''}, last start ${r.last}`);
          if (gl.length) GL.push(`${tk(tid)} goalies (last ${ids.length}): ${gl.join(' · ')}`);
          if (n >= 2) GL.push(`  ${tk(tid)} special teams & luck (last ${n}): power play ${s.ppg}/${s.ppo} (${s.ppo ? Math.round((100 * s.ppg) / s.ppo) : 0}%), penalty kill ${s.oppo ? Math.round(100 * (1 - s.oppg / s.oppo)) : 0}% (${s.oppo - s.oppg}/${s.oppo}), shots ${(s.sog / n).toFixed(1)}-${(s.osog / n).toFixed(1)} per game, shooting ${s.sog ? ((100 * s.gf) / s.sog).toFixed(1) : '-'}%, save ${s.osog ? (100 * (1 - s.ga / s.osog)).toFixed(1) : '-'}% → PDO ${s.sog && s.osog ? ((100 * s.gf) / s.sog + 100 * (1 - s.ga / s.osog)).toFixed(1) : '-'} (100 = neutral; far above 100 tends to cool off, far below tends to bounce back)`);
        }
        if (GL.length) L.push(`\n# GOALIES, SPECIAL TEAMS & LUCK\n` + GL.join('\n'));
      }

      // baseball: starting pitchers and rotation, bullpen workload, runs at this park
      if (sport === 'mlb' || sport === 'ncaabb') {
        const PL2 = [];
        for (const tid of d.teamIds) {
          const ids = teamGames(tid).slice().reverse(), starts = [], pen = {};
          for (const id of ids) {
            const full = d.deep[id], x = gmeta[id];
            const pit = (full.playerBoxScores || []).filter(b => b.teamId === tid && statMap(b.statValues).ip != null);
            if (!pit.length) continue;
            const sp = pit.find(b => /^SP$/i.test(b.detail || '')) || pit.find(b => /^SP$/i.test(b.position || b.player?.position || '')) || pit[0];
            const m = statMap(sp.statValues), pc = parseStat(m['p-st']);
            starts.push({ day: x.day || String(x.dateTime || '').slice(0, 10), name: pname(sp.player), ip: m.ip, er: m.er, k: m.k, bb: m.bb, pc: pc ? pc[0] : null });
            const ago = (when - new Date(x.dateTime)) / 864e5;
            if (ago > 0 && ago <= 3.5) for (const b of pit) { if (b === sp) continue; const p2 = parseStat(statMap(b.statValues)['p-st']), r = (pen[pidOf(b)] ||= { name: pname(b.player), pitches: 0, apps: 0 }); r.pitches += p2 ? p2[0] : 0; r.apps++; }
          }
          if (starts.length) {
            PL2.push(`${tk(tid)} starting pitchers (oldest → newest): ` + starts.map(s => `${s.day} ${s.name} ${s.ip} IP, ${s.er} ER, ${s.k} K, ${s.bb} BB${s.pc ? `, ${s.pc} pitches` : ''}`).join(' | '));
            const rot = starts.slice(-5).map(s => s.name);
            if (rot.length === 5 && new Set(rot).size === 5) PL2.push(`  rotation over the last 5 starts: ${rot.join(' → ')} — next up in order would be ${rot[0]} (check the lineup and injuries)`);
          }
          const used = Object.values(pen).sort((a, b) => b.pitches - a.pitches);
          if (used.length) PL2.push(`  ${tk(tid)} bullpen, last 3 days: ${used.reduce((a, r) => a + r.pitches, 0)} relief pitches; ${used.slice(0, 6).map(r => `${r.name} ${r.pitches} pitches in ${r.apps} game${r.apps > 1 ? 's' : ''}`).join(', ')}`);
        }
        const tot = (list, f) => avgOf(list.filter(f).map(x => (+x.homeTeamScore || 0) + (+x.awayTeamScore || 0)));
        const hl = (d.teamData[4]?.games || []).filter(x => isEnded(x) && x.id !== game.id), al = (d.teamData[1]?.games || []).filter(x => isEnded(x) && x.id !== game.id);
        const park = tot(hl, x => x.homeTeamId === game.homeTeamId);
        if (park != null) PL2.push(`Runs per game, both teams: in ${tk(game.homeTeamId)} home games ${f1(park)} · ${tk(game.homeTeamId)} road games ${f1(tot(hl, x => x.awayTeamId === game.homeTeamId))} · ${tk(game.awayTeamId)} road games ${f1(tot(al, x => x.awayTeamId === game.awayTeamId))} · ${tk(game.awayTeamId)} home games ${f1(tot(al, x => x.homeTeamId === game.awayTeamId))}`);
        if (PL2.length) L.push(`\n# PITCHING STAFF & PARK (recent starters, rotation order, bullpen workload, scoring at this park)\n` + PL2.join('\n'));
      }

      // soccer: finishing and keeping luck (goals vs expected goals)
      if (sport === 'soccer') {
        const XL = [];
        for (const tid of d.teamIds) {
          let n = 0, gl = 0, xg = 0, ga = 0, xga = 0;
          for (const id of teamGames(tid)) {
            const [me, op] = sideBox(d.deep[id], tid);
            if (!me || !op) continue;
            const mm = statMap(me.statValues), om = statMap(op.statValues);
            if (mm.xG == null || om.xG == null) continue;
            n++; gl += firstNum(mm.goal) || 0; xg += firstNum(mm.xG) || 0; ga += firstNum(om.goal) || 0; xga += firstNum(om.xG) || 0;
          }
          const row = ST && Object.values(ST.tables || {}).flatMap(t => t.rows).find(r => r.id === tid && r.xg != null && r.gf != null && r.xgc != null && r.ga != null);
          const parts = [];
          if (row) parts.push(`season: scored ${row.gf} from ${row.xg.toFixed(1)} xG (${row.gf - row.xg >= 0 ? '+' : ''}${(row.gf - row.xg).toFixed(1)}), conceded ${row.ga} from ${row.xgc.toFixed(1)} xG against (${row.xgc - row.ga >= 0 ? '+' : ''}${(row.xgc - row.ga).toFixed(1)} better than expected)`);
          if (n >= 2) parts.push(`last ${n}: ${(gl / n).toFixed(2)} goals from ${(xg / n).toFixed(2)} xG a game, conceding ${(ga / n).toFixed(2)} from ${(xga / n).toFixed(2)} xG against`);
          if (parts.length) XL.push(`${tk(tid)} — ${parts.join(' · ')}`);
        }
        if (XL.length) L.push(`\n# FINISHING & KEEPING LUCK (goals vs expected goals; big gaps tend to even out)\n` + XL.join('\n'));
      }
    }

    // ---------- game flow: how each side's recent games unfolded period by period (slow starts, late surges, comebacks)
    {
      const K = Math.max(1, ((HALF_RULES[sport] || { p: 2 }).p) - 1); // periods before "the break" for this sport
      const sum = arr => arr.reduce((x, y) => x + y, 0);
      const avg = (arr, k) => (arr.length ? (sum(arr) / arr.length).toFixed(k) : '-');
      const flow = [];
      d.teamIds.forEach((tid, i) => {
        const games = (d.teamData[i * 3 + 1]?.games || []).filter(x => isEnded(x) && x.id !== game.id).sort((x, y) => new Date(y.dateTime) - new Date(x.dateTime)).slice(0, 10);
        if (sport === 'ufc') { // which round fights end in, and how often they go to the judges
          const t = { winR: {}, winDec: 0, lossR: {}, lossDec: 0 };
          for (const x of games) {
            const home = x.homeTeamId === tid, res = (home ? x.homeResult : x.awayResult) || '';
            const ctx = String(x.context || ''), dec = /\d{2}-\d{2}/.test(ctx) || /decision/i.test(ctx), rd = (/R(\d)/.exec(ctx) || [])[1];
            const won = res && !/^L|loss/i.test(res) && !/^D$|draw/i.test(res);
            if (dec) won ? t.winDec++ : t.lossDec++; else if (rd) { const m2 = won ? t.winR : t.lossR; m2['R' + rd] = (m2['R' + rd] || 0) + 1; }
          }
          const fmt = m2 => Object.entries(m2).sort().map(([r, c]) => `${r} ${c}`).join(', ') || 'none';
          if (games.length) flow.push(`${tk(tid)} — last ${games.length} fights: wins by finish (${fmt(t.winR)}), by decision ${t.winDec}; losses by finish (${fmt(t.lossR)}), by decision ${t.lossDec}`);
          return;
        }
        // Prefer the minute-by-minute feed (up to FLOW_GAMES games, this season + last); fall back to period lines of the games read in full.
        let rows = [];
        for (const id of d.flow?.perTeam?.[tid] || []) {
          const sm = d.flow.sums[id];
          if (!sm || sm.none || (sm.a !== tid && sm.h !== tid) || sm.cum.length - 1 <= K) continue;
          const home = sm.h === tid, me = home ? 1 : 0, op = 1 - me, side = home ? 'h' : 'a';
          const f = sm.lab.map((_, k) => sm.cum[k + 1][me] - sm.cum[k][me]), a = sm.lab.map((_, k) => sm.cum[k + 1][op] - sm.cum[k][op]);
          const us = sm.fin[me], them = sm.fin[op];
          rows.push({ labels: sm.lab, f, a, h1f: sm.cum[K][me], h1a: sm.cum[K][op], h2f: us - sm.cum[K][me], h2a: them - sm.cum[K][op], res: us > them ? 'W' : us < them ? 'L' : 'D',
            first: sm.first ? (sm.first === side ? 'us' : 'them') : null, lead: home ? sm.maxH : sm.maxA, deficit: home ? sm.maxA : sm.maxH,
            mo: (sm.mo || []).map(v => (v == null ? null : home ? v : -v)), ev: (sm.ev || []).map(e => ({ min: e[0], us: e[1] === side, p: e[2], q: e[4] })) });
        }
        const viaFeed = rows.length >= 3;
        if (!viaFeed) {
          rows = [];
          for (const x of games) {
            const per = (d.deep?.[x.id]?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null && !/^[a-z]$/i.test(String(q.label ?? '').trim())); // (not baseball's "H" / "E" rows)
            if (per.length <= K) continue;
            const home = x.homeTeamId === tid;
            const f = per.map(q => +(home ? q.homeTeamScore : q.awayTeamScore) || 0), a = per.map(q => +(home ? q.awayTeamScore : q.homeTeamScore) || 0);
            const us = home ? x.homeTeamScore : x.awayTeamScore, them = home ? x.awayTeamScore : x.homeTeamScore;
            rows.push({ labels: per.map(q => q.label), f, a, h1f: sum(f.slice(0, K)), h1a: sum(a.slice(0, K)), h2f: sum(f.slice(K)), h2a: sum(a.slice(K)), res: us > them ? 'W' : us < them ? 'L' : 'D' });
          }
        }
        if (!rows.length) return;
        const n2 = rows.length, reg = PERIODS[sport] || 0;
        const labels = (rows.find(r => !reg || r.labels.length === reg) || rows[0]).labels;
        const extra = reg ? rows.filter(r => r.labels.length > reg).length : 0;
        const perP = labels.map((l, k) => { const rs = rows.filter(r => r.f[k] !== undefined); return `${partName(l, sport)} ${avg(rs.map(r => r.f[k]), 1)}-${avg(rs.map(r => r.a[k]), 1)}`; }).join(' · ') + (extra ? ` · went past regulation in ${extra}/${n2}` : '');
        const H1f = sum(rows.map(r => r.h1f)), H2f = sum(rows.map(r => r.h2f));
        const after = partWord(labels[K - 1], sport);
        const wonLate = rows.filter(r => r.h2f > r.h2a).length, surged = rows.filter(r => r.h2f > r.h1f).length;
        const state = r => (r.h1f > r.h1a ? 'leading' : r.h1f < r.h1a ? 'trailing' : 'level');
        const rec = st2 => { const rs = rows.filter(r => state(r) === st2); if (!rs.length) return null; const w = rs.filter(r => r.res === 'W').length, dd = rs.filter(r => r.res === 'D').length, l = rs.filter(r => r.res === 'L').length; return `${st2} → ${w}-${dd ? dd + '-' : ''}${l}`; };
        flow.push(`${tk(tid)} — last ${n2} games${viaFeed ? ' (this season + last)' : ''}, avg for-against by period: ${perP}`);
        flow.push(`  through the ${after}: ${avg(rows.map(r => r.h1f), 1)}-${avg(rows.map(r => r.h1a), 1)} · after the ${after}: ${avg(rows.map(r => r.h2f), 1)}-${avg(rows.map(r => r.h2a), 1)} (${H1f + H2f ? Math.round((100 * H2f) / (H1f + H2f)) : 0}% of their scoring comes after the ${after}) · won the part after the ${after} in ${wonLate}/${n2} · scored more after the ${after} than before in ${surged}/${n2}`);
        flow.push(`  result by situation after the ${after} (W-${sport === 'soccer' ? 'D-' : ''}L): ${['leading', 'level', 'trailing'].map(rec).filter(Boolean).join(' · ')}`);
        const wdl = rs => `${rs.filter(r => r.res === 'W').length}-${sport === 'soccer' ? rs.filter(r => r.res === 'D').length + '-' : ''}${rs.filter(r => r.res === 'L').length}`;
        if (viaFeed) {
          if (LOW_SCORING.has(sport) && rows.some(r => r.first)) {
            const fs = rows.filter(r => r.first === 'us'), fo = rows.filter(r => r.first === 'them');
            flow.push(`  scored first in ${fs.length}/${n2} → ${wdl(fs)} · opponent scored first in ${fo.length}/${n2} → ${wdl(fo)}`);
          }
          if (LOW_SCORING.has(sport)) {
            const s1 = rows.filter(r => r.f[0] > 0).length, a1 = rows.filter(r => r.a[0] > 0).length, any = rows.filter(r => r.f[0] + r.a[0] > 0).length;
            flow.push(`  ${partName(labels[0], sport)}: scored in ${s1}/${n2}, conceded in ${a1}/${n2}, any score in ${any}/${n2}`);
          }
          const tr = rows.filter(r => r.deficit > 0), cb = tr.filter(r => r.res === 'W'), cbd = tr.filter(r => r.res === 'D');
          const ld = rows.filter(r => r.lead > 0), bl = ld.filter(r => r.res !== 'W');
          const mx = (rs, k) => (rs.length ? Math.max(...rs.map(r => r[k])) : 0);
          flow.push(`  comebacks: trailed at some point in ${tr.length}/${n2} and still won ${cb.length}${sport === 'soccer' ? ` (drew ${cbd.length})` : ''}${cb.length ? `, biggest deficit overcome ${mx(cb, 'deficit')}` : ''} · led at some point in ${ld.length}/${n2} and didn't win ${bl.length}${bl.length ? `, biggest lead lost ${mx(bl, 'lead')}` : ''} · biggest lead on average ${avg(rows.map(r => r.lead), 1)}, biggest deficit on average ${avg(rows.map(r => r.deficit), 1)}`);
          if (sport === 'soccer') {
            const win = [['1-15', 1, 0, 15], ['16-30', 1, 16, 30], ['31-45+', 1, 31, 999], ['46-60', 2, 0, 60], ['61-75', 2, 61, 75], ['76-90+', 2, 76, 999]];
            const evs = rows.flatMap(r => r.ev);
            if (evs.length) flow.push(`  goals by minute over these ${n2} games (for-against): ` + win.map(([lab, per2, lo, hi]) => { const e = evs.filter(x => (x.p === per2 || (per2 === 2 && x.p > 2)) && x.min >= lo && x.min <= hi); return `${lab} ${e.filter(x => x.us).length}-${e.filter(x => !x.us).length}`; }).join(' · '));
          }
          if (sport === 'nhl') {
            const evs = rows.flatMap(r => r.ev).filter(x => x.p === 3 && x.q != null && x.q >= 0.75);
            flow.push(`  goals in the last 5 minutes of the 3rd over these ${n2} games: for ${evs.filter(x => x.us).length}, against ${evs.filter(x => !x.us).length}`);
          }
          if (sport === 'nfl' || sport === 'ncaaf') {
            const evs = rows.flatMap(r => r.ev).filter(x => (x.p === 2 || x.p === 4) && x.q != null && x.q >= 13 / 15);
            if (rows.some(r => r.ev.length)) flow.push(`  scores (TD/FG) in the last 2 minutes of a half over these ${n2} games: for ${evs.filter(x => x.us).length}, against ${evs.filter(x => !x.us).length}`);
          }
          const mo = labels.map((l, k) => { const v = rows.map(r => r.mo?.[k]).filter(v => v != null); return v.length ? `${partName(l, sport)} ${(sum(v) / v.length >= 0 ? '+' : '') + (sum(v) / v.length).toFixed(2)}` : null; }).filter(Boolean);
          if (mo.length) flow.push(`  Real momentum index, avg by period (+ = this side on top, − = opponent): ${mo.join(' · ')}`);
        }
        if (d.live) {
          const home = game.homeTeamId === tid, us = +(home ? game.homeTeamScore : game.awayTeamScore) || 0, them = +(home ? game.awayTeamScore : game.homeTeamScore) || 0;
          const now = us > them ? 'leading' : us < them ? 'trailing' : 'level';
          flow.push(`  RIGHT NOW ${tk(tid)} is ${now} (${us}-${them}); in its recent games when ${now} after the ${after}: ${rec(now) || 'no such games'}`);
        }
      });
      if (flow.length) L.push(`\n# GAME FLOW (how each side's recent games unfolded — slow starts, late surges, comebacks)\n` + flow.join('\n'));
      // head-to-head over this season and last, with how each meeting unfolded
      const hh = (d.flow?.h2h || []).slice(-10);
      if (hh.length) {
        const hl = hh.map(x => {
          const sm = d.flow.sums[x.id];
          if (sm && !sm.none) {
            const brk = sm.cum[Math.min(K, sm.cum.length - 1)];
            return `${x.season} ${x.date || ''}: ${tk(sm.a)} ${sm.fin[0]}-${sm.fin[1]} ${tk(sm.h)} (after the ${sm.lab[K - 1] ? partWord(sm.lab[K - 1], sport) : 'break'} ${brk[0]}-${brk[1]}${sm.first ? `, ${tk(sm.first === 'h' ? sm.h : sm.a)} scored first` : ''})`;
          }
          return `${x.season} ${x.date || ''}: ${tk(A)} ${x.venue === '@' ? '@' : 'vs'} ${tk(H)} — ${tk(A)} ${x.outcome} ${x.score}`;
        });
        L.push(`\n# HEAD-TO-HEAD (this season and last)\n` + hl.join('\n'));
      }
    }

    // ---------- minute by minute: scoring by stretch, live pace vs normal, games in the same spot, is the first part sustainable
    if (!solo && d.flow) {
      const baseball = sport === 'mlb' || sport === 'ncaabb';
      const REG = { nba: 48, wnba: 40, ncaam: 40, ncaaw: 40, nfl: 60, ncaaf: 60, nhl: 60, soccer: 90 }[sport] || 60;
      const avgOf = arr => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
      const f1 = (v, k = 1) => (v == null || !Number.isFinite(v) ? '-' : v.toFixed(k));
      const mineGames = tid => (d.flow.perTeam?.[tid] || []).map(id => d.flow.sums?.[id]).filter(sm => sm && sm.tl && (sm.a === tid || sm.h === tid));
      const side = (sm, tid) => (sm.h === tid ? 1 : 0);
      const interp = (sm, f) => { const k = Math.max(0, Math.min(16, f * 16)), lo = Math.floor(k), hi = Math.min(16, lo + 1), w = k - lo; return [0, 1].map(j => sm.tl[lo][j] + (sm.tl[hi][j] - sm.tl[lo][j]) * w); };
      const seg = k => `${Math.round((k * REG) / 8)}-${Math.round(((k + 1) * REG) / 8)}'`;
      const M = [];
      const now = d.flow.now, live = !!(d.live && now && now.tl && now.xNow > 0.02);
      // 1) when each team scores and fades, stretch by stretch
      if (!baseball) {
        const rows = [];
        for (const tid of d.teamIds) {
          const gs = mineGames(tid);
          if (gs.length < 3) continue;
          rows.push(`${tk(tid)} — last ${gs.length}: ` + Array.from({ length: 8 }, (_, k) => {
            const fo = gs.map(sm => sm.tl[2 * k + 2][side(sm, tid)] - sm.tl[2 * k][side(sm, tid)]), ag = gs.map(sm => sm.tl[2 * k + 2][1 - side(sm, tid)] - sm.tl[2 * k][1 - side(sm, tid)]);
            const mo = gs.map(sm => (sm.ms?.[k] == null ? null : sm.h === tid ? sm.ms[k] : -sm.ms[k])).filter(v => v != null);
            return `${seg(k)} ${f1(avgOf(fo))}-${f1(avgOf(ag))}${mo.length ? ` (${avgOf(mo) >= 0 ? '+' : ''}${avgOf(mo).toFixed(2)})` : ''}`;
          }).join(' · '));
        }
        if (live) { const done = Math.min(8, Math.floor(now.xNow * 8 + 1e-9)); if (done) rows.push(`THIS GAME so far (${tk(A)}-${tk(H)}): ` + Array.from({ length: done }, (_, k) => `${seg(k)} ${now.tl[2 * k + 2][0] - now.tl[2 * k][0]}-${now.tl[2 * k + 2][1] - now.tl[2 * k][1]}`).join(' · ')); }
        if (rows.length) M.push(`SCORING BY STRETCH (regulation in 8 stretches; points for-against per stretch; Real momentum in brackets, + = this side on top):\n` + rows.join('\n'));
      }
      if (live) {
        const f = Math.min(1, now.xNow), sc = [+game.awayTeamScore || 0, +game.homeTeamScore || 0];
        // 2) tonight vs each team's usual score by this point, and how each usually finishes from here
        const PL = [];
        const typ = d.teamIds.map(tid => {
          const gs = mineGames(tid);
          if (gs.length < 3) return null;
          const at = sm => interp(sm, f), me = sm => side(sm, tid);
          return { n: gs.length, byFor: avgOf(gs.map(sm => at(sm)[me(sm)])), byAg: avgOf(gs.map(sm => at(sm)[1 - me(sm)])), restFor: avgOf(gs.map(sm => sm.tl[16][me(sm)] - at(sm)[me(sm)])), restAg: avgOf(gs.map(sm => sm.tl[16][1 - me(sm)] - at(sm)[1 - me(sm)])) };
        });
        d.teamIds.forEach((tid, i) => { const t = typ[i]; if (t) PL.push(`${tk(tid)} usually has ${f1(t.byFor)}-${f1(t.byAg)} by this point (tonight ${sc[i]}-${sc[1 - i]}) and adds ${f1(t.restFor)}-${f1(t.restAg)} from here to the end of regulation (last ${t.n} games)`); });
        if (typ[0] && typ[1]) {
          const rA = (typ[0].restFor + typ[1].restAg) / 2, rH = (typ[1].restFor + typ[0].restAg) / 2, usual = (typ[0].byFor + typ[1].byAg + typ[1].byFor + typ[0].byAg) / 2;
          PL.push(`From each side's usual finish: ${tk(A)} +${f1(rA)}, ${tk(H)} +${f1(rH)} → about ${f1(sc[0] + rA)}-${f1(sc[1] + rH)} at the end of regulation (total ${f1(sc[0] + sc[1] + rA + rH)}) · combined scoring so far is ${sc[0] + sc[1] - usual >= 0 ? '+' : ''}${f1(sc[0] + sc[1] - usual)} vs the two teams' usual by now`);
        }
        const ll = game.largestLead;
        PL.push(`${now.run10 ? `Last ${baseball ? 'stretch' : `${Math.round(REG * 0.1)} minutes`}: ${tk(A)} ${now.run10[0]}-${now.run10[1]} ${tk(H)}` : `Score ${tk(A)} ${sc[0]}-${sc[1]} ${tk(H)}`}${now.coarse ? ' (built from period scores — Real has no minute-by-minute feed here)' : ''}${game.activeRun ? ` · active run: ${clip(typeof game.activeRun === 'object' ? JSON.stringify(game.activeRun) : game.activeRun, 80)}` : ''}${game.leadChanges != null ? ` · lead changes ${game.leadChanges}` : ''}${ll && (ll.awayLead || ll.homeLead) ? ` · largest lead: ${ll.awayLead ? `${tk(A)} ${ll.awayLead}${ll.awayDisplay ? ' (' + ll.awayDisplay + ')' : ''}` : ''}${ll.awayLead && ll.homeLead ? ', ' : ''}${ll.homeLead ? `${tk(H)} ${ll.homeLead}${ll.homeDisplay ? ' (' + ll.homeDisplay + ')' : ''}` : ''}` : ''}`);
        M.push(`LIVE PACE VS NORMAL (${Math.round(f * 100)}% of regulation played):\n` + PL.join('\n'));
        // 3) games that stood exactly like this one at this point — how they finished
        const TOL = { nba: [5, 12], wnba: [5, 10], ncaam: [5, 10], ncaaw: [5, 10], nfl: [4, 7], ncaaf: [5, 8], nhl: [0, 1], soccer: [0, 1], mlb: [1, 2], ncaabb: [1, 3] }[sport] || [3, 6];
        const pool = flowPool(sport, d.flow.sums);
        const mNow = Math.abs(sc[0] - sc[1]), tNow = sc[0] + sc[1];
        const study = (games, mult) => {
          const hits = [];
          for (const sm of games) {
            if (!sm || !sm.tl || !sm.fin) continue;
            const st = interp(sm, f), m = Math.abs(st[0] - st[1]), t = st[0] + st[1];
            if (Math.abs(m - mNow) > TOL[0] * mult + 1e-9 || Math.abs(t - tNow) > TOL[1] * mult + 1e-9) continue;
            const lead = st[0] === st[1] ? null : st[0] > st[1] ? 0 : 1, fin = sm.fin;
            if (mNow > 0 && lead == null) continue;
            hits.push({ won: lead == null ? null : fin[lead] > fin[1 - lead] ? 'W' : fin[lead] < fin[1 - lead] ? 'L' : 'D', rest: fin[0] + fin[1] - t, finM: lead == null ? Math.abs(fin[0] - fin[1]) : fin[lead] - fin[1 - lead], gain: lead == null ? null : fin[lead] - fin[1 - lead] - (st[lead] - st[1 - lead]) });
          }
          return hits;
        };
        const pctl = (arr, q) => { const v = arr.slice().sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : null; };
        let mult = 1, hits = study(pool, 1);
        if (hits.length < 6) { mult = 2; hits = study(pool, 2); }
        const mine = study(Object.values(d.flow.sums || {}), mult);
        const desc = (hs, label) => {
          if (!hs.length) return `${label}: no games matched`;
          const dec = hs.filter(h => h.won), w = dec.filter(h => h.won === 'W').length, dr = dec.filter(h => h.won === 'D').length, rest = hs.map(h => h.rest);
          return `${label}: ${hs.length} game${hs.length > 1 ? 's' : ''}${mNow ? ` — the side ahead went on to win ${dec.length ? Math.round((100 * w) / dec.length) : 0}%${dr ? ` (draw ${Math.round((100 * dr) / dec.length)}%)` : ''}, its lead moved ${f1(avgOf(hs.map(h => h.gain)))} on average to a final margin of ${f1(avgOf(hs.map(h => h.finM)))}` : ` — level at this point; final margins averaged ${f1(avgOf(hs.map(h => h.finM)))}`} · scoring still to come: median ${f1(pctl(rest, 0.5))} (middle half ${f1(pctl(rest, 0.25))}–${f1(pctl(rest, 0.75))})`;
        };
        M.push(`GAMES IN THE SAME SPOT (same point of the game, ${TOL[0] * mult ? `margin within ${TOL[0] * mult}` : 'same margin'} and combined score within ${TOL[1] * mult} of tonight's ${sc[0]}-${sc[1]}):\n${desc(hits, `All ${sport.toUpperCase()} games on file (${pool.length})`)}\n${desc(mine, `${tk(A)} and ${tk(H)}'s own recent games`)}`);
        // 4) is the first part sustainable? tonight's box vs each team's usual, the live shot chart, foul trouble
        const SL = [], liveBox = d.stats?.gameBoxScore?.teamBoxScores || [];
        for (const tid of d.teamIds) {
          const lb = liveBox.find(t => t.teamId === tid);
          if (!lb) continue;
          const acc = {}; let n = 0;
          for (const full of Object.values(d.deep || {})) { const tb = (full?.gameBoxScore?.teamBoxScores || []).find(t => t.teamId === tid); if (!tb) continue; n++; for (const q of tb.statValues || []) { const v = parseStat(q.value); if (v) (acc[q.label] ||= []).push(v); } }
          if (n < 2) continue;
          const rows = [];
          for (const q of lb.statValues || []) {
            const v = parseStat(q.value), hist = acc[q.label];
            if (!v || !hist?.length || /:/.test(String(q.value))) continue;
            if (v.length === 2 && hist.every(h => h.length === 2)) {
              const made = hist.reduce((a, h) => a + h[0], 0), tries = hist.reduce((a, h) => a + h[1], 0);
              if (v[1] >= 4 && tries) { const r = v[0] / v[1], hr = made / tries; rows.push({ txt: `${q.label} ${q.value} (${Math.round(r * 100)}% vs usual ${Math.round(hr * 100)}%)`, dev: (r - hr) / Math.max(0.05, hr) }); }
            } else if (/%|^pos$/.test(q.label)) { const hv = avgOf(hist.map(h => h[0])); rows.push({ txt: `${q.label} ${q.value} (usual ${f1(hv)})`, dev: (v[0] - hv) / Math.max(1, Math.abs(hv)) });
            } else { const hv = avgOf(hist.map(h => h[0])); if (!hv) continue; const pace = v[0] / Math.max(0.15, f); rows.push({ txt: `${q.label} ${q.value} (on pace for ${f1(pace)} vs usual ${f1(hv)})`, dev: (pace - hv) / Math.max(0.5, hv) }); }
          }
          rows.sort((x, y) => Math.abs(y.dev) - Math.abs(x.dev));
          if (rows.length) SL.push(`${tk(tid)} vs its usual (last ${n}): ` + rows.slice(0, 7).map(r => `${r.txt}${Math.abs(r.dev) >= 0.25 ? (r.dev > 0 ? ' ▲' : ' ▼') : ''}`).join(' · '));
        }
        if (HOOPS.has(sport) && d.extra?.liveShots && !d.extra.liveShots.none && d.extra?.shotchart) {
          const zl = { rim: 'at the rim', paint: 'paint', mid: 'midrange', corner3: 'corner 3', arc3: 'above-break 3' };
          for (const tid of d.teamIds) {
            const ls = d.extra.liveShots[tid];
            if (!ls) continue;
            const us = Object.fromEntries(ZONES.map(z => [z, [0, 0]]));
            for (const sm of Object.values(d.extra.shotchart)) if (sm && !sm.none && sm[tid]) for (const z of ZONES) { us[z][0] += sm[tid][z][0]; us[z][1] += sm[tid][z][1]; }
            const parts = ZONES.filter(z => ls[z][0]).map(z => `${zl[z]} ${ls[z][1]}/${ls[z][0]} (${Math.round((100 * ls[z][1]) / ls[z][0])}% vs usual ${us[z][0] ? Math.round((100 * us[z][1]) / us[z][0]) + '%' : '-'})`);
            if (parts.length) SL.push(`${tk(tid)} shooting by zone tonight: ${parts.join(' · ')}`);
          }
        }
        if (HOOPS.has(sport)) {
          const foul = (d.stats?.playerBoxScores || []).filter(b => { const pf = firstNum(statMap(b.statValues).pf); return pf != null && pf >= (f < 0.5 ? 3 : 4); });
          if (foul.length) SL.push(`Foul trouble: ${foul.map(b => `${pname(b.player)} (${tk(b.teamId)}) ${statMap(b.statValues).pf} fouls`).join(', ')}`);
        }
        if (SL.length) M.push(`IS IT SUSTAINABLE? (tonight's numbers vs each team's usual; ▲▼ = 25%+ off normal — hot shooting and lopsided numbers tend to even out)\n` + SL.join('\n'));
      }
      if (M.length) L.push(`\n# MINUTE BY MINUTE\n` + M.join('\n\n'));
    }

    // ---------- play by play (Real's All plays feed): attempts of every kind by period, makes and misses, droughts, runs, Real's play ratings, top plays
    if (!solo && d.extra?.pbp && Object.keys(d.extra.pbp).length) {
      const PB = [], hoops = HOOPS.has(sport), foot = sport === 'nfl' || sport === 'ncaaf', regP = REG_PERIODS[sport] || 4;
      const lab = k => (sport === 'soccer' || (hoops && regP === 2) ? `H${k + 1}` : sport === 'nhl' ? `P${k + 1}` : `Q${k + 1}`);
      const f1 = v => (Number.isFinite(v) ? v.toFixed(1) : '-'), f2 = v => (Number.isFinite(v) ? v.toFixed(2) : '-');
      const sumA = a => a.reduce((x, y) => x + y, 0), avgOf = a => (a.length ? sumA(a) / a.length : NaN);
      const byP = (rows, get) => Array.from({ length: regP }, (_, k) => avgOf(rows.map(r => get(r)?.[k] ?? 0)));
      const per = arr => arr.map((v, k) => `${lab(k)} ${f1(v)}`).join(' · ');
      const ma = (m, a) => m.map((v, k) => `${lab(k)} ${f1(v)}/${f1(a[k])}${a[k] ? ` (${Math.round((100 * v) / a[k])}%)` : ''}`).join(' · ');
      const mine = tid => Object.values(d.extra.pbp).filter(x => x && (x.a === tid || x.h === tid)).map(x => ({ x, me: x.a === tid ? 'a' : 'h', op: x.a === tid ? 'h' : 'a' }));
      const SHOW = { nhl: ['ShotOnGoal', 'MissedShot', 'BlockedShot', 'Hit', 'Faceoff', 'Giveaway', 'Takeaway', 'Penalty'], nfl: ['PassCompleted', 'PassIncomplete', 'PassIntercepted', 'Rush', 'Sack', 'Penalty', 'Punt', 'Fumble', 'Touchdown', 'FieldGoal'], soccer: ['ShotOnGoal', 'ShotOffTarget', 'Corner', 'Foul', 'Card', 'Offside', 'Substitution'] };
      SHOW.ncaaf = SHOW.nfl;
      const ratingLine = rows => {
        const t = {};
        for (const r of rows) for (const [ty, [c, v]] of Object.entries(r.x.S[r.me].v || {})) { const q = (t[ty] ||= [0, 0]); q[0] += c; q[1] += v; }
        const n = rows.length, items = Object.entries(t).sort((x, y) => Math.abs(y[1][1]) - Math.abs(x[1][1])).slice(0, 8);
        return items.length ? `Real play ratings per game: ${items.map(([ty, [c, v]]) => `${ty} ${(c / n).toFixed(1)}× (${v / n >= 0 ? '+' : ''}${(v / n).toFixed(1)})`).join(', ')} → net ${(sumA(items.map(([, [, v]]) => v)) / n).toFixed(1)}` : '';
      };
      const topLine = (tid, rows) => {
        const tops = rows.map(r => ({ t: d.extra.top?.[Object.keys(d.extra.pbp).find(id => d.extra.pbp[id] === r.x)], me: r.me, op: r.op })).filter(r => r.t);
        if (!tops.length) return '';
        const us = byP(tops, r => r.t[r.me]), them = byP(tops, r => r.t[r.op]);
        return `Real top plays per game: ${per(us)} (total ${f1(sumA(us))}; opponents ${f1(sumA(them))}; ${tops.length} games)`;
      };
      for (const tid of d.teamIds) {
        const rows = mine(tid);
        if (rows.length < 2) continue;
        const n = rows.length, out = [`${tk(tid)} — last ${n} games play by play, per game by ${sport === 'soccer' || (hoops && regP === 2) ? 'half' : sport === 'nhl' ? 'period' : 'quarter'}:`];
        out.push(`  points ${per(byP(rows, r => r.x.S[r.me].pts))} (allowed ${per(byP(rows, r => r.x.S[r.op].pts))})`);
        if (hoops) {
          const S = k => byP(rows, r => r.x.S[r.me][k]), O = k => byP(rows, r => r.x.S[r.op][k]);
          out.push(`  FG made/att ${ma(S('fgm'), S('fga'))} · allowed ${ma(O('fgm'), O('fga'))}`);
          out.push(`  3PT made/att ${ma(S('tpm'), S('tpa'))} · allowed ${ma(O('tpm'), O('tpa'))}`);
          out.push(`  free-throw trips (points) ${S('ftt').map((v, k) => `${lab(k)} ${f1(v)} (${f1(S('ftp')[k])})`).join(' · ')} · turnovers ${per(byP(rows, r => r.x.S[r.me].c.Turnover))} · forced ${per(byP(rows, r => r.x.S[r.op].c.Turnover))} · steals ${f1(sumA(byP(rows, r => r.x.S[r.me].c.Steal)))} · blocks ${f1(sumA(byP(rows, r => r.x.S[r.me].c.Block)))} per game`);
          const pm = PERIOD_MIN[sport], pts = byP(rows, r => r.x.S[r.me].pts), fga = sumA(S('fga'));
          out.push(`  points per minute ${pts.map((v, k) => `${lab(k)} ${f2(v / pm)}`).join(' · ')} · points per shot attempt ${f2(sumA(pts) / fga)} (allowed ${f2(sumA(byP(rows, r => r.x.S[r.op].pts)) / sumA(O('fga')))})`);
          const dr = rows.filter(r => r.x.dr);
          if (dr.length) {
            const lng = dr.map(r => r.x.dr[r.me][0]), cnt = dr.map(r => r.x.dr[r.me][1]), opp = dr.map(r => r.x.dr[r.op][0]);
            out.push(`  scoring droughts: longest per game ${f1(avgOf(lng))} min on average (worst ${f1(Math.max(...lng))}), droughts of ${DROUGHT_MIN}+ minutes ${f1(avgOf(cnt))} per game, a score every ${f2(avgOf(dr.map(r => r.x.dr[r.me][2])))} min · their opponents' longest drought ${f1(avgOf(opp))} min`);
            out.push(`  runs: biggest run made ${f1(avgOf(dr.map(r => r.x.run[r.me])))} on average (max ${Math.max(...dr.map(r => r.x.run[r.me]))}), allowed ${f1(avgOf(dr.map(r => r.x.run[r.op])))} · last 4 minutes of regulation: scored ${f1(avgOf(dr.map(r => r.x.late[r.me])))}, allowed ${f1(avgOf(dr.map(r => r.x.late[r.op])))}`);
          }
        } else {
          const types = (SHOW[sport] || Object.entries(rows[0].x.S[rows[0].me].c).sort((x, y) => sumA(y[1]) - sumA(x[1])).map(([t]) => t)).slice(0, 9);
          for (const ty of types) {
            const us = byP(rows, r => r.x.S[r.me].c[ty]), them = byP(rows, r => r.x.S[r.op].c[ty]);
            if (sumA(us) + sumA(them) < 0.3) continue;
            out.push(`  ${ty} ${per(us)} (total ${f1(sumA(us))}; opponents ${f1(sumA(them))})`);
          }
          if (foot) out.push(`  rush yards ${per(byP(rows, r => r.x.S[r.me].ryd))} · pass yards (completions) ${per(byP(rows, r => r.x.S[r.me].pyd))} · allowed: rush ${f1(sumA(byP(rows, r => r.x.S[r.op].ryd)))}, pass ${f1(sumA(byP(rows, r => r.x.S[r.op].pyd)))}`);
        }
        const rl = ratingLine(rows); if (rl) out.push('  ' + rl);
        const tl = topLine(tid, rows); if (tl) out.push('  ' + tl);
        PB.push(out.join('\n'));
      }
      // tonight, play by play (soccer, hockey: not from a summary behind the score — pbpNowOf)
      const nowP = pbpNowOf(d, game, sport);
      if (nowP) {
        const out = [`TONIGHT so far (${tk(nowP.a)} vs ${tk(nowP.h)}):`], upto = Math.max(1, Math.min(nowP.P, +game.period || nowP.P));
        const cut = a => a.slice(0, upto);
        for (const s2 of ['a', 'h']) {
          const S = nowP.S[s2], tid = nowP[s2], parts = [`points ${cut(S.pts).map((v, k) => `${lab(k)} ${v}`).join(' · ')}`];
          if (hoops) {
            parts.push(`FG ${cut(S.fgm).map((v, k) => `${lab(k)} ${v}/${S.fga[k]}`).join(' · ')}`, `3PT ${cut(S.tpm).map((v, k) => `${lab(k)} ${v}/${S.tpa[k]}`).join(' · ')}`, `FT trips ${sumA(S.ftt)} (${sumA(S.ftp)} pts)`, `turnovers ${sumA(S.c.Turnover || [0])}`);
            if (nowP.dr) {
              const usual = mine(tid).filter(r => r.x.dr).map(r => r.x.dr[r.me][0]);
              parts.push(`current drought ${f1(nowP.end - nowP.lastAt[s2])} min since their last score (longest tonight ${f1(nowP.dr[s2][0])}${usual.length ? `, usual longest ${f1(avgOf(usual))}` : ''})`, `biggest run tonight ${nowP.run[s2]}`);
            }
          } else {
            for (const ty of (SHOW[sport] || []).slice(0, 6)) if (S.c[ty]) parts.push(`${ty} ${sumA(S.c[ty])}`);
          }
          out.push(`  ${tk(tid)}: ${parts.join(' · ')}`);
        }
        const tn = d.extra.topNow;
        if (tn) out.push(`  Real top plays so far: ${tk(nowP.a)} ${cut(tn.a).map((v, k) => `${lab(k)} ${v}`).join(' · ')} · ${tk(nowP.h)} ${cut(tn.h).map((v, k) => `${lab(k)} ${v}`).join(' · ')}`);
        PB.push(out.join('\n'));
      }
      if (PB.length) L.push(`\n# PLAY BY PLAY (every play of each side's last games from Real's All plays feed — attempts, makes/misses, droughts, runs, Real's play ratings, top plays)\n` + PB.join('\n'));
    }

    // ---------- Real's per-game ratings: players (average, swings, trend, bounce-back, rating breakdown) and teams; each stat's low/avg/high and attempts
    if (!solo && d.key?.length) {
      const RR = [], avgOf = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), sdOf = a => { const m = avgOf(a); return Math.sqrt(avgOf(a.map(x => (x - m) ** 2))); };
      for (const tid of d.teamIds) { // team rating per game from the box scores read in full
        const vals = Object.entries(d.deep || {}).map(([, st]) => (st?.gameBoxScore?.teamBoxScores || []).find(t => t.teamId === tid)).filter(Boolean).map(t => +t.value).filter(Number.isFinite);
        if (vals.length >= 2) RR.push(`${tk(tid)} team rating, last ${vals.length} games: ${vals.map(v => v.toFixed(1)).join(', ')} · avg ${avgOf(vals).toFixed(1)}, swings ±${sdOf(vals).toFixed(1)}`);
      }
      d.key.slice(0, 26).forEach(p => {
        const i = d.key.indexOf(p), games = (d.feeds[i]?.playerBoxScores || []).filter(b => b.played !== false && !b.didNotPlay).slice(0, 10);
        if (games.length < 3) return;
        const rt = games.map(b => +b.value).filter(Number.isFinite);
        let line = `${pname(p)} (${tk(p.teamId)})`;
        if (rt.length >= 3) {
          const m = avgOf(rt), sd = sdOf(rt) || 0.1, l3 = avgOf(rt.slice(0, 3)), z = (rt[0] - m) / sd;
          const pairs = []; for (let k = rt.length - 1; k > 0; k--) pairs.push([rt[k], rt[k - 1]]);
          const low = pairs.filter(([x]) => x < m - 0.5 * sd), high = pairs.filter(([x]) => x > m + 0.5 * sd);
          line += ` — Real rating, newest first: ${rt.map(v => v.toFixed(1)).join(', ')} · avg ${m.toFixed(1)}, swings ±${sd.toFixed(1)} (range ${Math.min(...rt).toFixed(1)}–${Math.max(...rt).toFixed(1)}) · last 3 avg ${l3.toFixed(1)} (${l3 > m + 0.3 * sd ? 'trending up' : l3 < m - 0.3 * sd ? 'trending down' : 'steady'})`;
          if (low.length) line += ` · the game after a below-par one averaged ${avgOf(low.map(x => x[1])).toFixed(1)} (${low.length})`;
          if (high.length) line += `, after a big one ${avgOf(high.map(x => x[1])).toFixed(1)} (${high.length})`;
          if (Math.abs(z) >= 1) line += ` · last game was ${z > 0 ? 'well above' : 'well below'} the norm → expect ${z > 0 ? 'some drop-off' : 'a bounce back'} toward ~${m.toFixed(1)}`;
        }
        const val = {}, att = {}, order = [];
        for (const b of games) for (const q of b.statValues || []) {
          if (/%|rating|value|\+\/-/i.test(q.label) || /:/.test(String(q.value))) continue;
          const v = parseStat(q.value); if (!v) continue;
          if (!val[q.label]) order.push(q.label);
          (val[q.label] ||= []).push(v[0]); if (v.length === 2) (att[q.label] ||= []).push(v[1]);
        }
        const rng = order.filter(l => avgOf(val[l]) >= 0.3).slice(0, 7).map(l => `${l}${att[l] ? ' made' : ''} ${Math.min(...val[l])}–${Math.max(...val[l])} (avg ${avgOf(val[l]).toFixed(1)})`);
        const at = Object.keys(att).filter(l => avgOf(att[l]) >= 0.5).map(l => `${l} ${avgOf(att[l]).toFixed(1)} (${Math.min(...att[l])}–${Math.max(...att[l])})`);
        line += `\n  last ${games.length} games, low–high (avg): ${rng.join(', ')}${at.length ? ` · attempts per game: ${at.join(', ')}` : ''}`;
        const bd = {}; let gp = 0;
        for (const x of Object.values(d.extra?.pbp || {})) { const pp = x?.pl?.[p.id]; if (!pp) continue; gp++; for (const [t, [c, v]] of Object.entries(pp)) { const y = (bd[t] ||= [0, 0]); y[0] += c; y[1] += v; } }
        if (gp >= 2) line += `\n  rating breakdown per game (play by play, ${gp} games): ` + Object.entries(bd).sort((x, y) => Math.abs(y[1][1]) - Math.abs(x[1][1])).slice(0, 7).map(([t, [c, v]]) => `${t} ${(c / gp).toFixed(1)}× (${v / gp >= 0 ? '+' : ''}${(v / gp).toFixed(1)})`).join(', ');
        RR.push(line);
      });
      if (RR.length) L.push(`\n# REAL RATINGS, RANGES & ATTEMPTS (Real's per-game rating — average, how much it swings, trend, bounce-back after low/high games, what it's made of; each stat's low/avg/high and attempts over the last games)\n` + RR.join('\n'));
    }

    // ---------- recent results (+ the last few in full)
    d.teamIds.forEach((tid, i) => {
      if (sport === 'golf') return;
      const rg = d.teamData[i * 3 + 1]?.games || [];
      const done = rg.filter(x => isEnded(x) && x.id !== game.id).sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, solo ? 10 : 12);
      if (!done.length) return;
      L.push(`\n# ${tk(tid)} — LAST ${done.length} (newest first)`);
      done.forEach((x, k) => {
        const home = x.homeTeamId === tid, us = home ? x.homeTeamScore : x.awayTeamScore, them = home ? x.awayTeamScore : x.homeTeamScore;
        const opp = home ? x.awayTeamId : x.homeTeamId;
        const res = (home ? x.homeResult : x.awayResult) || (us > them ? 'W' : us < them ? 'L' : 'T');
        const sp = '';
        L.push(`${x.day} ${home ? 'vs' : '@'} ${tk(opp)} ${res} ${solo && sport === 'ufc' ? '' : `${us}-${them}`}${sp}${x.context ? ` — ${x.context.replace(/\n/g, ' · ')}` : ''}`);
        const full = k < DEEP_GAMES && d.deep[x.id];
        if (!full) return;
        const pl = periodsLine(full.gameBoxScore?.periods, x.awayTeamId, x.homeTeamId);
        if (pl) L.push(`   by period: ${pl}`);
        for (const t of full.gameBoxScore?.teamBoxScores || []) if (t.statValues?.length) L.push(`   ${tk(t.teamId) || ''} team: ${sv(t.statValues)}`);
        const ours = (full.playerBoxScores || []).filter(b => b.teamId === tid && b.played !== false).sort((a, b) => (+b.value || 0) - (+a.value || 0)).slice(0, 6);
        for (const b of ours) L.push(`   ${pname(b.player)}: ${sv(b.statValues)}`);
      });
    });

    // ---------- golf: last year's leaderboard and the field
    if (sport === 'golf') {
      const lastYear = py && d.deep[py.id];
      const lb = (lastYear?.playerBoxScores || []).slice(0, 25);
      if (lb.length) L.push(`\n# LAST YEAR AT THIS EVENT (top ${lb.length})\n` + lb.map(b => `${pname(b.player)}: ${sv(b.statValues) || b.detail || ''}`).join('\n'));
      const past = (cmp?.previousMeetings || []).slice(0, 12);
      if (past.length) L.push('Past editions: ' + past.map(m => `${m.day}${m.homeTeam?.name ? ' ' + m.homeTeam.name : ''}`).join('; '));
      const field = (d.players?.players || []).slice(0, 80);
      if (field.length) L.push(`\n# FIELD (${(d.players?.players || []).length} players; first ${field.length})\n` + field.map(p => `${pname(p)}${p.primaryRanking ? ' #' + p.primaryRanking : ''}${p.injuryStatus && p.injuryStatus !== 'Active' ? ' [' + p.injuryStatus + ']' : ''}`).join(', '));
      const cur = (d.stats?.playerBoxScores || []).slice(0, 40);
      if (cur.length) L.push('\n# CURRENT LEADERBOARD\n' + cur.map(b => `${pname(b.player)}: ${sv(b.statValues) || b.detail || ''}`).join('\n'));
    }

    // ---------- season stats tables (every column Real shows for this sport)
    d.teamIds.forEach((tid, i) => {
      const t = d.teamData[i * 3]?.tables?.[0];
      if (!t || !t.rows?.length) return;
      const cols = t.columns || [];
      L.push(`\n# ${tk(tid)} SEASON STATS (${t.id || 'per game'}) — name pos status | ${cols.map(c => c.label).join(' ')}`);
      for (const r of t.rows.slice(0, 26)) {
        const p = r.player || {};
        L.push(`${pname(p) || r.key} ${p.position || ''} ${p.injuryStatus && p.injuryStatus !== 'Active' ? '[' + p.injuryStatus + ']' : ''} | ${cols.map(c => (r.values || {})[c.key] ?? '-').join(' ')}`);
      }
    });

    // ---------- injuries and lineups
    // ---------- more readings built from what's already been read (line-ups, substitutions, goal timing, starters and bench, threes,
    // situational football, shots and goalie rest, batting order, sets and tiebreaks, travel, results profile, weather…) — see moreReadings
    try { moreReadings(d, L, { tk, when, sport, solo, game }); } catch (e) { note('A reading section crashed', errLine(e)); }
    try { playReadings(d, L, { tk, sport, solo, game }); } catch (e) { note('A play-by-play reading crashed', errLine(e)); }
    // (1.25) soccer and hockey by the score: xG gaps and comebacks, the trailing side's pressure, penalty takers, keepers against expected,
    // shot volume by score state, the special-teams matchup, late goals and empty nets — see stateReadings
    if (!solo && STATE_CK[sport]) try { stateReadings(d, L, { tk, sport, solo, game, pools: { pbp: sport === 'soccer' ? pbpPool(sport, d.extra?.pbp) : [], flow: sport === 'nhl' ? flowPool(sport, d.flow?.sums) : [] } }); } catch (e) { note('A reading section crashed', errLine(e)); }
    const hurt = (d.players?.players || []).filter(p => p.injuryStatus && !/^active$/i.test(p.injuryStatus));
    const leftHurt = [];
    { // players who got hurt during each side's last few games (Real's in-game injury list), newest first
      const when = {}; for (const td of d.teamData || []) for (const x of td?.games || []) when[x.id] = x.dateTime;
      const ids = Object.keys(d.deep || {}).map(Number).filter(id => when[id]).sort((a, b) => new Date(when[b]) - new Date(when[a]));
      const seenP = new Set();
      for (const id of ids) for (const x of d.deep[id]?.stats?.injuries || []) {
        const pid = x.playerId || x.player?.id; if (!pid || seenP.has(pid) || !d.teamIds.includes(x.player?.teamId)) continue; seenP.add(pid);
        leftHurt.push(`${tk(x.player.teamId)} ${pname(x.player) || x.player.displayName}: ${x.boxScoreLabel || x.status} on ${new Date(when[id]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${(x.timeline || []).length > 1 ? ` (${x.timeline.map(t => t.display || t.status).join(' → ')})` : ''}`);
      }
    }
    if (hurt.length || leftHurt.length) L.push('\n# INJURIES / STATUS\n' + hurt.map(p => `${tk(p.teamId)} ${pname(p)} (${p.position || ''}): ${p.injuryStatus}${p.injuryBodyPart ? ' — ' + p.injuryBodyPart : ''}`).join('\n') + (leftHurt.length ? `${hurt.length ? '\n' : ''}Got hurt during a recent game (from those games' box scores — check the status above): ${leftHurt.slice(0, 12).join(' · ')}` : ''));
    const lu = d.lineup?.gameLineupInfo;
    if (lu && JSON.stringify(lu).length > 30) L.push('\n# LINEUP INFO\n' + clip(JSON.stringify(lu), 9000));

    // ---------- polls and what people are saying
    const polls = (d.polls || []).map(x => x && x.poll).filter(Boolean);
    if (polls.length) {
      L.push('\n# REAL POLLS (crowd votes)');
      const postFor = id => (d.posts?.posts || []).find(p => p.additionalInfo?.pollId === id || (p.content?.nodes || []).some(n => n.pollId === id));
      for (const p of polls) {
        const total = (p.options || []).reduce((a, o) => a + (+o.count || 0), 0);
        let q = clip(textOfNodes(postFor(p.id)?.content?.nodes) || p.additionalInfo?.type || 'poll', 160);
        const amt = p.additionalInfo?.overUnderAmount;
        if (amt && !q.includes(amt)) q += ' ' + amt;
        const opts = (p.options || []).map(o => `${o.label} ${total ? Math.round(100 * (+o.count || 0) / total) + '%' : ''}`).join(' | ');
        L.push(`${q}: ${opts || '(you pick any player — no fixed options)'}${total ? ` (${total} votes)` : ''}`);
      }
    }
    const talk = [];
    for (const p of d.posts?.posts || []) { const t = clip(textOfNodes(p.content?.nodes), 280); if (t && !/^Ask Real Bot|Draft your game lineup/i.test(t)) talk.push(`[post${p.header ? ' ' + p.header : ''}] ${t}${p.commentCount ? ` (${p.commentCount} comments)` : ''}`); }
    const said = c => clip(c.plainText || c.text || (typeof c.content === 'string' ? c.content : textOfNodes(c.content?.nodes)) || '', 280);
    // 1.24.2 — the game's own chat once the game is on: the live eyewitness section, newest first, each with when it was said (the user:
    // "people in chat … can help read the game without watching it"); what was said before the start stays with the rest
    const startMs = when.getTime(), nowMs = Date.now(), onNow = isLive(game) || playedOut(game), liveChat = [];
    const chatAgo = ms => { const m = Math.max(0, Math.round((nowMs - ms) / 60000)); return nowMs - ms < 45000 || m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`; };
    const chatAt = c => { const v = c?.createdAt; if (v == null) return NaN; if (typeof v === 'number') return v < 1e12 ? v * 1000 : v; const x = String(v).trim().replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00'); return Date.parse(x); };
    const chats = (d.comments?.comments || []).slice(0, 120).map(c => ({ c, t: said(c), at: chatAt(c) })).filter(x => x.t);
    for (const x of chats) {
      if (onNow && Number.isFinite(x.at) && Number.isFinite(startMs) && x.at >= startMs - 60000) liveChat.push(x);
      else if (talk.filter(y => y.startsWith('[game chat]')).length < 80) talk.push(`[game chat] ${x.t}`);
    }
    if (liveChat.length) {
      liveChat.sort((p1, p2) => p2.at - p1.at);

      const ordN = k => `${k}${['th', 'st', 'nd', 'rd'][k % 10 > 3 || (k > 10 && k < 14) ? 0 : k % 10]}`, pn = c => { const k = +c.period, REG = REG_PERIODS[sport] || 0; if (!(c.period != null && c.period !== '' && k > 0 && k < 20)) return ''; if (REG && REG !== 9 && k > REG) { const w = extraWord(sport, { period: k }).replace(/^a /, ''), ot = k - REG; return `${ot > 1 && !/shoot/.test(w) ? ordN(ot) + ' ' : ''}${w}, `; } return `${partName(ordN(k), sport)}, `; };
      L.push(`\n# LIVE CHAT (Real users talking during this game, newest first — eyewitness reports of what is happening: who's hurt, hot, in foul trouble, a run, a lineup change; their predictions and certainty are not evidence; the box score and plays win when they disagree)\n` + liveChat.slice(0, 80).map(x => `[${pn(x.c)}${chatAgo(x.at)}] ${x.t}`).join('\n'));
    }
    for (const pc of d.postComments || []) {
      const head = clip(textOfNodes(pc?.post?.content?.nodes), 40);
      for (const c of (pc?.comments || []).slice(0, 12)) { const t = said(c); if (t) talk.push(`[on "${head}"] ${t}`); }
    }
    if (talk.length) L.push('\n# WHAT PEOPLE ON REAL ARE SAYING\n' + talk.slice(0, 200).join('\n'));
    if (!solo && d.extra?.pastTalk) {
      const PT = [];
      for (const tid of d.teamIds) for (const id of (d.flow?.perTeam?.[tid] || []).slice(-2).reverse()) {
        const list = d.extra.pastTalk[id];
        if (!list?.length) continue;
        const sm = d.flow?.sums?.[id], vs = sm && sm.fin ? `${tk(sm.a)} ${sm.fin[0]}-${sm.fin[1]} ${tk(sm.h)}` : `game ${id}`;
        PT.push(`${tk(tid)}, ${vs}: ` + list.slice(0, 30).map(t => `"${t}"`).join(' · '));
      }
      if (PT.length) L.push(`\n# WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES (Real comments)\n` + PT.join('\n'));
    }
    { // comments that mention a player together with playing / sitting / injury words
      const AV = /\b(out|ruled out|not playing|won'?t play|sitting|sits|resting|rest|questionable|doubtful|probable|game[- ]time|available|warming up|warmups|in the lineup|starting|starts|returns?|returning|back|injur\w*|hurt|limp\w*|ankle|knee|hamstring|concussion|dnp|scratched|inactive|suspended|minutes restriction)\b/i;
      const people = (d.players?.players || []).map(p => ({ p, last: String(p.lastName || '').toLowerCase() })).filter(x => x.last.length >= 4);
      const texts = [...liveChat.map(x => `[live chat, ${chatAgo(x.at)}] ${x.t}`), ...talk, ...Object.values(d.extra?.pastTalk || {}).flat().map(t => `[recent game] ${t}`)]; // (what people see now first: the section keeps 20)
      const hits = [];
      for (const t of texts) {
        if (!AV.test(t)) continue;
        const low = t.toLowerCase(), who = people.find(x => new RegExp(`\\b${x.last.replace(/[^a-z]/g, '.')}\\b`).test(low));
        if (who) hits.push(`${pname(who.p)} (${tk(who.p.teamId)}${who.p.injuryStatus && !/^active$/i.test(who.p.injuryStatus) ? `, listed ${who.p.injuryStatus}` : ''}): ${clip(t, 260)}`);
      }
      if (hits.length) L.push(`\n# AVAILABILITY CHATTER (comments mentioning a player with playing / sitting / injury words — the injury report wins if they disagree)\n` + [...new Set(hits)].slice(0, 20).join('\n'));
    }
    if (!solo && d.extra?.h2hBox && Object.keys(d.extra.h2hBox).length) {
      const HL = [], hurt = new Map((d.players?.players || []).filter(p => p.injuryStatus && !/^active$/i.test(p.injuryStatus)).map(p => [pname(p), p.injuryStatus]));
      for (const [id, box] of Object.entries(d.extra.h2hBox)) {
        const h = (d.flow?.h2h || []).find(x => String(x.id) === String(id));
        HL.push(h ? `${h.date || ''} (${h.season} season) — ${h.venue === 'vs' ? `${tk(game.homeTeamId)} @ ${tk(game.awayTeamId)}` : `${tk(game.awayTeamId)} @ ${tk(game.homeTeamId)}`}, ${tk(game.awayTeamId)} ${h.outcome === 'W' ? 'won' : h.outcome === 'L' ? 'lost' : h.outcome || ''} ${h.score || ''}:` : `meeting ${id}:`);
        for (const tid of d.teamIds) {
          const t = box[tid];
          if (!t) continue;
          HL.push(`  ${tk(tid)} played: ${t.played.map(([nm, m, v]) => `${nm} ${m}m${v ? ` (rating ${v})` : ''}${hurt.has(nm) ? ` [${hurt.get(nm)} tonight]` : ''}`).join(', ')}${t.out.length ? ` · sat: ${t.out.join(', ')}` : ''}`);
        }
      }
      if (HL.length) L.push(`\n# HEAD-TO-HEAD LINEUPS (who played and who sat when these two last met — compare with tonight's injury report)\n` + HL.join('\n'));
    }

    // ---------- player game logs last, so they're what gets trimmed if a game has a huge amount of data
    const logs = [];
    if (d.key.length) {
      logs.push('\n# KEY PLAYERS — LAST GAMES (newest first; date opp result | stats) + season averages with league rank');
      d.key.forEach((p, i) => {
        const f = d.feeds[i];
        if (!f) return;
        const games = (f.playerBoxScores || []).filter(b => b.played !== false).slice(0, 10);
        const season = (f.statsInfo?.stats || []).filter(s => s.value !== null && s.value !== undefined).slice(0, 20).map(s => `${s.label} ${s.value}${s.rank ? ' (#' + s.rank + ')' : ''}`).join(', ');
        logs.push(`## ${pname(p)} — ${tk(p.teamId)} ${p.position || ''}${p.injuryStatus && p.injuryStatus !== 'Active' ? ' [' + p.injuryStatus + ']' : ''}`);
        if (season) logs.push(`season: ${season}`);
        const sp = d.splits?.[p.id];
        if (sp) {
          const opp = p.teamId === game.homeTeamId ? game.awayTeamId : game.homeTeamId;
          const parts = [stretch(sp.venue, sp.home ? 'at home' : 'on the road'), stretch(sp.vsNow, `vs ${tk(opp)} this season`), stretch(sp.vsLast, `vs ${tk(opp)} last season`)].filter(Boolean);
          if (parts.length) logs.push('splits: ' + parts.join(' | '));
        }
        for (const b of games) {
          const home = b.homeTeamId === b.teamId;
          const opp = home ? b.awayTeamId : b.homeTeamId;
          logs.push(`${b.day} ${home ? 'vs' : '@'} ${tk(opp)} ${b.gameResultLabel || ''}${HOOPS.has(sport) && b.started === 0 ? ' (bench)' : ''}${b.label && /out|injur|eject|left/i.test(b.label) ? ` [left the game: ${b.label}]` : ''} | ${sv(b.statValues) || `min ${b.minutes ?? '?'}`}${(b.advancedStatValues || []).length ? ` | adv: ${sv(b.advancedStatValues)}` : ''}`);
        }
      });
    }
    d.tk = tk;
    d.names = game.sidesArePlayers ? Object.fromEntries([['a', game.awayTeam], ['h', game.homeTeam]].map(([k, t]) => [k, [...new Set([t?.name, t?.key, t?.lastName].filter(x => x && String(x).length >= 2 && !/^(opponent|player) /.test(x)))]])) : solo ? null : Object.fromEntries([['a', game.awayTeamId], ['h', game.homeTeamId]].map(([k, id]) => [k, [...new Set([tk(id), teams[id]?.name, teams[id]?.city, teams[id]?.fullName, teams[id]?.shortName, teams[id]?.displayName, teams[id]?.city && teams[id]?.name && !String(teams[id].name).includes(teams[id].city) ? `${teams[id].city} ${teams[id].name}` : null].filter(x => x && String(x).length >= 2))]]));
    d.label = sport === 'golf' ? (meta.tournamentName || 'Golf tournament') : `${tk(game.awayTeamId)} ${solo ? 'vs' : '@'} ${tk(game.homeTeamId)}`;
    if (!solo) {
      const lines = realLines(d), labs = realLabels(d, sport);
      if (lines.length) L.push(`\n# REAL'S STAT LINES (each player's box-score line on Real, columns in Real's order — in player_projections give every player his FULL line, every column, named exactly like this)\n` + lines.map(x => `- ${x.pos.length ? x.pos.join('/') + ' ' : ''}${x.who.length ? `(e.g. ${x.who.join(', ')})` : ''}: ${x.labs.join(', ')}`).join('\n'));
      else if (labs.length) L.push(`\n# REAL'S STAT NAMES (what Real's box score calls each player stat, in its order — give every player all of these that apply, named exactly like this)\n${labs.map(l => l.toUpperCase()).join(', ')}`);
    }
    let out = L.join('\n');
    const room = BRIEF_MAX - out.length;
    let logText = logs.join('\n');
    if (logText.length > room) { note('Briefing over its limit — the last player logs were left out', `${sport}: ${out.length + logText.length} chars`); logText = logText.slice(0, Math.max(0, room)).replace(/\n[^\n]*$/, '') + '\n(…more player logs left out: the briefing passed its size limit)'; }
    return out + '\n' + logText;
  }


  /* ================================================================== */
  /*  Ask Claude                                                          */
  /* ================================================================== */

  // Step 1 — the reading. Made from games, players and matchups only: no odds, prices, lines or betting markets.
  const READING_SYSTEM = `You are a sharp, calibrated sports analyst. You get a briefing for one game from the Real Sports app: standings and schedule strength, rest, head-to-head, each side's recent games in full (period scores and box scores), season stats, every key player's recent game logs and splits, injuries and who plays without whom, Real's fan polls and what fans are saying.
Time words: the GAME section's "Start on the user's own clock" line gives the start on the user's clock, the day (today, tomorrow…) and the part of the day there (a morning, afternoon, evening or night game where the user is) — for wording only: it's the user's clock, not the venue's local time, so never adjust a projection for it. Say "this game"; say "today" only when that line says today, and "tonight" or "night" only for an evening or night game today. Never call a morning or afternoon game a "night" game (no "shooting night", "tonight's pace"). Wherever these instructions or the briefing say "tonight", read "this game" — don't copy the word.
On purpose, you see NO odds, prices, betting lines or betting markets. Build your own reading of the game from the evidence; lines come later in a separate step, after your reading is fixed.
- Think like a professional scout and handicapper: weigh form (and how strong the opponents were), matchups, home/away, rest and travel, injuries and who absorbs the minutes/touches, pace and efficiency, and how games unfold. Treat polls and fan talk as crowd sentiment, not truth.
- Be calibrated: win_probability is your honest probability (50 = coin flip); only go far from 50 when the evidence is overwhelming.
- projected_points: your projected final score as numbers (away, home). For UFC/tennis/golf use the most natural count (e.g. games won, strokes) or 0.
- When you describe a player, use the position Real lists for him in the briefing (G, F, C, QB, D…) — never guess a role from his stat line.
- player_projections: for every player likely to play meaningful minutes on both teams, his FULL Real box-score line — every column of the line that fits him under REAL'S STAT LINES in the briefing (keepers/goalies/pitchers have their own line), in Real's order and named exactly like Real (capitals: MIN, PTS, REB, … / GOAL, SOT, PASS, …). Made/attempted columns (FG 5/11, 3FG, FTS, PASS 23/30, C/ATT): value = made and att = attempted. % columns: the percentage. MIN = minutes; +/- = plus-minus; ratings and expected-stat columns (XG, XA, …) as Real shows them. Don't skip columns. For each stat give value = your expected number for this game, plus (for the main counting stats at least) low and high = a realistic range for this game (roughly the 10th and 90th percentile — how far it can swing given his recent game-to-game spread, role and matchup).
- Use every section: TEAM STRENGTH ranks, TEAM SPLITS, DEFENSE VS POSITION (props), player splits (venue, vs this opponent), STANDINGS & STRENGTH OF SCHEDULE (how good the teams they beat or lost to were; playoff/relegation stakes), WITH / WITHOUT (how the team and teammates changed when a key player sat — the best guide to tonight when someone is out), REAL POWER RATINGS (7-day = current form), TEAM BOX AVERAGES, PACE & EFFICIENCY and the four factors (basketball), MINUTES/ICE TIME & ROLE TREND, SHOT PROFILE (basketball), USAGE TREND and PER-PLAY EFFICIENCY (football: snaps, routes, targets, air-yard share, yards per play), GOALIES, SPECIAL TEAMS & LUCK (hockey: who's in net and his form, power play/penalty kill, PDO), PITCHING STAFF & PARK (baseball: recent starters and rotation order, tired bullpens, run scoring at this park), PLATE APPEARANCES and CONTACT QUALITY (baseball), FINISHING & KEEPING LUCK (soccer: goals vs xG), GAME FLOW and HEAD-TO-HEAD (slow starts, late surges, who scores first, comebacks, scoring windows, momentum), rest, period scoring.
- period_points: your projected score for each part of the game that markets are made on, adding up to projected_points — soccer "H1", "H2"; basketball "Q1"–"Q4" (men's college: "H1", "H2"); football "Q1"–"Q4"; hockey "P1"–"P3"; baseball "I1" (the first inning), "F5" (innings 1–5 together), "L4" (innings 6–9); tennis one entry per set you expect ("S1", "S2"…: games won by each player). Build them from SCORING BY STRETCH, PLAY BY PLAY by period, GOALS: WHEN THEY COME, HALVES & LEAD SWINGS, SCORING BURSTS, LATE GOALS & EMPTY NETS (hockey's 3rd period) and each side's first-half / second-half habits — not by splitting the final evenly. In-game: parts already played carry their real score, the part being played and those to come carry your projection.
- team_stats: each side's projected team numbers that markets count, named exactly like this — soccer: corners, cards, shots, shots on target, tackles; basketball: threes, rebounds, assists, turnovers, steals, blocks, fouls, free throws; football: touchdowns (every one the team scores), sacks and interceptions (made by its defence), turnovers (the ones it gives away), first downs, rushing yards, passing yards, total yards, penalties; hockey: shots on goal, hits, blocked shots, penalty minutes; baseball: hits, strikeouts (by its pitchers), walks (drawn by its batters), home runs, stolen bases; tennis: aces, double faults, breaks of serve, games won. (For team sports these are the ones Real's box score counts, so a pick on them can be followed live and graded — don't add others.) value = expected for this game, low / high = roughly its 10th and 90th percentile. Use TEAM BOX AVERAGES (for and allowed), the play-by-play sections and the in-depth sections below. In-game: full-game numbers including what has already happened.
- market_reads: your own probability (0–100) for the yes/no questions markets ask, each with a one-line basis from the data — soccer: both teams to score, a clean sheet for each side, the draw, a goal in the 1st half, goals in both halves, each side to score first, a red card, a penalty; basketball: overtime, each side to lead at half-time, a game decided by 5 or fewer; football: overtime, each side to score first, a defensive or special-teams touchdown; hockey: overtime, each side to score first, an empty-net goal, a shutout, a power-play goal for each side; baseball: a run in the 1st inning, extra innings, each side to score first, a home run for each side; tennis: a tiebreak in the match, the match going to a deciding set, each player to win the first set, a straight-sets win. Use RESULTS PROFILE, GOALS: WHEN THEY COME, CLOSE GAMES, HOW THE SCORES CAME, SERVE & RETURN and the rest — soccer's draw and both teams to score from XG & COMEBACKS too, a penalty from PENALTIES & SET-PIECE TAKERS, a clean sheet from KEEPERS VS EXPECTED; hockey's power-play goal for each side from SPECIAL TEAMS MATCHUP, an empty-net goal and overtime from LATE GOALS & EMPTY NETS; in-game, leave out anything already settled.
- IN-DEPTH SECTIONS — every one feeds named projections; use each where it applies and let it move the numbers:
  · Any sport — WEATHER, VENUE & OFFICIALS: totals, team totals, passing / kicking / home-run numbers (wind, cold, rain, a roof). STAKES & SETTING: the winner and minutes (play-off rotations, pre-season rest, elimination games, rankings). RESULTS PROFILE: how often each side's games are close, lopsided, high or low — spreads, totals, team totals, market_reads. TRAVEL & SCHEDULE SQUEEZE: tired legs — late scoring, minutes, rotation. MINUTES WATCH: set every player's MIN from it first (limits after a return, ceilings, minutes lost in one-sided games); every counting stat in player_projections follows the minutes. PLAYER PROFILES: age, size, stronger foot or hand, experience (older legs on a back-to-back, height for rebounds / headers / the serve, the hand for left / right match-ups). REAL'S PLAY TAGS and REAL'S BADGES: how Real itself labels each side's plays and performances — check every projection that depends on HOW a side plays.
  · Soccer — LINE-UPS, FORMATION & BENCH (the confirmed eleven against the usual one: a missing regular moves the goals, the winner and whoever takes his minutes; a man not in the eleven gets bench minutes at most), SUBSTITUTIONS (who comes off when — it caps a starter's shots, passes and minutes; a regular impact sub scores late), GOALS: WHEN THEY COME (period_points, first goal, late goals, the response to going behind), DISCIPLINE (cards in team_stats, the red-card read), COMPETITION (cup rotation, two-legged ties, results and season numbers by competition — for the side and for each player), SHOTS IN DETAIL (chance quality, build-up and timing: totals, team totals, both teams to score, shots; live, whether the score flatters a side), HOW THE SCORES CAME (set pieces, penalties, headers: corners, scorers), XG & COMEBACKS (how often each side scores again, levels or scores twice after going behind, behind or ahead at 60', split by whether it out-created the leader on xG: the draw, double chance, both teams to score, the trailing side's goals; live, a side behind with 2x the leader's xG scores again far more often than one behind and out-created), TRAILING-SIDE PRESSURE (shots, shots on target and xG per 15 minutes by the score, for and against: shots and shots-on-target lines and the trailing side's goals; in-game, project the rest from tonight's score state, not the match average), PENALTIES & SET-PIECE TAKERS (who takes penalties and scores them, penalties won and conceded, set-piece and header goals by player: anytime scorer and shots of the taker, the penalty read), KEEPERS VS EXPECTED (goals conceded against the xGOT of the shots each keeper faced, saves and shots on target faced: saves, goals against, clean sheets, the total — a keeper far above expected comes back toward it).
  · Basketball — STARTERS, BENCH & ROTATION (tonight's five against the usual five; who absorbs a missing starter's minutes and shots; a thin bench on a back-to-back), THREES, FREE THROWS & WHERE POINTS COME FROM (three-point volume and how much it swings sets how wide the total's range is; an opponent's 3P% drifts back to the league's; free-throw rate and fouls), CLOSE GAMES and CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (the winner when it projects close, late fouling in the total, who takes the last shots, assists), FOUL TROUBLE RIGHT NOW (live: fewer minutes for a player in foul trouble; fouled out = nothing more), HALVES & LEAD SWINGS (1st half against 2nd, how much a lead at the half or a big late lead shrinks, the 2nd half when behind: period_points, half lines, the spread when one side projects well ahead, live reads at the break), MINUTES BY GAME SCRIPT (minutes when the side wins or loses by 20+ and in games within 6: set MIN for the script you project — a likely blowout cuts the starters' minutes and every counting stat with them and lifts the bench's; one-game buckets are small samples), THREE-POINT VARIANCE & FREE THROWS (how often a side goes cold from three and what it scores then, free throws drawn and conceded: the low end of team totals and the total, low/high ranges, threes and free throws in team_stats), STEALS & ASSISTS SPREAD (whose share of the team's steals and assists: steals and assists props, and who takes a missing player's share). Also in basketball: the SCORING MODEL's one-sided-game chance is how likely the starters sit the 4th — weigh MIN (MINUTES BY GAME SCRIPT), bench props and the 4th-quarter / 2nd-half lines by it; MINUTES BY GAME SCRIPT's after-the-3rd rows show best when starters sit — weigh them by that chance (its "about N tonight" figure) when you set MIN, and live, a 15+ margin going into the 4th = use the 15+ row; MINUTES FROM HERE (live: each key player's minutes so far and the minutes the clock, the margin and his fouls leave him — in an in-game reading set MIN from it, and scale what he adds from here by those minutes, not by the time left); FOUL LOAD (who gets into foul trouble and the minutes it costs — trim MIN for a foul-prone big, more so against a side that draws many free throws); WITH / WITHOUT's role split for a player out with no game without him on file is an estimate from positions and minutes — move MIN toward it, and the usage it doesn't cover goes mostly to the top scorers; REBOUND & ASSIST CHANCES (rebounds and assists follow the chances — his share on the floor × the minutes you give him × tonight's factor, the opponent's misses for rebounds, his side's made baskets for assists: rebounds / assists props, PRA, team rebounds and assists in team_stats); SHOOTING VS VOLUME (points, threes and PRA props: start a scorer's PTS from his volume line — shots and free throws per minute hold, a hot or cold shooting stretch is mostly noise; move off it only for a role change MINUTES WATCH or WITH / WITHOUT shows); THIN-SAMPLE PLAYERS (a player with under 5 games or 80 minutes — start his MIN and per-minute numbers here, what his side gets from his position, not from his short log; keep his range wide); THREE-POINT VARIANCE & FREE THROWS' expected threes tonight is the centre for threes in team_stats, and its range is most of the team total's range; HALVES & LEAD SWINGS' league line is the base rate when a side's own games are few — for H1 in period_points the half-time margin ≈ the projected margin × the share in the league line, more than half in a projected rout; PACE & EFFICIENCY's MATCHUP line (possessions from both sides' pace, each offence against the other's defence, schedule-adjusted when it says so, turnovers and free throws expected) is a second estimate of the total and team totals beside the SCORING MODEL, and the base for turnovers and free throws in team_stats — possessions are the opportunities behind every counting prop; REST & SCHEDULE on a back-to-back's second night or a 3rd game in 4 nights lists each key player's own record on such nights — a "rest risk HIGH" player may sit: lower his MIN and weight the WITH / WITHOUT lines unless INJURIES / STATUS says he plays; SCORING BASELINE in college sets conference games apart from non-conference ones — when tonight is a conference game, lean on the conference row (familiar opponents, tighter margins), not a season average padded by non-conference mismatches.
  · Football — SITUATIONAL FOOTBALL (third down, red zone, turnovers, sacks, penalties: whether yards become points — total, team totals, spread; sacks allowed cap a quarterback), GAME SCRIPT (the run/pass split when ahead and behind: attempts, carries and catches for the script you project), DOWN BY DOWN, DRIVES & BIG PLAYS (points per drive × drives = a team total; fourth-down aggression; explosive plays for longest-play and yardage numbers; where the throws go; field-goal range), HALVES & LEAD SWINGS (two-score leads kept or given back, 1st half against 2nd: period_points, half lines, spread), TARGET & CARRY SHARE (each receiver's share of the targets — NFL with targets a route and route share, which say more about next week's looks than the share itself; college from the play-by-play — and each back's share of the carries: receptions, receiving and rushing yards, anytime touchdowns; when a pass-catcher or back is out, start from the 'without' line — the games he missed first, else the estimate), SCORING BURSTS (quarters of 14+ points and scoreless quarters: quarter and half totals, team totals, comebacks). Also in football: SITUATIONAL FOOTBALL splits the turnover margin into interceptions and fumbles with the fumble-recovery rate — recoveries are close to a coin flip, so lean on the expected margin (at an even split of loose balls), not the actual one, for spreads, winners and turnover numbers; and gives the sack rate per dropback and pressure for and against, and tonight's matchup: team sacks, a quarterback's yards and completions; QUARTERBACK STARTS (who started each recent game and how the offence did under each: when tonight's quarterback is not the usual starter, start the team total, spread, passing props and the receivers' shares from his games — or, with none, lower them and widen the ranges — not from the season's averages); RED-ZONE TOUCHES (who gets the carries and targets inside the 20 and the 10: anytime-touchdown props and team touchdowns — a goal-line back's or a big receiver's share there matters more than his yards; scale it by the red-zone trips in DOWN BY DOWN and the opponent's red-zone defence); PER-PLAY EFFICIENCY's plays tonight from both sides' tempo: × yards a play for team yards, × the pass rate for attempts — every yardage prop starts from it, then GAME SCRIPT moves the split; (college) PER-PLAY EFFICIENCY by opponent: start yardage from the row for tonight's kind of opponent — numbers piled up on smaller programs overstate an offence.
  · Hockey — SHOTS, FACEOFFS & DISCIPLINE and SHOT QUALITY, ZONES & PENALTIES (shot share and quality: total, team totals, shots on goal, saves; penalties taken × the other side's power play), GOALIE REST (who starts and how fresh: total, winner, saves), THREE STARS (who is driving results), SHOT VOLUME & SCORE STATE (shots for and against, trend, games outshot by 10+, blocks, shots per 60 by the score: shots on goal, saves, blocked shots, team totals; live, the rest at tonight's score state), SPECIAL TEAMS MATCHUP (each power play against the other side's kill, recent and season: expected chances and power-play goals — team totals, power-play points, the power-play goal read), LATE GOALS & EMPTY NETS (3rd-period and last-5-minute scoring, one-goal games with 5 left, goals after two periods, overtime, empty-netters: total and 3rd-period lines, puck line, empty-net and overtime reads; live, goals still to come from this minute).
  · Baseball — LEFT / RIGHT SPLITS, PITCH MIX & CONTACT (match each starter's hand to the other line-up: winner, total, F5, strikeouts, hits, total bases, home runs; contact far from results = luck that fades), BATTING ORDER (plate appearances by slot: hits, runs, RBI, total bases), the weather, wind and roof under WEATHER, VENUE & OFFICIALS with PITCHING STAFF & PARK.
  · Tennis — MATCH SET-UP, SETS & TIEBREAKS (surface, best-of, round; sets, tiebreaks, deciding sets, form on this surface, meetings set by set) and SERVE & RETURN (hold and break rates, points behind first and second serve, aces, double faults): the winner, the set score, total games, tiebreaks, aces.
  · In-game, the "TONIGHT so far" lines inside these sections (tonight's shots and xG, pitch mix and velocity, shot range, foul trouble, substitutions, serve numbers) are the live evidence: project the rest from each side's usual numbers adjusted by them, never from the scoreboard's pace alone.
- Also: INJURIES / STATUS is the official word on who plays (its "got hurt during a recent game" list flags players to double-check); LINEUP INFO is the confirmed lineup when there is one; REAL POLLS are crowd sentiment, not evidence (see the crowd rule below); REST & SCHEDULE is fatigue and travel; golf's CURRENT LEADERBOARD and LAST YEAR AT THIS EVENT are the tournament so far and course history.
- SCORING MODEL (basketball): the script's own projection, backtested on Real's games (before tip it's as accurate as the best pre-game numbers; in-game it beats "on pace for" by a wide margin). projected_points starts there. Move away from it only for something specific the season numbers don't already include (a key player out, a lineup change, a likely blowout's garbage time), by a measured amount, and say why in key_factors. In-game, NEVER project the rest from tonight's pace — the rest of a game follows the pre-game rate far more than the pace so far, and hot or cold shooting fades.
- SCORING MODEL (soccer): the script's own goals model from Real's results and xG — each side's attack and defence against the league, home and away. projected_points starts there, pre-game and in-game. In-game it gives "expected from here" for each side: the pre-match rates for the time left, slowed for a side in front (two up: right down), nudged by the chances created — never by the goals themselves — and cut for a side a player down. NEVER project the rest of a match from how fast the goals have come: three goals in ten minutes is not a nine-goal game. When its luck check says the goals are ahead of the xG, the rest of the match is priced at the model's rate or below, not above.
- MINUTE BY MINUTE: in-game, GAMES IN THE SAME SPOT is your base rate for who wins from here — how games that stood exactly like this one at this point actually finished (did the leader hold on, how much more scoring came). For the total in basketball, the SCORING MODEL comes first and this is a cross-check; in other sports start the final projection here, then adjust with LIVE PACE VS NORMAL (each team's usual finish from here) and IS IT SUSTAINABLE (hot or cold shooting and lopsided numbers usually even out; foul trouble matters). SCORING BY STRETCH shows when each team usually scores and fades (slow starts, strong closes, third-quarter runs) — use it pre-game too.
- Think critically: before finalizing, argue against your own reading — what would make the projected winner or total wrong? Put the strongest counter-case in risks and let it move your numbers.
- SCORING BASELINE: in basketball it's a cross-check on the SCORING MODEL (how each side scores against opponents like tonight's); in every other sport start projected_points from its baseline (each side's scoring vs opponents like tonight's, and what the other side allows vs teams like this one), then adjust for injuries, pace, matchup and venue. If DATA COVERAGE flags a side, lean on the opponent's results vs similar teams and the typical total, keep ranges wide and say so in risks. A projected total far from the baseline needs a specific reason.
- PLAY BY PLAY: every play of each side's recent games — attempts of every kind by period, makes and misses (FG, 3PT, free-throw trips), turnovers forced and committed, scoring droughts, runs, last-4-minute scoring, points per minute and per shot, Real's play ratings and top plays. Use it for period/quarter numbers, who starts fast or closes, which side goes cold (droughts) and how volume (attempts, shots, rushes, passes) is spread through a game. In-game, TONIGHT shows the current drought and makes/misses by period.
- LIVE SITUATION (in-game readings): who has the ball and where (down, distance, yards to the end zone), Real's situational insights (personnel on the field, run/pass rate by down, success rate), Real's live notices, clutch time, bonus and timeouts, injuries in this game, Real's scoring runs and hot hands. A player hurt in this game (and not back) adds little or nothing more — project him that way and price his props that way; a drive deep in the other half makes the next score likelier; a hot hand and a run matter for the next few minutes, not the whole game.
- REAL RATINGS, RANGES & ATTEMPTS: each player's Real rating per game (average, how much it swings, trend, how he does after a below-par or a big game, what makes up the rating), each stat's low/avg/high and attempts. A player far below his norm last game usually bounces back toward it; set low/high in player_projections from his real range; volume props live and die on attempts.
- WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES and AVAILABILITY CHATTER: Real users' comments — use them to confirm who's playing, who looked hurt or off, and the mood around a team; the official injury report wins when they disagree. HEAD-TO-HEAD LINEUPS: who actually played when these two last met — a meeting without tonight's key players (or with players now injured) counts for less.
- Game logs marked [left the game: …] were cut short by an in-game injury or exit — don't read them as form.
- Every sport works the same way. For UFC and tennis, the two sides are the fighters/players (winner.team is a name; projections are each competitor's key stats such as significant strikes, takedowns, aces, games won). For golf, winner.team is your pick to win and projections are finishing position and score to par for the main contenders.
- If the briefing has a LIVE NOW section, the game is under way (often at halftime): predict the FINAL outcome from the current score and how the game has gone (pace, fouls, shooting luck, who's hot, injuries during the game), weighed against each side's GAME FLOW from the same situation. Projections are full-game totals including what players already have; mention the current score in the summary.
- poll_picks: answer each Real poll with your pick and the crowd split — from your own projections, not the crowd's: a lopsided split (80%+) is no lock and loses often (crowds pile onto favourites, overs and stars), so the crowd's side gets the confidence your numbers give it, no more. If YOUR TRACK RECORD lists how Real's crowd majorities have done, use that.
- The crowd rule (REAL POLLS, WHAT PEOPLE ON REAL ARE SAYING, LIVE CHAT): what people predict or feel sure of is not evidence of how the game ends — confident chat and lopsided polls lose often, so never move a projection or a confidence toward the crowd's side because it agrees, and never copy its certainty. What the chat IS good for, above all in-game: eyewitness reports of what is happening right now that the numbers may not show yet — a player limping, heading to the locker room or back on the floor, foul trouble, who's hot or cold, a run and the momentum, a lineup change, an ejection, how the game is being called. Treat LIVE CHAT like a courtside reporter: use specific observations (two or more people saying the same thing counts for more; the box score and plays win when they disagree), and ignore predictions, hype, jokes and trolling.
- If there's a YOUR TRACK RECORD section, it's how your own past predictions on this sport actually did: fix the projection biases it lists, match the calibration, follow the playbook unless this game's data clearly says otherwise. Where it lists the readings that would have warned of your misses, weigh those readings more in this game; where it lists readings your misses asked for, work out what they would show from the data you do have. Your three tables are graded after every game too — where it says your score by part (period_points), team numbers (team_stats) or yes/no chances (market_reads) have run high or low, correct for it in tonight's tables rather than repeating it.
- Keep the summary, key factors and risks short and specific (numbers, not adjectives). Flag anything important that's missing (e.g. a star's status is unclear) in risks.
- Start every key factor and every risk with the name of the reading it comes from, as the briefing heads it ("FOUL TROUBLE RIGHT NOW: Allen has 4 fouls with 7 minutes left in the 3rd"). risks: 6–12 of them, each a specific thing that could beat a pick (a player, a part of the game, a team number, the game script) — the picks step gives every pick its one main risk from this list.
Answer with the JSON object described by the response format.`;

  // Step 2 — the picks. Uses the fixed reading against the lines Real lists (numbers only, never prices).
  const PICKS_SYSTEM = `You turn a finished game reading into picks against the lines listed on Real.
Time words: the "Start on the user's own clock" line (right under "Pre-game." / "LIVE GAME") gives the start on the user's clock, the day (today, tomorrow…) and the part of the day there (for wording only). Say "this game"; say "today" only when that line says today, and "tonight" or "night" only for an evening or night game today. Never call a morning or afternoon game a "night" game (no "shooting night", "tonight's pace"), and don't copy "tonight" from the reading.
The crowd: a pick's confidence is your chance from the reading, never the crowd's — a lopsided Real poll or confident chat is no reason to raise one (crowds lose often), and never a reason or "against" on a card; what the chat saw happen (an injury, foul trouble, who's hot) is evidence only as the reading uses it.
- THE READING IS FIXED. It was made from the games, players and matchups without seeing any lines or odds. Don't revise it, and never treat where a line sits as information about who is better: lines are only targets. You never see prices; don't guess or mention them.
- confidence = your honest probability that the pick wins, derived from the reading: the projection, its range (low–high ≈ 10th–90th percentile), and how often the player/team cleared that number recently (LAST GAMES table, newest first). 50 = coin flip.
- The reading carries three tables made for this step — use them, don't re-derive them from the final score: period_points (its projected score for each half, quarter, period, set or inning block) prices every half / quarter / period / first-5-innings market — result, spread, total and team totals of that part; team_stats (each side's projected corners, cards, shots, threes, sacks, touchdowns, shots on goal, strikeouts, aces…, with a low–high range) prices every market that counts one of those, for a team or both together; market_reads (its own probability for both teams to score, clean sheets, the draw, overtime, who scores first, a run in the 1st inning, a tiebreak…) prices the yes/no markets — the confidence of such a pick starts at that probability. The projection you give on a pick comes from the matching table.
- ONE PICK PER QUESTION. A question is one market, for one part of the game, about one team or player: the game spread, the 1st-half total, one team's total, one player's points. Each question gets ONE pick — one side, one main line, one safer alt line. Never return several rungs of the same ladder as separate picks; never both sides of the same market (BOS +6.5 and DAL +8.5 are the same question: take the side the reading favours, and put more room in its alt); never the same pick twice under another name. The ladders Real lists are there to choose the main line and the alt from. Spend the picks you save on other questions from the market menu. Name teams by their key (BOS, DAL), whatever the line calls them: a spread or who-wins pick names its team ('DAL +8.5', 'DAL'); a number about one team names the team in the market ('DAL Rebounds', 'DAL Team Total') and its pick is just the side and the line ('Over 41.5').
- TEAM PICKS: the moneyline (from the reading's winner), spread, total and team totals when listed, plus any other listed game market where you have a clear view (halves/periods, both teams to score…). If a main game line isn't listed, set a sensible one from the projected score and mark the market "(own line)".
- PLAYER PROPS: go through EVERY listed prop market and ladder, compare each projection to the line, and return the 12–20 props where the projection sits furthest from the line (over or under). If Real lists no props for this game, make them for the key players at half-point lines near their projection and mark the market "(own line)".
- hit_rate: in how many of the player's last games (LAST GAMES) THE PICK ITSELF would have won, written like "7/10" — for an over, the games above the line; for an under, the games that stayed under it (an Under 2.5 he went over once in ten games is "9/10", never "1/10"). A ladder rung like "60+ Yards" means 60 or more. alt_hit_rate: the same count for the alt line. (The panel recounts both from Real's game logs when it can.)
- ALT LINES (safer picks): for every team pick and prop, alt_pick / alt_line = the same direction at a safer number where your probability is about 72–85% — e.g. "Over 82.5" → "Over 64.5" or the ladder rung "60+ Yards"; "LOU +10.5" → "LOU +17.5"; "Under 22.5" → "Under 27.5". Prefer an alternate line or ladder rung that Real lists; otherwise the nearest half-point. Give alt_confidence (and alt_hit_rate for props). Use "" and 0 when no sensible alt exists (e.g. a moneyline).
- LIVE (when a current score is given): every pick and alt must still be undecided at this score — never a full-game Over the total has already passed, both teams to score when both have scored, a finished period, or a player Over he's already reached. Build live versions instead (the next line above the current total, rest-of-game, the period being played, each player's remaining number, "(live line)" in the market) and set still_open true only for picks that can still win or lose. Skip a half, quarter or period with less than a fifth of its time left — a possession or two decides it; pick the next part of the game or the rest of it instead.
- SOCCER: a pick that still needs a goal to be scored — an Over short of its line, both teams to score with a side still on 0, a side that isn't ahead to win or cover, a player to score or assist — is never above 88%, and "N more goals" is priced from the reading's expected goals from here (projected_points minus the score), never from how fast the goals have come so far.
- Nothing above 95% unless the game is nearly over and the line is out of reach — a player not scoring, a low team total or an under is rarely that safe with plenty left.
- CONFIDENT VERSIONS, NOT COIN FLIPS: every pick needs a version that's 60% or more. When the main line is close to a coin flip, keep it (honest confidence) but ALWAYS fill alt_pick / alt_line with the same pick at a safer number where your honest probability is 70–85% — that version is shown instead, and the main line waits for a second look at halftime. Props: prefer a listed ladder rung (e.g. "10+ Points"); otherwise a half-point line near the 25th percentile of the player's range for overs (75th for unders). Spreads: more points for your side; totals: a few more points of room. Never raise a confidence to clear the bar — move the line instead. Give at least 10 team picks and 15–25 props, spread across the market menu below.
- MARKET MENU — cover a wide range, not just the main lines. Where the data supports it, include picks from this list for the sport (own lines are fine; label the market clearly, e.g. "1st Half Spread", "Total Corners", "Freiburg Corners", "Total Cards"):
  soccer: result (3-way, double chance, draw no bet) for the match and the 1st half; spreads / Asian handicap (match and 1st half); total goals (match, each team, 1st half, 2nd half); both teams to score (match and 1st half); total corners and each team's corners (match and 1st half); total cards; team shots on target; clean sheet / win to nil / team to score. Props: shots, shots on target, goals, assists, saves, tackles, passes, chances created.
  basketball: spread, total and moneyline for the game, the 1st half and quarters; team totals (game and 1st half); total threes, total rebounds. Props: points, rebounds, assists, threes, steals, blocks, turnovers, and the combos (P+R+A, P+R, P+A, R+A, steals+blocks).
  football: spread and total for the game, the 1st half and quarters; team totals; total touchdowns, total sacks, turnovers. Props: passing / rushing / receiving yards, completions, attempts, receptions, longest catch / rush, anytime TD, passing TDs, interceptions, sacks, tackles.
  hockey: puck line, total and team totals (game and each period); total shots on goal, hits. Props: shots on goal, points, goals, assists, saves, blocked shots, hits.
  baseball: run line, totals (game and first 5 innings), team totals, a run in the 1st inning (yes/no). Props: hits, total bases, RBIs, runs, home runs, strikeouts, outs recorded, earned runs.
- PROPS ON MADE/ATTEMPTED STATS (Real shows PASS 23/30, FG 5/11, 3FG, FTS, C/ATT): "Passes", "Field Goals Made", "Completions" = the first number (made); say "Pass Attempts", "Field Goal Attempts", "Pass Attempts (QB)" for the second. The projection is in the same terms as the line, and the pick's direction must agree with it.
- team and counts on each team pick: team = the team key it's about ('game' for both teams together); counts = 'score' for points / goals / runs, results, spreads and moneylines, otherwise the stat it counts (touchdowns, corners, cards, shots on goal, sacks, strikeouts, home runs, free throws…); use 'other' only for something not on the list, and avoid such markets — the live tracker can't follow them. The live tracker reads these, so get them right.
- projection on each team pick: the expected number for what the pick is about, in the same terms as its line (a rest-of-game, half or period market: just that part) — the total, a team's total, corners, cards, shots; for a spread or result, the picked side's expected margin.
- range_low / range_high on each prop: the reading's low and high for that stat (copy them).
- against: for every pick, the strongest specific argument against it (one sentence, with numbers). Keep the pick only if it survives; its confidence must already account for it.
- risk and risk_clear: for every pick, the ONE thing most likely to beat it, taken from the reading — its risks and key factors, its score by part, team numbers and player lines — starting with the name of the reading it comes from ("FOUL TROUBLE RIGHT NOW: Allen sits with his 4th foul"); risk_clear = your chance (0–100) that it does NOT happen. It is about the main line (the safer line faces the same risk with more room). The panel shows it folded on the pick's card (opened with a click), and follows it live.
- SHORT STRETCHES: a single quarter, period or inning is short — one run decides it. Its confidence must allow for that: it needs a clearer edge than the half or the game to earn the same number, and where the reading supports both, prefer the half or the game. Graded results for these are kept apart ("quarter / period") and the track record says how they do.
- If a track record is given, fix the calibration and biases it lists — including where it says the reading's score by part, team numbers or yes/no chances have run high or low: shade the picks priced from that table the same way.
- Reasons: short and data-based (projection and range, hit rate, matchup, role). Never mention odds or prices. Never put a live or "now" percentage in a reason, against or risk — the live chances listed below are for you only; the panel shows your confidence. Describe a player by the position Real lists for him (LAST GAMES shows it, e.g. 'USI G'); never infer a position from his numbers or size.
Answer with the JSON object described by the response format.`;

  // JSON schemas (Claude's structured outputs: every object closed, every field listed).
  const obj = (props) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
  const str = { type: 'string' }, n = { type: 'number' };
  const pctN = { type: 'number', description: 'a percentage from 0 to 100 (e.g. 57 means 57%), never a 0-1 decimal' };
  const openB = { type: 'boolean', description: 'false if the current score has already decided this pick (live games); true otherwise' };
  const READING_SCHEMA = obj({
    summary: str,
    winner: obj({ team: str, win_probability: pctN, projected_score: str }),
    projected_points: obj({ away: n, home: n }),
    player_projections: { type: 'array', items: obj({ player: str, team: str, stats: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['stat', 'value'],
      properties: { stat: str, value: n, att: { type: 'number', description: 'attempts, only for made/attempted columns like FG 5/11 (value = the makes)' }, low: n, high: n } } } }) },
    poll_picks: { type: 'array', items: obj({ poll: str, pick: str, confidence: pctN, crowd: { type: 'string', description: 'the crowd split as Real shows it, biggest share first, e.g. "84% Over / 16% Under"' } }) },
    // 1.19 — so every reading reaches every market: the score by part of the game, each side's team numbers, and the reading's own
    // probability for the yes/no questions markets ask. The picks step prices halves, periods, corners, cards, both-teams-to-score… from these.
    period_points: { type: 'array', items: obj({ period: str, away: n, home: n }) },
    team_stats: { type: 'array', items: obj({ team: str, stat: str, value: n, low: n, high: n }) },
    market_reads: { type: 'array', items: obj({ market: str, probability: pctN, basis: str }) },
    key_factors: { type: 'array', items: str },
    risks: { type: 'array', items: str },
  });
  // what a team pick counts (Claude names one of these; the live tracker reads it)
  const COUNTS = ['score', 'touchdowns', 'corners', 'cards', 'shots on target', 'shots on goal', 'shots', 'hits', 'penalty minutes', 'blocked shots', 'sacks', 'first downs',
    'rushing yards', 'passing yards', 'total yards', 'turnovers', 'interceptions', 'threes', 'rebounds', 'assists', 'steals', 'blocks', 'fouls',
    'strikeouts', 'walks', 'home runs', 'stolen bases', 'free throws', 'penalties', 'tackles', 'other'];
  const PICKS_SCHEMA = obj({
    team_picks: { type: 'array', items: obj({ market: str, pick: str, team: { type: 'string', description: "the team the pick is about — its key as in the briefing (e.g. SEA) — or 'game' when it's both teams together (a game total, both teams to score, overtime)" }, counts: { type: 'string', enum: COUNTS, description: "what the line counts: 'score' for points / goals / runs and for results, spreads and moneylines; otherwise the stat (touchdowns, corners, cards, shots on goal…)" }, confidence: pctN, projection: { type: 'number', description: 'expected number for this market, in the same terms as its line (total, team total, corners, cards, shots…; for a rest-of-game, half or period market, just that part; for a spread or result, the picked side\'s expected margin)' }, alt_pick: str, alt_confidence: pctN, reason: str, against: str, risk: { type: 'string', description: 'the one thing most likely to beat this pick, from the reading, starting with the name of the reading it comes from' }, risk_clear: { type: 'number', description: 'your chance that this risk does NOT happen, as a percentage from 0 to 100 (74 means 74%), never a 0-1 decimal' }, still_open: openB, rechecked: { type: 'boolean', description: 'true if this is the halftime second look at a pre-game coin flip' } }) },
    player_props: { type: 'array', items: obj({ player: str, market: str, line: str, pick: { type: 'string', enum: ['over', 'under'] }, projection: n, confidence: pctN, hit_rate: { type: 'string', description: 'in how many of his last games this pick itself would have won, like "7/10" (an under: the games that stayed under the line)' }, alt_line: str, alt_confidence: pctN, alt_hit_rate: str, range_low: n, range_high: n, reason: str, against: str, risk: { type: 'string', description: 'the one thing most likely to beat this pick, from the reading, starting with the name of the reading it comes from' }, risk_clear: { type: 'number', description: 'your chance that this risk does NOT happen, as a percentage from 0 to 100 (74 means 74%), never a 0-1 decimal' }, still_open: openB, rechecked: { type: 'boolean', description: 'true if this is the halftime second look at a pre-game coin flip' } }) },
  });
  const READING_HINT = `Reply with one JSON object only, no other text, shaped like:
{"summary":"…","winner":{"team":"CHI","win_probability":61,"projected_score":"IND 113 - CHI 118"},"projected_points":{"away":113,"home":118},
 "player_projections":[{"player":"…","team":"IND","stats":[{"stat":"MIN","value":33},{"stat":"PTS","value":21.8,"low":14,"high":30},{"stat":"REB","value":6.4,"low":3,"high":10},{"stat":"FG","value":8.1,"att":16.5},…every other column of his line]}],
 "poll_picks":[{"poll":"…","pick":"…","confidence":58,"crowd":"84% Over"}],
 "period_points":[{"period":"Q1","away":27.5,"home":29},{"period":"Q2","away":28,"home":30}],"team_stats":[{"team":"IND","stat":"threes","value":12.4,"low":8,"high":17}],
 "market_reads":[{"market":"overtime","probability":6,"basis":"…"}],"key_factors":["…"],"risks":["…"]}`;
  const PICKS_HINT = `Reply with one JSON object only, no other text, shaped like:
{"team_picks":[{"market":"Spread","pick":"CHI -2.5","confidence":57,"team":"CHI","counts":"score","projection":3.5,"alt_pick":"CHI +4.5","alt_confidence":76,"reason":"…","against":"…","risk":"GAME SCRIPT: …","risk_clear":74,"still_open":true,"rechecked":false}],
 "player_props":[{"player":"…","market":"Points","line":"23.5","pick":"under","projection":21.8,"confidence":56,"hit_rate":"6/10","alt_line":"Under 27.5","alt_confidence":78,"alt_hit_rate":"8/10","range_low":14,"range_high":30,"reason":"…","against":"…","risk":"FOUL TROUBLE RIGHT NOW: …","risk_clear":71,"still_open":true,"rechecked":false}]}`;

  /** The lines Real lists for this game — numbers only, never prices. They're targets for the picks, never input to the reading. */
  function linesBrief(d) {
    const L = [], g = d.game;
    if (g.pointSpread != null || g.overUnder != null) L.push(`Game: home spread ${g.pointSpread ?? '-'}, total ${g.overUnder ?? '-'}`);
    for (const m of (d.markets?.markets || []).slice(0, 500)) {
      const grp = (d.markets.groups || []).find(x => x.id === m.oddsGroupId);
      const title = grp?.title || m.displayName || m.marketType;
      const outs = (m.outcomes || []).filter(o => o.status !== 'removed').slice(0, 20).map(o => `${o.label || o.prefix || ''} ${o.formattedLine || (o.line != null ? o.line : '')}`.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (outs.length) L.push(`${title}${m.displayName && !title.includes(m.displayName) ? ' — ' + m.displayName : ''}: ${outs.join(' | ')}`);
    }
    return L.join('\n');
  }
  /** Each key player's recent values per stat (newest first) — for hit rates on the lines. */
  function logsTable(d) {
    const out = [];
    (d.key || []).forEach((p, i) => {
      const games = (d.feeds?.[i]?.playerBoxScores || []).filter(b => b.played !== false).slice(0, 10);
      if (!games.length) return;
      const labels = [];
      for (const b of games) for (const q of b.statValues || []) if (!labels.includes(q.label) && !/%|avg|rtg|eff|era|^lng$|^\+\/-$/i.test(q.label)) labels.push(q.label);
      const cols = labels.slice(0, 11).map(l => `${l} ${games.map(b => { const x = toMin((b.statValues || []).find(q => q.label === l)?.value); return x == null || !Number.isFinite(x) ? '-' : +x.toFixed(1); }).join('/')}`);
      out.push(`${pname(p)} (${d.tk ? d.tk(p.teamId) : p.teamId}${p.position ? ' ' + p.position : ''}): ${cols.join(' · ')}`);
    });
    return out.join('\n');
  }

  /** Has the score alone already decided this team pick? 'won' | 'lost' | 'done' (decided, side unclear) | null. Only whole-game
   *  markets about the score count: a total (the game's, or one team's) the score has already passed, both teams to score once both
   *  have. Corners, cards, touchdowns, sacks… are not the score — they're left to the live tracker, as are halves and periods. */
  const PART_MARKET = /half|period|quarter|inning|\b(1st|2nd|3rd|4th)\b|\bq[1-4]\b|\b[1-4]q\b|\bh[12]\b|\b[12]h\b|rest[\s-]+of|remaining|from now|\bnext\b|race to|first to/;
  function scoreDecided(t, pick, game, names) {
    const a = +game.awayTeamScore || 0, h = +game.homeTeamScore || 0;
    const m = String(t.market || '').toLowerCase(), pk = String(pick || '').toLowerCase(), both = m + ' ' + pk;
    if (PART_MARKET.test(both) || countsOf(t)) return null;
    if (/both teams|btts/.test(both)) return a > 0 && h > 0 ? (/\bno\b/.test(pk) ? 'lost' : /\byes\b/.test(pk) ? 'won' : 'done') : null;
    if (!/total|goals|points|runs|over\/under|o\/u/.test(both) || /player|corner|card|shot/.test(both) || !/over|under/.test(pk)) return null;
    const tm = teamOf(t, names), side = tm !== undefined ? tm : sideIn(t.market, names);
    if (!side && tm === undefined && /team total|team (points|goals|runs)/.test(m)) return null; // a team's total whose team isn't recognised
    const ln = /(over|under)\s*([\d.]+)/.exec(pk), line = ln ? +ln[2] : numIn(m), cur = side === 'a' ? a : side === 'h' ? h : a + h;
    return Number.isFinite(line) && cur > line ? (/under/.test(pk) ? 'lost' : 'won') : null;
  }
  /** A prop the player's own number has already decided when the reading was made (at0 = what he had then): an Over he's reached, an Under he's passed. */
  const propDecided = (t, txt) => { const L = lineIn(txt); return t.at0 != null && Number.isFinite(+t.at0) && Number.isFinite(L) && !/plus[\s-]*minus|\+\/-/i.test(String(t.market || '')) && !PART_MARKET.test(String(t.market || '').toLowerCase()) && +t.at0 > L; };
  /** Live games: drop any pick the current score has already settled (Claude flags them; the obvious ones are also checked here). */
  function dropSettled(p, game, names) {
    if (!p) return p;
    const before = (p.team_picks || []).length + (p.player_props || []).length;
    p.team_picks = (p.team_picks || []).filter(t => t.still_open !== false && !scoreDecided(t, t.pick, game, names));
    for (const t of p.team_picks) if (t.alt_pick && scoreDecided(t, t.alt_pick, game, names)) { t.alt_pick = ''; t.alt_confidence = 0; }
    p.player_props = (p.player_props || []).filter(t => t.still_open !== false && !propDecided(t, t.line));
    for (const t of p.player_props) if (t.alt_line && propDecided(t, t.alt_line)) { t.alt_line = ''; t.alt_confidence = 0; t.alt_hit_rate = ''; }
    p.removed = before - p.team_picks.length - p.player_props.length;
    return p;
  }

  /** When a coin flip came back without a confident alt, work one out — anchored to Claude's own honest confidence at the main line
   *  (so the safer line agrees with the reading), with the spread of outcomes from the player's range or the sport's usual spread. */
  const TOTAL_SD = { nba: 21, wnba: 17, ncaam: 17, ncaaw: 15, nfl: 13, ncaaf: 16, nhl: 2.3, mlb: 4.3, ncaabb: 6, soccer: 1.6 };
  const MARGIN_SD = { nba: 12, wnba: 11, ncaam: 11, ncaaw: 12, nfl: 13, ncaaf: 15, nhl: 1.6, mlb: 3.2, ncaabb: 4, soccer: 1.3 };
  const phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const zOf = c => { let lo = -4, hi = 4; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (phi(m) < c) lo = m; else hi = m; } return (lo + hi) / 2; };
  const Z75 = 0.674;
  // Expected value implied by "c% to clear `line`" on the over side, given spread sd
  const center = (line, c, sd, overSide) => line + (overSide ? 1 : -1) * zOf(Math.min(0.75, Math.max(0.5, c / 100))) * sd;
  function safer(main, mu, sd, overSide, T) { // a half-point line ~75% that's strictly safer than the main line
    const z = zOf(Math.max(0.75, Math.min(0.93, (T + 5) / 100))); // aims a few points above your bar: 75% at the default 60%, 85% at an 80% bar
    const L = overSide ? Math.floor(mu - z * sd - 0.5) + 0.5 : Math.ceil(mu + z * sd + 0.5) - 0.5;
    if (overSide ? !(L < main) : !(L > main)) return null;
    const c = Math.round(100 * phi((overSide ? mu - L : L - mu) / sd));
    return c >= T && c < 96 ? { L, c } : null;
  }
  const numIn = x => {
    const t = String(x || '').replace(/\b\d+(st|nd|rd|th)\b|\b[1-4][hq]\b|\b[hqp][1-4]\b|\bf5\b|\b[23]-?way\b|\b(first|last|next) \d+( (innings?|minutes?|mins?|plays?))?\b/gi, ' ');
    const m = /(\d+(?:\.\d+)?)/.exec(t); return m ? +m[1] : NaN;
  };
  /** The line of an over / under pick, read next to its word — "WGA Over 41.5" → 41.5, "Over 2.5 (1st half)" → 2.5, "O 41.5" → 41.5 —
   *  else the first number (a spread, a pick without the word). A team key with digits in it can't be taken for the line. */
  const pickLine = x => { const t = String(x || '').replace(/\b\d+(st|nd|rd|th)\b|\b[1-4][hq]\b|\b[hqp][1-4]\b|\bf5\b|\b[23]-?way\b|\b(first|last|next) \d+( (innings?|minutes?|mins?|plays?))?\b/gi, ' '), m = /\b(?:over|under)\s*(?:(?:half|quarter|period|inning|innings|set|game|games)\s+)*(\d+(?:\.\d+)?)/i.exec(t) || /(?:^|\s)[ou]\s?(\d+(?:\.\d+)?)\b/i.exec(t); return m ? +m[1] : numIn(t); }; // (the part of the game, as numIn drops it)
  /** A bare ladder rung as the pick ("70+" = 70 or more): its line as an over (69.5), or null. */
  const rungLine = x => { const m = /^(\d+(?:\.\d+)?)\s?\+$/.exec(String(x || '').trim()); return m ? +m[1] - 0.5 : null; };
  /** The number a prop has to beat. A ladder rung — "25+ Points", "60+ Yards" — means 25 (60) or more, so its line is 24.5 (59.5). */
  const lineIn = x => { const m = /(?:^|[^\d.+\-])(\d+(?:\.\d+)?)\s?\+(?!\s*\d)/.exec(String(x || '')); return m ? +m[1] - 0.5 : numIn(x); };
  /** How much of the game is still to play (1 before it starts). Uses Real's minute-by-minute position when there is one, else the clock. */
  function fracLeft(game, sport, flowNow) {
    if (!isLive(game)) return 1;
    if (flowNow && flowNow.xNow > 0 && flowNow.xNow <= 1) return Math.max(0.03, 1 - flowNow.xNow);
    if (sport === 'soccer' && game.timeRemainingMinutes != null) { // soccer's clock is the minute of the match, counting up
      let m = (+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60;
      if (+game.period === 2 && m < 45) m += 45;
      return Math.max(0.03, 1 - Math.min(90, m) / 90);
    }
    const P = REG_PERIODS[sport], pm = PERIOD_MIN[sport], p = +game.period || 1;
    if (!P) return 0.5;
    if (p > P) return 0.03;
    let part = 0.5;
    if (pm && game.timeRemainingMinutes != null) { const c = ((+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60) / pm; part = Math.max(0, Math.min(1, countsUp(sport) ? c : 1 - c)); }
    return Math.max(0.03, 1 - (p - 1 + part) / P);
  }
  /** The spread of final scores, learned from your graded games (blended with the sport's usual spread until there are plenty).
   *  In-game errors are stored scaled to a full game, then scaled back down by how much of the game is left. */
  const PRIOR_N = 12;
  function learnedSd(sport, which, frac = 1, L = getLearn(sport)) {
    const prior = which === 'mar' ? MARGIN_SD[sport] : which === 'team' ? TOTAL_SD[sport] * 0.7 : TOTAL_SD[sport];
    if (!prior) return null;
    const s = L.score && L.score[frac < 0.97 ? 'live' : 'pre'];
    const n = s ? (which === 'team' ? s.nt : s.n) : 0, sq = s ? s[which] : 0;
    const sd = n && Number.isFinite(sq) ? Math.sqrt((sq + PRIOR_N * prior * prior) / (n + PRIOR_N)) : prior;
    return sd * Math.sqrt(Math.max(0.03, Math.min(1, frac)));
  }
  /** Claude's low–high ranges are meant to catch 80% of outcomes. If they've been catching fewer, widen them (more, narrow them). */
  function rangeFactor(L) {
    const r = L && L.range;
    if (!r || !r.n) return 1;
    const c = (r.in + 0.8 * 20) / (r.n + 20);
    return Math.max(0.7, Math.min(2, 1.2816 / zOf((1 + c) / 2)));
  }
  /** An over / under pick that is just the side and the line, or a team's key or name before it ("ATA Over 1.5"). */
  const plainOU = (pk, names) => { const m = /^(.*?)(?:\b(?:over|under)\b\s*|(?:^|\s)[ou]\s?)\d/i.exec(String(pk || '').trim()); if (!m) return false; const pre = m[1].trim(); return !pre || (!!names && [...(names.a || []), ...(names.h || [])].some(n => normName(n) === normName(pre))); };
  /** Text with the two sides' names and keys taken out (so "&" or "and" in a team's name isn't read as a combination). */
  const noTeams = (x, names) => { let y = ` ${String(x || '').toLowerCase()} `; for (const n of [...(names?.a || []), ...(names?.h || [])].map(z => String(z || '').toLowerCase()).filter(z => z.length >= 2).sort((a, b) => b.length - a.length)) y = y.split(n).join(' '); return y; };
  const PART_TOKENS = /half|quarter|period|inning|1st|2nd|3rd|4th|first|race to|\b[12]h\b|\bh[12]\b|\bq[1-4]\b|\b[1-4]q\b|\bp[1-3]\b|\bf[357]\b/;
  function fillAlts(p, sport, label, T, frac = 1, L = getLearn(sport), names = null) {
    if (!p) return p;
    const rf = rangeFactor(L);
    const has = t => (t.alt_pick || t.alt_line) && +t.alt_confidence >= T;
    for (const t of p.player_props || []) {
      if (+t.confidence >= T || has(t)) continue;
      const over = t.pick === 'over', main = numIn(t.line), pr = +t.projection, lo = +t.range_low, hi = +t.range_high;
      if (!Number.isFinite(main) || !Number.isFinite(pr) || !Number.isFinite(lo) || !Number.isFinite(hi) || !(lo < pr && pr < hi)) continue;
      const sd = (rf * (over ? pr - lo : hi - pr)) / 1.2816;
      if (!(sd > 0)) continue;
      const cc = center(main, +t.confidence, sd, over), mu = over ? Math.min(cc, pr) : Math.max(cc, pr); // safe by both its confidence and its projection
      const r = safer(main, mu, sd, over, T);
      if (r && (!over || r.L > 0)) Object.assign(t, { alt_line: `${over ? 'Over' : 'Under'} ${r.L}`, alt_confidence: r.c, alt_hit_rate: '', alt_auto: true });
    }
    const tsd = learnedSd(sport, 'tot', frac, L), msd = learnedSd(sport, 'mar', frac, L), teamSd = learnedSd(sport, 'team', frac, L);
    if (!tsd) return p;
    for (const t of p.team_picks || []) {
      if (+t.confidence >= T || has(t)) continue;
      const m = String(t.market || ''), pk = String(t.pick || ''), both = `${m} ${pk}`.toLowerCase();
      if (PART_TOKENS.test(both) || /&|\band\b/.test(noTeams(both, names))) continue; // part-game markets (and combinations): too thin to stretch
      if (countsOf(t) || teamStatAlts(m)) continue; // corners, cards, team shots, touchdowns…: not measured in points, so the score's spread doesn't apply
      if (/total|^over|^under/.test(both) || plainOU(pk, names)) { // game or team total ("Over 70.5", "O 70.5", "USI Over 70.5")
        const ovw = /\bover\b|(?:^|\s)o\s?\d/i.test(pk) || rungLine(pk) != null, unw = /\bunder\b|(?:^|\s)u\s?\d/i.test(pk);
        if (!ovw && !unw) continue; // which side, it doesn't say: no safer line rather than a guess
        const over = ovw && !unw;
        const tm = String(t.team || ''), main = rungLine(pk) ?? (Number.isFinite(pickLine(pk)) ? pickLine(pk) : numIn(m)), sd = (tm && !/^(game|both|match|total|all|none|-)$/i.test(tm)) || /team total/.test(both) ? teamSd : tsd;
        if (!Number.isFinite(main)) continue;
        const r = safer(main, center(main, +t.confidence, sd, over), sd, over, T);
        if (r && (!over || r.L > 0)) Object.assign(t, { alt_pick: `${over ? 'Over' : 'Under'} ${r.L}`, alt_confidence: r.c, alt_auto: true });
      } else if (/spread|handicap|run line|puck line|line/.test(both) && msd) { // "BYU -9.5" → the same side with more room
        const mm = /^(.*?)\s*([+-]\d+(?:\.\d+)?)\s*$/.exec(pk.trim());
        if (!mm) continue;
        // margin needed to cover = -handicap; treat "margin" as the over side of that number
        const need = -+mm[2], mu = center(need, +t.confidence, msd, true), r = safer(need, mu, msd, true, T);
        if (r) { const h = -r.L; Object.assign(t, { alt_pick: `${mm[1].trim()} ${h > 0 ? '+' : ''}${h}`, alt_confidence: r.c, alt_auto: true }); }
      }
    }
    return p;
  }

  /** The chance a prop wins if its own projection is right: Poisson for things counted one at a time, else a spread from its range. */
  function propChance(t, lineTxt, over, count = COUNT_STAT.test(String(t.market || ''))) {
    const pr = +t.projection, L = lineIn(lineTxt);
    if (!Number.isFinite(pr) || !Number.isFinite(L)) return null;
    const v = Number.isFinite(+t.at0) ? +t.at0 : 0;
    if (count && pr - v <= 25) {
      // a whole-number projection is a "most likely" count (0 goals still leaves a fair chance of one): read it generously for an over
      const m = Math.max(0.03, pr - v + (over && Number.isInteger(pr) ? 0.69 : 0)), need = over ? Math.floor(L - v) + 1 : Math.ceil(L - v) - 1;
      if (need < 0) return over ? 1 : 0;
      let term = Math.exp(-m), sum = term; for (let i = 1; i <= (over ? need - 1 : need); i++) { term *= m / i; sum += term; }
      return over ? (need === 0 ? 1 : 1 - Math.min(1, sum)) : Math.min(1, sum);
    }
    const rsd = (+t.range_high - +t.range_low) / 2.563, sd = rsd > 0 ? rsd : Math.max(1, 0.35 * Math.abs(pr));
    return over ? phi((pr - L) / sd) : phi((L - pr) / sd);
  }
  const againstProj = (t, lineTxt, over) => { const pr = +t.projection, L = lineIn(lineTxt), tol = Math.max(0.25, 0.02 * Math.abs(L)); return Number.isFinite(pr) && Number.isFinite(L) && (over ? pr < L - tol : pr > L + tol); };
  /** Claude sometimes prices a prop one way while its own projection points the other ("Over 55.5 passes, 89%" — projecting 48).
   *  Then the projection wins: the confidence comes down to what the projection supports, and the panel says so. */
  function checkProps(pred) {
    // too sure for its own projection: it points the other way (by more than a whisker), or — for yards, points, passes… — it's 30+ points too sure
    const tooSure = (t, txt, ov, c) => { const pc = propChance(t, txt, ov); if (pc == null) return null; const gap = c - pc * 100; return (againstProj(t, txt, ov) && gap > 15) || (!COUNT_STAT.test(String(t.market || '')) && gap > 30) ? pc : null; };
    for (const t of pred?.player_props || []) {
      const over = t.pick === 'over', mainTxt = String(t.line || '');
      const pc = tooSure(t, mainTxt, over, +t.confidence);
      if (pc != null) { t.against_own = Math.round(+t.confidence); t.confidence = Math.max(3, Math.round(pc * 100)); }
      if (t.alt_line && +t.alt_confidence > 0) {
        const aOver = /under/i.test(t.alt_line) ? false : /over|\+/i.test(t.alt_line) ? true : over, pa = tooSure(t, t.alt_line, aOver, +t.alt_confidence);
        if (pa != null) { t.alt_against_own = Math.round(+t.alt_confidence); t.alt_confidence = Math.max(3, Math.round(pa * 100)); }
      }
    }
  }
  /** How often a prop pick itself would have won in the player's last games on Real, like "9/10": an Under counts the games that
   *  stayed under the line, an Over the games above it, a "60+" rung the games at 60 or more. null when the logs can't say. */
  function pickHitRate(logs, market, shown, over) {
    if (PART_MARKET.test(String(market || '').toLowerCase())) return null; // the logs hold whole games only
    const L = lineIn(shown);
    if (!Number.isFinite(L)) return null;
    let n = 0, w = 0;
    for (const b of logs || []) { const v = propValue(b, market); if (v == null) continue; n++; if (over ? v > L : v < L) w++; }
    return n >= 3 ? `${w}/${n}` : null;
  }
  /** Every prop's hit rate (and its alt line's) recounted from Real's own game logs, so it always says how often THE PICK won —
   *  Claude's count stays only where the logs can't be read (hit_src tells which). */
  function ownHitRates(pred, d) {
    const rows = (d?.key || []).map((p, i) => ({ player: p, i }));
    for (const t of pred?.player_props || []) {
      t.hit_src = 'claude'; if (t.alt_line) t.alt_hit_src = 'claude';
      const row = findBox(rows, t.player);
      if (!row) continue;
      const logs = (d.feeds?.[row.i]?.playerBoxScores || []).filter(b => b.played !== false).slice(0, 10);
      const main = pickHitRate(logs, t.market, String(t.line || ''), t.pick !== 'under');
      if (main) { t.hit_rate = main; t.hit_src = 'logs'; }
      // …and the same count over his games at tonight's venue (home or away), from the same logs
      const atHome = d.game && row.player.teamId != null ? row.player.teamId === d.game.homeTeamId : null, all = (d.feeds?.[row.i]?.playerBoxScores || []).filter(b => b.played !== false);
      const here = atHome == null ? [] : all.filter(b => b.homeTeamId != null && (b.homeTeamId === b.teamId) === atHome).slice(0, 10);
      const ven = here.length >= 3 ? pickHitRate(here, t.market, String(t.line || ''), t.pick !== 'under') : null;
      if (ven) { t.hit_venue = ven; t.hit_at = atHome ? 'home' : 'away'; } else { delete t.hit_venue; delete t.hit_at; }
      if (t.alt_line) {
        const aOver = /under/i.test(t.alt_line) ? false : /over|\+/i.test(t.alt_line) ? true : t.pick !== 'under', alt = pickHitRate(logs, t.market, String(t.alt_line), aOver);
        if (alt) { t.alt_hit_rate = alt; t.alt_hit_src = 'logs'; }
      }
    }
  }
  /** A hit rate as shown: { w, n } = the pick won w of the last n. Readings from before 1.18 hold Claude's own count, which for an
   *  under was sometimes the games that went OVER ("Under 2.5, 95%, hit 1/10") — there, the reading that fits the confidence is used. */
  function hitOf(t, alt) {
    const m = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(String((alt ? t.alt_hit_rate : t.hit_rate) || ''));
    if (!m || !+m[2] || +m[1] > +m[2]) return null;
    let w = +m[1]; const n = +m[2];
    if (!(alt ? t.alt_hit_src : t.hit_src)) {
      const under = alt ? /under/i.test(String(t.alt_line || '')) || (!/over|\+/i.test(String(t.alt_line || '')) && t.pick === 'under') : t.pick === 'under', c = +(alt ? t.alt_confidence : t.confidence) / 100;
      if (under && Number.isFinite(c) && Math.abs((n - w) / n - c) < Math.abs(w / n - c)) w = n - w;
    }
    return { w, n, logs: (alt ? t.alt_hit_src : t.hit_src) === 'logs' };
  }
  /** Confidence correction from the track record: once a confidence band has 15+ graded picks, move new confidences in that band
   *  toward what that band actually hit (shrunk toward no change while the sample is small, at most 12 points).
   *  Bands are 5 points wide all the way up — one "70+" band used to lump a 72 in with a 95, so every confident pick got the same
   *  shift — and each kind of market (totals, spreads, props over / under, alt lines…) keeps its own bands, used once they have 15+
   *  picks of their own; until then the band for all picks together applies. Between two band centres the shift is blended, so a
   *  74 and a 75 never get wildly different corrections. And the correction can't lift a pick past what its own projection
   *  supports (calibrateConf's cap). */
  const CAL_BANDS = ['50-54', '55-59', '60-64', '65-69', '70-74', '75-79', '80-84', '85-89', '90+'];
  const BAND_MID = { '50-54': 52, '55-59': 57, '60-64': 62, '65-69': 67, '70-74': 72, '75-79': 77, '80-84': 82, '85-89': 87, '90+': 93 };
  const CAL_MIN = 15;
  /** One band's correction: { by: points to add, at: the average confidence of the picks behind it } — or null under 15 picks. */
  function bandShift(table, own, k) {
    const b = own && own[k] && own[k].n >= CAL_MIN ? own[k] : table && table[k];
    if (!b || b.n < CAL_MIN) return null;
    const said = b.sum ? b.sum / b.n : BAND_MID[k], hit = (100 * b.hit) / b.n;
    return { at: said, by: Math.max(-12, Math.min(12, ((hit - said) * b.n) / (b.n + 30))) };
  }
  function calShift(table, c, own = null) {
    const k = calibBucket(c), s = bandShift(table, own, k);
    if (!s) return 0;
    const s2 = bandShift(table, own, CAL_BANDS[CAL_BANDS.indexOf(k) + (c >= s.at ? 1 : -1)]); // the band next door, on c's side
    if (!s2 || s2.at === s.at) return s.by;
    return s.by + (s2.by - s.by) * Math.min(1, Math.abs(c - s.at) / Math.abs(s2.at - s.at));
  }
  /** cap = what the pick's own projection supports (0–100, or null when that can't be told): the track record may lift a
   *  confidence up to it, never past it — an Under 3.5 on a 2.5-goal projection can't be corrected to 92%. Lowering is never capped. */
  function calibrateConf(t, key, rawKey, table, own = null, cap = null) {
    const c = +t[key];
    if (!Number.isFinite(c) || c < 50 || t[rawKey] != null) return;
    let a = c + calShift(table, c, own);
    const held = a > c && cap != null && Number.isFinite(+cap) && Math.round(a) > Math.round(Math.max(c, +cap));
    if (held) { a = Math.max(c, +cap); t[key === 'alt_confidence' ? 'alt_cal_held' : 'cal_held'] = Math.round(+cap); }
    a = Math.round(Math.max(50, Math.min(97, a)));
    if (a !== Math.round(c)) { t[rawKey] = c; t[key] = a; }
  }
  /** Claude's own numbers (main lines, its alt lines, the winner) get corrected by its record; the script's safer lines by theirs.
   *  support(t, isProp, alt) → what that pick's own projection supports (see supportOf). */
  function calibrate(p, sport, L = getLearn(sport), support = null) {
    if (!p || !settings.learn) return p;
    const by = L.calibBy || {};
    // with a support function, a pick whose support can't be worked out is never lifted (it can still come down)
    const one = (t, isProp, alt, table, own) => { const key = alt ? 'alt_confidence' : 'confidence', sup = support ? support(t, isProp, alt) : undefined;
      calibrateConf(t, key, alt ? 'raw_alt_confidence' : 'raw_confidence', table, own, sup === undefined ? null : sup == null ? +t[key] : sup);
      if (support && sup == null) delete t[alt ? 'alt_cal_held' : 'cal_held']; };
    for (const [list, isProp] of [[p.team_picks || [], false], [p.player_props || [], true]]) for (const t of list) {
      one(t, isProp, false, L.calib, by[marketCat(isProp ? 'prop' : 'team', t.market, t.pick)]);
      if ((t.alt_pick || t.alt_line) && !t.alt_auto) one(t, isProp, true, L.calib, by[isProp ? 'alt lines' : marketCat('alt', t.market, t.alt_pick)]);
    }
    if (p.winner) calibrateConf(p.winner, 'win_probability', 'raw_win_probability', L.calib, by.winner);
    return p;
  }
  function calibrateScriptAlts(p, sport, L = getLearn(sport), support = null) {
    if (!p || !settings.learn) return p;
    for (const [list, isProp] of [[p.team_picks || [], false], [p.player_props || [], true]]) for (const t of list) if (t.alt_auto) { const sup = support ? support(t, isProp, true) : undefined;
      calibrateConf(t, 'alt_confidence', 'raw_alt_confidence', L.calibScript, null, sup === undefined ? null : sup == null ? +t.alt_confidence : sup); if (support && sup == null) delete t.alt_cal_held; }
    return p;
  }
  /** The last word on every confidence — main lines, 2nd looks and safer lines alike — after the track record has had its say:
   *  • a pick about the score is never surer than the script's own price for it (the projection, the score and the clock) by more
   *    than 15 points — and not at all when it's a soccer pick that still needs a goal: "N more goals" is priced, not felt;
   *  • soccer: a pick that still needs a goal is never above 88%.
   *  support(t, isProp, alt) → the script's price (0–100 or null); needs(t, isProp, alt) → does it lose unless another goal comes. */
  /** Soccer safer lines from the script's own price. A goals market moves in whole goals, so "a bit more room" on a bell curve
   *  (what fillAlts does for high-scoring sports) is the wrong tool: here each line further out — Over 2.5 → 1.5 → 0.5, Under 2.5 →
   *  3.5 → 4.5, a handicap one goal kinder — is priced by the same goals maths the live tracker uses (game state, red cards, tonight's
   *  chances, the 88% cap on anything that still needs a goal), and the first one that clears the user's bar becomes the safer line. */
  function soccerAlts(pred, T, support, needs, names = null) {
    for (const t of pred?.team_picks || []) {
      if (+t.confidence >= T || countsOf(t) || ((t.alt_pick || t.alt_line) && !t.alt_auto && +t.alt_confidence >= T)) continue;
      const pk = String(t.pick || '').trim(), both = `${t.market || ''} ${pk}`.toLowerCase();
      if (/half|1st|2nd|first|second|corner|card|shot|booking|offside|race to|both teams|btts/.test(both) || PART_TOKENS.test(both) || /&|\band\b/.test(noTeams(both, names))) continue;
      if (/\b(over|under)\b/i.test(pk) && !plainOU(pk, names)) continue; // something else written before the side: not a plain total
      let cands = [];
      const ou = /^(?:.+?\s+)?(over|under)\s+(\d+(?:\.\d+)?)\s*$/i.exec(pk), hc = /^(.*?)\s*([+-]\d+(?:\.\d+)?)\s*$/.exec(pk);
      if (ou) { const over = /^over/i.test(ou[1]), L0 = +ou[2]; cands = [1, 2, 3].map(k => (over ? L0 - k : L0 + k)).filter(v => v > 0).map(v => `${over ? 'Over' : 'Under'} ${v}`); }
      else if (hc && /spread|handicap|line/.test(both)) { const h0 = +hc[2]; cands = [1, 2].map(k => h0 + k).map(v => `${hc[1].trim()} ${v > 0 ? '+' : ''}${v}`); }
      let priced = 0, found = false;
      for (const cand of cands) {
        const probe = { ...t, alt_pick: cand, alt_line: undefined }, sup = support(probe, false, true);
        if (sup == null) break;
        priced++;
        const c = Math.min(sup, needs(probe, false, true) ? GOAL_CAP * 100 : 95);
        if (c >= T) { Object.assign(t, { alt_pick: cand, alt_confidence: Math.round(c), alt_auto: true, alt_own: true }); delete t.alt_line; found = true; break; }
      }
      // nothing within reach clears the bar by the script's own price: a bell-curve guess from fillAlts doesn't stand in for it
      if (!found && priced === cands.length && cands.length && t.alt_auto) { delete t.alt_pick; delete t.alt_confidence; delete t.alt_auto; }
    }
    return pred;
  }
  function priceCheck(pred, sport, support, needs) {
    const fix = (t, isProp, alt) => {
      const key = alt ? 'alt_confidence' : 'confidence', c = +t[key];
      if (!Number.isFinite(c) || c <= 0 || (alt && !(t.alt_pick || t.alt_line))) return;
      const sup = support(t, isProp, alt), need = sport === 'soccer' && !!needs(t, isProp, alt), score = !isProp && !countsOf(t);
      let to = c, why = null;
      if (score && sup != null && c > sup + (need ? 0.5 : 15)) { to = sup; why = 'price'; }
      if (need && to > GOAL_CAP * 100) { to = GOAL_CAP * 100; why = why || 'goal'; }
      if (why && Math.round(to) < Math.round(c)) { t[alt ? 'alt_cut' : 'cut'] = { from: Math.round(c), why, sup: sup == null ? null : Math.round(sup) }; t[key] = Math.max(3, Math.round(to)); }
    };
    for (const [list, isProp] of [[pred?.team_picks || [], false], [pred?.player_props || [], true]]) for (const t of list) { fix(t, isProp, false); fix(t, isProp, true); }
    return pred;
  }
  /** What a pick is about, without its line, and which way it leans — so a pick on the other side of an earlier one can be spotted.
   *  → { key, dir: 'over' | 'under' | 'yes' | 'no' | 'a' | 'h', line } or null when that can't be told. */
  function pickSide(t, isProp, alt, names, sport) {
    if (isProp) {
      const txt = String((alt ? t.alt_line : t.line) || ''), over = alt ? (/under/i.test(txt) ? false : /over|\+/i.test(txt) ? true : t.pick !== 'under') : t.pick !== 'under', L = lineIn(txt);
      const mk = String(t.market || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\b(alt|live|own|line)\b/g, ' ').replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();
      const nm = normName(t.player).split(' '), who = `${nm[nm.length - 1]} ${(nm[0] || '')[0] || ''}`; // family name + first initial: "C. De Ketelaere" is "Charles De Ketelaere"
      return Number.isFinite(L) && mk && nm[0] ? { key: `prop|${who}|${mk}`, dir: over ? 'over' : 'under', line: L, first: nm.length > 1 ? nm[0] : '' } : null;
    }
    const pick = String((alt ? t.alt_pick : t.pick) || '').replace(/\((?:live|own line|alt|safer)[^)]*\)/gi, '').trim(), mk = String(t.market || ''), both = `${mk} ${pick}`.toLowerCase();
    if (!pick) return null;
    const w = gameWindow(both, sport, { live: null }, 1);
    if (w === false) return null;
    const win = w ? w.what : 'game', over = /\bover\b|^o\s?\d/i.test(pick) || rungLine(pick) != null, under = /\bunder\b|^u\s?\d/i.test(pick), tm = teamOf(t, names);
    if (/both teams|btts/.test(both) && !(over || under)) return { key: `btts|${win}`, dir: /\bno\b/i.test(pick) ? 'no' : 'yes' };
    if (over || under) {
      let L = rungLine(pick) ?? pickLine(pick); if (!Number.isFinite(L)) L = numIn(mk.replace(/\b(1st|2nd|3rd|4th)\b|\bh[12]\b|\b[12]h\b|\bq[1-4]\b/gi, ''));
      if (!Number.isFinite(L)) return null;
      const stat = countsOf(t), who = (tm !== undefined ? tm : sideIn(mk, names)) || 'game';
      return { key: `${stat ? 'stat ' + (t.counts && t.counts !== 'other' ? t.counts : stat[0].join('+')) : 'total'}|${who}|${win}`, dir: over ? 'over' : 'under', line: L };
    }
    if (/^(the )?(draw|tie)\b(?!\s*no bet)/i.test(pick) || /clean sheet|to nil|to score|overtime|\bot\b/.test(both)) return null;
    const side = sideIn(pick, names) || (tm !== undefined && tm !== null ? tm : sideIn(mk, names));
    return side ? { key: `result|${win}`, dir: side } : null;
  }
  /** What bet a pick is: the question (kind of market + what it counts + part of the game + who it is about), the side taken and the
   *  line — so the same pick under another name ("DAL +8.5" / "Dallas Mavericks +8.5"), further rungs of one ladder and the two sides
   *  of one market can be told apart. Deliberately cautious: two picks only share a bet when their markets say the same thing once the
   *  filler is taken out — "Total Games" is not "Total Sets", "Total Field Goals" is not the points total, "1st Set Winner" is not the
   *  match winner, a winning-margin band is not a spread — and a market it can't place gets no bet at all (such a pick is never folded).
   *  → { k, d, l } (l: the handicap or the line, null when there is none) or null. */
  const BET_FLUFF = /\b(spread|handicap|asian|puck ?line|run ?line|point ?spread|points?|pts|goals?|runs?|score|lines?|money ?line|ml|match|winner|win|to|result|full ?time|ft|totals?|over|under|ou|team|alt|alternate|alternative|live|own|game|incl|including|ot|overtime|main|the|of|in|a|and)\b/g;
  const BET_WINDOW = /\b(rest of (?:the )?(?:game|match)|remaining|from now|1st|2nd|3rd|4th|[5-9]th|first|second|third|fourth|half|quarter|period|innings?|[hqp][1-4]|[1-4][hq]|f[357]|\d+)\b/g;
  const betText = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, ' ').replace(/o\/u/g, ' ').replace(/[^a-z0-9. ]/g, ' ').replace(/\s+/g, ' ').trim();
  function betScope(market, names, hasWindow) {
    let m = ` ${betText(market)} `;
    for (const n of [...(names?.a || []), ...(names?.h || [])].map(betText).filter(x => x.length >= 2).sort((x, y) => y.length - x.length)) m = m.split(` ${n} `).join(' ');
    m = m.replace(/\d+\.\d+/g, ' ');                       // a line written into the market's name
    if (hasWindow) m = m.replace(BET_WINDOW, ' ');         // the part of the game is in the key already
    return m.replace(BET_FLUFF, ' ').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  }
  function betOf(t, isProp, alt, names, sport) {
    if (isProp) {
      const txt = String((alt ? t.alt_line : t.line) || ''), over = alt ? (/under/i.test(txt) ? false : /over|\+/i.test(txt) ? true : t.pick !== 'under') : t.pick !== 'under', L = lineIn(txt);
      const rest = /rest[\s-]+of[\s-]+(the[\s-]+)?(game|match)|remaining|from[\s-]+now/i.test(String(t.market || '')); // what he adds from the reading on, not his total
      const mk = betText(t.market).replace(/\b(alt|live|own|line)\b/g, ' ').replace(/\b(rest of (the )?(game|match)|remaining|from now)\b/g, ' ').replace(/\s+/g, ' ').trim(), nm = normName(t.player).split(' ');
      if (!Number.isFinite(L) || !mk || !nm[0]) return null;
      return { k: `prop|${nm[nm.length - 1]}|${mk}${rest ? ' (rest of the game)' : ''}`, d: over ? 'over' : 'under', l: L, who: nm.length > 1 ? nm[0] : '' }; // (tagBets adds the first name to k)
    }
    const pick = String((alt ? t.alt_pick : t.pick) || '').replace(/\((?:live|own line|alt|safer)[^)]*\)/gi, '').trim(), mk = String(t.market || ''), both = `${mk} ${pick}`.toLowerCase();
    if (!pick) return null;
    const w = gameWindow(both, sport, { live: null }, 1);
    if (w === false) return null;
    const rung = /^(\d+(?:\.\d+)?)\s?\+$/.exec(pick); // a ladder rung on a team number: "70+" = 70 or more
    const win = w ? w.what : 'game', over = /\bover\b|^o\s?\d/i.test(pick) || !!rung, under = /\bunder\b|^u\s?\d/i.test(pick), tm = teamOf(t, names);
    if (/both teams|btts/.test(both) && !(over || under)) return /^(yes|no)\b/i.test(pick) ? { k: `btts|${win}`, d: /^no\b/i.test(pick) ? 'no' : 'yes', l: null } : null;
    const scope = sport === 'tennis' && /\bgame\b/.test(betText(mk)) && /handicap|spread/.test(betText(mk)) && !/\bsets?\b/.test(betText(mk)) ? 'games' : betScope(mk, names, !!w); // (tennis: a game handicap counts games, not the match)
    if (over || under) {
      let L = rung ? +rung[1] - 0.5 : pickLine(pick); if (!Number.isFinite(L)) L = numIn(mk.replace(/\b(1st|2nd|3rd|4th)\b|\bh[12]\b|\b[12]h\b|\bq[1-4]\b/gi, ''));
      if (!Number.isFinite(L)) return null;
      const stat = countsOf(t), who = (tm !== undefined ? tm : sideIn(mk, names)) || 'game';
      const unit = stat ? 'stat ' + (t.counts && t.counts !== 'other' && String(t.counts).toLowerCase() !== 'score' ? String(t.counts).toLowerCase() : stat[0].join('+')) : scope ? 'of ' + scope : 'score';
      return { k: `total|${unit}|${who}|${win}`, d: over ? 'over' : 'under', l: L };
    }
    if (/^(the )?(draw|tie)\b(?!\s*no bet)/i.test(pick) || /clean sheet|to nil|to score|overtime|\bot\b|margin|exact|correct score|both halves|either half|from behind|\brace\b|last (team|to|goal|score|point)|highest scoring/.test(both)) return null;
    const side = sideIn(pick, names) || (tm !== undefined && tm !== null ? tm : sideIn(mk, names));
    if (!side) return null;
    const hc = /(?:^|\s)([+-]\d+(?:\.\d+)?)\s*$/.exec(pick);
    if (hc || /\b(pk|pick'?em)\s*$/i.test(pick)) return { k: `spread|${scope}|${win}`, d: side, l: hc ? +hc[1] : 0 };
    const fam = /double chance|\bor (the )?draw\b|\bdraw or\b/.test(both) ? 'double chance' : /draw no bet|\bdnb\b/.test(both) ? 'draw no bet' : 'moneyline';
    if (scope.replace(/\b(double chance|draw no bet|dnb|or draw|draw or|draw|no bet|or)\b/g, ' ').trim()) return null; // some other "who" market (a set, a margin, a special): left alone
    return { k: `${fam}|${win}`, d: side, l: null };
  }
  /** Tags every pick (and its safer line) with the bet it is, so the panel can show one row per bet (see sorted). Two props are the
   *  same player only when the first names agree — "Jalen Williams" and "Jaylin Williams" are two men; "C. De Ketelaere" is "Charles
   *  De Ketelaere" when he is the only De Ketelaere with that initial in the list. */
  const BETS_V = 3; // 3 (1.21): a player's rest-of-the-game number has its own key
  function tagBets(pred, names, sport) {
    if (!pred) return pred;
    for (const [list, isProp] of [[pred.team_picks || [], false], [pred.player_props || [], true]]) for (const t of list) {
      let b = null, ab = null;
      try { b = betOf(t, isProp, false, names, sport); ab = (isProp ? t.alt_line : t.alt_pick) ? betOf(t, isProp, true, names, sport) : null; } catch { /* a pick that can't be read is left alone */ }
      if (b) t.bet = b; else delete t.bet;
      if (ab) t.alt_bet = ab; else delete t.alt_bet;
    }
    const fulls = {}; // family name → the full first names seen for it
    for (const t of pred.player_props || []) for (const b of [t.bet, t.alt_bet]) if (b && b.who && b.who.length >= 2) { const fam = b.k.split('|')[1]; (fulls[fam] ||= new Set()).add(b.who); }
    for (const t of pred.player_props || []) for (const b of [t.bet, t.alt_bet]) {
      if (!b || b.named) continue;
      const fam = b.k.split('|')[1], cands = [...(fulls[fam] || [])].filter(f => !b.who || f[0] === b.who[0]);
      b.k += '|' + (b.who && b.who.length >= 2 ? b.who : cands.length === 1 ? cands[0] : b.who || '?'); b.named = 1;
    }
    pred.betsV = BETS_V;
    return pred;
  }
  /** In-game readings: a pick on a half, quarter, period or inning block that had less than a fifth of its time left when the reading
   *  was made (and that ends before the game does). A possession or two decides it and it is gone before you could act on it, so the
   *  panel doesn't show it as a pick (it stays saved and graded). */
  const CLOSING = 0.2;
  function markClosing(pred, sport, rec, fracLeft) {
    const e = 1 - (+fracLeft || 0);
    for (const [list, isProp] of [[pred?.team_picks || [], false], [pred?.player_props || [], true]]) for (const t of list) {
      delete t.closing;
      const w = gameWindow(`${t.market || ''} ${isProp ? '' : t.pick || ''}`.toLowerCase(), sport, rec, +fracLeft || 1);
      if (!w || w.what === 'rest of the game' || !(w.s1 < 1 - 1e-6) || !(e > w.s0 + 1e-6) || !(e < w.s1)) continue;
      const left = (w.s1 - e) / (w.s1 - w.s0);
      if (left < CLOSING) t.closing = { what: w.what, left: Math.round(left * 100) };
    }
    return pred;
  }
  /** Is the newer pick y on the other side of the earlier pick x? (For totals: only when the two can't both win.) */
  const sameFirst = (p, q) => !p || !q || p.length < 2 || q.length < 2 || p === q; // an initial matches a full first name; two different full first names are two players (Jalen / Jaylin Williams)
  const opposite = (x, y) => !!x && !!y && x.key === y.key && sameFirst(x.first, y.first) && x.dir !== y.dir && (y.dir === 'over' ? y.line >= x.line - 1e-9 : y.dir === 'under' ? y.line <= x.line + 1e-9 : true);
  /** No chasing: an in-game reading that takes the other side of a pick from an earlier reading (you may hold that one) has to clear
   *  the script's own price by a margin — FLIP_MIN — or it isn't shown as a pick. Either way the pick is marked, and the earlier
   *  picks it goes against are returned so the panel keeps them in view. earlier = [{ slot, rec }], oldest first. */
  const FLIP_MIN = 65;
  /** A who-wins bet (moneyline, a plain spread on the score, draw no bet, double chance) as the home margins M it wins on: a home pick
   *  wins for M ≥ lo, an away pick for M ≤ hi. Null for anything else. */
  function whoWins(b) {
    const p = String(b?.k || '').split('|'), fam = p[0];
    let win, h;
    if (fam === 'moneyline' || fam === 'draw no bet') { win = p[1]; h = 0; }     // must win (a draw is no win)
    else if (fam === 'double chance') { win = p[1]; h = 0.5; }                    // a win or a draw
    else if (fam === 'spread') { win = p[1] && !/^sets?$/.test(p[1]) ? `${p[1]}|${p[2]}` : p[2]; h = +b.l || 0; } // a spread: on the score (a tennis set handicap too: the sets decide the match), or on its own count (corners, games) — the same arithmetic on that margin
    else return null;
    if (b.d === 'h') return { win, lo: Math.floor(-h) + 1, hi: Infinity };        // home: M + h > 0
    if (b.d === 'a') return { win, lo: -Infinity, hi: Math.ceil(h) - 1 };         // away: -M + h > 0
    return null;
  }
  /** The side a who-wins pick takes, for the no-chasing check when betOf leaves the market alone (a 3-way result, 1X2, a 60-minute or
   *  regulation line, to win both halves…): { key: 'result|<part of the game>', dir: side } — the 1.20 rule. Null for anything else. */
  const whoSide = (t, alt, names, sport) => { let x = null; try { x = pickSide(t, false, alt, names, sport); } catch { x = null; } return x && /^result\|/.test(x.key) ? x : null; };
  /** Same question for two bets: the same key — for props the same player (first names checked leniently, as sameFirst does). */
  const sameQuestion = (x, y) => { if (!x || !y) return false; if (/^prop\|/.test(x.k) && /^prop\|/.test(y.k)) { const a = x.k.split('|'), b = y.k.split('|'); return a[1] === b[1] && a[2] === b[2] && sameFirst(x.who || a[3], y.who || b[3]); } return x.k === y.k; };
  /** How two bets relate (1.21): 'same' (the same bet), 'rung' (same question and side, another line), 'against' (they can't both win),
   *  { mid: [lo, hi], margin, side } (who-wins bets on the two teams of the same part of the game that both win in between — still the
   *  other side for no chasing, as in 1.20), { mid: [lo, hi] } (an over and an under that both win in between — not the other side),
   *  or null (unrelated). */
  const againstRel = rel => rel === 'against' || !!rel?.side;
  function betRelation(x, y) {
    if (!x || !y) return null;
    if ((restBet(x) || restBet(y)) && x.at !== y.at) { x = wholeOf(x); y = wholeOf(y); if (!x || !y) return null; } // "the rest of the game" from two moments: compared as the whole-game bets they amount to
    const wx = whoWins(x), wy = whoWins(y);
    if (wx && wy) {
      if (wx.win !== wy.win) return null;
      if (x.d === y.d) return x.k === y.k ? (x.l === y.l ? 'same' : 'rung') : null;
      const lo = (x.d === 'h' ? wx : wy).lo, hi = (x.d === 'a' ? wx : wy).hi;
      if (lo > hi) return 'against';
      return { mid: [lo, hi], margin: true, side: true }; // the other team in the same part of the game: the other side for no chasing (as in 1.20), though both win in between
    }
    if (wx || wy || !sameQuestion(x, y)) return null;
    if (x.d === y.d) return x.l === y.l ? 'same' : 'rung';
    if (x.l == null || y.l == null) return 'against'; // yes / no
    if (!/^(over|under)$/.test(x.d) || !/^(over|under)$/.test(y.d)) return null; // (no other two-sided bet gets the totals arithmetic)
    const o = x.d === 'over' ? x.l : y.l, u = x.d === 'over' ? y.l : x.l, lo = Math.floor(o) + 1, hi = Math.ceil(u) - 1;
    return lo > hi ? 'against' : { mid: [lo, hi] };
  }
  /** A bet on "the rest of the game" counts from the moment its reading was made: two of them from different readings are two bets. */
  const restBet = b => !!b && /rest of the game/.test(String(b.k || ''));
  /** A pick's bet (or its safer line's), as tagBets saved it — worked out again for a pick saved without it. For a rest-of-the-game bet
   *  also its reading's time (at) and where things stood then (base: the score, that side's score, the margin, or the count the pick
   *  stood at — at0), so betRelation can compare it with bets from other moments in whole-game terms. live = the reading's score. */
  const betObj = (t, isProp, alt, names, sport, at, live) => {
    let b = alt ? t?.alt_bet : t?.bet;
    if (b === undefined) { try { b = betOf(t, isProp, alt, names, sport); } catch { b = null; } }
    if (!b) return null;
    if (!restBet(b)) return b;
    const a = +live?.away, h = +live?.home, p = String(b.k).split('|'), fam = p[0];
    let base = null;
    if (isProp || (fam === 'total' && !/^(score|of )/.test(p[1] || ''))) base = Number.isFinite(+t?.at0) ? { s: +t.at0 } : null; // a player's or a team number: what it stood at then
    else if (live && Number.isFinite(a) && Number.isFinite(h)) {
      if (fam === 'total') base = { s: p[2] === 'a' ? a : p[2] === 'h' ? h : a + h };
      else if (fam === 'spread' || fam === 'moneyline') base = { m: b.d === 'h' ? h - a : b.d === 'a' ? a - h : null };
    }
    return { ...b, at, base: base && (base.s != null || base.m != null) ? base : null };
  };
  /** A rest-of-the-game bet as the whole-game bet it amounts to, or null when that can't be told: a total from 1-0 "Under 2.5 from
   *  here" is a whole-game Under 3.5; "WGA -2.5 from here" with WGA 10 up is a whole-game WGA -12.5 (winning what's left is that
   *  margin plus the lead it had). Bets that aren't about the rest of the game come back as they are. */
  function wholeOf(b) {
    if (!restBet(b)) return b;
    if (!b.base) return null;
    const p = String(b.k).split('|');
    if (p[0] === 'prop') return b.base.s == null ? null : { k: b.k.replace(' (rest of the game)', ''), d: b.d, l: b.l + b.base.s, who: b.who };
    if (p[0] === 'total') return b.base.s == null ? null : { k: b.k.replace('|rest of the game', '|game'), d: b.d, l: b.l + b.base.s };
    if (b.base.m == null) return null;
    if (p[0] === 'spread') return { k: b.k.replace('|rest of the game', '|game'), d: b.d, l: (+b.l || 0) - b.base.m };
    if (p[0] === 'moneyline') return { k: `spread||game`, d: b.d, l: -b.base.m }; // winning what's left = winning by more than the lead it had (or by any if behind)
    return null;
  }
  /** Every reading a new one must not chase (1.21): every saved slot reading — the one being replaced too (a score or drift update lands
   *  in the same slot as the reading it replaces) — and every earlier copy kept inside them, once each, oldest first. */
  function heldReadings(P, kind) {
    if (kind === 'pre') return [];
    const out = [], seen = new Set();
    for (const [slot, r] of Object.entries(P || {})) for (const rec of [r, ...(r?.earlier || [])]) { if (!rec?.pred || rec.graded?.void || seen.has(rec.at)) continue; seen.add(rec.at); out.push({ slot, rec }); } // (a reading of a game that wasn't played holds nothing)
    return out.sort((x, y) => (x.rec.at || 0) - (y.rec.at || 0));
  }
  /** What the panel calls a reading: "the 6-12", "the pre-game", "the halftime". */
  const readingName = r => (r?.live ? `${r.live.away}-${r.live.home}` : r?.atHalf ? 'halftime' : 'pre-game');
  function flipCheck(pred, earlier, support, names, sport, nowLive = null, decided = () => false) {
    tagBets(pred, names, sport); // (the safer lines too — they're in by now)
    const held = []; // every pick a held reading showed that's still open (a lost or won pick can't be chased; a moneyline and a spread on the same side are two bets)
    for (const { slot, rec } of earlier || []) for (const [t, isProp] of shownOf(rec.pred)) { if (decided(t, isProp, rec)) continue; const b = betObj(t, isProp, !!t.promoted, namesOf(rec) || names, sport, rec.at, rec.live), ps = isProp ? null : whoSide(t, !!t.promoted, namesOf(rec) || names, sport); if (b || ps) held.push({ b, ps, t, isProp, slot, rec }); }
    const against = new Map();
    for (const [list, isProp] of [[pred?.team_picks || [], false], [pred?.player_props || [], true]]) for (const t of list) {
      delete t.flip; delete t.alt_flip;
      for (const alt of [false, true]) {
        if (alt && !(t.alt_pick || t.alt_line)) continue;
        const b0 = alt ? t.alt_bet : t.bet, b = b0 && restBet(b0) ? betObj(t, isProp, alt, names, sport, 'now', nowLive) : b0, ps = isProp ? null : whoSide(t, alt, names, sport);
        const hs = held.filter(x => x.isProp === isProp && (x.b && b ? againstRel(betRelation(x.b, b)) : !!x.ps && !!ps && x.ps.key === ps.key && x.ps.dir !== ps.dir)); // (a who-wins pick betOf leaves alone: by its side, as in 1.20)
        if (!hs.length) continue;
        if (held.some(x => x.isProp === isProp && (x.b && b ? /^(same|rung)$/.test(String(betRelation(x.b, b))) : !!x.ps && !!ps && x.ps.key === ps.key && x.ps.dir === ps.dir && !x.b === !b))) continue; // back to a pick you may hold (after a flip in between): not chasing
        const h = hs[hs.length - 1], sup = support(t, isProp, alt); // the newest held pick it goes against names it
        t[alt ? 'alt_flip' : 'flip'] = { vs: shownText(h.t, h.isProp), conf: shownConf(h.t), slot: h.slot, made: readingName(h.rec), sup: sup == null ? null : Math.round(sup), clear: sup != null && sup >= FLIP_MIN };
        for (const x of hs) against.set(`${x.rec.at}|${shownText(x.t, x.isProp)}`, x);
      }
    }
    return [...against.values()];
  }

  /** Percentages sometimes come back as decimals (0.57 for 57%) — turn them into 0-100 everywhere. */
  const asPct = v => { const x = +v; return Number.isFinite(x) && x > 0 && x <= 1 ? Math.round(x * 1000) / 10 : x; };
  function fixPercents(p) {
    if (!p || typeof p !== 'object') return p;
    if (p.winner) p.winner.win_probability = asPct(p.winner.win_probability);
    for (const k of ['team_picks', 'player_props', 'poll_picks', 'picks']) for (const t of p[k] || []) if (t) { t.confidence = asPct(t.confidence); if (t.risk_clear != null) t.risk_clear = asPct(t.risk_clear); if (t.alt_confidence != null) t.alt_confidence = asPct(t.alt_confidence); }
    return p;
  }

  /** Pulls the JSON object out of Claude's reply text. */
  function parseJson(text) {
    try { return JSON.parse(text); } catch { /* fall through */ }
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(text.slice(a, b + 1)); } catch { /* fall through */ } }
    return null;
  }

  /** Claude sometimes writes the direction into a prop's line or market ("Under 1.5", "Shots on target Under"); keep one of each. */
  function tidyProps(pred) {
    for (const t of pred?.player_props || []) {
      const dir = /^\s*(over|under)\b/i.exec(String(t.line || ''));
      if (dir && !t.pick) t.pick = dir[1].toLowerCase();
      if (/\d/.test(String(t.line || ''))) t.line = String(t.line).replace(/\b(over|under)\b|^\s*[ou](?=\s*\d)/gi, '').replace(/\s+/g, ' ').trim();
      if (t.market) t.market = String(t.market).replace(/\s+(over|under)\s*$/i, '').trim();
      if (t.alt_line) { let a = String(t.alt_line).replace(/\b(over|under)(\s+\1\b)+/gi, '$1').trim(); if (/^\d/.test(a)) a = `${t.pick === 'under' ? 'Under' : 'Over'} ${a}`; t.alt_line = a; }
    }
  }
  /** A box line's column names, with a repeated one numbered (Real shows LNG for rushing and again for receiving: "LNG", "LNG 2"). */
  const rowLabels = b => { const seen = {}; return (b?.statValues || []).map(q => String(q.label || '').trim()).filter(Boolean).map(l => { const n = (seen[l.toLowerCase()] = (seen[l.toLowerCase()] || 0) + 1); return n > 1 ? `${l} ${n}` : l; }); };
  /** The stat names Real shows in its box scores for this sport, in Real's order (remembered per sport, newest data first). */
  const realLabelsSaved = gv('realLabels', {});
  function realLabels(d, sport) {
    const order = [], seen = new Set();
    const add = b => { for (const l of rowLabels(b)) { if (seen.has(l.toLowerCase())) continue; seen.add(l.toLowerCase()); order.push(l); } };
    for (const b of d?.stats?.playerBoxScores || []) add(b);
    for (const full of Object.values(d?.deep || {})) for (const b of full?.playerBoxScores || []) add(b);
    for (const f of d?.feeds || []) for (const b of (f?.playerBoxScores || []).slice(0, 3)) add(b);
    if (order.length >= 4 && sport) { if (JSON.stringify(realLabelsSaved[sport]) !== JSON.stringify(order)) { realLabelsSaved[sport] = order; gs('realLabels', realLabelsSaved); } return order; }
    return realLabelsSaved[sport] || order;
  }
  /** The different box-score lines Real shows in this sport (e.g. outfield players vs keepers), most common first, with a couple of
   *  example players and positions for each, from previous games' box scores. */
  function realLines(d) {
    const sigs = new Map();
    const add = b => {
      const labs = rowLabels(b);
      if (labs.length < 2) return;
      const k = labs.join('|'), e = sigs.get(k) || { labs, n: 0, pos: new Set(), who: [] };
      e.n++; if (b.position) e.pos.add(String(b.position));
      const nm = b.player?.lastName || b.player?.displayName || b.lastName || b.player?.name;
      if (nm && e.who.length < 3 && !e.who.includes(nm)) e.who.push(nm);
      sigs.set(k, e);
    };
    for (const b of d?.stats?.playerBoxScores || []) add(b);
    for (const full of Object.values(d?.deep || {})) for (const b of full?.playerBoxScores || []) add(b);
    let list = [...sigs.values()].sort((a, b) => b.n - a.n);
    const within = (a, b) => { let j = 0; for (const x of b) if (x === a[j]) j++; return j === a.length; }; // a's columns appear in b, in the same order
    list = list.filter((e, i) => !list.some((f, j) => j !== i && f.labs.length > e.labs.length && within(e.labs, f.labs))); // a shorter copy of a bigger line (e.g. a player who barely played)
    list = list.filter((e, i) => !list.some((f, j) => j < i && f.labs.length === e.labs.length && f.labs.filter((l, k) => l !== e.labs[k]).length <= 1)); // the same line with one column named differently
    return list.slice(0, 8).map(e => ({ labs: e.labs.map(l => l.toUpperCase()), pos: [...e.pos].slice(0, 6), who: e.who, n: e.n }));
  }
  /** Puts player projections in Real's own stat names (what its box score shows, in capitals) and in Real's order. */
  function realStatNames(pred, d, sport) {
    const labels = realLabels(d, sport);
    if (!labels.length) { for (const pl of pred?.player_projections || []) if (Array.isArray(pl.stats)) for (const st of pl.stats) st.stat = String(st.stat || '').toUpperCase(); return; }
    const byLow = Object.fromEntries(labels.map((l, i) => [l.toLowerCase(), i]));
    const toReal = name => {
      const low = String(name || '').trim().toLowerCase();
      if (low in byLow) return labels[byLow[low]];
      const bare = low.replace(/[^a-z0-9%+/]/g, '');
      const hit = labels.find(l => { const lb = l.toLowerCase().replace(/[^a-z0-9%+/]/g, ''); return lb === bare || lb + 's' === bare || lb + 'es' === bare; });
      if (hit) return hit;
      for (const [re, alts] of PROP_STATS) if (re.test(String(name || ''))) for (const a of alts) if (a.length === 1) { const lab = a[0].split('#')[0]; if (lab.toLowerCase() in byLow) return labels[byLow[lab.toLowerCase()]]; }
      return null;
    };
    for (const pl of pred?.player_projections || []) {
      if (!Array.isArray(pl.stats)) continue;
      const out = [], used = new Set();
      for (const st of pl.stats) { const r = toReal(st.stat); const key = (r || String(st.stat)).toLowerCase(); if (used.has(key)) continue; used.add(key); out.push({ ...st, stat: r ? r.toUpperCase() : String(st.stat || '').toUpperCase(), real: !!r }); }
      out.sort((a, b) => (a.real ? byLow[a.stat.toLowerCase()] : 999) - (b.real ? byLow[b.stat.toLowerCase()] : 999));
      pl.stats = out.map(({ real, ...x }) => x);
      const by = Object.fromEntries(pl.stats.map(x => [x.stat, x])), has = l => labels.some(x => x.toUpperCase() === l);
      for (const [pct, base] of [['FG%', 'FG'], ['3FG%', '3FG'], ['FT%', 'FTS'], ['PASS%', 'PASS'], ['CMP%', 'C/ATT']]) {
        const b = by[base]; if (!has(pct) || by[pct] || !b || !(+b.att > 0)) continue;
        pl.stats.push({ stat: pct, value: Math.round((1000 * +b.value) / +b.att) / 10 });
      }
      if (has('TS%') && !by['TS%'] && by.PTS && by.FG && +by.FG.att > 0) { const fta = +(by.FTS?.att) || 0, tsa = +by.FG.att + 0.44 * fta; if (tsa > 0) pl.stats.push({ stat: 'TS%', value: Math.round((1000 * +by.PTS.value) / (2 * tsa)) / 10 }); }
      pl.stats.sort((a, b) => (a.stat.toLowerCase() in byLow ? byLow[a.stat.toLowerCase()] : 999) - (b.stat.toLowerCase() in byLow ? byLow[b.stat.toLowerCase()] : 999));
    }
    pred.statOrder = labels.map(l => l.toUpperCase());
    const lines = realLines(d); if (lines.length) pred.statLines = lines.map(x => x.labs);
  }
  /** Older answers stored stats as { label: value }; new ones as [{ stat, value }]. The panel takes either. */
  const statsOf = s => (Array.isArray(s) ? Object.fromEntries(s.filter(x => x && x.stat).map(x => [x.stat, x.value])) : s || {});

  function callClaude(body) {
    return new Promise((resolve, reject) => {
      netTally('POST', 'api.anthropic.com');
      GM_xmlhttpRequest({
        method: 'POST',
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'content-type': 'application/json', 'x-api-key': keyNow(), 'anthropic-version': '2023-06-01' },
        data: JSON.stringify(body),
        timeout: 480000,
        onload: r => {
          let j = null;
          try { j = JSON.parse(r.responseText); } catch { /* below */ }
          if (r.status !== 200 || !j) { const e = new Error((j && j.error && j.error.message) || `Claude API error ${r.status}`); e.status = r.status; return reject(e); }
          try { if (gradingOff || gv('gradingOffKey', '')) { gradingOff = null; gs('gradingOffKey', ''); } } catch { /* reviews resume at the next round */ } // the key works: reviews aren't paused any more
          resolve(j);
        },
        onerror: () => reject(new Error('Could not reach the Claude API')),
        ontimeout: () => reject(new Error('Claude took too long — try Refresh')),
      });
    });
  }

  /** One structured-output call (falls back to plain JSON if the schema isn't accepted). */
  async function claudeJson(system, user, schema, hint, maxTokens) {
    const model = MODELS[settings.model] ? settings.model : 'claude-sonnet-5-5';
    const base = { model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] };
    let j;
    try { j = await callClaude({ ...base, output_config: { format: { type: 'json_schema', schema } } }); }
    catch (e) { if (e.status !== 400 || !/output_config|format|schema|json/i.test(e.message)) throw e; note('Structured output refused, used plain JSON', `${settings.model}: ${e.message}`); j = await callClaude({ ...base, system: system + '\n\n' + hint }); }
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const u = j.usage || {}, m = MODELS[model], big = m.bigAt && (u.input_tokens || 0) > m.bigAt;
    return { json: parseJson(text), cost: ((u.input_tokens || 0) * (big ? m.bigIn : m.inUsd) + (u.output_tokens || 0) * (big ? m.bigOut : m.outUsd)) / 1e6, model, truncated: j.stop_reason === 'max_tokens' };
  }

  /** Two steps: (1) a reading of the game made without any odds or lines, (2) picks against Real's lines from that fixed reading. */
  async function askClaude(briefing, lines, logs, live = false, sport = null, onStep = () => {}, recheck = [], model = null, held = []) {
    if (!settings.apiKey) throw new Error('no-key');
    const record = sport ? learnBlock(sport) : '';
    const liveTxt = live ? ` THIS GAME IS IN PROGRESS — see LIVE NOW${typeof live === 'string' ? ` (right now: ${live})` : ''}. This is an in-game update: predict the FINAL result from here, and keep player_projections to the ~8 most important players per team so the update is quick.` : '';
    const r1 = await claudeJson(READING_SYSTEM, `Today is ${new Date().toDateString()}.${liveTxt}${record ? '\n\n' + record + '\n' : ''} Briefing:\n\n${briefing}`, READING_SCHEMA, READING_HINT, 30000);
    const reading = fixPercents(r1.json);
    if (!reading || !reading.winner) throw new Error(r1.truncated ? 'Claude ran out of room before finishing — press Refresh.' : 'Claude did not return a prediction');
    // Basketball: the projected total leans on the script's backtested scoring model as well as Claude's reading (the weights are
    // learned from both one's misses on your graded games). Claude's margin is kept, so who wins doesn't change — only the points.
    if (model && sport && reading.projected_points) {
      const base = model.live || model.pre, mT = base && base.final, pp = reading.projected_points, ca = +pp.away, ch = +pp.home;
      if (Number.isFinite(ca) && Number.isFinite(ch) && ca + ch > 0 && Number.isFinite(mT)) {
        const wM = modelWeight(sport, !!model.live), m = ch - ca;
        let T = wM * mT + (1 - wM) * (ca + ch);
        // soccer, in-game: when the goals have run well ahead of the chances created, the total never goes above the model's — luck doesn't raise the rate
        if (model.soccer && model.live?.lucky) T = Math.min(T, mT);
        const dp = model.soccer ? 100 : 10; // goals to two decimals, points to one
        let na = Math.round(((T - m) / 2) * dp) / dp, nh = Math.round(((T + m) / 2) * dp) / dp;
        if (model.soccer) { // a final score is never below what's already on the board, and never negative
          const sc = model.live?.sc || [0, 0], fa = Math.max(sc[0], na), fh = Math.max(sc[1], nh), over = fa + fh - Math.max(T, sc[0] + sc[1]);
          na = fa; nh = fh;
          if (over > 0.005) { const ra = na - sc[0], rh = nh - sc[1], tot = ra + rh; if (tot > 0) { na = Math.round((na - (over * ra) / tot) * dp) / dp; nh = Math.round((nh - (over * rh) / tot) * dp) / dp; } }
        }
        reading.claude_points = { away: ca, home: ch };
        reading.model_points = { away: +base.a.toFixed(model.soccer ? 2 : 1), home: +base.h.toFixed(model.soccer ? 2 : 1), total: +mT.toFixed(model.soccer ? 2 : 1), weight: +wM.toFixed(2), live: !!model.live, ...(model.soccer && model.live ? { lucky: !!model.live.lucky, xg: model.live.xg, reds: model.live.reds } : {}) };
        reading.projected_points = { away: na, home: nh };
        if (reading.winner && model.keys && !model.soccer) reading.winner.projected_score = `${model.keys[0]} ${Math.round(na)} - ${model.keys[1]} ${Math.round(nh)}`; // (a soccer scoreline stays the reading's own: 1.4 – 1.1 isn't "1 - 1")
      }
    }
    onStep('Picking against the lines (reading is locked)');
    let r2 = null, picksError = null;
    try {
      const picksUser = [
        (live ? `LIVE GAME — right now: ${typeof live === 'string' ? live : 'in progress'}. Only picks that are still open at this score.` : 'Pre-game.') + ((m => (m ? `\n${m[0].replace(/ Wherever this briefing says.*$/, '')}` : ''))(/^Start on the user's own clock: .*$/m.exec(String(briefing || '')))),
        `# THE READING (fixed)\n${JSON.stringify({ summary: reading.summary, winner: reading.winner, projected_points: reading.projected_points, period_points: reading.period_points || [], team_stats: reading.team_stats || [], market_reads: reading.market_reads || [], player_projections: reading.player_projections, key_factors: reading.key_factors, risks: reading.risks })}`,
        reading.model_points ? `projected_points blend the reading (${reading.claude_points.away}-${reading.claude_points.home}) with the script's own scoring model (${reading.model_points.away}-${reading.model_points.home}, total ${reading.model_points.total}) — use projected_points for totals${reading.model_points.lucky ? '. The goals so far are well ahead of the chances created (xG): that is luck, so nothing here assumes the scoring keeps coming at that pace' : ''}.` : '',
        `# LINES LISTED ON REAL (numbers only)\n${lines || '(no lines listed for this game)'}`,
        `# LAST GAMES (each key player's recent values, newest first)\n${logs || '(none)'}`,
        held.length ? `# PICKS FROM EARLIER READINGS OF THIS GAME (the user may already hold these) — NO CHASING: don't take the other side of one of these just because the score has moved. Take the other side only when the reading's projection clears the new line by a clear margin; then say in the reason that it goes against the earlier pick, and why the projection (not the scoreline) supports it. (The "~N% now" figures are for you only — never quote them in a reason.)\n${held.map(x => '- ' + x).join('\n')}` : '',
        recheck.length ? `# SECOND LOOK — earlier picks to recheck with the live game (the user may already have gone with them). Recheck each: if it's now 60%+ (at the main line or a live alt), include it with rechecked=true; if it's a coin flip or worse now, include it with its honest confidence and rechecked=true so the user knows where it stands; and only if the other side of it is now better by the reading's projection (not because the score moved) and clears it by a clear margin, add that as its own pick and say in its reason that it goes against the earlier pick — otherwise leave the other side out. (The "~N% now" figures are for you only — never quote them in a reason; give the rechecked pick its own honest confidence.)\n${recheck.map(x => '- ' + x).join('\n')}` : '',
        record,
        minConf() > 65 ? `# YOUR BAR: the user only sees picks at ${minConf()}%+ — make alt_pick / alt_line land around ${Math.min(93, minConf() + 5)}–${Math.min(95, minConf() + 15)}% (further from the main number) so every pick has a version that clears it.` : '',
      ].filter(Boolean).join('\n\n');
      r2 = await claudeJson(PICKS_SYSTEM, picksUser, PICKS_SCHEMA, PICKS_HINT, 24000);
      if (r2?.truncated || !r2?.json) { // ran long: ask once more for a tighter answer
        onStep('The picks ran long — asking again, briefer');
        const r3 = await claudeJson(PICKS_SYSTEM + '\n- KEEP IT SHORT this time: one short sentence for each reason and against; at most 8 team picks and 15 props.', picksUser, PICKS_SCHEMA, PICKS_HINT, 24000);
        if (r3?.json && !r3.truncated) { r3.cost += r2?.cost || 0; r2 = r3; } else if (r3) r2 = { ...r3, cost: r3.cost + (r2?.cost || 0) };
      }
    } catch (e) { picksError = String((e && e.message) || e); note('Picks step failed', picksError); }
    const picks = fixPercents(r2?.json || {}) || {};
    const pred = { ...reading, team_picks: picks.team_picks || [], player_props: picks.player_props || [] };
    if (picksError || !r2?.json) pred.picksError = picksError || 'Claude did not return picks';
    return { pred, cost: r1.cost + (r2?.cost || 0), model: r1.model, truncated: r1.truncated || !!r2?.truncated };
  }

  /* ================================================================== */
  /*  Learner: grade finished games against what was predicted, and keep  */
  /*  a per-sport record, calibration, projection bias and a playbook of  */
  /*  lessons that's fed into every future prediction for that sport.     */
  /* ================================================================== */

  const learnKey = sport => `learn:${sport}`;
  const emptyLearn = () => ({ games: 0, rec: {}, calib: {}, calibScript: {}, statErr: {}, risk: { misses: 0, yes: 0, partly: 0, no: 0 }, playbook: [], updatedAt: 0,
    shown: { w: 0, l: 0 }, score: {}, range: { n: 0, in: 0, below: 0, above: 0 }, mix: {}, calibBy: {}, partErr: {}, teamErr: {}, readRec: {}, readBands: {} });
  const CALIB_V = 2; // 2 = 5-point bands up to 90+ and per-market tables (1 had a single "70+" band)
  /** 1.25 — the readings the misses asked for that are built now. One row each: the sports the section runs in, the section (its "# "
   *  heading), and the names the reviews asked for it under ("|" between them). The names are read as readingKey writes them — the game's
   *  sides as TEAM / PLAYER, every number as N — so "2ND" here also reads "SECOND" and "NND" (from "2nd"), "1ST" / "3RD" / "4TH" likewise,
   *  "3PT" reads "THREE-POINT", "3-POINT" ("N-POINT") and "3PT"; a "-" is a hyphen, a space or nothing. An alias is the whole name (a
   *  side's "TEAM" / "PLAYER" before it allowed): "TARGET SHARE VS ZONE COVERAGE" or "COMEBACKS AWAY FROM HOME" ask for something narrower
   *  that nothing builds, and stay asks. The section's own name counts too, but only for a record older than the row (`since`, the
   *  FIX_BUILT_V the row came in): later, an ask under the section's own name was made with the section in the briefing — take it deeper.
   *  noteFix counts such an ask as "would have warned" for that section (the review should weigh it more), not as a reading to build;
   *  getLearn moves a record's asks over (fixBuilt) on every load, so an ask an old tab wrote after the move goes too (L.fix.v: the
   *  FIX_BUILT_V the record was last moved under — add rows with the next `since` and raise it when more asks are built). An ask
   *  nothing here covers stays an ask. */
  const FIX_BUILT_V = 2; // (2 = 1.26: Grok's readings)
  const FIX_BUILT = [
    // basketball
    ['hoops', 'MINUTES BY GAME SCRIPT', 'BLOWOUT MINUTES( DECAY)? | MINUTES IN (CLOSE|BLOWOUT|ONE-SIDED) GAMES | CLOSE-GAME MINUTES | GARBAGE-TIME MINUTES'],
    ['hoops', 'THREE-POINT VARIANCE & FREE THROWS', '3PT( SHOOTING)? (VARIANCE|DEPENDENCE|RELIANCE|VOLATILITY) | FT RATE ALLOWED | FREE-THROW RATE ALLOWED | FOUL DISCIPLINE'],
    ['hoops', 'STEALS & ASSISTS SPREAD', 'STEALS? (DISTRIBUTION|SHARE|CONCENTRATION) | ASSISTS? (SHARE|DISTRIBUTION|CONCENTRATION)'],
    // basketball, 1.26 (Grok's readings)
    ['hoops', 'SCORING MODEL', 'BLOWOUT (CHANCE|PROBABILITY|RISK|RATE) | GARBAGE-TIME (CHANCE|RISK) | ONE-SIDED GAME (CHANCE|RISK)', 2],
    ['hoops', 'REBOUND & ASSIST CHANCES', 'REBOUND(ING)? (CHANCES|OPPORTUNIT(Y|IES)|SHARE|RATE) | AVAILABLE REBOUNDS | ASSIST (CHANCES|OPPORTUNIT(Y|IES)|RATE) | ASSIST SHARE OF (TEAM )?BASKETS', 2],
    ['hoops', 'FOUL LOAD', 'FOUL (TROUBLE|RATE|LOAD|PRONENESS)( HISTORY| RISK)? | FOUL-PRONE (PLAYERS?|BIGS?) | PERSONAL FOULS?', 2],
    ['hoops', 'THIN-SAMPLE PLAYERS', 'THIN-SAMPLE( PLAYERS?)? | SMALL-SAMPLE PLAYERS? | (CALL-UPS?|ROOKIES?|DEBUTS?|NEW SIGNINGS?)( MINUTES| ROLE)?', 2],
    ['hoops', 'MINUTES FROM HERE', 'LIVE MINUTES( PROJECTION)? | MINUTES (REMAINING|LEFT|FROM HERE)', 2],
    ['hoops', 'SHOOTING VS VOLUME', 'SHOOTING (REGRESSION|LUCK|VARIANCE) | (SHOT|SHOOTING) VOLUME | FG% REGRESSION', 2],
    ['hoops', 'PACE & EFFICIENCY', 'PACE MATCHUP | POSSESSIONS? (PROJECTION|MATCHUP) | OPPONENT-ADJUSTED (RATINGS?|NET RATING|EFFICIENCY) | TURNOVER COLLISION', 2],
    ['hoops', 'WITH / WITHOUT', 'MISSING-MAN (SHARE-OUT|MINUTES) | MINUTES REDISTRIBUTION', 2],
    // basketball and football
    ['hoops football', 'HALVES & LEAD SWINGS', '2ND-HALF (SWING|FADE|MARGIN|COLLAPSE) | LEAD (DECAY|SWINGS?|EROSION|PROTECTION) | HALFTIME LEADS? | 4TH-QUARTER MARGIN | 1ST-HALF SCORING SHARE | TRAILING-TEAM 2ND-HALF( SCORING)?'],
    // football
    ['football', 'TARGET & CARRY SHARE', 'TARGET SHARE | RUSH(ING)? SHARE( SPLIT)? | CARRY SHARE | CATCH RATE | BACKFIELD SPLIT'],
    ['football', 'SCORING BURSTS', 'SCORING (BURSTS?|SPURTS?) | QUARTER BURSTS?'],
    // football, 1.26 (Grok's readings)
    ['football', 'RED-ZONE TOUCHES', 'RED-ZONE (TOUCHES|USAGE|SHARE|TARGETS|CARRIES|ROLE|OPPORTUNITIES) | GOAL-LINE (CARRIES|ROLE|USAGE|WORK|BACK) | INSIDE THE N( USAGE| TOUCHES)?', 2],
    ['football', 'QUARTERBACK STARTS', 'BACKUP-QB( SPLITS| IMPACT)? | QB CHANGE | STARTING QB SPLITS', 2],
    ['football', 'SITUATIONAL FOOTBALL', 'TURNOVER LUCK | FUMBLE (RECOVERY|LUCK) | SACK RATE | PASS PROTECTION | PASS RUSH (MATCHUP|RATE)', 2],
    ['football', 'PER-PLAY EFFICIENCY', 'PLAY VOLUME | PLAYS PER GAME | (OFFENSIVE )?TEMPO', 2],
    // soccer
    ['soccer', 'XG & COMEBACKS', 'XG (GAP|DOMINANCE)( PERSISTENCE)? | COMEBACKS? | RESPONSE TO (CONCEDING|GOING BEHIND|FALLING BEHIND)'],
    ['soccer', 'TRAILING-SIDE PRESSURE', 'TRAILING-(SIDE|TEAM) (PRESSURE|SHOT LIFT|SHOTS?|SHOT VOLUME|XG|ATTACK|OFFENSE) | TRAILING OFFENSE | LIVE CHANCE RATE | (SHOTS?|XG|CHANCES?) BY (THE )?SCORE( STATE)? | (SCORE|GAME)-STATE (SHOTS?|XG|PRESSURE)'],
    ['soccer', 'PENALTIES & SET-PIECE TAKERS', 'SET-PIECE (TAKERS?|THREAT|SCORERS?) | PENALTY (TAKERS?|TAKING) | SPOT-KICK TAKERS?'],
    ['soccer', 'KEEPERS VS EXPECTED', '(GOAL)?KEEPER (XGOTA|LOAD|GOALS PREVENTED|SHOT-STOPPING|VS EXPECTED)( REGRESSION)? | XGOTA | GOALS PREVENTED'],
    // hockey
    ['nhl', 'SHOT VOLUME & SCORE STATE', 'SHOT SHARE( BY (THE )?SCORE( STATE)?)? | SHOT SUPPRESSION | SHOT-VOLUME( TREND)? | SHOTS? BY (THE )?SCORE( STATE)? | BLOCK(ED SHOTS?)? VOLUME | TRAILING OFFENSE'],
    ['nhl', 'SPECIAL TEAMS MATCHUP', '(PP|POWER-PLAY) (CONVERSION|MATCHUP|EFFICIENCY)( VS (PK|PENALTY KILL))? | PP VS PK | SPECIAL-TEAMS (MATCHUP|EDGE)'],
    ['nhl', 'LATE GOALS & EMPTY NETS', 'REMAINING-GOALS( PACE)? | EMPTY-NET( GOALS?| RATE)? | EMPTY-NETTERS? | LATE GOALS | 3RD-PERIOD (SCORING|GOALS)'],
  ].map(([inS, to, asked, since = 1]) => {
    const FIX_SPORTS = { hoops: [...HOOPS], football: ['nfl', 'ncaaf'], soccer: ['soccer'], nhl: ['nhl'], baseball: ['mlb', 'ncaabb'], tennis: ['tennis'], ufc: ['ufc'], golf: ['golf'] };
    const src = asked.replace(/ \| /g, '|').replace(/-/g, '[- ]?') // (only the top-level separators, always written " | ": a space inside a group — "EMPTY-NET( GOALS?| RATE)?" — is part of the name)
      .replace(/\b3PT\b/g, '(?:THREE|N|3)[- ]?(?:POINT|PT)S?').replace(/\b1ST\b/g, '(?:FIRST|NST|1ST)').replace(/\b2ND\b/g, '(?:SECOND|NND|2ND)')
      .replace(/\b3RD\b/g, '(?:THIRD|NRD|3RD)').replace(/\b4TH\b/g, '(?:FOURTH|NTH|4TH)');
    return { sports: new Set(inS.split(' ').flatMap(g => FIX_SPORTS[g])), to, since, re: new RegExp(`^(?:(?:TEAM|PLAYER)'?S? )?(?:${src})$`) };
  });
  /** The built section that covers a reading a review asked for (its name as readingKey writes it), in this sport — null when none does.
   *  `from`: the FIX_BUILT_V a record was last moved under — a section's own name counts only for rows newer than that (see above). */
  const fixCover = (name, sport, from = 0) => { const k = String(name || '').toUpperCase().replace(/\s+/g, ' ').trim(); return (k && FIX_BUILT.find(b => b.sports.has(sport) && (k === b.to ? b.since > from : b.re.test(k)))?.to) || null; }; // ("SCORING BURSTS" is an alias of its own section too: the name itself goes by `since` alone)
  /** Moves a record's asks that a built section now covers (FIX_BUILT) into "would have warned" under that section, their counts kept,
   *  so the 🔧 report and the next readings stop asking for what is built. Run on every load (getLearn): an alias is moved whenever it
   *  turns up; a section's own name only by the rows newer than the record's mark (L.fix.v), so a take-deeper ask is never moved. Returns
   *  the names moved. */
  function fixBuilt(L, sport) {
    const F = L?.fix;
    if (!F) return [];
    const moved = [], into = new Set(), from = +F.v || 0;
    for (const [name, e] of Object.entries(F.add || {})) {
      const to = fixCover(name, sport, from);
      if (!to) continue;
      const w = ((F.warned ||= {})[to] ||= { n: 0 });
      w.n += +e?.n || 0;
      if ((+e?.at || 0) >= (+w.at || 0)) { if (e?.last) w.last = e.last; if (e?.at) w.at = e.at; }
      delete F.add[name]; moved.push(name); into.add(to);
    }
    const ent = Object.entries(F.warned || {}); // (at most 80 names, as noteFix keeps them — never the ones just moved in)
    if (into.size && ent.length > 80) F.warned = Object.fromEntries(ent.sort((x, y) => into.has(y[0]) - into.has(x[0]) || y[1].n - x[1].n || (y[1].at || 0) - (x[1].at || 0)).slice(0, 80));
    F.v = FIX_BUILT_V;
    return moved;
  }
  /** The saved record for a sport. A record from before the finer bands is rebuilt once, from every graded reading still saved. */
  const calibTried = new Set(); // sports whose old record has been looked at this session — the rebuild reads every saved reading, so it's never done twice
  function getLearn(sport) {
    const L = Object.assign(emptyLearn(), gv(learnKey(sport), {}));
    if (L.games && L.calibV !== CALIB_V) {
      let ok = false;
      if (!calibTried.has(sport)) { calibTried.add(sport); try { ok = rebuildCalib(sport, L); } catch (e) { note('Rebuilding the confidence check failed', errLine(e)); } }
      if (!ok) { // nothing saved to rebuild from: the old "70+" band can't be split, so it's only kept for show
        if (L.calib?.['70+']) { (L.calibOld ||= {})['70+'] = L.calib['70+']; delete L.calib['70+']; }
        if (L.calibScript?.['70+']) delete L.calibScript['70+'];
      }
      L.calibV = CALIB_V; gs(learnKey(sport), L);
    }
    L.calibV = CALIB_V;
    if (L.fix) { // (1.25: the asks for readings built since go to the section that covers them — on every load, so one an old tab wrote later goes too; saved only when something moved or the mark was behind)
      const v0 = +L.fix.v || 0; let moved = [];
      try { moved = fixBuilt(L, sport); } catch (e) { note('Moving the built readings in the record failed', errLine(e)); }
      if (moved.length || v0 < FIX_BUILT_V) { L.fix.v = FIX_BUILT_V; gs(learnKey(sport), L); }
    }
    return L;
  }
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  /** Record categories saved as "halftime …" cover every in-game reading (live, halftime, 2nd half), so that's what they're called. */
  const catName = c => String(c).replace(/^halftime /, 'in-game ');

  /** A single quarter, period or inning (not a half, nor the first five innings). */
  const SHORT_PART = /\b(\d{1,2}(st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\s+(quarter|qtr|period|inning)\b|\b(quarter|period|inning)\s+[1-9]\b|\b[qi][1-9]\b|\bp[1-3]\b|\b[1-4]q\b/;
  function marketCat(type, market, pick) {
    const m = `${market || ''} ${pick || ''}`.toLowerCase();
    if (type === 'prop') return /\bunder\b/.test(m) ? 'props under' : 'props over';
    if (type === 'poll') return 'polls';
    if (type !== 'winner' && SHORT_PART.test(m)) return 'quarter / period'; // (1.22: one quarter, period or inning — short and swingy, graded apart, safer lines too)
    if (type === 'alt') return 'alt lines';
    if (type === 'winner') return 'winner';
    if (/spread|handicap|run ?line|puck ?line|[+-]\d+(\.\d)?\b(?!.*\b(over|under)\b)/.test(m) && !/total|over|under/.test(m)) return 'spread';
    if (/total|over|under/.test(m)) return 'total';
    if (/money ?line|\bml\b|to win|winner/.test(m)) return 'moneyline';
    return 'other';
  }
  const calibBucket = c => (c >= 90 ? '90+' : CAL_BANDS[Math.max(0, Math.min(7, Math.floor((c - 50) / 5)))]);

  /** W = winner, T1… = team picks, P1… = props, Q1… = polls; an alt line is its pick's ref plus "a". */
  function refMap(pred) {
    const m = {};
    if (pred?.winner) m.W = { kind: 'winner', it: pred.winner };
    (pred?.team_picks || []).forEach((t, i) => (m['T' + (i + 1)] = { kind: 'team', it: t }));
    (pred?.player_props || []).forEach((t, i) => (m['P' + (i + 1)] = { kind: 'prop', it: t }));
    (pred?.poll_picks || []).forEach((t, i) => (m['Q' + (i + 1)] = { kind: 'poll', it: t }));
    return m;
  }
  function withRefs(pred) {
    const c = JSON.parse(JSON.stringify(pred || {}));
    for (const [ref, { it }] of Object.entries(refMap(c))) {
      it.ref = ref;
      for (const k of ['raw_confidence', 'raw_alt_confidence', 'raw_win_probability', 'alt_auto', 'cal_held', 'alt_cal_held', 'hit_src', 'alt_hit_src', 'cut', 'alt_cut', 'flip', 'alt_flip', 'bet', 'alt_bet', 'closing', 'live0', 'alt_live0']) delete it[k]; // the panel's own bookkeeping: not part of what's graded
    }
    if (Array.isArray(c.market_reads)) c.market_reads.forEach((x, i) => { if (x && typeof x === 'object') x.ref = 'M' + (i + 1); }); // the yes/no chances: M1, M2…
    return c;
  }
  /** One graded pick matched back to the saved prediction: what kind it is, and the confidence that was given before any correction. */
  function gradedPick(items, p) {
    const rm = /^([WTPQ]\d*)(A?)$/.exec(String(p.ref || '').toUpperCase().trim()), ref = rm && items[rm[1]], isAlt = !!(rm && rm[2]);
    const it = ref?.it, type = ref ? (isAlt ? 'alt' : ref.kind) : p.type;
    // Claude's own number (before any correction) is what gets checked; the script's safer lines have their own table
    const conf = !it ? +p.confidence : isAlt ? +(it.raw_alt_confidence ?? it.alt_confidence) : ref.kind === 'winner' ? +(it.raw_win_probability ?? it.win_probability) : +(it.raw_confidence ?? it.confidence);
    return { ref, it, isAlt, type, conf, script: !!(isAlt && it?.alt_auto), base: marketCat(type, it?.market || p.market, it?.pick || p.pick) };
  }
  /** Adds one graded pick to the confidence check: the band for all picks, and the band for its kind of market. */
  function calibNote(L, x, won) {
    if (!Number.isFinite(x.conf) || x.conf < 50) return;
    const k = calibBucket(x.conf), add = table => { const b = (table[k] ||= { n: 0, hit: 0, sum: 0 }); b.n++; b.sum = (b.sum || 0) + x.conf; if (won) b.hit++; };
    if (x.script) { add((L.calibScript ||= {})); return; }
    add((L.calib ||= {})); add(((L.calibBy ||= {})[x.base] ||= {}));
  }
  /** Older results fade a little with each newly graded game, so the check follows how the picks are doing lately. */
  const calibFade = L => { for (const table of [L.calib || {}, L.calibScript || {}, ...Object.values(L.calibBy || {})]) for (const b of Object.values(table)) { b.n *= 0.99; b.hit *= 0.99; if (b.sum) b.sum *= 0.99; } };
  /** Rebuilds a sport's confidence check from every graded reading still saved (oldest first), in the current bands. */
  function rebuildCalib(sport, L) {
    let keys = [];
    try { keys = (GM_listValues() || []).filter(k => (PRED_KEY_RE.exec(k) || [])[1] === sport); } catch { return false; }
    const recs = keys.map(k => gv(k, null)).filter(r => r && r.graded && !r.graded.void && Array.isArray(r.graded.picks)).sort((x, y) => (x.graded.at || 0) - (y.graded.at || 0));
    if (!recs.length) return false;
    L.calib = {}; L.calibScript = {}; L.calibBy = {};
    for (const r of recs) {
      calibFade(L);
      const items = refMap(r.pred);
      for (const p of r.graded.picks) if (p.result === 'win' || p.result === 'loss') calibNote(L, gradedPick(items, p), p.result === 'win');
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /*  1.20 — the reading's three tables are graded too: the score by part */
  /*  (period_points), each side's team numbers (team_stats) and its      */
  /*  yes/no chances (market_reads). The first two are checked by the     */
  /*  script against Real's final box; the third by the box where the box */
  /*  settles it, else by the review. What comes out goes into the track  */
  /*  record that every later reading of that sport is given.             */
  /* ------------------------------------------------------------------ */
  const numOk = v => v !== null && v !== undefined && v !== '' && Number.isFinite(+v);
  /** The parts Real lists for a finished game, in order, as [away, home] — only when they add up to the final score, so a box with
   *  holes in it never grades anything. Baseball's hits / errors columns ("H", "E") are left out, and a half-inning that wasn't
   *  needed (the home side ahead after 8½) counts as 0. A hockey game won in a shoot-out is one goal short of its final score. */
  function playedParts(periods, game, sport) {
    const REG = REG_PERIODS[sport] || 0, fa = +game?.awayTeamScore, fh = +game?.homeTeamScore;
    if (!REG || !Number.isFinite(fa) || !Number.isFinite(fh)) return null;
    const list = (periods || []).filter(p => p && !/^[a-z]$/i.test(String(p.label ?? '').trim())).map(p => [numOk(p.awayTeamScore) ? +p.awayTeamScore : null, numOk(p.homeTeamScore) ? +p.homeTeamScore : null]).filter(x => x[0] != null || x[1] != null);
    if (REG === 9) for (const x of list) { if (x[0] == null) x[0] = 0; if (x[1] == null) x[1] = 0; }
    if (!list.length || list.some(x => x[0] == null || x[1] == null)) return null;
    const sa = list.reduce((n, x) => n + x[0], 0), sh = list.reduce((n, x) => n + x[1], 0);
    const shootout = sport === 'nhl' && list.length > REG && sa === sh && Math.abs(fa - fh) === 1 && Math.min(fa, fh) === sa;
    return (sa === fa && sh === fh) || shootout ? list : null;
  }
  /** What the reading's name for a part of the game points at: H1, Q3, P2, I1 (one inning), F5 (the first five), L4 (the last
   *  four of nine), S2 (a set) — also "1st half", "3Q", "set 2" → { kind, k }, or null. */
  function partOf(label) {
    const t = String(label ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), ORD = { '1st': 1, first: 1, '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4, '5th': 5, fifth: 5 }, KIND = { half: 'h', quarter: 'q', period: 'p', inning: 'i', set: 's' };
    let m;
    if ((m = /^([hqpisfl]) ?(\d{1,2})$/.exec(t))) return { kind: m[1], k: +m[2] };
    if ((m = /^(\d) ?([hqp])$/.exec(t))) return { kind: m[2], k: +m[1] };
    if ((m = /^(1st|first|2nd|second|3rd|third|4th|fourth|5th|fifth) (half|quarter|period|inning|set)$/.exec(t))) return { kind: KIND[m[2]], k: ORD[m[1]] };
    if ((m = /^(half|quarter|period|inning|set) (\d)$/.exec(t))) return { kind: KIND[m[1]], k: +m[2] };
    if ((m = /^(?:first|1st) (\d|three|five|seven) innings$/.exec(t))) return { kind: 'f', k: { three: 3, five: 5, seven: 7 }[m[1]] || +m[1] };
    return null;
  }
  /** The real score of that part → { a, h, s0 } (s0: where it starts, as a share of regulation; null for a tennis set), or null. */
  function partActual(part, sport, played, game) {
    const { kind, k } = part, REG = REG_PERIODS[sport] || 0;
    if (!(k >= 1)) return null;
    if (kind === 's') {
      const A = game?.additionalInfo?.awayScoreInfo?.setScores?.[k - 1], H = game?.additionalInfo?.homeScoreInfo?.setScores?.[k - 1];
      return sport === 'tennis' && A && H && numOk(A.games) && numOk(H.games) ? { a: +A.games, h: +H.games, s0: null } : null;
    }
    if (!played || !REG) return null;
    const reg = played.slice(0, REG), sum = (from, to) => reg.slice(from, to).reduce((n, x) => [n[0] + x[0], n[1] + x[1]], [0, 0]);
    if (REG !== 9 && reg.length < REG) return null;
    let r = null, s0 = 0;
    if (REG === 9) {
      if (kind === 'i' && k <= reg.length) { r = reg[k - 1]; s0 = (k - 1) / 9; }
      else if (kind === 'f' && k <= reg.length && k <= 9) r = sum(0, k);
      else if (kind === 'l' && reg.length === 9 && k <= 8) { r = sum(9 - k, 9); s0 = (9 - k) / 9; }
    } else if (kind === 'h' && k <= 2) { r = REG === 2 ? reg[k - 1] : REG === 4 ? sum((k - 1) * 2, k * 2) : null; s0 = (k - 1) / 2; }
    else if ((kind === 'q' && REG === 4 && k <= 4) || (kind === 'p' && k <= REG)) { r = reg[k - 1]; s0 = (k - 1) / REG; }
    return r ? { a: r[0], h: r[1], s0 } : null;
  }
  /** period_points against the real score of each part → [{ part, pa, ph, aa, ah }]. An in-game reading is only checked on parts
   *  that hadn't started when it was made: the others carry (part of) the real score already, and would flatter the record. */
  function gradeParts(pred, sport, played, game, inGame, frac) {
    const out = [], e0 = 1 - (+frac || 0);
    if (inGame && !(+frac > 0)) return out;
    for (const x of pred?.period_points || []) {
      const part = partOf(x?.period), pa = +x?.away, ph = +x?.home;
      if (!part || !numOk(x?.away) || !numOk(x?.home)) continue;
      const act = partActual(part, sport, played, game), name = `${part.kind.toUpperCase()}${part.k}`;
      if (!act || out.some(o => o.part === name) || (inGame && (act.s0 == null || act.s0 < e0 - 0.03))) continue;
      out.push({ part: name, pa, ph, aa: act.a, ah: act.h });
    }
    return out;
  }
  /** A tennis player's match numbers from the points Real lists (tennisSummary): aces, double faults, breaks of serve, games won. */
  function tennisNum(tn, side, stat) {
    if (!tnWhole(tn) || !tn.S) return null; // only when every game of the match is there — a few notable games are not a count
    const me = tn.S[side === 'a' ? 'away' : 'home'], op = tn.S[side === 'a' ? 'home' : 'away'];
    if (/double faults?/.test(stat)) return me.df;
    if (/\baces?\b/.test(stat)) return me.ace;
    if (/\bbreaks?\b/.test(stat)) return op.sg - op.held;
    if (/\bgames\b/.test(stat)) return (tn.sets || []).length ? tn.sets.reduce((n, r) => n + (side === 'a' ? r[1] : r[2]), 0) : null;
    return null;
  }
  /** True when the team box holds real numbers (Real lists an all-zero box for games it has no stats for). */
  const boxReal = tb => (tb || []).some(t => (t.statValues || []).some(q => { const v = parseStat(q.value); return !!v && v.some(x => x !== 0); }));
  /** team_stats against the final box → [{ team, side, stat, projected, low, high, actual }]: only what the box counts (TEAM_STATS;
   *  football touchdowns from the players' lines; tennis from the match's points). */
  function gradeTeamNums(pred, sport, names, game, stats, tn) {
    const out = [], tb = stats?.gameBoxScore?.teamBoxScores, pb = stats?.playerBoxScores, seen = new Set();
    if (!names || (sport !== 'tennis' && !boxReal(tb))) return out; // (Real's "teamBoxScoreDisabled" only hides the box on its own page — women's college games carry real numbers under it)
    for (const x of pred?.team_stats || []) {
      const stat = String(x?.stat || '').toLowerCase().replace(/\s+/g, ' ').trim(), side = sideIn(String(x?.team || ''), names);
      if (!stat || !side || !numOk(x.value) || seen.has(`${side}|${stat}`)) continue;
      const alts = sport === 'tennis' ? null : teamStatAlts(stat);
      const actual = sport === 'tennis' ? tennisNum(tn, side, stat) : alts ? teamCount(tb, pb, side === 'a' ? game.awayTeamId : game.homeTeamId, alts) : null;
      if (actual == null || !Number.isFinite(actual)) continue;
      seen.add(`${side}|${stat}`);
      out.push({ team: tkOf(names, side), side, stat, projected: +x.value, low: numOk(x.low) ? +x.low : null, high: numOk(x.high) ? +x.high : null, actual });
    }
    return out;
  }
  // What kind of yes/no question a read is — the track record keeps one line per kind. The first match wins, so the order matters
  // ("tie-break" before "tie", "half-time draw" before "draw").
  const READ_KINDS = [
    ['tiebreak', /tie[- ]?break/], ['straight sets', /straight[- ]sets/], ['deciding set', /deciding set|final set|goes? the distance|\b(third|3rd|fifth|5th) set/], ['first set', /\b(1st|first) set/],
    ['goals in both halves', /(goals?|scor\w*) in both halves|both halves.{0,12}(goals?|scor)/], ['both teams to score', /both (teams?|sides?) (to )?scor|\bbtts\b/], ['clean sheet / shutout', /clean sheet|shut ?out|to nil/],
    ['lead at half-time', /half[- ]?time|at (the )?half\b|at the break/], ['goal in the 1st half', /\b(1st|first)[- ]half/], ['run in the 1st inning', /\b(1st|first) inning|\b[ny]rfi\b/],
    ['overtime', /overtime|extra innings|extra time|\bot\b/], ['to score first', /scores? first|first (goal|to score|score|scorer|run|basket|points?|touchdown)|opening (goal|score)/],
    ['close game', /\bor (fewer|less)\b|\bwithin \d|one[- ](score|possession)/], ['red card', /red card|sent off|sending[- ]off/], ['penalty', /penalt/], ['empty-net goal', /empty[- ]net/],
    ['power-play goal', /power[- ]?play/], ['defensive or special-teams touchdown', /defensive|special[- ]teams|pick[- ]six|return (td|touchdown)/], ['home run', /home runs?|homers?\b/], ['the draw', /\bdraw\b|\btie\b/],
  ];
  const readText = market => String(market || '').toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim();
  const readKind = market => { const t = readText(market); for (const [k, re] of READ_KINDS) if (re.test(t)) return k; return 'other'; };
  // 1.23.10 — wordings the final box can't settle as asked (readTruth leaves them to the review): a part of the game that isn't the question's
  // own ("in the 3rd period", "2nd half", "after 75'"), a count above one ("2+", "over 1.5"), two questions in one ("BTTS & over 2.5"), a kind
  // of score the box doesn't name ("a penalty goal", "first touchdown")
  const READ_WINDOW = /\b(?:1st|2nd|3rd|4th|5th|6th|7th|8th|9th|first|second|third|fourth|fifth|final|last|opening)\s+(?:half|quarter|qtr|period|inning|innings|frame|set|\d+\s*(?:minutes?|mins?|innings))\b|\b(?:first|last|final|opening)\s+\d+\b|\b[qp][1-4]\b|\b[1-4][qh]\b|\bf5\b|\bminutes?\b|\bmins?\b|\d\s*'|\b(?:before|after|until)\s+(?:the\s+)?(?:\d|half|break|end|interval)|\bby\s+(?:the\s+)?(?:\d+(?:st|nd|rd|th)|\d+\s*'|half|break|end|interval)|\bin the \d+(?:st|nd|rd|th)\b|\bstoppage|\binjury time|\blate\b|\bearly\b|\bregulation\b|\b60[- ]?min/;
  const READ_OWN_WINDOW = { 'goal in the 1st half': /\b(?:1st|first)[- ]half\b/g, 'run in the 1st inning': /\b(?:1st|first) inning\b/g, 'lead at half-time': /half[- ]?time|at (?:the )?half\b|at the break/g, 'first set': /\b(?:1st|first) set\b/g, 'deciding set': /deciding set|final set|\b(?:third|3rd|fifth|5th) set\b/g };
  const READ_COUNT = /\d\s*\+|\b(?:over|o)\s*\d|\bat least\s+(?:two|three|four|[2-9])|\b(?:two|three|four|five|multiple|several|[2-9])\s+(?:or more\s+)?(?:[a-z-]+\s+){0,2}?(?:goals?|home ?runs?|homers?|hrs?|cards?|reds?|runs?|touchdowns?|tds?|penalt\w*|tie[- ]?breaks?|sets?|ppgs?)\b|\bmore than\s+(?:one|1|\d)|\bmulti/;
  const READ_COMBO = /\s(?:&|\+|and|plus)\s|\bor\b(?!\s+(?:more|fewer|less)\b)/;
  const READ_ANY_SCORE = new Set(['both teams to score', 'to score first', 'goal in the 1st half', 'goals in both halves', 'run in the 1st inning', 'clean sheet / shutout']);
  const READ_SUBJECT = /penalt|own[- ]?goal|header|headed|free[- ]?kick|set[- ]?piece|corner|power[- ]?play|short[- ]?handed|empty[- ]?net|home ?runs?|homers?|field goal|touchdown|\btds?\b|safety|three|3[- ]?pointer|dunk|substitute|\bsub\b|defender|midfielder|striker|anytime/;
  const READ_AFTER = /\b(another|again|anymore|any more|one more|additional|further|later|still|from (?:here|now)|rest of|remaining|next)\b|\b(?:second|third|fourth|2nd|3rd|4th) (?:goal|run|power[- ]?play|pp|ppg|touchdown|td|home run|homer|red card|card|score|basket|try|point)\b/;
  const READ_BANDS = ['0-19', '20-39', '40-59', '60-79', '80-100'];
  const readBand = p => READ_BANDS[Math.max(0, Math.min(4, Math.floor(+p / 20)))];
  /** What Real's final box settles about a game, for the yes/no reads: the score after regulation, by half, who scored first (soccer:
   *  from the scorers' minutes; baseball: the visitors bat first; elsewhere only when one side scored alone in the first part with a score), sendings-off, home runs,
   *  power-play goals, tennis sets. Anything it can't settle is left undefined / null. */
  function finalFacts(sport, game, stats, names, tn) {
    const REG = REG_PERIODS[sport] || 0, fa = +game?.awayTeamScore, fh = +game?.homeTeamScore, tb = stats?.gameBoxScore?.teamBoxScores;
    const F = { names, REG, final: Number.isFinite(fa) && Number.isFinite(fh) ? [fa, fh] : null, played: sport === 'tennis' ? null : playedParts(stats?.gameBoxScore?.periods, game, sport) };
    const P = F.played, real = boxReal(tb);
    const both = lab => { const x = teamStatValue(tb, game.awayTeamId, [[lab]]), y = teamStatValue(tb, game.homeTeamId, [[lab]]); return real && x != null && y != null && game.awayTeamId !== game.homeTeamId ? [x, y] : null; };
    if (P && REG !== 9 && P.length >= REG) {
      const reg = P.slice(0, REG), sum = (from, to) => reg.slice(from, to).reduce((n, x) => [n[0] + x[0], n[1] + x[1]], [0, 0]);
      F.ft = sum(0, REG);
      F.halves = REG === 2 ? [reg[0], reg[1]] : REG === 4 ? [sum(0, 2), sum(2, 4)] : null;
    }
    if (sport === 'soccer') {
      const sc = stats?.metadata?.scorers, min = x => { const m = /(\d+)\D*(\d+)?/.exec(String(x)); return m ? +m[1] + (+m[2] || 0) / 100 : NaN; };
      if (F.ft && F.ft[0] + F.ft[1] === 0) F.first = 'none';
      else if (sc?.goals && F.ft) {
        const ga = (sc.goals.away || []).flatMap(g => (g.minutes || []).map(min)), gh = (sc.goals.home || []).flatMap(g => (g.minutes || []).map(min));
        if (ga.length + gh.length >= F.ft[0] + F.ft[1] && [...ga, ...gh].every(Number.isFinite)) { const ma = Math.min(...ga, Infinity), mh = Math.min(...gh, Infinity); F.first = ma < mh ? 'a' : mh < ma ? 'h' : null; }
      }
      F.reds = sc?.redCards ? [(sc.redCards.away || []).length, (sc.redCards.home || []).length] : both('red');
    } else if (P) { // the first part with a score in it names the first scorer only when one side scored alone —
      const p1 = P.find(x => x[0] + x[1] > 0); // except in baseball, where the visitors bat first in every inning
      F.first = !p1 ? 'none' : REG === 9 ? (p1[0] > 0 ? 'a' : 'h') : p1[0] > 0 && p1[1] === 0 ? 'a' : p1[1] > 0 && p1[0] === 0 ? 'h' : null;
    }
    if (REG === 9) F.hr = both('hr');
    if (sport === 'nhl') { const pp = both('pp%'), ppo = both('ppo'); if (pp && ppo) F.ppg = [Math.round((pp[0] * ppo[0]) / 100), Math.round((pp[1] * ppo[1]) / 100)]; }
    if (sport === 'tennis') {
      const A = game?.additionalInfo?.awayScoreInfo?.setScores, H = game?.additionalInfo?.homeScoreInfo?.setScores;
      const sets = tn?.ended && (tn.sets || []).length ? tn.sets.map(r => [r[1], r[2], !!r[3]]) : Array.isArray(A) && Array.isArray(H) && A.length === H.length ? A.map((x, i) => [+x.games, +H[i].games, false]) : null;
      if (sets && sets.length && sets.every(r => Number.isFinite(r[0]) && Number.isFinite(r[1]))) { F.sets = sets; F.bestOf = +game?.additionalInfo?.bestOf || null; }
    }
    return F;
  }
  /** What the final box says about one yes/no read: true, false — or null when it can't settle it BOTH ways (then the review's grade
   *  stands). Strict on purpose, because a wrong rule here would teach the wrong lesson: anything worded as a negative, and any
   *  question about one side that doesn't name the side, is left alone. Soccer questions are settled on the 90 minutes. */
  function readTruth(market, sport, F) {
    const t = readText(market);
    let bare = ` ${normName(market)} `; // the wording without the teams' names: New Orleans is "NO" on Real, and "NO to score first" is not a negative
    for (const nm of [...(F?.names?.a || []), ...(F?.names?.h || [])]) { const k = normName(nm); if (k) bare = bare.split(` ${k} `).join('  '); }
    if (!F || !t || /\b(not?|without|neither|nobody|fails?|nrfi|under|fewer than)\b/.test(bare)) return null;
    // 1.23.10 — a question about what comes AFTER the reading ("BOS power-play goal (another)", "a second goal", "next to score", "from here",
    // "rest of the game") isn't settled by the final box alone: the box counts the goal scored before the reading too. Left to the review.
    if (READ_AFTER.test(t)) return null;
    const kind = readKind(t), tHr = t.replace(/\bhome[- ]?runs?\b|\bhomers?\b/g, ' hr '); // ("a home run" is no team: the home side is "home" on its own)
    const side = (F.names && sideIn(market, F.names)) || (/\bhome\b/.test(tHr) ? 'h' : /\b(away|visitors?|road)\b/.test(tHr) ? 'a' : null), i = side === 'h' ? 1 : 0;
    let tn = t; for (const nm of [...(F?.names?.a || []), ...(F?.names?.h || [])]) { const k = readText(nm); if (k && k.length >= 2) tn = tn.replace(new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z0-9])`, 'g'), '$1 '); } // (the wording without the teams' names)
    let tw = String(market || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' '); // (with its apostrophes: "by 60'", "75'-90'")
    for (const nm of [...(F?.names?.a || []), ...(F?.names?.h || [])]) { const k = String(nm || '').toLowerCase(); if (k.length >= 2) tw = tw.split(k).join(' '); }
    const OWN = READ_OWN_WINDOW[kind], rest = OWN ? tn.replace(OWN, ' ') : tn, restW = OWN ? tw.replace(OWN, ' ') : tw;
    if (READ_WINDOW.test(rest) || READ_WINDOW.test(restW) || /\bin the (?:first|second|third|fourth|fifth|final|last)\b(?! (?:to|team|player|goal|score))/.test(rest) || READ_COMBO.test(tn) || (kind !== 'close game' && READ_COUNT.test(tn)) || (READ_ANY_SCORE.has(kind) && READ_SUBJECT.test(tn)) || (kind === 'run in the 1st inning' && /home ?runs?|homers?/.test(t))) return null;
    const sc = sport === 'soccer' ? F.ft : F.final, any = /\b(a|an|any|either)\b/.test(t);
    switch (kind) {
      case 'both teams to score': return sc ? sc[0] > 0 && sc[1] > 0 : null;
      case 'clean sheet / shutout': return !sc ? null : side ? sc[1 - i] === 0 : any ? sc[0] === 0 || sc[1] === 0 : null;
      case 'the draw': return sport === 'soccer' && sc && !/\bbet\b|double chance|\bor\b/.test(t) ? sc[0] === sc[1] : null;
      case 'overtime': return F.played ? F.played.length > F.REG : null;
      case 'goals in both halves': return !F.halves ? null : side ? F.halves[0][i] > 0 && F.halves[1][i] > 0 : F.halves[0][0] + F.halves[0][1] > 0 && F.halves[1][0] + F.halves[1][1] > 0;
      case 'goal in the 1st half': return !F.halves || !/goal|scor/.test(t) ? null : side ? F.halves[0][i] > 0 : F.halves[0][0] + F.halves[0][1] > 0;
      case 'run in the 1st inning': return F.REG !== 9 || !F.played?.[0] || !/\brun\b|scor|yrfi/.test(t) ? null : side ? F.played[0][i] > 0 : F.played[0][0] + F.played[0][1] > 0;
      case 'lead at half-time': if (!F.halves) return null; if (/\b(draw|tied?|level)\b/.test(t)) return F.halves[0][0] === F.halves[0][1]; return side && /\b(leads?|leading|ahead|up|winning|in front)\b/.test(t) ? F.halves[0][i] > F.halves[0][1 - i] : null;
      case 'close game': { const m = /(\d+)(?: points?| runs?| goals?)? or (?:fewer|less)|\bwithin (\d+)/.exec(t); return m && F.final ? Math.abs(F.final[0] - F.final[1]) <= +(m[1] || m[2]) : null; }
      case 'to score first': return !side || F.first == null ? null : F.first === side;
      case 'red card': return !F.reds ? null : side ? F.reds[i] > 0 : F.reds[0] + F.reds[1] > 0;
      case 'home run': return !F.hr ? null : side ? F.hr[i] > 0 : /\b(both|each)\b/.test(t) ? F.hr[0] > 0 && F.hr[1] > 0 : F.hr[0] + F.hr[1] > 0;
      case 'power-play goal': return !F.ppg ? null : side ? F.ppg[i] > 0 : F.ppg[0] + F.ppg[1] > 0;
      case 'tiebreak': return !F.sets || /\bset\b/.test(t.replace(/tie[- ]?break/g, '')) ? null : F.sets.some(r => r[2] || (Math.max(r[0], r[1]) === 7 && Math.min(r[0], r[1]) === 6));
      case 'deciding set': return F.sets && F.bestOf ? F.sets.length >= F.bestOf : null;
      case 'first set': return F.sets && side && /\b(wins?|takes?|winner)\b/.test(t) && F.sets[0][0] !== F.sets[0][1] ? F.sets[0][i] > F.sets[0][1 - i] : null;
      case 'straight sets': { if (!F.sets) return null; const wa = F.sets.filter(r => r[0] > r[1]).length, wh = F.sets.filter(r => r[1] > r[0]).length; if (Math.max(wa, wh) < (F.bestOf ? Math.ceil(F.bestOf / 2) : 2)) return null; return side ? (i ? wh > wa : wa > wh) && Math.min(wa, wh) === 0 : Math.min(wa, wh) === 0; }
      default: return null;
    }
  }
  /** 1.23.10 — an in-game reading's moment, for its yes/no reads: the score then, the period, and (from 1.23.10) what the box had counted
   *  by then (power-play goals, home runs, red cards). null for a pre-game reading. */
  const readMoment = (saved, sport) => { const lv = saved?.live; if (!lv) return null; const f = saved.facts0 || {};
    return { sc: [+lv.away || 0, +lv.home || 0], pnum: +lv.pnum || 0, REG: REG_PERIODS[sport] || 0, names: namesOf(saved), ppg: f.ppg || null, hr: f.hr || null, reds: f.reds || saved.reds || null, half: Array.isArray(saved.halfScore) ? saved.halfScore : null }; };
  /** Was this yes/no question already settled when the in-game reading asked it? Then it was about what was still to come (as if worded
   *  "another"), and neither the final box nor a plain-worded review can grade it: left out. What wasn't kept counts as settled when the
   *  side asked about had scored by then (a goal it had may have been a power-play goal). */
  function readSettledAt(market, sport, M) {
    if (!M) return false;
    const t = readText(market), kind = readKind(t), tHr = t.replace(/\bhome[- ]?runs?\b|\bhomers?\b/g, ' hr ');
    const side = (M.names && sideIn(market, M.names)) || (/\bhome\b/.test(tHr) ? 'h' : /\b(away|visitors?|road)\b/.test(tHr) ? 'a' : null), i = side === 'h' ? 1 : 0;
    const sc = M.sc, any = sc[0] + sc[1] > 0, mine = side ? sc[i] > 0 : any, both2 = /\b(both|each)\b/.test(t);
    const cnt = v => (side ? v[i] > 0 : both2 ? v[0] > 0 && v[1] > 0 : v[0] + v[1] > 0), pastHalf = M.REG >= 2 && M.REG % 2 === 0 && M.pnum > M.REG / 2;
    switch (kind) {
      case 'both teams to score': return sc[0] > 0 && sc[1] > 0;
      case 'clean sheet / shutout': return side ? sc[1 - i] > 0 : sc[0] > 0 && sc[1] > 0;
      case 'to score first': return any;
      case 'power-play goal': return M.ppg ? cnt(M.ppg) : both2 ? sc[0] > 0 || sc[1] > 0 : mine;
      case 'home run': return M.hr ? cnt(M.hr) : both2 ? sc[0] > 0 || sc[1] > 0 : mine;
      case 'red card': return M.reds ? cnt(M.reds) : true;
      case 'overtime': return M.REG > 0 && M.pnum > M.REG;
      case 'goal in the 1st half': case 'lead at half-time': return pastHalf;
      case 'goals in both halves': return pastHalf && (!M.half || M.half[0] + M.half[1] === 0 || (side ? sc[i] > M.half[i] && M.half[i] > 0 : sc[0] + sc[1] > M.half[0] + M.half[1]));
      case 'run in the 1st inning': return M.pnum > 1;
      case 'tiebreak': case 'deciding set': case 'first set': case 'straight sets': return true; // (the sets at the moment weren't kept: left to the review)
      default: return false;
    }
  }
  /** market_reads against what happened → [{ market, kind, probability, result: 'yes' | 'no' | 'unknown', actual, by }]. The box
   *  decides where it can; otherwise the review's own grade (reads: M1, M2…) stands. Where the two disagree, the box is used and
   *  the problem log says so. */
  function gradeReads(pred, sport, F, reviewed, M = null) {
    const out = [], by = {};
    for (const r of reviewed || []) { const k = String(r?.ref || '').toUpperCase().trim(); if (/^M\d+$/.test(k)) by[k] = r; }
    (pred?.market_reads || []).forEach((x, i) => {
      if (!x || !x.market || !numOk(x.probability)) return;
      let own = null; try { own = readTruth(x.market, sport, F); } catch { own = null; }
      let gone = false; try { gone = !!M && readSettledAt(x.market, sport, M); } catch { gone = true; }
      const cl = by['M' + (i + 1)], said0 = cl && (cl.result === 'yes' || cl.result === 'no') ? cl.result === 'yes' : null;
      // settled before an in-game reading asked it: a question about what was still to come — the box can't grade it; the review only when worded so
      if (gone) own = null;
      const said = gone && !READ_AFTER.test(readText(x.market)) ? null : said0, res = own != null ? own : said;
      if (own != null && said != null && own !== said) note('A yes/no read was graded two ways', `${sport} "${clip(x.market, 60)}": the final box says ${own ? 'yes' : 'no'}, the review said ${said ? 'yes' : 'no'}${cl.actual ? ` (${clip(cl.actual, 80)})` : ''} — the box was used`);
      out.push({ market: clip(x.market, 80), kind: readKind(x.market), probability: Math.max(0, Math.min(100, +x.probability)), result: res == null ? 'unknown' : res ? 'yes' : 'no', actual: own != null && said != null && own !== said ? '' : clip(cl?.actual || '', 120), by: own != null ? 'box' : said != null ? 'review' : '' });
    });
    return out;
  }
  /** All three tables of one saved reading against the finished game → { live, parts, team, reads }, or null when none could be checked. */
  function gradeTables(saved, sport, game, stats, tn, reviewed, inGame) {
    const names = namesOf(saved), F = finalFacts(sport, game, stats, names, tn);
    const T = { live: !!inGame, parts: gradeParts(saved.pred, sport, F.played, game, inGame, saved.fracRaw ?? saved.frac), team: gradeTeamNums(saved.pred, sport, names, game, stats, tn), reads: gradeReads(saved.pred, sport, F, reviewed, inGame ? readMoment(saved, sport) : null) };
    // a table that was there but couldn't be checked at all goes into the problem log, with what Real listed — so it can be looked into
    const pp = (saved.pred?.period_points || []).filter(x => x && x.period), ts = (saved.pred?.team_stats || []).filter(x => x && x.stat);
    if (pp.length && !inGame && !T.parts.length && (REG_PERIODS[sport] || sport === 'tennis')) note('Score by part could not be checked', `${sport}: the reading's parts ${clip(pp.map(x => x.period).join(' '), 60)} against Real's rows ${clip((stats?.gameBoxScore?.periods || []).map(p => `${p.label}:${p.awayTeamScore}-${p.homeTeamScore}`).join(' '), 140) || '(none)'}, final ${game?.awayTeamScore}-${game?.homeTeamScore}`);
    if (ts.length && !T.team.length && sport !== 'tennis' && boxReal(stats?.gameBoxScore?.teamBoxScores)) note('Team numbers could not be checked', `${sport}: ${clip([...new Set(ts.map(x => String(x.stat)))].join(', '), 110)} for ${clip([...new Set(ts.map(x => String(x.team)))].join(' / '), 60)} — the sides are known as ${names ? `${names.a?.[0]} / ${names.h?.[0]}` : 'nothing'}`);
    return T.parts.length || T.team.length || T.reads.length ? T : null;
  }
  function updateLearn(sport, kind, g, saved = null) {
    const L = getLearn(sport);
    L.games++;
    const items = refMap(saved?.pred), bar = +saved?.bar || minConf(), shown = { bar, wins: 0, losses: 0 };
    const onPanel = new Set(); // what the panel showed at that bar: one row per bet, nothing held back as chasing or as nearly over
    for (const list of [saved?.pred?.team_picks, saved?.pred?.player_props]) { const S = sorted(list, bar); for (const row of S.show) { const src = S.from.get(row); if (src) onPanel.add(row.promoted ? `alt:${(list || []).indexOf(src)}:${list === saved.pred.team_picks ? 'T' : 'P'}` : `main:${(list || []).indexOf(src)}:${list === saved.pred.team_picks ? 'T' : 'P'}`); } }
    const rowKey = (it, isAlt, kind) => { const list = kind === 'team' ? saved?.pred?.team_picks : saved?.pred?.player_props; return `${isAlt ? 'alt' : 'main'}:${(list || []).indexOf(it)}:${kind === 'team' ? 'T' : 'P'}`; };
    calibFade(L);
    for (const p of g.picks || []) {
      if (!['win', 'loss', 'push'].includes(p.result)) continue;
      const x = gradedPick(items, p), { ref, it, isAlt } = x;
      let cat;
      if (isAlt && it) cat = it.alt_auto ? 'safer lines (script)' : x.base === 'quarter / period' ? x.base : 'alt lines';
      else if (it?.rechecked) cat = '2nd look';
      else cat = x.base;
      cat = (kind === 'half' ? 'halftime ' : '') + cat;
      const r = (L.rec[cat] ||= { w: 0, l: 0, p: 0 });
      r[p.result === 'win' ? 'w' : p.result === 'loss' ? 'l' : 'p']++;
      if (p.result === 'push') continue;
      const won = p.result === 'win';
      calibNote(L, x, won);
      // what the panel actually showed: main lines at the bar or above, and safer lines that stood in for a coin flip
      const wasShown = it ? (ref.kind === 'team' || ref.kind === 'prop') && onPanel.has(rowKey(it, isAlt, ref.kind)) : +p.confidence >= bar && p.type !== 'winner' && p.type !== 'poll';
      if (wasShown) { won ? shown.wins++ : shown.losses++; L.shown.w += won ? 1 : 0; L.shown.l += won ? 0 : 1; }
    }
    // how far off the projected final score was (in-game ones scaled up to a full game so they can be pooled)
    const sc = g.scoreErr;
    if (sc) {
      const s = (L.score[sc.live ? 'live' : 'pre'] ||= { n: 0, tot: 0, totB: 0, mar: 0, marB: 0, nt: 0, team: 0 }), w = 1 / Math.max(0.03, sc.frac || 1);
      s.n++; s.tot += sc.eTot * sc.eTot * w; s.totB += sc.eTot; s.mar += sc.eMar * sc.eMar * w; s.marB += sc.eMar; s.nt += 2; s.team += (sc.eA * sc.eA + sc.eH * sc.eH) * w;
    }
    if (g.rangeHits) for (const k of ['n', 'in', 'below', 'above']) L.range[k] = (L.range[k] || 0) + (g.rangeHits[k] || 0);
    if (g.mixErr) { const mx = ((L.mix ||= {})[g.mixErr.live ? 'live' : 'pre'] ||= { n: 0, c: 0, m: 0 }), w = 1 / Math.max(0.03, g.mixErr.frac || 1); mx.n++; mx.c += g.mixErr.c * g.mixErr.c * w; mx.m += g.mixErr.m * g.mixErr.m * w; }
    for (const x of g.projections || []) {
      if (!Number.isFinite(+x.projected) || !Number.isFinite(+x.actual) || !x.stat) continue;
      const k = String(x.stat).toLowerCase().trim();
      const e = (L.statErr[k] ||= { n: 0, sum: 0, abs: 0 });
      e.n++; e.sum += +x.projected - +x.actual; e.abs += Math.abs(+x.projected - +x.actual);
    }
    const fixSeen = new Set(); // (what would have helped: the misses of picks the panel showed — the main line or its safer line — once per bet)
    for (const m of g.misses || []) {
      L.risk.misses++; if (L.risk[m.flagged] !== undefined) L.risk[m.flagged]++;
      const rf = String(m.ref || '').toUpperCase().trim();
      if (rf) {
        const base = rf.replace(/A$/, ''), x = gradedPick(items, { ref: rf });
        if (fixSeen.has(base)) continue;
        const onIt = !x.it || x.ref?.kind === 'winner' || ((x.ref?.kind === 'team' || x.ref?.kind === 'prop') && (onPanel.has(rowKey(x.it, false, x.ref.kind)) || onPanel.has(rowKey(x.it, true, x.ref.kind))));
        if (!onIt) continue;
        fixSeen.add(base);
      }
      noteFix(L, m, saved, sport);
    }
    try { noteCrowd(L, g, items, saved); } catch { /* the rest of the record stands */ }
    const T = g.tables; // 1.20: the reading's own tables — score by part, team numbers, yes/no chances
    if (T) {
      const lv = T.live ? 'live' : 'pre';
      for (const x of T.parts || []) { const e = (((L.partErr ||= {})[lv] ||= {})[x.part] ||= { n: 0, tot: 0, totA: 0, mar: 0, marA: 0 }), dt = x.pa + x.ph - x.aa - x.ah, dm = x.ph - x.pa - (x.ah - x.aa); e.n++; e.tot += dt; e.totA += Math.abs(dt); e.mar += dm; e.marA += Math.abs(dm); }
      for (const x of T.team || []) {
        const e = (((L.teamErr ||= {})[lv] ||= {})[x.stat] ||= { n: 0, sum: 0, abs: 0, rn: 0, in: 0, below: 0, above: 0 }), dd = x.projected - x.actual;
        e.n++; e.sum += dd; e.abs += Math.abs(dd);
        if (x.low != null && x.high != null && x.high > x.low) { e.rn++; if (x.actual < x.low) e.below++; else if (x.actual > x.high) e.above++; else e.in++; }
      }
      for (const x of T.reads || []) {
        if (x.result !== 'yes' && x.result !== 'no') continue;
        for (const e of [((L.readRec ||= {})[x.kind] ||= { n: 0, yes: 0, sum: 0 }), ((L.readBands ||= {})[readBand(x.probability)] ||= { n: 0, yes: 0, sum: 0 })]) { e.n++; e.sum += x.probability; if (x.result === 'yes') e.yes++; }
      }
    }
    if (Array.isArray(g.playbook) && g.playbook.length) L.playbook = g.playbook.map(x => clip(x, 220)).filter(Boolean).slice(0, 12);
    L.updatedAt = Date.now();
    gs(learnKey(sport), L);
    return { L, shown };
  }

  /** How the reading's three tables have done, as lines for the track record (text: for the next reading; short: for the 📈 panel). */
  function tableLines(L) {
    const out = [], sg = v => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`, byN = (x, y) => y[1].n - x[1].n;
    for (const [lv, when] of [['pre', 'before the game'], ['live', 'in-game']]) {
      const pe = Object.entries(L.partErr?.[lv] || {}).filter(([, e]) => e.n >= 3).sort((x, y) => x[0].localeCompare(y[0], 'en', { numeric: true }));
      if (pe.length) out.push({ text: `Score by part, ${when}${lv === 'live' ? ' (parts that hadn\'t started)' : ''} — your period_points, projected minus actual (+ = too high): ` + pe.map(([k, e]) => `${k} total ${sg(e.tot / e.n)}, home margin ${sg(e.mar / e.n)} (typical total miss ${(e.totA / e.n).toFixed(1)}, n=${e.n})`).join('; '),
        short: `Score by part ${when}: ` + pe.map(([k, e]) => `${k} total ${sg(e.tot / e.n)} (miss ±${(e.totA / e.n).toFixed(1)}, ${e.n})`).join(' · ') });
      const all = Object.entries(L.teamErr?.[lv] || {}), te = all.filter(([, e]) => e.n >= 4).sort(byN).slice(0, 14);
      if (te.length) {
        const rn = all.reduce((n, [, e]) => n + (e.rn || 0), 0), rin = all.reduce((n, [, e]) => n + (e.in || 0), 0), rng = rn >= 10 ? pct(rin, rn) : null;
        out.push({ text: `Team numbers, ${when} — your team_stats, projected minus actual per team (+ = too high): ` + te.map(([k, e]) => `${k} ${sg(e.sum / e.n)} (miss by ${(e.abs / e.n).toFixed(1)}, n=${e.n})`).join(', ') + (rng != null ? `. Their low–high ranges caught ${rng}% (aim for 80%) — ${rng < 72 ? 'widen them' : rng > 88 ? 'tighten them' : 'about right'}.` : ''),
          short: `Team numbers ${when}: ` + te.slice(0, 10).map(([k, e]) => `${k} ${sg(e.sum / e.n)} (${e.n})`).join(' · ') + (rng != null ? ` · ranges caught ${rng}%` : '') });
      }
    }
    const rr = Object.entries(L.readRec || {}).filter(([, e]) => e.n >= 5).sort(byN).slice(0, 12), rb = READ_BANDS.filter(b => L.readBands?.[b]?.n >= 8);
    if (rr.length) out.push({ text: 'Yes/no chances — your market_reads, what you said on average → how often it happened: ' + rr.map(([k, e]) => `${k} ${Math.round(e.sum / e.n)}% → ${pct(e.yes, e.n)}% (n=${e.n})`).join('; '),
      short: 'Yes / no chances, said → happened: ' + rr.slice(0, 8).map(([k, e]) => `${k} ${Math.round(e.sum / e.n)}% → ${pct(e.yes, e.n)}% (${e.n})`).join(' · ') });
    if (rb.length) out.push({ text: 'Yes/no chances by how sure you were: ' + rb.map(b => `said ${b}% → happened ${pct(L.readBands[b].yes, L.readBands[b].n)}% (n=${L.readBands[b].n})`).join('; '),
      short: 'Yes / no chances by band: ' + rb.map(b => `${b}% → ${pct(L.readBands[b].yes, L.readBands[b].n)}% (${L.readBands[b].n})`).join(' · ') });
    return out;
  }
  /** The words that name this game's sides (keys, cities, nicknames, players' names) — a heading or a reading's name made generic with
   *  them reads the same in every game of the sport ("IND SEASON STATS" → "TEAM SEASON STATS"). */
  const sideWords = (names, extra = []) => [...new Set([...(names?.a || []), ...(names?.h || []), ...extra].map(x => String(x || '').trim()).filter(x => x.length >= 2))].sort((x, y) => y.length - x.length);
  const genericName = (str, words, as = 'TEAM') => { let x = String(str || ''); for (const w of words || []) x = x.replace(new RegExp(`(^|[^A-Za-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^A-Za-z0-9])`, w.length <= 3 ? 'g' : 'gi'), `$1${as}`); return x; };
  /** A reading's name from a heading (or the review's answer): what comes before its details, the game's sides made generic, numbers
   *  as N ("IND — LAST 12 (newest first)" → "TEAM — LAST N"; "LIVE NOW — IND 22 - 33 CLE" → "LIVE NOW"). */
  const readingKey = (h, words, as = 'TEAM') => { const g = genericName(String(h || '').replace(/^#\s*/, ''), words, as).replace(/\s+/g, ' ').trim(), name = g.split(/ \(|: /)[0], parts = name.split(' — '); return clip(((parts[0] === as && parts[1] ? `${as} — ${parts[1]}` : parts[0]) || '').replace(/\d+(\.\d+)?/g, 'N').toUpperCase().trim(), 70); };
  /** The readings a briefing was made from — its "# NAME" headings — so the review can name the one that would have warned of a miss. */
  const briefSections = (b, words = [], as = 'TEAM') => [...new Set([...String(b || '').matchAll(/^# ([^\n]+)/gm)].map(m => readingKey(m[1], words, as)).filter(x => x && x.length <= 70 && x !== as))].slice(0, 120);
  /** What a review's "reading" / "add" may not be: a placeholder ("None", "N/A", "—"), or anything built on odds, prices, betting lines
   *  or where money is bet — the readings are made without those on purpose (a hard rule). */
  const FIX_BLANK = /^[\s("'#]*(none|n\/?a|null|nil|nothing|no reading|no such reading|not applicable|luck|bad luck|variance|-+|—|–)[\s.)"']*$/i;
  // A reading built on odds, prices, lines' movement or betting is never asked for (the reading uses no odds). 1.24.1: a reading that only
  // says what it helps to price ("QUARTER PACE: … to price remaining-quarter overs") isn't one — the purpose is taken out before the check;
  // "sharp" / "handle" / "steam" only in their betting sense ("SHARP DECLINE", "can he handle the press", "running out of steam" are readings).
  const FIX_ODDS = /\b(odds|prices?|pricing|priced|betting|bettors?|bets? (?:share|splits?|count)|wagers?|sportsbooks?|bookmakers?|bookies|(?:spread|total)s? (?:moved|moves?|movement|opened)|spreads? history|lines? (?:moved|movement|opened)|closing (?:lines?|spreads?|totals?)|opening (?:spreads?|totals?)|moneylines?|money line|implied (?:probability|probabilities|chances?|odds|win|(?:team )?totals?)|market (?:consensus|moves?|movement|prices?|lines?|totals?)|steam moves?|public (?:money|splits?|betting|bettors?)|share of (?:tickets|bets|money|the handle)|tickets? (?:share|splits?)|sharps|sharp (?:money|action|side|bettors?|books?|plays?|lean|report|vs|and public)|(?:betting|market) handle|the handle|handle (?:splits?|percentages?)|vig|juice|against the spread|ats|ats records?|cover(?:s|ing)? (?:rate|record|the spread)|o\/u records?|over\/under records?|over-under records?|clv|closing line value|reverse line movement|rlm|prop lines?|(?:beats?|vs|versus|against) (?:the |his |her |its )?(?:prop |betting )?lines?)\b|\b(?:handle|money|tickets?|bets?|cover)\s*%|^\s*handle\s*:/i;
  const FIX_PURPOSE = /\b(?:to|for|when|in|helps?|helping|better|would|could|can|should|which|that|what)\s+(?:(?:help|us|better|the)\s+){0,2}pric(?:e|es|ing)\b(?:\s+of\b)?/gi;
  const oddsBuilt = (x, words = null) => FIX_ODDS.test((Array.isArray(words) && words.length ? genericName(String(x || ''), words, 'TEAM') : String(x || '')).replace(FIX_PURPOSE, ' '));
  /** 1.24.1 — the game's start on the user's own clock and the part of the day there (0–4 h is still the night before), for the words both
   *  Claude steps use — never a fact about the game: tip-off at the venue may be another part of the day. */
  function localStart(when, now = new Date()) {
    try { if (!(when instanceof Date) || !Number.isFinite(when.getTime())) return '';
      const hr = when.getHours(), part = hr < 5 ? 'a night' : hr < 12 ? 'a morning' : hr < 17 ? 'an afternoon' : hr < 21 ? 'an evening' : 'a night';
      const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), dd = Math.round((day0(when) - day0(now)) / 864e5);
      const rel = dd === 0 ? 'today' : dd === 1 ? 'tomorrow' : dd === -1 ? 'yesterday' : when.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `Start on the user's own clock: ${when.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })} (${rel}) — ${part} game where the user is (for wording only: the user's clock, not the venue's local time, so it moves no projection). Wherever this briefing says "tonight" it just means this game.`;
    } catch { return ''; } }
  /** 1.24.2 — how Real's crowd did (the user: "high percentage polls and people in chat … can still lose"): for every graded poll whose
   *  crowd split the reading noted ("84% Over"), whether the crowd's side won — known when the reading picked the same side (its result),
   *  when it went against the crowd and won (the crowd lost), or went against it on a two-way question and lost (the crowd won). Kept per
   *  sport in bands of the crowd's share (L.crowd), told to the next readings (learnBlock) and shown on 📈. */
  const CROWD_BANDS = ['50–59', '60–69', '70–79', '80–89', '90+'];
  /** The crowd's side from a split as the reading wrote it — "84% Over", "Over 84% | Under 16%", "Over (84%)", "Cavaliers 72%, Pacers 28%":
   *  every share read, the biggest taken (over half, and not tied). */
  function crowdSide(txt) {
    const segs = String(txt || '').split(/\s*[|\/;,]\s*|\s+vs\.?\s+/i).map(x => { const m = /(\d{1,3}(?:\.\d+)?)\s*%/.exec(x); return m ? { pct: +m[1], label: x.replace(m[0], ' ').replace(/[():]/g, ' ').replace(/\s+/g, ' ').trim() } : null; }).filter(x => x && x.label);
    if (!segs.length) return null;
    segs.sort((x, y) => y.pct - x.pct);
    return segs[0].pct > 50 && segs[0].pct <= 100 && !(segs[1] && segs[1].pct === segs[0].pct) ? segs[0] : null;
  }
  function noteCrowd(L, g, items, saved = null) {
    const names = namesOf(saved), sp = saved?.sport || '', words = sideWords(names);
    const FILL = /\b(the|on|for|of|picked|chose|backed|voted|vote|votes|votes on|people|users)\b/g;
    const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.+ ]/g, ' ').replace(FILL, ' ').replace(/\s+/g, ' ').trim();
    const ou = x => (/^(over|o)\b/.test(x) ? 'over' : /^(under|u)\b/.test(x) ? 'under' : /^yes\b/.test(x) ? 'yes' : /^no\b/.test(x) ? 'no' : '');
    const opp = { over: 'under', under: 'over', yes: 'no', no: 'yes' };
    for (const p of g.picks || []) {
      if (!['win', 'loss'].includes(p.result)) continue;
      const ref = String(p.ref || '').toUpperCase(); if (!/^Q\d+$/.test(ref)) continue;
      const it = items?.[ref]?.it; if (!it) continue;
      const cs = crowdSide(it.crowd); if (!cs) continue;
      // one count per game and poll: every reading of the game (pre, live, halftime…) answers the same poll
      const pk = `${sp}|${saved?.label || ''}|${saved?.start || ''}|${norm(it.poll)}`;
      if ((L.crowdSeen ||= []).includes(pk)) continue;
      const sa = names ? sideIn(cs.label, names) : null, sm = names ? sideIn(String(it.pick || ''), names) : null;
      let same = null, twoWay = false;
      if (sa && sm && sa !== sm) { same = false; twoWay = sp !== 'soccer'; } // (two teams: two-way, except where a draw is a third answer)
      else {
        const rest = x => norm(sa && sm ? genericName(x, words, ' ') : x); // (both name the same team: the rest decides — "Cavaliers Over 112.5" vs "Cavaliers Under 112.5")
        const a = rest(cs.label), b = rest(it.pick), wa = ou(a), wb = ou(b);
        if (wa && wb) { same = wa === wb && a.replace(/^\S+\s*/, '') === b.replace(/^\S+\s*/, '') ? true : wa === wb ? null : opp[wa] === wb && a.replace(/^\S+\s*/, '') === b.replace(/^\S+\s*/, '') ? false : null; twoWay = same === false; }
        else if (a && b && a === b) same = true;
        else if (sa && sm && sa === sm && !a && !b) same = true;
      }
      const won = same === true ? p.result === 'win' : same === false ? (p.result === 'win' ? false : twoWay ? true : null) : null; // (unknown wording: not counted)
      if (won == null) continue;
      L.crowdSeen.push(pk); if (L.crowdSeen.length > 400) L.crowdSeen.splice(0, L.crowdSeen.length - 400);
      const b2 = cs.pct >= 90 ? '90+' : CROWD_BANDS[Math.min(3, Math.floor((cs.pct - 50) / 10))];
      const e = ((L.crowd ||= {})[b2] ||= { w: 0, n: 0 }); e.n++; if (won) e.w++;
    }
  }
  const crowdLine = L => { const C = L?.crowd, bs = C ? CROWD_BANDS.filter(b => C[b]?.n) : []; const n = bs.reduce((a, b) => a + C[b].n, 0);
    return n >= 5 ? bs.map(b => `${b}% crowds won ${C[b].w} of ${C[b].n} (${pct(C[b].w, C[b].n)}%)`).join(' · ') : ''; };
  /** 1.22 — what would have helped. For every miss of a pick the panel showed (once per bet), the review names the reading that would
   *  have warned of it (weighed more), or a reading to add or take deeper. Counted per sport: L.fix = { misses, warned: { NAME: { n, last,
   *  at } }, add: { NAME: { n, what, last, at } } }, at most 80 names each (the one just named is never the one trimmed); a "reading" that
   *  isn't one of that briefing's is counted as one to build. The most named go to the next readings (weigh them more; think the missing
   *  ones through), to 📈 and to the 🔧 report. 1.25: a reading asked for (or named but not in that briefing) that a built section covers
   *  (FIX_BUILT) counts as "would have warned" for that section — once a miss — not as one to build; a section that was in that briefing
   *  and asked for again — under its own name or one FIX_BUILT reads as it — stays an ask, filed under the section's name (to take it
   *  deeper). */
  function noteFix(L, m, saved = null, sport = saved?.sport) {
    const F = (L.fix ||= { misses: 0, warned: {}, add: {}, v: FIX_BUILT_V }), at = Date.now(), pick = clip(String(m?.pick || ''), 90);
    const as = INDIVIDUAL.has(saved?.sport) ? 'PLAYER' : 'TEAM', words = sideWords(saved?.names), sections = Array.isArray(saved?.sections) ? saved.sections : null;
    F.misses++;
    const keep = (k, name, add) => { const e = (F[k][name] ||= { n: 0 }); e.n++; e.last = pick; e.at = at; if (add) e.what = add; const ent = Object.entries(F[k]); if (ent.length > 80) F[k] = Object.fromEntries([...ent.filter(([x]) => x !== name).sort((x, y) => y[1].n - x[1].n || (y[1].at || 0) - (x[1].at || 0)).slice(0, 79), [name, e]]); };
    const crowdy = x => /^\s*(?:#\s*)?REAL POLLS\b/i.test(x) || /\b(crowd|polls?|public side|consensus|fans?'? (?:picks?|lean|side|votes?))\b/i.test(x); // (1.24.2: the crowd is never a reading to weigh — its record is kept apart)
    const odd = x => { if (crowdy(x)) return true; if (!oddsBuilt(x, words)) return false; noteOnce('A review asked for a reading built on odds — left out', clip(x, 140)); return true; };
    let rd = String(m?.reading || '').replace(/\s+/g, ' ').trim(), warnedTo = null;
    if (rd && !FIX_BLANK.test(rd) && !odd(rd)) {
      const key = readingKey(rd, words, as);
      if (key && key !== as && key.replace(/[^A-Z]/g, '').length >= 2) {
        const inBrief = sections && sections.length ? sections.includes(key) : null, to = inBrief ? null : fixCover(key, sport);
        if (to) keep('warned', (warnedTo = to));
        else if (inBrief === false) keep('add', key, 'named as the reading that would have warned — not in that briefing'); else keep('warned', (warnedTo = key));
      }
    }
    const ad = String(m?.add || '').replace(/\s+/g, ' ').trim().replace(/^(new|add|enhance|enhanced|deeper)(\s+reading)?\s*[-:—–]\s*/i, ''); // ("NEW: X — …" / "New reading: X: …")
    if (ad && !FIX_BLANK.test(ad) && !odd(ad)) {
      const cuts = [ad.indexOf(': '), ad.indexOf(' — '), ad.indexOf(' – '), ad.indexOf(' - ')].filter(i => i >= 2 && i <= 60), at0 = cuts.length ? Math.min(...cuts) : -1; // (the name ends at whichever comes first)
      const name = readingKey((at0 > 0 ? ad.slice(0, at0) : ad).replace(/^(NEW|ENHANCE|ENHANCED|ADD|DEEPER)\b\s*/i, ''), words, as) || 'A NEW READING', what = clip(at0 > 0 ? ad.slice(at0).replace(/^\s*[:—–-]\s*/, '') : ad, 170);
      if (name !== as && name.replace(/[^A-Z]/g, '').length >= 2) {
        const cov = fixCover(name, sport), was = sections?.includes(name) ? name : cov && sections?.includes(cov) ? cov : null; // (in that briefing: take it deeper, under the section's own name)
        if (was) keep('add', was, what); else if (!cov) keep('add', name, what); else if (cov !== warnedTo) keep('warned', cov); // (built since: weigh that section more — not twice for one miss)
      }
    }
  }
  /** The most-named readings from the misses (see noteFix) — null before any miss has been reviewed for them. */
  function fixTop(L, max = 6) {
    const F = L?.fix;
    if (!F?.misses) return null;
    const top = o => Object.entries(o || {}).sort((a, b) => b[1].n - a[1].n || (b[1].at || 0) - (a[1].at || 0)).slice(0, max);
    const warned = top(F.warned), add = top(F.add);
    return warned.length || add.length ? { misses: F.misses, warned, add } : null;
  }
  /** The record + playbook text that goes into every new prediction for this sport. */
  function learnBlock(sport) {
    const L = getLearn(sport);
    if (!L.games) return '';
    const out = [`# YOUR TRACK RECORD ON ${sport.toUpperCase()} (from ${L.games} graded predictions) — calibrate against it`];
    const rec = Object.entries(L.rec).filter(([, r]) => r.w + r.l > 0).sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l));
    if (rec.length) out.push('Record: ' + rec.map(([c, r]) => `${catName(c)} ${r.w}-${r.l}${r.p ? '-' + r.p : ''} (${pct(r.w, r.w + r.l)}%)`).join(', '));
    { const cl = crowdLine(L); if (cl) out.push(`Real's crowd on its polls (graded games — the side the crowd backed): ${cl}. A lopsided crowd is no lock: answer polls from your own numbers, never the crowd's.`); }
    const bands = CAL_BANDS.filter(b => L.calib[b]?.n >= 1);
    const auto = settings.learn ? bands.filter(b => L.calib[b].n >= CAL_MIN) : [];
    const cal = bands.filter(b => !auto.includes(b)).map(b => `rated ${b}% → hit ${pct(L.calib[b].hit, L.calib[b].n)}% (n=${Math.round(L.calib[b].n)})`);
    if (cal.length) out.push('Calibration: ' + cal.join('; '));
    if (auto.length) out.push(`Confidence bands ${auto.join(', ')}%: the panel corrects these automatically from your graded results — give your honest, uncorrected probability and don't shade it yourself.`);
    const bias = Object.entries(L.statErr).filter(([, e]) => e.n >= 3).sort((a, b) => b[1].n - a[1].n).slice(0, 12)
      .map(([k, e]) => `${k} ${e.sum / e.n >= 0 ? '+' : ''}${(e.sum / e.n).toFixed(1)} avg (miss by ${(e.abs / e.n).toFixed(1)}, n=${e.n})`);
    if (bias.length) out.push('Projection bias (projected minus actual; + means you project too high): ' + bias.join(', '));
    if (L.shown?.w + L.shown?.l) out.push(`Picks the panel showed (main lines at the bar, and safer lines standing in for coin flips): ${L.shown.w}-${L.shown.l} (${pct(L.shown.w, L.shown.w + L.shown.l)}%)`);
    const mxp = L.mix?.pre;
    if (mxp?.n >= 3) out.push(`Totals, your reading vs the script's scoring model (pre-game, n=${mxp.n}): typical miss ±${Math.sqrt(mxp.c / mxp.n).toFixed(1)} vs ±${Math.sqrt(mxp.m / mxp.n).toFixed(1)} — the shown total now leans ${Math.round(100 * modelWeight(sport, false))}% on the model.`);
    const sp = L.score?.pre;
    if (sp?.n >= 3) out.push(`Pre-game score projections (n=${sp.n}): total off by ${sp.totB / sp.n >= 0 ? '+' : ''}${(sp.totB / sp.n).toFixed(1)} on average (+ = too high), typical total miss ±${Math.sqrt(sp.tot / sp.n).toFixed(1)}; home margin off by ${sp.marB / sp.n >= 0 ? '+' : ''}${(sp.marB / sp.n).toFixed(1)} (+ = home rated too high), typical margin miss ±${Math.sqrt(sp.mar / sp.n).toFixed(1)}.`);
    const rg = L.range;
    if (rg?.n >= 10) { const c = pct(rg.in, rg.n); out.push(`Your low–high stat ranges caught ${c}% of actual values (aim for 80%): ${pct(rg.below, rg.n)}% came in below the low, ${pct(rg.above, rg.n)}% above the high — ${c < 72 ? 'widen them' : c > 88 ? 'tighten them' : 'about right'}.`); }
    out.push(...tableLines(L).map(x => x.text));
    if (L.risk.misses) out.push(`Your misses: ${pct(L.risk.yes, L.risk.misses)}% had the cause flagged in your risks, ${pct(L.risk.partly, L.risk.misses)}% partly, ${pct(L.risk.no, L.risk.misses)}% not at all — when a risk is real, let it move the confidence.`);
    const fx = fixTop(L);
    if (fx?.warned.length) out.push(`Readings that would have warned of your misses (from the reviews of ${fx.misses} missed picks) — weigh these more: ${fx.warned.map(([k, e]) => `${k} ×${e.n}`).join(', ')}.`);
    if (fx?.add.length) out.push(`Readings your misses asked for (not in the briefing yet, or not deep enough) — work out what they would show from the data you have: ${fx.add.map(([k, e]) => `${k} — ${e.what} ×${e.n}`).join('; ')}.`);
    if (L.playbook.length) out.push('Playbook (lessons from your graded games):\n' + L.playbook.map(x => `- ${x}`).join('\n'));
    return out.join('\n');
  }

  const GRADE_SCHEMA = obj({
    picks: { type: 'array', items: obj({ ref: str, type: { type: 'string', enum: ['winner', 'team', 'prop', 'alt', 'poll'] }, market: str, pick: str, confidence: n, result: { type: 'string', enum: ['win', 'loss', 'push', 'void'] }, actual: str }) },
    projections: { type: 'array', items: obj({ player: str, stat: str, projected: n, actual: n }) },
    misses: { type: 'array', items: obj({ ref: { type: 'string', description: 'the ref of the losing pick (T2, P5a…)' }, pick: str, flagged: { type: 'string', enum: ['yes', 'partly', 'no'] }, underestimated: str, reading: { type: 'string', description: 'the reading (from the list given, written exactly as listed) that would have warned of this miss had it been weighed more; empty if none had it' }, add: { type: 'string', description: 'a reading the briefing lacked, or one that should go deeper, that would have warned: "NAME: what it reads" in one short line; empty if none' } }) },
    reads: { type: 'array', items: obj({ ref: str, result: { type: 'string', enum: ['yes', 'no', 'unknown'] }, actual: str }) },
    summary: str,
    playbook: { type: 'array', items: str },
  });
  const GRADE_SYSTEM = `You review your own earlier sports prediction against what actually happened, so you get better over time.
Time words: your summary and notes are shown to the user. The "Start on the user's own clock" line gives the game's part of the day where the user is: never call a morning or afternoon game a "night" (no "shooting night", "tonight") — say "this game".
- Every pick in the prediction has a ref (W, T1, P3, Q2…). Copy it into "ref"; an alt line uses its pick's ref with "a" added (T1a, P3a).
- Grade every pick: the winner pick; every team pick at its stated line (spread, total, moneyline, anything else); every player prop at its line using the player's actual stat (x/y stats count the made ones; a player who didn't play is void); every alt line (a team pick's alt_pick, a prop's alt_line; a rung like "60+" means 60 or more) as its own pick with type "alt" and its alt_confidence; each poll pick when the answer can be told from the data. Use "void" when it can't be decided from the data. Give the actual number/outcome in "actual". Copy each pick's confidence.
- Projections: up to 40 player/stat pairs where the actual value is in the box score (use the same stat labels as the projection).
- For every losing pick: was the reason it lost flagged in the prediction's risks or key factors (yes / partly / no), and what was underestimated (one short sentence, specific). Then what would have helped: "reading" = the one reading from THE READINGS IT WAS MADE FROM (written exactly as listed) whose signal, weighed more, would have kept you off the pick or lowered it — empty if none had it; "add" = a reading the briefing doesn't have, or one that should go deeper, that would have warned — "NAME: what it reads" in one short line (e.g. "QUARTER RUNS: how often each side gives up an 8-0 run in a quarter, last 20 games") — empty if none would have. A miss that was plain luck (a buzzer-beater, a deflected goal) gets both empty. Give each miss its pick's ref. Never name or ask for a reading built on odds, prices, betting lines, line movement or where money is bet — the readings are made without them on purpose. Never name REAL POLLS, or what people predicted, as the reading that would have warned, and never ask for a reading of the crowd's lean — the crowd's record is kept separately; the chat (WHAT PEOPLE ON REAL ARE SAYING, LIVE CHAT) counts only for something someone saw happen.
- reads: the prediction's market_reads are yes/no questions, each with its probability and a ref (M1, M2…). For every one say whether it happened: "yes", "no" — or "unknown" when the data given doesn't settle it either way. Never guess: who scored first, a penalty or an empty-net goal usually can't be told from a box score, and "unknown" is then the right answer. Soccer questions are settled on the 90 minutes. An in-game prediction's reads were asked at the moment given: one worded about what comes after it ("another", "again", "next", "one more", "still", "from here", "rest of the game", "remaining") counts only what happened after that moment — "unknown" when the data can't tell what came after. Put the deciding fact in "actual". (The prediction's period_points and team_stats tables are checked by the script itself — leave them.)
- Football: the "td" on a team's line is its DEFENCE's touchdowns only. The line "Touchdowns scored" gives every touchdown each team scored — use that for touchdown picks.
- Playbook: you get the current playbook for this sport. Return the revised playbook — at most 12 short, general, actionable lessons for predicting this sport (not about one game or one player unless it's a durable pattern). Keep lessons that still hold, sharpen them with this result, merge duplicates, drop any this result contradicts. Don't over-react to one game.
Answer with the JSON object described by the response format.`;

  /** Final-result briefing for grading: score, periods, team box scores and every player's line. */
  function finalBrief(game, stats, sport = '', names = null, tn = null) {
    const L = [];
    const teams = {};
    for (const b of stats?.playerBoxScores || []) { if (b.team) teams[b.team.id] = b.team; }
    for (const t of stats?.gameBoxScore?.teamBoxScores || []) if (t.team) teams[t.team.id] = t.team;
    // tennis: the two sides are the players (playerSides), named as the reading named them — never their flags
    const solo = game.sidesArePlayers ? { [game.awayTeamId]: names?.a?.[0] || game.awayTeam?.name, [game.homeTeamId]: names?.h?.[0] || game.homeTeam?.name } : {};
    const tk = id => solo[id] || (teams[id] ? teams[id].key || teams[id].name : `team ${id}`);
    const sv = list => (list || []).filter(s => s && s.value !== null && s.value !== undefined && s.value !== '').map(s => `${s.label} ${s.value}`).join(', ');
    L.push(`FINAL: ${tk(game.awayTeamId)} ${game.awayTeamScore} - ${game.homeTeamScore} ${tk(game.homeTeamId)} (status ${game.status}${game.periodName ? ', ' + game.periodName : ''})${game.context ? ' — ' + String(game.context).replace(/\n/g, ' · ') : ''}`);
    const per = (stats?.gameBoxScore?.periods || []).filter(p => p.awayTeamScore != null);
    if (per.length) L.push('By period: ' + per.map(p => `${partName(p.label, sport)} ${p.awayTeamScore}-${p.homeTeamScore}`).join(' · '));
    const sets = game.additionalInfo?.awayScoreInfo?.setScores, setsH = game.additionalInfo?.homeScoreInfo?.setScores;
    if (Array.isArray(sets) && Array.isArray(setsH) && sets.length) L.push(`Sets (${tk(game.awayTeamId)} first): ${sets.map((x, i) => `${x?.games ?? '?'}-${setsH[i]?.games ?? '?'}`).join(', ')}${game.additionalInfo?.bestOf ? ` · best of ${game.additionalInfo.bestOf}` : ''}`);
    if (tnWhole(tn) && tn.S) L.push(`Match numbers: ${[['away', 'home', game.awayTeamId], ['home', 'away', game.homeTeamId]].map(([me, op, id]) => `${tk(id)} — aces ${tn.S[me].ace}, double faults ${tn.S[me].df}, breaks of serve ${tn.S[op].sg - tn.S[op].held}`).join(' · ')}${(tn.sets || []).some(r => r[3]) ? ` · tiebreak in set ${tn.sets.filter(r => r[3]).map(r => r[0]).join(', ')}` : ''}`);
    const sc = stats?.metadata?.scorers;
    if (sc?.goals) { // soccer: who scored when, and who was sent off — what "scored first", "a goal in the 1st half", "a red card" turn on
      const who = list => (list || []).map(x => `${x.name} ${(x.minutes || []).join(', ')}`).join('; ') || 'none';
      L.push(`Goals: ${tk(game.awayTeamId)} — ${who(sc.goals.away)} · ${tk(game.homeTeamId)} — ${who(sc.goals.home)}`);
      if (sc.redCards) L.push(`Red cards: ${tk(game.awayTeamId)} — ${who(sc.redCards.away)} · ${tk(game.homeTeamId)} — ${who(sc.redCards.home)}`);
    }
    if (sport === 'nfl' || sport === 'ncaaf') { // the team line's "td" is defensive touchdowns only
      const tb = stats?.gameBoxScore?.teamBoxScores, ta = footballTds(stats?.playerBoxScores, tb, game.awayTeamId), th = footballTds(stats?.playerBoxScores, tb, game.homeTeamId);
      if (ta != null && th != null) L.push(`Touchdowns scored: ${tk(game.awayTeamId)} ${ta}, ${tk(game.homeTeamId)} ${th} (the "td" on the team lines below is the defence's touchdowns only)`);
    }
    for (const t of stats?.gameBoxScore?.teamBoxScores || []) if (t.statValues?.length) L.push(`${tk(t.teamId)} team: ${sv(t.statValues)}`);
    const rows = (stats?.playerBoxScores || []).filter(b => b.played !== false);
    if (rows.length) L.push('Players:\n' + rows.map(b => `${pname(b.player)} (${tk(b.teamId)}${b.position ? ' ' + b.position : ''}): ${sv(b.statValues) || b.detail || 'no stats'}`).join('\n'));
    const meta = stats?.metadata || {};
    if (meta.champion) L.push(`Winner/champion: ${meta.champion}`);
    return L.join('\n');
  }

  const gradingKeys = new Set(); // readings being reviewed in this tab right now
  /** This tab, for the review's lease (several Real tabs share one storage). The lease outlasts a Claude call (8 minutes at most). */
  const TAB_ID = Math.random().toString(36).slice(2, 10), GRADE_LEASE = 10 * 60000;
  const leasedElsewhere = r => !!r && !!r.gradingAt && Date.now() - r.gradingAt < GRADE_LEASE && r.gradingBy !== TAB_ID;
  /** Writes a few fields of a saved reading without undoing another tab's work: storage is read again, and nothing is written to a
   *  reading that has been reviewed, or that another tab is reviewing. → the stored reading after the write, or null when skipped. */
  function patchSaved(key, fields) {
    const now = gv(key, null);
    if (!now || now.graded || leasedElsewhere(now)) return null;
    Object.assign(now, fields); gs(key, now);
    return now;
  }
  /** A fingerprint of an API key (never the key): a key Anthropic refused isn't tried again by any tab until it changes. */
  const keyPrint = k => { let h = 0x811c9dc5; for (const c of String(k || '')) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
  const GRADE_BACKOFF = [3, 10, 30, 60, 120]; // minutes before a failed review is tried again
  async function gradeOne(key, saved) {
    const m = PRED_KEY_RE.exec(key);
    if (!m || gradingKeys.has(key)) return false;
    const stored = gv(key, null);
    if (!stored || stored.graded || leasedElsewhere(stored)) return false; // done already, or another tab is on it
    gradingKeys.add(key);
    stored.gradingAt = Date.now(); stored.gradingBy = TAB_ID; gs(key, stored); // the lease, taken before anything is read: another tab won't start the same review
    try { return await gradeOne0(key, stored, m); }
    finally { gradingKeys.delete(key); const now = gv(key, null); if (now && !now.graded && now.gradingBy === TAB_ID && now.gradingAt) { now.gradingAt = 0; gs(key, now); } } // (the lease is let go however it ended)
  }
  async function gradeOne0(key, saved, m) {
    const [, sport, id, half] = m;
    const light = await realGetRaw(`/games/${id}/sport/${sport}/light`);
    let game = light?.game;
    saved.checkedAt = Date.now();
    // Real didn't answer (an error, a stall, still rate-limited): tried again later, a little further apart each time — Real having a bad
    // few minutes after the final never costs the review, nor makes it a blind one; after many tries over most of a day it is let go, said so
    const realMiss = what => {
      if (Date.now() - Math.max(signOkAt, clientOkAt) > 5 * 60000 && (saved.realSkips || 0) < 12) { patchSaved(key, { checkedAt: saved.checkedAt, retryAt: Date.now() + 5 * 60000, retryWhy: 'real', realSkips: (saved.realSkips || 0) + 1 }); return false; } // (for about an hour at most: then counted as before) // Real answered nothing else lately either: the panel can't read Real — not counted against this game
      const f = (saved.realFails || 0) + 1, giveUp = f >= 8;
      patchSaved(key, { checkedAt: saved.checkedAt, realFails: f, retryAt: Date.now() + GRADE_BACKOFF[Math.min(f - 1, GRADE_BACKOFF.length - 1)] * 60000, retryWhy: 'real', ...(giveUp ? { gradeGaveUp: 'real' } : {}) });
      if (giveUp) note('A finished game was not reviewed', `${sport} ${saved.label || id} (${half ? half.slice(1) : 'pre-game'}): Real didn't answer for ${what} ${f} times`);
      return false;
    };
    if (!game) return realMiss('the game');
    if (!isEnded(game)) { patchSaved(key, { checkedAt: saved.checkedAt, gradeAfter: null, endSeen: 0 }); return false; } // (seen over, then on again — resumed: looked at again in 40 minutes, as before 1.21)
    if (!playedOut(game)) { // called off, or stopped to be finished another day
      const susp = /suspend/i.test(game.status || ''), since = saved.suspSeen || Date.now();
      if (susp && Date.now() - since < 7 * 86400000) { patchSaved(key, { checkedAt: saved.checkedAt, suspSeen: since, endSeen: 0, gradeAfter: null, retryAt: Date.now() + 2 * 3600000, retryWhy: 'suspended' }); return false; } // reviewed once Real says it's finished (a suspension is not its end)
      return !!patchSaved(key, { graded: { at: Date.now(), void: true, summary: susp ? 'Game was suspended and not finished.' : 'Game was not played.' }, gradingAt: 0 }); // (not marked ended: if Real plays it later under the same id, it is read afresh)
    }
    if (saved.suspSeen) { saved.endSeen = 0; saved.suspSeen = null; patchSaved(key, { suspSeen: null, endSeen: 0, gradeAfter: null }); } // finished after a suspension: this is its end
    const endedAt = Date.parse(game.gameEndDateTime || game.closedAt || game.updatedAt || '') || 0;
    if (!saved.endSeen) saved.endSeen = Date.now(); // when this game was first seen over — Real doesn't always give an end time
    const settleFrom = endedAt ? Math.min(endedAt, saved.endSeen) : saved.endSeen; // (an end time that reads as later than we first saw the game over — a time zone slip — doesn't hold the review back)
    if (!game.isPostProcessed && Date.now() - settleFrom < 20 * 60000) { saved.gradeAfter = settleFrom + 20 * 60000; patchSaved(key, { checkedAt: saved.checkedAt, endSeen: saved.endSeen, gradeAfter: saved.gradeAfter }); return false; } // let the final stats settle; gradePending looks again then
    const stats = await realGetRaw(`/games/${id}/sport/${sport}/stats`);
    if (!stats) return realMiss('its box score'); // no box, no review: Claude would be told only the final score
    if (saved.realFails || saved.gradeGaveUp) { saved.realFails = 0; saved.gradeGaveUp = null; patchSaved(key, { realFails: 0, gradeGaveUp: null }); } // Real answers again, game and box: the count starts over
    let tn = null;
    if (sport === 'tennis') { // the sides are the players, not their flags; the match point by point (read once, kept) gives aces, double faults, breaks and tiebreaks
      game = playerSides(game); playerStats(stats, game);
      if ((saved.pred?.team_stats || []).length || (saved.pred?.market_reads || []).length) {
        tn = cacheGet(`tn2:${id}`);
        if (!tn) { tn = tennisSummary(await realGetRaw(`/games/${id}/sport/${sport}/${FEED('all')}`).catch(() => null)); if (tn?.ended) cachePut(`tn2:${id}`, tn); }
      }
    }
    const L = getLearn(sport);
    const held = gv(key, null); // still this tab's to review? (another tab may have taken the same moment's lease, or finished)
    if (!held || held.graded || held.gradingBy !== TAB_ID) return false;
    const lv = saved.live, startLn = (() => { const w = new Date(saved.start || game?.dateTime || ''); return Number.isFinite(w.getTime()) ? localStart(w).replace(/ Wherever this briefing says.*$/, '') : ''; })(), user = `Sport: ${sport.toUpperCase()}${half ? ` — this was an IN-GAME prediction (${half === ':half' ? 'the halftime second look' : 'made while the game was live'}${lv ? `, made at ${lv.away}-${lv.home} (away-home), ${partName(lv.period, sport)}${lv.clock ? ' ' + lv.clock : ''}` : ''})` : ''}.${startLn ? `\n${startLn}` : ''}\n\nTHE PREDICTION (JSON):\n${JSON.stringify(withRefs(saved.pred))}\n\nWHAT HAPPENED:\n${finalBrief(game, stats, sport, namesOf(saved), tn)}\n\nTHE READINGS IT WAS MADE FROM:\n${(saved.sections || []).length ? saved.sections.join(' · ') : '(not recorded for this reading)'}\n\nCURRENT PLAYBOOK FOR ${sport.toUpperCase()}:\n${L.playbook.length ? L.playbook.map(x => '- ' + x).join('\n') : '(empty — start one)'}`;
    const model = MODELS[settings.model] ? settings.model : 'claude-sonnet-5-5';
    const base = { model, max_tokens: 12000, system: GRADE_SYSTEM, messages: [{ role: 'user', content: user }] };
    let j;
    try {
      let plain = false;
      try { j = await callClaude({ ...base, output_config: { format: { type: 'json_schema', schema: GRADE_SCHEMA } } }); }
      catch (e) { if (e.status !== 400 || !/output_config|format|schema|json/i.test(e.message || '')) throw e; plain = true; j = await callClaude({ ...base, system: GRADE_SYSTEM + '\nReply with one JSON object only: {"picks":[{"ref":"T1","type":"team","market":"…","pick":"…","confidence":66,"result":"loss","actual":"…"}],"projections":[{"player":"…","stat":"PTS","projected":21.5,"actual":18}],"misses":[{"ref":"T1","pick":"…","flagged":"no","underestimated":"…","reading":"FOUL TROUBLE RIGHT NOW","add":""}],"reads":[{"ref":"M1","result":"no","actual":"…"}],"summary":"...","playbook":["…"]}' }); }
      if (j?.stop_reason === 'max_tokens') { // cut off: asked once more with room — the lease renewed first (another tab may have taken it meanwhile)
        const u0 = j.usage || {}; addSpend(((u0.input_tokens || 0) * MODELS[model].inUsd + (u0.output_tokens || 0) * MODELS[model].outUsd) / 1e6);
        const h2 = gv(key, null); if (!h2 || h2.graded || h2.gradingBy !== TAB_ID) return false;
        h2.gradingAt = Date.now(); gs(key, h2);
        j = await callClaude(plain ? { ...base, max_tokens: 32000, system: GRADE_SYSTEM + '\nReply with one JSON object only (the same shape as the response format).' } : { ...base, max_tokens: 32000, output_config: { format: { type: 'json_schema', schema: GRADE_SCHEMA } } });
      }
    } catch (e) { throw e; } // (gradeOne lets the lease go; gradePending backs off)
    const g = fixPercents(parseJson((j.content || []).filter(c => c.type === 'text').map(c => c.text).join('')));
    const u = j.usage || {};
    addSpend(((u.input_tokens || 0) * MODELS[model].inUsd + (u.output_tokens || 0) * MODELS[model].outUsd) / 1e6);
    if (!g || !Array.isArray(g.picks)) {
      const n = ((gv(key, null) || saved).gradeFails || 0) + 1;
      patchSaved(key, { gradeFails: n, gradingAt: 0, retryAt: Date.now() + GRADE_BACKOFF[Math.min(n - 1, GRADE_BACKOFF.length - 1)] * 60000, retryWhy: 'claude' });
      if (n >= 3) note('A finished game was not reviewed', `${sport} ${saved.label || id} (${half ? half.slice(1) : 'pre-game'}): Claude's answer couldn't be read ${n} times`);
      return false;
    }
    if (gv(key, null)?.graded) return false; // another tab finished the same review meanwhile: count it once
    // checked by the script, not Claude: how far off the projected final score was, and whether actual stats landed in the ranges
    const pp = saved.pred?.projected_points, fa = +game.awayTeamScore, fh = +game.homeTeamScore;
    if (pp && TOTAL_SD[sport] && [+pp.away, +pp.home, fa, fh].every(Number.isFinite) && +pp.away + +pp.home > 0) {
      const pa = +pp.away, ph = +pp.home;
      g.scoreErr = { live: !!half, frac: Math.max(0.03, Math.min(1, +saved.frac || (half ? 0.5 : 1))), eTot: pa + ph - (fa + fh), eMar: ph - pa - (fh - fa), eA: pa - fa, eH: ph - fh };
    }
    const nm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''), idx = {};
    for (const pl of saved.pred?.player_projections || []) for (const st of pl.stats || []) idx[nm(pl.player) + '|' + nm(st.stat)] = st;
    const rh = { n: 0, in: 0, below: 0, above: 0 };
    for (const x of g.projections || []) {
      const st = idx[nm(x.player) + '|' + nm(x.stat)], lo = +st?.low, hi = +st?.high, act = +x.actual;
      if (!st || ![lo, hi, act].every(Number.isFinite) || !(hi > lo)) continue;
      rh.n++; if (act < lo) rh.below++; else if (act > hi) rh.above++; else rh.in++;
    }
    if (rh.n) g.rangeHits = rh;
    if (g.scoreErr && TOTAL_SD[sport] && Math.abs(g.scoreErr.eTot) > 2.5 * TOTAL_SD[sport] * Math.sqrt(g.scoreErr.frac)) note('Big miss on the total', `${sport} ${saved.label || ''}: projected ${(fa + fh + g.scoreErr.eTot).toFixed(1)}, final ${fa + fh}${half ? ' (in-game reading)' : ''}`);
    const cp = saved.pred?.claude_points, mp = saved.pred?.model_points;
    if (cp && mp && [+cp.away, +cp.home, +mp.total, fa, fh].every(Number.isFinite)) g.mixErr = { live: !!half, frac: Math.max(0.03, Math.min(1, +saved.frac || (half ? 0.5 : 1))), c: +cp.away + +cp.home - (fa + fh), m: +mp.total - (fa + fh) };
    // …and the reading's own tables: the score by part, team numbers and yes/no chances against the final box
    try { g.tables = gradeTables(saved, sport, game, stats, tn, g.reads, !!half || !!saved.live || (+(saved.fracRaw ?? saved.frac) || 1) < 0.97); } catch (e) { g.tables = null; note('Checking a reading\'s tables against the final box failed', errLine(e)); }
    const { shown } = updateLearn(sport, half ? 'half' : 'pre', g, saved);
    const counted = g.picks.filter(p => p.result === 'win' || p.result === 'loss');
    const graded = { at: Date.now(), picks: g.picks, projections: g.projections || [], misses: g.misses || [], summary: g.summary || '', tables: g.tables || null,
      wins: counted.filter(p => p.result === 'win').length, losses: counted.filter(p => p.result === 'loss').length, shown,
      final: { away: game.awayTeamScore, home: game.homeTeamScore } };
    const fin = gv(key, null) || saved; // merged into what's stored now, so nothing another write added meanwhile is lost
    if (fin.graded) return false;
    Object.assign(fin, { graded, ended: true, gradingAt: 0, endSeen: fin.endSeen || saved.endSeen, checkedAt: saved.checkedAt });
    Object.assign(saved, { graded, ended: true, gradingAt: 0 });
    gs(key, fin);
    return true;
  }

  // Grade finished games in the background: a couple at a time, spaced out, from any Real page.
  let grading = false, gradingOff = null; // gradingOff: an API key Anthropic refused — no grading until it changes
  async function gradePending() {
    keyNow();
    if (grading || !settings.learn || !settings.apiKey || cur.phase === 'busy' || !canRead()) return; // Real hasn't signed this page in yet — try on the next round
    if (gv('gradingOffKey', '') && gv('gradingOffKey', '') === keyPrint(settings.apiKey)) return; // a key Anthropic refused: not until it changes or works again (in any tab)
    if (spend() >= (+settings.dailyBudget || 0)) return;
    grading = true;
    try {
      let list = [];
      try { list = (GM_listValues() || []).filter(k => PRED_KEY_RE.test(k)); } catch { list = []; }
      let done = 0, tried = 0;
      for (const k of list) {
        if (done >= 2 || tried >= 3) break;
        const p = gv(k, null);
        if (!p || p.graded || (p.gradeFails || 0) >= 3 || p.gradeGaveUp) continue;
        if (p.retryAt && Date.now() < p.retryAt) continue;                 // it failed lately: waiting a while before trying again
        const startedAt = Date.parse(p.start || '') || p.at;
        if (p.gradeAfter != null) { if (Date.now() < p.gradeAfter) continue; } // seen over: graded once Real's final numbers have settled
        else {
          if (Date.now() - startedAt < 2 * 3600000) continue;              // too soon to be over
          if (p.checkedAt && Date.now() - p.checkedAt < 40 * 60000) continue; // checked recently
        }
        tried++;
        let refused = false;
        const ok = await gradeOne(k, p).catch(e => {
          const m = String(e?.message || e);
          if (m === 'no-headers') return false;
          if (e?.status === 401 || /x-api-key|authentication/i.test(m)) { // the key, not this game: no backoff for the game, and no more tries anywhere until the key changes (or works again)
            refused = true; gradingOff = settings.apiKey; gs('gradingOffKey', keyPrint(settings.apiKey)); noteOnce('Grading paused', 'Anthropic refused the API key (401) — reviews start again by themselves as soon as a call with the key goes through (the next reading), or when the key is changed in ⚙'); return false;
          }
          const errs = ((gv(k, null) || p).gradeErrs || 0) + 1;
          patchSaved(k, { gradeErrs: errs, retryAt: Date.now() + GRADE_BACKOFF[Math.min(errs - 1, GRADE_BACKOFF.length - 1)] * 60000, retryWhy: 'claude' });
          if (errs >= 2) note('Grading a finished game failed', errLine(e), `${(PRED_KEY_RE.exec(k) || [])[1] || ''} ${p.label || ''} (${(PRED_KEY_RE.exec(k) || [])[3] || 'pre-game'})`); // a network blip is retried after a while; only a repeat is a problem
          return false;
        });
        if (ok) done++;
        if (cur.watch && k.startsWith(cacheKey(cur.watch.sport, cur.watch.id))) { cur.preds = loadPreds(cacheKey(cur.watch.sport, cur.watch.id)); if (cur.game && !isEnded(cur.game)) for (const sl of Object.keys(cur.preds)) if (cur.preds[sl]?.graded?.void) cur.preds[sl] = null; showSaved(); render(); } // the panel says how the review stands
        if (refused) break;
      }
    } finally { grading = false; }
  }
  /** 1.23.10 — a review given up on (Real didn't answer 8 times, or Claude's answer couldn't be read 3 times) gets another chance once with
   *  each new version, for games of the last 14 days: a night the panel couldn't read Real shouldn't cost a game its review for good. */
  function reviveReviews() {
    if (gv('reviveFor', '') === VER) return;
    gs('reviveFor', VER);
    let list = []; try { list = (GM_listValues() || []).filter(k => PRED_KEY_RE.test(k)); } catch { return; }
    for (const k of list) {
      const p = gv(k, null);
      if (!p || p.graded || !(p.gradeGaveUp || (p.gradeFails || 0) >= 3 || p.realFails)) continue;
      if (Date.now() - (Date.parse(p.start || '') || p.at || 0) > 14 * 864e5) continue;
      patchSaved(k, { gradeGaveUp: null, realFails: 0, gradeFails: 0, retryAt: 0, retryWhy: null });
    }
  }
  setTimeout(() => { try { reviveReviews(); } catch { /* the next version tries again */ } }, 20000);
  setTimeout(gradePending, 25000);
  setInterval(gradePending, 180000);


  /* ================================================================== */
  /*  Panel                                                               */
  /* ================================================================== */

  // The look: one small set of colours and sizes (the --variables), cards with an edge in their grade's colour (✓ / ✗ once settled).
  // Plain CSS only — no images, no fonts to load, nothing that runs — so the panel stays light.
  const CSS = `
    :host { all: initial; }
    .wrap { --bg: #0c0d10; --head: #111318; --card: #15171c; --card2: #1b1e25; --line: #252932; --line2: #1c1f27; --txt: #eceef2; --dim: #9ba2ae; --mute: #6d7481;
      --acc: #5b9dff; --acc2: #2f6fe0; --ok: #34d17a; --mid: #f4c044; --bad: #ff6b5e; --red: #ff4d4f; --cal: #64d2ff; --ga: #2fe07f; --gb: #a8e23a; --gc: #f4c044; --gd: #ff9142; --gf: #ff5e57;
      position: fixed; z-index: 2147483000; right: 14px; top: 64px; width: min(420px, calc(100vw - 28px)); font: 13px/1.42 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--txt); -webkit-font-smoothing: antialiased; }
    .card { background: var(--bg); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 18px 50px rgba(0,0,0,.6); overflow: hidden; }
    .head { display: flex; align-items: center; gap: 9px; padding: 10px 12px 10px 14px; cursor: pointer; user-select: none; background: var(--head); border-bottom: 1px solid var(--line2); }
    .head b { font-weight: 650; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -.01em; }
    .pin { background: none; border: 0; cursor: pointer; font-size: 13px; opacity: .35; filter: grayscale(1); padding: 0 2px; }
    .pin.on { opacity: 1; filter: none; } .pin:hover { opacity: .8; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--acc); flex: none; box-shadow: 0 0 0 3px rgba(91,157,255,.14); }
    .dot.busy { animation: pulse 1s infinite; } .dot.err { background: var(--red); box-shadow: 0 0 0 3px rgba(255,77,79,.14); } .dot.paused { background: var(--mid); box-shadow: 0 0 0 3px rgba(244,192,68,.16); } .dot.done { background: var(--ok); box-shadow: 0 0 0 3px rgba(52,209,122,.14); } .dot.off { background: #636366; box-shadow: none; }
    @keyframes pulse { 50% { opacity: .3; } }
    .sp { flex: 1; } .dim { color: var(--dim); } .small { font-size: 11.5px; }
    .body { max-height: calc(100vh - 150px); overflow: auto; padding: 12px 12px 12px; scrollbar-width: thin; scrollbar-color: #2c313b transparent; }
    .gamerow { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; min-height: 22px; }
    .game { font-size: 11px; font-weight: 650; color: var(--dim); text-transform: uppercase; letter-spacing: .07em; }
    .sw { display: inline-flex; background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 2px; }
    .sw button { background: none; border: 0; color: var(--dim); font: inherit; font-size: 11.5px; padding: 2px 9px; border-radius: 999px; cursor: pointer; }
    .sw button:hover { color: var(--txt); } .sw button.on { background: var(--acc2); color: #fff; }
    .badge { font-size: 11px; color: #fff; background: var(--acc2); border-radius: 999px; padding: 2px 8px; }
    .badge2 { font-size: 9.5px; color: #1a1300; background: var(--mid); border-radius: 4px; padding: 1px 5px; font-weight: 750; text-transform: uppercase; letter-spacing: .04em; flex: none; align-self: center; }
    /* the live score */
    .live { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 8px 10px; background: linear-gradient(90deg, rgba(255,77,79,.13), rgba(255,77,79,.03)); border: 1px solid rgba(255,77,79,.28); border-radius: 12px; }
    .live i { width: 7px; height: 7px; border-radius: 50%; background: var(--red); animation: pulse 1.2s infinite; flex: none; }
    .live .lv { font-size: 10.5px; font-weight: 750; letter-spacing: .09em; color: var(--red); }
    .live .sep { color: transparent; font-size: 0; } .live .sc { font-size: 15px; font-weight: 700; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
    .live.fin { background: var(--card); border-color: var(--line); } .live.fin .lv { color: var(--dim); }
    .live .per { margin-left: auto; font-size: 11.5px; color: var(--dim); font-weight: 600; } .live .per .sep { display: none; }
    /* notes above the picks */
    .warn { font-size: 11.5px; color: #f2d58a; background: rgba(244,192,68,.08); border: 1px solid rgba(244,192,68,.24); border-radius: 10px; padding: 7px 9px; margin: 0 0 8px; }
    .warn.note { color: var(--dim); background: var(--card); border-color: var(--line); }
    .warn b { color: var(--mid); font-weight: 650; } .warn ul { margin: 4px 0 4px; padding: 0; list-style: none; } .warn li { display: flex; gap: 8px; margin: 2px 0; color: var(--txt); } .warn li span { margin-left: auto; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--bad); font-weight: 650; } .warn li.more { color: var(--dim); }
    .lnk { background: none; border: 0; padding: 0; font: inherit; color: var(--acc); cursor: pointer; } .lnk:hover { text-decoration: underline; }
    .warn .after { color: var(--dim); }
    .working { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: #a9c8ff; background: rgba(91,157,255,.08); border: 1px solid rgba(91,157,255,.25); border-radius: 10px; padding: 7px 9px; margin: 0 0 8px; }
    .working i { width: 7px; height: 7px; border-radius: 50%; background: var(--acc); flex: none; animation: pulse 1s infinite; }
    /* headline tiles */
    .headline { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 6px; margin-bottom: 10px; }
    .tile { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 8px 10px 9px; position: relative; overflow: hidden; }
    .tile .k { font-size: 10px; font-weight: 650; text-transform: uppercase; letter-spacing: .08em; color: var(--mute); }
    .tile .v { font-weight: 650; font-size: 14px; margin-top: 2px; letter-spacing: -.01em; }
    .tile .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--line2); } .tile .bar i { display: block; height: 100%; background: currentColor; opacity: .85; }
    /* tabs */
    .tabs { display: flex; flex-wrap: wrap; gap: 2px; margin: 0 0 10px; padding: 3px; background: var(--card); border: 1px solid var(--line); border-radius: 11px; }
    .tabs button { flex: 1 0 auto; background: none; color: var(--dim); border: 0; border-radius: 8px; padding: 5px 8px; font: inherit; font-size: 12px; font-weight: 550; cursor: pointer; white-space: nowrap; }
    .tabs.many button { padding: 5px 4px; font-size: 11.5px; } /* a sixth tab (Results) once the game is graded: still one row */
    .tabs button:hover { color: var(--txt); } .tabs button.on { background: var(--card2); color: var(--txt); box-shadow: inset 0 0 0 1px var(--line), 0 1px 2px rgba(0,0,0,.4); }
    /* a pick */
    .row { position: relative; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 9px 11px 9px 14px; margin: 0 0 6px; }
    .row::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; border-radius: 0 3px 3px 0; background: var(--line); }
    .row.s-won::before { background: var(--ok); } .row.s-mid::before { background: var(--mid); } .row.s-lost::before { background: var(--bad); }
    .row.s-won { border-color: rgba(52,209,122,.35); } .row.s-lost { border-color: rgba(255,107,94,.3); } .row.s-lost .pick b { color: var(--dim); }
    .pick { display: flex; gap: 8px; align-items: baseline; }
    .lbl { flex: 1 1 auto; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 7px; align-items: baseline; }
    .pick b { font-weight: 650; letter-spacing: -.005em; } .pick .dim { font-size: 12px; }
    .conf { margin-left: auto; flex: none; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13.5px; white-space: nowrap; } .conf.small { font-size: 11px; font-weight: 600; }
    .pick > .chip { flex: none; align-self: center; }
    .c-hi { color: var(--ok); } .c-mid { color: var(--mid); } .c-lo { color: var(--dim); }
    .g-a { color: var(--ga); } .g-b { color: var(--gb); } .g-c { color: var(--gc); } .g-d { color: var(--gd); } .g-f { color: var(--gf); }
    .row.e-a::before { background: var(--ga); } .row.e-b::before { background: var(--gb); } .row.e-c::before { background: var(--gc); } .row.e-d::before { background: var(--gd); } .row.e-f::before { background: var(--gf); }
    /* hover a pick: its one main risk, and the chance it doesn't happen */
    /* 1.24 — the Projections tab: a player's props opened under him */
    .tbl .pl{color:var(--txt);font-weight:600;text-align:left;padding:0} .tbl .pl::after{content:' ▸';color:var(--mute)} .tbl .pl[aria-expanded="true"]::after{content:' ▾'}
    .plx td{background:var(--card2);padding:6px 8px 8px;white-space:normal} .plp{position:sticky;left:0;max-width:360px}
    .plp .pp{display:flex;flex-wrap:wrap;gap:2px 8px;padding:3px 0;border-top:1px solid var(--line2)} .plp .pp:first-of-type{border-top:0} .plp .mk{color:var(--dim);min-width:96px}
    /* 1.24 — a pick's one main risk: folded at the foot of its card, opened with a click */
.rkf{margin-top:6px;border-top:1px dashed var(--line)} .best .rkf,.wrow .rkf{border-top:0;margin-top:2px}
    .rkh{display:flex;align-items:baseline;gap:6px;width:100%;background:none;border:0;padding:5px 0 0;font:inherit;font-size:11.5px;color:var(--dim);text-align:left;cursor:pointer}
    .rkh b{color:var(--mid);font-weight:650} .rkh:hover b{text-decoration:underline} .rkh:focus-visible{outline:1px solid var(--acc);outline-offset:2px}
    .rkh .cv{margin-left:auto} .rkh .cv::before{content:'▸';display:inline-block;transition:transform .15s} .rkf.open .rkh .cv::before{transform:rotate(90deg)}
    .rkf>.risk{display:none;margin-top:5px;background:var(--card2);border:1px solid var(--line);border-radius:9px;padding:7px 10px;font-size:12px;color:var(--txt)} .rkf.open > .risk { display: block; }
    .risk .rk2 { margin-top: 3px; color: var(--dim); } .risk .rk2 b { color: var(--txt); font-weight: 650; }
    .over { color: var(--ok); } .under { color: #ffab40; } .loss { color: var(--bad); }
    .res { display: inline-block; width: 16px; text-align: center; font-weight: 800; flex: none; } .res.win { color: var(--ok); } .res.loss { color: var(--red); } .res.push, .res.void { color: var(--dim); }
    .why { color: var(--dim); font-size: 12px; margin-top: 4px; } .why b { color: var(--txt); font-weight: 600; }
    .against { font-style: italic; color: var(--mute); }
    .why.flip { color: #f2d58a; } .why.flip b { color: var(--mid); }
    .caltag { color: var(--cal); }
    /* how a live pick is going, in words (no %) */
    .trk { margin: 7px 0 2px; font-size: 11.5px; font-weight: 550; }
    .trk .now { font-weight: 750; } .trk .dim { font-weight: 450; }
    .t-ok { color: var(--ok); } .t-mid { color: var(--mid); } .t-bad { color: var(--bad); }
    .trk .tl { color: var(--txt); opacity: .82; font-weight: 450; }
    .lt .lc, .lp { font-variant-numeric: tabular-nums; } .lp { font-weight: 700; color: var(--txt); }
    .chip { display: inline-block; font-size: 10.5px; font-weight: 700; border-radius: 999px; padding: 1px 7px; font-variant-numeric: tabular-nums; white-space: nowrap; border: 1px solid currentColor; }
    /* top picks */
    .best { background: linear-gradient(180deg, #131a26, #11151d); border: 1px solid #22344f; border-radius: 14px; padding: 10px 11px 5px; margin: 0 0 10px; }
    .best .h { display: flex; align-items: baseline; gap: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #8fbaff; margin-bottom: 7px; } .best .h span { font-weight: 450; text-transform: none; letter-spacing: 0; color: var(--mute); }
    .best .row { background: none; border: 0; border-top: 1px solid rgba(255,255,255,.06); border-radius: 0; margin: 0; padding: 7px 0 7px 24px; } .best .row::before { display: none; }
    .best .row:first-of-type { border-top: 0; }
    .rk { position: absolute; left: 0; top: 7px; width: 17px; height: 17px; border-radius: 50%; background: rgba(91,157,255,.16); color: #a9c8ff; font-size: 10.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .best .why { margin-top: 2px; } .best .warn { margin-bottom: 6px; }
    .cbar { height: 3px; border-radius: 2px; background: rgba(255,255,255,.07); margin-top: 5px; } .cbar i { display: block; height: 100%; border-radius: 2px; background: currentColor; }
    .leandot { color: var(--mid); font-size: 8px; align-self: center; }
    /* watch list, earlier picks, the problem log */
    .watch, .earlier { margin-top: 10px; background: var(--card); border: 1px dashed var(--line); border-radius: 12px; padding: 8px 11px; }
    .watch .h, .earlier .h { font-size: 10px; font-weight: 650; text-transform: uppercase; letter-spacing: .07em; color: var(--mute); margin-bottom: 4px; }
    .wrow { font-size: 12px; padding: 3px 0; color: var(--dim); } .wrow b { color: var(--txt); font-weight: 600; }
    .wrow + .wrow { border-top: 1px solid var(--line2); }
    .wrow.sent { opacity: .45; } .wrow.sent b, .wrow.sent .small { text-decoration: line-through; }
    .wrow .trk { margin: 4px 0 2px; }
    /* tables */
    table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
    th, td { padding: 5px 6px; text-align: right; border-bottom: 1px solid var(--line2); white-space: nowrap; }
    th:first-child, td:first-child { text-align: left; white-space: normal; }
    th { color: var(--mute); font-weight: 650; font-size: 10px; letter-spacing: .06em; text-transform: uppercase; position: sticky; top: 0; background: var(--bg); }
    tbody tr:hover td { background: rgba(255,255,255,.025); }
    .team-h td { color: var(--acc); font-weight: 700; padding-top: 10px; text-transform: uppercase; font-size: 10.5px; letter-spacing: .07em; }
    .tbl { overflow: auto; margin-bottom: 8px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 2px 6px 4px; } .tbl th { background: var(--card); }
    .rate { display: inline-block; width: 46px; height: 4px; border-radius: 2px; background: var(--line2); vertical-align: middle; margin-right: 6px; } .rate i { display: block; height: 100%; border-radius: 2px; background: currentColor; }
    ul { margin: 4px 0; padding-left: 18px; } li { margin: 3px 0; }
    .sec { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--mute); margin: 12px 0 6px; } .sec:first-child { margin-top: 0; }
    .panel { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 9px 11px; margin-bottom: 6px; }
    .panel ul { margin: 0; padding-left: 16px; } .panel li { margin: 4px 0; }
    /* buttons, fields */
    .btn { background: var(--card2); color: var(--txt); border: 1px solid var(--line); border-radius: 9px; padding: 5px 9px; font: inherit; font-size: 12px; font-weight: 550; cursor: pointer; white-space: nowrap; flex: none; transition: border-color .15s, background .15s; }
    .btn:hover { border-color: var(--acc); background: #20242d; } .btn.primary { background: var(--acc2); border-color: var(--acc2); color: #fff; } .btn.primary:hover { background: #3a7bea; }
    input, select { width: 100%; box-sizing: border-box; background: var(--card); color: var(--txt); border: 1px solid var(--line); border-radius: 9px; padding: 7px 9px; font: inherit; margin: 4px 0 10px; outline: none; }
    input:focus, select:focus { border-color: var(--acc); box-shadow: 0 0 0 3px rgba(91,157,255,.15); }
    label.chk { display: flex; gap: 8px; align-items: flex-start; margin: 8px 0; cursor: pointer; } label.chk input { width: auto; margin: 2px 0 0; accent-color: var(--acc); }
    .msg { padding: 2px 0 8px; } .err { color: var(--bad); }
    .lead { font-size: 13px; color: var(--txt); margin: 0 0 10px; }
    .foot { display: flex; gap: 6px; align-items: center; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line2); }
    .foot .dim { font-size: 11px; color: var(--mute); line-height: 1.35; }
    .wait { display: flex; align-items: center; gap: 10px; padding: 6px 2px 4px; } .wait i { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--line); border-top-color: var(--acc); animation: spin .8s linear infinite; flex: none; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dot.busy, .live i, .working i, .wait i { animation: none; } }
  `;

  let host = null, root = null, ui = null;
  const view = { tab: 'team', open: settings.open, settings: false, which: null, riskOpen: new Set(), plOpen: new Set() }; // riskOpen / plOpen (1.24): the risks and players opened, kept across live re-renders
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /** 1.22 — every chance is coloured by the American grading scale: A (90+) green, B (80s) lime, C (70s) yellow, D (60s) orange, F
   *  (under 60) red — so a 70% pick shows yellow, not green. Only the colour: the letters are never shown (gradeOf names the band). */
  const GRADES = [[97, 'A+'], [93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-']];
  const gradeOf = c => { const x = Math.round(+c); if (!Number.isFinite(x)) return ''; for (const [m, g] of GRADES) if (x >= m) return g; return 'F'; };
  const confClass = c => `g-${(gradeOf(c) || 'F')[0].toLowerCase()}`;
  /** A chance as shown: the number — its colour comes from the class around it (confClass). */
  const gradeHtml = c => `${Math.round(+c || 0)}%`;
  /** While a game is live: has the score already won (✓) or lost (✗) this pick? Only for picks the score alone decides. */
  function pickState(t, game, alt = false) {
    const pick = alt ? t?.alt_pick : t?.pick;
    if (!game || !(isLive(game) || playedOut(game)) || !pick) return null;
    if (playedOut(game)) { const z = liveOf({ ...t, promoted: alt }, false); return z?.done || null; }
    const st = scoreDecided(t, pick, game, namesOf(cur.data));
    return st === 'won' || st === 'lost' ? st : null;
  }
  // 1.24.1 — the plain words a poll the final score settles may use (byScoreOf): anything else left in the question is the review's
  const POLL_THE = new Set(['the']);
  const POLL_WHO = new Set(['who', 'which', 'team', 'will', 'win', 'wins', 'winner', 'the', 'game', 'match', 'this', 'tonight', 'today', 'or', 'vs', 'versus', 'v', 'at', 'is', 'going', 'to', 'between', 'and', 'of']);
  const POLL_YN = new Set(['will', 'can', 'do', 'does', 'the', 'win', 'this', 'game', 'match', 'tonight', 'today']);
  const POLL_TOTAL = new Set(['total', 'combined', 'points', 'goals', 'runs', 'over', 'under', 'or', 'o', 'u', 'will', 'the', 'game', 'match', 'this', 'tonight', 'today', 'go', 'what', 'is', 's']);
  const stateMark = st => (st === 'won' ? '<span class="res win" title="The score has already won this">✓</span>' : st === 'lost' ? '<span class="res loss" title="The score has already lost this">✗</span>' : st === 'push' ? '<span class="res push" title="Finished exactly on the line: the stake comes back">=</span>' : st === 'void' ? '<span class="res void" title="He didn\'t play: no bet">–</span>' : '');
  /* ---------- live tracker: where each pick stands right now, from the score, the clock and the live box score (no Claude call).
     The rest of the game is expected at the rate the reading assumed — backtests show the rest follows the expected rate, not
     tonight's pace — so a scoreless stretch shows up as overs needing more in less time, and unders getting safer. */
  const normName = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\b(jr|sr|ii|iii|iv)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const lettersOnly = x => normName(x).replace(/ /g, '');
  function findBox(box, name) {
    const n = normName(name).split(' '), last = n[n.length - 1], fi = (n[0] || '')[0];
    if (!last) return null;
    const c = (box || []).filter(b => { const bn = normName(`${b.player?.firstName || ''} ${b.player?.lastName || ''}`).split(' '); return bn[bn.length - 1] === last; });
    const hit = c.find(b => normName(b.player?.firstName || '')[0] === fi) || (c.length === 1 ? c[0] : null);
    if (hit) return hit;
    const want = [...n].sort().join(' '); // same name, other order (e.g. family name first)
    const same = (box || []).filter(b => normName(`${b.player?.firstName || ''} ${b.player?.lastName || ''}`).split(' ').sort().join(' ') === want);
    return same.length === 1 ? same[0] : null;
  }
  // Prop market → the box-score labels Real uses (checked on real NFL, college football, NBA, NHL, soccer and MLB box scores).
  // Each market lists alternatives, tried in order, so the same words work for every position: a QB's "Touchdowns" are his
  // rushing TDs; "Hits" are a batter's hits but a pitcher's hits allowed; "Strikeouts" are a pitcher's Ks or a batter's.
  // "#2" = the second number of an "x/y" stat (attempts); "#outs" turns innings pitched into outs.
  const PROP_STATS = [
    // football
    [/pass(ing)?\s*(\+|and|&)\s*rush(ing)?\s*(yards|yds)/i, [['pyds', 'ruyds']]],
    [/rush(ing)?\s*(\+|and|&)\s*rec(eiving)?\s*(yards|yds)|scrimmage/i, [['yds'], ['ruyds', 'reyds']]],
    [/pass(ing)?\s*(yards|yds)/i, [['pyds']]], [/rush(ing)?\s*(yards|yds)/i, [['ruyds']]], [/rec(eiving)?\s*(yards|yds)/i, [['reyds']]],
    [/pass(ing)?\s*(td|touchdown)/i, [['ptd']]], [/rush(ing)?\s*(td|touchdown)/i, [['rutd']]], [/rec(eiving)?\s*(td|touchdown)/i, [['retd']]],
    [/\b(td|tds|touchdowns?)\b/i, [['td'], ['rutd', 'retd'], ['rutd'], ['retd']]],
    [/interceptions?/i, [['int']]], [/completions?/i, [['c/att']]], [/pass(ing)?\s*att/i, [['c/att#2']]],
    [/receptions|catches/i, [['rec']]], [/rush(ing)?\s*att|carries/i, [['car']]], [/targets/i, [['tgt']]],
    [/longest/i, [['lng']]], [/tackles?\s*(\+|and|&)\s*ast|total tackles/i, [['solo', 'ast']]], [/sacks?/i, [['sack']]],
    [/field goals? made|fg made/i, [['fg%'], ['fg']]], [/extra points?/i, [['xp%']]],
    // basketball
    [/(points|pts)\s*\+\s*(rebounds|reb)\w*\s*\+\s*(assists|ast)|\bpra\b/i, [['pts', 'reb', 'ast']]], [/(points|pts)\s*\+\s*(rebounds|reb)/i, [['pts', 'reb']]],
    [/(points|pts)\s*\+\s*(assists|ast)/i, [['pts', 'ast']]], [/(rebounds|reb)\w*\s*\+\s*(assists|ast)/i, [['reb', 'ast']]], [/(steals|stl)\s*\+\s*(blocks|blk)/i, [['stl', 'blk']]],
    [/threes|three|3-?pointers?|3pm|3pt|3fg/i, [['3fg']]], [/free throws?/i, [['fts']]], [/offensive rebounds?/i, [['oreb']]], [/defensive rebounds?/i, [['dreb']]],
    [/rebounds?/i, [['reb']]], [/steals?/i, [['stl']]], [/blocks?|blocked shots/i, [['blk'], ['blks']]], [/turnovers?/i, [['to']]],
    // hockey and soccer
    [/shots on goal|\bsog\b/i, [['sog'], ['sot']]], [/shots on target/i, [['sot']]], [/saves/i, [['sv/s'], ['save']]], [/goals against/i, [['ga']]],
    [/faceoffs?/i, [['fo']]], [/penalty minutes|\bpim\b/i, [['pim']]], [/giveaways/i, [['gva']]], [/takeaways/i, [['tka']]],
    [/big chances created/i, [['bcc']]], [/big chances missed/i, [['bcm']]], [/chances? created|key passes/i, [['cc'], ['bcc']]], [/\bchances?\b/i, [['chance']]], [/expected goals|\bxg\b/i, [['xG']]],
    [/shots? (attempted|attempts)|total shots|\bshots?\b(?! on)|shot attempts/i, [['chance'], ['sog'], ['shots'], ['sh']]], [/touches in (the )?(opp(osition)? )?box/i, [['toppbox']]], [/touches/i, [['touch']]],
    [/duels? won|\bduels?\b/i, [['duel']]], [/dispossessed/i, [['disp']]], [/minutes|\bmins?\b/i, [['min']]], [/goal ?scorer|to score/i, [['goal'], ['td']]],
    [/passes?\s*(attempted|att)/i, [['pass#2']]], [/passes|completed passes/i, [['pass']]], [/tackles?/i, [['tkl'], ['solo', 'ast']]],
    // baseball
    [/hits\s*\+\s*runs\s*\+\s*rbis?|h\s*\+\s*r\s*\+\s*rbi/i, [['h/ab', 'r', 'rbi']]], [/total bases/i, [['tb']]], [/\brbis?\b|runs batted in/i, [['rbi']]],
    [/home runs?|homers?/i, [['hr']]], [/stolen bases?/i, [['sb']]], [/earned runs/i, [['er']]], [/hits allowed/i, [['h']]],
    [/strikeouts?|\bks?\b/i, [['k'], ['so']]], [/walks/i, [['bb']]], [/pitches|pitch count/i, [['p-st']]], [/outs recorded|pitching outs/i, [['ip#outs']]],
    [/\bhits\b/i, [['h/ab'], ['hits'], ['h']]], [/\bruns\b/i, [['r']]],
    // shared
    [/\bassists?\b/i, [['ast']]], [/\bgoals?\b/i, [['goal']]], [/points?/i, [['pts']]],
    [/personal fouls|\bfouls?\b/i, [['pf'], ['fouls']]], [/plus[\s-]*minus/i, [['+/-']]], [/yellow cards?/i, [['yellow']]], [/red cards?/i, [['red']]],
  ];
  /** Stats that come one at a time (a goal, a shot, a three, a catch) — what's left of them is counted, not smoothed. */
  const COUNT_STAT = /goal|shot|save|assist|\btds?\b|touchdown|three|3-?p|3fg|steal|block|turnover|rebound|reception|catch|card|tackle|\bhits?\b|\bruns?\b|rbi|strikeout|\bks?\b|walk|sack|interception|chance|corner|foul|home run|stolen|offside|faceoff|takeaway|giveaway|penalt/i;
  /** A player's number for a prop market from a box score line (null if this market can't be read from it). */
  function propValue(b, market) {
    if (!b) return null;
    const m = statMap(b.statValues), mk = String(market || '');
    if (/longest|\blng\b/i.test(mk)) { // a line can hold LNG twice (a running back's: rushing, then receiving) — each belongs to the yards column before it
      const want = /rush|carry|carries|\brun\b/i.test(mk) ? 'ru' : /rec|catch/i.test(mk) ? 're' : /pass|complet/i.test(mk) ? 'p' : null, got = {};
      let grp = 'x';
      for (const q of b.statValues || []) { const l = String(q.label || '').toLowerCase(); if (l === 'car' || l === 'ruyds') grp = 'ru'; else if (l === 'rec' || l === 'reyds') grp = 're'; else if (l === 'c/att' || l === 'pyds') grp = 'p'; else if (l === 'lng') { const v = parseStat(q.value); if (v) got[grp] = v[0]; } }
      const v = want ? got[want] : Object.values(got).pop();
      return v == null ? null : v;
    }
    for (const [re, alts] of PROP_STATS) {
      if (!re.test(mk)) continue;
      for (const labels of alts) {
        let sum = 0, ok = true;
        for (const l of labels) {
          const [lab, idx] = l.split('#');
          if (!(lab in m) || m[lab] === '' || m[lab] == null) { ok = false; break; }
          if (idx === 'outs') { const ip = String(m[lab]).split('.'); sum += (+ip[0] || 0) * 3 + (+ip[1] || 0); continue; }
          const v = parseStat(m[lab]);
          if (!v) { ok = false; break; }
          sum += v[idx ? +idx - 1 : 0] || 0;
        }
        if (ok) return sum;
      }
      return null;
    }
    return null;
  }
  // Points per scoring play in the low-scoring sports, so what's left is counted in touchdowns, field goals, goals and runs — not
  // as a smooth bell curve, which would give a touchdown in the last 9 seconds far too good a chance.
  const EVENT_PTS = { nfl: [[7, 0.58], [3, 0.38], [6, 0.02], [2, 0.02]], nhl: [[1, 1]], soccer: [[1, 1]], mlb: [[1, 0.55], [2, 0.25], [3, 0.12], [4, 0.08]] };
  EVENT_PTS.ncaaf = EVENT_PTS.nfl; EVENT_PTS.ncaabb = EVENT_PTS.mlb;
  const TYPICAL_TOTAL = { nba: 228, wnba: 165, ncaam: 145, ncaaw: 135, nfl: 44, ncaaf: 53, nhl: 6, mlb: 8.8, ncaabb: 11, soccer: 2.7 };
  /** Points one side adds from here: scoring plays arriving at random (Poisson), each worth the sport's usual points.
   *  size (optional) = how unsure the rate itself is: the number of plays is then negative-binomial with that size (smaller = less
   *  sure) — "two more goals" is never as certain as a fixed rate makes it look. */
  function sideDist(sport, expPts, size = null) {
    const ev = EVENT_PTS[sport], mean = ev.reduce((x, [pt, w]) => x + pt * w, 0), lam = Math.max(0, expPts) / mean;
    const nb = size > 0 && lam > 0, q = nb ? lam / (size + lam) : 0;
    const out = new Map(); let conv = new Map([[0, 1]]), pn = nb ? Math.pow(size / (size + lam), size) : Math.exp(-lam);
    for (let n = 0; n <= (nb ? 22 : 14); n++) {
      if (n > 0) { const nx = new Map(); for (const [x, px] of conv) for (const [pt, w] of ev) nx.set(x + pt, (nx.get(x + pt) || 0) + px * w); conv = nx; pn *= nb ? ((n - 1 + size) / n) * q : lam / n; }
      for (const [x, px] of conv) out.set(x, (out.get(x) || 0) + pn * px);
    }
    return out;
  }
  /* Soccer: what's still to come is not "the rate the reading assumed × the time left". Later minutes carry more goals; a side in
     front slows down — two up, right down — while the side behind pushes a little; a side a player down scores less. And goals well
     above the chances created (xG) are luck: they never raise the rate — only the chances themselves nudge it, a little. */
  const GOAL_STATE = [[1, 1], [0.9, 1.07], [0.8, 1.03]]; // by lead (level, one up, two or more up): [the side in front, the side behind] — the side in front eases off more than the side behind speeds up
  const stateMult = (mine, theirs) => { const dlt = mine - theirs, st = GOAL_STATE[Math.min(2, Math.abs(dlt))]; return dlt > 0 ? st[0] : dlt < 0 ? st[1] : 1; };
  const RED_CARD = [0.68, 1.22]; // a side a player down scores about a third less; the side with the extra player about a fifth more
  const goalCurve = x => Math.pow(Math.max(0, Math.min(1, x)), 1.15); // share of a match's goals in by x of regulation (about 45% by the half)
  const RATE_K = { soccer: { pre: 10, live: 4 } }; // how unsure the scoring rate itself is, as a negative-binomial size (smaller = less sure)
  const GOAL_CAP = 0.88; // soccer: a pick that still needs a goal to come is never surer than this
  /** Each side's chance-quality "tempo" so far, from the live team box's xG against what was expected by now: bounded (±15%), and
   *  weighted by how much of the match has been played — a few early chances say next to nothing about the next eighty minutes
   *  (after 9 minutes it moves the rate by a few percent at most; by the hour it counts for more). Goals themselves never enter. */
  function xgTempo(xg, expSoFar, minutes) {
    if (!Number.isFinite(xg) || !(expSoFar >= 0)) return 1;
    const w = minutes / (minutes + 90), r = (xg + 0.6) / (expSoFar + 0.6);
    return Math.max(0.85, Math.min(1.15, 1 + w * (r - 1)));
  }
  /** Soccer: goals each side is still expected to add, from what the reading expected after its own moment (baseA / baseH), the
   *  score then (a0-h0, with f0 of the match left) and now (a-h, with fNow left), red cards since, and — for a pre-game reading —
   *  the chances created so far. → { ra, rh, size } */
  function soccerRest(baseA, baseH, a0, h0, a, h, f0, fNow, o = {}) {
    const left = x => 1 - goalCurve(1 - x), tk = left(f0) > 1e-6 ? Math.min(1, left(fNow) / left(f0)) : 0;
    let ra = baseA * tk * (stateMult(a, h) / stateMult(a0, h0)), rh = baseH * tk * (stateMult(h, a) / stateMult(h0, a0));
    const redA = Math.max(0, Math.min(2, (o.redA || 0))), redH = Math.max(0, Math.min(2, (o.redH || 0))); // sendings-off since the reading
    ra *= Math.pow(RED_CARD[0], redA) * Math.pow(RED_CARD[1], redH); rh *= Math.pow(RED_CARD[0], redH) * Math.pow(RED_CARD[1], redA);
    if (o.tempoA) ra *= o.tempoA; if (o.tempoH) rh *= o.tempoH;
    return { ra, rh, size: RATE_K.soccer[f0 >= 0.97 && a + h === 0 ? 'pre' : 'live'] };
  }
  const convDist = (d1, d2, sign) => { const o = new Map(); for (const [x, p1] of d1) for (const [y, p2] of d2) { const z = x + sign * y; o.set(z, (o.get(z) || 0) + p1 * p2); } return o; };
  const probOf = (dist, ok) => { let p = 0, tot = 0; for (const [x, px] of dist) { tot += px; if (ok(x)) p += px; } return tot ? p / tot : 0; };
  /** Share of regulation left, without the floor fracLeft uses — the last seconds matter here. In overtime: what's left of it. */
  /** The share of the game the tracker reads as still to play at the first moment it sees a game live: all of it with a clock;
   *  baseball (no clock, no outs from Real) reads the 1st inning as half played. */
  const startFrac = sport => (REG_PERIODS[sport] && !PERIOD_MIN[sport] && sport !== 'soccer' ? 1 - 0.5 / REG_PERIODS[sport] : 1);
  function fracLeftRaw(game, sport) {
    if (game.fracKnown != null) return game.fracKnown; // the kick-off stand-in used to price a pre-game pick (supportOf)
    const P = REG_PERIODS[sport], pm = PERIOD_MIN[sport], p = +game.period || 1;
    if (sport === 'soccer' || !P || !pm || game.timeRemainingMinutes == null) return fracLeft(game, sport);
    const clk = (+game.timeRemainingMinutes || 0) + (+game.timeRemainingSeconds || 0) / 60, rem = countsUp(sport) ? Math.max(0, (p > P ? OT_MIN[sport] || pm : pm) - clk) : clk;
    if (p > P) return Math.max(0.0005, rem / (P * pm));
    return Math.max(0, 1 - (p - 1 + Math.max(0, Math.min(1, 1 - rem / pm))) / P);
  }
  /** Which side a bit of text is about: whole-word match on a team's name or abbreviation, or a longer name inside it. */
  function sideIn(text, names) {
    const t = ` ${normName(text)} `, flat = lettersOnly(text);
    const hit = n => { const nn = normName(n); return !!nn && (t.includes(` ${nn} `) || (lettersOnly(n).length >= 5 && flat.includes(lettersOnly(n)))); };
    const A = names?.a || [], H = names?.h || [];
    const ha = A.some(hit), hh = H.some(hit);
    if (ha && hh) { // both named: the one named by something that isn't also the other's name ("Los Angeles Lakers" vs a shared "Los Angeles"); both that way = a game-wide market
      const same = (n, other) => other.some(m => normName(m) === normName(n) || (lettersOnly(m).length >= 5 && lettersOnly(n).includes(lettersOnly(m)) && lettersOnly(n) === lettersOnly(m)));
      const ua = A.some(n => hit(n) && !same(n, H)), uh = H.some(n => hit(n) && !same(n, A));
      return ua && !uh ? 'a' : uh && !ua ? 'h' : null;
    }
    return ha ? 'a' : hh ? 'h' : null;
  }
  const tkOf = (names, s2) => (names?.[s2] || [])[0] || (s2 === 'a' ? 'away' : 'home');
  const namesOf = rec => rec?.names || (() => { const l = String(rec?.label || '').split(/ @ | vs /); return l.length === 2 ? { a: [l[0]], h: [l[1]] } : null; })();
  /** The halftime score, from a saved reading made at the half, or one it remembers. */
  const halfOf = r => (r ? r.halfScore || (r.atHalf && Math.abs((+r.frac || 1) - 0.5) < 0.08 && r.live ? [+r.live.away || 0, +r.live.home || 0] : null) : null);
  const gameHalfScore = () => { for (const h of inGameRecs(cur.preds).reverse()) for (const r of [h, ...(h.earlier || [])]) { const x = halfOf(r); if (x) return x; } return null; };
  // "blocked shots" has to be asked before "shots" (it used to be read off the shots-on-goal column). Football touchdowns are not a
  // team-box column at all — Real's team "td" is DEFENSIVE touchdowns only — so they are counted from the players' lines (footballTds, TD_ALTS).
  const TEAM_STATS = [
    [/corners?/i, [['cor'], ['corners']]], [/cards?|bookings?/i, [['yellow', 'red']]], [/shots on (target|goal)|\bsog\b|\bsot\b/i, [['sot'], ['sog']]], [/blocked shots/i, [['blks']]], [/\bshots\b/i, [['chance'], ['sog']]],
    [/\bhits\b/i, [['hits'], ['h/ab']]], [/penalty minutes|\bpim\b/i, [['pim']]], [/\bpenalties\b/i, [['pty']]], [/strikeouts?/i, [['k'], ['so']]], [/\bwalks?\b|bases on balls/i, [['bb']]], [/home runs?|\bhomers?\b/i, [['hr']]], [/stolen bases?/i, [['sb']]],
    [/free throws?/i, [['fts']]], [/tackles?/i, [['tkl']]], [/sacks?/i, [['sack']]], [/touchdowns?|\btds?\b/i, [['td']]], [/first downs?/i, [['fd']]],
    [/rushing yards/i, [['ruyds']]], [/passing yards/i, [['pyds']]], [/total yards|\byards\b/i, [['yds']]], [/turnovers?|giveaways/i, [['to'], ['gva']]],
    [/interceptions?/i, [['int']]], [/threes|3-?pointers?|3pm|3pt/i, [['3fg']]], [/rebounds?/i, [['reb']]], [/\bassists?\b/i, [['ast']]], [/steals?/i, [['stl']]],
    [/\bblocks\b/i, [['blk']]], [/fouls?/i, [['pf'], ['fouls']]],
  ];
  const TD_ALTS = TEAM_STATS.find(([re]) => re.test('touchdowns'))[1]; // the entry footballTds stands in for
  // both teams together, per game — used for what's left when a pick has no projection of its own
  const TEAM_TYPICAL = { soccer: { cor: 10, 'yellow+red': 4.2, sot: 8.5, chance: 24 }, nhl: { sog: 58, hits: 44, pim: 14, blks: 28, gva: 18 }, nfl: { sack: 4.8, td: 4.8, fd: 39, ruyds: 230, pyds: 440, yds: 670, to: 2.6, int: 1.5 },
    ncaaf: { sack: 4.5, td: 6.4, fd: 42, ruyds: 330, pyds: 470, yds: 800, to: 3, int: 1.6 }, nba: { '3fg': 27, reb: 88, ast: 52, to: 27, stl: 15, blk: 10, pf: 38 }, wnba: { '3fg': 16, reb: 70, ast: 40, to: 26, stl: 15, blk: 8, pf: 36 },
    ncaam: { '3fg': 15, reb: 66, ast: 26, to: 23, stl: 12, blk: 6, pf: 34 }, ncaaw: { '3fg': 12, reb: 72, ast: 28, to: 31, stl: 16, blk: 7, pf: 34 } };
  const teamStatAlts = text => { for (const [re, alts] of TEAM_STATS) if (re.test(text)) return alts; return null; };
  /** A market about a team stat (corners, cards, shots on goal…) rather than the score — "Shots on Goal" is shots, not goals. */
  const isTeamStatMarket = mk => !!teamStatAlts(mk) && !/\b(goals?|points?|runs?|score)\b/i.test(String(mk).replace(/corners?|cards?|shots? on (goal|target)|goal ?kicks?|\b(sog|sot)\b|points? off|paint points|fast[- ]?break points|second[- ]chance points|home runs?/gi, ''));
  /** A team-stat pick (corners, cards, shots, hits, sacks…) as counted events still to come: { m: expected more, base: already there,
   *  L: the line, over } from its own projection — or null when it isn't one, or can't be read. */
  const poisCdf = (m, x) => { if (x < 0) return 0; if (m > 400) return phi((x + 0.5 - m) / Math.sqrt(m)); let term = Math.exp(-m), sum = term; for (let i = 1; i <= x; i++) { term *= m / i; sum += term; } return Math.min(1, sum); }; // (past a few hundred: the normal it tends to — exp(-m) would underflow)
  /** lump: a number that comes in lumps of that size, counted as lumps (hockey's penalty minutes: a minor is 2 — "3 more minutes" is two
   *  more penalties, not three of something; 1.22.1, after a COL Penalty Minutes Over 8.5 the tracker priced at 88% where two more minors in
   *  40 minutes are ~71%). */
  const poisChance = (m, base, L, over, lump = 1) => { const q = lump > 1 ? lump : 1; m /= q; base /= q; L /= q; return over ? 1 - poisCdf(m, Math.floor(L - base)) : poisCdf(m, Math.ceil(L - base) - 1); };
  /** Team numbers that come in lumps (yards), not one at a time. */
  const yardsStat = alts => !!alts && alts.some(l => l.some(x => /yds$/.test(x)));
  /** Team numbers counted in fixed lumps: penalty minutes, 2 at a time (a minor). */
  const lumpOf = alts => (alts && alts.some(l => l.some(x => x === 'pim')) ? 2 : 1);
  function teamStatModel(t, pick) {
    const mk = String(t.market || ''), pk = String(pick || '');
    if (!countsOf(t) || yardsStat(countsOf(t)) || /\b(2nd|second|3rd|third|4th|fourth)\b|\bq[2-4]\b|\bp[23]\b/i.test(`${mk} ${pk}`)) return null; // a later part of the game: what's on the board isn't its start
    const over = /\bover\b|^o\s?\d/i.test(pk), under = /\bunder\b|^u\s?\d/i.test(pk), L = pickLine(pk), pj = +t.projection;
    if ((!over && !under) || !Number.isFinite(L) || !(pj > 0)) return null;
    const restOf = /rest[\s-]+of[\s-]+(the[\s-]+)?(game|match)|remaining|from[\s-]+now/i.test(`${mk} ${pk}`), a0 = Number.isFinite(+t.at0) ? +t.at0 : 0;
    const [m, base] = restOf ? [pj, 0] : pj > a0 ? [pj - a0, a0] : [pj, a0]; // a projection at or under what's already there is a rest-of-game number
    return m > 400 ? null : { m: Math.max(0.05, m), base, L, over, lump: lumpOf(countsOf(t)) };
  }
  /** The chance a team-stat pick wins if its own projection is right (0–1), or null. */
  const teamStatChance = (t, pick) => { const x = teamStatModel(t, pick); return x ? poisChance(x.m, x.base, x.L, x.over, x.lump) : null; };
  /** Team-stat picks (corners, cards, shots, hits, sacks…) priced from their own projection, counted one at a time: a confidence far above
   *  what the projection supports comes down to it, and a coin flip gets a safer line worked out from the projection (as totals do). */
  function checkTeamStats(pred, T) {
    const target = Math.max(0.75, Math.min(0.93, (T + 5) / 100));
    for (const t of pred?.team_picks || []) {
      const x = teamStatModel(t, t.pick);
      if (!x) continue;
      const { m, base, L, over, lump } = x, pc = poisChance(m, base, L, over, lump);
      if (+t.confidence > pc * 100 + 20) { t.against_own = Math.round(+t.confidence); t.confidence = Math.max(3, Math.round(pc * 100)); }
      if (t.alt_pick && +t.alt_confidence > 0) { const aL = pickLine(t.alt_pick), aOver = /\bover\b/i.test(t.alt_pick) || (!/\bunder\b/i.test(t.alt_pick) && over); if (Number.isFinite(aL)) { const pa = poisChance(m, base, aL, aOver, lump); if (+t.alt_confidence > pa * 100 + 20) { t.alt_against_own = Math.round(+t.alt_confidence); t.alt_confidence = Math.max(3, Math.round(pa * 100)); } } }
      if (+t.confidence >= T || (t.alt_pick && +t.alt_confidence >= T)) continue;
      for (let j = 0; j < 80; j++) { // the nearest half-point line that clears the bar by a few points
        const Lj = over ? L - 1 - j : L + 1 + j;
        if (over && Lj < 0) break;
        const c = poisChance(m, base, Lj, over, lump);
        if (c >= target) { if (c < 0.97) Object.assign(t, { alt_pick: `${over ? 'Over' : 'Under'} ${Lj}`, alt_confidence: Math.round(c * 100), alt_auto: true }); break; }
      }
    }
  }
  /** The team-box labels a team pick counts (corners, touchdowns…), or null when it's about the score. */
  const countsOf = t => { const c = String(t?.counts || '').toLowerCase().trim(); if (c === 'score') return null; if (c && c !== 'other' && COUNTS.includes(c)) return teamStatAlts(c); return isTeamStatMarket(t?.market || '') ? teamStatAlts(t.market) : null; };
  /** Which side a team pick is about from Claude's own "team" ('a'/'h'), null for both teams, undefined when it didn't say (read the wording). */
  const teamOf = (t, names) => { const x = String(t?.team || '').trim(); if (!x) return undefined; if (/^(game|both|match|total|all|none|-)$/i.test(x)) return null; return sideIn(x, names) || undefined; };
  /** A team stat from the live team box (teamId null = both teams added together). */
  function teamStatValue(tb, teamId, alts) {
    const rows = (tb || []).filter(r => teamId == null || r.teamId === teamId);
    if (!rows.length || !alts) return null;
    for (const labels of alts) {
      let sum = 0, ok = true;
      for (const r of rows) { const m = statMap(r.statValues); for (const l of labels) { if (!(l in m)) { ok = false; break; } const v = parseStat(m[l]); sum += v ? v[0] : 0; } if (!ok) break; }
      if (ok) return sum;
    }
    return null;
  }
  /** Football: Real's team box "td" is the defence's touchdowns only (it's labelled "Defensive TDs"). What a team scored is on its
   *  players' lines — runners and receivers carry td (with rutd / retd), quarterbacks only rutd — plus the defence's. null without them. */
  function footballTds(pb, tb, teamId) {
    let n = 0, seen = false;
    for (const b of pb || []) {
      if (teamId != null && b.teamId !== teamId) continue;
      const m = statMap(b.statValues);
      if (!('rutd' in m) && !('retd' in m)) continue; // defenders, kickers, punters: the defence's touchdowns come from the team box
      seen = true;
      const num = l => (parseStat(m[l]) || [0])[0] || 0;
      n += Math.max(num('rutd') + num('retd'), 'td' in m ? num('td') : 0);
    }
    return seen ? n + (teamStatValue(tb, teamId, TD_ALTS) || 0) : null;
  }
  /** A team number for a pick or a projection: Real's team box — except football touchdowns, which come from the players' lines. */
  const teamCount = (tb, pb, teamId, alts) => (alts === TD_ALTS ? footballTds(pb, tb, teamId) : teamStatValue(tb, teamId, alts));
  /** Which part of the game a market covers: null = the whole game; false = a part the tracker can't follow (innings, races…);
   *  else { s0, s1 } as shares of regulation, plus the score it started from when that's known up front. */
  function gameWindow(both, sport, rec, f0) {
    if (/rest[\s-]+of[\s-]+(the[\s-]+)?(game|match)|remaining|from[\s-]+now/.test(both)) return { s0: 1 - f0, s1: 1, start: [+rec.live?.away || 0, +rec.live?.home || 0], what: 'rest of the game' };
    const ord = { '1st': 1, first: 1, '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4 };
    let m = /\b(1st|first|2nd|second)[\s-]+half\b|\b([12])h\b|\bh([12])\b/.exec(both);
    if (m) { const n = m[1] ? ord[m[1]] : +(m[2] || m[3]); return { s0: (n - 1) / 2, s1: n / 2, what: n === 1 ? '1st half' : '2nd half' }; }
    m = /\b(1st|first|2nd|second|3rd|third|4th|fourth)[\s-]+(quarter|period)\b|\bq([1-4])\b|\b([1-4])q\b|\bp([1-3])\b/.exec(both);
    if (m) { const n = m[1] ? ord[m[1]] : +(m[3] || m[4] || m[5]), parts = sport === 'nhl' ? 3 : 4; if ((REG_PERIODS[sport] || 0) === 2 && parts === 4) return false; return { s0: (n - 1) / parts, s1: n / parts, what: `${['', '1st', '2nd', '3rd', '4th'][n]} ${parts === 3 ? 'period' : 'quarter'}` }; }
    if ((REG_PERIODS[sport] || 0) === 9) { // baseball: the first five (three, seven) innings, or one inning
      const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
      m = /\b(?:first|1st)\s+(\d|three|five|seven)\s+innings?\b|\bf([357])\b/.exec(both);
      if (m) { const n = m[2] ? +m[2] : NUM[m[1]] || +m[1]; if (n >= 1 && n <= 8) return { s0: 0, s1: n / 9, what: `first ${n} innings` }; }
      m = /\b(1st|first|2nd|second|3rd|third|4th|fourth|[5-9]th)\s+inning\b/.exec(both);
      if (m) { const n = ord[m[1]] || +m[1][0]; return { s0: (n - 1) / 9, s1: n / 9, what: `${['', '1st', '2nd', '3rd'][n] || n + 'th'} inning` }; }
      if (/\b[ny]rfi\b/.test(both)) return { s0: 0, s1: 1 / 9, what: '1st inning' };
    }
    if (/inning|race to|first to|next (goal|score|team|touchdown)|first (score|goal|touchdown|basket)|overtime|\bot\b/.test(both.replace(/\(?\b(incl\.?|including|inc\.?|with|w\/)\s*(ot|overtime|extra time)\b\)?/g, ''))) return false;
    return null;
  }
  /** The score after a share x of regulation (0, the half, or a quarter/period break): the halftime score, or Real's period scores. */
  function scoreAt(x, sport, rec) {
    if (x <= 1e-6) return [0, 0];
    if (Math.abs(x - 0.5) < 1e-6) { const hs = halfOf(rec) || gameHalfScore(); if (hs) return hs.map(Number); }
    const P = REG_PERIODS[sport] || 0, n = Math.round(x * P), bb = P === 9, per = (cur.livePeriods || []).filter(q => !/^[a-z]$/i.test(String(q.label ?? '').trim()) && (bb ? q.awayTeamScore != null || q.homeTeamScore != null : q.awayTeamScore != null && q.homeTeamScore != null)).map(q => (bb ? { ...q, awayTeamScore: q.awayTeamScore ?? 0, homeTeamScore: q.homeTeamScore ?? 0 } : q)); // (baseball: "H" / "E" are hits and errors; a half not played is 0)
    if (n >= 1 && Math.abs(n / P - x) < 1e-6 && per.length >= n) return [per.slice(0, n).reduce((t, q) => t + (+q.awayTeamScore || 0), 0), per.slice(0, n).reduce((t, q) => t + (+q.homeTeamScore || 0), 0)];
    return null;
  }
  /** Where one shown pick stands now: { p: chance it still wins (0–1), txt, done: 'won' | 'lost' | undefined }. rec = the saved prediction it came from. */
  function trackPick(t, isProp, rec, game, box) {
    const r = trackPick0(t, isProp, rec, game, box, false);
    if (!r || r.done || rec?.sport !== 'soccer' || !(r.p > GOAL_CAP)) return r;
    if (needsGoal(t, isProp, rec, game, box)) { r.p = GOAL_CAP; r.capped = true; }
    return r;
  }
  /** Soccer: does this pick lose unless another goal comes? (An Over still short of its line, both teams to score with one side on 0,
   *  a side that isn't ahead to win, a player to score…) Such a pick is capped — one goal is never a sure thing. */
  const GOAL_PROP = /\bgoals?\b|goal ?scorer|to score|\bassists?\b|goal contributions?/i;
  function needsGoal(t, isProp, rec, game, box) {
    if (isProp) { const txt = t.promoted ? String(t.alt_line || '') : '', over = /under/i.test(txt) ? false : /over|\+/i.test(txt) ? true : t.pick !== 'under'; return over && GOAL_PROP.test(String(t.market || '')) && !/shots? on|kicks?|line/i.test(String(t.market || '')); }
    try { const z = trackPick0(t, false, rec, game, box, true); return !!z && !z.done && z.p < 0.01; } catch { return false; }
  }
  /** A player who can add nothing more tonight: substituted off or sent off (soccer, from the live team box's substitution minutes
   *  and his own cards), fouled out (basketball: 6 personal fouls in the NBA / WNBA, 5 in college). Null while he is still in it. */
  const FOUL_LIMIT = { nba: 6, wnba: 6, ncaam: 5, ncaaw: 5 };
  function goneFor(bx, sport, teamBox) {
    if (!bx) return null;
    const m = statMap(bx.statValues || []), pid = bx.playerId || bx.player?.id, num = v => { const x = parseStat(v); return x ? x[0] : 0; };
    if (sport === 'soccer') {
      if (num(m.red) >= 1) return 'sent off';
      for (const tb of teamBox || []) { const off = tb?.subMinutes?.[pid]?.subOffMinute; if (off != null && off !== '') return `subbed off ${String(off).replace(/\s/g, '')}`; }
    }
    if (FOUL_LIMIT[sport] && num(m.pf) >= FOUL_LIMIT[sport]) return 'fouled out';
    return null;
  }
  /** The sport's word for play after regulation: extra innings, extra time, a shoot-out, overtime. */
  const extraWord = (sport, game) => (REG_PERIODS[sport] === 9 ? 'extra innings' : sport === 'soccer' ? 'extra time' : sport === 'nhl' && +game?.period >= 5 ? 'a shoot-out' : 'overtime');
  /** A finished game whose picks can be settled (not one that was called off). */
  const playedOut = g => isEnded(g) && !/cancel|postpon|abandon|suspend|forfeit/i.test(g?.status || '');
  /** Where the clock stands at the end of a game: 'final' (Real says it's over); with regulation's (or an overtime's) clock run out
   *  and Real saying the period has ended ("End 2nd"): 'regulation' when there's a winner, 'level' when an overtime is next; 'zero'
   *  for a 0:00 Real hasn't called the end of (a free throw at the buzzer, football's untimed down) — a second is left; null while
   *  time is left. Real keeps a game "in progress" with periodName "End 2nd" for a minute or so before it says final. */
  function endState(game, sport) {
    if (!game) return null;
    if (playedOut(game)) return 'final';
    const P = REG_PERIODS[sport], pm = PERIOD_MIN[sport];
    if (!isLive(game) || sport === 'soccer' || !P || !pm || game.timeRemainingMinutes == null || +game.period < P) return null;
    const clk = (+game.timeRemainingMinutes || 0) * 60 + (+game.timeRemainingSeconds || 0);
    if (countsUp(sport) ? clk < (+game.period > P ? OT_MIN[sport] || pm : pm) * 60 : clk > 0) return null;
    if (!/^end\b/i.test(String(game.periodName || ''))) return 'zero';
    return (+game.awayTeamScore || 0) === (+game.homeTeamScore || 0) ? 'level' : 'regulation';
  }
  function trackPick0(t, isProp, rec, game, box, noMore) {
    const sport = rec?.sport, pp = rec?.pred?.projected_points, end = endState(game, sport);
    if (!rec || !pp || !game || !(isLive(game) || end === 'final') || !sport || INDIVIDUAL.has(sport)) return null;
    const regMin = (REG_PERIODS[sport] || 0) * (PERIOD_MIN[sport] || 0) || null, P0 = REG_PERIODS[sport] || 0, inOT = !!P0 && +game.period > P0;
    const et = sport === 'soccer' && +game.period > 2, reg90 = et ? scoreAt(1, sport, rec) : null; // soccer extra time: its markets settle on the 90 minutes
    if (et && (!reg90 || isProp || countsOf(t))) return null; // no period rows to tell the 90 minutes by, or a box number with extra time in it: left to the review
    const settled = end === 'final' || end === 'regulation' || et; // every pick settles on these numbers
    const f0 = Math.max(0.0005, Math.min(1, +(rec.fracRaw ?? rec.frac) || 1)), otNext = end === 'level', otNow = inOT && !settled;
    // the stretch a pick's own view covers, for how much of it is left (share): a pre-game reading's starts where the tracker first sees
    // the game — baseball's 1st inning reads as half played (Real gives no outs), so the first pitch is that reading's own moment
    const fS = rec.live ? f0 : Math.min(f0, startFrac(sport));
    // overtime (or level at "End", overtime next) is time a regulation reading never planned for: its own view adds nothing there — the
    // plain price, as the tracker's rate is plain. A reading made in this same overtime keeps its view of it.
    const viewOver = (otNow || otNext) && +rec.live?.pnum !== +game.period + (otNext ? 1 : 0); // (a reading made for this overtime — in it, or level just before it — keeps its view of it)
    if (end === 'zero' && !inOT) return null; // 0:00 Real hasn't called the end of: a free throw or the try after a touchdown may still come — no line for those seconds, as before
    const fNow = settled ? 0 : otNext ? (OT_MIN[sport] || PERIOD_MIN[sport] || 0) / Math.max(1, regMin || 1) : end === 'zero' ? 1 / (60 * Math.max(1, regMin || 1)) : fracLeftRaw(game, sport);
    if (!settled && (!(fNow > 0) || (fNow > f0 + 0.02 && !otNow && !otNext))) return null; // (an overtime is more time than a late reading planned for)
    const k = Math.min(1, fNow / f0), a = reg90 ? +reg90[0] : +game.awayTeamScore || 0, h = reg90 ? +reg90[1] : +game.homeTeamScore || 0, a0 = +rec.live?.away || 0, h0 = +rec.live?.home || 0;
    const late = f0 < 0.1, moved = a !== a0 || h !== h0;
    let ra, rh;
    if ((late && moved) || otNext || otNow) { ra = rh = ((TYPICAL_TOTAL[sport] || 0) * fNow) / 2; } // the reading's end-game script has played out, or an overtime it never planned for: a plain scoring rate
    else {
      ra = Math.max(0, +pp.away - a0) * k; rh = Math.max(0, +pp.home - h0) * k;
      if (late) { ra = Math.min(ra, Math.max(0, +pp.away - a)); rh = Math.min(rh, Math.max(0, +pp.home - h)); } // late on, a score the reading expected doesn't come twice
      else { // a projected final at or below what a side already had when the reading was made would mean "nothing more to come" — never true with real time left: half the usual rate is assumed instead
        const usual = ((TYPICAL_TOTAL[sport] || 0) * fNow) / 2;
        if (a0 > 0 && +pp.away <= a0) ra = Math.max(ra, 0.5 * usual);
        if (h0 > 0 && +pp.home <= h0) rh = Math.max(rh, 0.5 * usual);
      }
    }
    let size = null;
    if (sport === 'soccer' && !(late && moved)) { // game state, the shape of a match, red cards and (for a pre-game reading) the chances created so far
      const tb = cur.liveTeamBox, xg = id => teamStatValue(tb, id, [['xG']]), red = id => teamStatValue(tb, id, [['red']]) || 0, r0 = rec.reds || [0, 0], e0 = 1 - fNow;
      const pre = f0 >= 0.97 && tb && game.awayTeamId != null, xa = pre ? xg(game.awayTeamId) : null, xh = pre ? xg(game.homeTeamId) : null;
      const lucky = xa != null && xh != null && a + h - xa - xh >= 1, tmp = (v, exp) => { const m = xgTempo(v, exp * goalCurve(e0), e0 * 90); return lucky ? Math.min(1, m) : m; }; // goals well ahead of the chances: the chances may lower the rate, never raise it
      // (a projected final at or below what a side already had when the reading was made would mean "nothing more to come": half the usual rate is assumed instead)
      const usual0 = ((TYPICAL_TOTAL.soccer / 2) * (1 - goalCurve(1 - f0))) / 2, base = (proj, had) => (had > 0 && proj <= had ? usual0 : Math.max(0, proj - had));
      const x = soccerRest(base(+pp.away, a0), base(+pp.home, h0), a0, h0, a, h, f0, fNow, {
        redA: tb ? red(game.awayTeamId) - (+r0[0] || 0) : 0, redH: tb ? red(game.homeTeamId) - (+r0[1] || 0) : 0,
        tempoA: pre ? tmp(xa, +pp.away) : 1, tempoH: pre ? tmp(xh, +pp.home) : 1 });
      ra = x.ra; rh = x.rh; size = x.size;
    }
    if (noMore) { ra = 0; rh = 0; size = null; } // "if nothing more is scored" — used to tell which picks still need a goal
    if (!Number.isFinite(ra) || !Number.isFinite(rh)) return null;
    const szA = size && ra + rh > 0 ? (size * ra) / (ra + rh) : null, szH = size && ra + rh > 0 ? (size * rh) / (ra + rh) : null; // per side, so the two together carry exactly `size`
    const secs = regMin ? Math.round(fNow * regMin * 60) : null;
    const left = secs == null ? (/^(mlb|ncaabb)$/.test(rec?.sport || '') ? `~${Math.max(0.5, Math.round(fNow * 9 * 2) / 2)} innings left` : `${Math.round(fNow * 100)}% of the game left`) : secs < 300 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} left` : `~${Math.round(secs / 60)} min left`;
    const kS = Math.min(1, fNow / fS);
    let share = kS; // how much of the pick's own stretch of the game is still to play, against when it was made — set per market below
    const res = (p, txt, nums = null) => ({ p: Math.max(0, Math.min(1, p)), txt, share: viewOver ? 0 : share, ...(nums ? { nums } : {}) }); // nums: the live line's numbers (1.23 — see liveNumsHtml)
    const sdAt = which => { const s5 = learnedSd(sport, which, 0.5); return s5 ? (s5 / Math.SQRT1_2) * Math.sqrt(Math.max(0.0008, fNow)) : null; };
    const disc = !!EVENT_PTS[sport];
    let DA = null, DH = null;
    const da = () => (DA ||= sideDist(sport, ra, szA)), dh = () => (DH ||= sideDist(sport, rh, szH));
    if (isProp) {
      const bx = findBox(box, t.player), restOf = /rest[\s-]+of[\s-]+(the[\s-]+)?(game|match)|remaining|from[\s-]+now/i.test(t.market);
      let cur0 = propValue(bx, t.market);
      if (cur0 == null && (!bx || !(bx.statValues || []).length) && (box || []).length >= 4 && PROP_STATS.some(([re]) => re.test(String(t.market || '')))) cur0 = 0; // not in the box yet (or an empty line) — he hasn't come on
      if (cur0 == null && (game.kickoff || game.fracKnown === 1) && PROP_STATS.some(([re]) => re.test(String(t.market || '')))) cur0 = 0; // a pre-game reading's moment
      if (cur0 == null) return null;
      if (restOf) cur0 = Math.max(0, cur0 - (Number.isFinite(+t.at0) ? +t.at0 : 0)); // only what's happened since the reading counts
      const shown = t.promoted ? String(t.alt_line || '') : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`;
      const over = /under/i.test(shown) ? false : /over/i.test(shown) ? true : t.pick !== 'under', L = lineIn(shown);
      if (!Number.isFinite(L)) return null;
      const upDown = /plus[\s-]*minus|\+\/-/i.test(String(t.market || '')); // goes down as well as up: never decided before the end
      if (cur0 > L && !upDown) return { p: over ? 1 : 0, txt: L !== numIn(shown) ? `has ${cur0}, reached ${L + 0.5}+` : `has ${cur0}, past ${L}`, done: over ? 'won' : 'lost' };
      if (settled) {
        if (bx?.didNotPlay || bx?.played === false || (end === 'final' && (!bx || !(bx.statValues || []).length))) return { p: 0.5, txt: 'did not play', done: 'void' };
        const won = over ? cur0 > L : cur0 < L;
        return { p: cur0 === L ? 0.5 : won ? 1 : 0, txt: `finished with ${cur0}${cur0 === L ? ', on the line' : ''}`, done: cur0 === L ? 'push' : won ? 'won' : 'lost' };
      }
      if (/longest|\blng\b/i.test(String(t.market || '')) && !restOf) { // a longest catch / rush: only his best one counts, nothing adds up — the chance it comes shrinks with the time left
        const c = Math.min(0.99, Math.max(0.01, shownConf(t) / 100)), p = over ? 1 - Math.pow(1 - c, k) : Math.pow(c, k);
        return res(p, over ? `longest so far ${cur0}, needs one past ${L} with ${left}` : `longest so far ${cur0}, none may pass ${L} with ${left}`);
      }
      const proj = +t.projection, c0 = restOf ? 0 : Number.isFinite(+t.at0) ? +t.at0 : f0 < 0.97 ? proj * (1 - f0) : 0;
      const isCount = COUNT_STAT.test(String(t.market || ''));
      // yards, points…: what's left of his projection (never quite nothing — a projection that includes what he already has can undershoot)
      let restExp = isCount ? Math.max(0, proj - c0) * k : Math.max(Math.max(0, proj - c0) * k, Number.isFinite(proj) && proj > Math.max(0, c0) ? 0.5 * (proj - Math.max(0, c0 * (1 - f0))) * fNow : 0);
      if (isCount && !restOf && (Number.isFinite(+t.at0) || f0 >= 0.97)) { // goals, assists, shots, threes…: how many more to expect comes from Claude's own confidence when the reading was made
        // (its projection is a single "most likely" number — "0 threes", or "1.1 goals" for a man who already has one — while the confidence prices the line)
        const c = shownConf(t) / 100, base = Number.isFinite(+t.at0) ? +t.at0 : 0, need = over ? Math.floor(L - base) + 1 : Math.ceil(L - base) - 1;
        if (c > 0.05 && c < 0.97 && need >= 0) {
          const cdf = (m, x) => { if (x < 0) return 0; let term = Math.exp(-m), sum = term; for (let i = 1; i <= x; i++) { term *= m / i; sum += term; } return Math.min(1, sum); };
          const pOf = m => (over ? 1 - cdf(m, need - 1) : cdf(m, need));
          let lo = 0, hi = 30; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if ((pOf(mid) < c) === over) lo = mid; else hi = mid; }
          restExp = ((lo + hi) / 2) * k;
        }
      }
      const hurt = findBox(cur.liveInjuries, t.player), hurtF = !hurt ? 1 : /returned|back/i.test(hurt.status || '') ? 1 : /question|doubt|probable/i.test(hurt.status || '') ? 0.5 : 0;
      if (hurtF < 1) restExp *= hurtF;
      const gone = upDown ? null : goneFor(bx, sport, cur.liveTeamBox); // off the pitch or fouled out: what he has is what he ends with
      if (gone) restExp = 0;
      const hurtTxt = gone ? ` · ${gone}` : hurt && hurtF < 1 ? ` · ${hurt.boxScoreLabel || hurt.status}` : '';
      const exp = cur0 + restExp;
      let p;
      if (isCount && restExp <= 25) { // counted one at a time: what's left is Poisson
        const cdf = m => { if (m < 0) return 0; let term = Math.exp(-restExp), sum = term; for (let i = 1; i <= m; i++) { term *= restExp / i; sum += term; } return Math.min(1, sum); };
        p = over ? 1 - cdf(Math.floor(L - cur0)) : cdf(Math.ceil(L - cur0) - 1);
      } else {
        const rangeSd = (+t.range_high - +t.range_low) / 2.563, sd = Math.max(0.3, (rangeSd > 0 ? rangeSd : Math.max(1, proj * 0.35)) * Math.sqrt(k));
        p = over ? phi((exp - L) / sd) : phi((L - exp) / sd);
      }
      if (gone) p = over ? 0.02 : 0.98; // (he hasn't passed the line, or this would have been settled above)
      if (gone || hurtF === 0) share = 0; // he can add nothing more: the arithmetic is the whole story now
      if (upDown) { const sd0 = (+t.range_high - +t.range_low) / 2.563, sd = Math.max(1, (sd0 > 0 ? sd0 : 8) * Math.sqrt(fNow)), pu = phi((cur0 - L) / sd); return res(over ? pu : 1 - pu, `at ${cur0 > 0 ? '+' : ''}${cur0} now, the line is ${L}, with ${left}` + hurtTxt); } // no drift assumed: from here it's as likely to rise as to fall
      return res(p, (over ? `has ${cur0}, needs ${Math.floor(L - cur0) + 1} more with ${left} (expected ~${(exp - cur0).toFixed(1)} more)` : `has ${cur0}, must stay under ${L} with ${left} (expected ~${exp.toFixed(1)})`) + hurtTxt,
        { kind: 'count', have: cur0, more: Math.max(0, exp - cur0), secs, leftTxt: left, ticks: secs != null && !gone, haveTxt: `has ${cur0}`, needTxt: over ? `needs ${Math.floor(L - cur0) + 1} more` : `must stay under ${L}`, note: hurtTxt.replace(/^\s*·\s*/, '') }); // (note: subbed off / sent off / fouled out / hurt — said on the line)
    }
    const shown = String((t.promoted ? t.alt_pick : t.pick) || '').replace(/\((?:live|own line|alt|safer)[^)]*\)/gi, '').trim(), mk = String(t.market || ''), both = `${mk} ${shown}`.toLowerCase();
    const names = namesOf(rec), side = txt => sideIn(txt, names);
    if (/overtime|\bot\b|extra (time|innings)/.test(both) && /^(yes|no)\b/i.test(shown) && !/(1st|2nd|3rd|first|second|third)\s*(half|period|quarter)/.test(both)) { // "Game goes to OT": regulation ends level
      const yes = /^yes/i.test(shown), P = REG_PERIODS[sport] || 0;
      if (P && +game.period > P) return { p: yes ? 1 : 0, txt: `in ${extraWord(sport, game)}`, done: yes ? 'won' : 'lost' };
      if (settled) return { p: yes ? 0 : 1, txt: `no ${extraWord(sport, game)}`, done: yes ? 'lost' : 'won' };
      if (otNext) return { p: yes ? 1 : 0, txt: 'level at the end of regulation — overtime next', done: yes ? 'won' : 'lost' };
      const m0 = a - h;
      let pTie;
      if (disc) pTie = probOf(convDist(da(), dh(), -1), z => m0 + z === 0);
      else { const sdM = sdAt('mar'); if (!sdM) return null; const mu = m0 + ra - rh, w = /nfl|ncaaf/.test(sport) ? 1.6 : 0.5; pTie = phi((w - mu) / sdM) - phi((-w - mu) / sdM); }
      return res(yes ? pTie : 1 - pTie, `${m0 === 0 ? 'level' : `${Math.abs(m0)} apart`} with ${left}`);
    }
    const win = gameWindow(both, sport, rec, f0);
    if (win === false) return null;
    const regOnly = /3-?way|1x2|regulation|60[- ]?min/.test(both) || (!!win && win.what !== 'rest of the game' && !/^(nba|wnba|ncaam|ncaaw|nfl|ncaaf)$/.test(sport)); // overtime isn't part of it
    const e = 1 - fNow, s0 = win ? win.s0 : 0, s1 = win ? win.s1 : 1, toEnd = s1 >= 1 - 1e-6, before = win?.what !== 'rest of the game' && e < s0 - 1e-6 && !settled;
    const ended = ((s1 < 1 || settled) && e >= s1 - 1e-6) || (toEnd && regOnly && (otNow || otNext));
    const st0 = before ? [0, 0] : win?.start || scoreAt(s0, sport, rec);
    if (!st0) return null;
    const fin = !ended ? null : toEnd && !(regOnly && inOT) ? [a, h] : scoreAt(s1, sport, rec) || (toEnd && regOnly && sport === 'nhl' && otNow && !win ? [a, h] : null); // (in sudden death the score IS regulation's until a goal ends it)
    if (ended && !fin) return null;
    const wa = before ? 0 : (ended ? fin[0] : a) - st0[0], wh = before ? 0 : (ended ? fin[1] : h) - st0[1]; // the window's score so far
    const curve = sport === 'soccer' ? goalCurve : x => x; // soccer: more of a match's goals come late, so a second-half window holds more than half of what's left
    const wShare = ended ? 0 : Math.max(0, curve(s1) - curve(Math.max(e, s0))) / Math.max(1e-6, 1 - curve(e)), wra = ra * wShare, wrh = rh * wShare; // what's still to come inside it
    const wSecs = regMin ? Math.round(Math.max(0, s1 - Math.max(e, s0)) * regMin * 60) : null;
    share = before ? 1 : win?.what === 'rest of the game' ? kS : Math.min(1, Math.max(0, s1 - Math.max(e, s0)) / Math.max(1e-6, s1 - Math.max(1 - fS, s0))); // a window not started yet keeps all of it
    const wLeft = !win ? left : before ? `the ${win.what} still to start` : wSecs == null ? `part of the ${win.what} left` : wSecs < 300 ? `${Math.floor(wSecs / 60)}:${String(wSecs % 60).padStart(2, '0')} of the ${win.what} left` : `~${Math.round(wSecs / 60)} min of the ${win.what} left`;
    const tag = win && win.what !== 'rest of the game' ? `${win.what}: ` : win ? 'since the reading: ' : '';
    let WA = null, WH = null;
    const wda = () => (WA ||= sideDist(sport, wra, szA)), wdh = () => (WH ||= sideDist(sport, wrh, szH));
    const wsd = which => { const s5 = learnedSd(sport, which, 0.5); return s5 ? (s5 / Math.SQRT1_2) * Math.sqrt(Math.max(0.0008, fNow * wShare)) : null; };
    const isOver = /\bover\b|^o\s?\d/i.test(shown) || rungLine(shown) != null, isUnder = /\bunder\b|^u\s?\d/i.test(shown); // ("70+" is an over at 69.5)
    const cnt = String(t.counts || '').toLowerCase(), tTeam = teamOf(t, names);
    const tsAlts = !(isOver || isUnder) ? null : cnt && cnt !== 'other' && COUNTS.includes(cnt) ? countsOf(t) : isTeamStatMarket(mk) ? teamStatAlts(mk) || teamStatAlts(shown) : null; // "Shots on Goal" is shots, not goals
    if (tsAlts) { // corners, cards, team shots, hits, sacks, threes… from Real's live team box
      if (win && !(win.s0 === 0 && !ended) && win.what !== 'rest of the game') return null; // only the whole game, the rest of it, or a first half still being played
      const team = tTeam !== undefined ? tTeam : side(mk), teamId = team ? (team === 'a' ? game.awayTeamId : game.homeTeamId) : null;
      let v = teamCount(cur.liveTeamBox, box, teamId, tsAlts);
      if (v == null && (game.kickoff || game.fracKnown === 1)) v = 0; // a pre-game reading's moment: nothing counted yet
      if (v == null) return null;
      const L = rungLine(shown) ?? pickLine(shown);
      if (!Number.isFinite(L)) return null;
      const base = win?.what === 'rest of the game' ? (Number.isFinite(+t.at0) ? +t.at0 : v) : 0, sofar = v - base, typ = TEAM_TYPICAL[sport]?.[tsAlts[0].join('+')];
      // the projection is in the same terms as the line: for the rest of the game, for the half, or for the whole game
      const pj = +t.projection, a0 = Number.isFinite(+t.at0) ? +t.at0 : null, e0 = 1 - f0;
      const wNow = win && win.what !== 'rest of the game' ? Math.max(0, win.s1 - Math.max(e, win.s0)) : fNow, wAt = win && win.what !== 'rest of the game' ? Math.max(1e-6, win.s1 - Math.max(e0, win.s0)) : f0;
      let rest;
      if (Number.isFinite(pj) && pj > 0) {
        if (win?.what === 'rest of the game' || (a0 != null && pj <= a0 && !win)) rest = pj * k;                       // a rest-of-game number
        else { const ws0 = win ? win.s0 : 0, ws1 = win ? win.s1 : 1, had = e0 > ws0 ? (a0 != null ? a0 : (pj * (Math.min(e0, ws1) - ws0)) / (ws1 - ws0)) : 0; rest = Math.max(0, pj - had) * Math.min(1, wNow / wAt); } // what was still to come of it, scaled to the time left
      } else if (typ) rest = typ * (team ? 0.5 : 1) * wNow;
      else return null;
      if (typ) rest = Math.min(rest, typ * (team ? 0.5 : 1) * wNow * 2.5 + 1); // a projection can't make 40 rushing yards happen in a minute
      const label0 = (mk.match(TEAM_STATS.find(([re]) => re.test(mk) || re.test(shown))[0]) || ['it'])[0].toLowerCase(), label = sofar === 1 && /^(corners|cards|hits|sacks|turnovers|rebounds|assists|steals|blocks|fouls|threes|interceptions|first downs)$/.test(label0) ? label0.replace(/s$/, '') : label0;
      const lab1 = n => (n === 1 ? String(label).replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : label); // "1 home run", "1 penalty", "1 corner"
      if (sofar > L) return { p: isOver ? 1 : 0, txt: `${tag}${sofar} ${lab1(sofar)} so far, past ${L}`, done: isOver ? 'won' : 'lost' };
      if (settled && (!win || win.what === 'rest of the game')) { const won = isOver ? sofar > L : sofar < L; return { p: sofar === L ? 0.5 : won ? 1 : 0, txt: `finished with ${sofar} ${lab1(sofar)}`, done: sofar === L ? 'push' : won ? 'won' : 'lost' }; }
      let p;
      if (!yardsStat(tsAlts)) p = poisChance(rest, sofar, L, isOver, lumpOf(tsAlts)); // counted one at a time (penalty minutes: a minor at a time), as checkTeamStats prices it
      else { const sd = Math.max(1.2 * Math.sqrt(rest), 0.3 * rest); p = isOver ? phi((sofar + rest - L) / sd) : phi((L - sofar - rest) / sd); }
      share = Math.min(1, wNow / (win && win.what !== 'rest of the game' ? Math.max(1e-6, win.s1 - Math.max(1 - fS, win.s0)) : fS)); // how much of its own stretch is still to play
      const need = Math.floor(L - sofar) + 1;
      return res(p, isOver ? `${tag}${sofar} ${lab1(sofar)} so far, needs ${need} more with ${wLeft} (expected ~${rest.toFixed(1)} more)` : `${tag}${sofar} ${lab1(sofar)} so far, room for ${need - 1} more with ${wLeft} (expected ~${rest.toFixed(1)} more)`,
        { kind: 'count', have: sofar, more: Math.max(0, rest), secs: win ? wSecs : secs, leftTxt: wLeft, ticks: !before && (win ? wSecs : secs) != null, haveTxt: `${tag}${sofar} ${lab1(sofar)} so far`, needTxt: isOver ? `needs ${need} more` : `room for ${need - 1} more` });
    }
    if (/both teams to score|\bbtts\b/.test(both) && !/\b(over|under)\b/i.test(shown)) { // both teams to score: yes / no
      const yes = !/\bno\b/i.test(shown);
      if (wa >= 1 && wh >= 1) return { p: yes ? 1 : 0, txt: `${tag}both have scored`, done: yes ? 'won' : 'lost' };
      if (ended) return { p: yes ? 0 : 1, txt: `${tag}not both scored`, done: yes ? 'lost' : 'won' };
      const pa = wa >= 1 ? 1 : disc ? 1 - (wda().get(0) || 0) : 1 - Math.exp(-wra), ph = wh >= 1 ? 1 : disc ? 1 - (wdh().get(0) || 0) : 1 - Math.exp(-wrh);
      const need = [wa < 1 ? tkOf(names, 'a') : null, wh < 1 ? tkOf(names, 'h') : null].filter(Boolean).join(' and ');
      return res(yes ? pa * ph : 1 - pa * ph, `${tag}${need} still to score, with ${wLeft}`);
    }
    if (win && /inning/.test(win.what) && (/\b[ny]rfi\b/.test(both) || (/\bruns? (scored )?in\b|\bto score in\b|\bscore in\b|\bany runs?\b/.test(both) && /^(yes|no)\b/i.test(shown)))) { // a run in the 1st inning: yes / no
      const no = /^no\b/i.test(shown), wantRun = /\bnrfi\b/i.test(shown) ? false : /\byrfi\b/i.test(shown) ? true : /\bnrfi\b|\bno runs?\b/.test(mk.toLowerCase()) ? no : !no;
      if (wa + wh > 0) return { p: wantRun ? 1 : 0, txt: `${tag}${wa + wh} in already`, done: wantRun ? 'won' : 'lost' };
      if (ended) return { p: wantRun ? 0 : 1, txt: `${tag}no run`, done: wantRun ? 'lost' : 'won' };
      const p0 = probOf(convDist(wda(), wdh(), 1), x => x === 0);
      return res(wantRun ? 1 - p0 : p0, `${tag}no run yet, with ${wLeft}`);
    }
    const over = /\bover\b|^o\s?\d/i.test(shown) || rungLine(shown) != null, under = /\bunder\b|^u\s?\d/i.test(shown);
    if (over || under) {
      let L = rungLine(shown) ?? pickLine(shown); if (!Number.isFinite(L)) L = numIn(mk.replace(/\b(1st|2nd|3rd|4th)\b|\bh[12]\b|\b[12]h\b|\bq[1-4]\b/gi, ''));
      if (!Number.isFinite(L)) return null;
      const team = tTeam !== undefined ? tTeam : side(mk);
      if (!team && tTeam === undefined && /team total|team (points|goals|runs)/i.test(mk)) return null; // a team's total whose team isn't recognised is never the whole game's
      let cur2 = team === 'a' ? wa : team === 'h' ? wh : wa + wh, rest = team === 'a' ? wra : team === 'h' ? wrh : wra + wrh;
      if (cur2 > L) return { p: over ? 1 : 0, txt: `${tag}${cur2} so far, past ${L}`, done: over ? 'won' : 'lost' };
      // a level game that can't end level: in hockey's overtime (and its shoot-out) exactly one more goal decides it; a baseball game tied
      // in the 9th or later needs at least one more run — so the total is already that much higher
      const nhlOne = sport === 'nhl' && !team && !win && !settled && a === h && (otNow || otNext), runMore = P0 === 9 && !team && !win && !settled && a === h && +game.period >= 9;
      if (nhlOne) { const fin1 = cur2 + 1; return { p: fin1 === L ? 0.5 : (over ? fin1 > L : fin1 < L) ? 1 : 0, txt: `${tag}level in overtime: one more goal decides it, ${fin1} in all`, done: fin1 === L ? 'push' : (over ? fin1 > L : fin1 < L) ? 'won' : 'lost' }; }
      if (runMore) { if (cur2 + 1 > L) return { p: over ? 1 : 0, txt: `${tag}level in the ${+game.period}th: at least one more run, past ${L}`, done: over ? 'won' : 'lost' }; cur2 += 1; rest = Math.max(0, rest - 1); }
      if (ended) return { p: cur2 === L ? 0.5 : under && cur2 < L ? 1 : 0, txt: `${tag}finished on ${cur2}`, done: cur2 === L ? 'push' : under && cur2 < L ? 'won' : 'lost' };
      let p;
      if (disc) { const dist = team === 'a' ? wda() : team === 'h' ? wdh() : convDist(wda(), wdh(), 1); p = over ? probOf(dist, x => cur2 + x > L) : probOf(dist, x => cur2 + x < L); }
      else { const sd = wsd(team ? 'team' : 'tot'); if (!sd) return null; p = over ? phi((cur2 + rest - L) / sd) : phi((L - cur2 - rest) / sd); }
      const need = Math.floor(L - cur2) + 1;
      return res(p, over ? `${tag}${cur2} so far, needs ${need} more with ${wLeft} (expected ~${rest.toFixed(1)} more)` : `${tag}${cur2} so far, room for ${need - 1} more with ${wLeft} (expected ~${rest.toFixed(1)} more)`,
        { kind: 'count', have: cur2, more: Math.max(0, rest), secs: win ? wSecs : secs, leftTxt: wLeft, ticks: !before && (win ? wSecs : secs) != null, haveTxt: `${tag}${cur2} so far`, needTxt: over ? `needs ${need} more` : `room for ${need - 1} more` });
    }
    const marginDist = s2 => convDist(s2 === 'a' ? wda() : wdh(), s2 === 'a' ? wdh() : wda(), -1);
    if (/^(the )?(draw|tie)\b(?!\s*no bet)/i.test(shown) && !side(shown)) { // the draw itself ("Draw", "Draw 2nd half")
      if (ended) return { p: wa === wh ? 1 : 0, txt: `${tag}finished ${wa}-${wh}`, done: wa === wh ? 'won' : 'lost' };
      if (!disc) return null;
      return res(probOf(marginDist('a'), z => wa - wh + z === 0), `${tag}${wa === wh ? 'level' : `${Math.abs(wa - wh)} apart`} with ${wLeft}`);
    }
    const s2 = side(shown) || side(mk) || teamOf(t, names) || null;
    if (!s2) return null;
    const opp = s2 === 'a' ? 'h' : 'a', mineCur = s2 === 'a' ? wa : wh, oppCur = s2 === 'a' ? wh : wa, mineD = () => (s2 === 'a' ? wda() : wdh()), oppD = () => (s2 === 'a' ? wdh() : wda());
    if (disc && /clean sheet|win to nil|to nil\b/i.test(both)) { // the other side doesn't score (and, for win to nil, this side wins)
      const toNil = /win to nil|to nil\b/i.test(both), no = /\bno\b/i.test(shown) && !/\bnil\b/i.test(shown);
      if (oppCur > 0) return { p: no ? 1 : 0, txt: `${tag}${tkOf(names, opp)} have scored`, done: no ? 'won' : 'lost' };
      if (ended) { const yesWon = !toNil || mineCur > 0; return { p: (no ? !yesWon : yesWon) ? 1 : 0, txt: `${tag}${tkOf(names, opp)} kept to 0${toNil ? `, ${tkOf(names, s2)} on ${mineCur}` : ''}`, done: (no ? !yesWon : yesWon) ? 'won' : 'lost' }; }
      const pOpp0 = oppD().get(0) || 0, pMine = toNil ? (mineCur > 0 ? 1 : 1 - (mineD().get(0) || 0)) : 1, pYes = pOpp0 * pMine;
      return res(no ? 1 - pYes : pYes, `${tag}${tkOf(names, opp)} still on 0${toNil ? `, ${tkOf(names, s2)} on ${mineCur}` : ''} with ${wLeft}`);
    }
    if (disc && /\bto score\b|team to score|score a goal/i.test(both) && !/both teams/i.test(both)) { // this side scores at all
      const no = /\bno\b/i.test(shown);
      if (mineCur > 0) return { p: no ? 0 : 1, txt: `${tag}${tkOf(names, s2)} have scored`, done: no ? 'lost' : 'won' };
      if (ended) return { p: no ? 1 : 0, txt: `${tag}${tkOf(names, s2)} didn't score`, done: no ? 'won' : 'lost' };
      const pScore = 1 - (mineD().get(0) || 0);
      return res(no ? 1 - pScore : pScore, `${tag}${tkOf(names, s2)} still on 0 with ${wLeft}`);
    }
    if (/draw no bet|\bdnb\b/i.test(both)) { // the draw gives the stake back: only a win or a loss counts
      const m0 = mineCur - oppCur;
      if (ended) return { p: m0 > 0 ? 1 : m0 < 0 ? 0 : 0.5, txt: `${tag}finished ${m0 > 0 ? `up ${m0}` : m0 < 0 ? `down ${-m0}` : 'level (stake back)'}`, done: m0 > 0 ? 'won' : m0 < 0 ? 'lost' : 'push' };
      if (!disc) return null;
      const dist = convDist(mineD(), oppD(), -1), pw = probOf(dist, z => m0 + z > 0), pl = probOf(dist, z => m0 + z < 0);
      return res(pw + pl > 0 ? pw / (pw + pl) : 0.5, `${tag}${m0 > 0 ? `up ${m0}` : m0 < 0 ? `down ${-m0}` : 'level'} with ${wLeft} · a draw gives the stake back`);
    }
    const hc = /([+-]\d+(?:\.\d+)?)\s*$/.exec(shown.replace(/\([^)]*\)/g, '').trim()), dbl = !hc && /double chance|or (the )?draw|draw or/i.test(both); // "Freiburg +0.5 (1st half)" → +0.5; "RBL +1.5" in a double-chance market is a +1.5
    const ml = !hc && (dbl || /money|winner|to win|\bwins?\b|result|\bml\b|3-?way|1x2/i.test(both));
    if (!ml && !hc) return null;
    const x = hc ? +hc[1] : 0, mNow = s2 === 'a' ? wa - wh : wh - wa, mRest = s2 === 'a' ? wra - wrh : wrh - wra;
    const noTies = sport === 'soccer' || !!win || /3-?way|1x2|regulation|60[- ]?min/i.test(both); // a draw is its own result here — no overtime to settle it
    const threeWay = /3-?way|1x2|regulation|60[- ]?min/i.test(both) || (!hc && (sport === 'soccer' || (sport === 'nhl' && !!win))); // a draw is a result of its own: a side loses on it
    const tiePays = !dbl && (!!hc || !threeWay); // a written handicap (+0 too) or a 2-way line: a tie gives the stake back (or, over a whole game, goes to overtime)
    if (ended) { const okE = dbl ? mNow >= 0 : mNow + x > 0, tie = !dbl && mNow + x === 0, push = tie && tiePays; return { p: push ? 0.5 : okE ? 1 : 0, txt: `${tag}finished ${mNow > 0 ? `up ${mNow}` : mNow < 0 ? `down ${-mNow}` : 'level'}${push ? ' (stake back)' : ''}`, done: push ? 'push' : okE ? 'won' : 'lost' }; }
    let p;
    if (disc) {
      const dist = marginDist(s2);
      p = dbl ? probOf(dist, z => mNow + z >= 0) : probOf(dist, z => mNow + z + x > 0) + (Number.isInteger(x) && tiePays && (x !== 0 || !noTies || !!hc || !!win) ? 0.5 * probOf(dist, z => mNow + z + x === 0) : 0); // a tie: overtime over a whole game, the stake back on a part — call it half
    } else { const sdM = wsd('mar'); if (!sdM) return null; p = phi((mNow + mRest + x) / sdM); }
    const needM = dbl ? 'a win or a draw' : x > 0 ? (Math.ceil(x) - 1 > 0 ? `can lose by up to ${Math.ceil(x) - 1}` : 'must not lose') : x < 0 ? `must win by ${Math.floor(-x) + 1}+` : 'must win';
    return res(p, `${tag}${mNow > 0 ? `up ${mNow}` : mNow < 0 ? `down ${-mNow}` : 'level'} with ${wLeft}${dbl ? ' · a win or a draw' : x > 0 ? (Math.ceil(x) - 1 > 0 ? ` · can lose by up to ${Math.ceil(x) - 1}` : ' · must not lose') : x < 0 ? ` · must win by ${Math.floor(-x) + 1}+` : ''}`,
      { kind: 'margin', who: tkOf(names, s2), have: mNow, more: mRest, secs: win ? wSecs : secs, leftTxt: wLeft, ticks: !before && (win ? wSecs : secs) != null, haveTxt: `${tag}${tkOf(names, s2)} ${mNow > 0 ? `up ${mNow}` : mNow < 0 ? `down ${-mNow}` : 'level'}`, needTxt: needM });
  }
  /** The picks a saved prediction shows (confident ones, and safer lines standing in for coin flips), as [pick, isProp]. */
  const shownOf = pred => [...sorted(pred?.team_picks).show.map(t => [t, false]), ...sorted(pred?.player_props).show.map(t => [t, true])];
  /** How a team pick reads on the panel: "WGA Over 41.5" under the market "WGA Rebounds" is shown as "Over 41.5" — the market
   *  already says whose. Only an over / under loses its team (a spread or a moneyline IS the team). Display only. */
  function pickShown(market, pick, names = namesOf(cur.data)) {
    const pk = String(pick ?? ''), m = /^(.+?)\s+((?:over|under|o|u)\s?\d.*)$/i.exec(pk.trim());
    if (!m) return pk;
    const pre = normName(m[1]), mk = ` ${normName(market)} `;
    if (names) { // the words before the side must be one team's own name or key, and the market about that team alone
      const sideOf = [['a', names.a || []], ['h', names.h || []]].find(([, ns]) => ns.some(n => normName(n) === pre));
      return sideOf && sideIn(market, names) === sideOf[0] ? m[2] : pk;
    }
    return pre && !/\s/.test(pre) && mk.includes(` ${pre} `) && /^[a-z]+$/i.test(m[1].trim()) ? m[2] : pk; // (no names: a one-word key the market repeats)
  }


  /** The text of a team pick (or its safer line) as the panel shows it. */
  const teamPickTxt = (t, alt) => pickShown(t?.market, alt ? t?.alt_pick : t?.pick);
  const shownText = (t, isProp) => (isProp ? `${t.player} ${t.market} ${t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`}` : `${t.market}: ${teamPickTxt(t, t.promoted)}`);
  const shownConf = t => Math.round(t.promoted ? t.alt_confidence : t.confidence);
  /** What a pick's own projection supports: the chance it wins if the reading's own numbers are right (0–100), or null when that
   *  can't be worked out. Props: from the player's projection. Corners, cards, shots…: from the pick's projection, counted one at
   *  a time. Everything about the score: the live tracker's own math at the moment the reading is made — the projected score
   *  against the line (game = the live game, or a kick-off stand-in for a pre-game reading). */
  function supportOf(t, isProp, alt, rec, game, box) {
    try {
      if (isProp) {
        const txt = String((alt ? t.alt_line : t.line) || ''), over = alt ? (/under/i.test(txt) ? false : /over|\+/i.test(txt) ? true : t.pick !== 'under') : t.pick !== 'under';
        const pc = propChance(t, txt, over);
        return pc == null ? null : pc * 100;
      }
      const pick = alt ? t.alt_pick : t.pick;
      if (!pick) return null;
      if (countsOf(t)) { const pc = teamStatChance(t, pick); return pc == null ? null : pc * 100; }
      const st = trackPick({ ...t, promoted: !!alt }, false, rec, game, box);
      return st && !st.done ? st.p * 100 : null;
    } catch { return null; }
  }
  /** The tracker's own price of every pick (and safer line) at the moment a reading is made, kept as live0 / alt_live0: the live %
   *  starts from the pick's confidence there and moves with the game from it (anchorLive). game = the live game, or the kick-off
   *  stand-in for a pre-game reading. */
  function stampLive0(pred, rec, game, box) {
    for (const [list, isProp] of [[pred?.team_picks, false], [pred?.player_props, true]]) for (const t of list || []) for (const alt of [false, true]) {
      const key = alt ? 'alt_live0' : 'live0';
      delete t[key];
      if (alt && !(isProp ? t.alt_line : t.alt_pick)) continue;
      let st = null; try { st = trackPick({ ...t, promoted: alt }, isProp, rec, game, box); } catch { st = null; }
      if (st && !st.done && Number.isFinite(st.p)) t[key] = +(st.p * 100).toFixed(4);
    }
  }
  /** The live % a pick shows: the tracker's own price now, carried from where the pick was made. When a reading is made, its confidence
   *  and the tracker's arithmetic (live0) can differ — the reading saw more than the score, the clock and the projection — so that
   *  difference travels with the pick, fading as its own stretch of the game is used up and gone once the game has decided it; it never
   *  pulls the number further from the arithmetic than it was at the start. At the reading's moment the live % IS the when-made %.
   *  Readings saved before 1.21 have no live0: they show the tracker's price as before. */
  function anchorLive(st, t) {
    if (!st || st.done || !t) return st;
    const p0 = +(t.promoted ? t.alt_live0 : t.live0) / 100, c = shownConf(t) / 100;
    if (!Number.isFinite(p0) || !Number.isFinite(c) || (t.promoted ? t.alt_live0 : t.live0) == null) return st;
    const e = x => Math.min(0.9995, Math.max(0.0005, x)), w = Math.sqrt(Math.min(1, Math.max(0, st.share ?? 1))), band = w * Math.abs(c - p0);
    const p = phi(zOf(e(st.p)) + w * (zOf(e(c)) - zOf(e(p0))));
    return { ...st, p: Math.max(0, Math.min(1, Math.min(st.p + band, Math.max(st.p - band, p)))), raw: st.p };
  }
  /** One live number per bet: a newer reading of this game that holds the same bet (the question, the side and the line) prices it
   *  everywhere it's shown — the freshest numbers. → [pick, reading] or null. Bets about "the rest of the game" depend on when they were
   *  made and are never re-priced. */
  let betIndex = { sig: '', map: new Map() };
  function newerBet(t, isProp, rec) {
    if (!t || !rec || /rest[\s-]+of|remaining|from[\s-]+now/i.test(`${t.market} ${t.promoted ? (isProp ? t.alt_line : t.alt_pick) : t.pick}`)) return null;
    const slots = Object.values(cur.preds || {}).filter(Boolean), sig = `${cur.key}|${slots.map(r => r.at).join(',')}`;
    if (betIndex.sig !== sig) {
      const map = new Map();
      for (const r of slots) {
        const own = new Map(), restTxt = (x, isP, alt) => /rest[\s-]+of|remaining|from[\s-]+now/i.test(`${x.market} ${alt ? (isP ? x.alt_line : x.alt_pick) : x.pick}`);
        // the rows this reading shows first (one per bet, the strongest — what its own tab says), then its other picks and safer lines
        for (const [x, isP] of shownOf(r.pred)) { if (restTxt(x, isP, !!x.promoted)) continue; const k = sameBetKey(x, isP, !!x.promoted, namesOf(r), r.sport); if (k && !own.has(k)) own.set(k, { t: x, rec: r }); }
        for (const [list, isP] of [[r.pred?.team_picks, false], [r.pred?.player_props, true]]) for (const x of list || []) for (const alt of [false, true]) {
          if (alt && !(isP ? x.alt_line : x.alt_pick)) continue;
          if (restTxt(x, isP, alt)) continue;
          const k = sameBetKey(x, isP, alt, namesOf(r), r.sport);
          if (k && !own.has(k)) own.set(k, { t: alt ? { ...x, promoted: true } : { ...x, promoted: false }, rec: r });
        }
        for (const [k, v] of own) if (!(map.get(k)?.rec.at >= r.at)) map.set(k, v);
      }
      betIndex = { sig, map };
    }
    const k = sameBetKey(t, isProp, !!t.promoted, namesOf(rec), rec.sport), hit = k && betIndex.map.get(k);
    return hit && (+hit.rec.at || 0) > (+rec.at || 0) ? [hit.t, hit.rec] : null;
  }
  /** Where a shown pick stands right now (null when it can't be tracked) — anchored to where it was made, priced by the newest reading
   *  that holds the same bet. A tracker hiccup is logged, never shown. */
  function liveOf(t, isProp, rec) {
    try {
      const r0 = rec || cur.data;
      let nb = newerBet(t, isProp, r0), [tt, rr] = nb || [t, r0];
      let st = anchorLive(trackPick(tt, isProp, rr, cur.game, cur.liveBox), tt);
      if (!st && nb) { nb = null; [tt, rr] = [t, r0]; st = anchorLive(trackPick(t, isProp, r0, cur.game, cur.liveBox), t); } // (the newer reading's row can't be priced: this one's own)
      if (st && !st.done && rr?.sport === 'soccer' && st.p > GOAL_CAP && needsGoal(tt, isProp, rr, cur.game, cur.liveBox)) st = { ...st, p: GOAL_CAP, capped: true };
      return st && nb ? { ...st, by: rr, c0: shownConf(tt) } : st; // (c0: the confidence of the row that priced it — the risk box measures from it)
    } catch (e) { noteOnce('Live tracker crashed', errLine(e)); return null; }
  }
  /** A live pick's tone, by its chance now — 65%+ ok, 50–64% mid, under 50% bad; won / lost once settled. Since 1.22 the panel shows only
   *  the settled tones (✓ / ✗ and "→ won / lost"); a pick's open chance is never shown (see trackHtml). */
  const TONE_OK = 0.65, TONE_RED = 0.5;
  const liveTone = st => { if (st.done === 'won' || st.done === 'lost') return st.done; if (st.done === 'push' || st.done === 'void') return 'mid'; const q = Math.round(st.p * 100) / 100; return q >= TONE_OK ? 'ok' : q >= TONE_RED ? 'mid' : 'bad'; }; // (by the % shown: "~50%" is amber)
  /** "won" / "lost" / "push (stake back)" for a settled pick. */
  const doneWord = d => (d === 'won' ? 'won' : d === 'lost' ? 'lost' : d === 'push' ? 'push (stake back)' : d === 'void' ? 'void' : '');
  const toneClass = tone => (tone === 'won' || tone === 'ok' ? 't-ok' : tone === 'mid' ? 't-mid' : 't-bad');
  /** How a live pick is going, in words — what the score and the box say about it — and ✓ / ✗ once settled. Never a "% to hit now"
   *  (1.22: the reading's own number and grade stay the pick's number; a live % only scared people off picks that could still win). */
  function trackHtml(t, isProp, rec, st = liveOf(t, isProp, rec)) {
    if (!st) return '';
    const over = !!cur.game && playedOut(cur.game);
    const halfLook = r0 => r0?.kind === 'half' && !r0.trigger && r0.atHalf !== false && (+(r0.fracRaw ?? r0.frac) || 0.5) >= 0.38, halves = /^(soccer|nba|wnba|ncaam|ncaaw|nfl|ncaaf)$/.test(st.by?.sport || cur.sport || '');
    const byTxt = st.by ? ` · by the ${halfLook(st.by) ? (halves ? 'halftime' : 'mid-game') : readingName(st.by)} reading` : ''; // (a newer reading holds the same bet: its numbers — said, never a %)
    const nums = !st.done && !over && st.nums && cur.game && isLive(cur.game) ? liveNumsHtml(st.nums) : '';
    return `<div class="trk"><span class="tl">${over ? 'Final' : 'Live'}: ${nums || esc(st.txt)}</span>${byTxt ? `<span class="dim">${esc(byTxt)}</span>` : ''}${st.done ? ` → <span class="now ${toneClass(liveTone(st))}">${doneWord(st.done)}</span>` : ''}</div>`;
  }
  /** 1.23 — the live line in numbers: what the pick has, what it needs, the time left of its own stretch of the game and where it's
   *  projected to end ("has 14, needs 9 more · 18:32.4 left · projected 23.614"). The clock and the projection then run on their own,
   *  every frame (tickLive), from Real's last read: the clock at the game's own pace (clockPace), the projection sliding with it — what's
   *  expected to come shrinks with the time left — until the next read sets both to Real's numbers again. A margin is the picked side's
   *  ("CLE up 5, must win by 8+ · … · projected CLE +9.81"). Baseball has no clock: innings left, and no ticking. Never a % to hit. */
  function liveNumsHtml(n) {
    const proj = n.kind === 'margin' ? `${n.who ? `${n.who} ` : ''}${fmtSigned(n.have + n.more)}` : (n.have + n.more).toFixed(3);
    const head = `${esc(n.haveTxt)}, ${esc(n.needTxt)}${n.note ? ` · ${esc(n.note)}` : ''} · `;
    if (!Number.isFinite(n.secs)) return `${head}${esc(n.leftTxt || '')} · projected <b class="lp">${esc(proj)}</b>`;
    return `${head}<span class="lt" data-s="${n.secs}" data-h="${n.have}" data-m="${n.more}" data-k="${n.kind}" data-w="${esc(n.who || '')}" data-t="${n.ticks ? 1 : 0}"><span class="lc">${clockTxt(n.secs)}</span> left · projected <b class="lp">${esc(proj)}</b></span>`;
  }
  const fmtSigned = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(3)}`; // (three decimals: the projection visibly moves with the clock)
  /** "18:32.4": minutes, seconds and tenths left. */
  const clockTxt = s => { const x = Math.max(0, +s || 0), m = Math.floor(x / 60), r = x - m * 60; return `${m}:${(Math.floor(r * 10) / 10).toFixed(1).padStart(4, '0')}`; };
  /** 1.24 — where a live line stands `run` game seconds after the render (the clock as Real's own model has it run since): the clock down by
   *  that much, the projection = what it has + what was expected to come, shrunk with the time left. → { left, proj } */
  const tickAt = (secs, have, more, run) => { const left = Math.max(0, secs - Math.max(-12, +run || 0)); return { left, proj: have + (secs > 0 ? more * (left / secs) : 0) }; };
  /** The period's clock in seconds left (soccer counts up: to 45' or 90'; its "seconds" are added minutes — none here). null when there's no
   *  clock to run (a break, "End …", 0:00, baseball, not live). Basketball's last minute has tenths (clockDecimal), college football's own
   *  display fields when Real sends them. */
  function periodLeft(g, sport) {
    if (!g || !isLive(g) || !PERIOD_MIN[sport] || endState(g, sport)) return null;
    if (/half ?time|^half$|^ht$|^end\b|intermission|break/i.test(String(g.periodName || ''))) return null;
    const ai = g.additionalInfo || {}, fb = sport === 'ncaaf' && ai.displayMinutes != null && Number.isFinite(+ai.displayMinutes);
    const m = fb ? +ai.displayMinutes : +g.timeRemainingMinutes, sx = fb ? +ai.displaySeconds || 0 : +g.timeRemainingSeconds || 0;
    if (!Number.isFinite(m)) return null;
    if (countsUp(sport)) { if (sport === 'soccer' && +g.period > 2) return null; const endMin = +g.period >= 2 ? 90 : 45; return Math.max(0, (endMin - m) * 60); } // (extra time, penalties: Real's minute as it is) // (whole minutes; added time: 0)
    if (m === 0 && g.clockDecimal != null && Number.isFinite(parseFloat(g.clockDecimal))) return parseFloat(g.clockDecimal);
    return m * 60 + sx;
  }
  /* 1.24 — the live clock follows Real's own (the user: "it's not looking at the actual time and pauses"). Real's clock runs at the real
   * second while play is on and stops for fouls, free throws, timeouts, reviews and breaks (MIN @ POR: on ~44% of the time) — the old
   * average pace (0.38 a second) ran through every stoppage and lagged when play was on. Now each sighting of Real's clock is kept
   * (clockObs: from Real's own live game store on the page — pushed to it by Real, read at no cost — or from a read of /light); the two
   * latest of a period say whether it is running (it moved as fast as the time between them) or stopped (it didn't move), and the panel's
   * clock runs at the real second only while running, for no longer than Real's own updates come (`hold`), and stays put when stopped,
   * unknown, in a break, paused or hidden. The projections move with it — what is still to come only shrinks with game time. */
  const clockObs = []; // { key, period, left, at, src: 'store' | 'read' }
  /* 1.24.2 — between Real's updates (the user: "Real skips times — I want it as live and accurate as possible"). Real's own app shows only
   * the clock it was last sent, so it jumps; how often it's sent varies — every second on some nights, every 10–30 s (a play at a time) on
   * others. When the updates are dense, silence means Real's clock has stopped (as in 1.24). When they're sparse, silence means nothing:
   * after a sighting that showed the clock moving, it runs at the real second, then eases toward the share of the time this game's clock
   * has been seen running (RUN_SHARE is the sport's usual share to start from) the longer Real stays quiet; after a stopped one it stays
   * put for a typical stoppage, then eases up to that share — the clock's expected position, the smallest error between updates. What is
   * shown never jumps: tickLive glides the shown clock to the estimate (it catches up within a second or two and never goes back unless
   * Real's clock is well behind it — a correction), so the time left and the projections move smoothly. */
  const RUN_SHARE = { nba: 0.45, wnba: 0.47, ncaam: 0.5, ncaaw: 0.5, nhl: 0.5, nfl: 0.33, ncaaf: 0.35 };
  function noteObs(g, at, src) {
    const key = cur.key, left = periodLeft(g, cur.sport);
    if (!key || left == null || !at) return;
    const last = clockObs[clockObs.length - 1];
    if (last && last.key === key && last.at === at) return;
    // 1.24.2 — while Real's live store is the source, a read that brings back the clock already seen is Real's last update again (Real may
    // simply not have sent a newer one), not a sighting at the time of the read: it says nothing about whether the clock runs. Without the
    // store the reads are the only source, and a read that finds the clock where it was is a stoppage, as before.
    let alive = false; try { alive = storeAlive(); } catch { /* not yet set up */ }
    const lastK = alive && src === 'read' ? [...clockObs].reverse().find(x => x.key === key) : null;
    if (lastK && lastK.period === +g.period && Math.abs(lastK.left - left) < 0.05) return;
    clockObs.push({ key, period: +g.period, left, at, src, min: countsUp(cur.sport) ? +g.timeRemainingMinutes : null });
    if (clockObs.length > 40) clockObs.splice(0, clockObs.length - 40);
  }
  /** Notes Real's clock as the last read of /light had it (called after every render). */
  function noteClock() { if (cur.game && cur.gameAt) noteObs(cur.game, cur.gameAt, 'read'); }
  /** Real's clock now, as its own model has it: { left, period, running, since } — or null (no clock to run). */
  function clockNow(now = Date.now()) {
    const g = cur.game; if (!g || periodLeft(g, cur.sport) == null) return null;
    const obs = clockObs.filter(x => x.key === cur.key && x.period === +g.period);
    const last = obs[obs.length - 1]; if (!last) return null;
    const ago = (now - last.at) / 1000;
    if (countsUp(cur.sport)) { // soccer: the clock always runs within a half; Real gives whole minutes — anchored where a minute was seen to turn
      let anchor = null;
      for (let i = obs.length - 1; i > 0 && !anchor; i--) if (obs[i].min !== obs[i - 1].min && (obs[i].at - obs[i - 1].at) < 90000) anchor = obs[i];
      const base = anchor || last, lft = anchor ? base.left : Math.max(0, base.left - 30); // (no turn seen yet: half a minute in)
      return { left: Math.max(0, lft - (now - base.at) / 1000), period: last.period, running: true, src: last.src };
    }
    let prev = null; for (let i = obs.length - 2; i >= 0; i--) if (last.at - obs[i].at >= 1000) { prev = obs[i]; break; }
    let state = 'unknown';
    if (prev) {
      const dt = (last.at - prev.at) / 1000, dc = prev.left - last.left;
      if (dt <= 45 && dc >= 0.6 * dt && dc <= 1.3 * dt + 1) state = 'running';
      else if (dc <= 0.2 && dt >= (last.src === 'store' ? 2 : 5)) state = 'stopped';
    }
    // how often Real sends its clock: within a few seconds (dense — silence then means its clock has stopped) or every 10–30 s (sparse —
    // Real skips: silence means nothing)
    const gaps = obs.slice(-8).map((x, i, a) => (i ? (x.at - a[i - 1].at) / 1000 : null)).filter(x => x != null && x > 0).sort((a, b) => a - b);
    const gap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : (last.src === 'store' ? 10 : 15);
    // …and, better, what Real's clock did during the silences seen lately: still when Real went quiet (silence = a stoppage) or running on
    // (Real just didn't send it). Until a silence of 4 s+ has been seen, how often it is sent decides.
    let lgDt = 0, lgDc = 0; const lgs = [];
    for (let i = 1; i < obs.length; i++) { const dt = (obs[i].at - obs[i - 1].at) / 1000, dc = obs[i - 1].left - obs[i].left; if (last.at - obs[i].at <= 180000 && dt >= 4 && dt <= 60 && dc >= -0.5) { lgDt += dt; lgDc += Math.max(0, Math.min(dt, dc)); lgs.push(dt); } }
    const dense = last.src === 'store' && (lgDt > 0 ? lgDc / lgDt < 0.25 : gaps.length >= 3 && gap <= 4);
    // the share of the time this game's clock has been running lately (sightings of the last 3 minutes, starting from the sport's usual)
    const recent = obs.filter(x => last.at - x.at <= 180000); let sDt = 0, sDc = 0;
    for (let i = 1; i < recent.length; i++) { const dt = (recent[i].at - recent[i - 1].at) / 1000, dc = recent[i - 1].left - recent[i].left; if (dt > 0 && dt <= 60 && dc >= -0.5 && dc <= dt + 1.5) { sDt += dt; sDc += Math.max(0, Math.min(dt, dc)); } }
    const share = Math.max(0.1, Math.min(1, (sDc + (RUN_SHARE[cur.sport] ?? 0.45) * 30) / (sDt + 30)));
    const quiet = !dense && lgs.length ? lgs.sort((x, y) => x - y)[Math.floor(lgs.length / 2)] : gap; // (sparse: how long Real usually stays quiet)
    const T1 = Math.max(3, Math.min(25, 1.5 * quiet)), K = 10, T2 = 15, K2 = 15, a = Math.min(ago, 150); // (2½ minutes without a word from Real: the estimate stops there)
    let run = 0, running = false;
    if (dense) { run = state === 'running' ? Math.min(a, T1) : 0; running = state === 'running' && ago < T1; }
    else if (state === 'running') { run = a <= T1 ? a : T1 + share * (a - T1) + (1 - share) * K * (1 - Math.exp(-(a - T1) / K)); running = ago < 150; } // (at the real second, easing to the share)
    else if (state === 'stopped') { // (a typical stoppage, then easing up — but not when Real has shown it stopped twice running, and never more than Real's usual quiet)
      let stops = 0; for (let i = obs.length - 1; i > 0 && stops < 2; i--) { if ((obs[i].at - obs[i - 1].at) >= 1000 && obs[i - 1].left - obs[i].left <= 0.2) stops++; else break; }
      run = stops >= 2 || a <= T2 ? 0 : Math.min(share * quiet, share * (a - T2) - share * K2 * (1 - Math.exp(-(a - T2) / K2))); running = stops < 2 && ago > T2 && ago < 150; }
    else if (prev) { run = Math.min(quiet, share * a); running = ago < 150 && run < quiet; } // (a move that isn't real time: the clock's expected run — never past Real's usual quiet)
    else { run = 0; running = false; } // (a single sighting: nothing yet says it runs)
    return { left: Math.max(0, last.left - run), period: last.period, running, state, src: last.src, share, dense };
  }
  /* Real's own live game store (found once in Real's webpack modules: the module with 'class GameStore', 'AddGames', 'GetGame'): Real's
   * socket pushes each game update into it — the clock, the score, the period — so the panel reads the game as Real's scoreboard shows it,
   * every half second while it is on screen, without a request. Beside the page, the listener in the page does the same and sends what
   * changed. Counted as Real's clock only while it changes (signed out Real pushes nothing). */
  let gameStoreFn = null, gameStoreTried = 0, storeSeen = { at: 0, n: 0, last: '', key: '' }, lastClockRead = 0;
  const STORE_FIELDS = ['period', 'periodName', 'timeRemainingMinutes', 'timeRemainingSeconds', 'clockDecimal', 'status', 'awayTeamScore', 'homeTeamScore', 'isClosed', 'gameEndDateTime'];
  const pickGame = g => { if (!g) return null; const o = {}; for (const k of STORE_FIELDS) { try { const v = g[k]; if (v !== undefined && (v === null || typeof v !== 'object')) o[k] = v; } catch { /* a getter */ } } try { const ai = g.additionalInfo; if (ai && ai.displayMinutes != null) o.additionalInfo = { displayMinutes: ai.displayMinutes, displaySeconds: ai.displaySeconds }; } catch { /* */ } return o; };
  function realGameStore() {
    if (gameStoreFn) return gameStoreFn;
    if (bridge.on || Date.now() - gameStoreTried < 30000) return null;
    gameStoreTried = Date.now();
    try {
      const key = Object.keys(W).find(k => /^webpackChunk/.test(k)), arr = key && W[key];
      if (!arr || typeof arr.push !== 'function') return null;
      let req = null; arr.push([['realPredictorG' + Date.now()], {}, r => { req = r; }]);
      if (typeof req !== 'function' || !req.m) return null;
      const has = (f, ...w) => { try { const t = Function.prototype.toString.call(f); return w.every(x => t.includes(x)); } catch { return false; } };
      for (const id of Object.keys(req.m)) {
        if (!has(req.m[id], 'GetGame', 'AddGames')) continue;
        let ex = null; try { ex = req(id); } catch { continue; }
        for (const k of Object.keys(ex || {})) { const v = ex[k]; if (v && typeof v === 'object' && typeof v.GetGame === 'function') { gameStoreFn = (sport, id2) => { try { return pickGame(v.GetGame({ sport, gameId: id2 })); } catch { return null; } }; return gameStoreFn; } }
      }
    } catch { /* the reads keep the clock */ }
    return null;
  }
  /** A sighting of the game on screen from Real's live store (on the page, or sent by the listener beside it): kept as Real's clock, and its
   *  score / period / status taken into the panel's game at once (shown without waiting for the next read). */
  function storeGame(o, at = Date.now()) {
    if (!o || !cur.game || !cur.watch || !isLive(cur.game)) return;
    if (storeSeen.key !== cur.key) storeSeen = { at: 0, n: 0, last: '', key: cur.key }; // (another game: its first look starts afresh)
    const sig = JSON.stringify(o); if (sig === storeSeen.last) return;
    const first = !storeSeen.last; storeSeen.last = sig;
    if (first) return; // (what the store held when first looked at may be old: only a change counts as Real's clock)
    const was = cur.game, g = { ...cur.game, ...o, additionalInfo: { ...(cur.game.additionalInfo || {}), ...(o.additionalInfo || {}) } };
    // never backwards in time: an earlier period, or Real's clock behind the panel's in the same period, is an old update — a score Real
    // takes back (a review, an overturned goal) is new, and taken
    const lw = periodLeft(was, cur.sport), lg = periodLeft(g, cur.sport);
    if (+g.period < +was.period || (+g.period === +was.period && lw != null && lg != null && (countsUp(cur.sport) ? lg > lw + 60 : lg > lw + 1))) return;
    storeSeen.at = at; storeSeen.n++;
    cur.game = g; cur.gameAt = at; noteObs(g, at, 'store');
    const moved = ['awayTeamScore', 'homeTeamScore', 'period', 'periodName', 'status'].some(k => String(g[k]) !== String(was[k]));
    if (moved && host && document.documentElement.contains(host) && !view.settings) render(); // (a score, a new period, the end: shown at once — not over ⚙ being filled in)
  }
  const storeAlive = () => storeSeen.key === cur.key && storeSeen.n > 0 && Date.now() - storeSeen.at < 60000;
  /** Every half second while a live game is on screen: Real's live store looked at (on the page, or asked of the listener beside it); when
   *  it isn't alive (signed out, or no store), Real's clock read from /light every 15 s — only while a ticking line is on screen, in a
   *  period being played, and Real answers (gentle: one small GET). */
  const CLOCK_READ_MS = 15000;
  setInterval(() => {
    try {
      if (!cur.watch || !cur.game || !isLive(cur.game) || document.hidden || !view.open) { if (bridge.on && bridge.watching) { toPage({ t: 'unwatch' }); bridge.watching = null; } return; }
      const wk = `${cur.watch.sport}:${cur.watch.id}`;
      if (bridge.on) { if (bridge.watching !== wk) { toPage({ t: 'watch', sport: cur.watch.sport, id: cur.watch.id }); bridge.watching = wk; storeSeen.last = ''; } }
      else { const fn = realGameStore(); if (fn) storeGame(fn(cur.watch.sport, cur.watch.id)); }
      if (storeAlive() || periodLeft(cur.game, cur.sport) == null || !ui?.body?.querySelector('.lt[data-t="1"]')) return;
      if (clockReading || Date.now() - lastClockRead < CLOCK_READ_MS || Date.now() - lastLiveCheck < 10000 || !canRead() || Date.now() - clientOff < 60000 || cur.phase === 'busy' || staleFor() > 0 || pausedFor() > 0) return;
      lastClockRead = Date.now(); clockReading = true;
      const watch = cur.watch;
      realGetRaw(`/games/${watch.id}/sport/${watch.sport}/light`).then(j => {
        const g = j?.game; if (!g) { lastClockRead = Date.now() + 45000; return; } // (no answer: a minute before the next try)
        if (!cur.watch || cur.watch.id !== watch.id || +g.id !== +watch.id || !cur.game) return;
        const was = cur.game, at = Date.now();
        if (+g.period < +was.period) return;
        cur.game = { ...was, ...pickGame(g) }; cur.gameAt = at; noteObs(cur.game, at, 'read');
        const moved = ['awayTeamScore', 'homeTeamScore', 'period', 'periodName', 'status'].some(k => String(cur.game[k]) !== String(was[k]));
        if (moved && host && document.documentElement.contains(host) && !view.settings) render();
      }).catch(() => { lastClockRead = Date.now() + 45000; }).finally(() => { clockReading = false; }); // (Real not answering: a minute before the next try)
    } catch { /* only the clock */ }
  }, 500);
  let clockReading = false; // (a clock read in flight: never two at once)
  let tickRaf = 0, tickBase = null, glide = null;
  /** 1.24.2 — the shown clock glides to the estimate instead of jumping: behind it (Real's clock ran on), it catches up within about a
   *  second and a half (always a little faster than the clock, so the gap closes); ahead of it while the clock runs, it waits for the
   *  estimate; ahead of it while Real's clock is stopped (the panel ran past a stoppage), it glides back up to Real's number; more than 12 s
   *  off (a correction, a new game or period), it takes Real's number at once. */
  function glideTo(c, now = Date.now()) {
    const key = `${cur.key}|${c.period}`;
    if (!glide || glide.key !== key || Math.abs(c.left - glide.shown) > 12) { glide = { key, shown: c.left, at: now }; return c.left; }
    const dt = Math.min(0.25, Math.max(0, (now - glide.at) / 1000)), gap = Math.abs(glide.shown - c.left);
    if (c.left < glide.shown) glide.shown = Math.max(c.left, glide.shown - dt * (1 + gap / 1.5)); // (behind: always a little faster than the clock, so the gap closes)
    else if (c.state === 'stopped' && !c.running && c.left > glide.shown) glide.shown = Math.min(c.left, glide.shown + dt * (1 + gap / 1.5)); // (Real's clock stopped where the panel had run past it: back up to Real's number, smoothly)
    glide.at = now; return glide.shown;
  }
  /** Runs the live lines' clocks and projections — and the LIVE line's own clock — every frame while the panel is open on a live game:
   *  the clock as Real's own model has it run since the render (clockNow), so it stops when Real's clock stops. */
  function tickLive() {
    tickRaf = 0;
    if (!ui || !ui.body || !view.open || document.hidden || !cur.game || !isLive(cur.game)) return;
    const els = ui.body.querySelectorAll('.lt[data-t="1"]'), hc = ui.body.querySelectorAll('.gclk');
    if (!els.length && !hc.length) return;
    const c = pausedFor() > 0 || staleFor() > 0 ? null : clockNow();
    if (c && tickBase && c.period !== tickBase.period) { render(); return; } // (a new period: drawn afresh from Real's numbers)
    const zero = !c && tickBase && cur.game && endState(cur.game, cur.sport) === 'zero' && +cur.game.period === tickBase.period; // (a bare 0:00 — a free throw at the buzzer: the period's clock is out, not unknown)
    const shown = c ? glideTo(c) : zero ? 0 : null;
    const run = (c || zero) && tickBase ? Math.max(-12, tickBase.left - shown) : 0; // (a little below zero: the lines drawn from Real's newer number wait where the shown clock is)
    for (const el of els) {
      const d = el.dataset, x = tickAt(+d.s, +d.h, +d.m, run), lc = el.querySelector('.lc'), lp = el.querySelector('.lp');
      if (lc) lc.textContent = clockTxt(x.left);
      if (lp) lp.textContent = d.k === 'margin' ? `${d.w ? `${d.w} ` : ''}${fmtSigned(x.proj)}` : x.proj.toFixed(3);
    }
    if ((c || zero) && !(countsUp(cur.sport) && +cur.game.timeRemainingSeconds > 0)) for (const el of hc) el.textContent = countsUp(cur.sport) ? `${Math.min(+cur.game.period >= 2 ? 90 : 45, Math.floor(((+cur.game.period >= 2 ? 90 : 45) * 60 - shown) / 60))}'` : headClock(shown);
    if (typeof requestAnimationFrame === 'function') tickRaf = requestAnimationFrame(tickLive);
  }
  /** The LIVE line's clock as Real shows it: "5:40", "0:09.3" in the last minute. */
  const headClock = s => { const x = Math.max(0, s); return x < 60 ? `0:${(Math.floor(x * 10) / 10).toFixed(1).padStart(4, '0')}` : `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; };
  const startTick = () => { noteClock(); const l0 = cur.game ? periodLeft(cur.game, cur.sport) : null; tickBase = l0 != null ? { left: l0, period: +cur.game.period } : null; /* (Real's own number the lines were drawn from — 1.24.2: not an estimate at the read's moment, which a repeated read no longer matches) */ if (!tickRaf && typeof requestAnimationFrame === 'function') tickRaf = requestAnimationFrame(tickLive); };
  /** A row's edge: ✓ / ✗ / = once settled, otherwise the colour of its grade (the reading's own number — never a live %). */
  const rowTone = (t, done) => (done === 'won' ? ' s-won' : done === 'lost' ? ' s-lost' : done ? ' s-mid' : ` e-${confClass(shownConf(t)).slice(2)}`);
  /** 1.22 — a pick's one main risk (the picks step takes it from the reading, risk_clear = the chance it doesn't happen) — since 1.24 folded
   *  at the foot of its card and opened with a click (the user: "like a folded card to click on instead of hovering"); it stays open across
   *  the live re-renders (view.riskOpen, by `key`). One risk, one chance: a safer line shows the same number as its main line (more room
   *  changes what the risk does to the bet, not whether it happens). Live, the chance moves by the step the pick itself has taken
   *  since it was made (the probit step of its live price from the confidence of the row that priced it — liveOf's c0 when a newer
   *  reading prices the bet); settled: how it ended. extra: a line of its own, as HTML (Top picks: the card's live line). Readings before 1.22 have none. */
  const riskKey = (where, at, t, isProp) => `${where}|${at ?? ''}|${isProp ? 'P' : 'T'}|${shownText(t, isProp)}`;
  function riskHtml(t, st, extra = '', key = '') {
    const own = String(t?.risk || '').trim(), txt = own || String(t?.against || '').trim(), r0 = +t?.risk_clear; // (a reading from before 1.22 has no risk: the pick's own case against it, written with the reading)
    if (!txt && !extra) return '';
    const e = x => Math.min(0.99, Math.max(0.01, x)), c0 = (st && Number.isFinite(+st.c0) ? +st.c0 : shownConf(t)) / 100;
    const z = own && Number.isFinite(r0) && r0 > 0 && r0 < 100 ? zOf(e(r0 / 100)) : null;
    const made = z == null ? null : Math.round(e(phi(z)) * 100);
    const now = made != null && st && !st.done && Number.isFinite(st.p) && Number.isFinite(c0) && c0 > 0 ? Math.round(e(phi(z + zOf(e(st.p)) - zOf(e(c0)))) * 100) : null;
    const end = !txt ? '' : st?.done === 'won' ? 'The pick won — this didn\'t beat it.' : st?.done === 'lost' ? 'The pick lost.' : '';
    const name = own ? ((/^([A-Z0-9][^a-z:]{1,46}?):\s/.exec(own) || [])[1] || '') : '', open = !!key && view.riskOpen.has(key); // (the reading it comes from: "QUARTER SCORING")
    const mainTxt = !own && t?.promoted ? (t.player ? `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}` : teamPickTxt(t, false)) : ''; // (a safer line's case against was written about its main line)
    return `<div class="rkf${open ? ' open' : ''}"><button class="rkh" data-act="risk" data-k="${esc(key)}" aria-expanded="${open}">${txt ? `<b>${own ? 'Main risk' : mainTxt ? `Against the main line (${esc(mainTxt)})` : 'Against it'}</b>${name ? ` <span class="dim">· ${esc(name)}</span>` : ''}` : '<b>How it\'s going</b>'}<span class="cv"></span></button><div class="risk">${txt ? esc(txt) : ''}${made != null ? `<div class="rk2"><span class="${confClass(made)}">${made}%</span> that it doesn't happen${now != null && now !== made ? ` · <b>now <span class="${confClass(now)}">${now}%</span></b>` : ''}${end ? ` · ${end}` : ''}</div>` : end ? `<div class="rk2">${end}</div>` : ''}${extra ? `<div class="rk2">${extra}</div>` : ''}</div></div>`; // (the body, then the fold)
  }
  /** "won 9 of last 10" — how often this pick itself won in the player's recent games (see hitOf). */
  const hitTxt = (t, alt) => { const h = hitOf(t, alt), raw = String((alt ? t.alt_hit_rate : t.hit_rate) || '').trim(); return h ? `<span title="${h.logs ? 'Counted from his last games on Real: how often this exact pick would have won' : 'Claude\'s count of how often this pick would have won in his last games'}">won ${h.w} of last ${h.n}</span>${!alt && h.logs && /^\d+\/\d+$/.test(String(t.hit_venue || '')) ? ` · <span title="The same count over his games ${t.hit_at === 'home' ? 'at home' : 'away'} — where he plays this game">${esc(String(t.hit_venue).replace('/', ' of '))} ${t.hit_at === 'home' ? 'at home' : 'away'}</span>` : ''}` : raw ? `hit ${esc(raw)}` : ''; };
  /** The game's own projections on the Projections tab: the score by half / quarter / period, each side's team numbers
   *  (corners, cards, shots, threes, sacks…) and the reading's probability for the yes/no markets. Older readings have none. */
  function gameProjHtml(p, rec) {
    const names = namesOf(rec), an = names?.a?.[0] || 'Away', hn = names?.h?.[0] || 'Home', out = [];
    const r1 = v => { const x = Math.round(+v * 10) / 10; return Number.isFinite(x) ? String(x) : ''; };
    const pp = (p.period_points || []).filter(x => x && x.period && (Number.isFinite(+x.away) || Number.isFinite(+x.home))).slice(0, 12);
    if (pp.length) out.push(`<div class="tbl"><table><thead><tr><th>Score by part</th>${pp.map(x => `<th>${esc(x.period)}</th>`).join('')}<th>Final</th></tr></thead><tbody>${[['away', an], ['home', hn]].map(([k, nm]) => `<tr><td>${esc(nm)}</td>${pp.map(x => `<td>${esc(r1(x[k]))}</td>`).join('')}<td><b>${esc(r1(p.projected_points?.[k]))}</b></td></tr>`).join('')}</tbody></table></div>`);
    const ts = (p.team_stats || []).filter(x => x && x.stat && Number.isFinite(+x.value)), stats = [...new Set(ts.map(x => String(x.stat).toLowerCase()))].slice(0, 24);
    if (stats.length) {
      const of = (st, side) => ts.find(x => String(x.stat).toLowerCase() === st && names && sideIn(String(x.team || ''), names) === side);
      const cell = x => (x ? `<td${Number.isFinite(+x.low) && Number.isFinite(+x.high) && +x.high > +x.low ? ` title="likely ${r1(x.low)}–${r1(x.high)}"` : ''}>${esc(r1(x.value))}</td>` : '<td></td>');
      const rows = stats.map(st => { const a = of(st, 'a'), h = of(st, 'h'); return a || h ? `<tr><td>${esc(st)}</td>${cell(a)}${cell(h)}<td>${a && h ? esc(r1(+a.value + +h.value)) : ''}</td></tr>` : ''; }).join('');
      if (rows) out.push(`<div class="tbl"><table><thead><tr><th>Team numbers</th><th>${esc(an)}</th><th>${esc(hn)}</th><th>Both</th></tr></thead><tbody>${rows}</tbody></table></div>`);
    }
    const mr = (p.market_reads || []).filter(x => x && x.market && Number.isFinite(+x.probability)).slice(0, 20);
    if (mr.length) out.push(`<div class="tbl"><table><thead><tr><th>The reading's own chances</th><th></th></tr></thead><tbody>${mr.map(x => `<tr><td${x.basis ? ` title="${esc(x.basis)}"` : ''}>${esc(x.market)}</td><td><span>${Math.round(+x.probability)}%</span></td></tr>`).join('')}</tbody></table></div>`);
    return out.join('');
  }
  /** On the Results tab: the reading's own tables next to what happened — the score by part, team numbers, yes/no chances. */
  function tablesHtml(T, rec) {
    if (!T) return '';
    const names = namesOf(rec), an = names?.a?.[0] || 'Away', hn = names?.h?.[0] || 'Home', out = [];
    const r1 = v => String(Math.round(+v * 10) / 10), sg = v => `${v > 0 ? '+' : ''}${r1(v)}`, off = d => `<td class="${d > 0 ? 'under' : 'over'}">${sg(d)}</td>`;
    if ((T.parts || []).length) out.push(`<div class="sec">Score by part vs actual</div><div class="tbl"><table><thead><tr><th>Part</th><th>Projected <span class="dim">${esc(an)} – ${esc(hn)}</span></th><th>Actual</th><th>Total off by</th></tr></thead><tbody>${T.parts.map(x => `<tr><td>${esc(x.part)}</td><td>${r1(x.pa)} – ${r1(x.ph)}</td><td>${r1(x.aa)} – ${r1(x.ah)}</td>${off(x.pa + x.ph - x.aa - x.ah)}</tr>`).join('')}</tbody></table></div>`);
    const tm = (T.team || []).slice().sort((x, y) => Math.abs(y.projected - y.actual) / Math.max(1, y.actual, y.projected) - Math.abs(x.projected - x.actual) / Math.max(1, x.actual, x.projected)).slice(0, 30);
    if (tm.length) out.push(`<div class="sec">Team numbers vs actual <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:450">· biggest misses first</span></div><div class="tbl"><table><thead><tr><th>Team</th><th>Stat</th><th>Proj</th><th>Actual</th><th>Diff</th></tr></thead><tbody>${tm.map(x => `<tr><td>${esc(x.team)}</td><td>${esc(x.stat)}</td><td${x.low != null && x.high != null ? ` title="likely ${r1(x.low)}–${r1(x.high)}"` : ''}>${r1(x.projected)}</td><td>${r1(x.actual)}</td>${off(x.projected - x.actual)}</tr>`).join('')}</tbody></table></div>`);
    const rd = (T.reads || []).filter(x => x.result === 'yes' || x.result === 'no'), unk = (T.reads || []).length - rd.length;
    if (rd.length) out.push(`<div class="sec">Yes / no chances vs what happened</div><div class="tbl"><table><thead><tr><th>Question</th><th>Said</th><th>Happened</th></tr></thead><tbody>${rd.map(x => `<tr><td${x.actual ? ` title="${esc(x.actual)}"` : ''}>${esc(x.market)}</td><td>${Math.round(x.probability)}%</td><td class="${x.result === 'yes' ? 'over' : 'under'}">${x.result}</td></tr>`).join('')}</tbody></table></div>${unk ? `<div class="dim small">${unk} more could not be told from the final box.</div>` : ''}`);
    return out.join('');
  }
  /** "Safer: Over 64.5 81% (won 9 of last 10)" — the alt line under a pick. */
  const altTxt = t => { const a = t.alt_pick || t.alt_line; return a && +t.alt_confidence > 0 ? `Safer: ${t.alt_pick ? stateMark(pickState(t, cur.game, true)) : ''}<b>${esc(t.alt_pick ? teamPickTxt(t, true) : a)}</b> <span class="${confClass(t.alt_confidence)}">${Math.round(t.alt_confidence)}%</span>${hitTxt(t, true) ? ` (${hitTxt(t, true)})` : ''}` : ''; };
  /** The highest-probability picks in the game, alt lines included (one per market). */
  const minConf = () => Math.max(0, Math.min(95, +settings.minConf || 0));
  /** Picks worth showing: confident ones; a coin flip whose safer alt line is confident is shown as that alt; the rest are hidden (kept for grading).
   *  One row per bet (1.19.1): the same pick under another name, another rung of the same ladder and the other side of the same market
   *  are folded into the strongest row. A list that backs both sides of a spread is sure to "slip" whichever way the game goes, and
   *  three rungs of one ladder slip together and get counted three times. A half, quarter or period that was nearly over when an
   *  in-game reading was made isn't shown either. Folded picks stay saved and graded; the panel lists them under the picks.
   *  → { show, hidden, folded: [{ t, why: 'same' | 'rung' | 'side' | 'closing', into }], from: row → the saved pick it shows } */
  function sorted(list, T = minConf()) {
    const show = [], hidden = [], folded = [], from = new Map();
    const weak = f => !!f && !f.clear; // on the other side of an earlier pick, without a clear margin from the projection
    for (const t of list || []) {
      const row = +t.confidence >= T && !weak(t.flip) ? t : (t.alt_pick || t.alt_line) && +t.alt_confidence >= T && !weak(t.alt_flip) ? { ...t, promoted: true } : null;
      if (!row) { hidden.push(t); continue; }
      from.set(row, t);
      if (t.closing) folded.push({ t: row, why: 'closing', into: null }); else show.push(row);
    }
    const c = t => (t.promoted ? +t.alt_confidence : +t.confidence), seen = new Map(); let uniq = [];
    for (const t of show) { // word for word the same pick
      const k = `${normName(t.player || '')}|${String(t.market || '').toLowerCase().replace(/\(.*?\)|\balt\b/g, '').replace(/\s+/g, ' ').trim()}|${String(t.promoted ? t.alt_pick || t.alt_line : `${t.pick} ${t.line || ''}`).toLowerCase().replace(/\s+/g, ' ').trim()}`;
      const j = seen.get(k);
      if (j == null) { seen.set(k, uniq.length); uniq.push(t); continue; }
      const keep = c(t) > c(uniq[j]) ? t : uniq[j], drop = keep === t ? uniq[j] : t, row = { ...keep, rechecked: t.rechecked || uniq[j].rechecked };
      from.set(row, from.get(keep)); uniq[j] = row; folded.push({ t: drop, why: 'same', into: row });
    }
    const bet = t => (t.promoted ? t.alt_bet : t.bet) || null, groups = new Map(), out = new Set(); // the same bet in other words, on another line, or from the other side
    for (const t of uniq) { const b = bet(t); if (b && b.k) { if (!groups.has(b.k)) groups.set(b.k, []); groups.get(b.k).push(t); } }
    // a row is as strong as the best line it offers: its own, or its safer line when that is the same bet on the same side
    const top = t => (t.promoted ? c(t) : Math.max(c(t), (t.alt_pick || t.alt_line) && !weak(t.alt_flip) && t.bet && t.alt_bet && t.alt_bet.k === t.bet.k && t.alt_bet.d === t.bet.d ? +t.alt_confidence || 0 : 0));
    for (const rows of groups.values()) {
      if (rows.length < 2) continue;
      const best = rows.reduce((x, y) => (top(y) > top(x) ? y : x)), bb = bet(best);
      for (const t of rows) { if (t === best) continue; const b = bet(t); out.add(t); folded.push({ t, why: b.d !== bb.d ? 'side' : b.l != null && bb.l != null && b.l !== bb.l ? 'rung' : 'same', into: best }); }
    }
    uniq = uniq.filter(t => !out.has(t));
    return { show: uniq.sort((a, b) => c(b) - c(a)), hidden: hidden.sort((a, b) => b.confidence - a.confidence), folded, from };
  }
  /** (Not shown since 1.22 — no slipped box; kept as the rule fold_unit checks one row per bet with.) A pick has slipped when its chance has turned red: still open, now under 50% (more likely to lose than to win), after being 50%+
   *  when it was made — the rule the yellow box states. (The fresh-read trigger in liveCheck is separate: shown picks of the newest
   *  reading slipping 20+ points — SLIP_PTS.) */
  const SLIP_PTS = 20;
  const slipOf = (t, st) => !!st && !st.done && Math.round(st.p * 100) < TONE_RED * 100 && shownConf(t) >= TONE_RED * 100; // (by the % shown)
  const slippedOf = (p, rec) => shownOf(p).map(([t, isProp]) => ({ t, isProp, st: liveOf(t, isProp, rec) })).filter(x => slipOf(x.t, x.st));
  /** Under the picks: what was folded into another row, and why — nothing disappears without a word. */
  function foldedHtml(S, isProp) {
    const rows = (S?.folded || []).map(({ t, why, into }) => {
      const cf = shownConf(t), what = isProp ? `<b>${esc(t.player)}</b> <span class="dim">${esc(t.market)}</span> ${esc(t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`)}` : `<span class="dim">${esc(t.market)}</span> <b>${esc(teamPickTxt(t, t.promoted))}</b>`;
      const to = into ? esc(isProp ? `${into.player} ${into.promoted ? into.alt_line : `${into.pick === 'over' ? 'Over' : 'Under'} ${into.line}`}` : teamPickTxt(into, into.promoted)) : '';
      const safer = into && !into.promoted && (isProp ? into.alt_line : into.alt_pick) && +into.alt_confidence > shownConf(into) ? `, safer ${esc(isProp ? into.alt_line : teamPickTxt(into, true))} ${Math.round(into.alt_confidence)}%` : '';
      const txt = why === 'closing' ? `the ${esc(t.closing?.what || 'part of the game it is about')} was nearly over when this was read` : why === 'side' ? `the other side of ${to} (${shownConf(into)}%${safer}) — one side per market` : why === 'rung' ? `another line of the same bet as ${to} (${shownConf(into)}%)` : `the same bet as ${to}`;
      return `<div class="wrow">${what} <span class="dim">${cf}% — ${txt}</span></div>`; });
    return rows.length ? `<div class="watch"><div class="h">One row per bet · folded into a pick above, still saved and graded</div>${rows.join('')}</div>` : '';
  }
  const againstTxt = (t, isProp) => (t.against ? `<div class="why against">Against${t.promoted ? ` the main line (${esc(isProp ? `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}` : teamPickTxt(t, false))})` : ''}: ${esc(t.against)}</div>` : '');
  const calTxt = t => {
    const raw = t.promoted ? t.raw_alt_confidence : t.raw_confidence, c = t.promoted ? t.alt_confidence : t.confidence, held = t.promoted ? t.alt_cal_held : t.cal_held;
    const who = t.promoted && t.alt_auto ? 'Safer line was' : (t.promoted ? t.alt_against_own : t.against_own) ? 'Its projection gave' : 'Claude said';
    if (raw != null && Math.round(raw) !== Math.round(c)) return `<span class="caltag">${who} ${Math.round(raw)}% · track record → ${Math.round(c)}%${held != null && c > raw ? ' (no further: that\'s what its own projection supports)' : ''}</span> · `;
    return held != null ? `<span class="caltag" title="Picks rated like this have won more often than rated, so the track record would raise it — but a correction never lifts a pick past what its own projection supports.">Kept at ${Math.round(c)}% · the track record would raise it, its own projection supports ~${Math.round(held)}%</span> · ` : '';
  };
  const slotWord = sl => (sl === 'pre' ? 'pre-game' : sl === 'half' ? 'halftime' : 'earlier');
  /** "your 6-12 pick" / "your pre-game pick" — a flip saved by 1.21 knows the reading it goes against; older ones only the slot. */
  const flipWho = f => (f?.made ? (/^\d/.test(f.made) ? `${f.made}` : f.made) : slotWord(f?.slot));
  /** "Lowered from 66% — the projection, the score and the clock support about 60%" / "Capped at 88% — it still needs a goal". */
  const cutTxt = t => { const x = t.promoted ? t.alt_cut : t.cut; return !x ? '' : x.why === 'goal' ? `<b>Capped at ${Math.round(GOAL_CAP * 100)}%</b> (was ${x.from}%) — it still needs a goal, and a goal is never a sure thing · ` : `<b>Lowered from ${x.from}%</b> — the projection, the score and the clock support about ${x.sup}% · `; };
  /** A shown pick that takes the other side of one from an earlier reading says so. */
  const flipTxt = t => { const f = t.promoted ? t.alt_flip : t.flip; return f ? `<div class="why flip"><b>Goes against your ${flipWho(f)} pick ${esc(f.vs)}</b> (${f.conf}% then). Shown because the numbers clear it by a margin (about ${f.sup}%, and a switch needs ${FLIP_MIN}%+) — the earlier pick stays tracked below.</div>` : ''; };
  /** Picks left out because they take the other side of an earlier pick without a clear margin — listed, so nothing is hidden. */
  function leftOutHtml(list, isProp) {
    const T = minConf(), weak = f => !!f && !f.clear;
    const rows = (list || []).filter(t => (weak(t.flip) && +t.confidence >= T) || (weak(t.alt_flip) && (t.alt_pick || t.alt_line) && +t.alt_confidence >= T && !(+t.confidence >= T && !weak(t.flip)))).map(t => {
      const main = weak(t.flip) && +t.confidence >= T, f = main ? t.flip : t.alt_flip, c = Math.round(main ? t.confidence : t.alt_confidence);
      const what = isProp ? `<b>${esc(t.player)}</b> <span class="dim">${esc(t.market)}</span> ${esc(main ? `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}` : t.alt_line)}` : `<span class="dim">${esc(t.market)}</span> <b>${esc(teamPickTxt(t, !main))}</b>`;
      return `<div class="wrow">${what} <span class="dim">${c}% — the other side of your ${flipWho(f)} pick ${esc(f.vs)} (${f.conf}% then). ${f.sup == null ? 'The script can\'t price it' : `The numbers give it about ${f.sup}%`}: short of the ${FLIP_MIN}% a switch needs, so it isn't shown as a pick.</span></div>`; });
    return rows.length ? `<div class="watch"><div class="h">No chasing · left out: against an earlier pick without a clear margin</div>${rows.join('')}</div>` : '';
  }
  /** A bet's key — the question, the side, the line — from what tagBets saved, worked out again for a pick saved without it. */
  function betKeyOf(t, isProp, alt, names, sport, at) {
    let b = alt ? t?.alt_bet : t?.bet;
    if (b === undefined) { try { b = betOf(t, isProp, alt, names, sport); } catch { b = null; } }
    return b && b.k ? `${isProp ? 'P' : 'T'}|${b.k}|${b.d}|${b.l ?? ''}${restBet(b) ? `@${at ?? ''}` : ''}` : null; // (a rest-of-the-game bet: its reading's moment too)
  }
  /** The same bet across readings: its bet key, or — for a pick betOf leaves alone (overtime yes / no, a draw, to score, a clean sheet,
   *  a run in the 1st, a margin, race to…) — its own words, the way sorted() matches a pick word for word. Only for comparing readings
   *  (one row and one live number per bet, the slipped box); sorted()'s folding and the no-chasing check stay with betOf's caution. */
  function sameBetKey(t, isProp, alt, names, sport, at) {
    const k = betKeyOf(t, isProp, alt, names, sport, at);
    if (k) return k;
    const shown = isProp ? (alt ? t?.alt_line : `${t?.pick} ${t?.line ?? ''}`) : alt ? t?.alt_pick : t?.pick;
    if (!t || !shown) return null;
    const mk = String(t.market || '').toLowerCase().replace(/\(.*?\)|\balt\b/g, '').replace(/\s+/g, ' ').trim();
    const w = `${isProp ? 'P' : 'T'}|w|${normName(t.player || '')}|${mk}|${String(shown).toLowerCase().replace(/\s+/g, ' ').trim()}`;
    return /rest[\s-]+of|remaining|from[\s-]+now|\bnext\b/i.test(`${t.market} ${shown}`) ? `${w}@${at ?? ''}` : w; // (a "next goal" at 0-0 and at 1-0 are two bets)
  }
  /** One row per bet across the whole panel (1.21). Earlier readings' picks that the current reading also shows aren't listed again —
   *  the current row says when they were picked before — and a bet in more than one earlier reading is listed once, the latest.
   *  → { against: [{ e, rows }], earlier: [{ e, rows }], also: Map(row shown now → ['at 6-12 (70%)', …]), dup: count left out } */
  function earlierPlan(r, isProp, shownRows) {
    const names = namesOf(r), sport = r?.sport || cur.sport, shownKeys = new Map(), also = new Map(), seen = new Map(), counted = new Set();
    for (const t of shownRows || []) { const k = sameBetKey(t, isProp, !!t.promoted, names, sport, r?.at); if (k && !shownKeys.has(k)) shownKeys.set(k, t); }
    let dup = 0;
    const addAlso = (row, txt) => { const l = also.get(row) || []; if (!l.includes(txt)) l.push(txt); also.set(row, l); };
    const take = e => {
      const rows = [], en = namesOf(e) || names, when = e.live ? `at ${e.live.away}-${e.live.home}` : e.what;
      for (const t of isProp ? e.pred?.player_props || [] : e.pred?.team_picks || []) {
        const k = sameBetKey(t, isProp, !!t.promoted, en, sport, e.at);
        if (k && shownKeys.has(k)) { if (!counted.has(`${k}@${e.at}`)) { counted.add(`${k}@${e.at}`); addAlso(shownKeys.get(k), `${when} (${shownConf(t)}%)`); dup++; } continue; } // (the same reading in both lists: once)
        if (k && seen.has(k)) { const kept = seen.get(k); if (kept.at !== e.at) { addAlso(kept.t, `${when} (${shownConf(t)}%)`); dup++; } continue; } // the same bet from an older reading: named on the row kept (the same reading listed twice: once)
        if (k) seen.set(k, { t, at: e.at });
        rows.push(t);
      }
      return rows;
    };
    // the picks this reading goes against first (they're why it says so), then the earlier readings — each the latest first, so the copy
    // of a bet that is kept is the latest one (the one the card's "goes against your … pick" names)
    const latest = list => [...(list || [])].sort((x, y) => (+y.at || 0) - (+x.at || 0));
    const against = latest(r?.against).map(e => ({ e, rows: take(e) })), earlier = latest(r?.earlier).map(e => ({ e, rows: take(e) }));
    return { against, earlier, also, dup };
  }
  /** On an earlier pick: what the current reading has on the same question, when it's the other side or another line of it. */
  function nowTxt(t, isProp, e, shownRows, r) {
    const names = namesOf(r), sport = r?.sport || cur.sport, b = betObj(t, isProp, !!t.promoted, namesOf(e) || names, sport, e?.at, e?.live);
    if (!b) return '';
    for (const c of shownRows || []) {
      const rel = betRelation(b, betObj(c, isProp, !!c.promoted, names, sport, r?.at, r?.live));
      if (!rel || rel === 'same' || rel === 'rung') continue;
      const what = isProp ? (c.promoted ? c.alt_line : `${c.pick === 'over' ? 'Over' : 'Under'} ${c.line}`) : teamPickTxt(c, !!c.promoted);
      if (rel === 'against') return ` <span class="dim">· the latest reading takes the other side: <b>${esc(what)}</b> (${shownConf(c)}%)</span>`;
      const [lo, hi] = rel.mid, span = (x, y) => (x === y ? `${x}` : `${x}–${y}`);
      const both = rel.margin ? (lo >= 1 && Number.isFinite(hi) ? `${tkOf(names, 'h')} wins by ${span(lo, hi)}` : hi <= -1 && Number.isFinite(lo) ? `${tkOf(names, 'a')} wins by ${span(-hi, -lo)}` : lo === 0 && hi === 0 ? 'it ends level' : `the margin ends between ${lo} and ${hi} (home)`) : `it ends on ${span(lo, hi)}`;
      if (rel.side) return ` <span class="dim">· the latest reading takes the other side: <b>${esc(what)}</b> (${shownConf(c)}%) — both win only if ${esc(both)}</span>`;
      return ` <span class="dim">· the latest reading has ${esc(what)} (${shownConf(c)}%) — not the other side: both win if ${esc(both)}</span>`;
    }
    return '';
  }
  const earlierRow = (t, isProp, e, shownRows, r, plan) => { const l = plan?.also?.get(t); const st = liveOf(t, isProp, e); return `<div class="wrow"><span class="dim">${esc(isProp ? `${t.player} ${t.market}` : t.market)}</span> <b>${esc(isProp ? (t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`) : teamPickTxt(t, !!t.promoted))}</b> <span class="dim"><span class="${confClass(shownConf(t))}">${gradeHtml(shownConf(t))}</span>${l && l.length ? ` · also picked ${esc(l.join(', '))}` : ''}</span>${nowTxt(t, isProp, e, shownRows, r)}${trackHtml(t, isProp, e, st)}${riskHtml(t, st, '', riskKey('e', e?.at, t, isProp))}</div>`; };
  /** The earlier picks this reading takes the other side of — kept in view, still tracked live. */
  function againstHtml(r, isProp, plan = earlierPlan(r, isProp, []), shownRows = []) {
    const fin = !!cur.game && playedOut(cur.game);
    return (plan.against || []).map(({ e, rows }) => rows.length ? `<div class="earlier"><div class="h">Your ${esc(e.what)} picks this reading disagrees with${fin ? '' : ' · still tracked live'}</div>${rows.map(t => earlierRow(t, isProp, e, shownRows, r, plan)).join('')}</div>` : '').join('');
  }
  /** "Also picked at 6-12 (70%)": a bet the current reading shares with earlier ones is one row, which says so. */
  const alsoTxt = (t, plan) => { const l = plan?.also?.get(t); return l && l.length ? `<div class="why dim">Also picked earlier: ${esc(l.join(', '))}</div>` : ''; };
  function teamRow(t, plan = null) {
    const pk = t.promoted ? t.alt_pick : t.pick, c = t.promoted ? t.alt_confidence : t.confidence, st = liveOf(t, false);
    return `<div class="row${rowTone(t, st?.done || pickState(t, cur.game, !!t.promoted))}"><div class="pick"><span class="lbl">${stateMark(st?.done || pickState(t, cur.game, !!t.promoted))}${t.rechecked ? '<span class="badge2">2nd look</span>' : ''}<span class="dim">${esc(t.market)}${t.promoted ? ' · alt' : ''}</span><b>${esc(pickShown(t.market, pk))}</b></span><span class="conf ${confClass(c)}">${gradeHtml(c)}</span></div>${trackHtml(t, false, null, st)}${flipTxt(t)}<div class="why">${cutTxt(t)}${(t.promoted ? t.alt_against_own : t.against_own) ? `<b>Lowered from ${t.promoted ? t.alt_against_own : t.against_own}%</b> — Claude priced it against its own projection (${esc(t.projection)}), so it now matches the projection · ` : ''}${calTxt(t)}${t.promoted ? `Main line ${esc(pickShown(t.market, t.pick))} ${+t.confidence >= minConf() ? 'is held back — the other side of an earlier pick' : `is ${+t.confidence < UNLIKELY ? 'unlikely' : 'a coin flip'}`} (${Math.round(t.confidence)}%)${t.alt_auto ? ' · safer line worked out from the reading' : ''} · ` : altTxt(t) ? altTxt(t) + ' · ' : ''}${Number.isFinite(+t.projection) && !(t.promoted ? t.alt_against_own : t.against_own) && isTeamStatMarket(t.market || '') ? `Projects ${esc(t.projection)} · ` : ''}${esc(t.reason)}</div>${t.risk ? againstTxt(t, false) : ''}${alsoTxt(t, plan)}${riskHtml(t, st, '', riskKey('c', cur.data?.at, t, false))}</div>`;
  }
  function propRow(t, plan = null) {
    const c = t.promoted ? t.alt_confidence : t.confidence, st = liveOf(t, true);
    const line = t.promoted ? `<b>${esc(t.alt_line)}</b>` : `<span class="${t.pick === 'over' ? 'over' : 'under'}">${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}</span>`;
    return `<div class="row${rowTone(t, st?.done)}"><div class="pick"><span class="lbl">${stateMark(st?.done)}${t.rechecked ? '<span class="badge2">2nd look</span>' : ''}<b>${esc(t.player)}</b><span class="dim">${esc(t.market)}${t.promoted ? ' · alt' : ''}</span>${line}</span><span class="conf ${confClass(c)}">${gradeHtml(c)}</span></div>${trackHtml(t, true, null, st)}${flipTxt(t)}<div class="why">${cutTxt(t)}${(t.promoted ? t.alt_against_own : t.against_own) ? `<b>Lowered from ${t.promoted ? t.alt_against_own : t.against_own}%</b> — Claude priced it against its own projection, so it now matches the projection · ` : ''}${calTxt(t)}Projects ${esc(t.projection)}${t.promoted ? `${hitTxt(t, true) ? ` · ${hitTxt(t, true)}` : ''} · main line ${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)} ${+t.confidence >= minConf() ? 'is held back — the other side of an earlier pick' : `is ${+t.confidence < UNLIKELY ? 'unlikely' : 'a coin flip'}`} (${Math.round(t.confidence)}%)${t.alt_auto ? ', safer line worked out from the projection range' : ''}` : `${hitTxt(t, false) ? ` · ${hitTxt(t, false)}` : ''}${altTxt(t) ? ' · ' + altTxt(t) : ''}`} · ${esc(t.reason)}</div>${t.risk ? againstTxt(t, true) : ''}${alsoTxt(t, plan)}${riskHtml(t, st, '', riskKey('c', cur.data?.at, t, true))}</div>`;
  }
  /** Picks from earlier in-game readings that a newer update replaced — you may already have gone with them — still tracked live.
   *  One row per bet: what the current reading also shows, or an even later reading already listed, isn't repeated. */
  function earlierHtml(r, isProp, plan = earlierPlan(r, isProp, []), shownRows = []) {
    const fin = !!cur.game && playedOut(cur.game);
    return (plan.earlier || []).map(({ e, rows }) => rows.length ? `<div class="earlier"><div class="h">Earlier picks · ${esc(e.what)}${e.live && !/\d+-\d+/.test(String(e.what || '')) ? ` at ${esc(e.live.away)}-${esc(e.live.home)}` : ''}${fin ? '' : ' · tracked live'}</div>${rows.map(t => earlierRow(t, isProp, e, shownRows, r, plan)).join('')}</div>` : '').join('')
      + (plan.dup ? `<div class="dim small msg">${plan.dup} earlier pick${plan.dup > 1 ? 's are' : ' is'} the same bet as one above — one row per bet, which says when it was also picked.</div>` : '');
  }
  /** Under this a pick is "unlikely" (the reading leans the other way), not a coin flip — on the rows and in the watch list. */
  const UNLIKELY = 45;
  /** Coin-flip main lines aren't thrown away: they sit on a watch list. mode: 'promise' — the reading the halftime look will recheck,
   *  before it has; 'half' — the halftime look itself (its coin flips were rechecked); '' — any other reading. */
  function watchHtml(list, isProp, mode = '') {
    const shownAlt = t => (t.alt_pick || t.alt_line) && +t.alt_confidence >= minConf() && !(t.alt_flip && !t.alt_flip.clear); // its safer line is a row above
    const heldB = heldReadings(cur.preds, 'live').filter(x => x.rec !== cur.data && (+x.rec.at || 0) < (+cur.data?.at || 0)).flatMap(({ rec }) => shownOf(rec.pred).filter(([, ip]) => ip === isProp).map(([t]) => ({ b: betObj(t, isProp, !!t.promoted, namesOf(rec), rec.sport, rec.at, rec.live), ps: isProp ? null : whoSide(t, !!t.promoted, namesOf(rec), rec.sport) }))).filter(x => x.b || x.ps);
    const againstHeld = t => { const b = betObj(t, isProp, false, namesOf(cur.data), cur.data?.sport || cur.sport, cur.data?.at, cur.data?.live), ps = isProp ? null : whoSide(t, false, namesOf(cur.data), cur.data?.sport || cur.sport); return heldB.some(x => (x.b && b ? againstRel(betRelation(x.b, b)) : !!x.ps && !!ps && x.ps.key === ps.key && x.ps.dir !== ps.dir)); };
    const keep = (list || []).filter(t => !t.flip && !shownAlt(t) && !againstHeld(t));
    const LOW = Math.min(UNLIKELY, minConf()), flips = keep.filter(t => +t.confidence >= LOW && +t.confidence < minConf()), unlikely = keep.filter(t => Number.isFinite(+t.confidence) && +t.confidence < LOW);
    if (!flips.length && !unlikely.length) return '';
    const line = t => (isProp ? `<b>${esc(t.player)}</b> <span class="dim">${esc(t.market)}</span> ${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}` : `<span class="dim">${esc(t.market)}</span> <b>${esc(teamPickTxt(t, false))}</b>`);
    const instead = t => ((t.alt_pick || t.alt_line) && +t.alt_confidence >= minConf() && !(t.alt_flip && !t.alt_flip.clear) ? ` → showing ${esc(t.alt_pick || t.alt_line)} (${Math.round(t.alt_confidence)}%) instead` : ' → no confident version yet');
    const other = t => (t.flip ? ` · the other side of your ${flipWho(t.flip)} pick ${esc(t.flip.vs)} (${t.flip.conf}% then)` : ''); // no chasing: a coin flip against an earlier pick says so
    return (flips.length ? `<div class="watch"><div class="h">${mode === 'half' ? `Still coin flips after the second look (${LOW}–${minConf() - 1}%)` : mode === 'promise' ? `Halftime watch · coin flips (${LOW}–${minConf() - 1}%) get a second look at halftime` : `Coin flips (${LOW}–${minConf() - 1}%)`}</div>${flips.map(t => `<div class="wrow">${line(t)} <span class="dim"><span class="${confClass(t.confidence)}">${gradeHtml(t.confidence)}</span>${instead(t)}${other(t)}</span>${riskHtml({ ...t, promoted: false }, null, '', riskKey('w', cur.data?.at, { ...t, promoted: false }, !!t.player))}</div>`).join('')}</div>` : '')
      + (unlikely.length ? `<div class="watch"><div class="h">Unlikely · under ${LOW}%</div>${unlikely.map(t => `<div class="wrow">${line(t)} <span class="dim"><span class="${confClass(t.confidence)}">${gradeHtml(t.confidence)}</span>${t.rechecked ? ' · an earlier pick, rechecked' : ''}${other(t)}</span>${riskHtml({ ...t, promoted: false }, null, '', riskKey('w', cur.data?.at, { ...t, promoted: false }, !!t.player))}</div>`).join('')}</div>` : '');
  }
  /** Where a finished game's review stands, for the panel's FINAL line. */
  function reviewTxt(r) {
    const at = t => esc(new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    if (r.gradeGaveUp) return 'Claude\'s review of this game couldn\'t be made — Real didn\'t answer for the game (the 🔧 log says so)';
    if ((r.gradeFails || 0) >= 3) return 'Claude\'s review of this game couldn\'t be made — its answer couldn\'t be read (the 🔧 log says so)';
    if (!settings.learn || !settings.apiKey) return 'Claude\'s review of the game follows when learning is on';
    if (gv('gradingOffKey', '') && gv('gradingOffKey', '') === keyPrint(settings.apiKey)) return 'Reviews are paused: Anthropic refused the API key — they start again when the key works (⚙)';
    if (r.retryAt > Date.now()) return r.retryWhy === 'real' ? `Real didn't answer for the game — the review is tried again on its own around ${at(r.retryAt)}` : r.retryWhy === 'suspended' ? 'The game was suspended — it\'s reviewed once Real says it\'s finished' : `Claude's review of the game didn't go through — it's tried again on its own around ${at(r.retryAt)}`;
    if (spend() >= (+settings.dailyBudget || 0)) return 'Claude\'s review of the game waits for tomorrow\'s budget';
    return 'Claude\'s review of the game follows on its own, once Real\'s final numbers have settled (about 20 minutes)';
  }
  /** Which watch-list heading a reading gets: its coin flips are rechecked by the halftime look only when it is the reading that look
   *  starts from (pre-game, else the first live one) and the look hasn't happened; the halftime reading's own are "after the second look". */
  const watchMode = r => (r?.kind === 'half' ? 'half' : !realHalf(cur.preds?.half) && r && r.at === (cur.preds?.pre || cur.preds?.live)?.at && !(cur.game && isEnded(cur.game)) && settings.auto && spend() < (+settings.dailyBudget || 0) ? 'promise' : ''); // (a look that can come: the game not over, automatic readings on, budget left)
  /** The highest-probability picks of a reading, alt lines included, one per market: [{ t, isProp, alt, c }] — from the rows the
   *  panel shows (one per bet), so a pick folded into another, or held back as chasing, can't top the list either. */
  function topPicks(p, max = 5) {
    const all = [], weak = f => !!f && !f.clear;
    for (const [list, isProp] of [[p?.team_picks, false], [p?.player_props, true]]) for (const t of sorted(list).show) {
      const k = isProp ? 'p' + t.player + t.market : 'g' + t.market;
      if (!t.promoted) all.push({ k, t, isProp, alt: false, c: +t.confidence });
      if ((isProp ? t.alt_line : t.alt_pick) && +t.alt_confidence > 0 && !weak(t.alt_flip)) all.push({ k, t, isProp, alt: true, c: +t.alt_confidence });
    }
    const seen = new Set(), top = [];
    for (const x of all.filter(x => Number.isFinite(x.c) && x.c < 97 && x.c >= minConf()).sort((a, b) => b.c - a.c)) { if (seen.has(x.k)) continue; seen.add(x.k); top.push(x); if (top.length >= max) break; }
    return top;
  }
  /** What a pick needs from the game, as tags, so picks that all lean on the same outcome can be told apart from a spread-out list:
   *  'low' / 'high' (few or many goals / points), 'a' / 'h' (that side having a good game), 'draw', or a stat ("corners low").
   *  Player props only count when the stat IS the score (goals, points, touchdowns, runs): a shots or passes prop goes its own way. */
  const SCORE_PROP = /\bgoals?\b|goal ?scorer|to score|\bpoints\b|\bpts\b|\bpra\b|touchdowns?|\btds?\b|\bruns?\b|\brbis?\b|home runs?|total bases/i;
  function leanOf(t, isProp, alt, names, playerSide) {
    const tags = new Set();
    if (isProp) {
      const mk = String(t.market || ''), txt = alt ? String(t.alt_line || '') : '';
      if (!SCORE_PROP.test(mk) || /against|allowed|conceded|shots? on|\bsog\b|\bsot\b|kicks?|line ?drives?/i.test(mk)) return tags;
      const over = /under/i.test(txt) ? false : /over|\+/i.test(txt) ? true : t.pick !== 'under';
      tags.add(over ? 'high' : 'low');
      const sd = over && playerSide ? playerSide(t.player) : null; if (sd) tags.add(sd);
      return tags;
    }
    const pick = String((alt ? t.alt_pick : t.pick) || ''), mk = String(t.market || ''), both = `${mk} ${pick}`.toLowerCase();
    const over = /\bover\b|^o\s?\d/i.test(pick), under = /\bunder\b|^u\s?\d/i.test(pick), stat = countsOf(t);
    if (stat) { if (over || under) tags.add(`${String(t.counts && t.counts !== 'other' ? t.counts : (mk.match(/corners?|cards?|shots on (target|goal)|shots|hits|sacks?|touchdowns?|threes|rebounds?|assists?|turnovers?|fouls?/i) || ['that stat'])[0]).toLowerCase()} ${over ? 'high' : 'low'}`); return tags; }
    const tm = teamOf(t, names), side = tm !== undefined && tm !== null ? tm : sideIn(pick, names) || sideIn(mk, names) || null;
    if (/both teams|btts/.test(both)) { tags.add(/\bno\b/i.test(pick) ? 'low' : 'high'); return tags; }
    if (/clean sheet|win to nil|to nil\b/.test(both)) { tags.add('low'); if (side) tags.add(side); return tags; }
    if (over || under) { tags.add(over ? 'high' : 'low'); if (over && side) tags.add(side); return tags; }
    if (/^(the )?(draw|tie)\b(?!\s*no bet)/i.test(pick)) { tags.add('draw'); return tags; }
    if (side) tags.add(side);
    return tags;
  }
  /** When most of the top picks lean on the same outcome, one thing going wrong sinks them together — say so.
   *  Returns null, or { tag, n, of, txt, hit: [indexes of the picks that share it] }: at least 3 picks and 60% of the list. */
  function leanFlag(top, rec) {
    if (!top || top.length < 3) return null;
    const names = namesOf(rec), sport = rec?.sport || '';
    const teamOfPlayer = new Map((rec?.pred?.player_projections || []).map(pl => [normName(pl.player), sideIn(String(pl.team || ''), names)]));
    const playerSide = nm => teamOfPlayer.get(normName(nm)) || null;
    const tagsOf = top.map(x => leanOf(x.t, x.isProp, x.alt, names, playerSide)), count = {};
    for (const tg of tagsOf) for (const k of tg) count[k] = (count[k] || 0) + 1;
    const best = Object.entries(count).sort((x, y) => y[1] - x[1] || (x[0] === 'low' || x[0] === 'high' ? -1 : 1))[0];
    if (!best || best[1] < 3 || best[1] < 0.6 * top.length) return null;
    const [tag, n] = best, of = top.length, who = `${n === of ? `All ${n}` : `${n} of these ${of}`}`;
    const unit = sport === 'soccer' || sport === 'nhl' ? 'goal' : /mlb|ncaabb/.test(sport) ? 'run' : /nfl|ncaaf/.test(sport) ? 'touchdown' : null; // basketball has no single score that changes a game
    const txt = tag === 'low' ? `${who} need a low-scoring game — ${unit ? `one early ${unit} hurts them all at once` : 'a fast, high-scoring game hurts them all at once'}.`
      : tag === 'high' ? `${who} need ${unit ? unit + 's' : 'points'} — a slow, tight game hurts them all at once.`
      : tag === 'a' || tag === 'h' ? `${who} lean on ${tkOf(names, tag)} having a good game — if ${tkOf(names, tag)} struggle, they go together.`
      : tag === 'draw' ? `${who} need a level game.`
      : `${who} lean on ${/ low$/.test(tag) ? 'few' : 'plenty of'} ${tag.replace(/ (low|high)$/, '')} — they win or lose together.`;
    return { tag, n, of, txt, hit: tagsOf.map((tg, i) => (tg.has(tag) ? i : -1)).filter(i => i >= 0) };
  }
  function topHtml(p, rec) {
    const top = topPicks(p);
    if (!top.length) return '';
    let flag = null;
    try { flag = leanFlag(top, rec || cur.data); } catch (e) { noteOnce('Top-picks check crashed', errLine(e)); }
    const live = !!cur.game && (isLive(cur.game) || playedOut(cur.game)); // live, or over: each top pick shows where it stands, or how it finished
    const label = x => { const t = x.t; return x.isProp
      ? `<b>${esc(t.player)}</b><span class="dim">${esc(t.market)}${x.alt ? ' · alt' : ''}</span>${x.alt ? `<b>${esc(t.alt_line)}</b>` : `<span class="${t.pick === 'over' ? 'over' : 'under'}">${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}</span>`}`
      : `<span class="dim">${esc(t.market)}${x.alt ? ' · alt' : ''}</span><b>${esc(teamPickTxt(t, x.alt))}</b>`; };
    const row = (x, i) => {
      const st = live ? liveOf({ ...x.t, promoted: x.alt }, x.isProp, rec) : null, done = st?.done, tone = done ? toneClass(liveTone(st)) : confClass(x.c);
      const chip = done ? `<span class="chip ${tone}" title="${esc(st.txt)}">${doneWord(done)}</span>` : ''; // (settled: how it finished; open: its grade — never a live %)
      const liveLine = !st || done ? '' : st.nums && cur.game && isLive(cur.game) && !playedOut(cur.game) ? `Live: ${liveNumsHtml(st.nums)}` : esc(`Live: ${st.txt}`); // (the card's own line, running with it)
      return `<div class="row"><span class="rk">${i + 1}</span><div class="pick"><span class="lbl">${label(x)}${flag && flag.hit.includes(i) ? '<span class="leandot" title="Leans on the same outcome as the others marked like this">●</span>' : ''}</span>${chip}<span class="conf ${confClass(x.c)}">${gradeHtml(x.c)}</span></div><div class="cbar ${tone}"><i style="width:${Math.max(2, Math.min(100, Math.round(done ? (done === 'won' ? 100 : done === 'push' || done === 'void' ? 50 : 2) : x.c)))}%"></i></div>${x.isProp && hitTxt(x.t, x.alt) ? `<div class="why">${hitTxt(x.t, x.alt)}</div>` : ''}${riskHtml({ ...x.t, promoted: x.alt }, st, liveLine, riskKey('top', rec?.at, { ...x.t, promoted: x.alt }, x.isProp))}</div>`;
    };
    return `<div class="best"><div class="h">Top picks <span>· highest probability (alt lines included)</span></div>${flag ? `<div class="warn lean"><b>⚠ Same bet, ${flag.n} times:</b> ${esc(flag.txt)}</div>` : ''}${top.map(row).join('')}</div>`;
  }
  /** Every item when the list is short; otherwise the first few and how many more there are — never a count that doesn't match the list. */
  const andMore = (items, max = 6) => (items.length > max ? [...items.slice(0, max - 1), `and ${items.length - max + 1} more`] : items);
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };

  function mount() {
    if (host && document.documentElement.contains(host)) return;
    host = document.createElement('div');
    host.id = 'real-predictor';
    root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>${CSS}</style><div class="wrap"><div class="card"><div class="head"></div><div class="body"></div></div></div>`;
    ui = { head: root.querySelector('.head'), body: root.querySelector('.body'), card: root.querySelector('.card') };
    ui.head.addEventListener('click', e => { if (e.target.closest('[data-act]')) return; view.open = !view.open; settings.open = view.open; saveSettings(); render(); });
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    // a risk box opens below its pick, or above it when the pick sits near the bottom of the panel (the box would be cut off there)
    (document.body || document.documentElement).appendChild(host);
  }
  function unmount() { host?.remove(); host = null; }

  // state of the game on screen
  const cur = { key: null, gameId: null, sport: null, watch: null, phase: 'idle', step: '', error: '', data: null, game: null, preds: emptyPreds() };
  diagWhere = () => `${cur.sport || ''} ${cur.data?.label || latestRec(cur.preds)?.label || ''}${cur.game && isLive(cur.game) ? ` (live ${cur.game.awayTeamScore ?? 0}-${cur.game.homeTeamScore ?? 0}, P${cur.game.period ?? '?'} ${cur.game.timeRemainingMinutes ?? ''}:${String(cur.game.timeRemainingSeconds ?? '').padStart(2, '0')})` : ''}`.trim();

  function headHtml() {
    const dotCls = cur.phase === 'busy' ? 'busy' : cur.phase === 'error' ? 'err' : cur.phase === 'done' ? (pausedFor() > 0 || staleFor() > 0 ? 'paused' : 'done') : 'off';
    let title = 'Real Predictor';
    const p = cur.data?.pred;
    const gd = cur.data?.graded;
    if (cur.phase === 'done' && gd && !gd.void) title = `Went ${gd.shown ? `${gd.shown.wins}-${gd.shown.losses}` : `${gd.wins}-${gd.losses}`} · ${esc(cur.data.label || '')}`;
    else if (cur.phase === 'done' && p?.winner) title = `${esc(p.winner.team)} ${Math.round(p.winner.win_probability)}% · ${esc(p.winner.projected_score)}`;
    else if (cur.phase === 'busy') title = esc(stepTxt() || 'Working…');
    else if (cur.phase === 'ended') title = 'Game is over — no new prediction';
    else if (cur.phase === 'nokey') title = 'Add your Claude API key';
    else if (cur.phase === 'error') title = 'Prediction failed';
    else if (cur.phase === 'ready') title = 'Prediction ready to run';
    return `<span class="dot ${dotCls}"></span><b>${title}</b><span class="sp"></span><button class="pin ${settings.pinned ? 'on' : ''}" data-act="pin" title="${settings.pinned ? 'Pinned: stays on screen on every Real page. Click to unpin.' : 'Pin: keep this panel on screen on every Real page'}">📌</button><span class="dim small">${view.open ? '▾' : '▸'}</span>`;
  }

  function tileHtml(k, v, c) { return `<div class="tile"><div class="k">${esc(k)}</div><div class="v">${v}</div>${Number.isFinite(+c) && +c > 0 ? `<div class="bar ${confClass(+c)}"><i style="width:${Math.min(100, Math.round(+c))}%"></i></div>` : ''}</div>`; }

  /** A game page whose game can't be told (see gameByTitle). */
  const UNSEEN_TXT = 'Real opened this game from its own cache without loading it, so the panel can\'t tell which game it is. Reload the page (F5) and it picks it up.';
  const UNSIGNED_TXT = 'Real opened this game from its own cache and hasn\'t signed this page in yet, so the panel can\'t look the game up. Click Real\'s Feed or Game tab (or reload the page) — the panel then finds the game by itself.';
  /** Real's own reader found, but Real refused it since its last answer (1.23.7): Real isn't signing this tab in — a reload alone won't do. */
  const readerRefused = () => !!realFn && clientOff > clientOkAt;
  const READER_NO_TXT = 'Real is refusing the panel\'s reads on this tab — check you\'re still signed in to Real, then reload the page (F5). The panel carries on by itself once Real answers.';
  /** What the panel is doing — unless it is waiting for a sign-in it can't get on this tab (a late start: only a reload helps). */
  const stepTxt = () => (cur.waitSign && readerRefused() ? 'Real is refusing the panel\'s reads — check you\'re signed in to Real' : cur.waitSign && lateSeen ? 'Can\'t read Real on this tab — reload the page (F5)' : cur.step);
  const unseenTxt = () => (cur.unseen?.noSign ? (readerRefused() ? `Real opened this game from its own cache. ${READER_NO_TXT}` : lateSeen ? `Real opened this game from its own cache. ${lateTxt('look the game up')}` : UNSIGNED_TXT) : UNSEEN_TXT);
  /* 1.24 — the Projections tab: tap a player for his props (the reading's, as the Props tab has them), or — when the reading has none for him —
   * the lines a market would list, priced by the panel from this reading's own projection of him (propChance, the same arithmetic that
   * checks Claude's prop confidences): the main line next to his projection, then ladder rungs like Real's "25+". The panel's own lines,
   * not Real's; no odds; not saved as picks nor graded. Live, a rung he has already reached says so; at the final every line says how it went. */
  const OWN_MARKETS = { // [market as PROP_STATS reads it, ladder step, counted one at a time?]
    hoops: [['Points', 5, 0], ['Rebounds', 2, 1], ['Assists', 2, 1], ['Made Threes', 1, 1], ['Steals', 1, 1], ['Blocks', 1, 1], ['Pts + Reb + Ast', 5, 0], ['Pts + Reb', 5, 0], ['Pts + Ast', 5, 0], ['Reb + Ast', 2, 0]],
    football: [['Passing Yards', 25, 0], ['Passing Touchdowns', 1, 1], ['Completions', 5, 0], ['Interceptions', 1, 1], ['Rushing Yards', 10, 0], ['Rushing Attempts', 5, 0], ['Receptions', 1, 1], ['Receiving Yards', 10, 0], ['Anytime Touchdown', 1, 1], ['Tackles + Assists', 2, 0], ['Sacks', 1, 1]],
    nhl: [['Goals', 1, 1], ['Assists', 1, 1], ['Points', 1, 1], ['Shots on Goal', 1, 1], ['Blocked Shots', 1, 1], ['Hits', 1, 1], ['Saves', 5, 0], ['Goals Against', 1, 1]],
    soccer: [['Goals', 1, 1], ['Assists', 1, 1], ['Shots', 1, 1], ['Shots on Target', 1, 1], ['Passes', 10, 0], ['Tackles', 1, 1], ['Saves', 1, 1]],
    baseball: [['Hits', 1, 1], ['Total Bases', 1, 0], ['Home Runs', 1, 1], ['RBIs', 1, 1], ['Runs', 1, 1], ['Hits + Runs + RBIs', 1, 1], ['Stolen Bases', 1, 1], ['Strikeouts', 1, 1], ['Outs Recorded', 3, 0], ['Earned Runs', 1, 1], ['Hits Allowed', 1, 1], ['Walks', 1, 1]],
  };
  // a pitcher (he has innings pitched) gets what he records and allows, a batter what he does at the plate (strikeouts and walks: either);
  // a batter's "Hits" never falls back to a pitcher's hits-allowed column
  const OWN_PITCHER = new Set(['Outs Recorded', 'Earned Runs', 'Hits Allowed']), OWN_BATTER = new Set(['Hits', 'Total Bases', 'Home Runs', 'RBIs', 'Runs', 'Hits + Runs + RBIs', 'Stolen Bases']), OWN_BATTER_ONLY = { Hits: [['h/ab'], ['hits']] };
  const OWN_FAMILY = { nba: 'hoops', wnba: 'hoops', ncaam: 'hoops', ncaaw: 'hoops', nfl: 'football', ncaaf: 'football', nhl: 'nhl', soccer: 'soccer', mlb: 'baseball', ncaabb: 'baseball' };
  /** Two names for the same player: the same last name, the same first letter, and first names that don't differ (Jalen ≠ Jaylin). */
  const samePl = (a, b) => { const x = normName(a).split(' '), y = normName(b).split(' '); return !!x.length && x[x.length - 1] === y[y.length - 1] && (x[0] || '')[0] === (y[0] || '')[0] && sameFirst(x[0], y[0]); };
  /** The panel's own lines for one player: [{ market, proj, lines: [{ txt, line, over, c, mark }] }]. */
  function ownLines(pl, sport, rec) {
    const fam = OWN_FAMILY[sport]; if (!fam) return [];
    const by = {}; for (const x of Array.isArray(pl.stats) ? pl.stats : Object.entries(pl.stats || {}).map(([stat, value]) => ({ stat, value }))) if (x && x.stat) by[String(x.stat).toLowerCase()] = x;
    const at = pl.at || {}, liveRead = !!rec?.live, rf = (() => { try { return rangeFactor(getLearn(sport)); } catch { return 1; } })();
    const b = cur.liveBox ? findBox(cur.liveBox, pl.player) : null, over0 = cur.game && playedOut(cur.game);
    const out = [], used = new Set(), pitcher = 'ip' in by;
    const outs = v => { const [w, f] = String(v ?? '').split('.'); return Number.isFinite(+w) ? +w * 3 + (+(f || 0) || 0) : NaN; }; // (innings pitched as outs: 6.2 → 20)
    for (const [market, step, counted] of OWN_MARKETS[fam]) {
      if (fam === 'baseball' && (pitcher ? OWN_BATTER.has(market) : OWN_PITCHER.has(market))) continue;
      const ps = PROP_STATS.find(([re]) => re.test(market)); if (!ps) continue;
      let got = null;
      for (const labs of OWN_BATTER_ONLY[market] && fam === 'baseball' ? OWN_BATTER_ONLY[market] : ps[1]) { // the projection for this market, from his own columns (the first set of labels he has)
        let v = 0, vr = 0, a0 = 0, ok = true;
        for (const l of labs) { const [lab, idx] = l.split('#'), x = by[lab] || (lab === 'goal' ? by.g : null); if (!x) { ok = false; break; }
          const conv = q => (idx === 'outs' ? outs(q) : +q), val = idx === '2' ? +x.att : conv(x.value); if (!Number.isFinite(val)) { ok = false; break; } v += val;
          const lo = conv(x.low), hi = conv(x.high), sd = Number.isFinite(lo) && Number.isFinite(hi) && hi > lo ? (hi - lo) / 2.563 : null; vr = vr == null || sd == null ? null : vr + sd * sd;
          // (his number at the reading's moment, as Real's box had it: the made part of "7/15", or innings as outs)
          const a = at[lab] == null ? null : idx === 'outs' ? outs(at[lab]) : (parseStat(at[lab]) || [])[idx === '2' ? 1 : 0]; a0 += Number.isFinite(+a) ? +a : 0; }
        if (ok) { got = { v, sd: vr == null ? null : Math.sqrt(vr) * (labs.length > 1 ? 1.2 : 1), at0: a0, key: labs.join('+') }; break; }
      }
      if (!got || !(got.v > 0) || used.has(got.key)) continue; // (a pitcher's "Hits" and "Hits Allowed" are one line: listed once)
      used.add(got.key);
      const sd = got.sd ? got.sd * rf : null, t = { projection: got.v, range_low: sd ? got.v - 1.2816 * sd : undefined, range_high: sd ? got.v + 1.2816 * sd : undefined, at0: liveRead ? got.at0 : 0 };
      const count = !!counted && got.v - t.at0 <= 12 && (!liveRead || pl.at != null || !sd); // (an in-game reading without his numbers then: the range covers the final total)
      const ch = (line, over) => { const q = propChance(t, line, over, count); return q == null ? null : Math.round(100 * Math.min(0.99, Math.max(0.01, q))); };
      const have = b ? propValue(b, market) : null, mk = (L, over) => (have == null ? '' : over0 ? ((over ? have > L : have < L) ? 'won' : 'lost') : over && have > L ? 'won' : !over && have > L ? 'lost' : '');
      const lines = [], spread = sd || Math.sqrt(Math.max(1, got.v)), L0 = Math.floor(got.v) + 0.5;
      if (!(counted && got.v < 1)) { const o = ch(String(L0), true); if (o != null) lines.push(o >= 50 ? { txt: `Over ${L0}`, line: L0, over: true, c: o, mark: mk(L0, true) } : { txt: `Under ${L0}`, line: L0, over: false, c: 100 - o, mark: mk(L0, false) }); }
      for (let k = Math.max(step, Math.ceil((got.v - 3 * spread) / step) * step); k <= got.v + 3 * spread && lines.length < 6; k += step) {
        if (k - 0.5 === L0) continue; const c = ch(`${k}+`, true); if (c != null && c >= 10 && c <= 95) lines.push({ txt: `${k}+`, line: k - 0.5, over: true, c, mark: mk(k - 0.5, true) });
      }
      if (lines.length) out.push({ market, proj: Math.round(got.v * 10) / 10, lines });
    }
    return out;
  }
  /** What opens under a player on the Projections tab. */
  function playerPropsHtml(pl, p, rec) {
    const sport = rec?.sport || cur.sport, mine = (p.player_props || []).filter(t => samePl(t.player, pl.player));
    if (mine.length) {
      const so = sorted(p.player_props || []), shown = new Map(so.show.filter(t => t.player).map(t => [so.from.get(t) || t, t])), folded = new Map(so.folded.map(f => [so.from.get(f.t) || f.t, f]));
      return `<div class="dim small">His props in this reading:</div>` + mine.map(t => {
        const row = shown.get(t), st = liveOf(row || t, true, rec), shownT = row || t, c = shownConf(shownT);
        const f = folded.get(t), alt = !!(row?.promoted || f?.t?.promoted), cc = shownConf(row || f?.t || t);
        const what = row ? (row.promoted ? 'safer line' : 'pick') : f ? (f.why === 'closing' ? `left out: the ${esc(t.closing?.what || 'part of the game it is about')} was nearly over when read` : `folded into ${esc(f.into ? shownText(f.into, true) : 'another row')}`) : cc < UNLIKELY ? 'unlikely' : cc < minConf() ? 'coin flip' : 'not shown';
        const line = alt ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`;
        return `<div class="pp">${stateMark(st?.done)}<span class="mk">${esc(t.market)}</span><b>${esc(line)}</b> <span class="${confClass(row ? c : cc)}">${gradeHtml(row ? c : cc)}</span> <span class="dim">· ${what} · projects ${esc(t.projection)}${hitTxt(t, alt) ? ` · ${hitTxt(t, alt)}` : ''}</span></div>`;
      }).join('');
    }
    const own = ownLines(pl, sport, rec);
    if (!own.length) return '<div class="dim small">No props in this reading for him, and no lines the panel can price from his projection.</div>';
    return `<div class="dim small">No props in this reading for him — lines a market would list, priced by the panel from this reading's projection${rec?.live ? ` (as read at ${esc(rec.live.away)}-${esc(rec.live.home)} ${esc(partName(rec.live.period, sport))})` : ''}. Not Real's lines, no odds; not graded.</div>`
      + own.map(x => `<div class="pp"><span class="mk">${esc(x.market)} <span class="dim">· ${esc(x.proj)}</span></span>${x.lines.map(l => `<span>${stateMark(l.mark)}${esc(l.txt)} <span class="${confClass(l.c)}">${gradeHtml(l.c)}</span></span>`).join(' ')}</div>`).join('');
  }
  function predHtml() {
    const r = cur.data, p = r.pred || {};
    const TP = sorted(p.team_picks), PP = sorted(p.player_props);
    const nm = namesOf(r), whole = t => !PART_MARKET.test(String(t.market || '').toLowerCase()) && !countsOf(t); // the whole game, in points / goals
    const isSpread = t => whole(t) && /spread|handicap|run ?line|puck ?line/i.test(t.market), isTotal = t => whole(t) && /total|over|under/i.test(t.market) && !/team total/i.test(t.market) && !(teamOf(t, nm) || sideIn(t.market, nm));
    const tile = (k, test) => {
      const t = TP.show.find(test);
      if (t) { const pk = t.promoted ? t.alt_pick : t.pick, c = t.promoted ? t.alt_confidence : t.confidence, fin = cur.game && playedOut(cur.game) ? liveOf(t, false)?.done : null; return tileHtml(k, `${stateMark(fin)}${esc(pickShown(t.market, pk))} <span class="${confClass(c)}">${gradeHtml(c)}</span>`, c); }
      return TP.hidden.some(test) ? tileHtml(k, '<span class="dim">coin flip</span>') : '';
    };
    const tiles = [
      tileHtml('Winner', `${(() => { const g = cur.game, sd = g && playedOut(g) ? sideIn(String(p.winner?.team || ''), nm) : null, d = sd ? (+g.awayTeamScore || 0) - (+g.homeTeamScore || 0) : 0; return sd && d ? stateMark((sd === 'a') === (d > 0) ? 'won' : 'lost') : ''; })()}${esc(p.winner?.team)} <span class="${(cur.sport || r.sport) === 'golf' ? '' : confClass(p.winner?.win_probability)}">${gradeHtml(p.winner?.win_probability || 0)}</span>`, (cur.sport || r.sport) === 'golf' ? null : p.winner?.win_probability),
      tile('Spread', isSpread), tile('Total', isTotal),
    ].join('');
    const gr = r.graded && !r.graded.void ? r.graded : null;
    const tabs = [...(gr ? [['results', `Results ${gr.shown ? `${gr.shown.wins}-${gr.shown.losses}` : `${gr.wins}-${gr.losses}`}`]] : []), ['team', 'Team picks'], ['props', `Props (${PP.show.length})`], ['players', 'Projections'], ['polls', 'Polls'], ['why', 'Why']];
    if (gr && !view.userTab) view.tab = 'results';
    if (!gr && view.tab === 'results') view.tab = 'team';
    let body = '';
    const spR = r.sport || cur.sport, twoSides = / @ | vs /.test(String(r.label || '')) && spR !== 'golf', tracked = !INDIVIDUAL.has(spR); // (golf: a field, not two sides; one-on-one sports aren't followed live)
    const asOf = r.live ? `<div class="dim small msg">Reasons on each card were written when this reading was made${twoSides ? `, at ${esc(r.live.away)}-${esc(r.live.home)}` : ''}${r.live.period ? `${twoSides ? ' ' : ' — '}${esc(partName(r.live.period, spR))}` : ''}${tracked ? `; its picks and grades are as read then — the line under each pick says ${cur.game && playedOut(cur.game) ? 'how it finished' : 'how it\'s going'}` : ''}.</div>` : '';
    const planT = earlierPlan(r, false, TP.show), planP = earlierPlan(r, true, PP.show);
    if (view.tab === 'results' && gr) {
      const icon = { win: '<span class="res win">✓</span>', loss: '<span class="res loss">✗</span>', push: '<span class="res push">=</span>', void: '<span class="res void">–</span>' };
      const projs = (gr.projections || []).filter(x => Number.isFinite(+x.projected) && Number.isFinite(+x.actual)).sort((a, b) => Math.abs(b.projected - b.actual) - Math.abs(a.projected - a.actual)).slice(0, 16);
      body = `<div class="lead"><b>Went ${gr.shown ? `${gr.shown.wins}-${gr.shown.losses}</b> on picks ${gr.shown.bar}%+ <span class="dim">(${gr.wins}-${gr.losses} counting hidden coin flips and alt lines)</span>` : `${gr.wins}-${gr.losses}</b>`}${gr.final ? ` · final ${esc(gr.final.away)}-${esc(gr.final.home)}` : ''} · ${esc(gr.summary)}</div>`
        + (gr.picks || []).map(x => `<div class="row${x.result === 'win' ? ' s-won' : x.result === 'loss' ? ' s-lost' : ''}"><div class="pick"><span class="lbl">${icon[x.result] || ''}<span class="dim">${esc(x.market)}</span><b>${esc(x.pick)}</b></span><span class="conf ${Number.isFinite(+x.confidence) ? confClass(+x.confidence) : 'dim'}">${Number.isFinite(+x.confidence) ? gradeHtml(+x.confidence) : ''}</span></div>${x.actual ? `<div class="why">Actual: ${esc(x.actual)}</div>` : ''}</div>`).join('')
        + ((gr.misses || []).length ? `<div class="sec">Why the misses missed</div>` + gr.misses.map(x => `<div class="row"><div class="pick"><span class="lbl"><b>${esc(x.pick)}</b></span><span class="conf small ${x.flagged === 'yes' ? 'c-mid' : x.flagged === 'partly' ? 'c-lo' : 'loss'}">${x.flagged === 'yes' ? 'flagged in risks' : x.flagged === 'partly' ? 'partly flagged' : 'not flagged'}</span></div><div class="why">Underestimated: ${esc(x.underestimated)}</div>${x.reading ? `<div class="why">Would have warned: <b>${esc(x.reading)}</b></div>` : ''}${x.add ? `<div class="why">A reading to add: ${esc(x.add)}</div>` : ''}</div>`).join('') : '')
        + (projs.length ? `<div class="sec">Projections vs actual <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:450">· biggest misses first</span></div><div class="tbl"><table><thead><tr><th>Player</th><th>Stat</th><th>Proj</th><th>Actual</th><th>Diff</th></tr></thead><tbody>${projs.map(x => `<tr><td>${esc(x.player)}</td><td>${esc(x.stat)}</td><td>${esc(+(+x.projected).toFixed(1))}</td><td>${esc(+(+x.actual).toFixed(1))}</td><td class="${x.projected - x.actual > 0 ? 'under' : 'over'}">${x.projected - x.actual > 0 ? '+' : ''}${(x.projected - x.actual).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>` : '')
        + tablesHtml(gr.tables, r);
    } else
    if (view.tab === 'team') {
      body = `<div class="lead">${esc(p.summary)}</div>` + asOf + (p.model_points && p.claude_points ? `<div class="dim small msg">Projected total ${(+p.projected_points.away + +p.projected_points.home).toFixed(1)} — scoring model ${p.model_points.total} (${Math.round(p.model_points.weight * 100)}%), Claude's reading ${(+p.claude_points.away + +p.claude_points.home).toFixed(1)}</div>` : '') + (p.removed ? `<div class="dim msg">${p.removed} pick${p.removed > 1 ? 's' : ''} the score had already decided ${p.removed > 1 ? 'were' : 'was'} left out.</div>` : '') + (p.picksError ? `<div class="err msg">The picks step didn't finish (${esc(p.picksError)}). The reading is saved; press Refresh for picks.</div>` : '') + topHtml(p, r) + (TP.show.length ? TP.show.map(t => teamRow(t, planT)).join('') : '<div class="dim msg">No confident team pick yet — see the watch list below.</div>') + leftOutHtml(p.team_picks, false) + foldedHtml(TP, false) + againstHtml(r, false, planT, TP.show) + watchHtml(p.team_picks, false, watchMode(r)) + earlierHtml(r, false, planT, TP.show);
    } else if (view.tab === 'props') {
      body = asOf + (PP.show.length ? PP.show.map(t => propRow(t, planP)).join('') : `<div class="dim msg">${(p.player_props || []).length ? 'No confident prop yet — see the watch list below.' : 'No player props for this game.'}</div>`) + leftOutHtml(p.player_props, true) + foldedHtml(PP, true) + againstHtml(r, true, planP, PP.show) + watchHtml(p.player_props, true, watchMode(r)) + earlierHtml(r, true, planP, PP.show);
    } else if (view.tab === 'players') {
      const list = p.player_projections || [];
      const labels = [];
      for (const k of p.statOrder || []) if (list.some(pl => k in statsOf(pl.stats))) labels.push(k);
      for (const pl of list) for (const k of Object.keys(statsOf(pl.stats))) if (!labels.includes(k)) labels.push(k);
      const full = pl => Object.fromEntries((Array.isArray(pl.stats) ? pl.stats : Object.entries(pl.stats || {}).map(([stat, value]) => ({ stat, value }))).filter(x => x && x.stat).map(x => [x.stat, x]));
      const r1 = v => { const x = Math.round(+v * 10) / 10; return Number.isFinite(x) ? String(x) : ''; };
      const cell = x => { if (!x || x.value == null) return ''; if (x.att != null && Number.isFinite(+x.att)) return `${r1(x.value)}/${r1(x.att)}`; if (/%$/.test(x.stat)) return String(Math.round(+x.value)); return r1(x.value); };
      const tip = x => (x && Number.isFinite(+x.low) && Number.isFinite(+x.high) ? ` title="likely ${r1(x.low)}–${r1(x.high)}"` : '');
      // one table per kind of line (e.g. outfield players and keepers), each with every column that line has
      const lines = (p.statLines || []).filter(l => l.length), lineOf = pl => { const ks = Object.keys(full(pl)); if (!lines.length) return 0; let best = 0, bs = -1; lines.forEach((l, i) => { const sc = ks.filter(k => l.includes(k)).length - 0.01 * l.length; if (sc > bs) { bs = sc; best = i; } }); return best; };
      const groups = [...new Set(list.map(lineOf))].sort((a, b) => a - b);
      const teams = [...new Set(list.map(x => x.team))];
      const plKey = x => `${normName(x.team)}|${normName(x.player)}`, nProps = x => (p.player_props || []).filter(t => samePl(t.player, x.player)).length;
      const tableFor = gi => {
        const rows = list.filter(pl => lineOf(pl) === gi), has = new Set(rows.flatMap(pl => Object.keys(full(pl))));
        const cols = (lines[gi] ? lines[gi].filter(c => has.has(c)) : []).concat(labels.filter(c => has.has(c) && !(lines[gi] || []).includes(c)));
        return `<div class="tbl"><table><thead><tr><th>Player</th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${teams.map(t => { const tr = rows.filter(x => x.team === t); return tr.length ? `<tr class="team-h"><td colspan="${cols.length + 1}">${esc(t)}</td></tr>` + tr.map(x => { const st = full(x); return `<tr><td><button class="lnk pl" data-act="pl" data-k="${esc(plKey(x))}" aria-expanded="${view.plOpen.has(plKey(x))}">${esc(x.player)}</button>${nProps(x) ? ` <span class="dim small">· ${nProps(x)} prop${nProps(x) > 1 ? 's' : ''}</span>` : ''}</td>${cols.map(c => `<td${tip(st[c])}>${esc(cell(st[c]))}</td>`).join('')}</tr>${view.plOpen.has(plKey(x)) ? `<tr class="plx"><td colspan="${cols.length + 1}"><div class="plp">${playerPropsHtml(x, p, r)}</div></td></tr>` : ''}`; }).join('') : ''; }).join('')}</tbody></table></div>`;
      };
      const gp = gameProjHtml(p, r);
      body = list.length || gp ? gp + groups.map(tableFor).join('') + '<div class="dim small">Tap a player for his props (or the lines a market would list) · hover a number for its likely range.</div>' : '<div class="dim msg">No projections returned.</div>';
    } else if (view.tab === 'polls') {
      // 1.24.1 — each poll pick says whether it won once that's known: the review's grade (its ref Q1, Q2 …); before the review, Real's
      // final score only where it settles the question beyond doubt — a plain "who wins" answered with a team, "Will <team> win?" answered
      // Yes / No, an over / under on the game's total. Anything else (a margin, a stat battle, a player, a part of the game, "2+ goals") waits
      // for the review: the score alone would settle it wrongly.
      const pollRes = (t, i) => { const g = (r.graded?.picks || []).find(x => String(x.ref || '').toUpperCase() === `Q${i + 1}` || (x.type === 'poll' && String(x.pick || '').trim() === String(t.pick || '').trim() && String(x.market || '').trim() === String(t.poll || '').trim()));
        if (g && /^(win|loss|push)$/.test(g.result)) return { done: { win: 'won', loss: 'lost', push: 'push' }[g.result], actual: g.actual, by: 'review' };
        const open = g && g.result === 'void' ? { done: 'open', actual: g.actual, by: 'review' } : null; // (the review couldn't settle it from Real's numbers — unless the score plainly does)
        const byScore = byScoreOf(t); return byScore || open; };
      const byScoreOf = t => { // (only when nothing is left of the question but the teams and a few plain words — whatever else it asks is the review's)
        const fin = cur.game && playedOut(cur.game) ? cur.game : null, nmP = nm || {}; if (!fin || INDIVIDUAL.has(spR)) return null;
        const q = String(t.poll || '').replace(/\s+/g, ' ').trim(), pk = String(t.pick || '').replace(/\s+/g, ' ').trim();
        const tw = s2 => (nmP[s2] || []).map(normName).filter(x => x && x !== 'no' && x !== 'yes').sort((x, y) => y.length - x.length);
        const named = (txt, s2) => { const tn = ` ${normName(txt)} `; return tw(s2).some(n => tn.includes(` ${n} `)); };
        const rest = (txt, sides, words) => { let x = ` ${normName(txt)} `; for (const s2 of sides) for (const n of tw(s2)) x = x.split(` ${n} `).join(' '); return x.split(' ').filter(w => w && !words.has(w)).join(' '); };
        const a = +fin.awayTeamScore, h = +fin.homeTeamScore; if (!Number.isFinite(a) || !Number.isFinite(h)) return null;
        const settle = (s2, flip) => (a === h ? null : { done: ((a > h) === (s2 === 'a')) !== !!flip ? 'won' : 'lost', by: 'score' }); // (level: a draw or a tie is the review's)
        const WIN = /\b(win|wins|winner)\b/i.test(q);
        const yn = /^(yes|no)$/i.exec(pk.replace(/[.!]+$/, ''));
        if (WIN && yn) { // "Will the Cavaliers win?" → "No" (No the other way round)
          const one = named(q, 'a') !== named(q, 'h') ? (named(q, 'a') ? 'a' : 'h') : null;
          return one && !rest(q, [one], POLL_YN) ? settle(one, /^no/i.test(yn[1])) : null; }
        if (WIN && !yn) { // "Who wins?" → "Cavaliers"
          const ans = named(pk, 'a') !== named(pk, 'h') ? (named(pk, 'a') ? 'a' : 'h') : null;
          return ans && !rest(pk, [ans], POLL_THE) && !rest(q, ['a', 'h'], POLL_WHO) ? settle(ans, false) : null; }
        const ou = /^(over|under)(?:\s+(\d+(?:\.\d+)?))?$/i.exec(pk), nums = [...new Set((q.match(/\d+(?:\.\d+)?/g) || []).map(Number))];
        const unit = /^(mlb|ncaabb)$/.test(spR) ? 'runs' : /^(soccer|nhl)$/.test(spR) ? 'goals' : 'points';
        if (ou && /\b(total|combined)\b/i.test(q) && new RegExp(`\\b${unit}\\b`, 'i').test(q) && !rest(q, [], POLL_TOTAL)) { // "Total points: over or under 220.5?" → "Under"
          const line = ou[2] != null ? +ou[2] : nums.length === 1 ? nums[0] : NaN; if (!Number.isFinite(line) || (nums.length && !nums.includes(line))) return null;
          const tot = a + h; return tot === line ? { done: 'push', by: 'score' } : { done: (tot > line) === /^over/i.test(ou[1]) ? 'won' : 'lost', by: 'score' }; }
        return null; };
      body = (p.poll_picks || []).map((t, i) => { const pr = pollRes(t, i);
        return `<div class="row${pr ? (pr.done === 'won' ? ' s-won' : pr.done === 'lost' ? ' s-lost' : ' s-mid') : ''}"><div class="pick"><span class="lbl">${pr ? (pr.done === 'open' ? '<span class="res void" title="The review couldn\'t settle this poll from Real\'s numbers">–</span>' : stateMark(pr.done)) : ''}<span class="dim">${esc(t.poll)}</span><b>${esc(t.pick)}</b></span><span class="conf ${confClass(t.confidence)}">${Math.round(t.confidence)}%</span></div>${pr ? `<div class="why"><b>${pr.done === 'won' ? 'Won' : pr.done === 'lost' ? 'Lost' : pr.done === 'push' ? 'Push' : 'Not settled'}</b>${pr.done === 'open' ? ' <span class="dim">— the review couldn\'t tell from Real\'s numbers</span>' : ''}${pr.actual ? ` — ${esc(pr.actual)}` : ''}${pr.by === 'score' ? ' <span class="dim">(by the final score — the review will confirm)</span>' : ''}</div>` : ''}${t.crowd ? `<div class="why">Crowd: ${esc(t.crowd)}</div>` : ''}</div>`; }).join('') || '<div class="dim msg">No polls on this game yet.</div>';
    } else {
      body = `<div class="sec">Key factors</div><div class="panel"><ul>${(p.key_factors || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="sec">Risks</div><div class="panel"><ul>${(p.risks || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    }
    const madeLine = `${r.live ? `Made ${twoSides ? `at ${esc(r.live.away)}-${esc(r.live.home)}` : 'in play'}${r.live.period ? ' ' + esc(partName(r.live.period, spR)) : ''}${r.live.clock && !/^(half|halftime|ht|end\b)/i.test(String(r.live.period || '')) ? ' ' + esc(r.live.clock) : ''} · ` : r.ended ? 'Made before the game · ' : ''}${ago(r.at)} · ${esc(MODELS[r.model]?.label.split(' (')[0] || r.model)} · ${r.cost != null ? '$' + r.cost.toFixed(3) : ''}${r.truncated ? ' · cut short' : ''} · ${r.ver ? 'made by v' + esc(r.ver) : 'made by an older version — press Refresh'}`;
    const have = Object.keys(SLOT_KEYS).filter(sl => cur.preds[sl]).sort((x, y) => (cur.preds[x].at || 0) - (cur.preds[y].at || 0)), mine = Object.keys(SLOT_KEYS).find(sl => cur.preds[sl] === r);
    const HALVES = /^(soccer|nba|wnba|ncaam|ncaaw|nfl|ncaaf)$/.test(r.sport || cur.sport || '');
    const slotName = sl => { const x = cur.preds[sl]; return sl === 'pre' ? (x.live ? 'First look' : 'Pre-game') : sl === 'live' ? 'Live' : sl === 'live2' ? (HALVES ? '2nd half' : 'Late game') : (x.trigger || x.atHalf === false || (+(x.fracRaw ?? x.frac) || 0.5) < 0.38 ? 'Live' : HALVES ? 'Halftime' : 'Midgame'); };
    const switcher = have.length > 1 ? `<span class="sw">${have.map(sl => `<button data-which="${sl}" class="${sl === mine ? 'on' : ''}" title="${esc(cur.preds[sl].live ? `made at ${cur.preds[sl].live.away}-${cur.preds[sl].live.home}${cur.preds[sl].live.period ? ' ' + partName(cur.preds[sl].live.period, cur.preds[sl].sport || cur.sport) : ''}` : 'made before the game')}">${slotName(sl)}</button>`).join('')}</span>`
      : r.kind !== 'pre' && r.live ? `<span class="badge">${r.trigger === 'score' ? 'Updated after a score' : r.trigger === 'drift' ? 'Fresh read · picks moved' : r.atHalf && (+(r.fracRaw ?? r.frac) || 0.5) >= 0.38 ? (HALVES ? 'Halftime update' : 'Mid-game update') : 'Live reading'}</span>` : '';
    const g0 = cur.game, was = r.live || (g0 && isLive(g0) ? { away: 0, home: 0 } : null);
    const moved = g0 && isLive(g0) && was && (+was.away !== +(g0.awayTeamScore || 0) || +was.home !== +(g0.homeTeamScore || 0));
    // the current reading's picks, and the earlier picks still listed below (ones you may hold) — each bet once
    const [awayName, homeName] = [String(r.label || '').split(/ @ | vs /)[0] || 'Away', String(r.label || '').split(/ @ | vs /)[1] || 'Home'], period0 = g0 ? g0.periodName || (g0.period ? 'P' + g0.period : '') : '';
    // Real's own clock beside the period ("2nd half · 5:40", soccer "2nd half · 67'"), so the panel can be held against Real's scoreboard;
    // the time of the read is in the row's title (the live check reads once a minute)
    // (Real's clock as Real shows it: soccer "45+2'", basketball's last minute in tenths — and it runs with Real's own clock: .gclk, tickLive)
    const sp0 = cur.sport || r.sport, clk0 = g0 && isLive(g0) && PERIOD_MIN[sp0] && g0.timeRemainingMinutes != null ? (sp0 === 'soccer' ? `${+g0.timeRemainingMinutes || 0}${+g0.timeRemainingSeconds > 0 ? `+${+g0.timeRemainingSeconds}` : ''}'` : (+g0.timeRemainingMinutes || 0) === 0 && g0.clockDecimal != null && Number.isFinite(parseFloat(g0.clockDecimal)) ? headClock(parseFloat(g0.clockDecimal)) : `${+g0.timeRemainingMinutes || 0}:${String(+g0.timeRemainingSeconds || 0).padStart(2, '0')}`) : '';
    const perName = period0 ? String(partName(period0, sp0)).replace(/^./, c => c.toUpperCase()) : '', showClk = !!clk0 && !/^(half|halftime|ht|end\b)/i.test(period0);
    const period = period0 ? `${perName}${showClk ? ` · ${clk0}` : ''}` : '';
    const sideBySide = / @ | vs /.test(String(r.label || '')) && (cur.sport || r.sport) !== 'golf', settles = !INDIVIDUAL.has(cur.sport || r.sport); // (golf has a field, not two sides; one-on-one sports aren't followed live)
    const finalNow = g0 && playedOut(g0) ? `<div class="live fin"><span class="lv">FINAL</span>${sideBySide ? `<span class="sep"> · </span><span class="sc">${esc(awayName)} ${esc(g0.awayTeamScore ?? 0)}-${esc(g0.homeTeamScore ?? 0)} ${esc(homeName)}</span>` : ''}${REG_PERIODS[cur.sport || r.sport] && +g0.period > REG_PERIODS[cur.sport || r.sport] ? `<span class="per"><span class="sep"> · </span>after ${esc(extraWord(cur.sport || r.sport, g0))}</span>` : ''}</div>${r.graded ? '' : `<div class="dim small msg">${settles ? 'Each pick below the panel can settle shows how it finished, from Real\'s final box (the rest are left to the review). ' : ''}${reviewTxt(r)}.</div>`}` : '';
    // the pause shows whenever the panel can't read a game that is on (or should be by now) — before its first live read too
    const pauseNow = (pausedFor() > 0 && (lateSeen || readerRefused()) ? `<div class="warn"><b>Can't read Real on this tab</b> — ${esc(readerRefused() ? READER_NO_TXT : lateTxt('read the game'))}${cur.gameAt ? ` The score below is from ${esc(ago(cur.gameAt))}.` : ''}</div>`
      : pausedFor() > 0 ? `<div class="warn"><b>Live lines paused since ${esc(new Date(cur.gameAt || signedOutAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</b> — Real hasn't renewed this page's sign-in, so the panel can't read the game: the score and lines below are from ${esc(ago(cur.gameAt || signedOutAt))}. <span class="after">They catch up by themselves the moment Real's page loads anything — clicking Real's Feed or Game tab, or switching to another browser tab and back, wakes it.</span></div>`
        : g0 && isLive(g0) && staleFor() > 0 ? `<div class="warn note">The live score below is from ${esc(ago(cur.gameAt))} — Real hasn't answered since (the panel keeps asking every minute).</div>` : '');
    const liveNow = g0 && isLive(g0) ? `<div class="live" title="${esc(scoreLine(g0))}${cur.gameAt ? ` · read at ${esc(new Date(cur.gameAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }))}` : ''}"><i></i><span class="lv">LIVE</span><span class="sep"> · </span><span class="sc">${twoSides ? `${esc(awayName)} ${esc(g0.awayTeamScore ?? 0)}-${esc(g0.homeTeamScore ?? 0)} ${esc(homeName)}` : esc(r.label || '')}</span>${period ? `<span class="per"><span class="sep"> · </span>${esc(perName)}${showClk ? ` · <span class="gclk">${esc(clk0)}</span>` : ''}</span>` : ''}</div>`
      + pauseNow
      + (moved && FOLLOW_SPORTS.has(cur.sport || r.sport) ? `<div class="warn note">The score has moved since this reading was made (${+was.away || 0}-${+was.home || 0} then) — its picks and grades are as read then; the line under each says how it's going.</div>` : '') : pauseNow;

    const agRows = [...planT.against, ...planP.against].filter(x => x.rows.length), nAgainst = agRows.reduce((n, x) => n + x.rows.length, 0); // bets, one each — not every copy
    const disagree = nAgainst ? `<div class="warn"><b>This reading disagrees with ${nAgainst === 1 ? 'a pick' : `${nAgainst} picks`} from ${esc([...new Set(agRows.map(x => `the ${x.e.what} reading`))].join(' and '))}.</b> <span class="after">The score moving isn't a reason to switch sides: a pick on the other side is only shown when the numbers clear it by a margin, and the earlier ${nAgainst === 1 ? 'pick stays' : 'picks stay'} tracked under the picks.</span></div>` : '';
    const working = cur.phase === 'busy' ? `<div class="working"><i></i>${esc(stepTxt() || 'Working')}… <span class="dim">this reading stays up until the new one is ready</span></div>` : '';
    return `<div class="gamerow"><span class="game">${esc(r.label || '')}${cur.offPage ? ' · last game you opened' : ''}</span><span class="sp"></span>${switcher}</div>${cur.offPage && cur.unseen && cur.unseen.path === location.pathname ? `<div class="warn note">${unseenTxt()} Until then this is the last game you opened.</div>` : ''}${working}${liveNow}${finalNow}${disagree}<div class="headline">${tiles}</div>
      <div class="tabs${tabs.length > 5 ? ' many' : ''}">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${view.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${body}
      <div class="foot"><span class="dim small">${madeLine}</span><span class="sp"></span>${r.ended || cur.offPage || cur.phase === 'busy' ? '' : '<button class="btn" data-act="refresh">Refresh</button>'}<button class="btn" data-act="record" title="Track record and what it has learned">📈</button><button class="btn" data-act="diag" title="Problems the panel noticed — copy them for Claude in one batch">🔧${diagCount() ? ' ' + diagCount() : ''}</button><button class="btn" data-act="settings">⚙</button></div>`;
  }

  function recordHtml() {
    let sports = [];
    try { sports = (GM_listValues() || []).filter(k => /^learn:/.test(k)).map(k => k.slice(6)); } catch { /* ignore */ }
    const blocks = sports.map(sp => {
      const L = getLearn(sp);
      if (!L.games) return '';
      const rec = Object.entries(L.rec).filter(([, r]) => r.w + r.l > 0).sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l));
      const tw = rec.reduce((a, [, r]) => a + r.w, 0), tl = rec.reduce((a, [, r]) => a + r.l, 0);
      const cal = CAL_BANDS.filter(b => L.calib[b]?.n);
      const bias = Object.entries(L.statErr).filter(([, e]) => e.n >= 3).sort((a, b) => b[1].n - a[1].n).slice(0, 8);
      const sh = L.shown || { w: 0, l: 0 }, pre = L.score?.pre, liv = L.score?.live, rg = L.range || {}, rf = rangeFactor(L);
      const shifts = CAL_BANDS.map(b => [b, calShift(L.calib, BAND_MID[b])]).filter(([, d]) => Math.round(d));
      const sShifts = CAL_BANDS.map(b => [b, calShift(L.calibScript, BAND_MID[b])]).filter(([, d]) => Math.round(d));
      const scal = CAL_BANDS.filter(b => L.calibScript?.[b]?.n);
      // a kind of market with 15+ graded picks in a band of its own gets its own correction there
      const ownShifts = Object.entries(L.calibBy || {}).flatMap(([c, tb]) => CAL_BANDS.filter(b => tb[b]?.n >= CAL_MIN).map(b => [c, b, calShift(L.calib, BAND_MID[b], tb)])).filter(([, , d]) => Math.round(d));
      const old70 = L.calibOld?.['70+'];
      const sdNow = learnedSd(sp, 'tot', 1, L), sdPrior = TOTAL_SD[sp];
      const learnedBits = [
        sh.w + sh.l ? `<div class="why" style="margin-top:6px"><b>Picks the panel showed: ${sh.w}-${sh.l} (${pct(sh.w, sh.w + sh.l)}%)</b></div>` : '',
        pre?.n ? `<div class="why">Score misses before the game (${pre.n}): total ${pre.totB / pre.n >= 0 ? '+' : ''}${(pre.totB / pre.n).toFixed(1)} avg, typical ±${Math.sqrt(pre.tot / pre.n).toFixed(1)} · margin typical ±${Math.sqrt(pre.mar / pre.n).toFixed(1)}${sdNow && sdPrior ? ` → safer total lines use ±${sdNow.toFixed(1)} (started at ±${sdPrior})` : ''}</div>` : '',
        ...['pre', 'live'].map(k => { const mx = L.mix?.[k]; return mx?.n ? `<div class="why">Totals ${k === 'pre' ? 'before tip' : 'in-game'} (${mx.n}): Claude's reading typical miss ±${Math.sqrt(mx.c / mx.n).toFixed(1)} · scoring model ±${Math.sqrt(mx.m / mx.n).toFixed(1)} → the shown total leans ${Math.round(100 * modelWeight(sp, k === 'live'))}% on the model</div>` : ''; }),
        liv?.n ? `<div class="why">In-game score misses: ${liv.n} graded (scaled to the time left when each was made)</div>` : '',
        rg.n ? `<div class="why">Stat ranges caught ${pct(rg.in, rg.n)}% of actual values (aim 80%, n=${rg.n}) · ${pct(rg.below, rg.n)}% below · ${pct(rg.above, rg.n)}% above${Math.abs(rf - 1) > 0.04 ? ` → safer prop lines use ${rf > 1 ? 'wider' : 'narrower'} ranges (×${rf.toFixed(2)})` : ''}</div>` : '',
        ...tableLines(L).map(x => `<div class="why">${esc(x.short)}</div>`),
        scal.length ? `<div class="why">Script safer lines: ${scal.map(b => `said ${b}% → hit ${pct(L.calibScript[b].hit, L.calibScript[b].n)}% (${Math.round(L.calibScript[b].n)})`).join(' · ')}</div>` : '',
        shifts.length || sShifts.length || ownShifts.length ? `<div class="why">Confidence correction in use: ${[...shifts.map(([b, d]) => `${b}% ${d > 0 ? '+' : ''}${Math.round(d)}`), ...ownShifts.map(([c, b, d]) => `${esc(catName(c))} ${b}% ${d > 0 ? '+' : ''}${Math.round(d)}`), ...sShifts.map(([b, d]) => `safer lines ${b}% ${d > 0 ? '+' : ''}${Math.round(d)}`)].join(' · ')} <span class="dim">— in 5-point bands, per kind of market once it has ${CAL_MIN} graded picks of its own, and never past what a pick's own projection supports</span></div>` : `<div class="why dim">Confidence correction starts once a 5-point confidence band has ${CAL_MIN} graded picks.</div>`,
        old70?.n ? `<div class="why dim">Older picks rated 70%+ (before the finer bands): hit ${pct(old70.hit, old70.n)}% (${Math.round(old70.n)}) — shown for the record, no longer used.</div>` : '',
      ].join('');
      return `<div class="row"><div class="pick"><b>${esc(sp.toUpperCase())}</b><span class="dim">${L.games} graded</span><span class="conf ${tw >= tl ? 'c-hi' : 'loss'}">${tw}-${tl} (${pct(tw, tw + tl)}%)</span></div>
        <table><tbody>${rec.map(([c, r]) => `<tr><td>${esc(catName(c))}</td><td>${r.w}-${r.l}${r.p ? '-' + r.p : ''}</td><td class="${pct(r.w, r.w + r.l) >= 52.4 ? 'over' : 'under'}"><span class="rate"><i style="width:${pct(r.w, r.w + r.l)}%"></i></span>${pct(r.w, r.w + r.l)}%</td></tr>`).join('')}</tbody></table>
        ${learnedBits}
        ${cal.length ? `<div class="why" style="margin-top:6px">Confidence check: ${cal.map(b => `said ${b}% → hit ${pct(L.calib[b].hit, L.calib[b].n)}% (${Math.round(L.calib[b].n)})`).join(' · ')}</div>` : ''}
        ${bias.length ? `<div class="why">Projection bias: ${bias.map(([k, e]) => `${esc(k)} ${e.sum / e.n >= 0 ? '+' : ''}${(e.sum / e.n).toFixed(1)}`).join(', ')}</div>` : ''}
        ${L.risk.misses ? `<div class="why">Misses flagged in its risks: ${pct(L.risk.yes, L.risk.misses)}% yes · ${pct(L.risk.partly, L.risk.misses)}% partly · ${pct(L.risk.no, L.risk.misses)}% no</div>` : ''}
        ${(cl => cl ? `<div class="why" style="margin-top:6px"><b>Real's crowd on its polls</b> (the side the crowd backed, graded games): ${esc(cl)}</div>` : '')(crowdLine(L))}
        ${(fx => fx ? `<div class="why" style="margin-top:6px"><b>What would have helped</b> (from ${fx.misses} reviewed miss${fx.misses > 1 ? 'es' : ''})${fx.warned.length ? `<br>Readings that would have warned — weighed more from now on: ${fx.warned.map(([k, e]) => `${esc(k)} ×${e.n}`).join(' · ')}` : ''}${fx.add.length ? `<br>Readings to add or take deeper: ${fx.add.map(([k, e]) => `<span title="${esc(e.what)}${e.last ? ` — e.g. ${esc(e.last)}` : ''}">${esc(k)} ×${e.n}</span>`).join(' · ')} <span class="dim">(in the 🔧 report too — send it to have them built)</span>` : ''}</div>` : '')(fixTop(L))}
        ${L.playbook.length ? `<div style="margin-top:8px"><div class="sec" style="margin:0 0 2px">Playbook</div><ul>${L.playbook.map(x => `<li class="small">${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }).filter(Boolean);
    return `<div class="sec">Track record</div><div class="small dim" style="margin:0 0 10px">Every finished game gets graded against what was predicted — the picks, the player projections, and the reading's own tables (score by part, team numbers, yes / no chances). The record, the confidence check, projection bias and the playbook go into every new prediction for that sport — and the script itself corrects confidences and tunes the safer lines from it.</div>
      ${blocks.join('') || '<div class="msg dim">Nothing graded yet — it starts once games you got predictions for are over.</div>'}
      <div class="foot"><span class="sp"></span><button class="btn primary" data-act="closeRecord">Done</button></div>`;
  }

  function diagHtml() {
    diagMergeIn(); // (other tabs' notes too)
    const items = Object.values(diag.items).sort((a, b) => diagNew(b) - diagNew(a) || b.n - a.n || b.last - a.last), fresh = items.filter(diagNew);
    const copied = view.diagCopied && Date.now() - view.diagCopied < 4000;
    return `<div class="row"><div class="pick"><b>Problem report</b><span class="dim">${fresh.length} new · ${items.length - fresh.length} sent · since ${esc(new Date(diag.since).toLocaleDateString())}</span></div>
      <div class="why">Everything that looked wrong while you used the panel is collected here on its own — errors, failed reads, picks the live tracker couldn't read, picks that disagree with their own reading, odd text on screen. Copy it and paste it to Claude to fix the whole batch at once. It never includes your API key.</div>
      <div class="why"><b>Requests the script itself made</b> since ${esc(new Date(netAll().since).toLocaleDateString())}: ${esc(netLine(netAll().by))}${Object.keys(netAll().by).length ? (netOk(netAll().by) ? ' — <span class="c-hi">GET only to Real, POST only to Anthropic</span>' : ' — <span class="loss">something else too: see the report</span>') : ''} <span class="dim">(counted by the script as it sends them — method and host only; Real's own page makes its own requests, which aren't the script's; an OPTIONS line in the browser's network log is the browser asking permission ahead of a read, not a write)</span></div></div>
      ${items.length ? items.slice(0, 40).map(it => `<div class="wrow${diagNew(it) ? '' : ' sent'}"><b>${esc(it.kind)}</b> <span class="dim">×${it.n}${diagNew(it) ? (it.sent ? ' · happened again since you sent it' : '') : ' · sent'}</span><div class="dim small">${esc(it.detail)}</div></div>`).join('') : '<div class="msg dim">Nothing yet — keep using it.</div>'}
      <div class="foot"><button class="btn primary" data-act="diagCopy">${copied ? 'Copied ✓ — paste it to Claude' : fresh.length ? `Copy ${fresh.length} new for Claude` : 'Copy everything again'}</button><span class="sp"></span><button class="btn" data-act="diagClear" title="Start a fresh batch (after you've sent this one)">Clear</button><button class="btn" data-act="closeDiag">Done</button></div>`;
  }
  function settingsHtml() {
    return `<div class="sec">Settings</div>
      <div class="small dim">Claude API key (from console.anthropic.com). It's kept in Tampermonkey's storage and only sent to Anthropic — realapp.com can't see it.</div>
      <input type="password" data-set="apiKey" placeholder="sk-ant-…" value="${esc(settings.apiKey)}">
      <div class="small dim">Model</div>
      <select data-set="model">${Object.entries(MODELS).map(([k, m]) => `<option value="${k}" ${settings.model === k ? 'selected' : ''}>${esc(m.label)} — $${m.inUsd}/$${m.outUsd} per M tokens</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" data-set="auto" ${settings.auto ? 'checked' : ''}> Predict automatically when I open a game</label>
      <label class="chk"><input type="checkbox" data-set="learn" ${settings.learn ? 'checked' : ''}> Learn from finished games (grades them, feeds the lessons back in, and corrects confidences and safer lines once there's enough data)</label>
      <div class="small dim">Confidence bar (%) — a pick under it is shown as its safer alt line, and the main line goes on the halftime watch list for a second look</div>
      <input type="number" min="0" max="95" step="1" data-set="minConf" value="${esc(settings.minConf)}">
      <div class="small dim">Daily budget for automatic predictions (USD) — when today's spend reaches it, games wait for you to press Predict</div>
      <input type="number" min="0" step="0.5" data-set="dailyBudget" value="${esc(settings.dailyBudget)}">
      <div class="small dim">Spent today: $${spend().toFixed(2)}${VER ? ` · Real Predictor v${esc(VER)}` : ''}</div>
      <div class="foot"><span class="sp"></span><button class="btn primary" data-act="closeSettings">Done</button></div>`;
  }

  function render() {
    try { renderInner(); } catch (e) { note('Panel render crashed', errLine(e)); try { ui.body.innerHTML = `<div class="msg err">Something went wrong drawing the panel — it's in the problem log (🔧).</div>`; } catch { /* ignore */ } }
    try {
      const txt = ui && ui.body ? ui.body.textContent || '' : '', m = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull%/.exec(txt);
      if (m) noteOnce('Odd text on the panel', txt.slice(Math.max(0, m.index - 70), m.index + 30));
    } catch { /* ignore */ }
  }
  function renderInner() {
    if (!ui) return;
    const scroll = ui.body.scrollTop; // keep your place in the panel when it updates
    ui.head.innerHTML = headHtml();
    ui.body.style.display = view.open ? '' : 'none';
    if (!view.open) return;
    if (view.settings || cur.phase === 'nokey') { ui.body.innerHTML = settingsHtml(); return; }
    if (view.record) { ui.body.innerHTML = recordHtml(); ui.body.scrollTop = scroll; return; }
    if (view.diag) { ui.body.innerHTML = diagHtml(); ui.body.scrollTop = scroll; return; }
    if (cur.phase === 'busy' && cur.data && view.open) ui.body.innerHTML = predHtml(); // a fresh read is on its way: what you have stays up, still tracked live
    else if (cur.phase === 'busy') ui.body.innerHTML = `<div class="wait"><i></i><div><div>${esc(stepTxt())}…</div><div class="small dim">${cur.waitSign && readerRefused() ? esc(READER_NO_TXT) : cur.waitSign && lateSeen ? esc(lateTxt()) : cur.waitSign ? 'The panel reads Real with the sign-in Real\'s own page uses, and Real\'s page hasn\'t used one here yet (it showed this game from its memory). Any click on Real\'s page that loads something hands it over.' : 'Reading Real\'s data, then asking Claude. Usually 20–60 seconds.'}</div></div></div>`;
    else if (cur.phase === 'error') ui.body.innerHTML = `<div class="msg err">${esc(cur.error)}</div><div class="foot"><span class="sp"></span><button class="btn primary" data-act="refresh">Try again</button><button class="btn" data-act="settings">⚙</button></div>`;
    else if (cur.phase === 'ended' && !cur.data) ui.body.innerHTML = `<div class="msg dim">This game has finished, so there's nothing to predict.</div>`;
    else if (cur.phase === 'ready') ui.body.innerHTML = `<div class="msg dim">${esc(cur.step || 'Ready.')}</div><div class="foot"><span class="dim small">Spent today $${spend().toFixed(2)} of $${(+settings.dailyBudget || 0).toFixed(2)}</span><span class="sp"></span><button class="btn primary" data-act="refresh">Predict</button><button class="btn" data-act="settings">⚙</button></div>`;
    else if (cur.data) ui.body.innerHTML = predHtml();
    else ui.body.innerHTML = cur.unseen && cur.unseen.path === location.pathname ? `<div class="msg dim">${unseenTxt()}</div>` : '<div class="msg dim">Waiting for the game…</div>';
    ui.body.scrollTop = scroll;
    try { startTick(); } catch { /* the live lines just don't run between reads */ }
  }

  function onClick(e) {
    const t = e.target.closest('[data-tab],[data-act],[data-which]');
    if (!t) return;
    if (t.dataset.tab) { view.tab = t.dataset.tab; view.userTab = true; render(); return; }
    if (t.dataset.which) { view.which = t.dataset.which; showSaved(); render(); return; }
    const a = t.dataset.act;
    if (a === 'pin') { settings.pinned = !settings.pinned; saveSettings(); if (!settings.pinned && cur.offPage) { unmount(); return; } render(); }
    else if (a === 'settings') { view.settings = true; render(); }
    else if (a === 'closeSettings') { view.settings = false; if (cur.phase === 'nokey' && settings.apiKey) { cur.phase = 'ready'; run(true); } render(); }
    else if (a === 'refresh') run(true);
    else if (a === 'record') { view.record = true; render(); }
    else if (a === 'flips') { view.showFlips = !view.showFlips; render(); }
    else if (a === 'pl') { const k = t.dataset.k || ''; if (view.plOpen.has(k)) view.plOpen.delete(k); else view.plOpen.add(k); render(); } // (a player's props opened / closed on the Projections tab)
    else if (a === 'risk') { // a pick's risk unfolded / folded — no re-render (the ticking lines and the scroll stay as they are)
      const k = t.dataset.k || '', box = t.closest('.rkf'), on = !view.riskOpen.has(k);
      if (on) { view.riskOpen.add(k); if (view.riskOpen.size > 300) view.riskOpen.delete(view.riskOpen.values().next().value); } else view.riskOpen.delete(k);
      if (box) box.classList.toggle('open', on); t.setAttribute('aria-expanded', String(on));
    }
    else if (a === 'closeRecord') { view.record = false; render(); }
    else if (a === 'diag') { view.diag = true; render(); }
    else if (a === 'closeDiag') { view.diag = false; render(); }
    else if (a === 'diagClear') { diag.items = {}; diag.since = Date.now(); diag.clearedAt = Date.now(); delete diag.net; diagOnce.clear(); gs('diag', diag); net.pending = {}; gs(NET_KEY, { since: Date.now(), by: {} }); render(); }
    else if (a === 'diagCopy') {
      const txt = diagReport(), done = () => { const now = Date.now(); for (const it of Object.values(diag.items)) if (diagNew(it)) { it.sent = now; it.nSent = it.n; } diag.lastCopy = now; gs('diag', diag); view.diagCopied = now; render(); setTimeout(render, 4200); };
      const fallback = () => { try { GM_setClipboard(txt, 'text'); done(); } catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } finally { ta.remove(); } } };
      try { navigator.clipboard.writeText(txt).then(done, fallback); } catch { fallback(); }
    }
  }
  function onChange(e) {
    const k = e.target.dataset.set;
    if (!k) return;
    settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value.trim();
    saveSettings();
  }

  /* ================================================================== */
  /*  Flow: detect the game on screen, use the saved prediction or make one */
  /* ================================================================== */

  /* ---------- halftime: when a game counts as "past halfway", per sport ---------- */
  // p = the period/quarter/inning/set/round in which the game is past halfway; clockUnder = minutes left in it (hockey).
  const HALF_RULES = { nba: { p: 3 }, wnba: { p: 3 }, ncaaw: { p: 3 }, nfl: { p: 3 }, ncaaf: { p: 3 }, ncaam: { p: 2 }, soccer: { p: 2 },
    nhl: { p: 2, clockUnder: 10 }, mlb: { p: 6 }, ncaabb: { p: 6 }, tennis: { p: 2 }, ufc: { p: 2 }, golf: { p: 3 } };
  function pastHalfway(g) {
    if (!isLive(g)) return false;
    const pn = String(g.periodName || '').trim();
    if (/^(ht|half|half ?time|halftime|intermission|break)$/i.test(pn) || /\b(2nd half|second half|h2)\b/i.test(pn)) return true;
    const sport = g.sport, P = REG_PERIODS[sport];
    if (P && (PERIOD_MIN[sport] || sport === 'soccer')) { // timed sports: half the game played by the clock (a missing clock early on never counts)
      const known = g.timeRemainingMinutes != null || +g.period > Math.ceil(P / 2);
      return known && fracLeftRaw(g, sport) <= 0.5 + 1e-9;
    }
    const r = HALF_RULES[sport] || { p: 2 };
    return (+g.period || 0) >= r.p;
  }
  const scoreLine = g => `${cur.data?.label?.split(/ @ | vs /)[0] || 'Away'} ${g.awayTeamScore ?? 0}-${g.homeTeamScore ?? 0} ${cur.data?.label?.split(/ @ | vs /)[1] || 'Home'}${g.periodName ? ' · ' + g.periodName : g.period ? ' · P' + g.period : ''}`;

  /** Shows the right saved prediction (halftime if there is one, unless you picked pre-game). */
  function showSaved() {
    cur.data = (view.which && cur.preds[view.which]) || latestRec(cur.preds);
    if (cur.data) { fixPercents(cur.data.pred); if (cur.data.graded) fixPercents(cur.data.graded); }
    return cur.data;
  }

  /** Builds up the "games in the same spot" pool: reads recent finished league games minute by minute, in the background,
   *  until about 150 games of this sport are saved (at most 40 per run, gently). */
  let seeding = false;
  async function seedPool(sport) {
    if (seeding || INDIVIDUAL.has(sport)) return;
    seeding = true;
    try {
      if (flowPool(sport).length >= 150) return;
      let added = 0;
      for (let back = 1; back <= 10 && added < 40; back++) {
        const day = new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);
        const j = await realGetRaw(`/games/${sport}/day/${day}`);
        for (const x of (j?.games || []).filter(isEnded)) {
          if (added >= 40 || cur.phase === 'busy') break;
          const had = flowGet(sport, x.id); if (had && !flowStale(had, sport)) continue; // (an old one the regulation fix changes is read again, within the 40)
          const m = await realGetRaw(`/games/${x.id}/sport/${sport}/momentum`);
          if (!m?.game) continue;
          let v = flowSummary(m, sport);
          if (!v) v = periodSummary(await realGetRaw(`/games/${x.id}/sport/${sport}/stats`), m.game, sport);
          flowPut(sport, x.id, v || { none: 1 });
          added++;
        }
        if (cur.phase === 'busy') break; // a prediction needs Real's attention — stop for now
      }
    } catch { /* it's only a head start */ } finally { seeding = false; }
  }

  let runToken = 0;
  async function run(force = false, opts = {}) {
    const target = cur.watch;
    if (!target) return;
    const my = ++runToken, myKey = cur.key;
    const ck = cacheKey(target.sport, target.id);
    cur.preds = loadPreds(ck);
    const predsThen = { ...cur.preds };
    const had = showSaved();
    if (had && !force) { cur.phase = 'done'; render(); }
    try {
      if (!had || force) { cur.phase = 'busy'; cur.step = 'Checking the game'; render(); }
      const light = await realGetRaw(`/games/${target.id}/sport/${target.sport}/light`);
      if (my !== runToken) return;
      const game = light?.game;
      if (!game) throw new Error("Couldn't read this game from Real.");
      cur.game = game; cur.gameAt = Date.now();
      if (!isEnded(game)) for (const [sl, v] of Object.entries(cur.preds)) { // on again after a stop (a postponed game under the same id, a suspension over): read afresh
        if (v?.graded?.void) { cur.preds[sl] = null; predsThen[sl] = null; try { GM_deleteValue(ck + SLOT_KEYS[sl]); } catch { /* left to be replaced */ } } // (a reading of the game that "wasn't played")
        else if (v?.ended && !v.graded) { v.ended = false; patchSaved(ck + SLOT_KEYS[sl], { ended: false }); }
      }
      if (isEnded(game)) {
        // Never predict a game that's over. Keep showing what was predicted before/during it.
        if (playedOut(game)) for (const [sl, v] of Object.entries(cur.preds)) if (v && !v.ended) { v.ended = true; patchSaved(ck + SLOT_KEYS[sl], { ended: true }); } // (a game stopped or called off isn't over for good)
        if (showSaved()) cur.phase = 'done'; else cur.phase = 'ended';
        render();
        const firstEnd = cur.finalBoxFor !== target.id;
        cur.finalBoxFor = target.id; // (the live check wraps a game up only once)
        if (firstEnd && cur.phase === 'done' && playedOut(game) && !INDIVIDUAL.has(target.sport)) { // the final box, read once: every card then shows how its pick finished
          realGetRaw(`/games/${target.id}/sport/${target.sport}/stats`).then(st => {
            if (!st || !cur.watch || cur.watch.id !== target.id) return;
            if (st.playerBoxScores) cur.liveBox = st.playerBoxScores; if (st.gameBoxScore?.periods) cur.livePeriods = st.gameBoxScore.periods; if (st.gameBoxScore?.teamBoxScores) cur.liveTeamBox = st.gameBoxScore.teamBoxScores;
            cur.boxAt = Date.now(); render();
          }).catch(() => { /* the cards keep the last live numbers */ });
        }
        for (const [sl, v] of Object.entries(cur.preds)) if (v && (v.gradeGaveUp || v.realFails) && !v.graded) { v.gradeGaveUp = null; v.realFails = 0; patchSaved(ck + SLOT_KEYS[sl], { gradeGaveUp: null, realFails: 0 }); } // Real answers for it again
        if (settings.learn && settings.apiKey && playedOut(game)) { // review it once Real's final numbers have settled, rather than at the next background round (not a game stopped or called off)
          let soonest = Infinity;
          for (const [sl, v] of Object.entries(cur.preds)) {
            if (!v || v.graded) continue;
            if (v.suspSeen) { v.suspSeen = null; v.endSeen = 0; v.gradeAfter = null; v.retryAt = 0; v.retryWhy = null; patchSaved(ck + SLOT_KEYS[sl], { suspSeen: null, endSeen: 0, gradeAfter: null, retryAt: 0, retryWhy: null }); } // finished after a suspension: this is its end
            if (!v.endSeen) { v.endSeen = Date.now(); patchSaved(ck + SLOT_KEYS[sl], { endSeen: v.endSeen }); }
            const endedAt = Date.parse(game.gameEndDateTime || game.closedAt || '') || 0, after = game.isPostProcessed ? Date.now() : (endedAt ? Math.min(endedAt, v.endSeen) : v.endSeen) + 20 * 60000; // (settled already: due now)
            if (v.gradeAfter == null || v.gradeAfter > after) { v.gradeAfter = after; patchSaved(ck + SLOT_KEYS[sl], { gradeAfter: after }); }
            soonest = Math.min(soonest, after);
          }
          if (Number.isFinite(soonest)) setTimeout(async () => { await gradePending(); if (cur.key === myKey) { cur.preds = loadPreds(ck); showSaved(); render(); } }, Math.max(3000, soonest - Date.now() + 5000) + Math.floor(Math.random() * 20000)); // (tabs on the same game don't all start at once — the lease settles who reviews)
        }
        return;
      }
      const atHalf = pastHalfway(game), live0 = isLive(game);
      const kind = opts.reason === 'score' || opts.reason === 'drift' ? (atHalf ? 'live2' : 'live')
        : opts.kind || (!live0 ? 'pre' : !atHalf ? 'live' : force && realHalf(cur.preds.half) ? 'live2' : 'half');
      // Coming back to a game never starts a new reading by itself when there's one for this stage already
      // (live in the first half: the pre-game one counts; past halfway: only a real halftime one does).
      const have = kind === 'pre' ? cur.preds.pre : kind === 'live' ? cur.preds.live || cur.preds.pre : kind === 'half' ? (realHalf(cur.preds.half) ? cur.preds.half : null) : cur.preds[kind];
      if (have && !force && !opts.rerun) {
        if (kind === 'pre') {
          // Re-run on its own only if the lines moved a lot since the saved prediction.
          const moved = Math.abs((num(game.pointSpread) ?? 0) - (num(have.lines?.spread) ?? 0)) >= 1.5 || Math.abs((num(game.overUnder) ?? 0) - (num(have.lines?.total) ?? 0)) >= 2.5;
          const old = Date.now() - have.at > 3 * 3600000;
          if (!(moved && old && settings.auto && !isLive(game))) { cur.phase = 'done'; render(); return; }
        } else { cur.phase = 'done'; render(); return; }
      }
      if (!settings.apiKey) { cur.phase = 'nokey'; view.open = true; render(); return; }
      if (!force && (!settings.auto || spend() >= (+settings.dailyBudget || 0))) {
        if (had) { cur.phase = 'done'; render(); return; } // keep showing what we have
        cur.phase = 'ready'; cur.step = !settings.auto ? 'Automatic predictions are off.' : "Today's budget is used up.";
        render(); return;
      }
      if (!force && !atHalf && !opts.rerun) { // wait until you've settled on this game before reading ~50 things from Real
        cur.step = 'Getting ready'; if (!had) render();
        await sleep(2500);
        if (my !== runToken) return;
      }
      const tag = opts.reason === 'score' ? `Score changed (${opts.from} → ${game.awayTeamScore ?? 0}-${game.homeTeamScore ?? 0}): ` : opts.reason === 'drift' ? `Picks moved since the last reading (${opts.from}): ` : kind === 'half' ? 'Halftime update: ' : '';
      if (had) { cur.phase = 'busy'; cur.step = tag ? tag + 'reading the game so far' : 'Updating'; render(); }
      let readAt = Date.now();
      const data = await collect(target.id, target.sport, s => { if (my === runToken) { cur.step = tag + s; render(); } });
      if (my !== runToken) return;
      if (data.ended) { cur.phase = showSaved() ? 'done' : 'ended'; render(); return; }
      // Gathering everything takes about a minute and the game doesn't wait: the score, box, latest plays and flow are read again, so
      // the reading starts from now (1.22, after an IND @ CLE reading made from a score a 6-0 run had already left behind). Not when the
      // gathering was quick anyway, nor while Real's sign-in has lapsed (no waiting for it), and never longer than 8 s; the score is only
      // taken with its own box. One-on-one sports keep what collect() re-pointed to their players.
      if (data.live && !INDIVIDUAL.has(target.sport) && canRead() && Date.now() - readAt > 15000) {
        try {
          const g0 = `/games/${target.id}/sport/${target.sport}`;
          const st2 = !!STATE_CK[target.sport]; // (soccer, hockey: the all-plays feed once more too — one GET — so tonight's score-state lines start from now as well)
          // through the pool, 2 at a time like every other read (the score and box first, Real's biggest answer — the all-plays feed — last);
          // each job waits for its own read, so a slow one keeps its place and no third starts beside it. 8 s in all: what has come by then
          // is used, and nothing not started by then is asked for (1.25 review: the 4–5 reads used to go out at once)
          const qs = ['light', 'stats', 'plays', 'momentum', ...(st2 ? [FEED('all')] : [])], got = [];
          let over = false;
          const reads = pool(qs.map((q, i) => async () => { if (over || my !== runToken) return null; got[i] = await realGetRaw(`${g0}/${q}`).catch(() => null); return got[i]; }), 2);
          await Promise.race([reads, sleep(8000)]); over = true;
          const [l2, s2, p2, m2, f2] = qs.map((_, i) => got[i] ?? null);
          if (my !== runToken) return;
          const g2 = l2?.game, es = g2 && g2.id === target.id ? endState(g2, target.sport) : null;
          if (g2 && g2.id === target.id && (isEnded(g2) || es === 'final' || es === 'regulation' || (es && !force))) { cur.phase = showSaved() ? 'done' : 'ended'; render(); return; } // decided while it was gathered (or, for an automatic reading, regulation's clock ran out — liveCheck's rule): nothing to pay for
          if (g2 && g2.id === target.id && isLive(g2) && s2 && typeof s2 === 'object') {
            data.game = g2; data.stats = s2; if (Array.isArray(p2?.plays)) data.plays = p2;
            if (data.flow) data.flow = { ...data.flow, now: (m2 && flowSummary(m2, target.sport)) || periodSummary(s2, g2, target.sport) || data.flow.now };
            if (st2 && f2) { let pn = null; try { pn = pbpSummary(f2, target.sport); } catch { /* keep the one gathered */ } if (pn) data.extra = { ...data.extra, pbpNow: pn }; }
            readAt = Date.now();
          }
        } catch { /* read as gathered */ }
      }
      cur.step = tag + 'Claude is reading the game (no odds)'; render();
      const briefing = brief(data);
      const now = data.game || game;
      const liveNow = isLive(now) ? `${data.label || 'score'} ${now.awayTeamScore ?? 0}-${now.homeTeamScore ?? 0} (away-home), ${now.periodName ? partName(now.periodName, target.sport) : 'period ' + (now.period || '?')}` : false;
      const T = minConf(), prePred = kind === 'half' ? (predsThen.pre || predsThen.live)?.pred : null, preRec = predsThen.pre || predsThen.live, preWhen = preRec?.live ? `at ${preRec.live.away}-${preRec.live.home}` : 'pre-game';
      const lastRec = opts.reason === 'drift' || opts.reason === 'score' ? latestRec(predsThen) : null;
      const moved = lastRec ? shownOf(lastRec.pred).map(([t, isProp]) => { const st = anchorLive(trackPick(t, isProp, lastRec, now, data.stats?.playerBoxScores), t); return st ? `${shownText(t, isProp)} — ${shownConf(t)}% when made → ~${Math.round(st.p * 100)}% now (${st.txt})${st.done ? ` [${st.done}]` : ''}` : null; }).filter(Boolean) : [];
      const recheck = moved.length ? moved.slice(0, 30) : prePred ? [...(prePred.team_picks || []).filter(t => +t.confidence < T).map(t => `${t.market}: ${t.pick} (${Math.round(t.confidence)}% ${preWhen})`),
        ...(prePred.player_props || []).filter(t => +t.confidence < T).map(t => `${t.player} ${t.market} ${t.pick === 'over' ? 'Over' : 'Under'} ${t.line} (${Math.round(t.confidence)}% ${preWhen})`)].slice(0, 30) : [];
      // every pick the earlier readings showed, with where it stands now — so the picks step doesn't chase the score
      const heldRecs = !liveNow ? [] : heldReadings(predsThen, kind), heldSeen = new Map(); // one line per bet, the newest reading's
      for (const { rec: r } of heldRecs) for (const [t, isProp] of shownOf(r.pred)) { const k = sameBetKey(t, isProp, !!t.promoted, namesOf(r), target.sport, r.at) || `${isProp}|${shownText(t, isProp)}`; heldSeen.set(k, { t, isProp, r }); }
      const held = [...heldSeen.values()].map(({ t, isProp, r }) => { let st = null; try { st = anchorLive(trackPick(t, isProp, r, now, data.stats?.playerBoxScores), t); } catch { /* listed without its live status */ }
        return `${shownText(t, isProp)} — ${shownConf(t)}% ${r.live ? `when it was ${r.live.away}-${r.live.home}` : 'pre-game'}${st ? ` → ${st.done ? st.done : `~${Math.round(st.p * 100)}% now`} (${st.txt})` : ''}`; }).slice(0, 40);
      const res = await askClaude(briefing, linesBrief(data), logsTable(data), liveNow, target.sport, st => { if (my === runToken) { cur.step = tag + st; render(); } }, recheck, data.model || null, held);
      const frac = fracLeft(now, target.sport, liveNow ? data.flow?.now : null), sport = target.sport, sameGame = cur.key === myKey, names = data.names || null;
      // What this read saw of the live game goes to the panel and the tracker (unless the minute-by-minute check has read something newer meanwhile).
      if (sameGame && liveNow) {
        if (!(cur.gameAt > readAt)) { cur.game = now; cur.gameAt = readAt; }
        if (!(cur.boxAt > readAt)) { cur.liveBox = data.stats?.playerBoxScores || cur.liveBox; cur.livePeriods = data.stats?.gameBoxScore?.periods || cur.livePeriods; cur.liveTeamBox = data.stats?.gameBoxScore?.teamBoxScores || cur.liveTeamBox; cur.liveInjuries = data.stats?.stats?.injuries || cur.liveInjuries; }
      }
      tidyProps(res.pred);
      realStatNames(res.pred, data, sport);
      if (liveNow) for (const pl of res.pred.player_projections || []) { try { const b = findBox(data.stats?.playerBoxScores, pl.player); if (b) pl.at = Object.fromEntries((b.statValues || []).map(q => [String(q.label).toLowerCase(), q.value])); } catch { /* priced on his range */ } } // (1.24: his numbers at the reading's moment)
      if (liveNow) for (const t of res.pred.player_props || []) { const v = propValue(findBox(data.stats?.playerBoxScores, t.player), t.market); if (v != null) t.at0 = v; } // where each prop stood when made
      if (liveNow) for (const t of res.pred.team_picks || []) { // …and each corners / cards / shots pick
        const al = countsOf(t); if (!al) continue;
        const tm = teamOf(t, names), sd2 = tm !== undefined ? tm : sideIn(t.market, names), v = teamCount(data.stats?.gameBoxScore?.teamBoxScores, data.stats?.playerBoxScores, sd2 ? (sd2 === 'a' ? now.awayTeamId : now.homeTeamId) : null, al);
        if (v != null) t.at0 = v;
      }
      // 1) a confidence far above what its own projection supports comes down (Claude's own number is kept as against_own)
      checkProps(res.pred);
      checkTeamStats(res.pred, T);
      // 2) the track record corrects what's left — but never lifts a pick past what its own projection supports
      const prevLast = latestRec(predsThen), prevIn = latestIn(predsThen) || (predsThen.pre?.live ? predsThen.pre : null); // (this game's, as they were when the read began — never another game you opened meanwhile)
      const lvl = isLive(now) && endState(now, sport) === 'level', regM = (REG_PERIODS[sport] || 0) * (PERIOD_MIN[sport] || 0); // level at "End …": this reading is made for the overtime next
      const liveG = isLive(now), fracRaw = liveG ? (lvl && regM ? +((OT_MIN[sport] || PERIOD_MIN[sport] || 0) / regM).toFixed(4) : Math.max(0.0005, +fracLeftRaw(now, sport).toFixed(4))) : 1; // (never 0: a reading made at 0:00 must not read as a pre-game one)
      const halfScore = (() => { // the score at halftime, for tracking second-half picks made later in the game
        const per = (data.stats?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null), hp = (REG_PERIODS[sport] || 0) / 2;
        if (Number.isInteger(hp) && hp >= 1 && +now.period > hp && per.length >= hp) return [per.slice(0, hp).reduce((x, q) => x + (+q.awayTeamScore || 0), 0), per.slice(0, hp).reduce((x, q) => x + (+q.homeTeamScore || 0), 0)];
        if (atHalf && Math.abs(frac - 0.5) < 0.08 && liveG) return [+now.awayTeamScore || 0, +now.homeTeamScore || 0];
        return prevIn && sameGame ? gameHalfScore() : null;
      })();
      const liveAt = liveG ? { away: +now.awayTeamScore || 0, home: +now.homeTeamScore || 0, period: now.periodName || (now.period ? 'P' + now.period : ''), pnum: (+now.period || 0) + (lvl ? 1 : 0) || null, clock: now.timeRemainingMinutes != null && sport !== 'soccer' ? `${+now.timeRemainingMinutes || 0}:${String(+now.timeRemainingSeconds || 0).padStart(2, '0')}` : null } : null;
      const recNow = { sport, pred: res.pred, frac: +frac.toFixed(3), fracRaw, names, live: liveAt, atHalf, halfScore };
      const redOf = id => teamStatValue(data.stats?.gameBoxScore?.teamBoxScores, id, [['red']]) || 0, reds0 = liveG && sport === 'soccer' ? [redOf(now.awayTeamId), redOf(now.homeTeamId)] : null; // sendings-off already in when this was made
      const gameNow = liveG ? now : { ...now, status: 'inprogress', isClosed: false, gameEndDateTime: null, closedAt: null, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }; // kick-off: the whole game still to play
      recNow.reds = reds0;
      // the tracker reads the live box, periods and injuries from `cur`: when you've moved on to another game meanwhile, this game's are lent to it for the moment
      const lend = fn => { if (sameGame || !liveG) return fn(); const keep = { liveBox: cur.liveBox, livePeriods: cur.livePeriods, liveTeamBox: cur.liveTeamBox, liveInjuries: cur.liveInjuries, preds: cur.preds };
        Object.assign(cur, { liveBox: data.stats?.playerBoxScores || null, livePeriods: data.stats?.gameBoxScore?.periods || null, liveTeamBox: data.stats?.gameBoxScore?.teamBoxScores || null, liveInjuries: data.stats?.stats?.injuries || null, preds: predsThen });
        try { return fn(); } finally { Object.assign(cur, keep); } };
      const support = (t, isProp, alt) => lend(() => supportOf(t, isProp, alt, recNow, gameNow, data.stats?.playerBoxScores));
      const needs = (t, isProp, alt) => lend(() => needsGoal({ ...t, promoted: !!alt }, isProp, recNow, gameNow, data.stats?.playerBoxScores));
      calibrate(res.pred, sport, undefined, support);
      if (!liveG || fracRaw > 0.1) for (const t of [...(res.pred.team_picks || []), ...(res.pred.player_props || [])]) for (const [k, rk] of [['confidence', 'raw_confidence'], ['alt_confidence', 'raw_alt_confidence']]) if (+t[k] > 95) { if (t[rk] == null) t[rk] = +t[k]; t[k] = 95; }
      fillAlts(res.pred, sport, data.label, T, frac, undefined, names);
      if (sport === 'soccer') soccerAlts(res.pred, T, support, needs, names);
      calibrateScriptAlts(res.pred, sport, undefined, support);
      // 3) the last word: never surer than the script's own price (2nd looks and safer lines included); soccer picks that need a goal ≤ 88%
      priceCheck(res.pred, sport, support, needs);
      // 4) no chasing: a pick on the other side of one from an earlier reading needs a clear margin, and the earlier pick stays in view
      const before = heldReadings(predsThen, kind); // every held reading — the one this replaces too, and the earlier copies inside them
      const decided = (t, isProp, rec) => { try { return !!lend(() => trackPick(t, isProp, rec, now, data.stats?.playerBoxScores))?.done; } catch { return false; } }; // (a held pick the game has already settled)
      const wentAgainst = before.length ? flipCheck(res.pred, before, support, names, sport, liveAt, decided) : [];
      const against = Object.values(wentAgainst.reduce((m, h) => { const e = (m[h.rec.at] ||= { ...snapEarlier(h.rec, true), what: h.rec.live ? `${h.rec.live.away}-${h.rec.live.home}` : h.slot === 'pre' ? 'pre-game' : h.slot === 'half' ? 'halftime' : 'live', slot: h.slot, pred: { projected_points: h.rec.pred?.projected_points, team_picks: [], player_props: [] } }); (h.isProp ? e.pred.player_props : e.pred.team_picks).push(h.t); return m; }, {}));
      ownHitRates(res.pred, data); // how often each prop pick itself won lately, counted from Real's game logs
      if (liveNow) dropSettled(res.pred, now, names);
      // 5) one row per bet: the panel folds the same pick under another name, other rungs of a ladder and the other side of a market into the strongest row
      tagBets(res.pred, names, sport);
      if (liveG) markClosing(res.pred, sport, recNow, fracRaw);
      // 6) the live % starts where each pick was made: the tracker's own price at this moment is kept with it (stampLive0 / anchorLive).
      //    This game's own box is lent for it even when a live check read a newer one meanwhile.
      { const keep = { liveBox: cur.liveBox, livePeriods: cur.livePeriods, liveTeamBox: cur.liveTeamBox, liveInjuries: cur.liveInjuries, preds: cur.preds };
        Object.assign(cur, { liveBox: data.stats?.playerBoxScores || null, livePeriods: data.stats?.gameBoxScore?.periods || null, liveTeamBox: data.stats?.gameBoxScore?.teamBoxScores || null, liveInjuries: data.stats?.stats?.injuries || null, preds: sameGame ? cur.preds : predsThen }); // (this game's readings too: a 2nd-half pick counts from this game's halftime score, never another game's)
        try { stampLive0(res.pred, recNow, liveG ? gameNow : { ...gameNow, fracKnown: startFrac(sport) }, data.stats?.playerBoxScores); } /* (pre-game: priced where the tracker first sees the game — the first pitch reads as half an inning in) */ catch (e) { noteOnce('Could not stamp where the picks were made', errLine(e)); } finally { Object.assign(cur, keep); } }
      // Paid for, so always keep it — even if you've moved on to another page in the meantime.
      addSpend(res.cost);
      const out = { at: Date.now(), ver: VER, start: game.dateTime, kind, pred: res.pred, atHalf, frac: +frac.toFixed(3), fracRaw, bar: T, trigger: opts.reason || null, from: opts.from || null,
        autoUpdates: kind !== 'pre' ? (prevLast?.autoUpdates || 0) + (opts.reason === 'score' ? 1 : 0) : 0, driftUpdates: kind !== 'pre' ? (prevLast?.driftUpdates || 0) + (opts.reason === 'drift' ? 1 : 0) : 0, names, halfScore, reds: reds0, against,
        earlier: kind !== 'pre' && prevIn ? [snapEarlier(prevIn), ...(prevIn.earlier || [])].filter(Boolean).slice(0, 3) : [], usedRecord: getLearn(sport).games, cost: res.cost, model: res.model, truncated: res.truncated, lines: { spread: game.pointSpread, total: game.overUnder },
        briefChars: briefing.length, label: data.label, sport, live: liveAt, facts0: liveG ? (() => { try { const F0 = finalFacts(sport, now, data.stats, names, null); return { ppg: F0.ppg || null, hr: F0.hr || null, reds: F0.reds || null }; } catch { return null; } })() : null, sections: briefSections(briefing, sideWords(names, [data.game?.awayTeam?.key, data.game?.homeTeam?.key, data.game?.awayTeam?.name, data.game?.homeTeam?.name]), INDIVIDUAL.has(sport) ? 'PLAYER' : 'TEAM') };
      gs(ck + SLOT_KEYS[kind], out);
      auditPred(out, data, now);
      if (briefing.length > BRIEF_MAX * 1.15) note('Brief much longer than planned', `${target.sport}: ${briefing.length} chars`);
      if (cur.key !== myKey) return;
      cur.preds[kind] = out; view.which = kind;
      showSaved(); cur.phase = 'done'; if (!had || !view.userTab || view.tab === 'results') view.tab = 'team'; render();
      if (liveG) setTimeout(liveCheck, 1500); // the read took a minute: bring the score and the live lines up to date right away
      if (kind === 'pre') setTimeout(() => seedPool(target.sport), 5000);
    } catch (err) {
      if (my !== runToken) return;
      const m = String(err && err.message || err);
      if (m === 'no-headers' && !opts.waitedHeaders) { // a lapsed sign-in: wait for Real to renew it and carry on by itself
        if (!showSaved()) { cur.phase = 'busy'; cur.step = 'Waiting for Real\'s sign-in on this page — click Real\'s Feed or Game tab, or reload the page (F5); it carries on by itself'; cur.waitSign = true; } else cur.phase = 'done';
        render();
        const waitFrom = Date.now(), back = await headersBack(4 * 60000);
        if (my !== runToken || cur.key !== myKey) return;
        cur.waitSign = false;
        if (back) { run(force, { ...opts, waitedHeaders: true }); return; }
        if (!hiddenSince(waitFrom) && !lateSeen) note('Real didn\'t sign this page in', `${target.sport}: waited 4 minutes for Real's app to renew its sign-in with the tab in front`); // (a tab in the background sleeps: expected there)
      } else if (m !== 'cancelled' && m !== 'no-headers') note('Prediction failed', errLine(err));
      if (showSaved()) { cur.phase = 'done'; render(); return; }
      cur.phase = 'error';
      cur.error = m === 'no-headers' ? (readerRefused() ? READER_NO_TXT : lateSeen ? lateTxt() : "Real hasn't signed this page in for a while — reload the page, or press Try again.")
        : /invalid x-api-key|authentication/i.test(m) ? 'Your Claude API key was rejected. Check it in ⚙.'
        : /credit|billing|balance/i.test(m) ? 'Your Anthropic account is out of credit.' : m;
      render();
    }
  }

  const PART_GAME = /quarter|period|inning|\b(1st|first) half\b|\b1h\b|\bq[1-4]\b|\b[1-4]q\b|\b(1st|2nd|3rd|4th)\b(?! half)/i;
  /** Looks over a new prediction for mistakes and gaps, and logs them (nothing is shown unless you open 🔧). */
  function auditPred(rec, data, game) {
    try {
      const p = rec.pred || {}, sport = rec.sport, live = isLive(game), box = data?.stats?.playerBoxScores;
      if (HOOPS.has(sport) && data && !data.model && Object.values(data.flow?.sched || {}).length >= 2 && Object.values(data.flow.sched).every(l => l.length >= 3)) note('No scoring model for a basketball game', `${sport}: schedule games on file ${Object.values(data.flow?.sched || {}).map(l => l.length).join(' / ') || 'none'}`);
      if (data && !INDIVIDUAL.has(sport) && !Object.keys(data.extra?.pbp || {}).length) note('No play-by-play read', sport);
      // 1.19: the tables that carry the readings to the picks step, and the new sources behind the in-depth sections
      if (!INDIVIDUAL.has(sport) && Array.isArray(p.team_picks) && p.team_picks.length && !(p.period_points || []).length && !(p.team_stats || []).length && !(p.market_reads || []).length) noteOnce('Reading came back without the score by part, team numbers and yes/no chances', sport);
      if (data && !INDIVIDUAL.has(sport) && Object.values(data.extra?.pbp || {}).some(sm => sm && Object.keys(sm.tg?.a || {}).length) && !Object.keys(data.extra?.tags || {}).length) noteOnce('No names for Real\'s play tags could be read', sport);
      if (data && sport === 'tennis' && data.extra && !Object.keys(data.extra.tennis || {}).length) noteOnce('No tennis matches could be read point by point', sport);
      if (!p.projected_points || !Number.isFinite(+p.projected_points.away) || !Number.isFinite(+p.projected_points.home)) note('Claude gave no projected score', sport);
      else if (live && fracLeftRaw(game, sport) > 0.1 && ((+game.awayTeamScore > 0 && +p.projected_points.away <= +game.awayTeamScore) || (+game.homeTeamScore > 0 && +p.projected_points.home <= +game.homeTeamScore))) note('Projected final at or below the score already on the board', `${sport}: projected ${p.projected_points.away}-${p.projected_points.home} at ${game.awayTeamScore}-${game.homeTeamScore}`);
      if (rec.atHalf && (+(rec.fracRaw ?? rec.frac) || 1) > 0.6 && !rec.trigger) note('Halftime reading made early', `${sport}: ${Math.round((1 - (+(rec.fracRaw ?? rec.frac) || 1)) * 100)}% of the game played, period ${game?.period ?? '?'} ${game?.timeRemainingMinutes ?? '?'}:${game?.timeRemainingSeconds ?? '?'} (${game?.periodName || 'no period name'})`);
      if (rec.truncated) note('Claude ran out of room', `${sport}: brief ${rec.briefChars} chars`);
      if (data?.model && p.claude_points) { const base = data.model.live || data.model.pre, c = +p.claude_points.away + +p.claude_points.home; if (Math.abs(c - base.final) > 2 * (base.sd || 15)) note('Claude far from the scoring model', `${sport}: Claude ${c.toFixed(1)} vs model ${base.final.toFixed(1)} (typical miss ±${(base.sd || 0).toFixed(1)})`); }
      const pp = p.projected_points, T = pp ? +pp.away + +pp.home : NaN, sides = {};
      for (const [t, isProp] of shownOf(p)) {
        const txt = shownText(t, isProp), c = shownConf(t), shown = String(isProp ? (t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`) : t.promoted ? t.alt_pick : t.pick) || '';
        if (!Number.isFinite(c) || c <= 0 || c > 99 || (c >= 97 && (live ? fracLeftRaw(game, sport) : 1) > 0.25)) note('Odd confidence', `${txt} ${c}%`); // near the end, 97% is normal
        if (live) {
          if (!isProp && pickState({ ...t, pick: shown }, game)) note('Already-decided pick was shown', `${sport}: ${txt}`);
          const lm = trackPick(t, isProp, rec, game, box);
          if (lm && !lm.done && Math.abs(lm.p * 100 - c) >= 25) note('Confidence far from the live math', `${sport}: ${txt} — said ${c}%, the score and clock say ~${Math.round(lm.p * 100)}% (${lm.txt})`);
          if (!lm && !INDIVIDUAL.has(sport)) {
            if (PART_GAME.test(`${t.market} ${shown}`)) noteOnce('Live tracker skips part-game markets', `${sport}: "${t.market}"`);
            else if (isProp) { const b = findBox(box, t.player); noteOnce('Prop the live tracker can\'t read', `${sport}: "${t.market}" / "${shown}"`, b ? 'box labels ' + Object.keys(statMap(b.statValues)).join(',') : `player "${t.player}" not found in the live box`); }
            else noteOnce('Pick the live tracker can\'t read', `${sport}: "${t.market}" / "${shown}"`, `teams ${JSON.stringify(rec.names || rec.label)}`);
          }
        }
        const over = /\bover\b/i.test(shown) || (isProp && !/under/i.test(shown) && t.pick !== 'under'), under = /\bunder\b/i.test(shown) || (isProp && t.pick === 'under' && !/over/i.test(shown)), L = isProp ? lineIn(shown) : pickLine(shown);
        // a pick that disagrees with its own reading
        if (!isProp && Number.isFinite(T) && Number.isFinite(L) && (over || under) && /total/i.test(t.market || '') && !countsOf(t) && !teamStatAlts(t.market || '') && !(t.team && !/^(game|both|match|total|all|none|-)$/i.test(String(t.team))) && !/half|quarter|period|team|1st|2nd|3rd|4th/i.test(t.market || '') && !PART_MARKET.test(`${t.market || ''} ${shown}`.toLowerCase()) && !(rec.names && Object.values(rec.names).flat().some(n => n && lettersOnly(t.market).includes(lettersOnly(n)))))
          if (over ? T < L - 1 : T > L + 1) note('Pick against its own reading', `${sport}: ${txt} (${c}%) but the reading projects a ${T.toFixed(1)} total`);
        if (isProp && !t.against_own && !t.alt_against_own && againstProj(t, shown, over) && (propChance(t, shown, over) ?? 0) * 100 < c - 15) note('Pick against its own reading', `${sport}: ${txt} (${c}%) but projects ${t.projection}`);
        // a "safer" line that isn't safer
        if (t.promoted && (over || under)) { const main = isProp ? numIn(t.line) : pickLine(t.pick); if (Number.isFinite(main) && Number.isFinite(L) && (over ? L > main : L < main)) note('Safer line isn\'t safer', `${sport}: main ${isProp ? t.line : t.pick} → shown ${shown}`); }
        // two shown picks on one market that can't both win
        if (over || under) {
          const key = (isProp ? normName(t.player) + '|' : '') + String(t.market || '').toLowerCase().replace(/\(.*?\)|alt|[\d.]+/g, '').replace(/\s+/g, ' ').trim();
          const sd2 = (sides[key] ||= { o: [], u: [] }); (over ? sd2.o : sd2.u).push([L, txt]);
        }
      }
      for (const v of Object.values(sides)) for (const [lo, a] of v.o) for (const [hi, b] of v.u) if (Number.isFinite(lo) && Number.isFinite(hi) && hi <= lo) note('Shown picks that can\'t both win', `${sport}: ${a} and ${b}`);
    } catch (e) { note('Audit crashed', errLine(e)); }
  }
  /** A compact copy of a replaced in-game reading's shown picks, so they can still be tracked. */
  function snapEarlier(r, evenEmpty = false) {
    const sh = shownOf(r?.pred);
    if (!sh.length && !evenEmpty) return null;
    return { halfScore: halfOf(r) || gameHalfScore(), fracRaw: r.fracRaw, what: r.trigger === 'score' ? `after the score went to ${r.live ? `${r.live.away}-${r.live.home}` : '…'}` : r.trigger === 'drift' ? 'in-game update' : r.atHalf ? 'halftime' : r.kind === 'pre' ? 'first look' : 'live', at: r.at, live: r.live, frac: r.frac, atHalf: r.atHalf, sport: r.sport, label: r.label, names: r.names, reds: r.reds,
      pred: { projected_points: r.pred?.projected_points, team_picks: sh.filter(x => !x[1]).map(x => x[0]), player_props: sh.filter(x => x[1]).map(x => x[0]) } };
  }
  let clockSeen = null;
  // While a game you're looking at (or have pinned) is live: check the score (one small request) — every minute for low-scoring
  // sports once a prediction is up, every 2 minutes otherwise — keep the panel's live score current, make the halftime update once
  // the game passes halfway, and in soccer/hockey/baseball remake the in-game prediction when the score changes (up to 3 times a game).
  let lastLiveCheck = 0, lastAutoRun = 0, signedOutAt = 0, liveChecking = false, liveCheckFrom = 0, liveRound = 0;
  /** A game that is on, or should be by now (a pause can start before the first read that shows it live). */
  const dueLive = g => !!g && !isEnded(g) && (isLive(g) || (Date.parse(g.dateTime || '') || Infinity) <= Date.now());
  async function liveCheck() {
    if (liveChecking && (Date.now() - liveCheckFrom < 180000 || document.hidden)) return;
    if (liveChecking) noteOnce('A live check got stuck', 'a round took over three minutes — a new one took over');
    const me = ++liveRound, mine = () => me === liveRound; // a round a newer one took over writes nothing more
    liveChecking = true; liveCheckFrom = Date.now();
    try {
      if (!cur.watch || document.hidden) return;
      // While a fresh read is being made the reading on screen stays up, and its score and live lines keep updating; nothing new is started.
      const busy = cur.phase === 'busy';
      if (busy && !(cur.data && cur.game && isLive(cur.game))) return;
      const closely = Object.values(cur.preds).some(Boolean); // once there's a prediction, check every minute so the live tracker stays current
      if (!closely && Date.now() - lastLiveCheck < 115000) return;
      const g = cur.game;
      if (g && isEnded(g)) { // over: wrap it up once (a final seen while a reading was being made too); stopped or called off: a look now and then, in case it's on again
        if (playedOut(g)) { if (!busy && cur.finalBoxFor !== cur.watch.id) run(false); return; }
        if (Date.now() - lastLiveCheck < 5 * 60000) return;
      }
      if (g && !isLive(g) && new Date(g.dateTime) - Date.now() > 60000) return; // hasn't started
      lastLiveCheck = Date.now();
      if (!canRead()) { // Real's sign-in lapsed (and Real's own reader isn't there): skip this round (the live lines stay as they were, marked paused) and nudge the app to renew it
        nudgeApp();
        signedOutAt ||= Date.now();
        render(); // the panel shows the pause at once (pausedFor), and how old the score is
        if (Date.now() - signedOutAt > 5 * 60000 && !hiddenSince(signedOutAt) && !lateSeen) noteOnce('Real stayed signed out', `${cur.watch.sport}: no sign-in from Real for 5+ minutes with the tab in front — the live lines paused`); // (in the background it's Chrome letting the tab sleep)
        return;
      }
      const watch = cur.watch, askedAt = Date.now();
      const light = await realGetRaw(`/games/${watch.id}/sport/${watch.sport}/light`);
      if (!mine()) return;
      const game = light?.game;
      if (game) signedOutAt = 0; // (a read went through: no pause — kept until then, so its "since" doesn't move while Real keeps refusing)
      if (!game || !cur.watch || cur.watch.id !== watch.id || game.id !== cur.watch.id) { render(); return; } // (no answer: the panel says how old its score is)
      const was = cur.game;
      cur.game = game; cur.gameAt = askedAt;
      if (was && isLive(game) && (+was.awayTeamScore || 0) + (+was.homeTeamScore || 0) !== (+game.awayTeamScore || 0) + (+game.homeTeamScore || 0)) render(); // a score: show it at once, before the box score is read
      if (isEnded(game)) { if (!busy && (playedOut(game) || !was || !isEnded(was))) run(false); render(); return; } // (still stopped: nothing new to do)
      if (game.timeRemainingMinutes != null && cur.watch.sport !== 'soccer' && PERIOD_MIN[cur.watch.sport]) {
        const sp = cur.watch.sport, secs = (+game.timeRemainingMinutes || 0) * 60 + (+game.timeRemainingSeconds || 0), pc = clockSeen;
        let votes = 0; // the clock has to move the same way twice in a row (never from a 0:00 break) before the tracker switches direction
        if (pc && pc.id === cur.watch.id && pc.period === +game.period && pc.secs > 0 && Date.now() - pc.at < 6 * 60000) {
          const d = secs - pc.secs, dir = d >= 45 ? 1 : d <= -45 ? -1 : 0;
          votes = dir && Math.sign(pc.votes || 0) === dir ? (pc.votes || 0) + dir : dir;
          if (votes >= 2 && !countsUp(sp)) { clockUp[sp] = true; gs('clockUp', clockUp); note('Real\'s clock counts up in this sport — the tracker switched over', sp); }
          else if (votes <= -2 && countsUp(sp)) { clockUp[sp] = false; gs('clockUp', clockUp); note('Real\'s clock counts down in this sport — the tracker switched over', sp); }
        }
        clockSeen = { id: cur.watch.id, period: +game.period, secs, at: Date.now(), votes };
      }
      const half = cur.preds.half, rec = latestRec(cur.preds), recs = Object.values(cur.preds).filter(Boolean);
      const anyProps = recs.some(r => r && (shownOf(r.pred).some(x => x[1]) || (r.earlier || []).some(e => e.pred?.player_props?.length)));
      const anyPart = recs.some(r => r && shownOf(r.pred).some(([t, isP]) => gameWindow(`${t.market} ${t.pick} ${t.alt_pick || ''}`.toLowerCase(), cur.watch.sport, r, 1) || (!isP && (countsOf(t) || teamStatAlts(t.market || '')))));
      if (rec && isLive(game) && (anyProps || anyPart || watch.sport === 'soccer')) { // soccer: the box also carries tonight's xG, red cards and substitutions, which every goal pick's live price uses
        const boxAt = Date.now(), st = await realGetRaw(`/games/${watch.id}/sport/${watch.sport}/stats`).catch(e => { if (String(e?.message || e) === 'no-headers' && dueLive(cur.game)) signedOutAt ||= Date.now(); return null; });
        if (!mine() || !cur.watch || cur.watch.id !== watch.id) return;
        if (st) cur.boxAt = boxAt;
        if (st?.playerBoxScores) cur.liveBox = st.playerBoxScores; if (st?.gameBoxScore?.periods) cur.livePeriods = st.gameBoxScore.periods; if (st?.gameBoxScore?.teamBoxScores) cur.liveTeamBox = st.gameBoxScore.teamBoxScores; if (st?.stats) cur.liveInjuries = st.stats.injuries || [];
      }
      if (busy || cur.phase === 'busy') { if (cur.phase === 'busy') render(); return; } // a read is under way (or one started while this was checking)
      if (endState(game, watch.sport)) { render(); return; } // regulation's clock has run out (0:00, "End 2nd", level before overtime): no automatic reading — the picks settle, or overtime is priced
      const auto = o => { if (Date.now() - lastAutoRun < 180000) { render(); return; } lastAutoRun = Date.now(); run(false, o); }; // never more than one automatic update every 3 minutes
      if (pastHalfway(game) && !realHalf(half)) { auto({ kind: 'half', rerun: !!half }); return; }
      const base = rec;
      if (base && isLive(game) && !INDIVIDUAL.has(cur.watch.sport) && fracLeftRaw(game, cur.watch.sport) > 0 && !(cur.watch.sport === 'soccer' && +game.period > 2)) for (const [t, isProp] of shownOf(base.pred)) { try { if (!trackPick(t, isProp, base, game, cur.liveBox) && !PART_GAME.test(`${t.market} ${t.pick}`) && !(isProp && !cur.liveBox)) noteOnce(isProp ? 'Prop the live tracker can\'t read' : 'Pick the live tracker can\'t read', `${cur.watch.sport}: "${t.market}" / "${isProp ? (t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`) : t.promoted ? t.alt_pick : t.pick}"`, isProp ? (() => { const bx = findBox(cur.liveBox, t.player); return bx ? 'box labels ' + Object.keys(statMap(bx.statValues)).join(',') : `player "${t.player}" not found in the live box`; })() : `teams ${JSON.stringify(namesOf(base))}`); } catch (e) { noteOnce('Live tracker crashed', errLine(e)); } }
      // Beyond the pre-game reading and the halftime second look, a fresh read comes only when the live tracker shows the game
      // has really moved a shown pick (20+ points — a goal, a run, a scoreless stretch, a player stuck on a number). A score on
      // its own doesn't trigger one: the live lines already show where each pick stands. At most two a game, 10+ minutes apart.
      const extra = (base?.autoUpdates || 0) + (base?.driftUpdates || 0);
      if (base && isLive(game) && settings.auto && extra < 2 && Date.now() - (base.at || 0) >= 10 * 60000 && (+(base.fracRaw ?? base.frac) || 1) - fracLeftRaw(game, cur.watch.sport) >= 0.08) {
        const mv = shownOf(base.pred).map(([t, isProp]) => ({ t, isProp, st: anchorLive(trackPick(t, isProp, base, game, cur.liveBox), t) })).filter(x => x.st && !x.st.done && shownConf(x.t) - x.st.p * 100 >= SLIP_PTS);
        if (mv.length) {
          const was0 = base.live || { away: 0, home: 0 }, scored = +was0.away !== +(game.awayTeamScore || 0) || +was0.home !== +(game.homeTeamScore || 0);
          auto(scored ? { kind: 'half', rerun: true, reason: 'score', from: `${+was0.away || 0}-${+was0.home || 0}` } : { kind: 'half', rerun: true, reason: 'drift', from: mv.slice(0, 2).map(x => shownText(x.t, x.isProp)).join(', ') }); // (named, never a live %)
          return;
        }
      }
      render();
    } catch (e) {
      if (String(e?.message || e) === 'no-headers') { if (!cur.game || dueLive(cur.game)) signedOutAt ||= Date.now(); } // the round that found the sign-in gone: the pause starts here
      else note('Live check crashed', errLine(e));
      render();
    }
    finally { if (mine()) liveChecking = false; }
  }
  setInterval(() => { liveCheck(); }, 60000);
  onSignedIn = () => { // back from a lapse: the note, then catch up now (the pause line goes at once)
    if (!signedOutAt) return;
    const from = Math.min(signedOutAt, cur.gameAt || signedOutAt), mins = (Date.now() - from) / 60000; // from the last good read
    if (cur.watch && mins > 2) note('Live lines were paused', `${cur.watch.sport}: no fresh read for ${Math.round(mins)} min — Real's page hadn't renewed its sign-in`);
    signedOutAt = 0;
    if (cur.watch && (!cur.game || dueLive(cur.game)) && !document.hidden) liveCheck();
    render();
  };
  /** How long the live lines have been paused for want of Real's sign-in (ms, at least 1), or 0 — from the live check that found the
   *  sign-in gone, for a game that is on or should be by now (or one the panel hasn't read yet), until Real's page signs a request again. */
  const pausedFor = () => (signedOutAt && !canRead() && cur.watch && (!cur.game || dueLive(cur.game)) ? Math.max(1, Date.now() - signedOutAt) : 0);
  /** How long the live score on screen has gone without a fresh read although the live check has asked (ms), or 0: Real not answering,
   *  or a sign-in it keeps refusing. */
  const staleFor = () => (cur.game && isLive(cur.game) && cur.gameAt && Date.now() - cur.gameAt > 150000 && lastLiveCheck - cur.gameAt > 30000 ? Date.now() - cur.gameAt : 0);
  // Back on the tab after it was hidden: catch up right away instead of waiting for the next round.
  document.addEventListener('visibilitychange', e => { if (e.isTrusted && !document.hidden && cur.watch && Date.now() - lastLiveCheck > 20000) liveCheck(); });


  // Watch for game pages. A game page's address is a short code, and the app loads /games/{id}/sport/{sport}/feed for it.
  // We remember which address belongs to which game, because Real sometimes reopens a game from its cache without asking again.
  const pathMap = gv('paths', {});
  const remember = (path, hit) => {
    if (pathMap[path] && pathMap[path].id === hit.id) return;
    pathMap[path] = { id: hit.id, sport: hit.sport };
    const keys = Object.keys(pathMap); if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete pathMap[k]);
    gs('paths', pathMap);
  };
  function activate(hit, path) {
    signedOutAt = 0; cur.waitSign = false; // a pause belongs to the game it happened on
    cur.gameAt = 0; cur.key = `${hit.sport}:${hit.id}`; cur.gameId = hit.id; cur.sport = hit.sport; cur.path = path; cur.offPage = false;
    cur.watch = { id: hit.id, sport: hit.sport }; cur.game = null; cur.preds = emptyPreds(); cur.liveBox = cur.livePeriods = cur.liveTeamBox = cur.liveInjuries = null; cur.finalBoxFor = null;
    cur.data = null; cur.phase = 'idle'; view.settings = false; view.record = false; view.diag = false; view.which = null; view.userTab = false; view.tab = 'team'; view.riskOpen.clear(); view.plOpen.clear();
    gs('lastGame', { id: hit.id, sport: hit.sport });
    mount(); render(); run(false);
  }
  /** Pinned and not on a game page: keep showing the last game's saved prediction (never starts a new one). */
  function showPinned() {
    if (!cur.key) {
      const last = gv('lastGame', null);
      if (!last) return;
      const ck = cacheKey(last.sport, last.id);
      cur.preds = loadPreds(ck);
      if (!showSaved()) return;
      cur.key = `${last.sport}:${last.id}`; cur.gameId = null; cur.sport = last.sport; cur.watch = { id: last.id, sport: last.sport }; cur.phase = 'done';
    }
    const unseenHere = !!cur.unseen && cur.unseen.path === location.pathname;
    if (cur.offPage && host && document.documentElement.contains(host)) return; // already showing — nothing changed
    cur.gameId = null; // a prediction already running carries on and shows up here when it's done
    cur.offPage = true; cur.path = null;
    if (!cur.data && cur.phase !== 'busy' && !unseenHere) return unmount();
    if (!host || !document.documentElement.contains(host)) mount();
    render();
  }

  let lastPath = '', leftKey = null;
  /** Which game a game page is. Real's app loads the page's own feed as it opens; but a game you just left (or one in another pane)
   *  can refresh its feed right after, and a game Real already has cached may not ask for its feed at all. So: the first feed the
   *  page asks for while it opens wins, except the game you just came from; then the game this address was last seen with;
   *  then a slower first load; and only if nothing else shows up for a few seconds, the same game as before. */
  /** The two teams a game page's title names ("Wizards vs Hornets Predictions, Odds & Preview - Nov 30, 2026 | Real Sports App"), or null. */
  const titleTeams = () => { const m = /^\s*(.+?)\s+(?:vs\.?|@|at)\s+(.+?)(?:\s+(?:Predictions|Prediction|Live|Score|Scores|Odds|Preview|Game|Stats|Box Score|Highlights|Recap)\b|\s+[-|–]|\s*$)/i.exec(String(document.title || '').split(' | ')[0]); return m ? [m[1].trim(), m[2].trim()] : null; };
  /** 1.22.2 — a game page Real opened from its own cache (no feed asked for, an address not seen before): the game a saved reading names,
   *  by the page title's two teams — the one nearest in time (a rematch is another game), within a day and a half of its start. Looked
   *  for once per address, after the title is there. → { id, sport } or null. */
  const titleTried = new Map();
  function gameByTitle(path) {
    if (titleTried.has(path)) return titleTried.get(path);
    const tt = titleTeams();
    if (!tt) return null; // (no title yet: looked for again on the next tick)
    const low = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(), is = (list, nm) => (list || []).some(x => low(x).length >= 2 && (low(x) === low(nm) || low(nm).endsWith(' ' + low(x))));
    let best = null;
    try {
      for (const k of GM_listValues() || []) {
        const m = /^pred:([a-z]+):(\d+)(?::live|:half|:live2)?$/.exec(k);
        if (!m) continue;
        const r = gv(k, null), nm = r?.names;
        if (!nm || !((is(nm.a, tt[0]) && is(nm.h, tt[1])) || (is(nm.a, tt[1]) && is(nm.h, tt[0])))) continue;
        const d = Math.abs(Date.now() - (Date.parse(r.start || '') || r.at || 0));
        if (d <= 36 * 3600e3 && (!best || d < best.d)) best = { id: +m[2], sport: m[1], d };
      }
    } catch { best = null; }
    const hit = best ? { id: best.id, sport: best.sport } : null;
    titleTried.set(path, hit);
    return hit;
  }
  /** 1.23.2 — a game the panel has never seen, opened from Real's cache (the report's "/yOTEivFEEL9bb · Wild vs Ducks Live Score & Player
   *  Stats - Dec 1, 2026"): that day's games read from Real's own slate (/home/{sport}/day/next — GET, the same list Real's home page reads),
   *  the likeliest sports first (the one on screen, the last game's, the ones read most), stopping at the first whose two teams (in tennis,
   *  players) are the title's. Once per address, at most 11 reads. → { id, sport } or null. */
  const slateTried = new Map(); // path → 'pending' | { id, sport } | null
  const SLATE_SPORTS = ['nba', 'nhl', 'nfl', 'ncaam', 'ncaaf', 'soccer', 'ncaaw', 'wnba', 'mlb', 'ncaabb', 'tennis'];
  async function gameBySlate(path) {
    const tt = titleTeams();
    if (!tt) return null;
    const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }, ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dm = /\b([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})\b/.exec(String(document.title || '')), mo = dm ? MON[dm[1].toLowerCase()] : undefined;
    const day = mo !== undefined ? ymd(new Date(+dm[3], mo, +dm[2])) : ymd(new Date());
    const read = {}; try { for (const k of GM_listValues() || []) { const m = /^pred:([a-z]+):/.exec(k); if (m) read[m[1]] = (read[m[1]] || 0) + 1; } } catch { /* the usual order */ }
    const order = [...new Set([cur.sport, gv('lastGame', null)?.sport, ...Object.keys(read).sort((x, y) => read[y] - read[x]), ...SLATE_SPORTS])].filter(sp => SLATE_SPORTS.includes(sp)).slice(0, 11);
    const low = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(), is = (list, nm) => list.some(x => low(x).length >= 2 && (low(x) === low(nm) || low(nm).endsWith(' ' + low(x))));
    const who = (t, pl) => [t?.key, t?.name, t?.displayName, pl?.displayName, pl?.lastName, pl ? `${pl.firstName || ''} ${pl.lastName || ''}` : ''];
    for (const sp of order) {
      if (!canRead()) return 'nosign'; // (Real isn't signing this tab in: looked up again once it is)
      const j = await realGetRaw(`/home/${sp}/day/next?cohort=0&day=${day}`).catch(e => (String(e?.message || e) === 'no-headers' ? 'nosign' : null));
      if (j === 'nosign') return 'nosign';
      for (const g of j?.content?.games || []) {
        const A = who(g.awayTeam, g.awayPlayer), H = who(g.homeTeam, g.homePlayer);
        if (g.id != null && ((is(A, tt[0]) && is(H, tt[1])) || (is(A, tt[1]) && is(H, tt[0])))) return { id: +g.id, sport: g.sport || sp };
      }
    }
    return null;
  }
  function gameForPath(path) {
    const keyOf = x => `${x.sport}:${x.id}`;
    const since = seenGames.filter(x => x.at >= pathAt - 1500 && (x.path === path || x.at <= pathAt + 300));
    const fresh = since.filter(x => keyOf(x) !== leftKey);
    const opening = fresh.find(x => x.at <= pathAt + 3000);
    if (opening) { remember(path, opening); return opening; }
    if (pathMap[path]) return pathMap[path];
    if (fresh.length) { remember(path, fresh[0]); return fresh[0]; }
    if (since.length && Date.now() - pathAt > 4000) return since[0];
    return null;
  }
  setInterval(() => {
    const path = location.pathname;
    if (path !== lastPath) { lastPath = path; pathAt = Date.now(); leftKey = cur.key; if (cur.unseen && cur.unseen.path !== path) { cur.unseen = null; if (host && document.documentElement.contains(host)) render(); } } // (a notice belongs to its own page)
    const shortCode = /^\/[A-Za-z0-9]{8,16}$/.test(path);
    let hit = null;
    if (shortCode) {
      hit = gameForPath(path);
      if (!hit && Date.now() - pathAt > 2500) {
        hit = gameByTitle(path);
        if (!hit) { const sl = slateTried.get(path); if (sl && sl !== 'pending') hit = sl; else if (sl === undefined && titleTeams() && canRead()) { slateTried.set(path, 'pending'); gameBySlate(path).then(h => (h === 'nosign' ? slateTried.delete(path) : slateTried.set(path, h || null)), () => slateTried.set(path, null)); } } // (never seen: that day's games on Real's own slate)
        if (hit) remember(path, hit);
      }
    }
    if (hit) {
      if (cur.unseen) cur.unseen = null;
      if (cur.key === `${hit.sport}:${hit.id}` && cur.gameId && host && document.documentElement.contains(host)) return;
      activate(hit, path);
      return;
    }
    if (shortCode && cur.path === path && Date.now() - pathAt < 5000) return; // page still loading
    // a game page whose game can't be told (Real opened it from its cache, and no saved reading names its teams): said, never passed off as
    // the last game — reloading the page makes Real load it, and the panel picks it up
    if (shortCode && Date.now() - pathAt > 6000 && titleTeams()) {
      // a game page whose game can't be told: without a sign-in from Real the panel can't look it up yet (1.23.3, the report's "Wild vs Ducks":
      // Real opened it from its cache and made no request at all) — said so, nothing logged, and the look-up runs the moment Real signs the page
      // in; after a look-up that found nothing it's said and logged
      const sl = slateTried.get(path), noSign = !canRead() && sl === undefined;
      if (sl === null && (cur.unseen?.path !== path || cur.unseen.noSign)) { cur.unseen = { path }; noteOnce('Could not tell which game this page is', `${path} · "${clip(String(document.title || '').split(' | ')[0], 90)}" · Real didn't load its feed here, no saved reading names these teams, and that day's games on Real didn't either`); if (host && document.documentElement.contains(host)) render(); }
      else if (noSign && cur.unseen?.path !== path) { cur.unseen = { path, noSign: true }; if (host && document.documentElement.contains(host)) render(); }
      else if (!noSign && cur.unseen?.noSign && cur.unseen.path === path && sl !== null) { cur.unseen = null; if (host && document.documentElement.contains(host)) render(); } // (signed in now: the look-up is on its way)
    }
    else if (!shortCode && cur.unseen) cur.unseen = null;
    if (settings.pinned || (shortCode && cur.unseen?.path === path)) { showPinned(); return; }
    if (cur.gameId) { cur.gameId = null; cur.path = null; runToken++; }
    cur.watch = null; cur.key = null; // unpinned and off the game: stop watching it
    unmount();
  }, 400);
})();
