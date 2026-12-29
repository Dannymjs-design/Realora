// tools/watch/swarm.js — the Stat Explorer watched by a swarm: every game that is on now, its sides and its players, every stat and every part
// of the game, in as many real panels as this computer's memory holds; a picture of each, and every projection written down as it moves.
//
//   node tools/watch/swarm.js check                 what this computer can hold, and whether Real answers (nothing is opened but one page)
//   node tools/watch/swarm.js                       tonight's games, until the last one is final (Ctrl+C ends it early: the report is still made)
//   node tools/watch/swarm.js report <folder>       the report of a finished run made again
//   node tools/watch/swarm.js replay <folder>       the same evening again out of its recording, with the script as it is now (nothing asked of Real)
//
//   --pages=60      panels open at once (default: from the memory free and the cores)      --fill=0.8   the share of the free memory they may take
//   --sports=nba,nhl  only these                                                           --games=24335,19690  only these games
//   --players=8     players a side (default: from the pages)                               --minutes=30   end after this long
//   --show          windows on screen rather than hidden                                   --out=<folder> (default ~/realora-swarm/<date>)
//   --script=<file> another copy of the panel                                              --from=<ISO> --speed=4   (replay) where it starts, how fast
//
// What it does to Real: gate.js. However many panels are open, Real sees one signed-out visitor who reads two things at a time, 200 ms apart, and
// never posts anything. The panels' own calls to Claude, Edge and the outside clocks are stopped here: no key is used, nothing is spent.
// Signed out, Real gives no posted lines (/odds/markets is refused), so every line here is the panel's own ("ours").
//
// OUT/pics/<sport>_<id>/…jpg   the panels, named by what is on them     OUT/sheets/…jpg   four of them side by side, with what Real's box said then
// OUT/moves.jsonl              every number: [time, game, who, stat, part, has, projection, clock…]
// OUT/report.html, report.json the projections against the finals, and the ones that jumped with nothing behind it
// OUT/rec/                     what Real answered (Real's data: never commit it)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { makeGate, makeReplay } = require('./gate.js');
const A = process.argv.slice(2), MODE = A[0] && !A[0].startsWith('--') ? A[0] : 'run', ARG = A[1] && !A[1].startsWith('--') ? path.resolve(A[1]) : null;
const opt = (k, d) => { const x = A.find(a => a === `--${k}` || a.startsWith(`--${k}=`)); return !x ? d : x.includes('=') ? x.slice(x.indexOf('=') + 1) : true; };
const ROOT = path.join(__dirname, '..', '..'), SCRIPT = path.resolve(String(opt('script', path.join(ROOT, 'real-predictor.user.js'))));
const sleep = ms => new Promise(r => setTimeout(r, ms)), GB = 2 ** 30, two = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}`;
const SPORTS = ['nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer', 'mlb'], SP = String(opt('sports', SPORTS.join(','))).split(',').filter(s => SPORTS.includes(s));
/** What a panel costs, measured (Dec 28 2026, Chrome 14x): 0.2 GB as a page opens, 0.45 after an hour's looking; a core draws about three of them well. */
const PAGE_GB = 0.45, KEEP_GB = 6, LOW_GB = Math.max(1.5, os.totalmem() / GB * 0.07), ENDING = { on: false }; // (LOW: with less than this left a panel closes itself and waits)
/** On a Mac and on Linux os.freemem leaves out what the system would hand back at once. */
function freeGb() { try { if (process.platform === 'linux') return +/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1] / 1048576; } catch { /* below */ } return process.platform === 'darwin' ? os.totalmem() / GB * 0.7 : os.freemem() / GB; }
const CORES = os.cpus().length, FREE = freeGb(), FILL = Math.min(0.95, Math.max(0.1, +opt('fill', 0.8)));
const ASKED = Math.round(+opt('pages', 0)), HOLDS = Math.max(2, Math.floor(Math.max(0, FREE - 3) * 0.95 / PAGE_GB)); // (more than the memory free would have the computer working from its disk: slow, and nothing gained)
const PAGES = Math.max(2, ASKED ? (opt('force', false) ? ASKED : Math.min(ASKED, HOLDS)) : Math.min(CORES * 4, Math.floor(Math.max(0, FREE - KEEP_GB) * FILL / PAGE_GB)));

/* ------------------------------------------------------------------ the panel in a page */
function panelJs() {
  let s = fs.readFileSync(SCRIPT, 'utf8'); const rep = (a, b) => { if (!s.includes(a)) throw new Error(`the script no longer has: ${a}`); s = s.replace(a, () => b); };
  rep("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
  const i = s.lastIndexOf('})();'); s = `${s.slice(0, i)}\n  window.__rp = c => eval(c);\n${s.slice(i)}`;
  return { js: s, v: (/@version\s+(\S+)/.exec(s) || [])[1] || '?' };
}
const SETTINGS = { apiKey: 'sk-none', auto: false, together: false, learnAuto: false, learn: false, autoModel: false, lateNews: false, newsAuto: false, alerts: false, dayNotes: false, edgeLines: false, edgeSaved: false, themes: false, onStats: false, insights: true, open: true };
const initJs = (clock, v) => `(() => {
  ${clock ? `{ const RD = Date, R0 = ${clock.r0}, T0 = ${clock.t0}, SPD = ${clock.speed}, vn = () => T0 + (RD.now() - R0) * SPD; class D extends RD { constructor(...a) { if (a.length) super(...a); else super(vn()); } static now() { return vn(); } } window.Date = D; }` : ''}
  try { Object.defineProperty(document, 'hidden', { get: () => false }); Object.defineProperty(document, 'visibilityState', { get: () => 'visible' }); document.hasFocus = () => true; } catch (e) {}
  const S = window.__store = ${JSON.stringify({ settings: SETTINGS, settingsNew: SETTINGS })}, cp = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  window.GM_getValue = (k, d) => (k in S ? cp(S[k]) : d); window.GM_setValue = (k, x) => { S[k] = cp(x === undefined ? null : x); }; window.GM_deleteValue = k => { delete S[k]; }; window.GM_listValues = () => Object.keys(S);
  window.unsafeWindow = window; window.GM_setClipboard = window.GM_notification = () => {}; window.GM_info = { script: { version: '${v}' } };
  window.GM_xmlhttpRequest = o => { setTimeout(() => o.onerror && o.onerror({ status: 0, error: 'stopped by the swarm' }), 20); return { abort() {} }; };
})();`;
const HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Real Sports App</title><style>html,body{margin:0;height:100%;background:#0b0c0f}</style></head><body><script>const f=window.fetch,H={'Content-Type':'application/json','real-request-token':'tok'},g=()=>f('https://web.realapp.com/livefeed/all/feed',{headers:H});setTimeout(g,200);setInterval(g,45000);</script></body></html>`;
async function openPanel(B, gate, P, { phone, clock }) {
  const ctx = await B.createBrowserContext(), page = await ctx.newPage(), T = { ctx, page, phone, errs: [], notGet: [] };
  await page.setViewport(phone ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 500, height: 900, deviceScaleFactor: 2 });
  page.on('pageerror', e => T.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await page.setRequestInterception(true);
  page.on('request', async r => {
    const u = r.url(), m = r.method(), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,OPTIONS' };
    try {
      if (u.startsWith('https://www.realapp.com/')) return await r.respond({ status: 200, contentType: 'text/html', body: HTML });
      if (u.startsWith('https://web.realapp.com/')) {
        if (m === 'OPTIONS') return await r.respond({ status: 204, headers: H, body: '' });
        if (m !== 'GET') { T.notGet.push(`${m} ${u}`); return await r.respond({ status: 405, headers: H, body: '{}' }); }
        const p = u.slice(23); if (p.startsWith('/livefeed')) return await r.respond({ status: 200, contentType: 'application/json', headers: H, body: '{}' });
        const a = await gate.get(p); return await r.respond({ status: a.st || 503, contentType: 'application/json', headers: H, body: a.st === 200 ? a.body : '{}' });
      }
      if (/^(?:data|blob):/.test(u)) return await r.continue();
      return await r.abort();
    } catch { /* the page went away */ }
  });
  await page.evaluateOnNewDocument(initJs(clock, P.v)); await page.evaluateOnNewDocument(P.js);
  await page.goto('https://www.realapp.com/home', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 60 && !(await page.evaluate(() => window.__rp('canRead()')).catch(() => false)); i++) await sleep(250);
  await page.evaluate(() => window.__rp('phoneHomeOn = true; if (!root) mount(); view.open = true; hmHomeAt = true; sxStart(); 1')); return T;
}
/* what is asked of the panel, inside it */
const IN = {
  open: s => window.__rp(`(s => { hmTo(s.sel, { stat: s.stat, nms: true, pg: null, part: s.part || 'full', cw: 'full', venue: 'all', opp: 'all', sea: 'cur', win: 'l10', side: 'o', ...(s.lens ? { lens: s.lens } : {}) }); render(); return 1; })`)(s),
  look: () => window.__rp(`(() => { const r = document.getElementById('real-predictor').shadowRoot, tx = k => { const e = r.querySelector('[data-sxp="' + k + '"]'); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; }, q = view.sx || {};
    const all = (s, a) => [...new Set([...r.querySelectorAll(s)].map(e => e.getAttribute(a)).filter(Boolean))];
    return { fly: sxFly.size, sel: q.sel ? q.sel.id : null, stat: q.stat, part: q.part, hd: tx('hd').slice(0, 200), pj: tx('pj').slice(0, 300), an: tx('an').slice(0, 300), tx: (tx('ch') + ' ' + tx('in')).slice(0, 500), stats: all('[data-act="sxStat"]', 'data-v'), parts: [...r.querySelectorAll('select[data-sxf="part"] option')].map(o => o.value) }; })()`),
  box: () => { const e = document.getElementById('real-predictor').shadowRoot.querySelector('.wrap'), b = e.getBoundingClientRect(); return { x: Math.max(0, b.x), y: Math.max(0, b.y), width: Math.min(b.width, innerWidth), height: Math.min(b.height, innerHeight) }; },
};
/** Until the page stands still: nothing being read, nothing "working it out" and, live, tonight's own number there (its box comes a moment after the page). */
async function settle(T, ms = 30000, live = false) { const t0 = Date.now(); let n = 0, L = null, was = ''; while (Date.now() - t0 < ms && !ENDING.on) { await sleep(250); L = await T.page.evaluate(IN.look); const k = L.pj + L.an; if (!L.fly && L.pj && !/working it out|loading the games|no number yet|reading \d+ of/i.test(L.pj + L.an) && k === was && (!live || Date.now() - t0 > 12000 || /tonight|on track|so far|ruled out/i.test(L.pj))) { if (++n >= 2) break; } else n = 0; was = k; } return L; }
module.exports = { panelJs, openPanel, IN, settle, SETTINGS, PAGE_GB, sleep, stamp };
if (require.main !== module) return;

/* ------------------------------------------------------------------ the run */
let pp; try { pp = require('puppeteer'); } catch { try { pp = require(path.join(ROOT, 'node_modules', 'puppeteer')); } catch { console.error('Puppeteer is missing. In the Realora folder run:  npm install --no-save puppeteer'); process.exit(1); } }
const { report, sheetsOf, lagOf } = require('./swarm-report.js');
const EXE = process.env.PUPPETEER_EXECUTABLE_PATH || undefined, browsers = [];
const newBrowser = async () => { const b = await pp.launch({ headless: !opt('show', false), executablePath: EXE, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false, /* (Ctrl+C is ours: Puppeteer's own way with it ends everything before the report) */ protocolTimeout: 120000, args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-dev-shm-usage', '--mute-audio'] }); return b; };
/** The i-th browser; one that went away (a crash, a computer short of memory) is started again. */
const NB = Math.ceil(PAGES / 12), making = new Map(), browserAt = i => { const b = browsers[i]; if (b && b.connected) return b; if (!making.has(i)) making.set(i, newBrowser().then(n => { browsers[i] = n; return n; }).finally(() => making.delete(i))); return making.get(i); };
for (const k of ['unhandledRejection', 'uncaughtException']) process.on(k, e => console.error(`(went on after: ${String((e && e.message) || e).slice(0, 160)})`)); // (left alone for hours: one page's trouble never ends the evening)
const eDay = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), LIVE_RE = /progress|live|half|break/i, FIN_RE = /final|closed|complete/i;
/** The minutes of regulation and how much of it is behind (0–1; above 1: overtime). */
const LEN = { nba: [4, 12], wnba: [4, 10], ncaaw: [4, 10], ncaam: [2, 20], nhl: [3, 20], nfl: [4, 15], ncaaf: [4, 15] };
function gone(g) {
  if (FIN_RE.test(g.status) || g.isClosed) return 1; const p = +g.period || 1, m = +g.timeRemainingMinutes || 0, s = +g.timeRemainingSeconds || 0, L = LEN[g.sport]; if (g.sport === 'soccer') return Math.min(1, (m + s / 60) / 90); if (!L) return null;
  return p > L[0] ? 1.001 : Math.max(0, Math.min(1, (p - m / L[1] - s / 60 / L[1]) / L[0]));
}
const clockOf = g => `${g.awayTeam?.key || ''} ${g.awayTeamScore ?? '–'} @ ${g.homeTeam?.key || ''} ${g.homeTeamScore ?? '–'} · ${FIN_RE.test(g.status) ? 'Final' : `${g.periodName || g.period || ''} ${g.timeRemainingMinutes ?? ''}:${two(+g.timeRemainingSeconds || 0)}`}`;
const colsOf = r => (Array.isArray(r?.statValues) ? r.statValues : Object.entries(r?.statValues || {})).map(x => Array.isArray(x) ? `${x[0]} ${x[1]}` : x && typeof x === 'object' ? `${x.label ?? x.key ?? x.name ?? ''} ${x.value ?? ''}` : String(x)).join('  ');
/** in the page: every number of these people, by the panel's own way in */
const GRID = a => window.__rp(`(async a => {
  if (a.logs) for (const sel of a.who) { try { sxEnt(sel); } catch (e) {} }
  await realGetRaw('/games/' + a.gid + '/sport/' + a.sp + '/stats').catch(() => 0);
  const g = hmG(a.gid), out = []; if (!g) return { none: 1 };
  for (const sel of a.who) { const T = sel.k === 't', L = [...new Map((T ? ['for', 'against', 'game'] : ['for']).flatMap(l => sxStats(sel.sp, sel.k, l, sel.pos).map(s => [l + s.key, { l, s }]))).values()];
    for (const { l, s } of L) for (const part of ['full', ...(s.parts || [])]) { if (/^(?:g|so|wrg)$/.test(part)) continue; const q = { ...sxBlank(), mode: sel.k, sel, stat: s.key, part, lens: l }; let e = null, t = null; try { e = sxEst(sel, q); } catch (x) { e = { why: 'threw: ' + x.message }; } try { t = sxTonight(sel, q); } catch (x) {}
      out.push([sel.id, l === 'for' ? s.key : l + ':' + s.key, part, t && t.v != null ? t.v : e && e.has != null ? e.has : null, e && e.v != null ? Math.round(e.v * 1000) / 1000 : null, e ? (e.live ? 'live' : e.over ? 'over' : e.on ? 'on' : e.yn ? 'yn' : '') : '', e && e.v0 != null ? Math.round(e.v0 * 100) / 100 : null, (e && e.why) || '', (e && e.lean) || '']); } }
  return { g: { st: g.st, per: g.per, mi: g.mi, se: g.se, a: g.a.sc, h: g.h.sc }, out };
})`)(a);

async function run({ gate, OUT, clock, nowMs, phoneShare = 0.34 }) {
  fs.mkdirSync(OUT, { recursive: true }); const log = s => { const l = `${new Date().toISOString().slice(11, 19)}  ${s}`; fs.appendFileSync(path.join(OUT, 'swarm.log'), l + '\n'); console.log(l); };
  const P = panelJs(), G = new Map(), W = new Map(), endAt = opt('minutes', 0) ? Date.now() + +opt('minutes') * 60000 : Infinity; let stop = false, shots = 0, cells = 0;
  const line = (f, o) => fs.appendFileSync(path.join(OUT, f), JSON.stringify(o) + '\n'), onlyG = opt('games', '') ? new Set(String(opt('games')).split(',')) : null;
  process.on('SIGINT', () => { if (stop) process.exit(1); stop = ENDING.on = true; log('ending: the report is being made (Ctrl+C again to leave at once)'); });
  const numbers = Math.max(1, Math.round(PAGES * 0.15)), PLAYERS = Math.max(2, +opt('players', Math.min(12, Math.max(4, Math.round(PAGES / 4)))));
  log(`Realora ${P.v} · ${CORES} cores, ${FREE.toFixed(0)} GB free of ${(os.totalmem() / GB).toFixed(0)} · ${PAGES} panels (${numbers} write down every number, ${PAGES - numbers} take pictures) · ${PLAYERS} players a side`);
  if (ASKED > PAGES) log(`--pages=${ASKED} would need about ${(ASKED * PAGE_GB).toFixed(0)} GB and ${FREE.toFixed(0)} are free: ${PAGES} it is (--force: as asked)`);
  /* tonight's games, and who is in them */
  async function games() {
    const day = eDay(nowMs()), days = [day]; if (new Date(nowMs()).getUTCHours() < 9) days.push(eDay(nowMs() - 6 * 36e5));
    await Promise.all(SP.flatMap(sp => [...new Set(days)].map(async d => { const r = await gate.get(`/home/${sp}/day/next?cohort=0&day=${d}`); if (r.st !== 200) return; const seen = new Set(), walk = (o, n) => { if (!o || typeof o !== 'object' || n > 7) return; if (o.awayTeamId != null && o.status && o.id && !seen.has(o.id)) { seen.add(o.id); if (onlyG && !onlyG.has(String(o.id))) return; const x = G.get(+o.id) || { id: +o.id, sp }; x.g = { ...o, sport: sp }; x.start = Date.parse(o.dateTime); G.set(+o.id, x); } for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, n + 1); }; walk(JSON.parse(r.body), 0); })));
  }
  const on = x => LIVE_RE.test(x.g.status) && !x.g.isClosed, fin = x => FIN_RE.test(x.g.status) || x.g.isClosed;
  async function people(x) {
    const r = await gate.get(`/games/${x.id}/sport/${x.sp}/stats`); if (r.st !== 200 || r.at === x.boxAt) return !!x.who; const j = JSON.parse(r.body), rows = j.playerBoxScores || []; if (!rows.length) return false; x.boxAt = r.at; x.box = new Map(rows.map(b => [String(b.playerId), b])); x.tb = new Map(((j.gameBoxScore || {}).teamBoxScores || []).map(b => [String(b.teamId), b]));
    const min = b => (+b.minutes || 0) + (+b.seconds || 0) / 60 + (+b.started === 1 ? 5 : 0), val = b => min(b) || +b.value || 0; if (!x.who || !x.who.fixed) { const sideOf = s => String(x.g[`${s}TeamId`]), who = [];
      for (const s of ['away', 'home']) { const t = x.g[`${s}Team`] || {}, key = t.key || ''; who.push({ k: 't', sp: x.sp, id: sideOf(s), n: t.name || key, key, tid: sideOf(s) }); const R = rows.filter(b => String(b.teamId) === sideOf(s) && !b.didNotPlay && b.player).sort((a, b) => val(b) - val(a)); const goalie = R.filter(b => /^(?:G|GK|QB)$/.test(b.position || '') && x.sp !== 'nba' && !/ncaa[mw]/.test(x.sp)).slice(0, 1); for (const b of [...new Set([...goalie, ...R])].slice(0, PLAYERS)) who.push({ k: 'p', sp: x.sp, id: String(b.playerId), n: `${b.player.firstName || ''} ${b.player.lastName || ''}`.trim(), key, tid: sideOf(s), pos: b.position || b.player.position || '' }); }
      x.who = who; x.who.fixed = gone(x.g) > 0.12; }
    return true;
  }
  const boxTxt = (x, w) => { const b = w.k === 't' ? x.tb && x.tb.get(w.id) : x.box && x.box.get(w.id); return b ? `${w.k === 'p' && b.minutes != null ? `${b.minutes}:${two(+b.seconds || 0)} min  ` : ''}${colsOf(b)}`.slice(0, 260) : 'not in Real\'s box'; };
  /* the numbers */
  async function numberer(i) {
    let T = null, born = 0, slow = 0; const logs = new Set();
    while (!stop) {
      try { if (T && Date.now() - born > 40 * 60000) { await T.ctx.close().catch(() => {}); T = null; } if (!T) { born = Date.now(); T = await openPanel(await browserAt(i % NB), gate, P, { clock: clock && clock() }); logs.clear(); await sleep(8000); }
        const mine = [...G.values()].filter(x => on(x) || (fin(x) && x.seen && !x.done)).filter((x, n) => n % numbers === i); if (!mine.length) { await sleep(5000); continue; }
        const t0 = Date.now(); for (const x of mine) { if (stop) break; if (!(await people(x))) continue; const r = await T.page.evaluate(GRID, { gid: String(x.id), sp: x.sp, who: x.who, logs: !logs.has(x.id) }); if (!logs.has(x.id)) { logs.add(x.id); continue; } if (r.none) { x.none = (x.none || 0) + 1; continue; }
          x.seen = 1; const f = gone(x.g); if (on(x) && lagOf({ sp: x.sp, c: clockOf(x.g), g: r.g }) > 150) { if (++slow >= 3) { slow = 0; log(`numbers ${i}: its panel had fallen behind the game, opened again`); await T.ctx.close().catch(() => {}); T = null; break; } } else slow = 0; cells += r.out.length; line('moves.jsonl', { t: nowMs(), id: x.id, sp: x.sp, f: f == null ? null : +f.toFixed(4), c: clockOf(x.g), g: r.g, fin: fin(x) ? 1 : 0, r: r.out }); if (fin(x) && r.g.st === 2) { if ((x.finN = (x.finN || 0) + 1) >= 2) { x.done = 1; line('finals.jsonl', { id: x.id, sp: x.sp, c: clockOf(x.g), who: x.who, r: r.out, box: [...x.box].map(([k, b]) => [k, colsOf(b)]) }); log(`final: ${clockOf(x.g)}`); } } }
        await sleep(Math.max(1000, 40000 - (Date.now() - t0)));
      } catch (e) { log(`numbers ${i}: ${String(e.message).slice(0, 160)}`); try { await T.ctx.close(); } catch { /* gone */ } T = null; await sleep(3000); }
    }
  }
  /* the pictures: whoever was looked at longest ago, their next stat, the whole game and one part of it */
  function next(i) { const L = [...G.values()].filter(x => on(x) && x.who); let best = null, bv = Infinity; for (const x of L) for (const w of x.who) { const k = `${x.id}|${w.id}`, s = W.get(k) || (W.set(k, { n: 0, at: 0, busy: 0 }), W.get(k)); if (s.busy) continue; const v = s.at + (w.k === 't' ? 0 : 1); if (v < bv) { bv = v; best = { x, w, s }; } } if (best) best.s.busy = 1; return best; }
  async function viewer(i) {
    let T = null; const phone = i % 3 === 2 && phoneShare > 0; let used = 0;
    while (!stop) { if (freeGb() < LOW_GB) { if (T) { await T.ctx.close().catch(() => {}); T = null; } await sleep(15000 + i * 200); continue; } const J = next(i); if (!J) { await sleep(3000); continue; } const { x, w, s } = J;
      try { if (T && ++used > 20) { await T.ctx.close(); T = null; } if (!T) { T = await openPanel(await browserAt(i % NB), gate, P, { phone, clock: clock && clock() }); used = 0; }
        const d = path.join(OUT, 'pics', `${x.sp}_${x.id}`); fs.mkdirSync(d, { recursive: true });
        const lens = w.k === 't' ? ['for', 'game', 'against'][s.n % 3] : 'for'; let L = s.stats; s.at = nowMs();
        await T.page.evaluate(IN.open, { sel: w, stat: L ? L[s.n % L.length] : null, lens }); let o = await settle(T, 30000, true); if (!L && o.stats.length) L = s.stats = o.stats; const st = o.stat || (L || [])[0] || null;
        for (let n = 0; n < 2 && !stop; n++) { let part = 'full'; if (n) { const Ps = o.parts.filter(p => p !== 'full'); if (!Ps.length) break; part = Ps[Math.floor(s.n / 2) % Ps.length]; await T.page.evaluate(IN.open, { sel: w, stat: st, part, lens }); o = await settle(T, 30000, true); }
          await people(x); const at = nowMs(), name = `${w.n.replace(/[^\w]+/g, '-')}_${lens === 'for' ? '' : `${lens}-`}${o.stat}_${String(part).replace(/\W/g, '')}_${Math.round((gone(x.g) || 0) * 100)}${phone ? '_phone' : ''}`; const f = path.join(d, `${name}.jpg`); await T.page.screenshot({ path: f, type: 'jpeg', quality: 78, clip: await T.page.evaluate(IN.box) });
          shots++; line('pics.jsonl', { t: at, f: path.relative(OUT, f).replace(/\\/g, '/'), id: x.id, sp: x.sp, who: w.n, k: w.k, wid: w.id, side: w.key, stat: st, part, lens, phone: phone ? 1 : 0, played: gone(x.g), clock: clockOf(x.g), box: boxTxt(x, w), pj: o.pj, an: o.an, tx: o.tx }); }
        s.n++; if (T.errs.length) for (const e of T.errs.splice(0)) line('errors.jsonl', { t: nowMs(), who: w.n, stat: o.stat, e }); if (T.notGet.length) log(`NOT A GET: ${T.notGet.splice(0).join(', ')}`);
      } catch (e) { log(`pictures ${i}: ${String(e.message).slice(0, 160)}`); try { await T.ctx.close(); } catch { /* gone */ } T = null; await sleep(3000); } finally { s.busy = 0; } }
  }
  /* the main screen: each sport's games in play, as cards and as a table, scrolled through */
  async function boards() {
    let T = null, n = 0; while (!stop) { try { const phone = n % 2 === 1; if (T) await T.ctx.close(); T = await openPanel(await browserAt(0), gate, P, { phone, clock: clock && clock() }); if (!phone) await T.page.setViewport({ width: 860, height: 1300, deviceScaleFactor: 1.5 }); await sleep(n ? 15000 : 45000); const d = path.join(OUT, 'pics', 'main'); fs.mkdirSync(d, { recursive: true });
      const sps = [...new Set([...G.values()].filter(on).map(x => x.sp))].filter(sp => /nba|wnba|nhl|nfl|soccer|mlb/.test(sp) && !/ncaa/.test(sp)); for (const sp of sps) for (const tb of [0, 1]) { if (stop) break; await T.page.evaluate(a => window.__rp(`(a => { HM.sp = a.sp; hmOptSet({ tb: a.tb ? 1 : 0 }); HM.mv++; render(); })`)(a), { sp, tb }).catch(() => {}); await sleep(2500);
        for (let k = 0; k < 4; k++) { const more = await T.page.evaluate(k => { const r = document.getElementById('real-predictor').shadowRoot, b = r.querySelector('.body'); if (!b) return false; b.scrollTop = k * (b.clientHeight - 60); return b.scrollTop + b.clientHeight < b.scrollHeight - 20; }, k); await sleep(500); const f = path.join(d, `${sp}_${tb ? 'table' : 'cards'}_${stamp(new Date(nowMs()))}_${k}${phone ? '_phone' : ''}.jpg`); await T.page.screenshot({ path: f, type: 'jpeg', quality: 78, clip: await T.page.evaluate(IN.box) }); shots++; line('pics.jsonl', { t: nowMs(), f: path.relative(OUT, f).replace(/\\/g, '/'), sp, main: 1, phone: phone ? 1 : 0 }); if (!more) break; } }
      n++; for (let k = 0; k < 120 && !stop; k++) await sleep(1000); } catch (e) { log(`main screen: ${String(e.message).slice(0, 160)}`); T = null; await sleep(5000); } }
  }
  await games(); const now = () => [...G.values()].filter(on), later = () => [...G.values()].filter(x => !on(x) && !fin(x) && x.start - nowMs() < 4 * 36e5 && x.start > nowMs() - 2 * 36e5); log(`${now().length} games on now: ${now().map(x => `${x.sp} ${clockOf(x.g)}`).join(' | ') || 'none'} · ${later().length} to come within four hours`); if (!now().length && !later().length) { log('Nothing to watch.'); return; }
  for (let i = 0; i < NB; i++) await browserAt(i); await Promise.all(now().map(people));
  const jobs = [...Array.from({ length: numbers }, (_, i) => numberer(i)), ...Array.from({ length: Math.max(1, PAGES - numbers - 1) }, async (_, i) => { await sleep(i * 400); return viewer(i); }), boards()];
  let k = 0; while (!stop) { await sleep(20000); await games().catch(() => {}); for (const x of now()) await people(x).catch(() => {}); if (++k % 3 === 0) { const s = gate.stats; log(`${now().length} on · ${shots} pictures · ${cells} numbers · ${(os.totalmem() / GB - freeGb()).toFixed(1)} GB of memory in use · Real: ${s.reads ?? 0} reads for ${s.asked} asked, ${s.e429 || 0} refusals`); } if (Date.now() > endAt || (!now().length && !later().length && [...G.values()].every(x => !x.seen || x.done))) stop = true; }
  await Promise.race([Promise.allSettled(jobs), sleep(45000)]); fs.writeFileSync(path.join(OUT, 'real-reads.json'), JSON.stringify({ ...gate.stats, refused: [...(gate.stats.refused || [])] }, null, 1)); await sheetsOf(await browserAt(0), OUT, log).catch(e => log(`sheets: ${e.message}`)); report(OUT, log);
}
(async () => {
  const base = String(opt('out', path.join(os.homedir(), 'realora-swarm', stamp(new Date())))), OUT = path.resolve(base); if (OUT === ROOT || OUT.startsWith(ROOT + path.sep)) throw new Error('--out must be outside the Realora folder (it holds Real\'s data)');
  if (MODE === 'report') { const D = ARG; await sheetsOf(await browserAt(0), D, console.log); report(D, console.log); }
  else if (MODE === 'replay') { const now0 = Date.now(), speed = +opt('speed', 1); let t0 = 0; const now = () => t0 + (Date.now() - now0) * speed, gate = makeReplay({ REC: path.join(ARG, 'rec'), now }); t0 = opt('from', 0) ? Date.parse(opt('from')) : gate.from + 60000; await run({ gate, OUT, nowMs: now, clock: () => ({ r0: now0, t0, speed }) }); }
  else { const gate = makeGate({ browser: { newPage: async () => (await browserAt(0)).newPage() }, REC: MODE === 'check' ? path.join(os.tmpdir(), 'realora-check') : path.join(OUT, 'rec'), log: console.log });
    if (MODE === 'check') { console.log(`${CORES} cores · ${(os.totalmem() / GB).toFixed(0)} GB of memory, ${FREE.toFixed(0)} GB free → ${PAGES} panels at once (about ${(PAGES * PAGE_GB).toFixed(0)} GB)`); let n = 0; for (const sp of SP) { const r = await gate.get(`/home/${sp}/day/next?cohort=0&day=${eDay(Date.now())}`); if (r.st === 200) n++; } console.log(n ? `Real answers (${n} of ${SP.length} sports). Start it with:  node tools/watch/swarm.js` : 'Real did not answer from this computer.'); }
    else await run({ gate, OUT, nowMs: () => Date.now(), clock: null }); }
  for (const b of browsers) if (b) await b.close().catch(() => {}); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
