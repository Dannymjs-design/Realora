// Backfill of finished games from Real itself, signed out, GET only, in Real's own shapes (the panel's schema):
//   1. each sport's past day lists (/home/{sport}/day/next?cohort=0&day=YYYY-MM-DD) over this season to yesterday;
//   2. for the chosen finals, the game's whole feed (/games/{id}/sport/{s}/feed?version=2&view=all&viewFrame=default — every play
//      with its score, period and clock) and its final box (/games/{id}/sport/{s}/stats);
//   3. each side's schedule, this season and last (/teams/{tid}/sport/{s}/schedule?season=…) — the free look's own read, for as-of priors.
// Real's signed-out headers borrowed from one page load (collect.js's way), refreshed every 150 s and on a 401 / 403; two at a time,
// 300 ms between starts, a 429 holds everything (10 s doubling to 5 min). Resumable: a file already kept is never asked again.
// usage: WORK=<your data folder> node tools/replay/fetch.js [days|games|sched|all] [sport,…] [--from=YYYY-MM-DD] [--to=YYYY-MM-DD] [--target=N]
// It writes only under WORK/bf (gzipped answers, as Real sent them) — never into the repository. GET only: a non-GET from the page is aborted.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
if (require.main !== module) throw new Error('tools/replay/fetch.js is a command: node tools/replay/fetch.js … (it reads Real when run)');
const OUT = require('./work').bf(); // (WORK checked first — before puppeteer is loaded)
const puppeteer = require('puppeteer');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The defaults are the 2026-27 season to Dec 18 2026 (each sport's own start); --from=YYYY-MM-DD / --to=YYYY-MM-DD move every sport's range
// (each a date: the range from the day after the backfill you have to yesterday is the usual call), --target=N the finals chosen a sport (evenly by date when more are listed).
const OPT = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const POS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const RANGE0 = { nba: ['2026-10-20', '2026-12-18'], nhl: ['2026-10-06', '2026-12-18'], ncaam: ['2026-11-02', '2026-12-18'], ncaaw: ['2026-11-02', '2026-12-18'], nfl: ['2026-09-09', '2026-12-18'], ncaaf: ['2026-08-27', '2026-12-18'], soccer: ['2026-08-14', '2026-12-18'] };
const RANGE = Object.fromEntries(Object.entries(RANGE0).map(([s, [a, z]]) => [s, [OPT.from || a, OPT.to || z]]));
const TARGET = Object.fromEntries(Object.keys(RANGE0).map(s => [s, +OPT.target > 0 ? +OPT.target : 600]));
const PHASE = POS[0] || 'all', SPORTS = (POS[1] || Object.keys(RANGE).join(',')).split(',');
const LOG = path.join(OUT, 'log.txt'), log = m => { const l = `${new Date().toISOString().slice(11, 19)} ${m}`; console.log(l); fs.appendFileSync(LOG, l + '\n'); };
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
const has = f => fs.existsSync(f);
const readGz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'));
const days = (a, z) => { const out = []; for (let t = Date.parse(a + 'T12:00:00Z'); t <= Date.parse(z + 'T12:00:00Z'); t += 86400000) out.push(new Date(t).toISOString().slice(0, 10)); return out; };
async function runPool(jobs) { let i = 0; await Promise.all([0, 1].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { log('job: ' + e.message); } } })); }
const fin = g => g && (g.isClosed === true || /^(final|closed|complete)/i.test(String(g.status || '')));
function finalsOf(sport) {
  const dir = path.join(OUT, 'days', sport); if (!has(dir)) return [];
  const all = new Map();
  for (const f of fs.readdirSync(dir)) { let j; try { j = readGz(path.join(dir, f)); } catch { continue; } for (const g of (j.content && j.content.games) || []) if (g && g.sport === sport && fin(g) && g.awayTeamId != null && g.homeTeamId != null) all.set(g.id, g); }
  return [...all.values()].sort((x, y) => Date.parse(x.dateTime) - Date.parse(y.dateTime));
}
function choose(sport) {
  const L = finalsOf(sport), n = TARGET[sport]; if (L.length <= n) return L;
  const out = []; for (let k = 0; k < n; k++) out.push(L[Math.floor((k * L.length) / n)]); return out;
}
(async () => {
  await headers(); log(`start ${PHASE} ${SPORTS.join(',')} via ${host}`);
  const tick = setInterval(() => log(`… ${JSON.stringify(st)}`), 60000);
  if (PHASE === 'days' || PHASE === 'all') {
    const jobs = []; for (const s of SPORTS) for (const d of days(...RANGE[s])) { const f = path.join(OUT, 'days', s, `${d}.json.gz`); if (!has(f)) jobs.push(async () => { const t = await get(`/home/${s}/day/next?cohort=0&day=${d}`); if (t) put(f, t); }); }
    log(`days: ${jobs.length} to read`); await runPool(jobs);
    for (const s of SPORTS) log(`${s}: ${finalsOf(s).length} finals listed`);
  }
  if (PHASE === 'games' || PHASE === 'all') {
    const jobs = [];
    for (const s of SPORTS) { const C = choose(s); log(`${s}: ${C.length} chosen`); fs.mkdirSync(path.join(OUT, 'games', s), { recursive: true }); fs.writeFileSync(path.join(OUT, 'games', s, '_chosen.json'), JSON.stringify(C.map(g => ({ id: g.id, at: g.dateTime, a: g.awayTeamId, h: g.homeTeamId, ak: g.awayTeam && g.awayTeam.key, hk: g.homeTeam && g.homeTeam.key, s: g.season, sa: g.awayTeamScore, sh: g.homeTeamScore, conf: g.conference || null, st: g.seasonType }))));
      for (const g of C) for (const [kind, u] of [['feed', `/games/${g.id}/sport/${s}/feed?version=2&view=all&viewFrame=default`], ['stats', `/games/${g.id}/sport/${s}/stats`]]) { const f = path.join(OUT, 'games', s, `${g.id}.${kind}.json.gz`); if (!has(f)) { const j = async () => { const t = await get(u); if (t) put(f, t); }; j.sp = s; jobs.push(j); } } }
    // interleave sports so a long sport doesn't hold the others back
    { const by = {}; for (const j of jobs) (by[j.sp] = by[j.sp] || []).push(j); const L = Object.values(by), out = []; for (let i = 0; L.some(x => i < x.length); i++) for (const x of L) if (i < x.length) out.push(x[i]); jobs.length = 0; jobs.push(...out); } log(`games: ${jobs.length} reads`); await runPool(jobs);
  }
  if (PHASE === 'sched' || PHASE === 'all') {
    const jobs = [], seen = new Set();
    for (const s of SPORTS) { let C = []; try { C = JSON.parse(fs.readFileSync(path.join(OUT, 'games', s, '_chosen.json'), 'utf8')); } catch { continue; }
      for (const g of C) for (const tid of [g.a, g.h]) for (const season of [g.s, g.s - 1]) { const k = `${s}/${tid}_${season}`; if (seen.has(k)) continue; seen.add(k); const f = path.join(OUT, 'sched', s, `${tid}_${season}.json.gz`); if (!has(f)) jobs.push(async () => { const t = await get(`/teams/${tid}/sport/${s}/schedule?season=${season}`); if (t) put(f, t); }); } }
    log(`sched: ${jobs.length} reads`); await runPool(jobs);
  }
  clearInterval(tick); log(`done ${JSON.stringify(st)}`); await b.close();
})().catch(e => { log('fatal ' + e.stack); process.exit(1); });
