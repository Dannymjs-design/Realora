// One snapshot loop for every game of a watch: GET only, signed out, Real's own signed-out headers borrowed in one page.
// usage: node collect.js probe            — the day lists only (prints the games; keeps them in WORK/daylists for plan.js)
//        node collect.js run              — rounds every 75 s until every game in plan.json has been final twice
//        node collect.js reads            — no request at all: the GETs each round would make over the plan's days, by the rules below
// Env: WORK (default: this folder), PLAN (default WORK/plan.json), EVERY (ms, default 75000: a round — a game in play or within 100 minutes
//      of its start is read every round; 240000 before, which skipped scoring runs, power plays, red cards and empty nets),
//      SLOW (ms, default 240000: a game further off, not in play — and a final's second look — read no more often than this, as before),
//      HDR_EVERY (ms, default 240000: the borrowed signed-out headers taken again from one page load at most this often — every round before),
//      DAYS (Eastern days of the day lists — default: the plan's days; probe: today and tomorrow, Eastern), SPORTS (default: the plan's)
//      TEAM_LEAD (hours, default 8: a game's teams' pages are read once, this long before its start — fresh for that game)
//      FAR (hours, default 6: a game further off than this has its feed read every 8th of its reads; nearer, every 4th; from 100 min, every round)
// Rounds never overlap: a round that takes longer than EVERY is followed by the next at once (it logs "round N took Ns — over EVERY").
// What a round reads, per game (readsOf): /light (refused signed out: skipped once Real has refused it 3 times — kept in
// WORK/collect-refused.json across a restart); the feed (+ /players) its first round, from 100 minutes before its start every round,
// before that every 4th of its reads (every 8th when FAR off) — a game not in play nor near is read every SLOW, not every round; /stats its first round and from 100 minutes before; /plays in play; once, TEAM_LEAD
// hours before its start, its teams' pages (team, seasonfeed, schedule, recentgames, roster) for the game's season (the plan's, else the
// feed's — read that round for it: Real answers /seasonfeed and /schedule 400 without one) and a tennis match's players'. A game is
// done once final twice, postponed / cancelled, or still not begun 6 hours past its start. An endpoint kind Real refuses signed out
// (401 / 403 — a team's /roster/stats, 400 — three times, never a 200) is not asked again, across a restart (RETRY_REFUSED=1 asks again).
// SIGTERM / SIGINT stop it at once; a restart on the same WORK carries on from the next round (WORK/collect-round, collect-state.json).
// Writes WORK/snaps/<sport>_<id>/<name>.<round>.json.gz only when a response changed, and an index.jsonl of {r, at, n, f};
// WORK/daylists/<sport>_<day>.<round>.json.gz (Real's /home/{sport}/day/next list) and g_<sport>_<day> (/games/{sport}/day/{day}, the
// day's games the reading reads) every 30 minutes; WORK/collect.log; WORK/collect-stats.json; WORK/collect-state.json; WORK/collect-round.
const puppeteer = require('puppeteer'); const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const WORK = process.env.WORK || __dirname, MODE = process.argv[2] || 'run';
const PLAN = process.env.PLAN || path.join(WORK, 'plan.json'), EVERY = +process.env.EVERY || 75000, SLOW = Math.max(EVERY, +process.env.SLOW || 240000), HDR_EVERY = +process.env.HDR_EVERY || 240000;
const eDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const planNow = () => { const j = JSON.parse(fs.readFileSync(PLAN, 'utf8')); return (j.games || (j.lists || []).flatMap(l => l.games)).filter((g, i, a) => a.findIndex(x => x.sport === g.sport && +x.id === +g.id) === i); };
const planG = (() => { try { return planNow(); } catch { return []; } })();
const DAYS = String(process.env.DAYS || (planG.length && MODE !== 'probe' ? [...new Set(planG.map(g => g.day || eDay(Date.parse(g.start))))].sort().join(',') : `${eDay(Date.now())},${eDay(Date.now() + 864e5)}`)).split(',');
const SPORTS = String(process.env.SPORTS || (planG.length && MODE !== 'probe' ? [...new Set(planG.map(g => g.sport))].join(',') : 'nba,ncaam,ncaaw,nhl,soccer,tennis,nfl,ncaaf,ufc,golf')).split(',');
const TEAM_LEAD = +(process.env.TEAM_LEAD || 8) * 3600000, FAR = +(process.env.FAR || 6) * 3600000;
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
const RF = path.join(WORK, 'collect-refused.json');
const refused = new Set((() => { try { return process.env.RETRY_REFUSED ? [] : JSON.parse(fs.readFileSync(RF, 'utf8')); } catch { return []; } })()); // endpoint kinds Real refuses signed out (401 / 403 three times — a team's /roster/stats, 400 — never a 200) — not asked again, across a restart (RETRY_REFUSED=1 asks again)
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
    if ((r.st === 401 || r.st === 403 || (r.st === 400 && /roster\/stats/.test(kd))) && (bn[r.st] || 0) >= 3 && !bn[200] && !refused.has(kd)) { refused.add(kd); stats.refused = [...refused]; try { fs.writeFileSync(RF, JSON.stringify([...refused])); } catch { /* next time */ } log(`${kd}: refused ${bn[r.st]} times (${r.st}) — not asked again`); }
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
  const dirs = [...['snaps', 'teams', 'players'].flatMap(r => (fs.existsSync(path.join(WORK, r)) ? fs.readdirSync(path.join(WORK, r)).map(d => `${r}/${d}`) : [])), 'daylists'];
  for (const dir of dirs) { const ix = path.join(WORK, dir, 'index.jsonl'); if (!fs.existsSync(ix)) continue;
    const newest = new Map(); for (const l of fs.readFileSync(ix, 'utf8').trim().split('\n').filter(Boolean)) { try { const e = JSON.parse(l); newest.set(e.n, e.f); } catch {} } // (only the newest of each name is compared with)
    for (const [n, f] of newest) { try { last.set(`${dir}/${n}`, sum(zlib.gunzipSync(fs.readFileSync(path.join(WORK, dir, f))).toString())); } catch {} } }
}
async function dayLists(round) {
  const out = {};
  for (const s of SPORTS) for (const d of DAYS) {
    const t = await get(`/home/${s}/day/next?cohort=0&day=${d}`);
    if (typeof t !== 'string') { log(`day list ${s} ${d}: ${t.st}`); } else { keep('daylists', `${s}_${d}`, round, t); try { out[`${s}_${d}`] = JSON.parse(t); } catch {} }
    if (MODE !== 'probe') { const g = await get(`/games/${s}/day/${d}`); if (typeof g === 'string') keep('daylists', `g_${s}_${d}`, round, g); } // (the day's games the reading reads: TODAY IN THIS COMPETITION, the league pools)
  }
  return out;
}
const isFinal = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
const OFF = /postpon|cancel|abandon|forfeit/i;
const LEN_H = { nba: 2.5, ncaam: 2.1, ncaaw: 2.0, nhl: 2.6, soccer: 1.95, nfl: 3.3, ncaaf: 3.5, tennis: 2.5 }; // (the reads mode's guess at a game's length)
/** What one round reads of a game: [[name, path]…] — s its state ({ seen, team, fin, done }), G what the last read said of it (null: nothing). */
function readsOf(g, s, round, now, G) {
  const gp = `/games/${g.id}/sport/${g.sport}`, startMs = Date.parse(g.start), on = !!G && G.status !== 'scheduled';
  const near = now > startMs - 100 * 60000 || on, far = startMs - now > FAR, first = !s.seen;
  const teamsDue = !s.team && now >= startMs - TEAM_LEAD, noSeason = teamsDue && !s.season && !g.season && !(G && G.season); // (the feed says the season the teams' pages need)
  // a game neither in play nor near (and a final, for its second look): read every SLOW as before, not every round — the faster rounds are
  // for the games in play; s.at its last read (a round is EVERY: half a round's grace, so a SLOW of 4 rounds is 4 rounds, never 5)
  const slow = !first && !teamsDue && (!near || isFinal(G)) && now - (s.at || 0) < SLOW - EVERY / 2;
  if (slow) return [];
  s.at = now; s.n = (s.n || 0) + 1;
  const out = [['light', `${gp}/light`]];
  const every = far ? 8 : 4; // (every 4th / 8th of its own reads — each SLOW apart, as every 4th / 8th round was; staggered by the game's id, so the far games' feeds are spread out)
  if (first || near || noSeason || (s.n + (+g.id % every)) % every === 0) out.push(['feed', `${gp}/feed?version=2&view=all&viewFrame=default`], ['players', `${gp}/players`]);
  if (on || first || near) out.push(['stats', `${gp}/stats`]);
  if (on) out.push(['plays', `${gp}/plays`]);
  if (teamsDue) out.push(['teams', null]); // (the teams' pages: teamReads, once the game's season is known)
  return out;
}
/** A game's teams' pages, for its season (Real's /seasonfeed and /schedule answer 400 without one) */
const teamReads = (g, season) => [g.a, g.h].filter(Boolean).flatMap(t => { const tp = `/teams/${t}/sport/${g.sport}`;
  return [['team', tp], ['seasonfeed', `${tp}/seasonfeed?season=${season}`], ['schedule', `${tp}/schedule?season=${season}`], ['recentgames', `${tp}/recentgames`], ['roster', `${tp}/roster/stats?gameId=${g.id}`]].map(([n, u]) => [t, n, u]); });
(async () => {
  if (MODE === 'reads') { // no request: the rounds over the plan's days, the GETs each would make (and without the paths Real refuses)
    const games = planNow(), st = Object.fromEntries(games.map(g => [`${g.sport}_${g.id}`, {}])), t0 = Math.min(...games.map(g => Date.parse(g.start))) - 2 * 3600000, t1 = Math.max(...games.map(g => Date.parse(g.start))) + 6 * 3600000;
    const R = new Set(process.env.REFUSED ? String(process.env.REFUSED).split(',') : ['/games/#/sport/#/light', '/games/#/sport/#/players', '/games/#/sport/#/plays', '/teams/#/sport/#/recentgames', '/teams/#/sport/#/roster/stats']);
    const kind = u => u.split('?')[0].replace(/\/\d+/g, '/#').replace(/sport\/\w+/, 'sport/#');
    const rows = []; let dayAt = -Infinity;
    for (let round = 0, now = t0; now <= t1; round++, now += EVERY) {
      let all = 0, asked = 0, live = 0, open = 0;
      if (now - dayAt >= 30 * 60000) { all += 2 * SPORTS.length * DAYS.length; asked += SPORTS.length * DAYS.length; dayAt = now; } // (each sport and day: Real's home list, and /games/{s}/day/{d} — refused signed out)
      for (const g of games) { const s = st[`${g.sport}_${g.id}`]; if (s.done) continue; const sm = Date.parse(g.start), endMs = sm + (LEN_H[g.sport] || 2.5) * 3600000;
        const G = now < sm ? { status: 'scheduled' } : now < endMs ? { status: 'inprogress' } : { status: 'final', isClosed: true };
        open++; if (G.status === 'inprogress') live++;
        const rs = readsOf(g, s, round, now, G); if (!rs.length) continue; // (not due this round: SLOW)
        for (const [n, u] of rs) { if (n === 'teams') { s.team = true; for (const [, , u2] of teamReads(g, 2027)) { all++; if (!R.has(kind(u2))) asked++; } continue; } all++; if (!R.has(kind(u))) asked++; }
        s.seen = true; if (isFinal(G)) { s.fin = (s.fin || 0) + 1; if (s.fin >= 2) s.done = true; } }
      rows.push({ at: new Date(now).toISOString(), round, open, live, all, asked });
    }
    const later = rows.slice(1), peak = later.reduce((a, b) => (b.asked > a.asked ? b : a)), mostLive = later.reduce((a, b) => (b.live > a.live ? b : a));
    const line = r => `  ${r.at.slice(5, 16)}Z round ${String(r.round).padStart(3)} · ${String(r.live).padStart(2)} in play · ${String(r.open).padStart(2)} open · ${String(r.asked).padStart(3)} GETs (${r.all} if nothing were refused)`;
    console.log(`reads: ${games.length} games · ${rows.length} rounds of ${EVERY / 60000} min from ${rows[0].at.slice(0, 16)}Z · Real asked ${rows.reduce((n, r) => n + r.asked, 0)} times in all (${rows.reduce((n, r) => n + r.all, 0)} if nothing were refused) · refused taken as: ${[...R].join(', ') || 'none'}`);
    console.log(`the first round: ${rows[0].asked} GETs (${rows[0].all}) — every game's first read, the teams' pages of the games within ${TEAM_LEAD / 3600000} h, the day lists`);
    console.log(`the busiest round after it: ${peak.at.slice(0, 16)}Z — ${peak.asked} GETs (${peak.all}), ${peak.live} in play · the most in play: ${mostLive.at.slice(0, 16)}Z — ${mostLive.live} in play, ${mostLive.asked} GETs (${mostLive.all})`);
    console.log('by hour (the busiest round of each):');
    const hours = new Map(); for (const r of rows) { const h = r.at.slice(0, 13); if (!hours.has(h) || r.asked > hours.get(h).asked) hours.set(h, r); }
    for (const r of hours.values()) if (r.open) console.log(line(r));
    return;
  }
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
  const games = planNow();
  const st = Object.fromEntries(games.map(g => [`${g.sport}_${g.id}`, { fin: 0, team: false, done: false }]));
  const ST = path.join(WORK, 'collect-state.json'); if (fs.existsSync(ST)) Object.assign(st, JSON.parse(fs.readFileSync(ST, 'utf8')));
  let round = +(process.env.ROUND || 0), dayAt = 0, hdrAt = Date.now();
  if (!process.env.ROUND && fs.existsSync(path.join(WORK, 'collect-round'))) round = +fs.readFileSync(path.join(WORK, 'collect-round'), 'utf8') + 1;
  log(`run: ${games.length} games · days ${DAYS.join(',')} · sports ${SPORTS.join(',')} · from round ${round}${refused.size ? ` · refused before: ${[...refused].join(', ')}` : ''}`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { log(`${sig} — stopped; the state of the last whole round is kept, and a restart carries on from the next`); saveStats(); process.exit(0); });
  for (;;) {
    const t0 = Date.now(); stats.rounds++;
    if (fs.existsSync(path.join(WORK, 'stop-collect'))) break;
    if (stats.rounds > 1 && Date.now() - hdrAt >= HDR_EVERY - 5000) { await headers().catch(e => log('headers: ' + e.message)); hdrAt = Date.now(); } // (the borrowed request token goes stale in minutes for /stats: fresh ones every HDR_EVERY — one page load; every round when rounds were 4 minutes)
    if (Date.now() - dayAt >= 30 * 60000) { await dayLists(round); dayAt = Date.now(); }
    let live = 0, open = 0, before = stats.req, okBefore = stats.ok;
    await Promise.all(games.map(async g => {
      const k = `${g.sport}_${g.id}`, s = st[k] = st[k] || { fin: 0, team: false, done: false }; if (s.done) return; if (cutOf(g)) { if (!s.cut) { s.cut = true; log(`${k} cut — not read any more (collect-cut)`); } return; } open++;
      const dir = `snaps/${k}`; let G = s.G ? { status: s.G } : null;
      const rs = readsOf(g, s, round, Date.now(), G);
      if (!rs.length) { if (G && G.status !== 'scheduled' && !isFinal(G)) live++; return; } // (not due this round — SLOW: nothing read, nothing counted)
      for (const [n, u] of rs) {
        if (n === 'teams') { const season = (G && G.season) || s.season || g.season; if (!season) continue; // (no season yet: next round, once the feed has said it)
          for (const [t, nn, u2] of teamReads(g, season)) { const x = await get(u2); if (typeof x === 'string') keep(`teams/${g.sport}_${t}`, nn, round, x); }
          s.team = true; continue; }
        if (n === 'plays' && !(G && G.status !== 'scheduled')) continue;
        const x = await get(u); if (typeof x !== 'string') continue;
        keep(dir, n, round, x);
        if (n === 'light' || n === 'feed') try { const g2 = JSON.parse(x).game; if (g2) { G = g2; if (g2.season) s.season = g2.season; } } catch {}
      }
      if (g.sport === 'tennis' && G && G.awayPlayerId && !s.tnp) { for (const pid of [G.awayPlayerId, G.homePlayerId]) { if (!pid) continue; const pp = `/players/${pid}/sport/tennis`;
        for (const [n, u] of [['player', pp], ['seasonfeed', `${pp}/seasonfeed`]]) { const x = await get(u); if (typeof x === 'string') keep(`players/tennis_${pid}`, n, round, x); } } s.tnp = true; }
      s.seen = true; if (G) s.G = G.status;
      if (G && G.status !== 'scheduled' && !isFinal(G)) live++;
      if (isFinal(G)) { s.fin++; if (s.fin >= 2) { s.done = true; log(`${k} final twice — its reads stop`); } }
      else if (G && OFF.test(String(G.status || ''))) { s.done = true; log(`${k} ${G.status} — its reads stop`); }
      else if ((!G || G.status === 'scheduled') && Date.now() > Date.parse(g.start) + 6 * 3600000) { s.done = true; log(`${k} still not begun 6 h past its start — its reads stop`); }
    }));
    fs.writeFileSync(ST, JSON.stringify(st)); fs.writeFileSync(path.join(WORK, 'collect-round'), String(round));
    log(`round ${round}: ${open} open, ${live} in play, ${stats.req - before} GETs in ${Math.round((Date.now() - t0) / 1000)}s · total ${stats.req} · 429s ${stats.e429} · 401/403 ${stats.e401} · other ${stats.other} · ${(stats.bytes / 1e6).toFixed(1)} MB kept`);
    saveStats();
    if (stats.ok === okBefore && stats.req > before) { await headers(); } // (nothing answered this round: the borrowed headers again)
    if (Object.values(st).every(s => s.done)) { log('every game final twice — done'); break; }
    round++;
    const took = Date.now() - t0, wait = EVERY - took; if (wait > 0) await sleep(wait); else log(`round ${round - 1} took ${Math.round(took / 1000)}s — over EVERY (${EVERY / 1000}s): the next starts now (rounds never overlap)`);
  }
  saveStats(); await b.close();
})().catch(e => { log('CRASH ' + (e && e.stack || e)); process.exit(1); });
