// Multi-game tester: runs the real userscript on several live Real games at once, in one signed-in headless Chrome, on the
// cheapest Claude model, to FIND PROBLEMS (crashes, odd numbers, stuck panels, failed reads, failed Claude calls) — not to judge picks.
//
//   node tools/multigame/run.js once      one test session now (scouts Real's slates, opens up to MAX_GAMES games, watches, reports)
//   node tools/multigame/run.js serve     always on: sessions on a schedule, a key-protected page with the reports, and a sign-in view
//
// Everything the script itself would do still holds: GET-only to Real (anything else to realapp.com is blocked here and counted), the
// API key only ever goes to Anthropic. The page never holds the key: it sees a placeholder, and this process swaps the real key in on
// the way to api.anthropic.com. Real's sign-in headers are never read, logged or stored by the tester.
//
// Settings (environment):
//   ANTHROPIC_API_KEY  your key (required unless MOCK)         TESTER_MODEL  default claude-haiku-5-5 (forced on every call)
//   MAX_GAMES          tabs at once (default 6)                RUN_MINUTES   how long a session watches (default 180)
//   BUDGET_USD         hard cap per session (default 4)        MIN_GAMES     skip a session with fewer live / soon games (default 2)
//   START_WINDOW_MIN   a scheduled game counts as "soon" when it starts within this many minutes (default 60)
//   SPORTS             comma list (default every sport Real has)
//   DATA_DIR           profile, store and reports (default ./multigame-data; on Railway mount a volume at /data)
//   SCRIPT_URL         test this copy of the script (default: the repository's own real-predictor.user.js)
//   SCRIPT_SOURCE=newest  each run takes the highest @version among main and Realora's own open PR branches (the Dockerfile's default)
//   TESTER_KEY         serve mode: the password for its pages (nothing is served without it)
//   RUN_TIMES          serve mode, Chicago time: "* 18:45, Sat 12:00, Sun 12:00" (default)
//   PORT               serve mode (default 8080)
'use strict';
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');

const ENV = process.env;
const CFG = {
  model: ENV.TESTER_MODEL || 'claude-haiku-5-5',
  maxGames: +(ENV.MAX_GAMES || 6),
  runMinutes: +(ENV.RUN_MINUTES || 180),
  budget: +(ENV.BUDGET_USD || 4),
  minGames: +(ENV.MIN_GAMES || 2),
  startWindow: +(ENV.START_WINDOW_MIN || 60),
  sports: (ENV.SPORTS || 'nba,nhl,ncaam,ncaaw,nfl,ncaaf,soccer,mlb,ncaabb,wnba,tennis').split(',').map(s => s.trim()).filter(Boolean),
  dataDir: path.resolve(ENV.DATA_DIR || 'multigame-data'),
  tz: 'America/Chicago',
  snapSeconds: +(ENV.SNAP_SECONDS || 90),
};
// what a model costs per million tokens (prompt past 100k tokens billed at the higher rate), for the tester's own hard budget
const PRICES = { 'claude-haiku-5-5': { inUsd: 0.10, outUsd: 0.50, bigAt: 100000, bigIn: 0.50, bigOut: 2.50 }, 'claude-sonnet-5-5': { inUsd: 2, outUsd: 10 }, 'claude-opus-5-5': { inUsd: 4, outUsd: 20 } };
const KEY_PLACEHOLDER = 'sk-ant-held-by-the-tester';
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mkdirp = d => fs.mkdirSync(d, { recursive: true });
const chicago = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: CFG.tz, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).map(x => [x.type, x.value]));
  return { day: p.weekday, date: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour === '24' ? '00' : p.hour}:${p.minute}`, mins: (+p.hour % 24) * 60 + +p.minute }; };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

/* ------------------------------------------------------------------ */
/*  The script under test                                               */
/* ------------------------------------------------------------------ */
const REPO = ENV.SCRIPT_REPO || 'Dannymjs-design/Realora';
const verKey = v => String(v).split(/[.-]/).map(n => +n || 0);
const newer = (a, b) => { const x = verKey(a), y = verKey(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
// SCRIPT_SOURCE=newest: at the start of each run, the highest @version among main and the repository's own open PR branches
// (never a fork's, so only the repository owner's code runs); if GitHub's API is out of reach, every branch head instead. Main wins a tie.
async function newestScript() {
  const gh = u => fetch(u, { headers: { 'user-agent': 'realora-multigame-tester', accept: 'application/vnd.github+json' }, cache: 'no-store' });
  const cands = [{ label: 'main', ref: 'main' }];
  let listed = false;
  try {
    const r = await gh(`https://api.github.com/repos/${REPO}/pulls?state=open&per_page=50`);
    if (r.ok) {
      listed = true;
      for (const p of await r.json()) if (p.head && p.head.repo && p.head.repo.full_name.toLowerCase() === REPO.toLowerCase()) cands.push({ label: `PR #${p.number} (${p.head.ref} @ ${p.head.sha.slice(0, 7)})`, ref: p.head.sha });
    } else log(`newest script: GitHub's PR list answered ${r.status} (its unauthenticated limit is per IP); using the branch list instead`);
  } catch (e) { log('newest script: ' + e.message + '; using the branch list instead'); }
  if (!listed) {
    // git's own ref list (not the rate-limited API): every branch head in the repository, so its open PR branches too
    try {
      const r = await fetch(`https://github.com/${REPO}.git/info/refs?service=git-upload-pack`, { headers: { 'user-agent': 'git/2.40 realora-multigame-tester' }, cache: 'no-store' });
      if (r.ok) { for (const m of (await r.text()).matchAll(/([0-9a-f]{40}) refs\/heads\/([^\s\0]+)/g)) if (m[2] !== 'main') cands.push({ label: `branch ${m[2]} @ ${m[1].slice(0, 7)}`, ref: m[1] }); }
      else log(`newest script: the branch list answered ${r.status}; main only`);
    } catch (e) { log('newest script: ' + e.message + '; main only'); }
  }
  let best = null;
  for (const c of cands) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${c.ref}/real-predictor.user.js`, { cache: 'no-store' });
      if (!r.ok) continue; const src = await r.text(); const v = (/@version\s+(\S+)/.exec(src) || [])[1]; if (!v) continue;
      if (!best || newer(v, best.version)) best = { ...c, version: v, src };
    } catch {}
  }
  if (best) log(`newest script: v${best.version} from ${best.label} (of ${cands.length} looked at)`);
  return best;
}
async function loadScript() {
  let src, from = 'the local file';
  const best = ENV.SCRIPT_SOURCE === 'newest' && await newestScript();
  if (best) { src = best.src; from = best.label; }
  else if (ENV.SCRIPT_URL) { const r = await fetch(ENV.SCRIPT_URL, { cache: 'no-store' }); if (!r.ok) throw new Error(`SCRIPT_URL answered ${r.status}`); src = await r.text(); }
  else src = fs.readFileSync(path.join(__dirname, '..', '..', 'real-predictor.user.js'), 'utf8');
  if (!best && ENV.SCRIPT_URL) from = ENV.SCRIPT_URL;
  const version = (/@version\s+(\S+)/.exec(src) || [])[1] || '?';
  // the panel's shadow root opened so the tester can read it (the one change to the script), and a name for its stack traces
  const body = src.replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })") + '\n//# sourceURL=real-predictor.user.js';
  return { version, from, body, opened: body.includes("attachShadow({ mode: 'open' })") };
}

/* ------------------------------------------------------------------ */
/*  Tampermonkey's storage, shared by every tab (as it is in Tampermonkey) */
/* ------------------------------------------------------------------ */
function makeStore(file) {
  let data = {};
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* a fresh store */ }
  const pages = new Set();
  let dirty = false;
  const save = () => { if (!dirty) return; dirty = false; const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data)); fs.renameSync(tmp, file); };
  const push = (from, k, v) => { for (const p of pages) if (p !== from && !p.isClosed()) p.evaluate((k, v) => window.__gmPush && window.__gmPush(k, v), k, v === undefined ? null : v).catch(() => {}); };
  return {
    data, pages, save,
    set(from, k, v) { data[k] = v; dirty = true; push(from, k, v); },
    del(from, k) { delete data[k]; dirty = true; push(from, k, undefined); },
    seed(settings) { data.settings = Object.assign({}, data.settings || {}, settings); dirty = true; },
  };
}

// The stand-ins a page gets in place of Tampermonkey's (its storage mirrors the shared store; requests go out through this process).
const shimFor = (seed, version) => `(() => {
  const S = ${JSON.stringify(seed)}; const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  window.__gmPush = (k, v) => { if (v === null) delete S[k]; else S[k] = v; };
  window.GM_getValue = k => copy(S[k]);
  window.GM_setValue = (k, v) => { S[k] = copy(v); window.__gmSet(k, JSON.stringify(v === undefined ? null : v)); };
  window.GM_deleteValue = k => { delete S[k]; window.__gmDel(k); };
  window.GM_listValues = () => Object.keys(S);
  window.GM_setClipboard = () => {};
  window.GM_info = { script: { version: ${JSON.stringify(version)} } };
  window.unsafeWindow = window;
  window.GM_xmlhttpRequest = o => {
    window.__gmXhr({ method: o.method || 'GET', url: o.url, headers: o.headers || {}, data: o.data || '', timeout: o.timeout || 0 }).then(r => {
      if (r.kind === 'load') o.onload && o.onload({ status: r.status, responseText: r.text });
      else if (r.kind === 'timeout') o.ontimeout && o.ontimeout({});
      else o.onerror && o.onerror({ status: 0, error: r.error });
    }, e => o.onerror && o.onerror({ status: 0, error: String(e) }));
  };
})();`;

/* ------------------------------------------------------------------ */
/*  Finding games: Real's own sport pages, read like a visitor would     */
/* ------------------------------------------------------------------ */
const LIVE_RE = /\bQ[1-4]\b|\b[1-4](st|nd|rd|th)\b|\bP[1-3]\b|\bH[12]\b|\bOT\b|Top \d|Bot \d|Mid \d|End \d|\bEnd\b|Half|HT\b|\d{1,3}'|Set \d|\b\d{1,2}\s*:\s*\d{2}\s*(?:-|–)|\b\d{1,2} : \d{2} (?:[1-4](?:st|nd|rd|th)|OT)\b/;
// Real spaces its clock and tip-off times out as "4 : 00 AM".
const TIME_RE = /\b(\d{1,2})\s*:\s*(\d{2})\s*(AM|PM)\b/i;
// Play and highlight cards are links too ("97-99 Q4 2:08 Blocked…"); they are not games.
const PLAY_RE = /^\d+-\d+ [QPH]\d\b|^\d+-\d+ (?:Top|Bot|Mid|End) \d/;
const FINAL_RE = /\bFinal\b|\bFT\b|\bF\/\d|\bPostponed\b|\bCanceled\b|\bCancelled\b/i;
const gameLike = t => !PLAY_RE.test(t) && /\d\s*:\s*\d\d\s*(AM|PM)|\b[1-4](st|nd|rd|th)\b|Final|\bFT\b|\d+'|\bQ\d|\bP\d|\bH\d|Top|Bot|\bEnd\b|Half|Set \d|\bF\/|pt\b/.test(t) && !/ · \d+[mhd]\b/.test(t) && t.length > 12;
function classify(text, now = chicago()) {
  if (FINAL_RE.test(text)) return { state: 'final' };
  const m = TIME_RE.exec(text);
  if (m && !/\bTomorrow\b|\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|\d{1,2}\/\d{1,2}/.test(text)) {
    let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; const start = h * 60 + +m[2];
    return { state: 'scheduled', inMin: start - now.mins };
  }
  if (m) return { state: 'later' };
  return LIVE_RE.test(text) ? { state: 'live' } : { state: 'unknown' };
}
async function scout(page, sports) {
  const found = [];
  for (const sport of sports) {
    try {
      await page.goto(`https://www.realapp.com/${sport}`, { waitUntil: 'networkidle2', timeout: 45000 });
      await sleep(2500);
      const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({ h: a.href, t: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 120) }))
        .filter(a => /^https:\/\/www\.realapp\.com\/[A-Za-z0-9]{10,12}$/.test(a.h)));
      const seen = new Set();
      for (const a of links) if (gameLike(a.t) && !seen.has(a.h)) { seen.add(a.h); found.push({ sport, url: a.h, text: a.t, ...classify(a.t) }); }
      log(`scout ${sport}: ${seen.size} games on its page`);
    } catch (e) { log(`scout ${sport}: ${e.message}`); }
    await sleep(1500);
  }
  return found;
}
/** Live games first, one sport at a time round the list (so different sports run side by side), then the games starting soonest. */
function pickGames(found, n) {
  const live = found.filter(g => g.state === 'live'), soon = found.filter(g => g.state === 'scheduled' && g.inMin >= -15 && g.inMin <= CFG.startWindow).sort((a, b) => a.inMin - b.inMin);
  const out = [], bySport = {};
  for (const g of live) (bySport[g.sport] ||= []).push(g);
  while (out.length < n && Object.values(bySport).some(l => l.length)) for (const s of Object.keys(bySport)) { const g = bySport[s].shift(); if (g && out.length < n) out.push(g); }
  for (const g of soon) if (out.length < n && !out.some(x => x.url === g.url)) out.push(g);
  return out;
}

/* ------------------------------------------------------------------ */
/*  Looking at a panel                                                   */
/* ------------------------------------------------------------------ */
const ODD = [
  [/\bNaN\b/, 'NaN on the panel'], [/\bundefined\b/, '"undefined" on the panel'], [/\[object Object\]/, '[object Object] on the panel'],
  [/-?Infinity\b/, 'Infinity on the panel'], [/(^|[^A-Za-z])null([^A-Za-z]|$)/, '"null" on the panel'],
  [/(?<![\d.])(?:1\d\d(?:\.\d+)?|[2-9]\d\d+(?:\.\d+)?)%/, 'a percentage over 100%'], [/(?<![\w.])-\d+(?:\.\d+)?%/, 'a negative percentage'],
  [/Claude API error|Could not reach the Claude API|Claude took too long|key was rejected|Something went wrong|crashed/i, 'an error message on the panel'],
];
const panelText = page => page.evaluate(() => { const h = document.getElementById('real-predictor'); const r = h && h.shadowRoot; // the words on the panel, not its stylesheet
  return r ? [...r.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : null; });
// The test plan's panel checks (1.22–1.23), read from the panel's own DOM. Nothing here clicks: only reading, and a hover over a pick.
const probePanel = page => page.evaluate(() => {
  const h = document.getElementById('real-predictor'); const r = h && h.shadowRoot; if (!r) return null;
  const text = [...r.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  const pct = [...r.querySelectorAll('.g-a,.g-b,.g-c,.g-d,.g-f')].map(e => { const m = /^(\d{1,3})%$/.exec((e.textContent || '').trim()); return m && { pct: +m[1], cls: [...e.classList].find(c => /^g-[a-f]$/.test(c)), color: getComputedStyle(e).color }; }).filter(Boolean);
  const trk = [...r.querySelectorAll('.trk')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const row = [...r.querySelectorAll('.row, .wrow')].find(x => x.querySelector(':scope > .risk') && x.getBoundingClientRect().height > 0);
  const rb = row && row.getBoundingClientRect();
  return { text, pct, trk, res: { win: r.querySelectorAll('.res.win').length, loss: r.querySelectorAll('.res.loss').length }, hoverAt: rb && rb.top >= 0 && rb.bottom <= innerHeight ? { x: rb.left + Math.min(40, rb.width / 2), y: rb.top + rb.height / 2 } : null };
});
const readRisk = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const row = r && [...r.querySelectorAll('.row, .wrow')].find(x => x.matches(':hover') && x.querySelector(':scope > .risk'));
  if (!row) return null; const k = row.querySelector(':scope > .risk'); return { shown: getComputedStyle(k).display !== 'none', up: row.classList.contains('up'), text: k.textContent.replace(/\s+/g, ' ').trim() }; });
const BAND = p => p >= 90 ? 'g-a' : p >= 80 ? 'g-b' : p >= 70 ? 'g-c' : p >= 60 ? 'g-d' : 'g-f';
const BAND_NAME = { 'g-a': '90+', 'g-b': '80s', 'g-c': '70s', 'g-d': '60s', 'g-f': 'under 60' };
const CHECKS = ['1. No "% to hit now"; live line reads "Live: has … needs … left · projected …"', '2. Clock counts down between Real\'s reads', '3. Percentages coloured by grade band, no letters', '4. Hovering a pick shows "Main risk …" / "NN% that it doesn\'t happen"', '5. No "slipped into the red" box', '6. The panel shows the game its page is for', '7. After a game ends: picks show won / lost'];
async function panelChecks(t, R, live) {
  const C = R.checks; const note = (i, ok, sample) => { const c = C[i]; ok ? c.ok++ : c.bad++; const arr = ok ? c.okSamples : c.badSamples; if (sample && arr.length < 3 && !arr.includes(sample)) arr.push(sample); };
  const P = await probePanel(t.page).catch(() => null); if (!P || !P.text) return;
  const L = t.g.label;
  if (/to hit now/i.test(P.text)) note(0, false, `${L}: "…${around(P.text, /to hit now/i)}…"`);
  const liveLine = P.trk.find(x => /Live:/.test(x)); if (liveLine) note(0, /has|so far|up \d|down \d|tied/i.test(liveLine) && /projected/i.test(liveLine), `${L}: "${liveLine.slice(0, 160)}"`);
  for (const q of P.pct) { const want = BAND(q.pct); note(2, q.cls === want, `${L}: ${q.pct}% is ${BAND_NAME[q.cls] || q.cls} colour (${q.color})${q.cls === want ? '' : `, expected the ${BAND_NAME[want]} colour`}`); }
  if (/\b[A-F][+-]?\s*\(?\d{1,3}%/.test(P.text)) note(2, false, `${L}: a grade letter beside a percentage: "…${around(P.text, /\b[A-F][+-]?\s*\(?\d{1,3}%/)}…"`);
  if (/slipped/i.test(P.text)) note(4, false, `${L}: "…${around(P.text, /slipped/i)}…"`); else note(4, true);
  if (/Could not tell which game/i.test(P.text)) note(5, false, `${L}: "…${around(P.text, /Could not tell which game/i)}…"`);
  else if (!t.idChecked) { // once, on the first look: the panel names a team from the game's card on Real, or shows the card's score
    t.idChecked = true; const names = (t.g.text || '').match(/[A-Z][a-z]+(?: [A-Z][a-z]+)?/g) || []; const hit = names.filter(n => P.text.includes(n));
    const sc = /^(\d+) \D+? (\d+) /.exec(t.g.text || ''); const scoreHit = sc && new RegExp(`\\b${sc[1]}\\s*[-–]\\s*${sc[2]}\\b`).test(P.text);
    if (names.length) note(5, hit.length > 0 || !!scoreHit, hit.length ? `${L}: the panel names ${hit[0]}` : scoreHit ? `${L}: the panel shows the card's score ${sc[1]}-${sc[2]}` : `${L}: the panel names none of ${names.slice(0, 4).join(', ')} ("${P.text.slice(0, 120)}")`); }
  if (/\bFINAL\b|Final:/.test(P.text)) note(6, P.res.win + P.res.loss > 0, `${L}: after the final, ${P.res.win} won and ${P.res.loss} lost marks`);
  if (P.hoverAt && !t.hovered) { t.hovered = true;
    await t.page.mouse.move(P.hoverAt.x, P.hoverAt.y).catch(() => {}); await sleep(400); const k = await readRisk(t.page).catch(() => null); await t.page.mouse.move(1, 1).catch(() => {});
    if (k) note(3, k.shown && /(Main risk|Against it)/.test(k.text) && /that it doesn.t happen/.test(k.text), `${L}: ${k.shown ? 'shown' : 'NOT shown'}${k.up ? ', opens upward' : ''}: "${k.text.slice(0, 160)}"`);
    else note(3, false, `${L}: hovering a pick showed no box`); }
  if (live && liveLine && /left/.test(liveLine) && !t.ticked) { t.ticked = true; await sleep(6000); const P2 = await probePanel(t.page).catch(() => null); const l2 = P2 && P2.trk.find(x => /Live:/.test(x));
    const clk = x => (/([\d:.]+) left/.exec(x || '') || [])[1]; if (l2) note(1, clk(l2) !== clk(liveLine) || /half|end of|break|intermission/i.test(P2.text), `${L}: "${clk(liveLine)} left" then 6 s later "${clk(l2)} left"`); }
}
const around = (txt, re) => { const m = re.exec(txt); if (!m) return ''; const i = m.index; return txt.slice(Math.max(0, i - 60), i + m[0].length + 60); };

/* ------------------------------------------------------------------ */
/*  One session                                                          */
/* ------------------------------------------------------------------ */
/**
 * opts.browser: a running browser (signed in to Real), opts.games: skip scouting and use these, opts.intercept(req) → true when it
 * answered the request itself (tests), opts.claude(body, headers) → a stand-in Anthropic (tests). Returns the report object.
 */
async function runSession(opts = {}) {
  const startedAt = Date.now(), now = chicago(), runId = `${now.date}_${now.hm.replace(':', '')}`;
  const runDir = path.join(CFG.dataDir, 'runs', runId); mkdirp(runDir);
  if (!opts.claude && !ENV.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set');
  const script = await loadScript();
  const store = makeStore(path.join(CFG.dataDir, 'store.json'));
  store.seed({ apiKey: KEY_PLACEHOLDER, model: CFG.model, auto: true, dailyBudget: CFG.budget, open: true, pinned: true, learn: true });
  const R = { runId, startedAt, version: script.version, from: script.from, model: CFG.model, shadowOpened: script.opened, checks: CHECKS.map(() => ({ ok: 0, bad: 0, okSamples: [], badSamples: [] })), games: [], claude: [], blocked: [], pageErrors: {}, consoleErrors: {}, odd: {}, stuck: [], notes: [], spent: 0 };
  const browser = opts.browser;
  const findings = (bucket, key, sample) => { const e = (bucket[key] ||= { n: 0, samples: [] }); e.n++; if (e.samples.length < 3 && sample && !e.samples.includes(sample)) e.samples.push(sample); };

  const wire = async (page, game) => {
    await page.emulateTimezone(CFG.tz).catch(() => {});
    await page.setViewport({ width: 1400, height: 1100 });
    await page.setRequestInterception(true);
    page.on('request', r => {
      try {
        if (opts.intercept && opts.intercept(r)) return;
        const u = r.url(), m = r.method();
        if (/^https:\/\/([a-z0-9-]+\.)*realapp\.com\//.test(u) && !['GET', 'HEAD', 'OPTIONS'].includes(m)) {
          R.blocked.push({ game: game && game.label, method: m, path: u.replace(/^https:\/\/[^/]+/, '').split('?')[0].replace(/\d+/g, '#') }); return r.abort();
        }
        r.continue();
      } catch { /* already handled */ }
    });
    page.on('pageerror', e => { const s = String((e && e.stack) || e); findings(R.pageErrors, /real-predictor\.user\.js/.test(s) ? `[script] ${String(e.message || e).slice(0, 200)}` : '[Real\'s own app] page errors', game && game.label + ': ' + s.split('\n').slice(0, 3).join(' < ').slice(0, 300)); });
    page.on('console', m => { if (m.type() !== 'error') return; const loc = m.location() || {}; if (!/real-predictor/.test(loc.url || '') && !/Real Predictor/i.test(m.text())) return; findings(R.consoleErrors, m.text().slice(0, 200), game && game.label); });
    await page.exposeFunction('__gmSet', (k, json) => store.set(page, k, JSON.parse(json)));
    await page.exposeFunction('__gmDel', k => store.del(page, k));
    await page.exposeFunction('__gmXhr', req => claudeCall(req, game));
    await page.evaluateOnNewDocument(shimFor(store.data, script.version));
    await page.evaluateOnNewDocument(script.body);
    store.pages.add(page);
  };

  async function claudeCall(req, game) {
    const rec = { game: game && game.label, at: Date.now(), ms: 0, status: 0, model: CFG.model };
    if (req.method !== 'POST' || req.url !== ANTHROPIC_URL) { rec.error = `blocked: the script asked for ${req.method} ${String(req.url).slice(0, 80)}`; R.claude.push(rec); return { kind: 'error', error: rec.error }; }
    if (R.spent >= CFG.budget) { rec.status = 429; rec.error = 'tester budget reached'; R.claude.push(rec); return { kind: 'load', status: 429, text: JSON.stringify({ error: { message: `The tester's budget of $${CFG.budget} is used up for this session` } }) }; }
    let body; try { body = JSON.parse(req.data); } catch { rec.error = 'the script sent a body that is not JSON'; R.claude.push(rec); return { kind: 'error', error: rec.error }; }
    if (body.model !== CFG.model) rec.askedFor = body.model;
    body.model = CFG.model; // cheapest model, whatever the page asked for
    const headers = { 'content-type': 'application/json', 'anthropic-version': req.headers['anthropic-version'] || '2023-06-01', 'x-api-key': ENV.ANTHROPIC_API_KEY || '' };
    const t0 = Date.now();
    try {
      let status, text;
      if (opts.claude) { const ans = await opts.claude(body, { ...headers, 'x-api-key': req.headers['x-api-key'] === KEY_PLACEHOLDER ? 'placeholder-seen' : 'unexpected' }); status = ans.status || 200; text = JSON.stringify(ans.json); }
      else {
        const ctl = new AbortController(), t = req.timeout ? setTimeout(() => ctl.abort(), req.timeout) : null;
        const r = await fetch(ANTHROPIC_URL, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal }).finally(() => t && clearTimeout(t));
        status = r.status; text = await r.text();
      }
      rec.ms = Date.now() - t0; rec.status = status;
      try { const j = JSON.parse(text); const u = j.usage || {}; rec.inTok = u.input_tokens || 0; rec.outTok = u.output_tokens || 0; rec.stop = j.stop_reason; if (status !== 200) rec.error = (j.error && j.error.message || '').slice(0, 200); } catch { rec.error = 'answer was not JSON'; }
      const p = PRICES[CFG.model] || PRICES['claude-haiku-5-5'], big = p.bigAt && rec.inTok > p.bigAt;
      rec.usd = ((rec.inTok || 0) * (big ? p.bigIn : p.inUsd) + (rec.outTok || 0) * (big ? p.bigOut : p.outUsd)) / 1e6; R.spent += rec.usd || 0;
      R.claude.push(rec); log(`claude ${game && game.label}: ${status} ${rec.inTok || 0}/${rec.outTok || 0} tok $${(rec.usd || 0).toFixed(3)} ${rec.error || ''}`);
      return { kind: 'load', status, text };
    } catch (e) {
      rec.ms = Date.now() - t0; rec.error = e.name === 'AbortError' ? 'timed out' : String(e.message || e).slice(0, 200); R.claude.push(rec);
      return e.name === 'AbortError' ? { kind: 'timeout' } : { kind: 'error', error: rec.error };
    }
  }

  // 1. which games
  let games = opts.games;
  if (!games) {
    const sp = await browser.newPage(); await sp.emulateTimezone(CFG.tz).catch(() => {});
    let signedIn = false;
    if (opts.intercept) { await sp.setRequestInterception(true); sp.on('request', r => { if (!opts.intercept(r)) r.continue(); }); }
    sp.on('request', r => { if (/^https:\/\/web\.realapp\.com\//.test(r.url())) signedIn = true; });
    const found = await scout(sp, CFG.sports); await sp.close();
    fs.writeFileSync(path.join(runDir, 'scouted.json'), JSON.stringify(found, null, 1));
    log(`scout: ${found.length} games, ${found.filter(g => g.state === 'live').length} live; Real ${signedIn ? 'signed in' : 'looked signed out'}`);
    if (!signedIn && !opts.allowSignedOut) { R.skipped = 'Real is signed out in the tester, so the script would only wait. Sign in again on the tester\'s sign-in page.'; log('session skipped: ' + R.skipped + ` (Real cookies: ${await describeRealSignin(browser)})`); R.endedAt = Date.now(); writeReport(R, store, runDir); return R; }
    if (!signedIn) R.notes.push('Real looked signed out while the tester read its slates (no reads from web.realapp.com). Sign in again from the tester\'s sign-in page; the script waits for a signed-in page.');
    games = pickGames(found, CFG.maxGames);
    R.scouted = { total: found.length, live: found.filter(g => g.state === 'live').length, soon: found.filter(g => g.state === 'scheduled' && g.inMin >= -15 && g.inMin <= CFG.startWindow).length };
    if (games.length < (opts.minGames || CFG.minGames)) { log(`session skipped: only ${games.length} live or about-to-start game(s)`); R.skipped = `only ${games.length} live or about-to-start game(s) on Real's slates (needs ${CFG.minGames})`; R.endedAt = Date.now(); writeReport(R, store, runDir); return R; }
  }
  games.forEach((g, i) => { g.label = `${g.sport} #${i + 1} ${(g.text || g.url).slice(0, 60)}`; });
  log(`session ${runId}: ${games.length} games, model ${CFG.model}, script v${script.version} from ${script.from}`);

  // 2. a tab per game
  const tabs = [];
  for (const g of games) {
    const page = await browser.newPage(); await wire(page, g);
    const t = { g, page, last: null, lastChange: Date.now(), snaps: [], missingSince: null, file: path.join(runDir, `panel-${tabs.length + 1}-${g.sport}.log`) };
    await page.goto(g.url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => R.notes.push(`${g.label}: the game page didn't load (${e.message})`));
    tabs.push(t); R.games.push({ label: g.label, url: g.url, sport: g.sport, state: g.state }); await sleep(3000);
  }

  // 3. watch
  const until = startedAt + (opts.runMinutes || CFG.runMinutes) * 60000; let round = 0;
  while (Date.now() < until && !opts.stop?.()) {
    await sleep(CFG.snapSeconds * 1000); round++;
    for (const t of tabs) {
      if (t.page.isClosed()) continue;
      // Real's app reads again (and renews the sign-in the script borrows) when its tab comes back to the front: do that now and then
      if (round % 2 === 0) await t.page.bringToFront().catch(() => {});
      const txt = await panelText(t.page).catch(() => null);
      if (txt === null) { t.missingSince ||= Date.now(); if (Date.now() - t.missingSince > 5 * 60000 && !t.missingNoted) { t.missingNoted = true; R.stuck.push(`${t.g.label}: no panel on the page after 5 minutes`); } continue; }
      t.missingSince = null;
      if (round % 2 === 1) await panelChecks(t, R, t.g.state === 'live' || !/\bFINAL\b/.test(txt)).catch(e => log('panel check: ' + e.message));
      for (const [re, what] of ODD) if (re.test(txt)) findings(R.odd, what, `${t.g.label}: …${around(txt, re)}…`);
      if (txt !== t.last) { t.last = txt; t.lastChange = Date.now(); fs.appendFileSync(t.file, `\n--- ${new Date().toISOString()}\n${txt}\n`); }
      else if (Date.now() - t.lastChange > 25 * 60000 && !/\bFINAL\b|Final:/.test(txt) && !t.stuckNoted) { t.stuckNoted = true; R.stuck.push(`${t.g.label}: the panel hasn't changed for 25 minutes (last: "${txt.slice(0, 160)}")`); }
    }
    store.save();
    if (tabs.every(t => /\bFINAL\b/.test(t.last || '')) && round * CFG.snapSeconds > 40 * 60) { R.notes.push('Every game finished and had 40 minutes to be reviewed; the session ended early.'); break; }
    if (R.spent >= CFG.budget) { R.notes.push(`The session's budget ($${CFG.budget}) ran out; the tabs stayed open, Claude calls were refused.`); }
  }
  for (const t of tabs) { store.pages.delete(t.page); await t.page.close().catch(() => {}); }
  store.save(); R.endedAt = Date.now();
  if (!opts.claude) await saveRealSignin(browser); // Real renews its sign-in while the games run; keep the newest
  writeReport(R, store, runDir);
  return R;
}

/* ------------------------------------------------------------------ */
/*  The report                                                           */
/* ------------------------------------------------------------------ */
function writeReport(R, store, runDir) {
  const diag = (store.data.diag && store.data.diag.items) || {}, fresh = Object.values(diag).filter(it => (it.last || 0) >= R.startedAt).sort((a, b) => b.n - a.n);
  const net = (store.data.net && store.data.net.by) || {}, netBad = Object.keys(net).filter(k => k !== 'GET web.realapp.com' && k !== 'POST api.anthropic.com');
  const preds = Object.keys(store.data).filter(k => /^pred:/.test(k) && (store.data[k] && store.data[k].at || 0) >= R.startedAt);
  const calls = R.claude, failed = calls.filter(c => c.status !== 200);
  const L = [];
  L.push(`# Real Predictor multi-game test · ${R.runId} (Chicago) · v${R.version} · ${R.model}`, '', `Script: v${R.version} from ${R.from || '?'}`, '');
  if (R.skipped) { L.push(`Skipped: ${R.skipped}.`, ''); }
  L.push(`- Games: ${R.games.length}${R.scouted ? ` (Real's slates showed ${R.scouted.live} live, ${R.scouted.soon} starting soon, ${R.scouted.total} in all)` : ''}`);
  L.push(`- Watched: ${Math.round(((R.endedAt || Date.now()) - R.startedAt) / 60000)} min · readings saved: ${preds.length} · Claude calls: ${calls.length} (${failed.length} failed) · spent about $${R.spent.toFixed(2)}`);
  if (!R.shadowOpened) L.push('- ⚠ The tester could not open the panel for reading (the script\'s attachShadow line changed): panel checks were skipped.');
  for (const n of R.notes) L.push(`- ${n}`);
  L.push('', '## Problems found', '');
  let any = false;
  const sec = (title, rows) => { if (!rows.length) return; any = true; L.push(`### ${title}`, ...rows, ''); };
  sec('Script crashes (page errors from the script)', Object.entries(R.pageErrors).filter(([k]) => k.startsWith('[script]')).map(([k, e]) => `- ${k.slice(9)} ×${e.n}\n  ${e.samples.join('\n  ')}`));
  sec('Script errors in the console', Object.entries(R.consoleErrors).map(([k, e]) => `- ${k} ×${e.n} (${e.samples.join('; ')})`));
  sec('Odd text on the panel', Object.entries(R.odd).map(([k, e]) => `- ${k} ×${e.n}\n  ${e.samples.join('\n  ')}`));
  sec('Panels that stopped moving or never showed', R.stuck.map(s => `- ${s}`));
  sec('Claude calls that failed', Object.entries(failed.reduce((a, c) => { const k = `${c.status} ${c.error || ''}`.trim(); (a[k] ||= []).push(c.game); return a; }, {})).map(([k, g]) => `- ${k} ×${g.length} (${[...new Set(g)].join('; ')})`));
  sec('Answers cut short (max_tokens)', calls.filter(c => c.stop === 'max_tokens').map(c => `- ${c.game}: ${c.outTok} output tokens`));
  sec('Requests to Real that were not GET (blocked by the tester)', Object.entries(R.blocked.reduce((a, b) => { const k = `${b.method} ${b.path}`; a[k] = (a[k] || 0) + 1; return a; }, {})).map(([k, n]) => `- ${k} ×${n}`).concat(netBad.length ? [`- ⚠ the script's own tally lists: ${netBad.map(k => `${k} ×${net[k]}`).join(', ')}`] : []));
  if (R.blocked.length && !netBad.length) L.push('(The script\'s own request tally shows GET only to Real, so the blocked requests above came from Real\'s app itself — e.g. its analytics — not from the script.)', '');
  sec("The script's own problem log (new this session)", fresh.map(it => `- [${it.kind}] ×${it.n} (v${it.ver || '?'}) — ${it.detail}${(it.samples || []).length ? '\n  ' + it.samples.join('\n  ') : ''}`));
  if (!any) L.push('Nothing wrong was seen.', '');
  const pe = R.pageErrors['[Real\'s own app] page errors']; if (pe) L.push(`(Real's own app also threw ${pe.n} page errors — not the script's.)`, '');
  L.push('## Games', '', ...R.games.map(g => { const c = calls.filter(x => x.game === g.label); return `- ${g.label} — ${g.state} when opened · ${c.length} Claude calls · $${c.reduce((a, x) => a + (x.usd || 0), 0).toFixed(2)} · ${g.url}`; }), '');
  if (R.checks) {
    L.push('## Test plan checks (1.22–1.23)', '');
    R.checks.forEach((c, i) => { const st = c.bad ? `PROBLEM (${c.bad} of ${c.ok + c.bad})` : c.ok ? `ok (${c.ok} looks)` : 'not seen in this run'; L.push(`- ${CHECKS[i]}: ${st}`); for (const x of c.badSamples) L.push(`  - ✗ ${x}`); if (!c.bad) for (const x of c.okSamples.slice(0, 2)) L.push(`  - ✓ ${x}`); });
    L.push('- Not checked by the tester: the Tampermonkey update menu (the tester loads the script itself), opening a game from Real\'s cache (it opens each game by its address), the Results tab and 📈 (it clicks nothing on the panel), and colours on hover boxes.', '');
    L.push(netBad.length ? `- Requests the script made: NOT only GET to Real and POST to Anthropic: ${netBad.map(k => `${k} ×${net[k]}`).join(', ')}` : `- Requests the script made: GET only to Real, POST only to Anthropic (${Object.entries(net).map(([k, n]) => `${k} ×${n}`).join(', ') || 'none yet'})`, '');
  }
  if (fresh.length) L.push('## Problem report (same format as the panel\'s 🔧 Copy)', '', '```', `REAL PREDICTOR PROBLEM REPORT · v${R.version} · from the multi-game tester ${R.runId} · ${fresh.length} kinds`, ...fresh.map(it => `[${it.kind}] ×${it.n} (v${it.ver || '?'}) — ${it.detail}${(it.samples || []).length ? '\n   ' + it.samples.join('\n   ') : ''}`), '```', '');
  const md = L.join('\n');
  fs.writeFileSync(path.join(runDir, 'report.md'), md);
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify({ ...R, problemLog: fresh }, null, 1));
  mkdirp(path.join(CFG.dataDir, 'runs')); fs.writeFileSync(path.join(CFG.dataDir, 'runs', 'latest.txt'), R.runId);
  log(`report: ${path.join(runDir, 'report.md')}`);
  // The report holds no keys or sign-in values; printing it lets the host's logs show it too.
  for (const line of md.split('\n')) console.log('REPORT| ' + line);
  return md;
}

/* ------------------------------------------------------------------ */
/*  Browser                                                              */
/* ------------------------------------------------------------------ */
// A container that stopped leaves Chromium's lock files in the profile on the volume, and the next one then refuses to start.
// Only one container uses the volume, so they're stale: clear them (the sign-in lives in the profile's cookies, which stay).
const clearProfileLocks = () => { for (const f of ['SingletonLock', 'SingletonSocket', 'SingletonCookie']) { try { fs.rmSync(path.join(CFG.dataDir, 'profile', f), { force: true }); } catch {} } };
// Real's sign-in, kept on the volume so a restart doesn't lose it: Chromium drops session-only cookies when it restarts.
// Only the tester reads this file; nothing prints its values.
const COOKIE_FILE = () => path.join(CFG.dataDir, 'real-signin.json');
const isReal = c => /(^|\.)realapp\.com$/.test(String(c.domain).replace(/^\./, ''));
async function saveRealSignin(browser) {
  try { const p = (await browser.pages())[0] || await browser.newPage(); const cdp = await p.createCDPSession(); const { cookies } = await cdp.send('Network.getAllCookies'); await cdp.detach();
    const mine = cookies.filter(isReal); if (!mine.length) return 0;
    fs.writeFileSync(COOKIE_FILE(), JSON.stringify(mine), { mode: 0o600 }); return mine.length; } catch (e) { log('keeping the sign-in failed: ' + e.message); return 0; }
}
async function restoreRealSignin(browser) {
  try { if (!fs.existsSync(COOKIE_FILE())) return 0; const cookies = JSON.parse(fs.readFileSync(COOKIE_FILE(), 'utf8'));
    const p = (await browser.pages())[0] || await browser.newPage(); const cdp = await p.createCDPSession();
    await cdp.send('Network.setCookies', { cookies: cookies.map(({ size, session, priority, sourceScheme, sourcePort, partitionKey, ...c }) => c) }); await cdp.detach(); return cookies.length; } catch (e) { log('restoring the sign-in failed: ' + e.message); return 0; }
}
// names only, never values: what Real keeps for its sign-in, to tell a lost sign-in from a short-lived one
async function describeRealSignin(browser) {
  try { const p = (await browser.pages())[0] || await browser.newPage(); const cdp = await p.createCDPSession(); const { cookies } = await cdp.send('Network.getAllCookies'); await cdp.detach();
    return cookies.filter(isReal).map(c => `${c.name}@${c.domain}${c.session ? ' (session-only)' : ` (until ${new Date(c.expires * 1000).toISOString().slice(0, 10)})`}`).join(', ') || 'no Real cookies'; } catch (e) { return 'unknown: ' + e.message; }
}
const launch = (extra = {}) => (clearProfileLocks(), puppeteer.launch({ headless: true, userDataDir: path.join(CFG.dataDir, 'profile'), args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'], defaultViewport: null, ...extra }));

/* ------------------------------------------------------------------ */
/*  serve: schedule + key-protected pages + sign-in view                 */
/* ------------------------------------------------------------------ */
async function serve() {
  if (ENV.PAUSED === '1') {
    // Paused: answer the host's health check, then stop cleanly. With the restart policy "on failure", a clean stop stays stopped,
    // so nothing runs or bills until PAUSED is removed (which redeploys).
    log('paused (PAUSED=1): no browser, no runs; stopping in 2 minutes. Remove PAUSED to resume.');
    http.createServer((req, res) => { res.end(req.url === '/health' ? 'ok' : 'Paused.'); }).listen(+(ENV.PORT || 8080));
    setTimeout(() => process.exit(0), 120000); return;
  }
  const KEY = ENV.TESTER_KEY || '';
  if (KEY.length < 16) {
    // Stay up (no crash loop on a fresh deploy) but serve nothing until the password is set.
    const msg = 'Waiting for TESTER_KEY (16+ characters): set it on the service and it restarts. Nothing is served or run until then.';
    console.error(msg);
    http.createServer((req, res) => { res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end(req.url === '/health' ? 'ok' : msg); }).listen(+(ENV.PORT || 8080));
    return;
  }
  mkdirp(CFG.dataDir);
  const browser = await launch();
  log(`kept sign-in: ${await restoreRealSignin(browser)} cookies restored; Real cookies now: ${await describeRealSignin(browser)}`);
  let running = null, signin = null, lastSlot = '', saidSignedIn = false;
  const slots = (ENV.RUN_TIMES || '* 18:45, Sat 12:00, Sun 12:00').split(',').map(s => s.trim().split(/\s+/)).filter(x => x.length === 2);
  const start = (why, o = {}) => { if (running) return false; if (!ENV.ANTHROPIC_API_KEY) { log(`session skipped (${why}): ANTHROPIC_API_KEY is not set`); return false; } log(`session starting (${why})`); running = runSession({ browser, ...o }).catch(e => { log('session failed: ' + (e.stack || e)); fs.appendFileSync(path.join(CFG.dataDir, 'errors.log'), `${new Date().toISOString()} ${e.stack || e}\n`); }).finally(() => { running = null; }); return true; };
  // One test session when the service starts with a new RUN_ON_START value (e.g. after it is set): RUN_ON_START_MINUTES long, 1 game is enough.
  if (ENV.RUN_ON_START) { const f = path.join(CFG.dataDir, 'run-on-start.txt'); let prev = ''; try { prev = fs.readFileSync(f, 'utf8'); } catch {}
    if (prev !== ENV.RUN_ON_START) { fs.writeFileSync(f, ENV.RUN_ON_START); setTimeout(() => start('RUN_ON_START', { runMinutes: +(ENV.RUN_ON_START_MINUTES || 30), minGames: 1 }), 5000); } }
  setInterval(() => { const c = chicago(); for (const [d, hm] of slots) if ((d === '*' || d === c.day) && hm === c.hm && lastSlot !== c.date + hm) { lastSlot = c.date + hm; start(`schedule ${d} ${hm}`); } }, 20000);

  const ok = (req, url) => { const k = url.searchParams.get('key') || ''; const a = Buffer.from(k), b = Buffer.from(KEY); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  const page = (title, body) => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font:15px system-ui;margin:16px;max-width:1100px">${body}</body>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const latest = () => { try { const id = fs.readFileSync(path.join(CFG.dataDir, 'runs', 'latest.txt'), 'utf8').trim(); return { id, md: fs.readFileSync(path.join(CFG.dataDir, 'runs', id, 'report.md'), 'utf8') }; } catch { return null; } };
  let opening = null;
  const openSignin = () => opening || (opening = (async () => {
    if (signin && !signin.isClosed()) return signin;
    const p = await browser.newPage(); await p.setViewport({ width: 430, height: 860 }); p.__web = false;
    p.on('request', r => { if (/^https:\/\/web\.realapp\.com\//.test(r.url())) p.__web = true; });
    p.on('response', async () => { if (p.__web && !saidSignedIn) { saidSignedIn = true; await sleep(3000); log(`sign-in view: signed in; kept ${await saveRealSignin(browser)} Real cookies (${await describeRealSignin(browser)})`);
      // a fresh sign-in starts a short test straight away (RUN_AFTER_SIGNIN=0 turns this off); 1 game is enough
      if (ENV.RUN_AFTER_SIGNIN !== '0') setTimeout(() => start('just signed in', { runMinutes: +(ENV.RUN_ON_START_MINUTES || 30), minGames: 1 }), 15000); } });
    await p.goto('https://www.realapp.com/', { waitUntil: 'networkidle2', timeout: 45000 })
      .catch(async e => { await p.goto('about:blank').catch(() => {}); await p.setContent(`<p style="font:16px sans-serif;padding:20px">Real didn't load from here: ${String(e.message).replace(/</g, '&lt;').slice(0, 200)}</p>`).catch(() => {}); });
    signin = p; return p;
  })().finally(() => { opening = null; }));

  http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/health') { res.end('ok'); return; }
      if (!ok(req, url)) { res.writeHead(404); res.end(); return; }
      const k = encodeURIComponent(url.searchParams.get('key')), q = `?key=${k}`;
      if (url.pathname === '/') {
        const l = latest(), c = chicago();
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(page('Real Predictor tester', `<h2>Real Predictor multi-game tester</h2><p>${running ? '<b>A session is running.</b>' : 'Idle.'} Chicago time ${c.day} ${c.hm}. Schedule: ${esc(slots.map(s => s.join(' ')).join(', '))}. Model ${esc(CFG.model)}, up to ${CFG.maxGames} games, $${CFG.budget} cap a session.</p>
          <p><a href="/report${q}">Latest report</a>${l ? ` (${esc(l.id)})` : ' (none yet)'} · <a href="/runs${q}">All reports</a> · <a href="/run${q}">Run a session now</a> · <a href="/signin${q}">Sign in to Real</a></p>
          ${l ? `<pre style="white-space:pre-wrap;background:#f4f4f4;padding:12px">${esc(l.md)}</pre>` : ''}`));
        return;
      }
      if (url.pathname === '/report') { const id = url.searchParams.get('id'), l = id && /^[\d_-]+$/.test(id) ? { md: fs.readFileSync(path.join(CFG.dataDir, 'runs', id, 'report.md'), 'utf8') } : latest(); res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end(l ? l.md : 'No report yet.'); return; }
      if (url.pathname === '/runs') { const ids = fs.existsSync(path.join(CFG.dataDir, 'runs')) ? fs.readdirSync(path.join(CFG.dataDir, 'runs')).filter(x => /^\d/.test(x)).sort().reverse() : []; res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(page('Reports', ids.map(id => `<div><a href="/report${q}&id=${id}">${id}</a></div>`).join('') || 'None yet.')); return; }
      if (url.pathname === '/run') { const s = start('asked from the page'); res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(page('Run', `${s ? 'Started.' : 'A session is already running.'} <a href="/${q}">Back</a>`)); return; }
      // the sign-in view: a picture of a Real page in the tester's own browser; a click on the picture clicks there, the box types there
      if (url.pathname === '/signin') { const p = await openSignin(); res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(page('Sign in to Real', `<p>Sign in to Real here, once: click on the picture where you'd tap, type in the box below. It refreshes every few seconds. <b>Signed in: ${p.__web ? 'yes' : 'not yet'}</b>. <a href="/signin/home${q}">Real's home</a> · <a href="/signin/close${q}">Done</a></p>
          <a href="/signin/click${q}&at="><img ismap src="/signin/shot.png${q}&t=${Date.now()}" style="border:1px solid #888;max-width:100%"></a>
          <form method="post" action="/signin/type${q}" style="margin-top:8px"><input name="text" autocomplete="off" style="width:260px" placeholder="text to type into the focused box"> <button>Type</button></form>
          <p><a href="/signin/key${q}&k=Enter">Enter</a> · <a href="/signin/key${q}&k=Backspace">Backspace</a> · <a href="/signin/key${q}&k=Tab">Tab</a></p><script>setTimeout(()=>location.reload(),4000)</script>`)); return; }
      if (url.pathname === '/signin/shot.png') { const p = await openSignin(); res.setHeader('content-type', 'image/png'); res.setHeader('cache-control', 'no-store'); res.end(await p.screenshot()); return; }
      const back = () => { res.writeHead(303, { location: `/signin${q}` }); res.end(); };
      if (url.pathname === '/signin/click') { const m = /\?(\d+),(\d+)$/.exec(req.url); if (m) { const p = await openSignin(); await p.mouse.click(+m[1], +m[2]); await sleep(800); } return back(); }
      if (url.pathname === '/signin/key') { const k2 = url.searchParams.get('k'); if (['Enter', 'Backspace', 'Tab'].includes(k2)) await (await openSignin()).keyboard.press(k2); return back(); }
      if (url.pathname === '/signin/home') { const p = await openSignin(); await p.goto('https://www.realapp.com/', { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {}); return back(); }
      if (url.pathname === '/signin/close') { if (signin && signin.__web) log(`sign-in view closed: kept ${await saveRealSignin(browser)} Real cookies`); if (signin) await signin.close().catch(() => {}); signin = null; res.writeHead(303, { location: `/${q}` }); res.end(); return; }
      if (url.pathname === '/signin/type' && req.method === 'POST') { let b = ''; for await (const c of req) { b += c; if (b.length > 2000) break; } const text = new URLSearchParams(b).get('text') || ''; if (text) await (await openSignin()).keyboard.type(text, { delay: 40 }); return back(); }
      res.writeHead(404); res.end();
    } catch (e) { res.writeHead(500); res.end('error'); log('page error: ' + e.message); }
  }).listen(+(ENV.PORT || 8080), () => log(`serving on ${ENV.PORT || 8080}; schedule ${slots.map(s => s.join(' ')).join(', ')} (Chicago)`));
}

module.exports = { runSession, writeReport, classify, pickGames, gameLike, launch, CFG, KEY_PLACEHOLDER };

if (require.main === module) {
  const mode = process.argv[2] || 'once';
  (async () => {
    if (mode === 'serve') return serve();
    mkdirp(CFG.dataDir);
    const browser = await launch();
    try { const R = await runSession({ browser }); process.exitCode = R.skipped ? 0 : 0; } finally { await browser.close(); }
  })().catch(e => { console.error(e.stack || e); process.exit(1); });
}
