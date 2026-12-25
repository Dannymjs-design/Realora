// Backfill of finished games from Real itself, signed out, GET only, in Real's own shapes (the panel's schema):
//   1. each sport's past day lists (/home/{sport}/day/next?cohort=0&day=YYYY-MM-DD) over this season to yesterday;
//   2. for the chosen finals, the game's whole feed (/games/{id}/sport/{s}/feed?version=2&view=all&viewFrame=default — every play
//      with its score, period and clock) and its final box (/games/{id}/sport/{s}/stats);
//   3. each side's schedule, this season and last (/teams/{tid}/sport/{s}/schedule?season=…) — the free look's own read, for as-of priors.
// Real's signed-out headers borrowed from one page load (collect.js's way), refreshed every 150 s and on a 401 / 403; two at a time,
// 300 ms between starts, a 429 holds everything (10 s doubling to 5 min). Resumable: a file already kept is never asked again.
// usage: WORK=<your data folder> node tools/replay/fetch.js [days|games|sched|all|boxes] [sport,…] [--from=YYYY-MM-DD] [--to=YYYY-MM-DD] [--target=N] [--dry]
// It writes only under WORK/bf (gzipped answers, as Real sent them) — never into the repository. GET only: a non-GET from the page is aborted.
// ANOTHER FOLDER (1.79.0 — a fresh holdout): BF=<folder> writes there and only there (its own `_chosen.json`, schedules, log). Then --from and
//   --to must be given, and the finals chosen are the ones of those (Eastern) days, whatever other day lists the folder holds (seed.js puts the
//   older backfill's there, with its earlier boxes and last season's schedules, so they aren't read again).
//   A backfill already split (split/*.json) takes no new day: its chosen games, so its TUNE and HOLD, would change — refused unless --into.
// READ AGAIN: a day list on disk with a game not over yet, and a side's schedule of this season older than its newest chosen game's start (the
//   games since would be missing from the priors). Everything else on disk is never asked twice.
// boxes: the final boxes (/stats) alone of every final the folder's day lists name in the range — for the priors where the chosen games are a
//   sample (soccer: a third of its finals are on disk).
// --dry: no request and no file: what would be read, counted from what is on disk (the games of a day are known once its list is read).
// SHUT GAMES (held.js): a shut day's list is not read and a shut final not chosen, unless --rule=<file> names a written rule that covers them. With one, day
//   lists and boxes up to its last day may be read — what was known before —, and only the games it covers are chosen.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
if (require.main !== module) throw new Error('tools/replay/fetch.js is a command: node tools/replay/fetch.js … (it reads Real when run)');
const OUT = require('./work').bf(), HELD = require('./held').here().check(); // (WORK checked first — before puppeteer is loaded; then the rule, where one is given)
const DRY = process.argv.includes('--dry'), puppeteer = DRY ? null : require('puppeteer');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The defaults are the 2026-27 season to Dec 18 2026 (each sport's own start); --from=YYYY-MM-DD / --to=YYYY-MM-DD move every sport's range
// (each a date: the range from the day after the backfill you have to yesterday is the usual call), --target=N the finals chosen a sport (evenly by date when more are listed).
const OPT = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const POS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const RANGE0 = { nba: ['2026-10-20', '2026-12-18'], nhl: ['2026-10-06', '2026-12-18'], ncaam: ['2026-11-02', '2026-12-18'], ncaaw: ['2026-11-02', '2026-12-18'], nfl: ['2026-09-09', '2026-12-18'], ncaaf: ['2026-08-27', '2026-12-18'], soccer: ['2026-08-14', '2026-12-18'] };
const DAY = /^\d{4}-\d{2}-\d{2}$/, OWN = !process.env.BF, stop = m => { console.error(`fetch.js: ${m}`); process.exit(2); };
for (const k of ['from', 'to']) if (k in OPT && !DAY.test(OPT[k])) stop(`--${k}=${OPT[k]} is no date (YYYY-MM-DD)`);
if (!OWN && !(OPT.from && OPT.to)) stop('BF names another folder: say which days with --from=YYYY-MM-DD --to=YYYY-MM-DD (the defaults are the first backfill\'s season)');
const RANGE = Object.fromEntries(Object.entries(RANGE0).map(([s, [a, z]]) => [s, [OPT.from || a, OPT.to || z]]));
const TARGET = Object.fromEntries(Object.keys(RANGE0).map(s => [s, +OPT.target > 0 ? +OPT.target : 600]));
const PHASE = POS[0] || 'all', SPORTS = (POS[1] || Object.keys(RANGE).join(',')).split(',');
if (!/^(days|games|sched|all|boxes)$/.test(PHASE)) stop(`no such phase: ${PHASE} (days, games, sched, all, boxes)`); for (const s of SPORTS) if (!RANGE[s]) stop(`no such sport: ${s} (${Object.keys(RANGE).join(', ')})`);
const LOG = path.join(OUT, 'log.txt'), log = m => { const l = `${new Date().toISOString().slice(11, 19)} ${m}`; console.log(l); if (!DRY) { fs.mkdirSync(OUT, { recursive: true }); fs.appendFileSync(LOG, l + '\n'); } };
const st = { req: 0, ok: 0, e429: 0, e4: 0, other: 0, hdr: 0 };
let b, p, hdr = null, hdrAt = 0, host = 'https://mobileweb.realapp.com';
async function headers() {
  if (!b) { b = await puppeteer.launch({ args: ['--no-sandbox'] }); }
  if (p) await p.close().catch(() => {});
  p = await b.newPage(); await p.setRequestInterception(true); hdr = null;
  p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') return r.abort();
    if (!hdr && /realapp\.com\/games\/\d+\//.test(u) && m === 'GET') { hdr = Object.fromEntries(Object.entries(r.headers()).filter(([k]) => /^real-|accept/i.test(k))); host = new URL(u).origin; } r.continue(); });
  await p.goto('https://www.realapp.com/LRTJcmFOkj0RE', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 40 && !hdr; i++) await sleep(500);
  if (!hdr) throw new Error('no headers'); hdrAt = Date.now(); st.hdr++;
}
let active = 0, lastStart = 0, holdUntil = 0, hold = 0, refreshing = null;
async function fresh() { if (Date.now() - hdrAt > 150000 && !refreshing) { refreshing = headers().finally(() => { refreshing = null; }); } if (refreshing) await refreshing; }
async function get(u) {
  for (let tries = 0; ; tries++) {
    await fresh();
    while (active >= 2 || Date.now() < holdUntil || Date.now() - lastStart < 300 || refreshing) await sleep(40);
    active++; lastStart = Date.now(); st.req++;
    let r; try { r = await p.evaluate(async (u, h) => { try { const x = await fetch(u, { method: 'GET', headers: h }); return { st: x.status, t: await x.text() }; } catch (e) { return { st: 0, t: String(e) }; } }, host + u, hdr); } catch (e) { r = { st: -1, t: String(e) }; }
    active--;
    if (r.st === 200) { hold = 0; st.ok++; return r.t; }
    if (r.st === 429) { st.e429++; hold = Math.min(300000, hold ? hold * 2 : 10000); holdUntil = Date.now() + hold; log(`429 ${u} — hold ${hold / 1000}s`); continue; }
    if ((r.st === 401 || r.st === 403) && tries < 1) { st.e4++; hdrAt = 0; continue; }
    if ((r.st === 0 || r.st === -1 || r.st >= 500) && tries < 2) { st.other++; await sleep(2000); continue; }
    st.other++; return null;
  }
}
const put = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, zlib.gzipSync(t)); };
const has = f => fs.existsSync(f), { etDay } = require('./held');
const readGz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'));
const days = (a, z) => { const out = []; for (let t = Date.parse(a + 'T12:00:00Z'); t <= Date.parse(z + 'T12:00:00Z'); t += 86400000) out.push(new Date(t).toISOString().slice(0, 10)); return out; };
async function runPool(jobs) { let i = 0; await Promise.all([0, 1].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { log('job: ' + e.message); } } })); }
const fin = g => g && (g.isClosed === true || /^(final|closed|complete)/i.test(String(g.status || '')));
const OFF = /postpon|cancel|abandon|forfeit|suspend/i;
/** A day list kept with a game not over yet (read while its day was still on): read again. */
const dayDone = (f, sport) => { let j; try { j = readGz(f); } catch { return false; } return !((j.content && j.content.games) || []).some(g => g && g.sport === sport && !fin(g) && !OFF.test(String(g.status || ''))); };
const inRange = (sport, f) => !(OPT.from || OPT.to) || (d => d >= RANGE[sport][0] && d <= RANGE[sport][1])(f.slice(0, 10)); // (a range given: the finals of its days only, whatever other day lists are there)
function finalsOf(sport) {
  const dir = path.join(OUT, 'days', sport); if (!has(dir)) return [];
  const all = new Map();
  for (const f of fs.readdirSync(dir)) { if (!inRange(sport, f)) continue; let j; try { j = readGz(path.join(dir, f)); } catch { continue; } for (const g of (j.content && j.content.games) || []) if (g && g.sport === sport && fin(g) && g.awayTeamId != null && g.homeTeamId != null) all.set(g.id, g); }
  return [...all.values()].sort((x, y) => Date.parse(x.dateTime) - Date.parse(y.dateTime));
}
const heldOf = g => ({ id: g.id, at: g.dateTime }), known = (s, d) => { const z = HELD.upTo(s); return z != null && d <= z; }; // (a rule's last day in a sport: up to it a result may be read as what was known before)
function choose(sport) {
  const L = HELD.open(sport, finalsOf(sport), { get: heldOf, many: true }), n = TARGET[sport]; if (L.length <= n) return L;
  const out = []; for (let k = 0; k < n; k++) out.push(L[Math.floor((k * L.length) / n)]); return out;
}
const chosenRow = g => ({ id: g.id, at: g.dateTime, a: g.awayTeamId, h: g.homeTeamId, ak: g.awayTeam && g.awayTeam.key, hk: g.homeTeam && g.homeTeam.key, s: g.season, sa: g.awayTeamScore, sh: g.homeTeamScore, conf: g.conference || null, st: g.seasonType });
const schedStale = (f, newest) => fs.statSync(f).mtimeMs < newest; // (this season's schedule read before the side's newest chosen game began: the games since are not in it)
(async () => {
  if ((PHASE === 'days' || PHASE === 'all') && !('into' in OPT)) for (const s of SPORTS) { // (a split backfill takes no new day)
    if (!has(path.join(OUT, 'split', `${s}.json`))) continue; const add = days(...RANGE[s]).filter(d => !has(path.join(OUT, 'days', s, `${d}.json.gz`)));
    if (add.length) stop(`${OUT} is split already (split/${s}.json) and ${add[0]}${add.length > 1 ? ` … ${add[add.length - 1]}` : ''} would add ${s} games to it, changing its TUNE and HOLD — give a holdout its own folder (BF=<folder>), or --into`);
  }
  if (!DRY) { fs.mkdirSync(OUT, { recursive: true }); await headers(); } log(`${DRY ? 'DRY — nothing read: ' : 'start '}${PHASE} ${SPORTS.join(',')}${DRY ? '' : ` via ${host}`} → ${OUT}`);
  const tick = DRY ? null : setInterval(() => log(`… ${JSON.stringify(st)}`), 60000);
  const run = async (what, jobs) => { log(`${what}: ${jobs.length} ${what === 'days' ? 'to read' : 'reads'}`); st.plan = (st.plan || 0) + jobs.length; if (!DRY) await runPool(jobs); };
  if (PHASE === 'days' || PHASE === 'all') {
    const jobs = [], shut = {}, isOpen = (s, d) => known(s, d) || !HELD.no(s, { day: d }) || ((shut[s] = shut[s] || []).push(d), false), D = SPORTS.map(s => [s, days(...RANGE[s]).filter(d => isOpen(s, d))]);
    for (const [s, L] of Object.entries(shut)) log(`${s}: ${L.length} shut day${L.length > 1 ? 's' : ''} not read (${L[0]}${L.length > 1 ? ` … ${L[L.length - 1]}` : ''}) — ${HELD.no(s, { day: L[0] })}`); if (Object.keys(shut).length && D.every(([, L]) => !L.length)) stop('every day asked for is shut');
    for (const [s, L] of D) for (const d of L) { const f = path.join(OUT, 'days', s, `${d}.json.gz`); if (!has(f) || !dayDone(f, s)) jobs.push(async () => { const t = await get(`/home/${s}/day/next?cohort=0&day=${d}`); if (t) put(f, t); }); }
    await run('days', jobs);
    for (const s of SPORTS) log(`${s}: ${finalsOf(s).length} finals listed`);
  }
  if (PHASE === 'games' || PHASE === 'all') {
    const jobs = [];
    for (const s of SPORTS) { const C = choose(s); log(`${s}: ${C.length} chosen`); if (!DRY) { fs.mkdirSync(path.join(OUT, 'games', s), { recursive: true }); fs.writeFileSync(path.join(OUT, 'games', s, '_chosen.json'), JSON.stringify(C.map(chosenRow))); }
      for (const g of C) for (const [kind, u] of [['feed', `/games/${g.id}/sport/${s}/feed?version=2&view=all&viewFrame=default`], ['stats', `/games/${g.id}/sport/${s}/stats`]]) { const f = path.join(OUT, 'games', s, `${g.id}.${kind}.json.gz`); if (!has(f)) { const j = async () => { const t = await get(u); if (t) put(f, t); }; j.sp = s; jobs.push(j); } } }
    // interleave sports so a long sport doesn't hold the others back
    { const by = {}; for (const j of jobs) (by[j.sp] = by[j.sp] || []).push(j); const L = Object.values(by), out = []; for (let i = 0; L.some(x => i < x.length); i++) for (const x of L) if (i < x.length) out.push(x[i]); jobs.length = 0; jobs.push(...out); } await run('games', jobs);
  }
  if (PHASE === 'boxes') { // (the final boxes of every listed final, for the priors — named in _earlier.json, never chosen)
    const jobs = [];
    for (const s of SPORTS) { const L = finalsOf(s).filter(g => known(s, etDay(g.dateTime)) || !HELD.no(s, heldOf(g))), fE = path.join(OUT, 'games', s, '_earlier.json'); let E = []; try { E = JSON.parse(fs.readFileSync(fE, 'utf8')); } catch { /* none yet */ } const by = new Map(E.map(g => [String(g.id), g])); for (const g of L) if (!by.has(String(g.id))) by.set(String(g.id), chosenRow(g));
      if (!DRY) { fs.mkdirSync(path.dirname(fE), { recursive: true }); fs.writeFileSync(fE, JSON.stringify([...by.values()].sort((x, y) => Date.parse(x.at) - Date.parse(y.at)))); }
      for (const g of L) { const f = path.join(OUT, 'games', s, `${g.id}.stats.json.gz`); if (!has(f)) jobs.push(async () => { const t = await get(`/games/${g.id}/sport/${s}/stats`); if (t) put(f, t); }); } }
    await run('boxes', jobs);
  }
  if (PHASE === 'sched' || PHASE === 'all') {
    const jobs = [], seen = new Set();
    for (const s of SPORTS) { let C = []; if (DRY) C = choose(s).map(chosenRow); else try { C = JSON.parse(fs.readFileSync(path.join(OUT, 'games', s, '_chosen.json'), 'utf8')); } catch { continue; }
      const newest = {}; for (const g of C) for (const tid of [g.a, g.h]) { const k = `${tid}_${g.s}`, t = Date.parse(g.at); if (Number.isFinite(t) && !(newest[k] > t)) newest[k] = t; }
      for (const g of C) for (const tid of [g.a, g.h]) for (const season of [g.s, g.s - 1]) { const k = `${s}/${tid}_${season}`; if (seen.has(k)) continue; seen.add(k); const f = path.join(OUT, 'sched', s, `${tid}_${season}.json.gz`); if (!has(f) || (season === g.s && schedStale(f, newest[`${tid}_${season}`] || 0))) jobs.push(async () => { const t = await get(`/teams/${tid}/sport/${s}/schedule?season=${season}`); if (t) put(f, t); }); } }
    await run('sched', jobs);
  }
  if (DRY) { log(`${st.plan || 0} GETs in all, for the day lists on disk`); return; }
  clearInterval(tick); log(`done ${JSON.stringify(st)}`); await b.close();
})().catch(e => { log('fatal ' + e.stack); process.exit(1); });
