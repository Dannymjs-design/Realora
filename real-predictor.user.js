// ==UserScript==
// @name         Real Predictor — AI picks for Real Sports games
// @namespace    https://github.com/vvloset
// @version      1.18.0
// @description  Opens with every game on realapp.com, every sport: Claude reads the game without any odds — polls, posts and chat, standings, rest, head-to-head, each side's recent games in full (period scores + box scores), how each side's last 20 games unfolded minute by minute (momentum, scoring times, comebacks) and every key player's game logs, then gives team picks, player prop picks and projected stats for every player. Pin the panel to keep it on screen. Saved per game; never runs on games that are over.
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
    'claude-haiku-5-5': { label: 'Haiku 5.5 (cheapest)', inUsd: 0.10, outUsd: 0.50 },
    'claude-opus-5-5': { label: 'Opus 5.5 (smartest, priciest)', inUsd: 4, outUsd: 20 },
  };
  const DEFAULTS = { apiKey: '', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 3, open: true, pinned: true, learn: true, minConf: 60 };
  const gv = (k, d) => { try { const v = GM_getValue(k); return v === undefined ? d : v; } catch { return d; } };
  const gs = (k, v) => { try { GM_setValue(k, v); } catch { /* ignore */ } };
  const settings = Object.assign({}, DEFAULTS, gv('settings', {}));
  const saveSettings = () => gs('settings', settings);

  /* ================================================================== */
  /*  Problem log: anything that looks wrong while you use the panel —   */
  /*  errors, failed reads, picks the tracker can't read, picks that     */
  /*  disagree with their own reading, odd text on screen — collected    */
  /*  on its own, so it can go to Claude in one batch (🔧 → Copy).       */
  /*  Never holds your API key or Real's sign-in headers.                */
  /* ================================================================== */
  const diag = gv('diag', null) || { since: Date.now(), items: {} };
  let diagDirty = false, diagWhere = () => '';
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
  setInterval(() => { if (diagDirty) { diagDirty = false; gs('diag', diag); } }, 4000);
  for (const [k, it] of Object.entries(diag.items)) if (it.sent && it.last <= it.sent && Date.now() - it.sent > 7 * 86400000) delete diag.items[k]; // sent a week ago and never seen again
  const diagNew = it => !it.sent || it.last > it.sent; // not sent yet, or it happened again after it was sent
  const diagCount = () => Object.values(diag.items).filter(diagNew).reduce((a, x) => a + (x.sent ? x.n - (x.nSent || 0) : x.n), 0);
  const errLine = e => `${(e && e.message) || e}${e && e.stack ? ' @ ' + String(e.stack).split('\n').slice(1, 3).map(x => x.trim().replace(/^at /, '')).join(' < ') : ''}`;
  function diagReport() {
    const fresh = Object.values(diag.items).filter(diagNew), items = (fresh.length ? fresh : Object.values(diag.items)).sort((a, b) => b.n - a.n || b.last - a.last);
    const out = [`REAL PREDICTOR PROBLEM REPORT · v${VER} · ${fresh.length ? `new since ${diag.lastCopy ? 'the last copy (' + new Date(diag.lastCopy).toLocaleString() + ')' : new Date(diag.since).toLocaleString()}` : 'nothing new since the last copy — this is everything again'} · ${items.length} kinds`,
      `Browser: ${navigator.userAgent.replace(/\s*\([^)]*KHTML[^)]*\)/, '').slice(0, 140)} · settings: ${settings.model}, auto ${settings.auto}, bar ${settings.minConf}%, learn ${settings.learn}, budget $${settings.dailyBudget}`, ''];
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
  const loadPreds = ck => Object.fromEntries(Object.entries(SLOT_KEYS).map(([sl, x]) => [sl, gv(ck + x, null)]));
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

  const nativeFetch = W.fetch.bind(W);
  let appHeaders = null, appHeadersAt = 0;
  const headerWaiters = [];
  const seenGames = []; // { id, sport, at, path }
  // A game page always loads its own feed: /games/{id}/sport/{sport}/feed. Post and player pages don't.
  const GAME_RE = /\/games\/(\d+)\/sport\/([a-z]+)\/feed\b/;

  function wrappedFetch(input, init) {
    try {
      const url = typeof input === 'string' ? input : input && input.url;
      if (url && url.startsWith(API)) {
        let h = init && init.headers;
        if (h && typeof h.forEach === 'function' && !(h instanceof Array)) { const o = {}; h.forEach((v, k) => { o[k] = v; }); h = o; }
        if (input && typeof input !== 'string' && input.headers && !h) { const o = {}; input.headers.forEach((v, k) => { o[k] = v; }); h = o; }
        if (h && Object.keys(h).some(k => /^real-/i.test(k))) {
          appHeaders = Object.assign({}, h); appHeadersAt = Date.now();
          headerWaiters.splice(0).forEach(fn => fn());
        }
        const m = GAME_RE.exec(url);
        if (m) seenGames.push({ id: +m[1], sport: m[2], at: Date.now(), path: location.pathname });
        if (seenGames.length > 50) seenGames.splice(0, seenGames.length - 50);
      }
    } catch { /* never get in the app's way */ }
    return nativeFetch(input, init);
  }
  try { W.fetch = wrappedFetch; } catch { /* ignore */ }

  let nudgedAt = 0, pathAt = 0; // pathAt: when the page's address last changed
  /** Real's sign-in on the page runs out now and then and is only renewed when Real's own app asks for something. This gives the app
   *  the same nudge as clicking back into the window (it refreshes what's on screen with its own reads), at most every 20 seconds. */
  const nudgeApp = () => {
    if (Date.now() - nudgedAt < 20000 || Date.now() - pathAt < 6000) return;
    nudgedAt = Date.now();
    try { const E = W.Event || Event; W.dispatchEvent(new E('focus')); W.document.dispatchEvent(new E('visibilitychange')); W.dispatchEvent(new E('online')); } catch { /* only a nudge */ }
  };
  const waitForFreshHeaders = (ms = 12000) => new Promise(res => {
    const t = setTimeout(res, ms);
    headerWaiters.push(() => { clearTimeout(t); res(); });
    nudgeApp();
  });
  /** Resolves true once Real hands the page a fresh sign-in, false if it doesn't within ms. */
  const headersBack = ms => new Promise(res => { if (appHeaders) { res(true); return; } const t = setTimeout(() => res(false), ms); headerWaiters.push(() => { clearTimeout(t); res(true); }); nudgeApp(); });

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
  async function realGetRaw(path, { retry = true, tries = 0 } = {}) {
    if (!appHeaders) await waitForFreshHeaders(12000);
    if (!appHeaders) throw new Error('no-headers');
    const used = appHeaders;
    await throttle();
    // Only ever GET: the script reads, it never posts, votes, comments or touches predictions/wagers.
    const r = await nativeFetch(API + path, { method: 'GET', headers: used });
    if (r.status === 429) {
      if (tries >= 3) { note('Real rate limit', path.split('?')[0].replace(/\d+/g, '#')); return null; }
      const after = +r.headers.get('retry-after');
      const wait = after > 0 ? Math.min(after * 1000, 15000) : 1500 * 2 ** tries;
      nextSlot = Math.max(nextSlot, Date.now() + wait); // everyone waits, not just this request
      await sleep(wait);
      return realGetRaw(path, { retry, tries: tries + 1 });
    }
    if ((r.status === 401 || r.status === 403) && retry) {
      // The token expired: wait for the app's next request to hand us a new one.
      if (appHeaders === used) { appHeaders = null; await waitForFreshHeaders(15000); }
      return realGetRaw(path, { retry: false, tries });
    }
    if (!r.ok) { note('Real read failed', `${r.status} ${path.split('?')[0].replace(/\d+/g, '#')}`); return null; }
    return r.json().catch(e => { note('Real sent something that isn\'t JSON', path.split('?')[0].replace(/\d+/g, '#')); return null; });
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
  const BRIEF_MAX = 170000;  // characters — roughly 45–50k tokens, keeps a game under ~20¢ on Sonnet

  /* ---------- game flow from Real's momentum feed (score at every point of the game, who was pushing, scoring times) */
  const LOW_SCORING = new Set(['soccer', 'nhl', 'mlb', 'ncaabb', 'nfl', 'ncaaf']); // where "who scored first" matters
  const PERIODS = { nba: 4, wnba: 4, ncaaw: 4, nfl: 4, ncaaf: 4, ncaam: 2, soccer: 2, nhl: 3, mlb: 9, ncaabb: 9, tennis: 3 };
  /** Boils one game's momentum feed down to a small summary (kept forever once the game is over). */
  function flowSummary(j) {
    const m = j && j.momentumInfo, g = j && j.game;
    if (!m || !g) return null;
    const fr = (m.scrubFrames || []).map(f => ({ x: +f.x, a: +f.awayScore || 0, h: +f.homeScore || 0 })).filter(f => Number.isFinite(f.x)).sort((p, q) => p.x - q.x);
    if (fr.length < 2) return null;
    const ax = (m.momentumAxis || []).map(a => ({ l: String(a.label || ''), x: +a.x / 100 })).filter(a => Number.isFinite(a.x)).sort((p, q) => p.x - q.x);
    const ht = ax.find(a => a.l === 'HT');
    const bounds = ht ? [0, ht.x] : ax.map(a => a.x);
    const labels = ht ? ['H1', 'H2'] : ax.map(a => a.l);
    if (!bounds.length) return null;
    const at = x => { let s = { a: 0, h: 0 }; for (const f of fr) { if (f.x <= x + 1e-6) s = f; else break; } return [s.a, s.h]; };
    const last = fr[fr.length - 1];
    const fin = [g.awayTeamScore != null ? +g.awayTeamScore : last.a, g.homeTeamScore != null ? +g.homeTeamScore : last.h];
    const cum = bounds.map((b, i) => (i === 0 ? [0, 0] : at(b))).concat([fin]);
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
    // minute by minute: the score at every 1/16 of regulation (overtime excluded), momentum per eighth, the latest run
    const regLab = ax.find(a => /^(OT|SO|ET|\d+OT)/i.test(a.l));
    const regEnd = regLab && regLab.x > 0 ? regLab.x : 1;
    const tl = Array.from({ length: 17 }, (_, k) => (k === 0 ? [0, 0] : at((k / 16) * regEnd)));
    const ms = Array.from({ length: 8 }, (_, k) => { const b0 = (k / 8) * regEnd, b1 = ((k + 1) / 8) * regEnd, ys = pts.filter(q => q.x >= b0 && q.x < b1).map(q => q.y); return ys.length ? +(ys.reduce((x, y) => x + y, 0) / ys.length).toFixed(2) : null; });
    const xNow = +(last.x / regEnd).toFixed(3);
    const back = at(last.x - 0.1 * regEnd), run10 = [last.a - back[0], last.h - back[1]];
    return { a: g.awayTeamId, h: g.homeTeamId, t: g.dateTime, lab: labels, cum, fin, mo, first, maxA, maxH, ev, tl, ms, xNow, run10 };
  }
  /** Same shape as flowSummary, built from period-by-period scores (and the clock when live) — for games where Real has no
   *  minute-by-minute feed (college football, some others). Scoring is spread evenly within each period, so it's coarser. */
  const REG_PERIODS = { nba: 4, wnba: 4, ncaaw: 4, ncaam: 2, nfl: 4, ncaaf: 4, nhl: 3, soccer: 2, mlb: 9, ncaabb: 9 };
  const PERIOD_MIN = { nba: 12, wnba: 10, ncaaw: 10, ncaam: 20, nfl: 15, ncaaf: 15, nhl: 20, soccer: 45 };
  function periodSummary(stats, game, sport) {
    const per = (stats?.gameBoxScore?.periods || []).filter(p => p.awayTeamScore != null && p.homeTeamScore != null);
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
  const FEED = view => `feed?version=2&view=${view}&viewFrame=default`;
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
  /** How much the shown projected total leans on the model vs Claude: learned from both one's misses on your graded games
   *  (starts at 60% model — the backtests favour it), never below 20% or above 85% either way. */
  function modelWeight(sport, live) {
    const prior = TOTAL_SD[sport] || 15, mx = getLearn(sport).mix?.[live ? 'live' : 'pre'], k = 10;
    const mseC = ((mx?.c || 0) + k * prior * prior * 1.5) / ((mx?.n || 0) + k), mseM = ((mx?.m || 0) + k * prior * prior) / ((mx?.n || 0) + k);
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
    for (const k of idx.slice(-2500)) if (k.startsWith(pre)) { const v = cacheGet(k); if (v && v.tl) out.set(k, v); }
    for (const [id, v] of Object.entries(extra || {})) if (v && v.tl) out.set(pre + id, v);
    return [...out.values()];
  }
  function cachePut(key, v) {
    try {
      GM_setValue(key, JSON.stringify(v));
      const idx = JSON.parse(GM_getValue('flowidx', '[]'));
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
    const game = light && light.game;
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
      const [na, nt] = INDIVIDUAL.has(sport) ? [null, null] : await pool([() => realGet(`${g}/${FEED('all')}`), () => realGet(`${g}/${FEED('top')}`)], 2);
      memo.extra = { ...memo.extra, pbpNow: pbpSummary(na, sport) || memo.extra?.pbpNow, topNow: topSummary(nt, sport) || memo.extra?.topNow, siDetail };
      return { ...memo, game, live, stats: stats || memo.stats, players: players || memo.players, posts: posts || memo.posts, markets: markets || memo.markets, comments: comments || memo.comments, lineup, plays,
        flow: memo.flow ? { ...memo.flow, now: (nowMom && flowSummary(nowMom)) || periodSummary(stats, game, sport) || memo.flow.now } : memo.flow, extra: { ...memo.extra, fans: fans || memo.extra?.fans, liveShots: liveShots ? shotSummary(liveShots, sport) : null }, fast: true };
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

    const teamIds = [game.awayTeamId, game.homeTeamId].filter(Boolean);
    const solo = INDIVIDUAL.has(sport);
    onStep(solo ? 'Reading both sides\' history' : 'Reading both teams');
    const teamData = await pool(teamIds.flatMap(t => [
      () => (solo ? null : realGet(`/teams/${t}/sport/${sport}/roster/stats?gameId=${gameId}`)),
      () => realGet(`/teams/${t}/sport/${sport}/recentgames`),
      () => realGet(`/teams/${t}/sport/${sport}`), // city and full name ("Cleveland", "Cleveland Cavaliers") — the team inside a game only has "CLE / Cavaliers"
    ]), 2);

    // Polls, the comments under them, and how the main lines moved.
    const pollIds = [...new Set((posts?.posts || []).flatMap(p => [p.additionalInfo?.pollId, ...(p.content?.nodes || []).map(n => n.pollId)]).filter(Boolean))].slice(0, 12);
    const talked = (posts?.posts || []).filter(p => p.commentCount > 0).sort((a, b) => b.commentCount - a.commentCount).slice(0, 4);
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
      const missing = [];
      for (const id of want) { const c = flowGet(sport, id); if (c) sums[id] = c; else missing.push(id); }
      if (missing.length) onStep(`Reading ${missing.length} games minute by minute${want.length - missing.length ? ` (${want.length - missing.length} already saved)` : ''}`);
      const got = await pool(missing.map(id => () => realGet(`/games/${id}/sport/${sport}/momentum`)), 2);
      const noFeed = [];
      missing.forEach((id, i) => {
        const j = got[i];
        if (!j || !j.game) return;
        const s2 = flowSummary(j);
        if (!s2 && isEnded(j.game)) { noFeed.push([id, j.game]); return; }
        if (isEnded(j.game)) flowPut(sport, id, s2 || { none: 1 }); // finished games never change, so each is read only once
        sums[id] = s2 || { none: 1 };
      });
      if (noFeed.length) { // no minute-by-minute feed for these: build the timeline from their period scores instead
        onStep(`Reading ${noFeed.length} games period by period`);
        const st = await pool(noFeed.map(([id]) => () => realGet(`/games/${id}/sport/${sport}/stats`)), 2);
        noFeed.forEach(([id, gm], i) => { const s2 = periodSummary(st[i], gm, sport) || { none: 1 }; flowPut(sport, id, s2); sums[id] = s2; });
      }
      const nowMom = live ? await realGet(`${g}/momentum`) : null;
      flow = { perTeam, sums, h2h, sched: schedOut, now: live ? (nowMom && flowSummary(nowMom)) || periodSummary(stats, game, sport) : null };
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
      const pbpIds = [...new Set(teamIds.flatMap(t => (flow?.perTeam?.[t]?.length ? flow.perTeam[t] : recentIds).slice(-PBP_GAMES)))];
      const pbp = {}, top = {}, miss = [], missTop = [];
      for (const id of pbpIds) {
        const c = cacheGet(`pbp1:${sport}:${id}`); if (c) pbp[id] = c; else miss.push(id);
        const t = cacheGet(`top1:${sport}:${id}`); if (t) top[id] = t; else missTop.push(id);
      }
      if (miss.length) onStep(`Reading ${miss.length} games play by play (every play, run and drought)`);
      const gotP = await pool(miss.map(id => () => realGet(`/games/${id}/sport/${sport}/${FEED('all')}`)), 2);
      miss.forEach((id, i) => { const v = pbpSummary(gotP[i], sport); if (!v) return; pbp[id] = v; if (v.ended) cachePut(`pbp1:${sport}:${id}`, v); });
      const gotT = await pool(missTop.map(id => () => realGet(`/games/${id}/sport/${sport}/${FEED('top')}`)), 2);
      missTop.forEach((id, i) => { const v = topSummary(gotT[i], sport); if (!v) return; top[id] = v; if (v.ended) cachePut(`top1:${sport}:${id}`, v); });
      extra.pbp = pbp; extra.top = top;
      if (live) { const [na, nt] = await pool([() => realGet(`${g}/${FEED('all')}`), () => realGet(`${g}/${FEED('top')}`)], 2); extra.pbpNow = pbpSummary(na, sport); extra.topNow = topSummary(nt, sport); }
      // What people said in each side's last two games (kept once read) — injuries, who sat, who looked off
      const talkIds = [...new Set(teamIds.flatMap(t => (flow?.perTeam?.[t] || []).slice(-2)))];
      const past = {}, missC = [];
      for (const id of talkIds) { const c = cacheGet(`cmt1:${sport}:${id}`); if (c) past[id] = c; else missC.push(id); }
      const gotC = await pool(missC.map(id => () => realGet(`/comments/type/game/entity/${id}?sport=${sport}`)), 2);
      missC.forEach((id, i) => {
        const list = (gotC[i]?.comments || []).map(c => clip(c.plainText || c.text || (typeof c.content === 'string' ? c.content : textOfNodes(c.content?.nodes)) || '', 140)).filter(Boolean).slice(0, 14);
        past[id] = list; if (gotC[i]) cachePut(`cmt1:${sport}:${id}`, list);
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

    const result = { game, live, stats, players, posts, markets, comments, postComments, lineup, plays, teamIds, teamData, polls, history, deep, key: keyPlayers, feeds,
      compare, teamFeeds: [awayFeed, homeFeed], teamSplits: { awayRoad, homeHome, awayL10, homeL10 }, predMarkets, splits, flow, extra };
    staticMemo = { key: `${sport}:${gameId}`, at: Date.now(), data: result };
    return result;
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
    const periodsLine = (periods, a, h) => (periods || []).filter(p => p.awayTeamScore != null || p.homeTeamScore != null).map(p => `${p.label} ${p.awayTeamScore ?? '-'}-${p.homeTeamScore ?? '-'}`).join(' · ') + (periods?.length ? ` (${tk(a)}-${tk(h)})` : '');
    const L = [];
    const when = new Date(game.dateTime);

    // ---------- the game itself
    const meta = d.stats?.metadata || {};
    L.push(`# GAME (${sport.toUpperCase()}${game.seasonType ? ', ' + game.seasonType : ''})`);
    if (sport === 'golf') L.push(`${meta.tournamentName || 'Tournament'} — ${meta.courseName || ''} ${meta.city || ''} ${meta.countryCode || ''} — starts ${when.toUTCString()} — purse ${meta.purse || '?'} — status ${game.status}${meta.champion ? ` — defending champion ${meta.champion}` : ''}`);
    else L.push(`${tn(game.awayTeamId)} ${solo ? 'vs' : '@'} ${tn(game.homeTeamId)} — ${when.toUTCString()} — status: ${game.status}${game.context ? ` — ${game.context.replace(/\n/g, ' · ')}` : ''}`);
    if (meta.eventName) L.push(`Event: ${meta.eventName}${meta.segment ? ` (${meta.segment} card)` : ''}${meta.possibleRounds ? `, ${meta.possibleRounds} rounds` : ''}`);
    if (!solo && (game.seriesWins != null || game.channel)) L.push(`${game.seriesWins != null ? `Series ${game.seriesWins}-${game.seriesLosses}` : ''}${game.channel ? `${game.seriesWins != null ? ', ' : ''}TV ${game.channel}` : ''}`);
    const details = (meta.details || []).map(x => x && (x.label || x)).filter(x => typeof x === 'string');
    if (details.length) L.push('Details: ' + details.join(' · '));
    if (game.awayTeamRank || game.homeTeamRank) L.push(`Rankings: ${tk(game.awayTeamId)} ${game.awayTeamRank ? '#' + game.awayTeamRank : 'unranked'}, ${tk(game.homeTeamId)} ${game.homeTeamRank ? '#' + game.homeTeamRank : 'unranked'}`);

    // ---------- live: the game so far
    if (d.live) {
      L.push(`\n# LIVE NOW — ${tk(game.awayTeamId)} ${game.awayTeamScore ?? '-'} - ${game.homeTeamScore ?? '-'} ${tk(game.homeTeamId)}, ${game.periodName || 'period ' + game.period}, clock ${game.timeRemainingMinutes ?? ''}:${String(game.timeRemainingSeconds ?? '').padStart(2, '0')}`);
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
        const evs = (fn.ev || []).map(e => `${e[0] != null ? e[0] + "'" : `${fn.lab[e[2] - 1] || 'OT'}${pmin && e[4] != null ? ` ~${Math.round(Math.min(e[4], 1) * pmin)}'` : ''}`} ${tk(e[1] === 'h' ? fn.h : fn.a)}${e[3] && e[3] !== 'G' ? ' (' + ({ T: 'TD', F: 'FG', S: 'safety' }[e[3]] || e[3]) + ')' : ''}`);
        const mo = lab.map((l, k) => (fn.mo?.[k] == null ? null : `${l} ${tk(fn.mo[k] >= 0 ? fn.h : fn.a)} on top (${Math.abs(fn.mo[k]).toFixed(2)})`)).filter(Boolean);
        L.push(`Flow so far: ${fn.first ? `${tk(fn.first === 'h' ? fn.h : fn.a)} scored first · ` : ''}biggest lead ${tk(fn.a)} ${fn.maxA} / ${tk(fn.h)} ${fn.maxH}${evs.length ? ` · scoring times: ${evs.join(', ')}` : ''}${mo.length ? ` · Real momentum by period: ${mo.join(' · ')}` : ''}`);
      }
      if (pl.length) L.push('Recent plays: ' + pl.map(p => `[P${p.period} ${p.timeRemainingMinutes ?? ''}:${String(p.timeRemainingSeconds ?? '').padStart(2, '0')} ${p.awayTeamScore}-${p.homeTeamScore}] ${clip(playTxt(p), 110)}`).join(' | '));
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
        if (mdl.live) {
          const Lv = mdl.live;
          ML.push(`Right now (${Lv.ot ? 'overtime' : Math.round(Lv.f * 100) + '% of regulation played'}, ${tk(A)} ${Lv.sc[0]}-${Lv.sc[1]} ${tk(H)}): projected final ${tk(A)} ${f1(Lv.a)} – ${tk(H)} ${f1(Lv.h)}, total ${f1(Lv.T)}${Lv.otPts >= 0.3 ? ` (+${f1(Lv.otPts)} for the chance of overtime → ${f1(Lv.final)})` : ''} · typical miss ±${f1(Lv.sd)} → middle half ${band(Lv.final, Lv.sd)}`);
          if (!Lv.ot) ML.push(`  how: the score so far, plus the rest of the game mostly at the pre-game rate — tonight's pace gets ${Math.round(Lv.w * 100)}% weight, because it barely predicts the rest — with ${Math.round((1 - Lv.share) * 100)}% of a game's scoring still to come from this point (${Lv.shapeN ? `measured on ${Lv.shapeN} games on file` : 'even spread until games are on file'}) · points per minute tonight ${Lv.ppmNow.toFixed(2)} vs ${(P.T / mdl.reg).toFixed(2)} expected`);
        }
        ML.push(`RULE: use this for projected_points unless something specific moves it — a key player out that the season numbers don't already reflect, a lineup change, a blowout's garbage time — and then move it by a measured amount and say why in key_factors. Never project the rest of a game from tonight's pace alone. (Backtested on ~120 recent NBA and college games from Real: before tip it missed by 11–18 points on average, as good as the best pre-game numbers; at halftime it missed by 8–13 where "on pace for" missed by 12–18.)`);
        L.push(`\n# SCORING MODEL (the script's own numbers from Real's results)\n` + ML.join('\n'));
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
          .map(([pos, st2]) => `${pos}: ` + Object.entries(st2).slice(0, 9).map(([l, v]) => `${l} ${(v / n).toFixed(1)}`).join(', '));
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
        const us = {}, them = {}; let n = 0; const clock = new Set();
        for (const full of Object.values(d.deep || {})) {
          const tb = full?.gameBoxScore?.teamBoxScores || [];
          const mine = tb.find(t => t.teamId === tid), opp = tb.find(t => t.teamId !== tid);
          if (!mine || !mine.statValues?.length) continue;
          n++;
          for (const [src, acc] of [[mine, us], [opp, them]]) for (const q of src?.statValues || []) {
            const v = parseV(q.value); if (!v) continue;
            if (/:/.test(String(q.value))) clock.add(q.label);
            const a = (acc[q.label] ||= v.map(() => 0)); if (a.length !== v.length) continue; v.forEach((x, k) => { a[k] += x; });
          }
        }
        if (n < 2) continue;
        const line = acc => Object.entries(acc).map(([l, a]) => `${l} ${fmtV(l, a, n, clock.has(l))}`).join(', ');
        box.push(`${tk(tid)} — avg over last ${n} games: ${line(us)}\n  opponents vs ${tk(tid)}: ${line(them)}`);
      }
      const KEY = { soccer: 'cor = corners, yellow/red = cards, sot = shots on target, xG = expected goals, tkl = tackles, pos = possession', nhl: 'sog = shots on goal, pim = penalty minutes, blks = blocked shots, gva/tka = giveaways/takeaways, fo% = faceoffs won', nfl: 'yds = total yards, ruyds/pyds = rushing/passing yards, fd = first downs, to = turnovers, sack = sacks, int = interceptions, top = time of possession', ncaaf: 'yds = total yards, ruyds/pyds = rushing/passing yards, fd = first downs, to = turnovers, sack = sacks, int = interceptions' };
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
        const recAll = {};
        if (ST) for (const cid of Object.keys(ST.tables || {}).sort((a, b) => (a === 'T25') - (b === 'T25'))) for (const r of ST.tables[cid].rows) if (!recAll[r.id]) recAll[r.id] = r;
        const rated = new Set(['primary', 'secondary'].flatMap(t => (d.extra?.ranks?.[t]?.team || []).map(x => x[0])));
        const college = /^ncaa/.test(sport);
        const tierOf = (oppId, rank) => {
          if (rank) return 'strong';
          const r = recAll[oppId];
          if (r) { const gp = r.w + r.l + (r.t || 0); return gp && (r.w + 0.5 * (r.t || 0)) / gp > 0.5 ? 'strong' : 'mid'; }
          if (rated.has(oppId)) return 'strong';
          return college ? 'small' : 'mid';
        };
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
          const playedIn = {}, stat = {}, weight = {}, names = {};
          for (const id of ids) {
            const set = (playedIn[id] = new Set());
            for (const b of d.deep[id].playerBoxScores || []) {
              if (b.teamId !== tid || !appeared(b)) continue;
              const bpos = String(b.position || b.player?.position || '');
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
          for (const sj of [...subjects.values()].sort((a, b) => (weight[b.id] || 0) - (weight[a.id] || 0)).slice(0, 4)) {
            const without = ids.filter(id => !playedIn[id].has(sj.id)), withIt = ids.filter(id => playedIn[id].has(sj.id));
            if (!without.length) continue;
            if (!withIt.length) { WL.push(`${tk(tid)} without ${sj.name}${sj.status ? ` (${sj.status} tonight)` : ''}: has missed all of the last ${ids.length}, so their recent form already reflects his absence`); continue; }
            const team = list => { const rs = list.map(id => resOf(gmeta[id], tid)); return `${wdl(rs.map(x => x.r))} (avg ${f1(avgOf(rs.map(x => x.us)))}-${f1(avgOf(rs.map(x => x.them)))})`; };
            const mates = Object.keys(weight).map(Number).filter(pid => pid !== sj.id).sort((a, b) => weight[b] - weight[a]).slice(0, 5).map(pid => {
              const av = (list, k) => avgOf(list.map(id => stat[pid]?.[id]?.[k]).filter(v => v != null && Number.isFinite(v)));
              const parts = WW.map(k => { const a = av(without, k), b = av(withIt, k); return a == null || b == null ? null : `${k} ${f1(a)} vs ${f1(b)}`; }).filter(Boolean);
              return parts.length ? `${names[pid]}: ${parts.join(', ')}` : null;
            }).filter(Boolean);
            WL.push(`${tk(tid)} without ${sj.name}${sj.status ? ` (${sj.status} tonight)` : ''}: missed ${without.length} of the last ${ids.length} — team ${team(without)} without him vs ${team(withIt)} with him${mates.length ? `\n  teammates without → with: ${mates.join(' | ')}` : ''}`);
          }
        }
        if (WL.length) L.push(`\n# WITH / WITHOUT (recent games each side played without a key player, and how teammates' numbers moved)\n` + WL.join('\n'));
      }

      // basketball: pace, efficiency and the four factors from the box scores
      if (HOOPS.has(sport)) {
        const PL = [];
        for (const tid of d.teamIds) {
          let n = 0; const s = { P: 0, myP: 0, oP: 0, pts: 0, opts: 0, fgm: 0, fga: 0, tpm: 0, fta: 0, oreb: 0, dreb: 0, to: 0, ofgm: 0, ofga: 0, otpm: 0, ofta: 0, ooreb: 0, odreb: 0, oto: 0 };
          for (const id of teamGames(tid)) {
            const [me, op] = sideBox(d.deep[id], tid);
            if (!me || !op) continue;
            const f = t => { const m = statMap(t.statValues), fg = parseStat(m.fg) || [0, 0], tp = parseStat(m['3fg']) || [0, 0], ft = parseStat(m.fts) || [0, 0]; return { fgm: fg[0], fga: fg[1] || 0, tpm: tp[0], ftm: ft[0], fta: ft[1] || 0, oreb: firstNum(m.oreb) || 0, dreb: firstNum(m.dreb) || 0, to: firstNum(m.to) || 0 }; };
            const a = f(me), b = f(op);
            if (!a.fga || !b.fga) continue;
            const poss = x => x.fga + 0.44 * x.fta - x.oreb + x.to;
            n++; s.P += (poss(a) + poss(b)) / 2; s.myP += poss(a); s.oP += poss(b);
            s.pts += 2 * a.fgm + a.tpm + a.ftm; s.opts += 2 * b.fgm + b.tpm + b.ftm;
            for (const k of ['fgm', 'fga', 'tpm', 'fta', 'oreb', 'dreb', 'to']) { s[k] += a[k]; s['o' + k] += b[k]; }
          }
          if (n < 2) continue;
          const pc = v => `${(100 * v).toFixed(1)}%`;
          PL.push(`${tk(tid)} — last ${n}: pace ${(s.P / n).toFixed(1)} possessions/game · offensive rating ${(100 * s.pts / s.P).toFixed(1)} · defensive rating ${(100 * s.opts / s.P).toFixed(1)} · net ${(100 * (s.pts - s.opts) / s.P).toFixed(1)} · four factors (own / allowed): eFG ${pc((s.fgm + 0.5 * s.tpm) / s.fga)} / ${pc((s.ofgm + 0.5 * s.otpm) / s.ofga)}, turnover rate ${pc(s.to / s.myP)} / ${pc(s.oto / s.oP)}, off. rebound rate ${pc(s.oreb / (s.oreb + s.odreb))} / ${pc(s.ooreb / (s.ooreb + s.dreb))}, free-throw rate ${(s.fta / s.fga).toFixed(2)} / ${(s.ofta / s.ofga).toFixed(2)}`);
        }
        if (PL.length) L.push(`\n# PACE & EFFICIENCY (per 100 possessions, computed from the recent box scores)\n` + PL.join('\n'));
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
        const EL = [];
        for (const tid of d.teamIds) {
          let n = 0; const s = { yds: 0, plays: 0, oyds: 0, oplays: 0, to: 0, oto: 0, pts: 0, opts: 0 };
          for (const id of teamGames(tid)) {
            const full = d.deep[id], [me, op] = sideBox(full, tid);
            if (!me || !op) continue;
            const plays = team => (full.playerBoxScores || []).filter(b => b.teamId === team).reduce((acc, b) => { const m = statMap(b.statValues); return acc + ((parseStat(m['c/att']) || [0, 0])[1] || 0) + (firstNum(m.car) || 0); }, 0);
            const a = plays(tid), b = plays(op.teamId);
            if (!a || !b) continue;
            const mm = statMap(me.statValues), om = statMap(op.statValues), r = resOf(gmeta[id], tid);
            n++; s.yds += firstNum(mm.yds) || 0; s.oyds += firstNum(om.yds) || 0; s.plays += a; s.oplays += b; s.to += firstNum(mm.to) || 0; s.oto += firstNum(om.to) || 0; s.pts += r.us; s.opts += r.them;
          }
          if (n < 2) continue;
          const tm = (s.oto - s.to) / n;
          EL.push(`${tk(tid)} — last ${n}: yards/play ${(s.yds / s.plays).toFixed(2)} (allowed ${(s.oyds / s.oplays).toFixed(2)}) · plays/game ${(s.plays / n).toFixed(1)} (opponents ${(s.oplays / n).toFixed(1)}) · points/play ${(s.pts / s.plays).toFixed(3)} (allowed ${(s.opts / s.oplays).toFixed(3)}) · turnover margin ${tm >= 0 ? '+' : ''}${tm.toFixed(1)}/game`);
        }
        if (EL.length) L.push(`\n# PER-PLAY EFFICIENCY (plays = pass attempts + carries)\n` + EL.join('\n'));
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
            const per = (d.deep?.[x.id]?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null);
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
        const perP = labels.map((l, k) => { const rs = rows.filter(r => r.f[k] !== undefined); return `${l} ${avg(rs.map(r => r.f[k]), 1)}-${avg(rs.map(r => r.a[k]), 1)}`; }).join(' · ') + (extra ? ` · went past regulation in ${extra}/${n2}` : '');
        const H1f = sum(rows.map(r => r.h1f)), H2f = sum(rows.map(r => r.h2f));
        const after = labels[K - 1];
        const wonLate = rows.filter(r => r.h2f > r.h2a).length, surged = rows.filter(r => r.h2f > r.h1f).length;
        const state = r => (r.h1f > r.h1a ? 'leading' : r.h1f < r.h1a ? 'trailing' : 'level');
        const rec = st2 => { const rs = rows.filter(r => state(r) === st2); if (!rs.length) return null; const w = rs.filter(r => r.res === 'W').length, dd = rs.filter(r => r.res === 'D').length, l = rs.filter(r => r.res === 'L').length; return `${st2} → ${w}-${dd ? dd + '-' : ''}${l}`; };
        flow.push(`${tk(tid)} — last ${n2} games${viaFeed ? ' (this season + last)' : ''}, avg for-against by period: ${perP}`);
        flow.push(`  through ${after}: ${avg(rows.map(r => r.h1f), 1)}-${avg(rows.map(r => r.h1a), 1)} · after ${after}: ${avg(rows.map(r => r.h2f), 1)}-${avg(rows.map(r => r.h2a), 1)} (${H1f + H2f ? Math.round((100 * H2f) / (H1f + H2f)) : 0}% of their scoring comes after ${after}) · won the part after ${after} in ${wonLate}/${n2} · scored more after ${after} than before in ${surged}/${n2}`);
        flow.push(`  result by situation after ${after} (W-${sport === 'soccer' ? 'D-' : ''}L): ${['leading', 'level', 'trailing'].map(rec).filter(Boolean).join(' · ')}`);
        const wdl = rs => `${rs.filter(r => r.res === 'W').length}-${sport === 'soccer' ? rs.filter(r => r.res === 'D').length + '-' : ''}${rs.filter(r => r.res === 'L').length}`;
        if (viaFeed) {
          if (LOW_SCORING.has(sport) && rows.some(r => r.first)) {
            const fs = rows.filter(r => r.first === 'us'), fo = rows.filter(r => r.first === 'them');
            flow.push(`  scored first in ${fs.length}/${n2} → ${wdl(fs)} · opponent scored first in ${fo.length}/${n2} → ${wdl(fo)}`);
          }
          if (LOW_SCORING.has(sport)) {
            const s1 = rows.filter(r => r.f[0] > 0).length, a1 = rows.filter(r => r.a[0] > 0).length, any = rows.filter(r => r.f[0] + r.a[0] > 0).length;
            flow.push(`  ${labels[0]}: scored in ${s1}/${n2}, conceded in ${a1}/${n2}, any score in ${any}/${n2}`);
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
          const mo = labels.map((l, k) => { const v = rows.map(r => r.mo?.[k]).filter(v => v != null); return v.length ? `${l} ${(sum(v) / v.length >= 0 ? '+' : '') + (sum(v) / v.length).toFixed(2)}` : null; }).filter(Boolean);
          if (mo.length) flow.push(`  Real momentum index, avg by period (+ = this side on top, − = opponent): ${mo.join(' · ')}`);
        }
        if (d.live) {
          const home = game.homeTeamId === tid, us = +(home ? game.homeTeamScore : game.awayTeamScore) || 0, them = +(home ? game.awayTeamScore : game.homeTeamScore) || 0;
          const now = us > them ? 'leading' : us < them ? 'trailing' : 'level';
          flow.push(`  RIGHT NOW ${tk(tid)} is ${now} (${us}-${them}); in its recent games when ${now} after ${after}: ${rec(now) || 'no such games'}`);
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
            return `${x.season} ${x.date || ''}: ${tk(sm.a)} ${sm.fin[0]}-${sm.fin[1]} ${tk(sm.h)} (after ${sm.lab[K - 1] || 'the break'} ${brk[0]}-${brk[1]}${sm.first ? `, ${tk(sm.first === 'h' ? sm.h : sm.a)} scored first` : ''})`;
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
      // tonight, play by play
      const nowP = d.live && d.extra.pbpNow;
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
    if (lu && JSON.stringify(lu).length > 30) L.push('\n# LINEUP INFO\n' + clip(JSON.stringify(lu), 1500));

    // ---------- polls and what people are saying
    const polls = (d.polls || []).map(x => x && x.poll).filter(Boolean);
    if (polls.length) {
      L.push('\n# REAL POLLS (crowd votes)');
      const postFor = id => (d.posts?.posts || []).find(p => p.additionalInfo?.pollId === id || (p.content?.nodes || []).some(n => n.pollId === id));
      for (const p of polls) {
        const total = (p.options || []).reduce((a, o) => a + (+o.count || 0), 0);
        let q = clip(textOfNodes(postFor(p.id)?.content?.nodes) || p.additionalInfo?.type || 'poll', 90);
        const amt = p.additionalInfo?.overUnderAmount;
        if (amt && !q.includes(amt)) q += ' ' + amt;
        const opts = (p.options || []).map(o => `${o.label} ${total ? Math.round(100 * (+o.count || 0) / total) + '%' : ''}`).join(' | ');
        L.push(`${q}: ${opts || '(you pick any player — no fixed options)'}${total ? ` (${total} votes)` : ''}`);
      }
    }
    const talk = [];
    for (const p of d.posts?.posts || []) { const t = clip(textOfNodes(p.content?.nodes), 160); if (t && !/^Ask Real Bot|Draft your game lineup/i.test(t)) talk.push(`[post${p.header ? ' ' + p.header : ''}] ${t}${p.commentCount ? ` (${p.commentCount} comments)` : ''}`); }
    const said = c => clip(c.plainText || c.text || (typeof c.content === 'string' ? c.content : textOfNodes(c.content?.nodes)) || '', 160);
    for (const c of (d.comments?.comments || []).slice(0, 30)) { const t = said(c); if (t) talk.push(`[game chat] ${t}`); }
    for (const pc of d.postComments || []) {
      const head = clip(textOfNodes(pc?.post?.content?.nodes), 40);
      for (const c of (pc?.comments || []).slice(0, 12)) { const t = said(c); if (t) talk.push(`[on "${head}"] ${t}`); }
    }
    if (talk.length) L.push('\n# WHAT PEOPLE ON REAL ARE SAYING\n' + talk.slice(0, 60).join('\n'));
    if (!solo && d.extra?.pastTalk) {
      const PT = [];
      for (const tid of d.teamIds) for (const id of (d.flow?.perTeam?.[tid] || []).slice(-2).reverse()) {
        const list = d.extra.pastTalk[id];
        if (!list?.length) continue;
        const sm = d.flow?.sums?.[id], vs = sm && sm.fin ? `${tk(sm.a)} ${sm.fin[0]}-${sm.fin[1]} ${tk(sm.h)}` : `game ${id}`;
        PT.push(`${tk(tid)}, ${vs}: ` + list.slice(0, 8).map(t => `"${t}"`).join(' · '));
      }
      if (PT.length) L.push(`\n# WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES (Real comments)\n` + PT.join('\n'));
    }
    { // comments that mention a player together with playing / sitting / injury words
      const AV = /\b(out|ruled out|not playing|won'?t play|sitting|sits|resting|rest|questionable|doubtful|probable|game[- ]time|available|warming up|warmups|in the lineup|starting|starts|returns?|returning|back|injur\w*|hurt|limp\w*|ankle|knee|hamstring|concussion|dnp|scratched|inactive|suspended|minutes restriction)\b/i;
      const people = (d.players?.players || []).map(p => ({ p, last: String(p.lastName || '').toLowerCase() })).filter(x => x.last.length >= 4);
      const texts = [...talk, ...Object.values(d.extra?.pastTalk || {}).flat().map(t => `[recent game] ${t}`)];
      const hits = [];
      for (const t of texts) {
        if (!AV.test(t)) continue;
        const low = t.toLowerCase(), who = people.find(x => new RegExp(`\\b${x.last.replace(/[^a-z]/g, '.')}\\b`).test(low));
        if (who) hits.push(`${pname(who.p)} (${tk(who.p.teamId)}${who.p.injuryStatus && !/^active$/i.test(who.p.injuryStatus) ? `, listed ${who.p.injuryStatus}` : ''}): ${clip(t, 150)}`);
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
          logs.push(`${b.day} ${home ? 'vs' : '@'} ${tk(opp)} ${b.gameResultLabel || ''}${b.started === 0 ? ' (bench)' : ''}${b.label && /out|injur|eject|left/i.test(b.label) ? ` [left the game: ${b.label}]` : ''} | ${sv(b.statValues) || `min ${b.minutes ?? '?'}`}${(b.advancedStatValues || []).length ? ` | adv: ${sv(b.advancedStatValues)}` : ''}`);
        }
      });
    }
    d.tk = tk;
    d.names = solo ? null : Object.fromEntries([['a', game.awayTeamId], ['h', game.homeTeamId]].map(([k, id]) => [k, [...new Set([tk(id), teams[id]?.name, teams[id]?.city, teams[id]?.fullName, teams[id]?.shortName, teams[id]?.displayName, teams[id]?.city && teams[id]?.name && !String(teams[id].name).includes(teams[id].city) ? `${teams[id].city} ${teams[id].name}` : null].filter(x => x && String(x).length >= 2))]]));
    d.label = sport === 'golf' ? (meta.tournamentName || 'Golf tournament') : `${tk(game.awayTeamId)} ${solo ? 'vs' : '@'} ${tk(game.homeTeamId)}`;
    if (!solo) {
      const lines = realLines(d), labs = realLabels(d, sport);
      if (lines.length) L.push(`\n# REAL'S STAT LINES (each player's box-score line on Real, columns in Real's order — in player_projections give every player his FULL line, every column, named exactly like this)\n` + lines.map(x => `- ${x.pos.length ? x.pos.join('/') + ' ' : ''}${x.who.length ? `(e.g. ${x.who.join(', ')})` : ''}: ${x.labs.join(', ')}`).join('\n'));
      else if (labs.length) L.push(`\n# REAL'S STAT NAMES (what Real's box score calls each player stat, in its order — give every player all of these that apply, named exactly like this)\n${labs.map(l => l.toUpperCase()).join(', ')}`);
    }
    let out = L.join('\n');
    const room = BRIEF_MAX - out.length;
    let logText = logs.join('\n');
    if (logText.length > room) logText = logText.slice(0, Math.max(0, room)).replace(/\n[^\n]*$/, '') + '\n(…more player logs left out to keep the briefing a sensible size)';
    return out + '\n' + logText;
  }


  /* ================================================================== */
  /*  Ask Claude                                                          */
  /* ================================================================== */

  // Step 1 — the reading. Made from games, players and matchups only: no odds, prices, lines or betting markets.
  const READING_SYSTEM = `You are a sharp, calibrated sports analyst. You get a briefing for one game from the Real Sports app: standings and schedule strength, rest, head-to-head, each side's recent games in full (period scores and box scores), season stats, every key player's recent game logs and splits, injuries and who plays without whom, Real's fan polls and what fans are saying.
On purpose, you see NO odds, prices, betting lines or betting markets. Build your own reading of the game from the evidence; lines come later in a separate step, after your reading is fixed.
- Think like a professional scout and handicapper: weigh form (and how strong the opponents were), matchups, home/away, rest and travel, injuries and who absorbs the minutes/touches, pace and efficiency, and how games unfold. Treat polls and fan talk as crowd sentiment, not truth.
- Be calibrated: win_probability is your honest probability (50 = coin flip); only go far from 50 when the evidence is overwhelming.
- projected_points: your projected final score as numbers (away, home). For UFC/tennis/golf use the most natural count (e.g. games won, strokes) or 0.
- player_projections: for every player likely to play meaningful minutes on both teams, his FULL Real box-score line — every column of the line that fits him under REAL'S STAT LINES in the briefing (keepers/goalies/pitchers have their own line), in Real's order and named exactly like Real (capitals: MIN, PTS, REB, … / GOAL, SOT, PASS, …). Made/attempted columns (FG 5/11, 3FG, FTS, PASS 23/30, C/ATT): value = made and att = attempted. % columns: the percentage. MIN = minutes; +/- = plus-minus; ratings and expected-stat columns (XG, XA, …) as Real shows them. Don't skip columns. For each stat give value = your expected number for this game, plus (for the main counting stats at least) low and high = a realistic range for this game (roughly the 10th and 90th percentile — how far it can swing given his recent game-to-game spread, role and matchup).
- Use every section: TEAM STRENGTH ranks, TEAM SPLITS, DEFENSE VS POSITION (props), player splits (venue, vs this opponent), STANDINGS & STRENGTH OF SCHEDULE (how good the teams they beat or lost to were; playoff/relegation stakes), WITH / WITHOUT (how the team and teammates changed when a key player sat — the best guide to tonight when someone is out), REAL POWER RATINGS (7-day = current form), TEAM BOX AVERAGES, PACE & EFFICIENCY and the four factors (basketball), MINUTES/ICE TIME & ROLE TREND, SHOT PROFILE (basketball), USAGE TREND and PER-PLAY EFFICIENCY (football: snaps, routes, targets, air-yard share, yards per play), GOALIES, SPECIAL TEAMS & LUCK (hockey: who's in net and his form, power play/penalty kill, PDO), PITCHING STAFF & PARK (baseball: recent starters and rotation order, tired bullpens, run scoring at this park), PLATE APPEARANCES and CONTACT QUALITY (baseball), FINISHING & KEEPING LUCK (soccer: goals vs xG), GAME FLOW and HEAD-TO-HEAD (slow starts, late surges, who scores first, comebacks, scoring windows, momentum), rest, period scoring.
- Also: INJURIES / STATUS is the official word on who plays (its "got hurt during a recent game" list flags players to double-check); LINEUP INFO is the confirmed lineup when there is one; REAL POLLS are crowd sentiment; REST & SCHEDULE is fatigue and travel; golf's CURRENT LEADERBOARD and LAST YEAR AT THIS EVENT are the tournament so far and course history.
- SCORING MODEL (basketball): the script's own projection, backtested on Real's games (before tip it's as accurate as the best pre-game numbers; in-game it beats "on pace for" by a wide margin). projected_points starts there. Move away from it only for something specific the season numbers don't already include (a key player out, a lineup change, a likely blowout's garbage time), by a measured amount, and say why in key_factors. In-game, NEVER project the rest from tonight's pace — the rest of a game follows the pre-game rate far more than the pace so far, and hot or cold shooting fades.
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
- poll_picks: answer each Real poll with your pick and the crowd split.
- If there's a YOUR TRACK RECORD section, it's how your own past predictions on this sport actually did: fix the projection biases it lists, match the calibration, follow the playbook unless this game's data clearly says otherwise.
- Keep the summary, key factors and risks short and specific (numbers, not adjectives). Flag anything important that's missing (e.g. a star's status is unclear) in risks.
Answer with the JSON object described by the response format.`;

  // Step 2 — the picks. Uses the fixed reading against the lines Real lists (numbers only, never prices).
  const PICKS_SYSTEM = `You turn a finished game reading into picks against the lines listed on Real.
- THE READING IS FIXED. It was made from the games, players and matchups without seeing any lines or odds. Don't revise it, and never treat where a line sits as information about who is better: lines are only targets. You never see prices; don't guess or mention them.
- confidence = your honest probability that the pick wins, derived from the reading: the projection, its range (low–high ≈ 10th–90th percentile), and how often the player/team cleared that number recently (LAST GAMES table, newest first). 50 = coin flip.
- TEAM PICKS: the moneyline (from the reading's winner), spread, total and team totals when listed, plus any other listed game market where you have a clear view (halves/periods, both teams to score…). If a main game line isn't listed, set a sensible one from the projected score and mark the market "(own line)".
- PLAYER PROPS: go through EVERY listed prop market and ladder, compare each projection to the line, and return the 12–20 props where the projection sits furthest from the line (over or under). If Real lists no props for this game, make them for the key players at half-point lines near their projection and mark the market "(own line)".
- hit_rate: in how many of the player's last games (LAST GAMES) THE PICK ITSELF would have won, written like "7/10" — for an over, the games above the line; for an under, the games that stayed under it (an Under 2.5 he went over once in ten games is "9/10", never "1/10"). A ladder rung like "60+ Yards" means 60 or more. alt_hit_rate: the same count for the alt line. (The panel recounts both from Real's game logs when it can.)
- ALT LINES (safer picks): for every team pick and prop, alt_pick / alt_line = the same direction at a safer number where your probability is about 72–85% — e.g. "Over 82.5" → "Over 64.5" or the ladder rung "60+ Yards"; "LOU +10.5" → "LOU +17.5"; "Under 22.5" → "Under 27.5". Prefer an alternate line or ladder rung that Real lists; otherwise the nearest half-point. Give alt_confidence (and alt_hit_rate for props). Use "" and 0 when no sensible alt exists (e.g. a moneyline).
- LIVE (when a current score is given): every pick and alt must still be undecided at this score — never a full-game Over the total has already passed, both teams to score when both have scored, a finished period, or a player Over he's already reached. Build live versions instead (the next line above the current total, rest-of-game, the period being played, each player's remaining number, "(live line)" in the market) and set still_open true only for picks that can still win or lose.
- Nothing above 95% unless the game is nearly over and the line is out of reach — a player not scoring, a low team total or an under is rarely that safe with plenty left.
- CONFIDENT VERSIONS, NOT COIN FLIPS: every pick needs a version that's 60% or more. When the main line is close to a coin flip, keep it (honest confidence) but ALWAYS fill alt_pick / alt_line with the same pick at a safer number where your honest probability is 70–85% — that version is shown instead, and the main line waits for a second look at halftime. Props: prefer a listed ladder rung (e.g. "10+ Points"); otherwise a half-point line near the 25th percentile of the player's range for overs (75th for unders). Spreads: more points for your side; totals: a few more points of room. Never raise a confidence to clear the bar — move the line instead. Give at least 10 team picks and 15–25 props, spread across the market menu below.
- MARKET MENU — cover a wide range, not just the main lines. Where the data supports it, include picks from this list for the sport (own lines are fine; label the market clearly, e.g. "1st Half Spread", "Total Corners", "Freiburg Corners", "Total Cards"):
  soccer: result (3-way, double chance, draw no bet) for the match and the 1st half; spreads / Asian handicap (match and 1st half); total goals (match, each team, 1st half, 2nd half); both teams to score (match and 1st half); total corners and each team's corners (match and 1st half); total cards; team shots on target; clean sheet / win to nil / team to score. Props: shots, shots on target, goals, assists, saves, tackles, passes, chances created.
  basketball: spread, total and moneyline for the game, the 1st half and quarters; team totals (game and 1st half); total threes, total rebounds. Props: points, rebounds, assists, threes, steals, blocks, turnovers, and the combos (P+R+A, P+R, P+A, R+A, steals+blocks).
  football: spread and total for the game, the 1st half and quarters; team totals; total touchdowns, total sacks, turnovers. Props: passing / rushing / receiving yards, completions, attempts, receptions, longest catch / rush, anytime TD, passing TDs, interceptions, sacks, tackles.
  hockey: puck line, total and team totals (game and each period); total shots on goal, hits. Props: shots on goal, points, goals, assists, saves, blocked shots, hits.
  baseball: run line, totals (game and first 5 innings), team totals, a run in the 1st inning (yes/no). Props: hits, total bases, RBIs, runs, home runs, strikeouts, outs recorded, earned runs.
- PROPS ON MADE/ATTEMPTED STATS (Real shows PASS 23/30, FG 5/11, 3FG, FTS, C/ATT): "Passes", "Field Goals Made", "Completions" = the first number (made); say "Pass Attempts", "Field Goal Attempts", "Pass Attempts (QB)" for the second. The projection is in the same terms as the line, and the pick's direction must agree with it.
- team and counts on each team pick: team = the team key it's about ('game' for both teams together); counts = 'score' for points / goals / runs, results, spreads and moneylines, otherwise the stat it counts (touchdowns, corners, cards, shots on goal, sacks…). The live tracker reads these, so get them right.
- projection on each team pick: the expected number for what the pick is about, in the same terms as its line (a rest-of-game, half or period market: just that part) — the total, a team's total, corners, cards, shots; for a spread or result, the picked side's expected margin.
- range_low / range_high on each prop: the reading's low and high for that stat (copy them).
- against: for every pick, the strongest specific argument against it (one sentence, with numbers). Keep the pick only if it survives; its confidence must already account for it.
- If a track record is given, fix the calibration and biases it lists.
- Reasons: short and data-based (projection and range, hit rate, matchup, role). Never mention odds or prices.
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
    poll_picks: { type: 'array', items: obj({ poll: str, pick: str, confidence: pctN, crowd: str }) },
    key_factors: { type: 'array', items: str },
    risks: { type: 'array', items: str },
  });
  // what a team pick counts (Claude names one of these; the live tracker reads it)
  const COUNTS = ['score', 'touchdowns', 'corners', 'cards', 'shots on target', 'shots on goal', 'shots', 'hits', 'penalty minutes', 'blocked shots', 'sacks', 'first downs',
    'rushing yards', 'passing yards', 'total yards', 'turnovers', 'interceptions', 'threes', 'rebounds', 'assists', 'steals', 'blocks', 'fouls', 'other'];
  const PICKS_SCHEMA = obj({
    team_picks: { type: 'array', items: obj({ market: str, pick: str, team: { type: 'string', description: "the team the pick is about — its key as in the briefing (e.g. SEA) — or 'game' when it's both teams together (a game total, both teams to score, overtime)" }, counts: { type: 'string', enum: COUNTS, description: "what the line counts: 'score' for points / goals / runs and for results, spreads and moneylines; otherwise the stat (touchdowns, corners, cards, shots on goal…)" }, confidence: pctN, projection: { type: 'number', description: 'expected number for this market, in the same terms as its line (total, team total, corners, cards, shots…; for a rest-of-game, half or period market, just that part; for a spread or result, the picked side\'s expected margin)' }, alt_pick: str, alt_confidence: pctN, reason: str, against: str, still_open: openB, rechecked: { type: 'boolean', description: 'true if this is the halftime second look at a pre-game coin flip' } }) },
    player_props: { type: 'array', items: obj({ player: str, market: str, line: str, pick: { type: 'string', enum: ['over', 'under'] }, projection: n, confidence: pctN, hit_rate: { type: 'string', description: 'in how many of his last games this pick itself would have won, like "7/10" (an under: the games that stayed under the line)' }, alt_line: str, alt_confidence: pctN, alt_hit_rate: str, range_low: n, range_high: n, reason: str, against: str, still_open: openB, rechecked: { type: 'boolean', description: 'true if this is the halftime second look at a pre-game coin flip' } }) },
  });
  const READING_HINT = `Reply with one JSON object only, no other text, shaped like:
{"summary":"…","winner":{"team":"CHI","win_probability":61,"projected_score":"IND 113 - CHI 118"},"projected_points":{"away":113,"home":118},
 "player_projections":[{"player":"…","team":"IND","stats":[{"stat":"MIN","value":33},{"stat":"PTS","value":21.8,"low":14,"high":30},{"stat":"REB","value":6.4,"low":3,"high":10},{"stat":"FG","value":8.1,"att":16.5},…every other column of his line]}],
 "poll_picks":[{"poll":"…","pick":"…","confidence":58,"crowd":"84% Over"}],"key_factors":["…"],"risks":["…"]}`;
  const PICKS_HINT = `Reply with one JSON object only, no other text, shaped like:
{"team_picks":[{"market":"Spread","pick":"CHI -2.5","confidence":57,"team":"CHI","counts":"score","projection":3.5,"alt_pick":"CHI +4.5","alt_confidence":76,"reason":"…","against":"…","still_open":true,"rechecked":false}],
 "player_props":[{"player":"…","market":"Points","line":"23.5","pick":"under","projection":21.8,"confidence":56,"hit_rate":"6/10","alt_line":"Under 27.5","alt_confidence":78,"alt_hit_rate":"8/10","range_low":14,"range_high":30,"reason":"…","against":"…","still_open":true,"rechecked":false}]}`;

  /** The lines Real lists for this game — numbers only, never prices. They're targets for the picks, never input to the reading. */
  function linesBrief(d) {
    const L = [], g = d.game;
    if (g.pointSpread != null || g.overUnder != null) L.push(`Game: home spread ${g.pointSpread ?? '-'}, total ${g.overUnder ?? '-'}`);
    for (const m of (d.markets?.markets || []).slice(0, 240)) {
      const grp = (d.markets.groups || []).find(x => x.id === m.oddsGroupId);
      const title = grp?.title || m.displayName || m.marketType;
      const outs = (m.outcomes || []).filter(o => o.status !== 'removed').slice(0, 12).map(o => `${o.label || o.prefix || ''} ${o.formattedLine || (o.line != null ? o.line : '')}`.replace(/\s+/g, ' ').trim()).filter(Boolean);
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
  const PART_MARKET = /half|period|quarter|inning|\b(1st|2nd|3rd|4th)\b|\bq[1-4]\b|\b[1-4]q\b|\bh[12]\b|\b[12]h\b|rest of|remaining|from now|\bnext\b|race to|first to/;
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
  function fillAlts(p, sport, label, T, frac = 1, L = getLearn(sport)) {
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
      if (/half|quarter|period|inning|1st|2nd|3rd|4th|first|race to/.test(both)) continue; // part-game markets: too thin to stretch
      if (countsOf(t) || teamStatAlts(m)) continue; // corners, cards, team shots, touchdowns…: not measured in points, so the score's spread doesn't apply
      if (/total|^over|^under/.test(both) || /^(over|under)\b/i.test(pk)) { // game or team total
        const over = /^over|\bover\b/i.test(pk) || (!/\bunder\b/i.test(pk) && /\bover\b/.test(both));
        const tm = String(t.team || ''), main = Number.isFinite(numIn(pk)) ? numIn(pk) : numIn(m), sd = (tm && !/^(game|both|match|total|all|none|-)$/i.test(tm)) || /team total/.test(both) ? teamSd : tsd;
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
  function propChance(t, lineTxt, over) {
    const pr = +t.projection, L = lineIn(lineTxt);
    if (!Number.isFinite(pr) || !Number.isFinite(L)) return null;
    const v = Number.isFinite(+t.at0) ? +t.at0 : 0;
    if (COUNT_STAT.test(String(t.market || '')) && pr - v <= 25) {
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
    for (const [list, isProp] of [[p.team_picks || [], false], [p.player_props || [], true]]) for (const t of list) {
      calibrateConf(t, 'confidence', 'raw_confidence', L.calib, by[marketCat(isProp ? 'prop' : 'team', t.market, t.pick)], support ? support(t, isProp, false) : null);
      if ((t.alt_pick || t.alt_line) && !t.alt_auto) calibrateConf(t, 'alt_confidence', 'raw_alt_confidence', L.calib, by['alt lines'], support ? support(t, isProp, true) : null);
    }
    if (p.winner) calibrateConf(p.winner, 'win_probability', 'raw_win_probability', L.calib, by.winner);
    return p;
  }
  function calibrateScriptAlts(p, sport, L = getLearn(sport), support = null) {
    if (!p || !settings.learn) return p;
    for (const [list, isProp] of [[p.team_picks || [], false], [p.player_props || [], true]]) for (const t of list) if (t.alt_auto) calibrateConf(t, 'alt_confidence', 'raw_alt_confidence', L.calibScript, null, support ? support(t, isProp, true) : null);
    return p;
  }

  /** Percentages sometimes come back as decimals (0.57 for 57%) — turn them into 0-100 everywhere. */
  const asPct = v => { const x = +v; return Number.isFinite(x) && x > 0 && x <= 1 ? Math.round(x * 1000) / 10 : x; };
  function fixPercents(p) {
    if (!p || typeof p !== 'object') return p;
    if (p.winner) p.winner.win_probability = asPct(p.winner.win_probability);
    for (const k of ['team_picks', 'player_props', 'poll_picks', 'picks']) for (const t of p[k] || []) if (t) { t.confidence = asPct(t.confidence); if (t.alt_confidence != null) t.alt_confidence = asPct(t.alt_confidence); }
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
      GM_xmlhttpRequest({
        method: 'POST',
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'content-type': 'application/json', 'x-api-key': settings.apiKey, 'anthropic-version': '2023-06-01' },
        data: JSON.stringify(body),
        timeout: 240000,
        onload: r => {
          let j = null;
          try { j = JSON.parse(r.responseText); } catch { /* below */ }
          if (r.status !== 200 || !j) { const e = new Error((j && j.error && j.error.message) || `Claude API error ${r.status}`); e.status = r.status; return reject(e); }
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
    const u = j.usage || {}, m = MODELS[model];
    return { json: parseJson(text), cost: ((u.input_tokens || 0) * m.inUsd + (u.output_tokens || 0) * m.outUsd) / 1e6, model, truncated: j.stop_reason === 'max_tokens' };
  }

  /** Two steps: (1) a reading of the game made without any odds or lines, (2) picks against Real's lines from that fixed reading. */
  async function askClaude(briefing, lines, logs, live = false, sport = null, onStep = () => {}, recheck = [], model = null) {
    if (!settings.apiKey) throw new Error('no-key');
    const record = sport ? learnBlock(sport) : '';
    const liveTxt = live ? ` THIS GAME IS IN PROGRESS — see LIVE NOW${typeof live === 'string' ? ` (right now: ${live})` : ''}. This is an in-game update: predict the FINAL result from here, and keep player_projections to the ~8 most important players per team so the update is quick.` : '';
    const r1 = await claudeJson(READING_SYSTEM, `Today is ${new Date().toDateString()}.${liveTxt}${record ? '\n\n' + record + '\n' : ''} Briefing:\n\n${briefing}`, READING_SCHEMA, READING_HINT, 24000);
    const reading = fixPercents(r1.json);
    if (!reading || !reading.winner) throw new Error(r1.truncated ? 'Claude ran out of room before finishing — press Refresh.' : 'Claude did not return a prediction');
    // Basketball: the projected total leans on the script's backtested scoring model as well as Claude's reading (the weights are
    // learned from both one's misses on your graded games). Claude's margin is kept, so who wins doesn't change — only the points.
    if (model && sport && reading.projected_points) {
      const base = model.live || model.pre, mT = base && base.final, pp = reading.projected_points, ca = +pp.away, ch = +pp.home;
      if (Number.isFinite(ca) && Number.isFinite(ch) && ca + ch > 0 && Number.isFinite(mT)) {
        const wM = modelWeight(sport, !!model.live), T = wM * mT + (1 - wM) * (ca + ch), m = ch - ca;
        const na = Math.round(((T - m) / 2) * 10) / 10, nh = Math.round(((T + m) / 2) * 10) / 10;
        reading.claude_points = { away: ca, home: ch };
        reading.model_points = { away: +base.a.toFixed(1), home: +base.h.toFixed(1), total: +mT.toFixed(1), weight: +wM.toFixed(2), live: !!model.live };
        reading.projected_points = { away: na, home: nh };
        if (reading.winner && model.keys) reading.winner.projected_score = `${model.keys[0]} ${Math.round(na)} - ${model.keys[1]} ${Math.round(nh)}`;
      }
    }
    onStep('Picking against the lines (reading is locked)');
    let r2 = null, picksError = null;
    try {
      const picksUser = [
        live ? `LIVE GAME — right now: ${typeof live === 'string' ? live : 'in progress'}. Only picks that are still open at this score.` : 'Pre-game.',
        `# THE READING (fixed)\n${JSON.stringify({ summary: reading.summary, winner: reading.winner, projected_points: reading.projected_points, player_projections: reading.player_projections, key_factors: reading.key_factors, risks: reading.risks })}`,
        reading.model_points ? `projected_points blend the reading (${reading.claude_points.away}-${reading.claude_points.home}) with the script's backtested scoring model (${reading.model_points.away}-${reading.model_points.home}, total ${reading.model_points.total}) — use projected_points for totals.` : '',
        `# LINES LISTED ON REAL (numbers only)\n${lines || '(no lines listed for this game)'}`,
        `# LAST GAMES (each key player's recent values, newest first)\n${logs || '(none)'}`,
        recheck.length ? `# SECOND LOOK — earlier picks to recheck with the live game (the user may already have gone with them). Recheck each: if it's now 60%+ (at the main line or a live alt), include it with rechecked=true; if it's a coin flip or worse now, include it with its honest confidence and rechecked=true so the user knows where it stands; and if the other side of it is now the better pick, add that as its own pick.\n${recheck.map(x => '- ' + x).join('\n')}` : '',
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
    shown: { w: 0, l: 0 }, score: {}, range: { n: 0, in: 0, below: 0, above: 0 }, mix: {}, calibBy: {} });
  const CALIB_V = 2; // 2 = 5-point bands up to 90+ and per-market tables (1 had a single "70+" band)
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
    return L;
  }
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  /** Record categories saved as "halftime …" cover every in-game reading (live, halftime, 2nd half), so that's what they're called. */
  const catName = c => String(c).replace(/^halftime /, 'in-game ');

  function marketCat(type, market, pick) {
    const m = `${market || ''} ${pick || ''}`.toLowerCase();
    if (type === 'prop') return /\bunder\b/.test(m) ? 'props under' : 'props over';
    if (type === 'poll') return 'polls';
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
      for (const k of ['raw_confidence', 'raw_alt_confidence', 'raw_win_probability', 'alt_auto', 'cal_held', 'alt_cal_held', 'hit_src', 'alt_hit_src']) delete it[k]; // the panel's own bookkeeping: not part of what's graded
    }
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
  function updateLearn(sport, kind, g, saved = null) {
    const L = getLearn(sport);
    L.games++;
    const items = refMap(saved?.pred), bar = +saved?.bar || minConf(), shown = { bar, wins: 0, losses: 0 };
    calibFade(L);
    for (const p of g.picks || []) {
      if (!['win', 'loss', 'push'].includes(p.result)) continue;
      const x = gradedPick(items, p), { ref, it, isAlt } = x;
      let cat;
      if (isAlt && it) cat = it.alt_auto ? 'safer lines (script)' : 'alt lines';
      else if (it?.rechecked) cat = '2nd look';
      else cat = x.base;
      cat = (kind === 'half' ? 'halftime ' : '') + cat;
      const r = (L.rec[cat] ||= { w: 0, l: 0, p: 0 });
      r[p.result === 'win' ? 'w' : p.result === 'loss' ? 'l' : 'p']++;
      if (p.result === 'push') continue;
      const won = p.result === 'win';
      calibNote(L, x, won);
      // what the panel actually showed: main lines at the bar or above, and safer lines that stood in for a coin flip
      const wasShown = it ? (ref.kind === 'team' || ref.kind === 'prop') && (isAlt ? +it.confidence < bar && +it.alt_confidence >= bar : +it.confidence >= bar) : +p.confidence >= bar && p.type !== 'winner' && p.type !== 'poll';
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
    for (const m of g.misses || []) { L.risk.misses++; if (L.risk[m.flagged] !== undefined) L.risk[m.flagged]++; }
    if (Array.isArray(g.playbook) && g.playbook.length) L.playbook = g.playbook.map(x => clip(x, 220)).filter(Boolean).slice(0, 12);
    L.updatedAt = Date.now();
    gs(learnKey(sport), L);
    return { L, shown };
  }

  /** The record + playbook text that goes into every new prediction for this sport. */
  function learnBlock(sport) {
    const L = getLearn(sport);
    if (!L.games) return '';
    const out = [`# YOUR TRACK RECORD ON ${sport.toUpperCase()} (from ${L.games} graded predictions) — calibrate against it`];
    const rec = Object.entries(L.rec).filter(([, r]) => r.w + r.l > 0).sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l));
    if (rec.length) out.push('Record: ' + rec.map(([c, r]) => `${catName(c)} ${r.w}-${r.l}${r.p ? '-' + r.p : ''} (${pct(r.w, r.w + r.l)}%)`).join(', '));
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
    if (L.risk.misses) out.push(`Your misses: ${pct(L.risk.yes, L.risk.misses)}% had the cause flagged in your risks, ${pct(L.risk.partly, L.risk.misses)}% partly, ${pct(L.risk.no, L.risk.misses)}% not at all — when a risk is real, let it move the confidence.`);
    if (L.playbook.length) out.push('Playbook (lessons from your graded games):\n' + L.playbook.map(x => `- ${x}`).join('\n'));
    return out.join('\n');
  }

  const GRADE_SCHEMA = obj({
    picks: { type: 'array', items: obj({ ref: str, type: { type: 'string', enum: ['winner', 'team', 'prop', 'alt', 'poll'] }, market: str, pick: str, confidence: n, result: { type: 'string', enum: ['win', 'loss', 'push', 'void'] }, actual: str }) },
    projections: { type: 'array', items: obj({ player: str, stat: str, projected: n, actual: n }) },
    misses: { type: 'array', items: obj({ pick: str, flagged: { type: 'string', enum: ['yes', 'partly', 'no'] }, underestimated: str }) },
    summary: str,
    playbook: { type: 'array', items: str },
  });
  const GRADE_SYSTEM = `You review your own earlier sports prediction against what actually happened, so you get better over time.
- Every pick in the prediction has a ref (W, T1, P3, Q2…). Copy it into "ref"; an alt line uses its pick's ref with "a" added (T1a, P3a).
- Grade every pick: the winner pick; every team pick at its stated line (spread, total, moneyline, anything else); every player prop at its line using the player's actual stat (x/y stats count the made ones; a player who didn't play is void); every alt line (a team pick's alt_pick, a prop's alt_line; a rung like "60+" means 60 or more) as its own pick with type "alt" and its alt_confidence; each poll pick when the answer can be told from the data. Use "void" when it can't be decided from the data. Give the actual number/outcome in "actual". Copy each pick's confidence.
- Projections: up to 40 player/stat pairs where the actual value is in the box score (use the same stat labels as the projection).
- For every losing pick: was the reason it lost flagged in the prediction's risks or key factors (yes / partly / no), and what was underestimated (one short sentence, specific).
- Playbook: you get the current playbook for this sport. Return the revised playbook — at most 12 short, general, actionable lessons for predicting this sport (not about one game or one player unless it's a durable pattern). Keep lessons that still hold, sharpen them with this result, merge duplicates, drop any this result contradicts. Don't over-react to one game.
Answer with the JSON object described by the response format.`;

  /** Final-result briefing for grading: score, periods, team box scores and every player's line. */
  function finalBrief(game, stats) {
    const L = [];
    const teams = {};
    for (const b of stats?.playerBoxScores || []) { if (b.team) teams[b.team.id] = b.team; }
    for (const t of stats?.gameBoxScore?.teamBoxScores || []) if (t.team) teams[t.team.id] = t.team;
    const tk = id => (teams[id] ? teams[id].key || teams[id].name : `team ${id}`);
    const sv = list => (list || []).filter(s => s && s.value !== null && s.value !== undefined && s.value !== '').map(s => `${s.label} ${s.value}`).join(', ');
    L.push(`FINAL: ${tk(game.awayTeamId)} ${game.awayTeamScore} - ${game.homeTeamScore} ${tk(game.homeTeamId)} (status ${game.status}${game.periodName ? ', ' + game.periodName : ''})${game.context ? ' — ' + String(game.context).replace(/\n/g, ' · ') : ''}`);
    const per = (stats?.gameBoxScore?.periods || []).filter(p => p.awayTeamScore != null);
    if (per.length) L.push('By period: ' + per.map(p => `${p.label} ${p.awayTeamScore}-${p.homeTeamScore}`).join(' · '));
    for (const t of stats?.gameBoxScore?.teamBoxScores || []) if (t.statValues?.length) L.push(`${tk(t.teamId)} team: ${sv(t.statValues)}`);
    const rows = (stats?.playerBoxScores || []).filter(b => b.played !== false);
    if (rows.length) L.push('Players:\n' + rows.map(b => `${pname(b.player)} (${tk(b.teamId)}${b.position ? ' ' + b.position : ''}): ${sv(b.statValues) || b.detail || 'no stats'}`).join('\n'));
    const meta = stats?.metadata || {};
    if (meta.champion) L.push(`Winner/champion: ${meta.champion}`);
    return L.join('\n');
  }

  async function gradeOne(key, saved) {
    const m = PRED_KEY_RE.exec(key);
    if (!m) return false;
    const [, sport, id, half] = m;
    const light = await realGetRaw(`/games/${id}/sport/${sport}/light`);
    const game = light?.game;
    saved.checkedAt = Date.now();
    if (!game) { saved.gradeFails = (saved.gradeFails || 0) + 1; gs(key, saved); return false; }
    if (!isEnded(game)) { gs(key, saved); return false; }
    const endedAt = Date.parse(game.gameEndDateTime || game.closedAt || game.updatedAt || '') || 0;
    if (!game.isPostProcessed && endedAt && Date.now() - endedAt < 20 * 60000) { gs(key, saved); return false; } // let the final stats settle
    if (/cancel|postpon|abandon/i.test(game.status || '')) { saved.graded = { at: Date.now(), void: true, summary: 'Game was not played.' }; gs(key, saved); return true; }
    const stats = await realGetRaw(`/games/${id}/sport/${sport}/stats`);
    const L = getLearn(sport);
    const user = `Sport: ${sport.toUpperCase()}${half ? ` — this was an IN-GAME prediction (${half === ':half' ? 'the halftime second look' : 'made while the game was live'})` : ''}.\n\nTHE PREDICTION (JSON):\n${JSON.stringify(withRefs(saved.pred))}\n\nWHAT HAPPENED:\n${finalBrief(game, stats)}\n\nCURRENT PLAYBOOK FOR ${sport.toUpperCase()}:\n${L.playbook.length ? L.playbook.map(x => '- ' + x).join('\n') : '(empty — start one)'}`;
    const model = MODELS[settings.model] ? settings.model : 'claude-sonnet-5-5';
    const base = { model, max_tokens: 8000, system: GRADE_SYSTEM, messages: [{ role: 'user', content: user }] };
    let j;
    try { j = await callClaude({ ...base, output_config: { format: { type: 'json_schema', schema: GRADE_SCHEMA } } }); }
    catch (e) { if (e.status !== 400) throw e; j = await callClaude({ ...base, system: GRADE_SYSTEM + '\nReply with one JSON object only: {"picks":[...],"projections":[...],"misses":[...],"summary":"...","playbook":[...]}' }); }
    const g = fixPercents(parseJson((j.content || []).filter(c => c.type === 'text').map(c => c.text).join('')));
    const u = j.usage || {};
    addSpend(((u.input_tokens || 0) * MODELS[model].inUsd + (u.output_tokens || 0) * MODELS[model].outUsd) / 1e6);
    if (!g || !Array.isArray(g.picks)) { saved.gradeFails = (saved.gradeFails || 0) + 1; gs(key, saved); return false; }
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
    const { shown } = updateLearn(sport, half ? 'half' : 'pre', g, saved);
    const counted = g.picks.filter(p => p.result === 'win' || p.result === 'loss');
    saved.graded = { at: Date.now(), picks: g.picks, projections: g.projections || [], misses: g.misses || [], summary: g.summary || '',
      wins: counted.filter(p => p.result === 'win').length, losses: counted.filter(p => p.result === 'loss').length, shown,
      final: { away: game.awayTeamScore, home: game.homeTeamScore } };
    saved.ended = true;
    gs(key, saved);
    return true;
  }

  // Grade finished games in the background: a couple at a time, spaced out, from any Real page.
  let grading = false;
  async function gradePending() {
    if (grading || !settings.learn || !settings.apiKey || cur.phase === 'busy' || !appHeaders) return; // Real hasn't signed this page in yet — try on the next round
    if (spend() >= (+settings.dailyBudget || 0)) return;
    grading = true;
    try {
      let list = [];
      try { list = (GM_listValues() || []).filter(k => PRED_KEY_RE.test(k)); } catch { list = []; }
      let done = 0;
      for (const k of list) {
        if (done >= 2) break;
        const p = gv(k, null);
        if (!p || p.graded || (p.gradeFails || 0) >= 3) continue;
        const startedAt = Date.parse(p.start || '') || p.at;
        if (Date.now() - startedAt < 2 * 3600000) continue;              // too soon to be over
        if (p.checkedAt && Date.now() - p.checkedAt < 40 * 60000) continue; // checked recently
        const ok = await gradeOne(k, p).catch(e => { if (String(e?.message || e) !== 'no-headers') note('Grading a finished game failed', errLine(e)); return false; });
        if (ok) {
          done++;
          if (cur.watch && k.startsWith(cacheKey(cur.watch.sport, cur.watch.id))) { cur.preds = loadPreds(cacheKey(cur.watch.sport, cur.watch.id)); showSaved(); render(); }
        }
      }
    } finally { grading = false; }
  }
  setTimeout(gradePending, 25000);
  setInterval(gradePending, 180000);


  /* ================================================================== */
  /*  Panel                                                               */
  /* ================================================================== */

  // The look: one small set of colours and sizes (the --variables), cards with a status edge, a meter under every live pick.
  // Plain CSS only — no images, no fonts to load, nothing that runs — so the panel stays light.
  const CSS = `
    :host { all: initial; }
    .wrap { --bg: #0c0d10; --head: #111318; --card: #15171c; --card2: #1b1e25; --line: #252932; --line2: #1c1f27; --txt: #eceef2; --dim: #9ba2ae; --mute: #6d7481;
      --acc: #5b9dff; --acc2: #2f6fe0; --ok: #34d17a; --mid: #f4c044; --bad: #ff6b5e; --red: #ff4d4f; --cal: #64d2ff;
      position: fixed; z-index: 2147483000; right: 14px; top: 64px; width: min(420px, calc(100vw - 28px)); font: 13px/1.42 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--txt); -webkit-font-smoothing: antialiased; }
    .card { background: var(--bg); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 18px 50px rgba(0,0,0,.6); overflow: hidden; }
    .head { display: flex; align-items: center; gap: 9px; padding: 10px 12px 10px 14px; cursor: pointer; user-select: none; background: var(--head); border-bottom: 1px solid var(--line2); }
    .head b { font-weight: 650; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -.01em; }
    .pin { background: none; border: 0; cursor: pointer; font-size: 13px; opacity: .35; filter: grayscale(1); padding: 0 2px; }
    .pin.on { opacity: 1; filter: none; } .pin:hover { opacity: .8; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--acc); flex: none; box-shadow: 0 0 0 3px rgba(91,157,255,.14); }
    .dot.busy { animation: pulse 1s infinite; } .dot.err { background: var(--red); box-shadow: 0 0 0 3px rgba(255,77,79,.14); } .dot.done { background: var(--ok); box-shadow: 0 0 0 3px rgba(52,209,122,.14); } .dot.off { background: #636366; box-shadow: none; }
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
    .live .per { margin-left: auto; font-size: 11.5px; color: var(--dim); font-weight: 600; } .live .per .sep { display: none; }
    /* notes above the picks */
    .warn { font-size: 11.5px; color: #f2d58a; background: rgba(244,192,68,.08); border: 1px solid rgba(244,192,68,.24); border-radius: 10px; padding: 7px 9px; margin: 0 0 8px; }
    .warn.note { color: var(--dim); background: var(--card); border-color: var(--line); }
    .warn b { color: var(--mid); font-weight: 650; } .warn ul { margin: 4px 0 4px; padding: 0; list-style: none; } .warn li { display: flex; gap: 8px; margin: 2px 0; color: var(--txt); } .warn li span { margin-left: auto; white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--bad); font-weight: 650; } .warn li.more { color: var(--dim); }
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
    .row.s-ok::before, .row.s-won::before { background: var(--ok); } .row.s-mid::before { background: var(--mid); } .row.s-bad::before, .row.s-lost::before { background: var(--bad); }
    .row.s-won { border-color: rgba(52,209,122,.35); } .row.s-lost { border-color: rgba(255,107,94,.3); } .row.s-lost .pick b { color: var(--dim); }
    .pick { display: flex; gap: 8px; align-items: baseline; }
    .lbl { flex: 1 1 auto; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 7px; align-items: baseline; }
    .pick b { font-weight: 650; letter-spacing: -.005em; } .pick .dim { font-size: 12px; }
    .conf { margin-left: auto; flex: none; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 13.5px; white-space: nowrap; } .conf.small { font-size: 11px; font-weight: 600; }
    .pick > .chip { flex: none; align-self: center; }
    .c-hi { color: var(--ok); } .c-mid { color: var(--mid); } .c-lo { color: var(--dim); }
    .over { color: var(--ok); } .under { color: #ffab40; } .loss { color: var(--bad); }
    .res { display: inline-block; width: 16px; text-align: center; font-weight: 800; flex: none; } .res.win { color: var(--ok); } .res.loss { color: var(--red); } .res.push, .res.void { color: var(--dim); }
    .why { color: var(--dim); font-size: 12px; margin-top: 4px; } .why b { color: var(--txt); font-weight: 600; }
    .against { font-style: italic; color: var(--mute); }
    .caltag { color: var(--cal); }
    /* where a live pick stands: a meter (the tick marks where it stood when made) and the line that explains it */
    .trk { margin: 7px 0 2px; font-size: 11.5px; font-weight: 550; }
    .meter { position: relative; height: 5px; border-radius: 3px; background: var(--line2); margin-bottom: 4px; }
    .meter i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; background: currentColor; transition: width .4s ease; }
    .meter u { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--txt); opacity: .55; border-radius: 1px; }
    .trk .now { font-weight: 750; } .trk .dim { font-weight: 450; }
    .t-ok { color: var(--ok); } .t-mid { color: var(--mid); } .t-bad { color: var(--bad); }
    .trk .tl { color: var(--txt); opacity: .82; font-weight: 450; }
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
    @media (prefers-reduced-motion: reduce) { .dot.busy, .live i, .working i, .wait i { animation: none; } .meter i { transition: none; } }
  `;

  let host = null, root = null, ui = null;
  const view = { tab: 'team', open: settings.open, settings: false, which: null };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const confClass = c => (c >= 65 ? 'c-hi' : c >= 56 ? 'c-mid' : 'c-lo');
  /** While a game is live: has the score already won (✓) or lost (✗) this pick? Only for picks the score alone decides. */
  function pickState(t, game) {
    if (!game || !isLive(game) || !t?.pick) return null;
    const st = scoreDecided(t, t.pick, game, namesOf(cur.data));
    return st === 'won' || st === 'lost' ? st : null;
  }
  const stateMark = st => (st === 'won' ? '<span class="res win" title="The score has already won this">✓</span>' : st === 'lost' ? '<span class="res loss" title="The score has already lost this">✗</span>' : '');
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
  /** Points one side adds from here: scoring plays arriving at random (Poisson), each worth the sport's usual points. */
  function sideDist(sport, expPts) {
    const ev = EVENT_PTS[sport], mean = ev.reduce((x, [pt, w]) => x + pt * w, 0), lam = Math.max(0, expPts) / mean;
    const out = new Map(); let conv = new Map([[0, 1]]), pn = Math.exp(-lam);
    for (let n = 0; n <= 14; n++) {
      if (n > 0) { const nx = new Map(); for (const [x, px] of conv) for (const [pt, w] of ev) nx.set(x + pt, (nx.get(x + pt) || 0) + px * w); conv = nx; pn *= lam / n; }
      for (const [x, px] of conv) out.set(x, (out.get(x) || 0) + pn * px);
    }
    return out;
  }
  const convDist = (d1, d2, sign) => { const o = new Map(); for (const [x, p1] of d1) for (const [y, p2] of d2) { const z = x + sign * y; o.set(z, (o.get(z) || 0) + p1 * p2); } return o; };
  const probOf = (dist, ok) => { let p = 0, tot = 0; for (const [x, px] of dist) { tot += px; if (ok(x)) p += px; } return tot ? p / tot : 0; };
  /** Share of regulation left, without the floor fracLeft uses — the last seconds matter here. In overtime: what's left of it. */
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
  const TEAM_STATS = [
    [/corners?/i, [['cor'], ['corners']]], [/cards?|bookings?/i, [['yellow', 'red']]], [/shots on (target|goal)|\bsog\b|\bsot\b/i, [['sot'], ['sog']]], [/\bshots\b/i, [['chance'], ['sog']]],
    [/\bhits\b/i, [['hits']]], [/penalty minutes|\bpim\b/i, [['pim']]], [/blocked shots/i, [['blks']]], [/sacks?/i, [['sack']]], [/touchdowns?|\btds?\b/i, [['td']]], [/first downs?/i, [['fd']]],
    [/rushing yards/i, [['ruyds']]], [/passing yards/i, [['pyds']]], [/total yards|\byards\b/i, [['yds']]], [/turnovers?|giveaways/i, [['to'], ['gva']]],
    [/interceptions?/i, [['int']]], [/threes|3-?pointers?|3pm|3pt/i, [['3fg']]], [/rebounds?/i, [['reb']]], [/\bassists?\b/i, [['ast']]], [/steals?/i, [['stl']]],
    [/\bblocks\b/i, [['blk']]], [/fouls?/i, [['pf'], ['fouls']]],
  ];
  // both teams together, per game — used for what's left when a pick has no projection of its own
  const TEAM_TYPICAL = { soccer: { cor: 10, 'yellow+red': 4.2, sot: 8.5, chance: 24 }, nhl: { sog: 58, hits: 44, pim: 14, blks: 28, gva: 18 }, nfl: { sack: 4.8, td: 4.8, fd: 39, ruyds: 230, pyds: 440, yds: 670, to: 2.6, int: 1.5 },
    ncaaf: { sack: 4.5, td: 6.4, fd: 42, ruyds: 330, pyds: 470, yds: 800, to: 3, int: 1.6 }, nba: { '3fg': 27, reb: 88, ast: 52, to: 27, stl: 15, blk: 10, pf: 38 }, wnba: { '3fg': 16, reb: 70, ast: 40, to: 26, stl: 15, blk: 8, pf: 36 },
    ncaam: { '3fg': 15, reb: 66, ast: 26, to: 23, stl: 12, blk: 6, pf: 34 }, ncaaw: { '3fg': 12, reb: 72, ast: 28, to: 31, stl: 16, blk: 7, pf: 34 } };
  const teamStatAlts = text => { for (const [re, alts] of TEAM_STATS) if (re.test(text)) return alts; return null; };
  /** A market about a team stat (corners, cards, shots on goal…) rather than the score — "Shots on Goal" is shots, not goals. */
  const isTeamStatMarket = mk => !!teamStatAlts(mk) && !/\b(goals?|points?|runs?|score)\b/i.test(String(mk).replace(/corners?|cards?|shots? on (goal|target)|goal ?kicks?|\b(sog|sot)\b|points? off|paint points|fast[- ]?break points|second[- ]chance points/gi, ''));
  /** A team-stat pick (corners, cards, shots, hits, sacks…) as counted events still to come: { m: expected more, base: already there,
   *  L: the line, over } from its own projection — or null when it isn't one, or can't be read. */
  const poisCdf = (m, x) => { if (x < 0) return 0; let term = Math.exp(-m), sum = term; for (let i = 1; i <= x; i++) { term *= m / i; sum += term; } return Math.min(1, sum); };
  const poisChance = (m, base, L, over) => (over ? 1 - poisCdf(m, Math.floor(L - base)) : poisCdf(m, Math.ceil(L - base) - 1));
  function teamStatModel(t, pick) {
    const mk = String(t.market || ''), pk = String(pick || '');
    if (!countsOf(t) || /\b(2nd|second|3rd|third|4th|fourth)\b|\bq[2-4]\b|\bp[23]\b/i.test(`${mk} ${pk}`)) return null; // a later part of the game: what's on the board isn't its start
    const over = /\bover\b|^o\s?\d/i.test(pk), under = /\bunder\b|^u\s?\d/i.test(pk), L = numIn(pk), pj = +t.projection;
    if ((!over && !under) || !Number.isFinite(L) || !(pj > 0)) return null;
    const restOf = /rest of (the )?(game|match)|remaining|from now/i.test(`${mk} ${pk}`), a0 = Number.isFinite(+t.at0) ? +t.at0 : 0;
    const [m, base] = restOf ? [pj, 0] : pj > a0 ? [pj - a0, a0] : [pj, a0]; // a projection at or under what's already there is a rest-of-game number
    return m > 80 ? null : { m: Math.max(0.05, m), base, L, over };
  }
  /** The chance a team-stat pick wins if its own projection is right (0–1), or null. */
  const teamStatChance = (t, pick) => { const x = teamStatModel(t, pick); return x ? poisChance(x.m, x.base, x.L, x.over) : null; };
  /** Team-stat picks (corners, cards, shots, hits, sacks…) priced from their own projection, counted one at a time: a confidence far above
   *  what the projection supports comes down to it, and a coin flip gets a safer line worked out from the projection (as totals do). */
  function checkTeamStats(pred, T) {
    const target = Math.max(0.75, Math.min(0.93, (T + 5) / 100));
    for (const t of pred?.team_picks || []) {
      const x = teamStatModel(t, t.pick);
      if (!x) continue;
      const { m, base, L, over } = x, pc = poisChance(m, base, L, over);
      if (+t.confidence > pc * 100 + 20) { t.against_own = Math.round(+t.confidence); t.confidence = Math.max(3, Math.round(pc * 100)); }
      if (t.alt_pick && +t.alt_confidence > 0) { const aL = numIn(t.alt_pick), aOver = /\bover\b/i.test(t.alt_pick) || (!/\bunder\b/i.test(t.alt_pick) && over); if (Number.isFinite(aL)) { const pa = poisChance(m, base, aL, aOver); if (+t.alt_confidence > pa * 100 + 20) { t.alt_against_own = Math.round(+t.alt_confidence); t.alt_confidence = Math.max(3, Math.round(pa * 100)); } } }
      if (+t.confidence >= T || (t.alt_pick && +t.alt_confidence >= T)) continue;
      for (let j = 0; j < 80; j++) { // the nearest half-point line that clears the bar by a few points
        const Lj = over ? L - 1 - j : L + 1 + j;
        if (over && Lj < 0) break;
        const c = poisChance(m, base, Lj, over);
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
  /** Which part of the game a market covers: null = the whole game; false = a part the tracker can't follow (innings, races…);
   *  else { s0, s1 } as shares of regulation, plus the score it started from when that's known up front. */
  function gameWindow(both, sport, rec, f0) {
    if (/rest of (the )?(game|match)|remaining|from now/.test(both)) return { s0: 1 - f0, s1: 1, start: [+rec.live?.away || 0, +rec.live?.home || 0], what: 'rest of the game' };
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
    const P = REG_PERIODS[sport] || 0, n = Math.round(x * P), per = (cur.livePeriods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null);
    if (n >= 1 && Math.abs(n / P - x) < 1e-6 && per.length >= n) return [per.slice(0, n).reduce((t, q) => t + (+q.awayTeamScore || 0), 0), per.slice(0, n).reduce((t, q) => t + (+q.homeTeamScore || 0), 0)];
    return null;
  }
  /** Where one shown pick stands now: { p: chance it still wins (0–1), txt, done: 'won' | 'lost' | undefined }. rec = the saved prediction it came from. */
  function trackPick(t, isProp, rec, game, box) {
    const sport = rec?.sport, pp = rec?.pred?.projected_points;
    if (!rec || !pp || !game || !isLive(game) || !sport || INDIVIDUAL.has(sport)) return null;
    const regMin = (REG_PERIODS[sport] || 0) * (PERIOD_MIN[sport] || 0) || null;
    const fNow = fracLeftRaw(game, sport), f0 = Math.max(0.0005, Math.min(1, +(rec.fracRaw ?? rec.frac) || 1));
    if (!(fNow > 0) || fNow > f0 + 0.02) return null;
    const k = Math.min(1, fNow / f0), a = +game.awayTeamScore || 0, h = +game.homeTeamScore || 0, a0 = +rec.live?.away || 0, h0 = +rec.live?.home || 0;
    const late = f0 < 0.1, moved = a !== a0 || h !== h0;
    let ra, rh;
    if (late && moved) { ra = rh = ((TYPICAL_TOTAL[sport] || 0) * fNow) / 2; } // the reading's end-game script has played out: what's left goes at a plain scoring rate
    else {
      ra = Math.max(0, +pp.away - a0) * k; rh = Math.max(0, +pp.home - h0) * k;
      if (late) { ra = Math.min(ra, Math.max(0, +pp.away - a)); rh = Math.min(rh, Math.max(0, +pp.home - h)); } // late on, a score the reading expected doesn't come twice
      else { // a projected final at or below what a side already had when the reading was made would mean "nothing more to come" — never true with real time left: half the usual rate is assumed instead
        const usual = ((TYPICAL_TOTAL[sport] || 0) * fNow) / 2;
        if (a0 > 0 && +pp.away <= a0) ra = Math.max(ra, 0.5 * usual);
        if (h0 > 0 && +pp.home <= h0) rh = Math.max(rh, 0.5 * usual);
      }
    }
    if (!Number.isFinite(ra) || !Number.isFinite(rh)) return null;
    const secs = regMin ? Math.round(fNow * regMin * 60) : null;
    const left = secs == null ? `${Math.round(fNow * 100)}% of the game left` : secs < 300 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} left` : `~${Math.round(secs / 60)} min left`;
    const res = (p, txt) => ({ p: Math.max(0, Math.min(1, p)), txt });
    const sdAt = which => { const s5 = learnedSd(sport, which, 0.5); return s5 ? (s5 / Math.SQRT1_2) * Math.sqrt(Math.max(0.0008, fNow)) : null; };
    const disc = !!EVENT_PTS[sport];
    let DA = null, DH = null;
    const da = () => (DA ||= sideDist(sport, ra)), dh = () => (DH ||= sideDist(sport, rh));
    if (isProp) {
      const bx = findBox(box, t.player), restOf = /rest of (the )?(game|match)|remaining|from now/i.test(t.market);
      let cur0 = propValue(bx, t.market);
      if (cur0 == null && (!bx || !(bx.statValues || []).length) && (box || []).length >= 4 && PROP_STATS.some(([re]) => re.test(String(t.market || '')))) cur0 = 0; // not in the box yet (or an empty line) — he hasn't come on
      if (cur0 == null) return null;
      if (restOf) cur0 = Math.max(0, cur0 - (Number.isFinite(+t.at0) ? +t.at0 : 0)); // only what's happened since the reading counts
      const shown = t.promoted ? String(t.alt_line || '') : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`;
      const over = /under/i.test(shown) ? false : /over/i.test(shown) ? true : t.pick !== 'under', L = lineIn(shown);
      if (!Number.isFinite(L)) return null;
      const upDown = /plus[\s-]*minus|\+\/-/i.test(String(t.market || '')); // goes down as well as up: never decided before the end
      if (cur0 > L && !upDown) return { p: over ? 1 : 0, txt: L !== numIn(shown) ? `has ${cur0}, reached ${L + 0.5}+` : `has ${cur0}, past ${L}`, done: over ? 'won' : 'lost' };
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
      const hurtTxt = hurt && hurtF < 1 ? ` · ${hurt.boxScoreLabel || hurt.status}` : '';
      const exp = cur0 + restExp;
      let p;
      if (isCount && restExp <= 25) { // counted one at a time: what's left is Poisson
        const cdf = m => { if (m < 0) return 0; let term = Math.exp(-restExp), sum = term; for (let i = 1; i <= m; i++) { term *= restExp / i; sum += term; } return Math.min(1, sum); };
        p = over ? 1 - cdf(Math.floor(L - cur0)) : cdf(Math.ceil(L - cur0) - 1);
      } else {
        const rangeSd = (+t.range_high - +t.range_low) / 2.563, sd = Math.max(0.3, (rangeSd > 0 ? rangeSd : Math.max(1, proj * 0.35)) * Math.sqrt(k));
        p = over ? phi((exp - L) / sd) : phi((L - exp) / sd);
      }
      if (upDown) { const sd0 = (+t.range_high - +t.range_low) / 2.563, sd = Math.max(1, (sd0 > 0 ? sd0 : 8) * Math.sqrt(fNow)), pu = phi((cur0 - L) / sd); return res(over ? pu : 1 - pu, `at ${cur0 > 0 ? '+' : ''}${cur0} now, the line is ${L}, with ${left}` + hurtTxt); } // no drift assumed: from here it's as likely to rise as to fall
      return res(p, (over ? `has ${cur0}, needs ${Math.floor(L - cur0) + 1} more with ${left} (expected ~${(exp - cur0).toFixed(1)} more)` : `has ${cur0}, must stay under ${L} with ${left} (expected ~${exp.toFixed(1)})`) + hurtTxt);
    }
    const shown = String((t.promoted ? t.alt_pick : t.pick) || '').replace(/\((?:live|own line|alt|safer)[^)]*\)/gi, '').trim(), mk = String(t.market || ''), both = `${mk} ${shown}`.toLowerCase();
    const names = namesOf(rec), side = txt => sideIn(txt, names);
    if (/overtime|\bot\b|extra (time|innings)/.test(both) && /^(yes|no)\b/i.test(shown) && !/(1st|2nd|3rd|first|second|third)\s*(half|period|quarter)/.test(both)) { // "Game goes to OT": regulation ends level
      const yes = /^yes/i.test(shown), P = REG_PERIODS[sport] || 0;
      if (P && +game.period > P) return { p: yes ? 1 : 0, txt: 'in overtime', done: yes ? 'won' : 'lost' };
      const m0 = a - h;
      let pTie;
      if (disc) pTie = probOf(convDist(da(), dh(), -1), z => m0 + z === 0);
      else { const sdM = sdAt('mar'); if (!sdM) return null; const mu = m0 + ra - rh, w = /nfl|ncaaf/.test(sport) ? 1.6 : 0.5; pTie = phi((w - mu) / sdM) - phi((-w - mu) / sdM); }
      return res(yes ? pTie : 1 - pTie, `${m0 === 0 ? 'level' : `${Math.abs(m0)} apart`} with ${left}`);
    }
    const win = gameWindow(both, sport, rec, f0);
    if (win === false) return null;
    const e = 1 - fNow, s0 = win ? win.s0 : 0, s1 = win ? win.s1 : 1, before = win?.what !== 'rest of the game' && e < s0 - 1e-6, ended = s1 < 1 && e >= s1 - 1e-6;
    const st0 = before ? [0, 0] : win?.start || scoreAt(s0, sport, rec);
    if (!st0) return null;
    const fin = ended ? scoreAt(s1, sport, rec) : null;
    if (ended && !fin) return null;
    const wa = before ? 0 : (ended ? fin[0] : a) - st0[0], wh = before ? 0 : (ended ? fin[1] : h) - st0[1]; // the window's score so far
    const wShare = ended ? 0 : Math.max(0, s1 - Math.max(e, s0)) / Math.max(1e-6, fNow), wra = ra * wShare, wrh = rh * wShare; // what's still to come inside it
    const wSecs = regMin ? Math.round(Math.max(0, s1 - Math.max(e, s0)) * regMin * 60) : null;
    const wLeft = !win ? left : before ? `the ${win.what} still to start` : wSecs == null ? `part of the ${win.what} left` : wSecs < 300 ? `${Math.floor(wSecs / 60)}:${String(wSecs % 60).padStart(2, '0')} of the ${win.what} left` : `~${Math.round(wSecs / 60)} min of the ${win.what} left`;
    const tag = win && win.what !== 'rest of the game' ? `${win.what}: ` : win ? 'since the reading: ' : '';
    let WA = null, WH = null;
    const wda = () => (WA ||= sideDist(sport, wra)), wdh = () => (WH ||= sideDist(sport, wrh));
    const wsd = which => { const s5 = learnedSd(sport, which, 0.5); return s5 ? (s5 / Math.SQRT1_2) * Math.sqrt(Math.max(0.0008, fNow * wShare)) : null; };
    const isOver = /\bover\b|^o\s?\d/i.test(shown), isUnder = /\bunder\b|^u\s?\d/i.test(shown);
    const cnt = String(t.counts || '').toLowerCase(), tTeam = teamOf(t, names);
    const tsAlts = !(isOver || isUnder) ? null : cnt && cnt !== 'other' && COUNTS.includes(cnt) ? countsOf(t) : isTeamStatMarket(mk) ? teamStatAlts(mk) || teamStatAlts(shown) : null; // "Shots on Goal" is shots, not goals
    if (tsAlts) { // corners, cards, team shots, hits, sacks, threes… from Real's live team box
      if (win && !(win.s0 === 0 && !ended) && win.what !== 'rest of the game') return null; // only the whole game, the rest of it, or a first half still being played
      const team = tTeam !== undefined ? tTeam : side(mk), teamId = team ? (team === 'a' ? game.awayTeamId : game.homeTeamId) : null;
      const v = teamStatValue(cur.liveTeamBox, teamId, tsAlts);
      if (v == null) return null;
      const L = numIn(shown);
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
      if (sofar > L) return { p: isOver ? 1 : 0, txt: `${tag}${sofar} ${label} so far, past ${L}`, done: isOver ? 'won' : 'lost' };
      let p;
      if (rest <= 30) { const cdf = m => { if (m < 0) return 0; let term = Math.exp(-rest), sum = term; for (let i = 1; i <= m; i++) { term *= rest / i; sum += term; } return Math.min(1, sum); }; p = isOver ? 1 - cdf(Math.floor(L - sofar)) : cdf(Math.ceil(L - sofar) - 1); }
      else { const sd = Math.max(1.2 * Math.sqrt(rest), 0.3 * rest); p = isOver ? phi((sofar + rest - L) / sd) : phi((L - sofar - rest) / sd); }
      const need = Math.floor(L - sofar) + 1;
      return res(p, isOver ? `${tag}${sofar} ${label} so far, needs ${need} more with ${wLeft} (expected ~${rest.toFixed(1)} more)` : `${tag}${sofar} ${label} so far, room for ${need - 1} more with ${wLeft} (expected ~${rest.toFixed(1)} more)`);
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
    const over = /\bover\b|^o\s?\d/i.test(shown), under = /\bunder\b|^u\s?\d/i.test(shown);
    if (over || under) {
      let L = numIn(shown); if (!Number.isFinite(L)) L = numIn(mk.replace(/\b(1st|2nd|3rd|4th)\b|\bh[12]\b|\b[12]h\b|\bq[1-4]\b/gi, ''));
      if (!Number.isFinite(L)) return null;
      const team = tTeam !== undefined ? tTeam : side(mk);
      if (!team && tTeam === undefined && /team total|team (points|goals|runs)/i.test(mk)) return null; // a team's total whose team isn't recognised is never the whole game's
      const cur2 = team === 'a' ? wa : team === 'h' ? wh : wa + wh, rest = team === 'a' ? wra : team === 'h' ? wrh : wra + wrh;
      if (cur2 > L) return { p: over ? 1 : 0, txt: `${tag}${cur2} so far, past ${L}`, done: over ? 'won' : 'lost' };
      if (ended) return { p: under && cur2 < L ? 1 : 0, txt: `${tag}finished on ${cur2}`, done: under && cur2 < L ? 'won' : cur2 === L ? undefined : 'lost' };
      let p;
      if (disc) { const dist = team === 'a' ? wda() : team === 'h' ? wdh() : convDist(wda(), wdh(), 1); p = over ? probOf(dist, x => cur2 + x > L) : probOf(dist, x => cur2 + x < L); }
      else { const sd = wsd(team ? 'team' : 'tot'); if (!sd) return null; p = over ? phi((cur2 + rest - L) / sd) : phi((L - cur2 - rest) / sd); }
      const need = Math.floor(L - cur2) + 1;
      return res(p, over ? `${tag}${cur2} so far, needs ${need} more with ${wLeft} (expected ~${rest.toFixed(1)} more)` : `${tag}${cur2} so far, room for ${need - 1} more with ${wLeft} (expected ~${rest.toFixed(1)} more)`);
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
      const pOpp0 = oppD().get(0) || 0, pMine = toNil ? (mineCur > 0 ? 1 : 1 - (mineD().get(0) || 0)) : 1, pYes = pOpp0 * pMine;
      return res(no ? 1 - pYes : pYes, `${tag}${tkOf(names, opp)} still on 0${toNil ? `, ${tkOf(names, s2)} on ${mineCur}` : ''} with ${wLeft}`);
    }
    if (disc && /\bto score\b|team to score|score a goal/i.test(both) && !/both teams/i.test(both)) { // this side scores at all
      const no = /\bno\b/i.test(shown);
      if (mineCur > 0) return { p: no ? 0 : 1, txt: `${tag}${tkOf(names, s2)} have scored`, done: no ? 'lost' : 'won' };
      const pScore = 1 - (mineD().get(0) || 0);
      return res(no ? 1 - pScore : pScore, `${tag}${tkOf(names, s2)} still on 0 with ${wLeft}`);
    }
    if (/draw no bet|\bdnb\b/i.test(both)) { // the draw gives the stake back: only a win or a loss counts
      const m0 = mineCur - oppCur;
      if (ended) return { p: m0 > 0 ? 1 : 0, txt: `${tag}finished ${m0 > 0 ? `up ${m0}` : m0 < 0 ? `down ${-m0}` : 'level (stake back)'}`, done: m0 > 0 ? 'won' : m0 < 0 ? 'lost' : undefined };
      if (!disc) return null;
      const dist = convDist(mineD(), oppD(), -1), pw = probOf(dist, z => m0 + z > 0), pl = probOf(dist, z => m0 + z < 0);
      return res(pw + pl > 0 ? pw / (pw + pl) : 0.5, `${tag}${m0 > 0 ? `up ${m0}` : m0 < 0 ? `down ${-m0}` : 'level'} with ${wLeft} · a draw gives the stake back`);
    }
    const hc = /([+-]\d+(?:\.\d+)?)\s*$/.exec(shown.replace(/\([^)]*\)/g, '').trim()), dbl = !hc && /double chance|or (the )?draw|draw or/i.test(both); // "Freiburg +0.5 (1st half)" → +0.5; "RBL +1.5" in a double-chance market is a +1.5
    const ml = !hc && (dbl || /money|winner|to win|\bwins?\b|result|\bml\b|3-?way|1x2/i.test(both));
    if (!ml && !hc) return null;
    const x = hc ? +hc[1] : 0, mNow = s2 === 'a' ? wa - wh : wh - wa, mRest = s2 === 'a' ? wra - wrh : wrh - wra;
    const noTies = sport === 'soccer' || !!win || /3-?way|1x2|regulation|60[- ]?min/i.test(both); // a draw is its own result here — no overtime to settle it
    if (ended) { const okE = dbl ? mNow >= 0 : mNow + x > 0, tie = !dbl && mNow + x === 0; return { p: okE ? 1 : 0, txt: `${tag}finished ${mNow > 0 ? `up ${mNow}` : mNow < 0 ? `down ${-mNow}` : 'level'}`, done: tie ? undefined : okE ? 'won' : 'lost' }; }
    let p;
    if (disc) {
      const dist = marginDist(s2);
      p = dbl ? probOf(dist, z => mNow + z >= 0) : probOf(dist, z => mNow + z + x > 0) + (x === 0 && !noTies ? 0.5 * probOf(dist, z => mNow + z === 0) : 0); // level at the end → overtime, call it half
    } else { const sdM = wsd('mar'); if (!sdM) return null; p = phi((mNow + mRest + x) / sdM); }
    return res(p, `${tag}${mNow > 0 ? `up ${mNow}` : mNow < 0 ? `down ${-mNow}` : 'level'} with ${wLeft}${dbl ? ' · a win or a draw' : x > 0 ? (Math.ceil(x) - 1 > 0 ? ` · can lose by up to ${Math.ceil(x) - 1}` : ' · must not lose') : x < 0 ? ` · must win by ${Math.floor(-x) + 1}+` : ''}`);
  }
  /** The picks a saved prediction shows (confident ones, and safer lines standing in for coin flips), as [pick, isProp]. */
  const shownOf = pred => [...sorted(pred?.team_picks).show.map(t => [t, false]), ...sorted(pred?.player_props).show.map(t => [t, true])];
  const shownText = (t, isProp) => (isProp ? `${t.player} ${t.market} ${t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`}` : `${t.market}: ${t.promoted ? t.alt_pick : t.pick}`);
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
  /** Where a shown pick stands right now (null when it can't be tracked). A tracker hiccup is logged, never shown. */
  function liveOf(t, isProp, rec) {
    try { return trackPick(t, isProp, rec || cur.data, cur.game, cur.liveBox); } catch (e) { noteOnce('Live tracker crashed', errLine(e)); return null; }
  }
  /** The colour a live pick gets: won / lost, or by its chance now — 65%+ green (ok), 45–64% amber (mid), under 45% red (bad). */
  const liveTone = st => (st.done === 'won' ? 'won' : st.done === 'lost' ? 'lost' : st.p >= 0.65 ? 'ok' : st.p >= 0.45 ? 'mid' : 'bad');
  const toneClass = tone => (tone === 'won' || tone === 'ok' ? 't-ok' : tone === 'mid' ? 't-mid' : 't-bad');
  /** The meter under a live pick: the bar is its chance now, the tick is where it stood when made, the line says why. */
  function trackHtml(t, isProp, rec, st = liveOf(t, isProp, rec)) {
    if (!st) return '';
    const now = Math.round(st.p * 100), was = shownConf(t), end = st.done ? (st.done === 'won' ? 'won' : 'lost') : `~${now}% now`;
    return `<div class="trk ${toneClass(liveTone(st))}"><div class="meter" title="${st.done ? end : `about ${now}% now`} · ${was}% when made"><i style="width:${st.done ? 100 : Math.max(2, Math.min(100, now))}%"></i>${Number.isFinite(was) && !st.done ? `<u style="left:${Math.max(1, Math.min(99, was))}%"></u>` : ''}</div><span class="tl">Live: ${esc(st.txt)}</span> → <span class="now">${end}</span> <span class="dim">(${was}% when made)</span></div>`;
  }
  /** "won 9 of last 10" — how often this pick itself won in the player's recent games (see hitOf). */
  const hitTxt = (t, alt) => { const h = hitOf(t, alt), raw = String((alt ? t.alt_hit_rate : t.hit_rate) || '').trim(); return h ? `<span title="${h.logs ? 'Counted from his last games on Real: how often this exact pick would have won' : 'Claude\'s count of how often this pick would have won in his last games'}">won ${h.w} of last ${h.n}</span>` : raw ? `hit ${esc(raw)}` : ''; };
  /** "Safer: Over 64.5 81% (won 9 of last 10)" — the alt line under a pick. */
  const altTxt = t => { const a = t.alt_pick || t.alt_line; return a && +t.alt_confidence > 0 ? `Safer: ${t.alt_pick ? stateMark(pickState({ ...t, pick: t.alt_pick }, cur.game)) : ''}<b>${esc(a)}</b> <span class="${confClass(t.alt_confidence)}">${Math.round(t.alt_confidence)}%</span>${hitTxt(t, true) ? ` (${hitTxt(t, true)})` : ''}` : ''; };
  /** The highest-probability picks in the game, alt lines included (one per market). */
  const minConf = () => Math.max(0, Math.min(95, +settings.minConf || 0));
  /** Picks worth showing: confident ones; a coin flip whose safer alt line is confident is shown as that alt; the rest are hidden (kept for grading). */
  function sorted(list) {
    const T = minConf(), show = [], hidden = [];
    for (const t of list || []) {
      if (+t.confidence >= T) show.push(t);
      else if ((t.alt_pick || t.alt_line) && +t.alt_confidence >= T) show.push({ ...t, promoted: true });
      else hidden.push(t);
    }
    const c = t => (t.promoted ? +t.alt_confidence : +t.confidence), seen = new Map(), uniq = [];
    for (const t of show) {
      const k = `${normName(t.player || '')}|${String(t.market || '').toLowerCase().replace(/\(.*?\)|\balt\b/g, '').replace(/\s+/g, ' ').trim()}|${String(t.promoted ? t.alt_pick || t.alt_line : `${t.pick} ${t.line || ''}`).toLowerCase().replace(/\s+/g, ' ').trim()}`;
      const j = seen.get(k);
      if (j == null) { seen.set(k, uniq.length); uniq.push(t); }
      else uniq[j] = c(t) > c(uniq[j]) ? { ...t, rechecked: t.rechecked || uniq[j].rechecked } : { ...uniq[j], rechecked: t.rechecked || uniq[j].rechecked };
    }
    return { show: uniq.sort((a, b) => c(b) - c(a)), hidden: hidden.sort((a, b) => b.confidence - a.confidence) };
  }
  const againstTxt = t => (t.against ? `<div class="why against">Against: ${esc(t.against)}</div>` : '');
  const calTxt = t => {
    const raw = t.promoted ? t.raw_alt_confidence : t.raw_confidence, c = t.promoted ? t.alt_confidence : t.confidence, held = t.promoted ? t.alt_cal_held : t.cal_held;
    const who = t.promoted && t.alt_auto ? 'Safer line was' : (t.promoted ? t.alt_against_own : t.against_own) ? 'Its projection gave' : 'Claude said';
    if (raw != null && Math.round(raw) !== Math.round(c)) return `<span class="caltag">${who} ${Math.round(raw)}% · track record → ${Math.round(c)}%${held != null && c > raw ? ' (no further: that\'s what its own projection supports)' : ''}</span> · `;
    return held != null ? `<span class="caltag" title="Picks rated like this have won more often than rated, so the track record would raise it — but a correction never lifts a pick past what its own projection supports.">Kept at ${Math.round(c)}% · the track record would raise it, its own projection supports ~${Math.round(held)}%</span> · ` : '';
  };
  function teamRow(t) {
    const pk = t.promoted ? t.alt_pick : t.pick, c = t.promoted ? t.alt_confidence : t.confidence, st = liveOf(t, false);
    return `<div class="row${st ? ' s-' + liveTone(st) : ''}"><div class="pick"><span class="lbl">${stateMark(st?.done || pickState({ ...t, pick: pk }, cur.game))}${t.rechecked ? '<span class="badge2">2nd look</span>' : ''}<span class="dim">${esc(t.market)}${t.promoted ? ' · alt' : ''}</span><b>${esc(pk)}</b></span><span class="conf ${confClass(c)}">${Math.round(c)}%</span></div>${trackHtml(t, false, null, st)}<div class="why">${t.against_own || t.alt_against_own ? `<b>Lowered from ${t.promoted && t.alt_against_own ? t.alt_against_own : t.against_own || t.alt_against_own}%</b> — Claude priced it against its own projection (${esc(t.projection)}), so it now matches the projection · ` : ''}${calTxt(t)}${t.promoted ? `Main line ${esc(t.pick)} is ${+t.confidence < 42 ? 'unlikely' : 'a coin flip'} (${Math.round(t.confidence)}%)${t.alt_auto ? ' · safer line worked out from the reading' : ''} · ` : altTxt(t) ? altTxt(t) + ' · ' : ''}${Number.isFinite(+t.projection) && !t.against_own && isTeamStatMarket(t.market || '') ? `Projects ${esc(t.projection)} · ` : ''}${esc(t.reason)}</div>${againstTxt(t)}</div>`;
  }
  function propRow(t) {
    const c = t.promoted ? t.alt_confidence : t.confidence, st = liveOf(t, true);
    const line = t.promoted ? `<b>${esc(t.alt_line)}</b>` : `<span class="${t.pick === 'over' ? 'over' : 'under'}">${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}</span>`;
    return `<div class="row${st ? ' s-' + liveTone(st) : ''}"><div class="pick"><span class="lbl">${stateMark(st?.done)}${t.rechecked ? '<span class="badge2">2nd look</span>' : ''}<b>${esc(t.player)}</b><span class="dim">${esc(t.market)}${t.promoted ? ' · alt' : ''}</span>${line}</span><span class="conf ${confClass(c)}">${Math.round(c)}%</span></div>${trackHtml(t, true, null, st)}<div class="why">${t.against_own || t.alt_against_own ? `<b>Lowered from ${t.promoted && t.alt_against_own ? t.alt_against_own : t.against_own || t.alt_against_own}%</b> — Claude priced it against its own projection, so it now matches the projection · ` : ''}${calTxt(t)}Projects ${esc(t.projection)}${t.promoted ? `${hitTxt(t, true) ? ` · ${hitTxt(t, true)}` : ''} · main line ${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)} is ${+t.confidence < 42 ? 'unlikely' : 'a coin flip'} (${Math.round(t.confidence)}%)${t.alt_auto ? ', safer line worked out from the projection range' : ''}` : `${hitTxt(t, false) ? ` · ${hitTxt(t, false)}` : ''}${altTxt(t) ? ' · ' + altTxt(t) : ''}`} · ${esc(t.reason)}</div>${againstTxt(t)}</div>`;
  }
  /** Picks from earlier in-game readings that a newer update replaced — you may already have gone with them — still tracked live. */
  function earlierHtml(r, isProp) {
    return (r?.earlier || []).map(e => {
      const list = isProp ? e.pred?.player_props || [] : e.pred?.team_picks || [];
      if (!list.length) return '';
      const rows = list.map(t => `<div class="wrow"><span class="dim">${esc(isProp ? `${t.player} ${t.market}` : t.market)}</span> <b>${esc(isProp ? (t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`) : t.promoted ? t.alt_pick : t.pick)}</b> <span class="dim">${shownConf(t)}%</span>${trackHtml(t, isProp, e)}</div>`).join('');
      return `<div class="earlier"><div class="h">Earlier picks · ${esc(e.what)}${e.live ? ` at ${esc(e.live.away)}-${esc(e.live.home)}` : ''} · tracked live</div>${rows}</div>`;
    }).join('');
  }
  /** Coin-flip main lines aren't thrown away: they sit on a watch list that the halftime update takes a second look at. */
  function watchHtml(list, isProp, isHalf) {
    const flips = (list || []).filter(t => +t.confidence < minConf());
    if (!flips.length) return '';
    const line = t => (isProp ? `<b>${esc(t.player)}</b> <span class="dim">${esc(t.market)}</span> ${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}` : `<span class="dim">${esc(t.market)}</span> <b>${esc(t.pick)}</b>`);
    const instead = t => ((t.alt_pick || t.alt_line) && +t.alt_confidence >= minConf() ? ` → showing ${esc(t.alt_pick || t.alt_line)} (${Math.round(t.alt_confidence)}%) instead` : ' → no confident version yet');
    return `<div class="watch"><div class="h">${isHalf ? 'Still coin flips after the second look' : `Halftime watch · coin flips (under ${minConf()}%) get a second look at halftime`}</div>${flips.map(t => `<div class="wrow">${line(t)} <span class="dim">${Math.round(t.confidence)}%${instead(t)}</span></div>`).join('')}</div>`;
  }
  /** The highest-probability picks of a reading, alt lines included, one per market: [{ t, isProp, alt, c }]. */
  function topPicks(p, max = 5) {
    const all = [];
    for (const t of p?.team_picks || []) {
      all.push({ k: 'g' + t.market, t, isProp: false, alt: false, c: +t.confidence });
      if (t.alt_pick && +t.alt_confidence > 0) all.push({ k: 'g' + t.market, t, isProp: false, alt: true, c: +t.alt_confidence });
    }
    for (const t of p?.player_props || []) {
      const k = 'p' + t.player + t.market;
      all.push({ k, t, isProp: true, alt: false, c: +t.confidence });
      if (t.alt_line && +t.alt_confidence > 0) all.push({ k, t, isProp: true, alt: true, c: +t.alt_confidence });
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
    const live = !!cur.game && isLive(cur.game);
    const label = x => { const t = x.t; return x.isProp
      ? `<b>${esc(t.player)}</b><span class="dim">${esc(t.market)}${x.alt ? ' · alt' : ''}</span>${x.alt ? `<b>${esc(t.alt_line)}</b>` : `<span class="${t.pick === 'over' ? 'over' : 'under'}">${t.pick === 'over' ? 'Over' : 'Under'} ${esc(t.line)}</span>`}`
      : `<span class="dim">${esc(t.market)}${x.alt ? ' · alt' : ''}</span><b>${esc(x.alt ? t.alt_pick : t.pick)}</b>`; };
    const row = (x, i) => {
      const st = live ? liveOf({ ...x.t, promoted: x.alt }, x.isProp, rec) : null, tone = st ? toneClass(liveTone(st)) : confClass(x.c);
      const chip = st ? `<span class="chip ${tone}" title="${esc(st.txt)}">${st.done ? (st.done === 'won' ? 'won' : 'lost') : `now ~${Math.round(st.p * 100)}%`}</span>` : '';
      return `<div class="row"><span class="rk">${i + 1}</span><div class="pick"><span class="lbl">${label(x)}${flag && flag.hit.includes(i) ? '<span class="leandot" title="Leans on the same outcome as the others marked like this">●</span>' : ''}</span>${chip}<span class="conf ${confClass(x.c)}">${Math.round(x.c)}%</span></div><div class="cbar ${tone}"><i style="width:${Math.max(2, Math.min(100, Math.round(st ? (st.done ? 100 : st.p * 100) : x.c)))}%"></i></div>${x.isProp && hitTxt(x.t, x.alt) ? `<div class="why">${hitTxt(x.t, x.alt)}</div>` : ''}</div>`;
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
    (document.body || document.documentElement).appendChild(host);
  }
  function unmount() { host?.remove(); host = null; }

  // state of the game on screen
  const cur = { key: null, gameId: null, sport: null, watch: null, phase: 'idle', step: '', error: '', data: null, game: null, preds: emptyPreds() };
  diagWhere = () => `${cur.sport || ''} ${cur.data?.label || latestRec(cur.preds)?.label || ''}${cur.game && isLive(cur.game) ? ` (live ${cur.game.awayTeamScore ?? 0}-${cur.game.homeTeamScore ?? 0}, P${cur.game.period ?? '?'} ${cur.game.timeRemainingMinutes ?? ''}:${String(cur.game.timeRemainingSeconds ?? '').padStart(2, '0')})` : ''}`.trim();

  function headHtml() {
    const dotCls = cur.phase === 'busy' ? 'busy' : cur.phase === 'error' ? 'err' : cur.phase === 'done' ? 'done' : 'off';
    let title = 'Real Predictor';
    const p = cur.data?.pred;
    const gd = cur.data?.graded;
    if (cur.phase === 'done' && gd && !gd.void) title = `Went ${gd.shown ? `${gd.shown.wins}-${gd.shown.losses}` : `${gd.wins}-${gd.losses}`} · ${esc(cur.data.label || '')}`;
    else if (cur.phase === 'done' && p?.winner) title = `${esc(p.winner.team)} ${Math.round(p.winner.win_probability)}% · ${esc(p.winner.projected_score)}`;
    else if (cur.phase === 'busy') title = esc(cur.step || 'Working…');
    else if (cur.phase === 'ended') title = 'Game is over — no new prediction';
    else if (cur.phase === 'nokey') title = 'Add your Claude API key';
    else if (cur.phase === 'error') title = 'Prediction failed';
    else if (cur.phase === 'ready') title = 'Prediction ready to run';
    return `<span class="dot ${dotCls}"></span><b>${title}</b><span class="sp"></span><button class="pin ${settings.pinned ? 'on' : ''}" data-act="pin" title="${settings.pinned ? 'Pinned: stays on screen on every Real page. Click to unpin.' : 'Pin: keep this panel on screen on every Real page'}">📌</button><span class="dim small">${view.open ? '▾' : '▸'}</span>`;
  }

  function tileHtml(k, v, c) { return `<div class="tile"><div class="k">${esc(k)}</div><div class="v">${v}</div>${Number.isFinite(+c) && +c > 0 ? `<div class="bar ${confClass(+c)}"><i style="width:${Math.min(100, Math.round(+c))}%"></i></div>` : ''}</div>`; }

  function predHtml() {
    const r = cur.data, p = r.pred || {};
    const TP = sorted(p.team_picks), PP = sorted(p.player_props);
    const nm = namesOf(r), whole = t => !PART_MARKET.test(String(t.market || '').toLowerCase()) && !countsOf(t); // the whole game, in points / goals
    const isSpread = t => whole(t) && /spread|handicap|run ?line|puck ?line/i.test(t.market), isTotal = t => whole(t) && /total|over|under/i.test(t.market) && !/team total/i.test(t.market) && !(teamOf(t, nm) || sideIn(t.market, nm));
    const tile = (k, test) => {
      const t = TP.show.find(test);
      if (t) { const pk = t.promoted ? t.alt_pick : t.pick, c = t.promoted ? t.alt_confidence : t.confidence; return tileHtml(k, `${esc(pk)} <span class="${confClass(c)}">${Math.round(c)}%</span>`, c); }
      return TP.hidden.some(test) ? tileHtml(k, '<span class="dim">coin flip</span>') : '';
    };
    const tiles = [
      tileHtml('Winner', `${esc(p.winner?.team)} <span class="${confClass(p.winner?.win_probability)}">${Math.round(p.winner?.win_probability || 0)}%</span>`, p.winner?.win_probability),
      tile('Spread', isSpread), tile('Total', isTotal),
    ].join('');
    const gr = r.graded && !r.graded.void ? r.graded : null;
    const tabs = [...(gr ? [['results', `Results ${gr.shown ? `${gr.shown.wins}-${gr.shown.losses}` : `${gr.wins}-${gr.losses}`}`]] : []), ['team', 'Team picks'], ['props', `Props (${PP.show.length})`], ['players', 'Projections'], ['polls', 'Polls'], ['why', 'Why']];
    if (gr && !view.userTab) view.tab = 'results';
    if (!gr && view.tab === 'results') view.tab = 'team';
    let body = '';
    if (view.tab === 'results' && gr) {
      const icon = { win: '<span class="res win">✓</span>', loss: '<span class="res loss">✗</span>', push: '<span class="res push">=</span>', void: '<span class="res void">–</span>' };
      const projs = (gr.projections || []).filter(x => Number.isFinite(+x.projected) && Number.isFinite(+x.actual)).sort((a, b) => Math.abs(b.projected - b.actual) - Math.abs(a.projected - a.actual)).slice(0, 16);
      body = `<div class="lead"><b>Went ${gr.shown ? `${gr.shown.wins}-${gr.shown.losses}</b> on picks ${gr.shown.bar}%+ <span class="dim">(${gr.wins}-${gr.losses} counting hidden coin flips and alt lines)</span>` : `${gr.wins}-${gr.losses}</b>`}${gr.final ? ` · final ${esc(gr.final.away)}-${esc(gr.final.home)}` : ''} · ${esc(gr.summary)}</div>`
        + (gr.picks || []).map(x => `<div class="row${x.result === 'win' ? ' s-won' : x.result === 'loss' ? ' s-lost' : ''}"><div class="pick"><span class="lbl">${icon[x.result] || ''}<span class="dim">${esc(x.market)}</span><b>${esc(x.pick)}</b></span><span class="conf dim">${Number.isFinite(+x.confidence) ? Math.round(x.confidence) + '%' : ''}</span></div>${x.actual ? `<div class="why">Actual: ${esc(x.actual)}</div>` : ''}</div>`).join('')
        + ((gr.misses || []).length ? `<div class="sec">Why the misses missed</div>` + gr.misses.map(x => `<div class="row"><div class="pick"><span class="lbl"><b>${esc(x.pick)}</b></span><span class="conf small ${x.flagged === 'yes' ? 'c-mid' : x.flagged === 'partly' ? 'c-lo' : 'loss'}">${x.flagged === 'yes' ? 'flagged in risks' : x.flagged === 'partly' ? 'partly flagged' : 'not flagged'}</span></div><div class="why">Underestimated: ${esc(x.underestimated)}</div></div>`).join('') : '')
        + (projs.length ? `<div class="sec">Projections vs actual <span class="dim" style="text-transform:none;letter-spacing:0;font-weight:450">· biggest misses first</span></div><div class="tbl"><table><thead><tr><th>Player</th><th>Stat</th><th>Proj</th><th>Actual</th><th>Diff</th></tr></thead><tbody>${projs.map(x => `<tr><td>${esc(x.player)}</td><td>${esc(x.stat)}</td><td>${esc(+(+x.projected).toFixed(1))}</td><td>${esc(+(+x.actual).toFixed(1))}</td><td class="${x.projected - x.actual > 0 ? 'under' : 'over'}">${x.projected - x.actual > 0 ? '+' : ''}${(x.projected - x.actual).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>` : '');
    } else
    if (view.tab === 'team') {
      body = `<div class="lead">${esc(p.summary)}</div>` + (p.model_points && p.claude_points ? `<div class="dim small msg">Projected total ${(+p.projected_points.away + +p.projected_points.home).toFixed(1)} — scoring model ${p.model_points.total} (${Math.round(p.model_points.weight * 100)}%), Claude's reading ${(+p.claude_points.away + +p.claude_points.home).toFixed(1)}</div>` : '') + (p.removed ? `<div class="dim msg">${p.removed} pick${p.removed > 1 ? 's' : ''} the score had already decided ${p.removed > 1 ? 'were' : 'was'} left out.</div>` : '') + (p.picksError ? `<div class="err msg">The picks step didn't finish (${esc(p.picksError)}). The reading is saved; press Refresh for picks.</div>` : '') + topHtml(p, r) + (TP.show.length ? TP.show.map(t => teamRow(t)).join('') : '<div class="dim msg">No confident team pick yet — see the watch list below.</div>') + watchHtml(p.team_picks, false, !!r.atHalf) + earlierHtml(r, false);
    } else if (view.tab === 'props') {
      body = (PP.show.length ? PP.show.map(t => propRow(t)).join('') : `<div class="dim msg">${(p.player_props || []).length ? 'No confident prop yet — see the watch list below.' : 'No player props for this game.'}</div>`) + watchHtml(p.player_props, true, !!r.atHalf) + earlierHtml(r, true);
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
      const tableFor = gi => {
        const rows = list.filter(pl => lineOf(pl) === gi), has = new Set(rows.flatMap(pl => Object.keys(full(pl))));
        const cols = (lines[gi] ? lines[gi].filter(c => has.has(c)) : []).concat(labels.filter(c => has.has(c) && !(lines[gi] || []).includes(c)));
        return `<div class="tbl"><table><thead><tr><th>Player</th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${teams.map(t => { const tr = rows.filter(x => x.team === t); return tr.length ? `<tr class="team-h"><td colspan="${cols.length + 1}">${esc(t)}</td></tr>` + tr.map(x => { const st = full(x); return `<tr><td>${esc(x.player)}</td>${cols.map(c => `<td${tip(st[c])}>${esc(cell(st[c]))}</td>`).join('')}</tr>`; }).join('') : ''; }).join('')}</tbody></table></div>`;
      };
      body = list.length ? groups.map(tableFor).join('') + '<div class="dim small">Hover a number for its likely range.</div>' : '<div class="dim msg">No projections returned.</div>';
    } else if (view.tab === 'polls') {
      body = (p.poll_picks || []).map(t => `<div class="row"><div class="pick"><span class="lbl"><span class="dim">${esc(t.poll)}</span><b>${esc(t.pick)}</b></span><span class="conf ${confClass(t.confidence)}">${Math.round(t.confidence)}%</span></div>${t.crowd ? `<div class="why">Crowd: ${esc(t.crowd)}</div>` : ''}</div>`).join('') || '<div class="dim msg">No polls on this game yet.</div>';
    } else {
      body = `<div class="sec">Key factors</div><div class="panel"><ul>${(p.key_factors || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="sec">Risks</div><div class="panel"><ul>${(p.risks || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    }
    const madeLine = `${r.live ? `Made at ${esc(r.live.away)}-${esc(r.live.home)}${r.live.period ? ' ' + esc(r.live.period) : ''} · ` : r.ended ? 'Made before the game · ' : ''}${ago(r.at)} · ${esc(MODELS[r.model]?.label.split(' (')[0] || r.model)} · ${r.cost != null ? '$' + r.cost.toFixed(3) : ''}${r.truncated ? ' · cut short' : ''} · ${r.ver ? 'made by v' + esc(r.ver) : 'made by an older version — press Refresh'}`;
    const have = Object.keys(SLOT_KEYS).filter(sl => cur.preds[sl]).sort((x, y) => (cur.preds[x].at || 0) - (cur.preds[y].at || 0)), mine = Object.keys(SLOT_KEYS).find(sl => cur.preds[sl] === r);
    const HALVES = /^(soccer|nba|wnba|ncaam|ncaaw|nfl|ncaaf)$/.test(r.sport || cur.sport || '');
    const slotName = sl => { const x = cur.preds[sl]; return sl === 'pre' ? (x.live ? 'First look' : 'Pre-game') : sl === 'live' ? 'Live' : sl === 'live2' ? (HALVES ? '2nd half' : 'Late game') : (x.trigger || x.atHalf === false || (+(x.fracRaw ?? x.frac) || 0.5) < 0.38 ? 'Live' : HALVES ? 'Halftime' : 'Midgame'); };
    const switcher = have.length > 1 ? `<span class="sw">${have.map(sl => `<button data-which="${sl}" class="${sl === mine ? 'on' : ''}" title="${esc(cur.preds[sl].live ? `made at ${cur.preds[sl].live.away}-${cur.preds[sl].live.home}${cur.preds[sl].live.period ? ' ' + cur.preds[sl].live.period : ''}` : 'made before the game')}">${slotName(sl)}</button>`).join('')}</span>`
      : r.kind !== 'pre' && r.live ? `<span class="badge">${r.trigger === 'score' ? 'Updated after a score' : r.trigger === 'drift' ? 'Fresh read · picks moved' : r.atHalf && (+(r.fracRaw ?? r.frac) || 0.5) >= 0.38 ? 'Halftime update' : 'Live reading'}</span>` : '';
    const g0 = cur.game, was = r.live || (g0 && isLive(g0) ? { away: 0, home: 0 } : null);
    const moved = g0 && isLive(g0) && was && (+was.away !== +(g0.awayTeamScore || 0) || +was.home !== +(g0.homeTeamScore || 0));
    const slipped = g0 && isLive(g0) ? shownOf(p).map(([t, isProp]) => ({ t, isProp, st: liveOf(t, isProp, r) })).filter(x => x.st && !x.st.done && shownConf(x.t) - x.st.p * 100 >= 20) : [];
    const [awayName, homeName] = [String(r.label || '').split(/ @ | vs /)[0] || 'Away', String(r.label || '').split(/ @ | vs /)[1] || 'Home'], period = g0 ? g0.periodName || (g0.period ? 'P' + g0.period : '') : '';
    const freshTxt = cur.phase === 'busy' ? 'A fresh read is on its way.' : settings.auto && spend() < (+settings.dailyBudget || 0) && ((latestRec(cur.preds)?.autoUpdates || 0) + (latestRec(cur.preds)?.driftUpdates || 0)) < 2 ? 'A fresh read comes on its own if it keeps slipping (at most two a game, 10+ minutes apart).' : 'Press Refresh for a fresh read.';
    const slipList = andMore(slipped.map(x => `<li>${esc(shownText(x.t, x.isProp))} <span>${shownConf(x.t)}% → ~${Math.round(x.st.p * 100)}%</span></li>`), 6).map(x => (x.startsWith('<li') ? x : `<li class="more">${x}</li>`)).join('');
    const liveNow = g0 && isLive(g0) ? `<div class="live" title="${esc(scoreLine(g0))}"><i></i><span class="lv">LIVE</span><span class="sep"> · </span><span class="sc">${esc(awayName)} ${esc(g0.awayTeamScore ?? 0)}-${esc(g0.homeTeamScore ?? 0)} ${esc(homeName)}</span>${period ? `<span class="per"><span class="sep"> · </span>${esc(period)}</span>` : ''}</div>`
      + (moved && FOLLOW_SPORTS.has(cur.sport || r.sport) ? `<div class="warn note">The score has moved since this was made (${+was.away || 0}-${+was.home || 0} then) — the live lines show where each pick stands now.</div>` : '')
      + (slipped.length ? `<div class="warn"><b>Since this reading, ${slipped.length} pick${slipped.length > 1 ? 's have' : ' has'} slipped:</b><ul>${slipList}</ul><span class="after">${freshTxt}</span></div>` : '') : '';
    const working = cur.phase === 'busy' ? `<div class="working"><i></i>${esc(cur.step || 'Working')}… <span class="dim">this reading stays up until the new one is ready</span></div>` : '';
    return `<div class="gamerow"><span class="game">${esc(r.label || '')}${cur.offPage ? ' · last game you opened' : ''}</span><span class="sp"></span>${switcher}</div>${working}${liveNow}<div class="headline">${tiles}</div>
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
        ${L.playbook.length ? `<div style="margin-top:8px"><div class="sec" style="margin:0 0 2px">Playbook</div><ul>${L.playbook.map(x => `<li class="small">${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }).filter(Boolean);
    return `<div class="sec">Track record</div><div class="small dim" style="margin:0 0 10px">Every finished game gets graded against what was predicted. The record, the confidence check, projection bias and the playbook go into every new prediction for that sport — and the script itself corrects confidences and tunes the safer lines from it.</div>
      ${blocks.join('') || '<div class="msg dim">Nothing graded yet — it starts once games you got predictions for are over.</div>'}
      <div class="foot"><span class="sp"></span><button class="btn primary" data-act="closeRecord">Done</button></div>`;
  }

  function diagHtml() {
    const items = Object.values(diag.items).sort((a, b) => diagNew(b) - diagNew(a) || b.n - a.n || b.last - a.last), fresh = items.filter(diagNew);
    const copied = view.diagCopied && Date.now() - view.diagCopied < 4000;
    return `<div class="row"><div class="pick"><b>Problem report</b><span class="dim">${fresh.length} new · ${items.length - fresh.length} sent · since ${esc(new Date(diag.since).toLocaleDateString())}</span></div>
      <div class="why">Everything that looked wrong while you used the panel is collected here on its own — errors, failed reads, picks the live tracker couldn't read, picks that disagree with their own reading, odd text on screen. Copy it and paste it to Claude to fix the whole batch at once. It never includes your API key.</div></div>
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
    else if (cur.phase === 'busy') ui.body.innerHTML = `<div class="wait"><i></i><div><div>${esc(cur.step)}…</div><div class="small dim">Reading Real's data, then asking Claude. Usually 20–60 seconds.</div></div></div>`;
    else if (cur.phase === 'error') ui.body.innerHTML = `<div class="msg err">${esc(cur.error)}</div><div class="foot"><span class="sp"></span><button class="btn primary" data-act="refresh">Try again</button><button class="btn" data-act="settings">⚙</button></div>`;
    else if (cur.phase === 'ended' && !cur.data) ui.body.innerHTML = `<div class="msg dim">This game has finished, so there's nothing to predict.</div>`;
    else if (cur.phase === 'ready') ui.body.innerHTML = `<div class="msg dim">${esc(cur.step || 'Ready.')}</div><div class="foot"><span class="dim small">Spent today $${spend().toFixed(2)} of $${(+settings.dailyBudget || 0).toFixed(2)}</span><span class="sp"></span><button class="btn primary" data-act="refresh">Predict</button><button class="btn" data-act="settings">⚙</button></div>`;
    else if (cur.data) ui.body.innerHTML = predHtml();
    else ui.body.innerHTML = '<div class="msg dim">Waiting for the game…</div>';
    ui.body.scrollTop = scroll;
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
    else if (a === 'closeRecord') { view.record = false; render(); }
    else if (a === 'diag') { view.diag = true; render(); }
    else if (a === 'closeDiag') { view.diag = false; render(); }
    else if (a === 'diagClear') { diag.items = {}; diag.since = Date.now(); diagOnce.clear(); gs('diag', diag); render(); }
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
          if (flowGet(sport, x.id)) continue;
          const m = await realGetRaw(`/games/${x.id}/sport/${sport}/momentum`);
          if (!m?.game) continue;
          let v = flowSummary(m);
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
    const had = showSaved();
    if (had && !force) { cur.phase = 'done'; render(); }
    try {
      if (!had || force) { cur.phase = 'busy'; cur.step = 'Checking the game'; render(); }
      const light = await realGetRaw(`/games/${target.id}/sport/${target.sport}/light`);
      if (my !== runToken) return;
      const game = light?.game;
      if (!game) throw new Error("Couldn't read this game from Real.");
      cur.game = game; cur.gameAt = Date.now();
      if (isEnded(game)) {
        // Never predict a game that's over. Keep showing what was predicted before/during it.
        for (const [sl, v] of Object.entries(cur.preds)) if (v && !v.ended) { v.ended = true; gs(ck + SLOT_KEYS[sl], v); }
        if (showSaved()) cur.phase = 'done'; else cur.phase = 'ended';
        render();
        if (settings.learn && settings.apiKey) (async () => { // grade it now rather than waiting for the background round
          for (const [sl, v] of Object.entries(cur.preds)) {
            if (v && !v.graded && (await gradeOne(ck + SLOT_KEYS[sl], v).catch(() => false)) && cur.key === myKey) { cur.preds = loadPreds(ck); showSaved(); render(); }
          }
        })();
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
      const readAt = Date.now();
      const data = await collect(target.id, target.sport, s => { if (my === runToken) { cur.step = tag + s; render(); } });
      if (my !== runToken) return;
      if (data.ended) { cur.phase = showSaved() ? 'done' : 'ended'; render(); return; }
      cur.step = tag + 'Claude is reading the game (no odds)'; render();
      const briefing = brief(data);
      const now = data.game || game;
      const liveNow = isLive(now) ? `${data.label || 'score'} ${now.awayTeamScore ?? 0}-${now.homeTeamScore ?? 0} (away-home), ${now.periodName || 'period ' + (now.period || '?')}` : false;
      const T = minConf(), prePred = kind === 'half' ? (cur.preds.pre || cur.preds.live)?.pred : null;
      const lastRec = opts.reason === 'drift' || opts.reason === 'score' ? latestRec(cur.preds) : null;
      const moved = lastRec ? shownOf(lastRec.pred).map(([t, isProp]) => { const st = trackPick(t, isProp, lastRec, now, data.stats?.playerBoxScores); return st ? `${shownText(t, isProp)} — ${shownConf(t)}% when made → ~${Math.round(st.p * 100)}% now (${st.txt})${st.done ? ` [${st.done}]` : ''}` : null; }).filter(Boolean) : [];
      const recheck = moved.length ? moved.slice(0, 30) : prePred ? [...(prePred.team_picks || []).filter(t => +t.confidence < T).map(t => `${t.market}: ${t.pick} (${Math.round(t.confidence)}% pre-game)`),
        ...(prePred.player_props || []).filter(t => +t.confidence < T).map(t => `${t.player} ${t.market} ${t.pick === 'over' ? 'Over' : 'Under'} ${t.line} (${Math.round(t.confidence)}% pre-game)`)].slice(0, 30) : [];
      const res = await askClaude(briefing, linesBrief(data), logsTable(data), liveNow, target.sport, st => { if (my === runToken) { cur.step = tag + st; render(); } }, recheck, data.model || null);
      const frac = fracLeft(now, target.sport, liveNow ? data.flow?.now : null), sport = target.sport, sameGame = cur.key === myKey, names = data.names || null;
      // What this read saw of the live game goes to the panel and the tracker (unless the minute-by-minute check has read something newer meanwhile).
      if (sameGame && liveNow) {
        if (!(cur.gameAt > readAt)) { cur.game = now; cur.gameAt = readAt; }
        if (!(cur.boxAt > readAt)) { cur.liveBox = data.stats?.playerBoxScores || cur.liveBox; cur.livePeriods = data.stats?.gameBoxScore?.periods || cur.livePeriods; cur.liveTeamBox = data.stats?.gameBoxScore?.teamBoxScores || cur.liveTeamBox; cur.liveInjuries = data.stats?.stats?.injuries || cur.liveInjuries; }
      }
      tidyProps(res.pred);
      realStatNames(res.pred, data, sport);
      if (liveNow) for (const t of res.pred.player_props || []) { const v = propValue(findBox(data.stats?.playerBoxScores, t.player), t.market); if (v != null) t.at0 = v; } // where each prop stood when made
      if (liveNow) for (const t of res.pred.team_picks || []) { // …and each corners / cards / shots pick
        const al = countsOf(t); if (!al) continue;
        const tm = teamOf(t, names), sd2 = tm !== undefined ? tm : sideIn(t.market, names), v = teamStatValue(data.stats?.gameBoxScore?.teamBoxScores, sd2 ? (sd2 === 'a' ? now.awayTeamId : now.homeTeamId) : null, al);
        if (v != null) t.at0 = v;
      }
      // 1) a confidence far above what its own projection supports comes down (Claude's own number is kept as against_own)
      checkProps(res.pred);
      checkTeamStats(res.pred, T);
      // 2) the track record corrects what's left — but never lifts a pick past what its own projection supports
      const prevLast = latestRec(cur.preds), prevIn = latestIn(cur.preds) || (cur.preds.pre?.live ? cur.preds.pre : null);
      const liveG = isLive(now), fracRaw = liveG ? +fracLeftRaw(now, sport).toFixed(4) : 1;
      const halfScore = (() => { // the score at halftime, for tracking second-half picks made later in the game
        const per = (data.stats?.gameBoxScore?.periods || []).filter(q => q.awayTeamScore != null && q.homeTeamScore != null), hp = (REG_PERIODS[sport] || 0) / 2;
        if (Number.isInteger(hp) && hp >= 1 && +now.period > hp && per.length >= hp) return [per.slice(0, hp).reduce((x, q) => x + (+q.awayTeamScore || 0), 0), per.slice(0, hp).reduce((x, q) => x + (+q.homeTeamScore || 0), 0)];
        if (atHalf && Math.abs(frac - 0.5) < 0.08 && liveG) return [+now.awayTeamScore || 0, +now.homeTeamScore || 0];
        return prevIn && sameGame ? gameHalfScore() : null;
      })();
      const liveAt = liveG ? { away: now.awayTeamScore, home: now.homeTeamScore, period: now.periodName || (now.period ? 'P' + now.period : '') } : null;
      const recNow = { sport, pred: res.pred, frac: +frac.toFixed(3), fracRaw, names, live: liveAt, atHalf, halfScore };
      const gameNow = liveG ? now : { ...now, status: 'inprogress', isClosed: false, gameEndDateTime: null, closedAt: null, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1 }; // kick-off: the whole game still to play
      const support = (t, isProp, alt) => (isProp || sameGame || !liveG ? supportOf(t, isProp, alt, recNow, gameNow, data.stats?.playerBoxScores) : null);
      calibrate(res.pred, sport, undefined, support);
      if (!liveG || fracRaw > 0.1) for (const t of [...(res.pred.team_picks || []), ...(res.pred.player_props || [])]) for (const [k, rk] of [['confidence', 'raw_confidence'], ['alt_confidence', 'raw_alt_confidence']]) if (+t[k] > 95) { if (t[rk] == null) t[rk] = +t[k]; t[k] = 95; }
      fillAlts(res.pred, sport, data.label, T, frac);
      calibrateScriptAlts(res.pred, sport, undefined, support);
      ownHitRates(res.pred, data); // how often each prop pick itself won lately, counted from Real's game logs
      if (liveNow) dropSettled(res.pred, now, names);
      // Paid for, so always keep it — even if you've moved on to another page in the meantime.
      addSpend(res.cost);
      const out = { at: Date.now(), ver: VER, start: game.dateTime, kind, pred: res.pred, atHalf, frac: +frac.toFixed(3), fracRaw, bar: T, trigger: opts.reason || null, from: opts.from || null,
        autoUpdates: kind !== 'pre' ? (prevLast?.autoUpdates || 0) + (opts.reason === 'score' ? 1 : 0) : 0, driftUpdates: kind !== 'pre' ? (prevLast?.driftUpdates || 0) + (opts.reason === 'drift' ? 1 : 0) : 0, names, halfScore,
        earlier: kind !== 'pre' && prevIn ? [snapEarlier(prevIn), ...(prevIn.earlier || [])].filter(Boolean).slice(0, 3) : [], usedRecord: getLearn(sport).games, cost: res.cost, model: res.model, truncated: res.truncated, lines: { spread: game.pointSpread, total: game.overUnder },
        briefChars: briefing.length, label: data.label, sport, live: liveAt };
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
        if (!showSaved()) { cur.phase = 'busy'; cur.step = 'Waiting for Real to finish signing in on this page — carries on by itself'; } else cur.phase = 'done';
        render();
        const back = await headersBack(4 * 60000);
        if (my !== runToken || cur.key !== myKey) return;
        if (back) { run(force, { ...opts, waitedHeaders: true }); return; }
        note('Real didn\'t sign this page in', `${target.sport}: waited 4 minutes for Real's app to renew its sign-in (the tab may have been asleep in the background)`);
      } else if (m !== 'cancelled' && m !== 'no-headers') note('Prediction failed', errLine(err));
      if (showSaved()) { cur.phase = 'done'; render(); return; }
      cur.phase = 'error';
      cur.error = m === 'no-headers' ? "Real hasn't signed this page in for a while — reload the page, or press Try again."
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
          if (!lm) {
            if (PART_GAME.test(`${t.market} ${shown}`)) noteOnce('Live tracker skips part-game markets', `${sport}: "${t.market}"`);
            else if (isProp) { const b = findBox(box, t.player); noteOnce('Prop the live tracker can\'t read', `${sport}: "${t.market}" / "${shown}"`, b ? 'box labels ' + Object.keys(statMap(b.statValues)).join(',') : `player "${t.player}" not found in the live box`); }
            else noteOnce('Pick the live tracker can\'t read', `${sport}: "${t.market}" / "${shown}"`, `teams ${JSON.stringify(rec.names || rec.label)}`);
          }
        }
        const over = /\bover\b/i.test(shown) || (isProp && !/under/i.test(shown) && t.pick !== 'under'), under = /\bunder\b/i.test(shown) || (isProp && t.pick === 'under' && !/over/i.test(shown)), L = isProp ? lineIn(shown) : numIn(shown);
        // a pick that disagrees with its own reading
        if (!isProp && Number.isFinite(T) && Number.isFinite(L) && (over || under) && /total/i.test(t.market || '') && !countsOf(t) && !teamStatAlts(t.market || '') && !(t.team && !/^(game|both|match|total|all|none|-)$/i.test(String(t.team))) && !/half|quarter|period|team|1st|2nd|3rd|4th/i.test(t.market || '') && !(rec.names && Object.values(rec.names).flat().some(n => n && lettersOnly(t.market).includes(lettersOnly(n)))))
          if (over ? T < L - 1 : T > L + 1) note('Pick against its own reading', `${sport}: ${txt} (${c}%) but the reading projects a ${T.toFixed(1)} total`);
        if (isProp && !t.against_own && !t.alt_against_own && againstProj(t, shown, over) && (propChance(t, shown, over) ?? 0) * 100 < c - 15) note('Pick against its own reading', `${sport}: ${txt} (${c}%) but projects ${t.projection}`);
        // a "safer" line that isn't safer
        if (t.promoted && (over || under)) { const main = numIn(isProp ? t.line : t.pick); if (Number.isFinite(main) && Number.isFinite(L) && (over ? L > main : L < main)) note('Safer line isn\'t safer', `${sport}: main ${isProp ? t.line : t.pick} → shown ${shown}`); }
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
  function snapEarlier(r) {
    const sh = shownOf(r?.pred);
    if (!sh.length) return null;
    return { halfScore: halfOf(r) || gameHalfScore(), fracRaw: r.fracRaw, what: r.trigger === 'score' ? `after the score went to ${r.live ? `${r.live.away}-${r.live.home}` : '…'}` : r.trigger === 'drift' ? 'in-game update' : r.atHalf ? 'halftime' : r.kind === 'pre' ? 'first look' : 'live', at: r.at, live: r.live, frac: r.frac, atHalf: r.atHalf, sport: r.sport, label: r.label, names: r.names,
      pred: { projected_points: r.pred?.projected_points, team_picks: sh.filter(x => !x[1]).map(x => x[0]), player_props: sh.filter(x => x[1]).map(x => x[0]) } };
  }
  let clockSeen = null;
  // While a game you're looking at (or have pinned) is live: check the score (one small request) — every minute for low-scoring
  // sports once a prediction is up, every 2 minutes otherwise — keep the panel's live score current, make the halftime update once
  // the game passes halfway, and in soccer/hockey/baseball remake the in-game prediction when the score changes (up to 3 times a game).
  let lastLiveCheck = 0, lastAutoRun = 0, signedOutAt = 0, liveChecking = false;
  async function liveCheck() {
    if (liveChecking) return;
    liveChecking = true;
    try {
      if (!cur.watch || document.hidden) return;
      // While a fresh read is being made the reading on screen stays up, and its score and live lines keep updating; nothing new is started.
      const busy = cur.phase === 'busy';
      if (busy && !(cur.data && cur.game && isLive(cur.game))) return;
      const closely = Object.values(cur.preds).some(Boolean); // once there's a prediction, check every minute so the live tracker stays current
      if (!closely && Date.now() - lastLiveCheck < 115000) return;
      const g = cur.game;
      if (g && isEnded(g)) return;
      if (g && !isLive(g) && new Date(g.dateTime) - Date.now() > 60000) return; // hasn't started
      lastLiveCheck = Date.now();
      if (!appHeaders) { // Real's sign-in lapsed: skip this round (the live lines stay as they were) and nudge the app to renew it
        nudgeApp();
        signedOutAt ||= Date.now();
        if (Date.now() - signedOutAt > 5 * 60000) noteOnce('Real stayed signed out', `${cur.watch.sport}: no sign-in from Real for 5+ minutes on this page — the live lines paused`);
        return;
      }
      signedOutAt = 0;
      const watch = cur.watch, askedAt = Date.now();
      const light = await realGetRaw(`/games/${watch.id}/sport/${watch.sport}/light`);
      const game = light?.game;
      if (!game || !cur.watch || cur.watch.id !== watch.id || game.id !== cur.watch.id) return;
      const was = cur.game;
      cur.game = game; cur.gameAt = askedAt;
      if (was && isLive(game) && (+was.awayTeamScore || 0) + (+was.homeTeamScore || 0) !== (+game.awayTeamScore || 0) + (+game.homeTeamScore || 0)) render(); // a score: show it at once, before the box score is read
      if (isEnded(game)) { if (!busy) run(false); return; }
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
      if (rec && isLive(game) && (anyProps || anyPart)) {
        const boxAt = Date.now(), st = await realGetRaw(`/games/${watch.id}/sport/${watch.sport}/stats`).catch(() => null);
        if (!cur.watch || cur.watch.id !== watch.id) return;
        if (st) cur.boxAt = boxAt;
        if (st?.playerBoxScores) cur.liveBox = st.playerBoxScores; if (st?.gameBoxScore?.periods) cur.livePeriods = st.gameBoxScore.periods; if (st?.gameBoxScore?.teamBoxScores) cur.liveTeamBox = st.gameBoxScore.teamBoxScores; if (st?.stats) cur.liveInjuries = st.stats.injuries || [];
      }
      if (busy || cur.phase === 'busy') { if (cur.phase === 'busy') render(); return; } // a read is under way (or one started while this was checking)
      const auto = o => { if (Date.now() - lastAutoRun < 180000) { render(); return; } lastAutoRun = Date.now(); run(false, o); }; // never more than one automatic update every 3 minutes
      if (pastHalfway(game) && !realHalf(half)) { auto({ kind: 'half', rerun: !!half }); return; }
      const base = rec;
      if (base && isLive(game)) for (const [t, isProp] of shownOf(base.pred)) { try { if (!trackPick(t, isProp, base, game, cur.liveBox) && !PART_GAME.test(`${t.market} ${t.pick}`) && !(isProp && !cur.liveBox)) noteOnce(isProp ? 'Prop the live tracker can\'t read' : 'Pick the live tracker can\'t read', `${cur.watch.sport}: "${t.market}" / "${isProp ? (t.promoted ? t.alt_line : `${t.pick === 'over' ? 'Over' : 'Under'} ${t.line}`) : t.promoted ? t.alt_pick : t.pick}"`, isProp ? (() => { const bx = findBox(cur.liveBox, t.player); return bx ? 'box labels ' + Object.keys(statMap(bx.statValues)).join(',') : `player "${t.player}" not found in the live box`; })() : `teams ${JSON.stringify(namesOf(base))}`); } catch (e) { noteOnce('Live tracker crashed', errLine(e)); } }
      // Beyond the pre-game reading and the halftime second look, a fresh read comes only when the live tracker shows the game
      // has really moved a shown pick (20+ points — a goal, a run, a scoreless stretch, a player stuck on a number). A score on
      // its own doesn't trigger one: the live lines already show where each pick stands. At most two a game, 10+ minutes apart.
      const extra = (base?.autoUpdates || 0) + (base?.driftUpdates || 0);
      if (base && isLive(game) && settings.auto && extra < 2 && Date.now() - (base.at || 0) >= 10 * 60000 && (+(base.fracRaw ?? base.frac) || 1) - fracLeftRaw(game, cur.watch.sport) >= 0.08) {
        const mv = shownOf(base.pred).map(([t, isProp]) => ({ t, isProp, st: trackPick(t, isProp, base, game, cur.liveBox) })).filter(x => x.st && !x.st.done && Math.abs(x.st.p * 100 - shownConf(x.t)) >= 20);
        if (mv.length) {
          const was0 = base.live || { away: 0, home: 0 }, scored = +was0.away !== +(game.awayTeamScore || 0) || +was0.home !== +(game.homeTeamScore || 0);
          auto(scored ? { kind: 'half', rerun: true, reason: 'score', from: `${+was0.away || 0}-${+was0.home || 0}` } : { kind: 'half', rerun: true, reason: 'drift', from: mv.slice(0, 2).map(x => `${shownText(x.t, x.isProp)} ${shownConf(x.t)}% → ~${Math.round(x.st.p * 100)}%`).join(', ') });
          return;
        }
      }
      render();
    } catch (e) { if (String(e?.message || e) !== 'no-headers') note('Live check crashed', errLine(e)); }
    finally { liveChecking = false; }
  }
  setInterval(() => { liveCheck(); }, 60000);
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
    cur.key = `${hit.sport}:${hit.id}`; cur.gameId = hit.id; cur.sport = hit.sport; cur.path = path; cur.offPage = false;
    cur.watch = { id: hit.id, sport: hit.sport }; cur.game = null; cur.preds = emptyPreds(); cur.liveBox = cur.livePeriods = cur.liveTeamBox = cur.liveInjuries = null;
    cur.data = null; cur.phase = 'idle'; view.settings = false; view.record = false; view.diag = false; view.which = null; view.userTab = false; view.tab = 'team';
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
    if (cur.offPage && host && document.documentElement.contains(host)) return; // already showing — nothing changed
    cur.gameId = null; // a prediction already running carries on and shows up here when it's done
    cur.offPage = true; cur.path = null;
    if (!cur.data && cur.phase !== 'busy') return unmount();
    if (!host || !document.documentElement.contains(host)) mount();
    render();
  }

  let lastPath = '', leftKey = null;
  /** Which game a game page is. Real's app loads the page's own feed as it opens; but a game you just left (or one in another pane)
   *  can refresh its feed right after, and a game Real already has cached may not ask for its feed at all. So: the first feed the
   *  page asks for while it opens wins, except the game you just came from; then the game this address was last seen with;
   *  then a slower first load; and only if nothing else shows up for a few seconds, the same game as before. */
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
    if (path !== lastPath) { lastPath = path; pathAt = Date.now(); leftKey = cur.key; }
    const shortCode = /^\/[A-Za-z0-9]{8,16}$/.test(path);
    let hit = null;
    if (shortCode) hit = gameForPath(path);
    if (hit) {
      if (cur.key === `${hit.sport}:${hit.id}` && cur.gameId && host && document.documentElement.contains(host)) return;
      activate(hit, path);
      return;
    }
    if (shortCode && cur.path === path && Date.now() - pathAt < 5000) return; // page still loading
    if (settings.pinned) { showPinned(); return; }
    if (cur.gameId) { cur.gameId = null; cur.path = null; runToken++; }
    cur.watch = null; cur.key = null; // unpinned and off the game: stop watching it
    unmount();
  }, 400);
})();
