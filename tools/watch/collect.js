// One snapshot loop for every game of the games-list watch: GET only, signed out, Real's own signed-out headers borrowed in one page.
// usage: node collect.js probe            — the day lists only (prints the games)
//        node collect.js run              — rounds every 4 minutes until every game in plan.json has been final twice
// Env: WORK (default: this folder), PLAN (default WORK/plan.json), EVERY (ms, default 240000), DAYS ("2026-12-12", Eastern days of the lists)
// Writes WORK/snaps/<sport>_<id>/<name>.<round>.json.gz only when a response changed, and an index.jsonl of {r, at, n, f};
// WORK/daylists/<sport>_<day>.<round>.json.gz every 30 minutes; WORK/collect.log; WORK/collect-stats.json.
const puppeteer = require('puppeteer'); const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const WORK = process.env.WORK || __dirname, MODE = process.argv[2] || 'run';
const PLAN = process.env.PLAN || path.join(WORK, 'plan.json'), EVERY = +process.env.EVERY || 240000;
const DAYS = String(process.env.DAYS || '2026-12-12').split(',');
const SPORTS = String(process.env.SPORTS || 'ncaam,soccer,tennis,nhl').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(path.join(WORK, 'collect.log'), l + '\n'); console.log(l); };
const stats = { req: 0, ok: 0, e429: 0, e401: 0, other: 0, written: 0, bytes: 0, rounds: 0, reloads: 0 };
const saveStats = () => fs.writeFileSync(path.join(WORK, 'collect-stats.json'), JSON.stringify(stats, null, 1));
let b, p, hdr = null, host = 'https://mobileweb.realapp.com';
async function headers() {
  hdr = null; const old = p; p = null; if (old) await old.close().catch(() => {});
  if (p) await p.close().catch(() => {});
  p = await b.newPage(); await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') return r.abort();
    if (!hdr && /realapp\.com\/games\/\d+\//.test(u) && m === 'GET') { hdr = r.headers(); host = new URL(u).origin; } r.continue(); });
  await p.goto(process.env.HDR_PAGE || 'https://www.realapp.com/LRTJcmFOkj0RE', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 20 && !hdr; i++) await sleep(500);
  if (!hdr) throw new Error('no headers');
  hdr = Object.fromEntries(Object.entries(hdr).filter(([k]) => /^real-|content-type|accept/i.test(k) && !/request-token/i.test(k) || /^real-request-token$/i.test(k)));
  stats.reloads++; log(`headers from ${host} (${Object.keys(hdr).join(',')})`);
}
// the pool: two at a time, ~200 ms between starts, a 429 holds every request (10 s → 20 → 40 … 5 min)
let active = 0, lastStart = 0, holdUntil = 0, hold = 0;
// WORK/collect-max: how many reads at a time (default 2; 1 while another collector reads Real too)
let maxAt = 0, maxV = 2; const maxNow = () => { if (Date.now() - maxAt > 20000) { maxAt = Date.now(); try { const [v, from] = fs.readFileSync(path.join(WORK, 'collect-max'), 'utf8').trim().split('@'); maxV = !from || Date.now() >= Date.parse(from) ? Math.max(1, Math.min(2, +v || 2)) : 2; } catch { maxV = 2; } /* ("1@<ISO>": one at a time from then) */ } return maxV; };
// WORK/collect-cut: {"startFrom": ISO, "at": ISO} — from `at` on, games starting at or after `startFrom` are not read any more
const cutOf = g => { try { const c = JSON.parse(fs.readFileSync(path.join(WORK, 'collect-cut'), 'utf8')); return Date.now() >= Date.parse(c.at) && Date.parse(g.start) >= Date.parse(c.startFrom); } catch { return false; } };
const byName = {}; // endpoint kind → { status: count }
const kindOf = u => u.split('?')[0].replace(/\/\d+/g, '/#');
const refused = new Set(); // endpoint kinds Real refuses signed out (401/403 three times) — not asked again
async function get(u) {
  const kd = kindOf(u); if (refused.has(kd)) return { st: 'skipped' };
  for (;;) {
    while (active >= maxNow() || Date.now() < holdUntil || Date.now() - lastStart < 200) await sleep(50);
    active++; lastStart = Date.now(); stats.req++;
    let r;
    try { r = await p.evaluate(async (u, h) => { try { const x = await fetch(u, { method: 'GET', headers: h }); return { st: x.status, t: await x.text() }; } catch (e) { return { st: 0, t: String(e) }; } }, host + u, hdr); }
    catch (e) { r = { st: -1, t: String(e) }; }
    active--;
    const bn = byName[kd] = byName[kd] || {}; bn[r.st] = (bn[r.st] || 0) + 1; stats.byName = byName;
    if ((r.st === 401 || r.st === 403) && (bn[r.st] || 0) >= 3 && !bn[200]) { refused.add(kd); stats.refused = [...refused]; }
    if (r.st === 429) { stats.e429++; hold = Math.min(300000, hold ? hold * 2 : 10000); holdUntil = Date.now() + hold; log(`429 on ${u} — holding ${hold / 1000}s`); continue; }
    if (r.st === 200) { hold = 0; stats.ok++; return r.t; }
    if (r.st === 401 || r.st === 403) stats.e401++; else stats.other++;
    return { st: r.st };
  }
}
const sum = t => crypto.createHash('sha1').update(t).digest('hex');
const last = new Map(); // dir/name → hash
function keep(dir, name, round, t) {
  const d = path.join(WORK, dir); fs.mkdirSync(d, { recursive: true });
  const k = `${dir}/${name}`, h = sum(t);
  if (last.get(k) === h) return false;
  last.set(k, h);
  const f = `${name}.${String(round).padStart(3, '0')}.json.gz`, z = zlib.gzipSync(t);
  fs.writeFileSync(path.join(d, f), z); stats.written++; stats.bytes += z.length;
  fs.appendFileSync(path.join(d, 'index.jsonl'), JSON.stringify({ r: round, at: new Date().toISOString(), n: name, f }) + '\n');
  return true;
}
// what was last kept (a restart picks up where it was)
function primeLast() {
  const root = path.join(WORK, 'snaps'); if (!fs.existsSync(root)) return;
  for (const g of fs.readdirSync(root)) { const ix = path.join(root, g, 'index.jsonl'); if (!fs.existsSync(ix)) continue;
    for (const l of fs.readFileSync(ix, 'utf8').trim().split('\n').filter(Boolean)) { const e = JSON.parse(l); try { last.set(`snaps/${g}/${e.n}`, sum(zlib.gunzipSync(fs.readFileSync(path.join(root, g, e.f))).toString())); } catch {} } }
}
async function dayLists(round) {
  const out = {};
  for (const s of SPORTS) for (const d of DAYS) {
    const t = await get(`/home/${s}/day/next?cohort=0&day=${d}`);
    if (typeof t !== 'string') { log(`day list ${s} ${d}: ${t.st}`); continue; }
    keep('daylists', `${s}_${d}`, round, t); try { out[`${s}_${d}`] = JSON.parse(t); } catch {}
  }
  return out;
}
const isFinal = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
(async () => {
  const proxy = process.env.HTTPS_PROXY || '';
  b = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
  await headers();
  if (MODE === 'probe') {
    const L = await dayLists(0);
    for (const [k, j] of Object.entries(L)) { const gs = (j.content && j.content.games) || []; console.log(`== ${k}: ${gs.length} games`);
      for (const x of gs) console.log([x.id, x.dateTime, x.status, x.awayTeam && x.awayTeam.key, '@', x.homeTeam && x.homeTeam.key, x.awayPlayer ? x.awayPlayer.lastName + ' v ' + (x.homePlayer || {}).lastName : '', x.competition && (x.competition.name || x.competition.key) || x.league || '', x.awayTeamId, x.homeTeamId, x.season].join(' ')); }
    saveStats(); await b.close(); return;
  }
  primeLast();
  const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  const games = plan.lists.flatMap(l => l.games).filter((g, i, a) => a.findIndex(x => x.sport === g.sport && x.id === g.id) === i);
  const st = Object.fromEntries(games.map(g => [`${g.sport}_${g.id}`, { fin: 0, team: false, done: false }]));
  const ST = path.join(WORK, 'collect-state.json'); if (fs.existsSync(ST)) Object.assign(st, JSON.parse(fs.readFileSync(ST, 'utf8')));
  let round = +(process.env.ROUND || 0), dayAt = 0;
  if (!process.env.ROUND && fs.existsSync(path.join(WORK, 'collect-round'))) round = +fs.readFileSync(path.join(WORK, 'collect-round'), 'utf8') + 1;
  for (;;) {
    const t0 = Date.now(); stats.rounds++;
    if (fs.existsSync(path.join(WORK, 'stop-collect'))) break;
    if (stats.rounds > 1) await headers().catch(e => log('headers: ' + e.message)); // (the borrowed request token goes stale in minutes for /stats: fresh ones each round — one page load)
    if (Date.now() - dayAt >= 30 * 60000) { await dayLists(round); dayAt = Date.now(); }
    let live = 0, open = 0, before = stats.req, okBefore = stats.ok;
    await Promise.all(games.map(async g => {
      const k = `${g.sport}_${g.id}`, s = st[k]; if (s.done) return; if (cutOf(g)) { if (!s.cut) { s.cut = true; log(`${k} cut — not read any more (collect-cut)`); } return; } open++;
      const gp = `/games/${g.id}/sport/${g.sport}`, dir = `snaps/${k}`;
      let G = null; const lt = await get(`${gp}/light`);
      if (typeof lt === 'string') { keep(dir, 'light', round, lt); try { G = JSON.parse(lt).game; } catch {} }
      const startMs = Date.parse(g.start), near = Date.now() > startMs - 100 * 60000 || (G && G.status !== 'scheduled');
      if (round === 0 || near || round % 4 === 0) { const f = await get(`${gp}/feed?version=2&view=all&viewFrame=default`); if (typeof f === 'string') { keep(dir, 'feed', round, f); if (!G) try { G = JSON.parse(f).game; } catch {} }
        const pl = await get(`${gp}/players`); if (typeof pl === 'string') keep(dir, 'players', round, pl); }
      if (G && G.status !== 'scheduled' || round === 0 || near) { const s2 = await get(`${gp}/stats`); if (typeof s2 === 'string') keep(dir, 'stats', round, s2); }
      if (G && G.status !== 'scheduled') { live++; const pls = await get(`${gp}/plays`); if (typeof pls === 'string') keep(dir, 'plays', round, pls); }
      if (!s.team) { // once: the teams' pages the reading asks for
        const season = G && G.season;
        for (const t of [g.a, g.h]) { if (!t) continue; const tp = `/teams/${t}/sport/${g.sport}`;
          for (const [n, u] of [['team', tp], ['seasonfeed', `${tp}/seasonfeed?season=${season}`], ['schedule', `${tp}/schedule?season=${season}`], ['recentgames', `${tp}/recentgames`], ['roster', `${tp}/roster/stats?gameId=${g.id}`]]) {
            const x = await get(u); if (typeof x === 'string') keep(`teams/${g.sport}_${t}`, n, round, x); } }
        if (g.sport === 'tennis' && G) for (const pid of [G.awayPlayerId, G.homePlayerId]) { if (!pid) continue; const pp = `/players/${pid}/sport/tennis`;
          for (const [n, u] of [['player', pp], ['seasonfeed', `${pp}/seasonfeed`]]) { const x = await get(u); if (typeof x === 'string') keep(`players/tennis_${pid}`, n, round, x); } }
        s.team = true;
      }
      if (isFinal(G)) { s.fin++; if (s.fin >= 2) { s.done = true; log(`${k} final twice — its reads stop`); } }
    }));
    fs.writeFileSync(ST, JSON.stringify(st)); fs.writeFileSync(path.join(WORK, 'collect-round'), String(round));
    log(`round ${round}: ${open} open, ${live} in play, ${stats.req - before} GETs in ${Math.round((Date.now() - t0) / 1000)}s · total ${stats.req} · 429s ${stats.e429} · 401/403 ${stats.e401} · other ${stats.other} · ${(stats.bytes / 1e6).toFixed(1)} MB kept`);
    saveStats();
    if (stats.ok === okBefore && stats.req > before) { await headers(); } // (nothing answered this round: the borrowed headers again)
    if (Object.values(st).every(s => s.done)) { log('every game final twice — done'); break; }
    round++;
    const wait = EVERY - (Date.now() - t0); if (wait > 0) await sleep(wait);
  }
  saveStats(); await b.close();
})().catch(e => { log('CRASH ' + (e && e.stack || e)); process.exit(1); });
