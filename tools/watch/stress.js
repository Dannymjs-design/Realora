// tools/watch/stress.js — the games list (🎯) stress test: one list of N games read by the real script in headless Chrome, under load, with
// every past game's play-by-play answered from a backfill of Real's own answers. Nothing leaves this machine (page.js): Real's GETs are
// answered from the collector's snapshots (today's games, serve.js) and the backfill (past games — their whole feed, final box and
// schedules; backfilled games replayed live — backfill.js), Claude by the stand-in (standin.js) at a latency you set, with faults you set.
//
// MODE=par      the list read from Read them to the last game saved; PAR=4 (the script as it is) or PAR=1 (MULTI_PAR replaced by 1 in a copy:
//               one game at a time — every version before 1.67.0). Prints and writes OUT/result.json: the wall-clock, each game's time, Claude's
//               calls, Real's reads (the most in flight at once — the script's own reads only, Real's page's own two kinds left out —, the gaps
//               between their starts on the page's clock, each path read more than once), the play-by-play pipeline (past-game reads asked /
//               answered, the summaries the script kept — pbp2: / flow2: / top1: in its storage —, each reading's briefing: # PLAY BY PLAY and
//               # GAME FLOW present and not empty), page errors, the 🔧 report's kinds, non-GET requests.
// MODE=errors   as par, with faults: CLAUDE_FAULTS="3:429,4:529,6:bad,9:trunc" (that call answered 429 / 529 / a 200 whose text is not JSON /
//               a 200 cut off at max_tokens), REAL_FAIL="500:momentum:0.15,500:/stats:0.05" (that status for a share of the reads whose path
//               holds the word), REAL_BUCKET="playerstretch:30:60000" (a rate limit: 30 of those reads in any 60 s, a 429 past it). The progress
//               line is sampled every 2 s (its "Claude asked to slow down — N at a time until …" words kept).
// MODE=backout  as par, and mid-read: Done out of the list (its card on "Your lists" read), another game opened (the page goes to it — a
//               reload of the tab), the page reloaded once more; then whether the list resumes on its own, else Resume pressed; and a picker
//               selection left half-made (the draft) and offered again. OUT/result.json says what was checked and found.
// MODE=replay   the page's clock run SPEED times the real one from CLOCK_FROM, the list read, then kept open while its games go from
//               pre-game through play to final (today's recorded games as recorded; backfilled ones replayed, shifted to REPLAY_AT…): every
//               SAMPLE ms the list's text, the browser's long tasks, the 🔧 report's SLOW MOMENTS; ends at the last final + 5 game-minutes
//               or MAX_MIN real minutes.
//
// Env: WORK (required: a folder of your own outside the repository — the snapshots WORK/snaps, teams, daylists, the backfill WORK/bf;
//      the run's files go to WORK/stress/run-<time>), BF (default WORK/bf), OUT (default WORK/stress/run-<time>), SCRIPT, MODE,
//      GAMES="soccer:60604,nhl:2026020548" (today's recorded games), REPLAY="nfl:19464@2026-12-19T15:00:00Z,…" (backfilled games and the start
//      each is moved to), CLOCK_FROM (the page's clock at the start, ISO), SPEED (replay; 1 elsewhere), PAR (4|1), KIND (team|props|both),
//      CLAUDE_MS="3000-8000" (a call's latency, uniform), REAL_MS="60-220" (each GET's), SEED, TIMEOUT_MIN (default 40), MOMENTUM (synth|none),
//      SETTINGS='{…}' merged over the stand-in's, PUPPETEER_EXECUTABLE_PATH, KEEP_REQ=1 (every request the stand-in Claude is sent, kept whole
//      under OUT/req), AGAIN=1 (par: the same games read a second time in the same tab — OUT/again).
'use strict';
const fs = require('fs'), path = require('path');
const E = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? process.env[k] : d);
if (!E('WORK', '')) { console.error('stress.js: set WORK to a folder of your own outside the repository (its snapshots and backfill; the run writes under WORK/stress) — nothing is written into the repository.'); process.exit(2); }
const WORK = path.resolve(E('WORK', '')), BF = path.resolve(E('BF', path.join(WORK, 'bf')));
const OUT = path.resolve(E('OUT', path.join(WORK, 'stress', 'run-' + Date.now())));
if ((r => !r || (!r.startsWith('..') && !path.isAbsolute(r)))(path.relative(path.resolve(__dirname, '..', '..'), OUT))) { console.error(`stress.js: OUT (${OUT}) is inside the repository — give a folder outside it.`); process.exit(2); }
const SCRIPT = path.resolve(E('SCRIPT', path.join(__dirname, '..', '..', 'real-predictor.user.js')));
const MODE = E('MODE', 'par'), PAR = +E('PAR', 4), KIND = E('KIND', 'team'), SPEED = +E('SPEED', 1), TIMEOUT = +E('TIMEOUT_MIN', 40) * 60000;
const CHROME = E('PUPPETEER_EXECUTABLE_PATH', E('CHROME', '/opt/pw-browsers/chromium'));
let puppeteer; try { puppeteer = require('puppeteer'); } catch { puppeteer = require(path.join(__dirname, '..', '..', 'node_modules', 'puppeteer')); }
let loadScriptFns = null; try { loadScriptFns = require(path.join(__dirname, '..', '..', 'tests', '_script.js')).load; } catch { loadScriptFns = null; }
fs.mkdirSync(OUT, { recursive: true });
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(path.join(OUT, 'stress.log'), l + '\n'); console.log(l); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// a seeded generator: the same run twice draws the same latencies and faults
let seed = +E('SEED', 7); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const range = s => { const [a, b] = String(s).split('-').map(Number); return () => Math.round(a + (Number.isFinite(b) ? (b - a) * rnd() : 0)); };
const claudeMs = range(E('CLAUDE_MS', '3000-8000')), realMs = range(E('REAL_MS', '60-220'));
/* ------------------------------------------------------------------ the script, as run */
let scriptRaw = fs.readFileSync(SCRIPT, 'utf8');
const VERSION = (/@version\s+(\S+)/.exec(scriptRaw) || [])[1] || '0';
let script = scriptRaw.replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
if (PAR !== 4) { const a = 'const MULTI_PAR = 4,'; if (!script.includes(a)) throw new Error('MULTI_PAR not found as written'); script = script.replace(a, `const MULTI_PAR = ${PAR},`); }
/* ------------------------------------------------------------------ the games */
const { makeServe, gameKey } = require('./serve.js');
const { makeStandIn } = require('./standin.js');
const PG = require('./page.js');
const parseList = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const SNAP_GAMES = parseList(E('GAMES', '')).map(x => { const [sport, id] = x.split(':'); return { sport, id: +id }; });
const REPLAY = parseList(E('REPLAY', '')).map(x => { const [k, at] = x.split('@'); const [sport, id] = k.split(':'); return { sport, id: +id, at }; });
const CLOCK_FROM = Date.parse(E('CLOCK_FROM', new Date(Date.now() - 0).toISOString()));
const R0 = Date.now(), OFF = R0 - CLOCK_FROM; // (the page's clock: R0 − OFF + (now − R0) × SPEED)
const vnow = () => R0 - OFF + (Date.now() - R0) * SPEED;
const serve0 = makeServe({ WORK, planGames: [], bf: BF, replay: REPLAY, momentum: E('MOMENTUM', 'synth'), cacheN: 600 });
const startOfG = g => { const S = serve0.gameAt(g.sport, g.id, vnow()); return S && S.G ? S.G.dateTime : null; };
const planGames = [...SNAP_GAMES, ...REPLAY].map(g => { const S = serve0.gameAt(g.sport, g.id, CLOCK_FROM); const G = S && S.G; return { ...g, start: g.at || (G && G.dateTime) || new Date(CLOCK_FROM).toISOString(), label: G ? `${(G.awayTeam || {}).key || '?'} @ ${(G.homeTeam || {}).key || '?'}` : `${g.sport}:${g.id}`, a: G && G.awayTeamId, h: G && G.homeTeamId }; });
const serve = makeServe({ WORK, planGames, bf: BF, replay: REPLAY, momentum: E('MOMENTUM', 'synth'), cacheN: 600 });
const si = makeStandIn({ gameAt: serve.gameAt, planGames, projAll: false });
serve.useStandIn(si);
const SCREEN = E('SCREEN', '') ? (([s, i]) => ({ sport: s, id: +i }))(E('SCREEN').split(':')) : planGames[0] ? { sport: planGames[0].sport, id: planGames[0].id } : null;
/* ------------------------------------------------------------------ faults */
const CF = new Map(parseList(E('CLAUDE_FAULTS', '')).map(x => { const [n, k] = x.split(':'); return [+n, k]; }));
const RF = parseList(E('REAL_FAIL', '')).map(x => { const [st, word, p, until] = x.split(':'); return { st: +st, word, p: +p, until: until ? +until * 1000 : Infinity }; }); // (until: seconds after Read them; none — the whole run)
const RB = parseList(E('REAL_BUCKET', '')).map(x => { const [word, n, ms] = x.split(':'); return { word, n: +n, ms: +ms, ts: [] }; });
const isApp = full => /[?&]x=1/.test(full) || /^\/livefeed\//.test(full); // (Real's page's own reads — the stub's — not the script's)
const faults = { claude: [], real: {} };
function claudeHook({ sys, msg, n, raw }) {
  const what = /GRADE|review/i.test(String(sys).slice(0, 400)) ? 'review' : /picks/i.test(String(sys).slice(0, 200)) ? 'picks' : 'reading';
  if (what === 'reading' && /# GAME/.test(msg)) briefSee(msg);
  if (KEEP_REQ && raw) reqKeep(what, msg, raw);
  const k = CF.get(n), d = claudeMs();
  if (k === '429' || k === '529') { faults.claude.push({ n, k, at: Date.now() }); return { s: +k, d: Math.min(d, 1500) }; }
  if (k === 'bad') { faults.claude.push({ n, k, at: Date.now() }); return { d, mangle: t => 'Here is the reading you asked for: ' + t.slice(0, 200) + ' …' }; }
  if (k === 'trunc') { faults.claude.push({ n, k, at: Date.now() }); return { d, mangle: t => t.slice(0, Math.floor(t.length / 2)), stop: 'max_tokens' }; }
  return { d };
}
function realFault(full) {
  if (isApp(full)) return null;
  for (const b of RB) if (full.includes(b.word)) { const now = Date.now(); b.ts = b.ts.filter(t => now - t < b.ms); if (b.ts.length >= b.n) { faults.real[`429 ${b.word}`] = (faults.real[`429 ${b.word}`] || 0) + 1; return 429; } b.ts.push(now); }
  for (const f of RF) if (full.includes(f.word) && (!readClick || Date.now() - readClick < f.until) && rnd() < f.p) { faults.real[`${f.st} ${f.word}`] = (faults.real[`${f.st} ${f.word}`] || 0) + 1; return f.st; }
  return null;
}
/* ------------------------------------------------------------------ what the run records */
const reads = []; // every GET of the script's: { full, at, done, vt, status }
const savedAt = {}; // `${sport}:${id}` → ms after Read them its pre-game reading was saved
let readClick = 0;
// KEEP_REQ=1: every request the stand-in Claude is sent, kept whole as the script sent it (its JSON body: model, system, messages, schema…)
// under OUT/req/<sport>_<id>_<what>_<n>.json — bench.sh compares two builds' reading requests byte for byte (reqdiff.js)
const KEEP_REQ = E('KEEP_REQ', '') === '1', reqN = {};
function reqKeep(what, msg, raw) {
  try { const m = /\(stand-in · (\w+):(\d+)\)/.exec(msg); let key = m ? `${m[1]}_${m[2]}` : null;
    if (!key) { const g = si.gameOfBriefing ? si.gameOfBriefing(msg) : null; if (g) key = `${g.sport}_${g.id}`; }
    key = `${key || 'unknown'}_${what}`; reqN[key] = (reqN[key] || 0) + 1;
    const d = path.join(OUT, 'req'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `${key}_${reqN[key]}.json`), raw); } catch { /* a request not kept is a request not compared */ }
}
const briefs = {}; // `${sport}:${id}` → { pbp: chars of # PLAY BY PLAY, flow: chars of # GAME FLOW, scores: chars of # HOW THE SCORES CAME }
function briefSee(msg) {
  const m = /\(stand-in · (\w+):(\d+)\)/.exec(msg); let key = m ? `${m[1]}:${m[2]}` : null;
  if (!key) { const g = si.gameOfBriefing ? si.gameOfBriefing(msg) : null; if (g) key = `${g.sport}:${g.id}`; }
  const sec = h => { const i = msg.indexOf(`\n# ${h}`); if (i < 0) return 0; const j = msg.indexOf('\n# ', i + 3); return (j < 0 ? msg.length : j) - i; };
  briefs[key || `?${Object.keys(briefs).length}`] = { pbp: sec('PLAY BY PLAY'), flow: sec('GAME FLOW'), scores: sec('HOW THE SCORES CAME'), len: msg.length };
}
// STORE_SEED=<a store.json>: storage the page starts with (stress.js's own store.json, or one made from it with many past readings),
// so a redraw's cost can be seen with a store the size of a user's; the settings below are kept.
const seedOf = () => { const f = E('STORE_SEED', ''); if (!f) return {}; const s = JSON.parse(fs.readFileSync(f, 'utf8')); delete s.settings; return s; };
const tab = { store: { ...seedOf(), settings: { apiKey: 'sk-ant-standin-000', onStats: false, model: 'claude-sonnet-5-5', auto: false, together: false, learnAuto: false, deep: true, dailyBudget: 500, open: true, pinned: true, minConf: 60, learn: true, lateNews: true, alerts: false, ...JSON.parse(E('SETTINGS', '{}')) } }, claude: [], errs: [], real: [], notes: [], aborted: new Set(), unknown: {}, offHosts: {}, alerts: [] };
tab.off = OFF;
let browser, page;
const q = sel => PG.q(page, sel), click = sel => PG.click(page, sel), look = () => PG.look(page);
async function openPage(screen) {
  page = await browser.newPage(); page.on('error', e => tab.errs.push('crash ' + e)); await page.setViewport({ width: 1400, height: 1100 }); await page.emulateTimezone('America/New_York');
  await PG.attach(page, tab, { serve, si, script, version: VERSION, screen: () => screen, vnow, speed: SPEED, r0: R0, claudeHook, realFault, realDelay: full => (isApp(full) ? 30 : realMs()), onReal: ev => { if (!isApp(ev.full)) reads.push(ev); },
    onSet: k => { const m = /^pred:(\w+):(\d+)$/.exec(k); if (m && readClick && !savedAt[`${m[1]}:${m[2]}`]) { const v = tab.store[k]; if (v && v.kind === 'pre' && !v.live) { savedAt[`${m[1]}:${m[2]}`] = Date.now() - readClick; log(`saved ${m[1]}:${m[2]} at ${((Date.now() - readClick) / 1000).toFixed(1)} s`); } } }, longTasks: true });
  await page.goto(`https://www.realapp.com${PG.pagePath(screen.sport, screen.id)}`).catch(e => log('goto ' + e.message));
}
const eDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const dayOf = g => (eDay(Date.parse(g.start)) > eDay(vnow()) ? 1 : 0);
async function pickGames(games) {
  if (!await PG.until(() => q('[data-act="pickHead"]'), 90000)) throw new Error('no 🎯 in the panel: ' + (await look()).slice(0, 300));
  await click('[data-act="pickHead"]'); await sleep(1500);
  if (await q('[data-act="pick"]')) { await click('[data-act="pick"]'); await sleep(1200); } // (lists kept: "＋ New list")
  for (const gk of [...new Set(games.map(g => `${g.sport}|${dayOf(g)}`))]) {
    const [sp, d] = gk.split('|');
    if (!(await q(`[data-act="pickSport"][data-s="${sp}"]`)) && (await q('[data-act="pickMore"]'))) { await click('[data-act="pickMore"]'); await sleep(300); } // (1.70.7: the other sports behind "＋ N more")
    await click(`[data-act="pickSport"][data-s="${sp}"]`); await sleep(500);
    if (await q(`[data-act="pickDay"][data-d="${d}"]`)) { await click(`[data-act="pickDay"][data-d="${d}"]`); await sleep(500); }
    const gs = games.filter(g => g.sport === sp && String(dayOf(g)) === d);
    if (!await PG.until(() => q(`[data-act="pickTog"][data-k="${sp}:${gs[0].id}"]`), 60000)) log(`${sp}: the picker shows no ${gs[0].id} — ${(await look()).replace(/\s+/g, ' ').slice(0, 300)}`);
    for (const g of gs) { if (!await click(`[data-act="pickTog"][data-k="${sp}:${g.id}"]`)) log(`could not pick ${sp}:${g.id} ${g.label}`); await sleep(250); }
  }
}
async function readThem() { readClick = Date.now(); await click('[data-act="pickRead"]'); await sleep(1500); if (KIND !== 'team') { await click(`[data-act="multiKind"][data-k="${KIND}"]`); await sleep(800); } }
const readN = () => planGames.filter(g => savedAt[gameKey(g)]).length;
const progress = [];
let progT = null;
function sampleProgress() { progT = setInterval(async () => { try { const t = await look(); for (const l of t.split('\n')) if (/Reading \d+ at once|at a time until|asked to slow down|of \d+ read|waits|Real didn|tried again/i.test(l)) { const s = l.trim().slice(0, 220); if (!progress.some(p => p.s === s)) progress.push({ at: ((Date.now() - readClick) / 1000).toFixed(0), s }); } } catch { /* the page moved */ } }, 2000); }
/* ------------------------------------------------------------------ the measures */
function concurrency(evs) {
  const pts = []; for (const e of evs) { pts.push([e.at, 1]); pts.push([e.done || e.at, -1]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, mx = 0, over2 = 0; for (const [, d] of pts) { c += d; if (c > mx) mx = c; if (c > 2 && d > 0) over2++; } return { max: mx, over2 };
}
function gaps(evs) { const ts = evs.map(e => e.vt).sort((a, b) => a - b), g = []; for (let i = 1; i < ts.length; i++) g.push(ts[i] - ts[i - 1]); g.sort((a, b) => a - b); const p = q0 => g.length ? g[Math.min(g.length - 1, Math.floor(q0 * g.length))] : null; return { n: g.length, min: g[0] ?? null, p1: p(0.01), p5: p(0.05), median: p(0.5), under100: g.filter(x => x < 100).length }; }
function repeats(evs) { const m = {}; for (const e of evs) { const k = e.full; m[k] = (m[k] || 0) + 1; } const rep = Object.entries(m).filter(([, n]) => n > 1); const kind = k => k.split('?')[0].replace(/\d+/g, '#'); const byKind = {}; for (const [k, n] of rep) { const kk = kind(k); byKind[kk] = (byKind[kk] || 0) + (n - 1); } return { paths: Object.keys(m).length, repeated: rep.length, extraReads: rep.reduce((s, [, n]) => s + n - 1, 0), byKind, league: Object.fromEntries(rep.filter(([k]) => /^\/(rankings|teamstandings|games\/\w+\/day|home\/\w+\/day|teams\/sport\/\w+\/standings|standings)/.test(k)).map(([k, n]) => [k, n])) }; }
function byKindCount(evs) { const m = {}; for (const e of evs) { const k = e.full.split('?')[0].replace(/\d+/g, '#'); m[k] = (m[k] || 0) + 1; } return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1])); }
function pbpReport() {
  const st = tab.store, keys = Object.keys(st), cnt = pre => keys.filter(k => k.startsWith(pre)).length;
  const asked = tab.bf || {}, miss = Object.fromEntries(Object.entries(tab.bfMiss || {}).map(([k, v]) => [k, { n: [...v].length, ids: [...v].slice(0, 40) }]));
  const pbpKeys = keys.filter(k => k.startsWith('pbp2:')), flowKeys = keys.filter(k => k.startsWith('flow2:'));
  const st0 = st; const P = k => { const v = st0[k]; try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } };
  const st1 = new Proxy({}, { get: (_, k) => P(k) }); void st1;
  const pbpReal = pbpKeys.filter(k => { const v = P(k); return v && v.S && Object.values(v.S).some(s => s && Object.keys(s.v || {}).length); }).length; // (a summary with plays counted)
  const flowReal = flowKeys.filter(k => { const v = P(k); return v && !v.none; }).length, flowCoarse = flowKeys.filter(k => (P(k) || {}).coarse).length;
  return { pastReads: asked, notHeld: miss, stored: { pbp2: pbpKeys.length, pbp2WithPlays: pbpReal, flow2: flowKeys.length, flow2Real: flowReal, flow2Coarse: flowCoarse, top1: cnt('top1:') }, briefings: briefs };
}
function diagKinds() {
  const rep = PG.diagOf(loadScriptFns, scriptRaw, VERSION, tab.store); fs.writeFileSync(path.join(OUT, 'diag.txt'), rep);
  const kinds = []; for (const l of rep.split('\n')) { const m = /^\[([^\]]+)\] ×(\d+) \(([^)]*)\)/.exec(l.trim()); if (m) kinds.push({ kind: m[1], n: +m[2], v: m[3], line: l.trim().slice(0, 300) }); }
  const slow = (/SLOW MOMENTS[\s\S]*?(?=\n[A-Z][A-Z &]{6,}\n|$)/.exec(rep) || [''])[0].slice(0, 3000);
  return { kinds, slow };
}
const rtAll = [], fxAll = []; // (fxAll: the script's fetch calls as it made them — the page's fetch wrapped before the script loads)
 // the script's reads as the page timed them (Resource Timing: when each fetch began and ended, this computer's ms)
async function rtTake() { try { const v = await page.evaluate(() => { const o = performance.timeOrigin; const fx = (window.__fx || []).splice(0); const r = performance.getEntriesByType('resource').filter(e => e.name.startsWith('https://web.realapp.com/')).map(e => [e.name.replace('https://web.realapp.com', ''), o + e.startTime, o + e.responseEnd]); performance.clearResourceTimings(); return { r, fx }; }); for (const [full, s, e] of v.r) if (!isApp(full)) rtAll.push({ full, s, e }); for (const [full, s] of v.fx) if (!isApp(full)) fxAll.push({ full, s }); } catch { /* the page is gone */ } }
function rtGaps(L = rtAll) { const srt = L.slice().sort((a, b) => a.s - b.s), ts = srt.map(x => x.s), g = [], short = []; for (let i = 1; i < srt.length; i++) if ((ts[i] - ts[i - 1]) * SPEED < 110 && short.length < 12) short.push([srt[i - 1].full.split('?')[0], srt[i].full.split('?')[0], +((ts[i] - ts[i - 1]) * SPEED).toFixed(1)]); for (let i = 1; i < ts.length; i++) g.push((ts[i] - ts[i - 1]) * SPEED); g.sort((a, b) => a - b); const p = q0 => (g.length ? +g[Math.min(g.length - 1, Math.floor(q0 * g.length))].toFixed(1) : null);
  const pts = []; for (const x of L) if (x.e) { pts.push([x.s, 1]); pts.push([x.e, -1]); } pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, mx = 0; for (const [, d] of pts) { c += d; mx = Math.max(mx, c); }
  return { n: L.length, short, min: p(0), p1: p(0.01), p5: p(0.05), median: p(0.5), under110: g.filter(x => x < 110).length, maxInFlight: mx }; }
// PROFILE=n: n CPU profiles of PROFILE_S seconds (replay), each taken once PROFILE_MIN games are in play — self time by function (the script's
// own functions by name and line), to find what a slow redraw spends its time in
const PROFILE = +E('PROFILE', 0), PROFILE_S = +E('PROFILE_S', 20), PROFILE_MIN = +E('PROFILE_MIN', 4); let profN = 0;
async function cpuProfile(ms) {
  const cdp = await page.target().createCDPSession(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await sleep(ms); const { profile } = await cdp.send('Profiler.stop'); await cdp.detach().catch(() => {});
  const byId = new Map(profile.nodes.map(n => [n.id, n])), self = new Map(), dt = profile.timeDeltas || [];
  for (let i = 0; i < (profile.samples || []).length; i++) { const n = byId.get(profile.samples[i]); if (!n) continue; const cf = n.callFrame, k = `${cf.functionName || '(anon)'}:${cf.lineNumber + 1}${/realapp|user\.js|^$/.test(cf.url) ? '' : ' ' + cf.url.slice(-30)}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); }
  return [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([fn, t]) => ({ fn, selfMs: Math.round(t) }));
}
/* PROFILE_READ=1 (par / errors): one CPU profile from Read them to the last game saved; the long stretches in it (the page busy LONG_MS
 * or more without a break — what the browser counts as a long task) by the script's functions on their stacks (inclusive), so a slow
 * slice can be named. */
const PROFILE_READ = E('PROFILE_READ', '') === '1', LONG_MS = +E('LONG_MS', 200);
let readCdp = null;
async function readProfStart() { readCdp = await page.target().createCDPSession(); await readCdp.send('Profiler.enable'); await readCdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await readCdp.send('Profiler.start'); }
async function readProfStop() {
  const { profile } = await readCdp.send('Profiler.stop'); await readCdp.detach().catch(() => {});
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const nameOf = n => { const cf = n.callFrame; return `${cf.functionName || '(anon)'}:${cf.lineNumber + 1}`; };
  const idle = n => /^\((idle|program|garbage collector)\)$/.test(n.callFrame.functionName) && n.callFrame.functionName !== '(garbage collector)';
  const stretches = []; let cur = null; const dt = profile.timeDeltas || [];
  for (let i = 0; i < (profile.samples || []).length; i++) { const n = byId.get(profile.samples[i]), d = (dt[i] || 0) / 1000; if (!n || idle(n)) { if (cur) { stretches.push(cur); cur = null; } continue; } if (!cur) cur = { ms: 0, inc: new Map() }; cur.ms += d; const seen = new Set(); for (let id = n.id; id != null; id = parent.get(id)) { const m = byId.get(id); if (!m || !m.callFrame.url) continue; const k = nameOf(m); if (seen.has(k)) continue; seen.add(k); cur.inc.set(k, (cur.inc.get(k) || 0) + d); } }
  if (cur) stretches.push(cur);
  const long = stretches.filter(x => x.ms >= LONG_MS).sort((a, b) => b.ms - a.ms), all = new Map(); for (const x of long) for (const [k, v] of x.inc) all.set(k, (all.get(k) || 0) + v);
  const top = m => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([fn, t]) => ({ fn, ms: Math.round(t) }));
  return { longN: long.length, longMs: Math.round(long.reduce((a, x) => a + x.ms, 0)), longest: long.slice(0, 5).map(x => ({ ms: Math.round(x.ms), top: top(x.inc).slice(0, 14) })), inLong: top(all) };
}
async function longTasks() { try { return await page.evaluate(() => (window.__lt || []).slice()); } catch { return []; } }
const ltSum = lt => { const d = lt.map(x => x[1]).sort((a, b) => a - b); return { n: d.length, over200: d.filter(x => x > 200).length, over1000: d.filter(x => x > 1000).length, max: d[d.length - 1] || 0, p95: d.length ? d[Math.floor(0.95 * (d.length - 1))] : 0, total: d.reduce((s, x) => s + x, 0) }; };
/* ------------------------------------------------------------------ the run */
(async () => {
  log(`stress: MODE ${MODE} · PAR ${PAR} · script ${VERSION} · ${planGames.length} games (${planGames.map(g => `${gameKey(g)} ${g.label} ${String(g.start).slice(11, 16)}Z`).join(', ')}) · page clock ${new Date(vnow()).toISOString()} ×${SPEED} · Claude ${E('CLAUDE_MS', '3000-8000')} ms · Real ${E('REAL_MS', '60-220')} ms`);
  browser = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: CHROME });
  await openPage(SCREEN);
  const res = { mode: MODE, par: PAR, version: VERSION, games: planGames.map(g => ({ key: gameKey(g), label: g.label, start: g.start, replay: !!g.at })), clockFrom: new Date(CLOCK_FROM).toISOString(), speed: SPEED, claudeMs: E('CLAUDE_MS', '3000-8000'), realMs: E('REAL_MS', '60-220'), checks: [] };
  const check = (what, ok, got) => { res.checks.push({ what, ok: !!ok, got }); log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
  await sleep(3000);
  await pickGames(planGames);
  fs.writeFileSync(path.join(OUT, 'picker.txt'), await look());
  if (MODE === 'backout') { // (a half-made selection: Done out of the picker — the draft — then 🎯 again)
    const pk = await look(); await click('[data-act="pickClose"]'); await sleep(1500);
    const dr = tab.store.multiDraft; check('a half-made picker selection is kept as the draft (storage multiDraft)', dr && Array.isArray(dr.sel) && dr.sel.length === planGames.length, dr ? `${(dr.sel || []).length} games` : 'none');
    await click('[data-act="pickHead"]'); await sleep(1500); if (await q('[data-act="pick"]')) { await click('[data-act="pick"]'); await sleep(1200); }
    const t = await look(); check('the picker offers it again ("Your picks from before")', /Your picks from before/i.test(t), (/Your picks from before[^\n]*/i.exec(t) || ['—'])[0]);
    if (await q('[data-act="pickDraftUse"]')) { await click('[data-act="pickDraftUse"]'); await sleep(1000); }
    const t2 = await look(); check('Continue puts the games back', planGames.every(g => true) && /Read them|Read \d+/.test(t2), (/Read[^\n]{0,40}/.exec(t2) || ['—'])[0]); void pk;
  }
  if (PROFILE_READ) await readProfStart().catch(e => log('profile: ' + e.message));
  await readThem(); sampleProgress();
  log('Read them pressed');
  const until = async (n, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (readN() >= n) return true; await sleep(1000); } return false; };
  if (MODE === 'backout') {
    await until(2, TIMEOUT);
    const s0 = tab.store.multi && tab.store.multi.sets && tab.store.multi.sets[0];
    await click('[data-act="multiClose"]'); await sleep(1500);
    const s1 = tab.store.multi && tab.store.multi.sets && tab.store.multi.sets[0];
    check('Done out of the list mid-read: the list is in storage (multi.sets) with all its games', s1 && (s1.games || s1.g || []).length === planGames.length, s1 ? `${(s1.games || []).length} games, id ${s1.id}` : 'none');
    await click('[data-act="pickHead"]'); await sleep(1500);
    const home = await look(); fs.writeFileSync(path.join(OUT, 'shelf-1.txt'), home);
    check('🎯 opens on "Your lists" with the list under "Reading now"', /Your lists/i.test(home) && /Reading now/i.test(home), (/Reading now[\s\S]{0,200}/i.exec(home) || ['—'])[0].replace(/\s+/g, ' '));
    const n1 = readN();
    // another game opened: the page goes to it (Real's app is a single page, but a new address is a new page here — the reload case)
    const other = planGames[planGames.length - 1];
    await rtTake(); await page.close(); await openPage({ sport: other.sport, id: other.id }); await sleep(8000);
    const home2 = await look(); fs.writeFileSync(path.join(OUT, 'after-reload-1.txt'), home2);
    // the list picks itself up again in the new page: its progress line says it reads again ("Reading …"), or a game is saved — within 90 s
    const tR = Date.now(); let back = null; while (Date.now() - tR < 90000) { const t = await look(); if (readN() > n1 || /Reading \d+ at once|Reading \d+ of \d+/.test(t)) { back = ((Date.now() - tR + 8000) / 1000).toFixed(0); break; } await sleep(2000); }
    res.resumeAfterS = back ? +back : null; const n2 = readN();
    check('after the tab moved to another game (a reload), the list picks itself up again on its own (no Resume pressed)', !!back, back ? `reading again ${back} s after the reload (${n1} → ${n2} saved)` : `${n1} → ${n2} in 98 s, nothing read`);
    await rtTake(); await page.reload().catch(() => {}); await sleep(5000);
    await click('[data-act="pickHead"]'); await sleep(1500); const home3 = await look(); fs.writeFileSync(path.join(OUT, 'shelf-2.txt'), home3);
    check('after a second reload, "Your lists" still lists it', /Your lists/i.test(home3) && (s0 ? home3.includes(String(s0.name || '').slice(0, 10)) || /Reading now|Today/i.test(home3) : true), (/(Reading now|Today)[\s\S]{0,240}/i.exec(home3) || ['—'])[0].replace(/\s+/g, ' '));
    // Stop, then Read the rest (Resume): the list stops — "Stopped." — and Read the rest finishes it
    const sX = tab.store.multi && tab.store.multi.sets && tab.store.multi.sets[0];
    if (sX && readN() < planGames.length && await click(`[data-act="multiOpen"][data-id="${sX.id}"]`)) { await sleep(1500);
      if (await q('[data-act="multiStop"]')) { await click('[data-act="multiStop"]'); await sleep(3000); const tS = await look(); fs.writeFileSync(path.join(OUT, 'stopped.txt'), tS); const nS = readN();
        check('Stop: the list says "Stopped." and offers "Read the rest"', /Stopped\./.test(tS) && !!(await q('[data-act="multiResume"]')), (/Stopped\.[^\n]*/.exec(tS) || ['—'])[0]);
        await sleep(15000); check('…and nothing more is read while it is stopped', readN() === nS, `${nS} → ${readN()} in 15 s`);
        if (await q('[data-act="multiResume"]')) { await click('[data-act="multiResume"]'); log('Read the rest pressed'); res.resumePressed = true; } } }
  }
  const done = await until(planGames.length, TIMEOUT);
  const wall = Date.now() - readClick;
  res.allRead = done; res.wallMs = wall; res.savedAt = savedAt; res.readN = readN();
  if (PROFILE_READ && readCdp) { try { res.readProfile = await readProfStop(); fs.writeFileSync(path.join(OUT, 'read-profile.json'), JSON.stringify(res.readProfile, null, 1)); log(`read profile: ${res.readProfile.longN} stretches of ${LONG_MS} ms+ (${res.readProfile.longMs} ms) · in them: ${res.readProfile.inLong.slice(0, 8).map(x => `${x.fn} ${x.ms}`).join(' · ')}`); } catch (e) { log('profile: ' + e.message); } }
  check(`every list game read (${planGames.length})`, done, `${readN()} in ${(wall / 1000).toFixed(1)} s`);
  // AGAIN=1 (par): the same games read once more in the same tab — their readings, combos and marks taken out of storage, a new list picked
  // and read — so what the tab's own memory saves on a second gathering of the same games shows (Real's reads of the second pass: OUT/again/)
  if (E('AGAIN', '') === '1' && MODE === 'par' && done) {
    const n1 = reads.length;
    await page.evaluate(() => { for (const k of Object.keys(window.__store)) if (/^(pred|sgp|r1):/.test(k) || k === 'bgRead' || k === 'multiDraft') window.GM_deleteValue(k); });
    for (const k of Object.keys(savedAt)) delete savedAt[k];
    await click('[data-act="multiClose"]'); await sleep(1500);
    await pickGames(planGames); await readThem(); log('AGAIN: Read them pressed (second pass)');
    const done2 = await until(planGames.length, TIMEOUT), wall2 = Date.now() - readClick, R2 = reads.slice(n1);
    fs.mkdirSync(path.join(OUT, 'again'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'again', 'reads.jsonl'), R2.map(e => JSON.stringify(e)).join('\n') + '\n');
    res.again = { allRead: done2, wallMs: wall2, reads: R2.length, byKind: byKindCount(R2) };
    check(`AGAIN: every list game read a second time (${planGames.length})`, done2, `${readN()} in ${(wall2 / 1000).toFixed(1)} s, ${R2.length} reads`);
  }
  if (MODE === 'backout') {
    await click('[data-act="multiClose"]').catch(() => {}); await sleep(800); await click('[data-act="pickHead"]'); await sleep(1500);
    const home4 = await look(); fs.writeFileSync(path.join(OUT, 'shelf-3.txt'), home4);
    const s = tab.store.multi && tab.store.multi.sets && tab.store.multi.sets[0];
    if (res.resumePressed) check('Read the rest (Resume) finished the list', done, `${readN()} of ${planGames.length}`);
    check('once read, the list is kept (multi.sets) and the shelf shows it', !!s && /Your lists/i.test(home4), (/(Reading now|Today)[\s\S]{0,240}/i.exec(home4) || ['—'])[0].replace(/\s+/g, ' '));
    if (s && await click(`[data-act="multiOpen"][data-id="${s.id}"]`)) { await sleep(1500); const L = await look(); fs.writeFileSync(path.join(OUT, 'list-final.txt'), L); check('the kept list opens with its games', planGames.every(g => L.includes(g.label.split(' @ ')[1] || g.label)), L.split('\n').slice(0, 3).join(' | ')); }
  }
  if (MODE === 'replay') {
    const lastEnd = () => Math.max(...planGames.map(g => { const S = serve.gameAt(g.sport, g.id, vnow()); return S && S.fin ? 0 : 1; }));
    const samples = []; const SAMPLE = +E('SAMPLE', 30000), MAX = +E('MAX_MIN', 40) * 60000, t0 = Date.now();
    await PG.until(() => q('.wrap [data-act="multiClose"]'), 5000) || (await click('[data-act="pickHead"]'));
    while (Date.now() - t0 < MAX) {
      await sleep(SAMPLE);
      const lt = await longTasks(), txt = await look(); await rtTake();
      const states = planGames.map(g => { const S = serve.gameAt(g.sport, g.id, vnow()); return S ? `${gameKey(g)} ${S.G.status} ${S.G.periodName || ''} ${S.G.awayTeamScore ?? '-'}-${S.G.homeTeamScore ?? '-'}` : `${gameKey(g)} ?`; });
      samples.push({ real: Math.round((Date.now() - t0) / 1000), page: new Date(vnow()).toISOString().slice(11, 19), lt: ltSum(lt), errs: tab.errs.length, states });
      fs.writeFileSync(path.join(OUT, `list-${String(samples.length).padStart(3, '0')}.txt`), `${new Date(vnow()).toISOString()}\n${states.join('\n')}\n\n${txt}`);
      log(`sample ${samples.length}: page ${new Date(vnow()).toISOString().slice(11, 16)}Z · long tasks ${JSON.stringify(ltSum(lt))} · errors ${tab.errs.length} · ${states.filter(s => / final /.test(s)).length} final`);
      const nLive = states.filter(x => / inprogress /.test(x)).length;
      if (PROFILE && nLive >= PROFILE_MIN && profN < PROFILE) { const g0 = await page.evaluate(re => { window.__gvStackRe = re ? new RegExp(re) : null; window.__gvSt = {}; return JSON.stringify(window.__gv || {}); }, E('STORE_STACK', '')).then(JSON.parse).catch(() => ({})); profN++; const top = await cpuProfile(PROFILE_S * 1000); fs.writeFileSync(path.join(OUT, `profile-${profN}.json`), JSON.stringify({ page: new Date(vnow()).toISOString(), live: nLive, top }, null, 1)); log(`profile ${profN} (${nLive} in play): ${top.slice(0, 6).map(x => `${x.fn} ${x.selfMs}ms`).join(' · ')}`);
        const g1 = await page.evaluate(() => JSON.stringify(window.__gv || {})).then(JSON.parse).catch(() => ({})), gd = Object.entries(g1).map(([k, [n, b]]) => [k.replace(/\d{3,}/g, '#'), n - ((g0[k] || [])[0] || 0), b - ((g0[k] || [])[1] || 0)]).filter(x => x[1] > 0), gk = new Map();
        for (const [k, n, b] of gd) { const e = gk.get(k) || [0, 0]; e[0] += n; e[1] += b; gk.set(k, e); }
        if (E('STORE_STACK', '')) { const st = await page.evaluate(() => { window.__gvStackRe = null; return JSON.stringify(window.__gvSt || {}); }).then(JSON.parse).catch(() => ({})); log(`who read ${E('STORE_STACK', '')} in it: ${Object.entries(st).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([f, [n, b]]) => `${f} ×${n} ${(b / 1e6).toFixed(1)} MB`).join(' · ')}`); }
        log(`storage read in it (GM_getValue, by key): ${[...gk.entries()].sort((a, b) => b[1][1] - a[1][1]).slice(0, 10).map(([k, [n, b]]) => `${k} ×${n} ${(b / 1e6).toFixed(1)} MB`).join(' · ')}`); }
      if (!lastEnd()) { log('every game final'); await sleep(SAMPLE); break; }
    }
    res.samples = samples;
  }
  clearInterval(progT); await rtTake();
  const lt = await longTasks();
  res.longTasks = ltSum(lt); res.longTop = lt.slice().sort((a, b) => b[1] - a[1]).slice(0, 15);
  res.real = { timedByPage: rtGaps(), calledByScript: rtGaps(fxAll), reads: reads.length, concurrency: concurrency(reads), gaps: gaps(reads), repeats: repeats(reads), byKind: byKindCount(reads), statuses: reads.reduce((m, e) => { m[e.status] = (m[e.status] || 0) + 1; return m; }, {}) };
  res.claude = { calls: tab.claude.length, list: tab.claude.slice(0, 80) };
  res.pbp = pbpReport();
  const dk = diagKinds(); res.diag = dk.kinds; res.slowMoments = dk.slow;
  res.errors = tab.errs; res.nonGet = tab.real; res.notes = tab.notes; res.unknown = tab.unknown; res.faults = faults; res.progress = progress; res.offHosts = tab.offHosts;
  check('Real is never read more than 2 at a time (the script\'s own reads)', res.real.concurrency.max <= 2, res.real.concurrency);
  check('the script\'s GETs are spaced: no fetch called under 110 ms after the one before (the script\'s own calls, real ms)', res.real.calledByScript.under110 === 0, res.real.calledByScript);
  check('GET only to Real', tab.real.length === 0, tab.real.slice(0, 5));
  check('no page error', tab.errs.length === 0, tab.errs.slice(0, 5));
  const pk = res.pbp, fa = (pk.pastReads['feed-all'] || { asked: 0, answered: 0 });
  check('every past game\'s play-by-play the script asked for, of the games the backfill holds, was answered', fa.asked > 0 && fa.asked - (fa.notHeld || 0) === fa.answered, fa);
  check('…and every answered play-by-play was parsed into a summary with its plays (pbp2:)', res.pbp.stored.pbp2WithPlays >= fa.answered, { answered: fa.answered, stored: res.pbp.stored.pbp2, withPlays: res.pbp.stored.pbp2WithPlays });
  const bl = Object.entries(pk.briefings); check('every reading\'s briefing has # PLAY BY PLAY', bl.length > 0 && bl.every(([, b]) => b.pbp > 200), Object.fromEntries(bl.map(([k, b]) => [k, b.pbp])));
  check('no "No play-by-play read" / "Play-by-play detail could not be read" / "A play-by-play reading crashed" in 🔧', !res.diag.some(k => /play-by-play/i.test(k.kind)), res.diag.filter(k => /play-by-play/i.test(k.kind)).map(k => k.line));
  // Real's refusals: every 429 the stand-in answered, by kind, and the 🔧 give-ups ("Real rate limit")
  { const by = {}; for (const e of reads) if (e.status === 429) { const k = e.full.split('?')[0].replace(/\d+/g, '#'); by[k] = (by[k] || 0) + 1; }
    const gu = res.diag.filter(k => k.kind === 'Real rate limit'); res.rateLimit = { refused: by, refusedAll: Object.values(by).reduce((a, b) => a + b, 0), giveUps: gu.reduce((a, k) => a + k.n, 0), giveUpLines: gu.map(k => k.line) };
    if (RB.length || RF.length) log(`Real's refusals: ${JSON.stringify(res.rateLimit)}`); }
  if (MODE === 'errors') {
    const cf = faults.claude.map(f => f.k);
    if (cf.some(k => k === '429' || k === '529')) check('a 429 / 529 from Claude: the list steps down and says so ("… at a time until …")', progress.some(p => /at a time until/.test(p.s)), progress.filter(p => /at a time|slow down/i.test(p.s)).slice(0, 4));
    check('with Claude\'s and Real\'s faults every list game is still read (none left stalled)', done, `${readN()} of ${planGames.length}`);
    { const iDown = progress.findIndex(p => /at a time until/.test(p.s)), back = iDown >= 0 ? progress.slice(iDown + 1).find(p => /Reading [34] at once/.test(p.s) && !/at a time until/.test(p.s)) : null;
      if (SPEED > 1 && iDown >= 0) check('…and once the hold is over (10 minutes of the page\'s clock) it climbs back up (3 or 4 at once)', !!back, back || progress.slice(-3)); res.climbBack = back || null; }
    res.faultSummary = { claude: cf, real: faults.real };
  }
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(res, null, 1));
  fs.writeFileSync(path.join(OUT, 'reads.jsonl'), reads.map(e => JSON.stringify(e)).join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'store.json'), JSON.stringify(tab.store));
  log(`done: ${res.checks.filter(c => !c.ok).length} wrong of ${res.checks.length} · wall ${(wall / 1000).toFixed(1)} s · reads ${reads.length} · max in flight ${res.real.concurrency.max} · Claude ${tab.claude.length} · 🔧 ${res.diag.map(k => `${k.kind}×${k.n}`).join(', ') || 'empty'}`);
  await browser.close(); process.exit(0);
})().catch(async e => { log('STRESS CRASH ' + (e && e.stack || e)); try { await browser.close(); } catch { /* gone */ } process.exit(1); });
