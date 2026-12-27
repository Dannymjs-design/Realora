// As-of histories, leak-free: for a game (sport, id or { id, at, a, h, s }), each side's finished games BEFORE its start.
//   const { asOf } = require('./asof'); const A = asOf('nba'); const r = A.rows(teamId, game);   // game = A.game(id) or { id, at, s, … }
// SOURCES (all already on disk, never a request):
//   bf/days/<sport>/<YYYY-MM-DD>.json.gz — every final Real listed this season (content.games): real start (dateTime), ET day (`day`),
//     both sides, final score, season, seasonType, conference. Only `status` final / isClosed games with both scores are used.
//   bf/sched/<sport>/<teamId>_<season>.json.gz — the side's schedule (the free look's own read): items with gameId, dateLabel ("Nov 2",
//     no year), venueLabel ("vs" / "@"), opponent {id,key}, outcome (W / L / D / T), scoreLabel ("us-them"), section title (month or
//     "Preseason"). schedGames' rule: pre-season / off-season / all-star sections out; type 'game', status final, an outcome.
//   bf/games/<sport>/<gameId>.stats.json.gz — a past game's final box when the backfill holds it (its two team rows: `box`).
// NEVER USED: the season feed's statsInfo, standings, rankings, records (recordLabel), any odds / line / overUnder / pointSpread /
//   moneyline field — they are as of NOW (or prices) and would leak the future.
// A ROW (rows()) — the free look's shape { s, sc, o, v } (flLite: s season, sc scoreLabel, o outcome, v venueLabel) PLUS:
//   date   'YYYY-MM-DD' (ET day: Real's `day` when the game is in the day lists, else the schedule's dateLabel with its year worked out)
//   at     ms — the real start (day lists' dateTime) when known, else null (a dateLabel-only row)
//   gameId, opp ({ id, key }), home (true / false / null — venueLabel 'vs' home, '@' away; a neutral site isn't marked by Real),
//   us, them (points for / against, from the score), src ('sched' | 'days' | 'both'), st (seasonType when known), conf (competition /
//   conference: day lists' `conference`, else the schedule item's competitionLabel), box() → that game's final team rows { us, them }
//   (statValues arrays, Real's shape) or null when the backfill doesn't hold its stats.
// LEAK RULE: a row with a real start is kept only when at < the game's start; a row with a date only when its date is at least one
//   ET day before the game's ET day (a same-day double-header is dropped rather than risked). The game itself is never a row.
// SHUT GAMES (held.js): asked about one — game(), rows(), and what stands on them — it throws, unless --rule=<file> names a written rule that covers it. As a
//   row of a later, open game's past it stays: what was known then.
// Year of a dateLabel: a schedule's items run in date order; the year steps up where the month falls back; the offset is fixed by any
//   item whose gameId is in the day lists (its ET day), else by the sport's rule (basketball's season label is the end year — Nov 2026 is
//   season 2027 —; the NHL, football and soccer's is the start year), and a last season's file is one year before this season's.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { bf: bf0 } = require('./work'), HELD = require('./held').here(); // (WORK/bf — the data stays outside the repository)
const rdGz = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch { return null; } };
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const END_YEAR = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']);
const fin = g => !!g && (g.isClosed === true || /^(final|closed|complete)/i.test(String(g.status || '')));
const etDay = ms => { const d = new Date(ms - 5 * 3600000); return d.toISOString().slice(0, 10); }; // (ET as UTC−5: Nov–Mar exact, Sep–Oct an hour off at most — a day is decided at midnight ET ± 1 h; leak rule uses a whole day's margin)
const dayMs = ymd => Date.parse(ymd + 'T00:00:00Z');
const schedGames = sch => (sch?.schedule?.sections || []).filter(sec => !/pre-?season|off-?season|all-?star/i.test(sec.title || ''))
  .flatMap(sec => (sec.items || []).map(it => ({ ...it, _sec: sec.title }))).filter(it => it && it.type === 'game' && it.gameId && /final|closed|complete/i.test(it.status || '') && it.outcome);
const allItems = sch => (sch?.schedule?.sections || []).flatMap(sec => (sec.items || []).map(it => ({ ...it, _sec: sec.title }))).filter(it => it && it.type === 'game');
const caches = {};
/** opts.bf: the backfill's folder (default WORK/bf, or BF) — one set of memos a folder and sport. */
function asOf(sport, opts0 = {}) {
  const BFD = opts0.bf ? path.resolve(opts0.bf) : bf0(), bf = () => BFD, SCHED = () => process.env.ASOF_SCHED || path.join(BFD, 'sched'), ck = `${BFD}|${sport}`;
  if (caches[ck]) return caches[ck];
  // ---- the day lists
  const games = new Map(), byTeam = new Map();
  const dd = path.join(bf(), 'days', sport);
  for (const f of (fs.existsSync(dd) ? fs.readdirSync(dd) : []).sort()) {
    const j = rdGz(path.join(dd, f)); for (const g of (j && j.content && j.content.games) || []) {
      if (!g || g.sport !== sport || !fin(g) || g.awayTeamId == null || g.homeTeamId == null) continue;
      const sa = +g.awayTeamScore, sh = +g.homeTeamScore; if (!Number.isFinite(sa) || !Number.isFinite(sh)) continue;
      const at = Date.parse(g.dateTime);
      games.set(String(g.id), { id: g.id, at, day: g.day || etDay(at), a: g.awayTeamId, h: g.homeTeamId, ak: g.awayTeam && g.awayTeam.key, hk: g.homeTeam && g.homeTeam.key, sa, sh, s: g.season, st: g.seasonType, conf: g.conference || null, aconf: g.awayTeam && g.awayTeam.conference || null, hconf: g.homeTeam && g.homeTeam.conference || null, ark: g.awayTeamRank ?? null, hrk: g.homeTeamRank ?? null });
    }
  }
  for (const g of games.values()) for (const t of [g.a, g.h]) { const k = String(t); if (!byTeam.has(k)) byTeam.set(k, []); byTeam.get(k).push(g); }
  for (const L of byTeam.values()) L.sort((x, y) => x.at - y.at);
  let chosen = []; try { chosen = JSON.parse(fs.readFileSync(path.join(bf(), 'games', sport, '_chosen.json'), 'utf8')); } catch { /* none */ }
  const chosenBy = new Map(chosen.map(g => [String(g.id), g]));
  // ---- schedules, with years worked out
  const schedMemo = new Map();
  function schedRaw(tid, season) { const k = `${tid}_${season}`; if (!schedMemo.has(k)) schedMemo.set(k, rdGz(path.join(SCHED(), sport, `${k}.json.gz`))); return schedMemo.get(k); }
  const yearMemo = new Map();
  function dated(tid, season) { // → items of schedGames with `date` (YYYY-MM-DD) or null when the file isn't there
    const k = `${tid}_${season}`; if (yearMemo.has(k)) return yearMemo.get(k);
    const raw = schedRaw(tid, season); if (!raw) { yearMemo.set(k, null); return null; }
    const its = allItems(raw), wraps = []; let w = 0, pm = 0, k0 = null;
    for (const it of its) { const m = /^([A-Z][a-z]{2})\s+(\d{1,2})$/.exec(String(it.dateLabel || '').trim()); const mo = m ? MON[m[1]] : null; if (mo && pm && mo < pm) w++; if (mo) pm = mo; wraps.push(m ? { mo, d: +m[2], w } : null); }
    const votes = new Map();
    its.forEach((it, i) => { const g = games.get(String(it.gameId)), x = wraps[i]; if (!g || !x || !g.day) return; const y = +g.day.slice(0, 4), mo = +g.day.slice(5, 7); if (mo !== x.mo) return; const kk = y - x.w; votes.set(kk, (votes.get(kk) || 0) + 1); });
    if (votes.size) k0 = [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0];
    else { const first = wraps.find(Boolean); if (first) { const y0 = END_YEAR.has(sport) ? season - 1 : season; k0 = first.mo >= 7 ? y0 : y0 + 1; /* (the first item's own year by the rule) */ } }
    const out = its.map((it, i) => { const x = wraps[i]; const date = x && k0 != null ? `${k0 + x.w}-${String(x.mo).padStart(2, '0')}-${String(x.d).padStart(2, '0')}` : null; return { ...it, date }; });
    yearMemo.set(k, out); return out;
  }
  const boxOf = (gid, tid) => { const st = rdGz(path.join(bf(), 'games', sport, `${gid}.stats.json.gz`)); const tb = st && st.gameBoxScore && st.gameBoxScore.teamBoxScores; if (!Array.isArray(tb)) return null; const us = tb.find(t => String(t.teamId) === String(tid)), them = tb.find(t => String(t.teamId) !== String(tid)); return us ? { us, them: them || null } : null; };
  /** The game (from _chosen.json or the day lists) → { id, at, a, h, s, ak, hk, conf } */
  const open = G => { const w = HELD.no(sport, { id: G.id, at: G.at }); if (w) throw new Error(`asof.js: ${sport} ${G.id} is shut — ${w}`); return G; };
  function game(id) { const c = chosenBy.get(String(id)); if (c) return open({ id: c.id, at: Date.parse(c.at), a: c.a, h: c.h, s: c.s, ak: c.ak, hk: c.hk, conf: c.conf, st: c.st, sa: c.sa, sh: c.sh }); const g = games.get(String(id)); return g ? open({ ...g }) : null; }
  /** Each side's finished games before the game's start, oldest first (see the header for the fields). opts.prev: last season too (true). */
  function rows(tid, G, opts = {}) {
    open(G); const start = typeof G.at === 'number' ? G.at : Date.parse(G.at), startDay = etDay(start), S = +G.s, out = new Map();
    const ok = r => (r.at != null ? r.at < start : r.date != null && dayMs(r.date) <= dayMs(startDay) - 86400000) && String(r.gameId) !== String(G.id);
    for (const season of opts.prev === false ? [S] : [S - 1, S]) {
      const its = dated(tid, season); if (!its) continue;
      for (const it of its) {
        if (!(it.type === 'game' && it.gameId && /final|closed|complete/i.test(it.status || '') && it.outcome) || /pre-?season|off-?season|all-?star/i.test(it._sec || '')) continue;
        const g = games.get(String(it.gameId)), m = /^(\d+)-(\d+)$/.exec(String(it.scoreLabel || ''));
        const r = { s: season, sc: it.scoreLabel, o: it.outcome, v: it.venueLabel || null, date: g ? g.day : it.date, at: g ? g.at : null, gameId: it.gameId, opp: it.opponent ? { id: it.opponent.id, key: it.opponent.key } : null, home: it.venueLabel === 'vs' ? true : it.venueLabel === '@' ? false : null, us: m ? +m[1] : null, them: m ? +m[2] : null, src: g ? 'both' : 'sched', st: g ? g.st : null, conf: (g && g.conf) || it.competitionLabel || null, oc: (it.opponent && it.opponent.conference) ?? null, ork: it.opponentRank ?? null };
        if (ok(r)) out.set(String(it.gameId), r);
      }
    }
    if (opts.days !== false) for (const g of byTeam.get(String(tid)) || []) { // (a final of the day lists the schedule left out)
      if (out.has(String(g.id)) || +g.s !== S) continue;
      const home = String(g.h) === String(tid), us = home ? g.sh : g.sa, them = home ? g.sa : g.sh;
      const r = { s: g.s, sc: `${us}-${them}`, o: us > them ? 'W' : us < them ? 'L' : sport === 'soccer' ? 'D' : 'T', v: home ? 'vs' : '@', date: g.day, at: g.at, gameId: g.id, opp: { id: home ? g.a : g.h, key: home ? g.ak : g.hk }, home, us, them, src: 'days', st: g.st, conf: g.conf , oc: (home ? g.aconf : g.hconf) ?? null, ork: (home ? g.ark : g.hrk) ?? null };
      if (ok(r)) out.set(String(g.id), r);
    }
    const L = [...out.values()].sort((x, y) => (x.at ?? dayMs(x.date) + 43200000) - (y.at ?? dayMs(y.date) + 43200000));
    for (const r of L) { const gid = r.gameId; Object.defineProperty(r, 'box', { value: () => boxOf(gid, tid), enumerable: false }); }
    return L;
  }
  /** The free look's own row list for one side (flLite: { s, sc, o, v }), as-of. */
  const FOOT = new Set(['nfl', 'ncaaf', 'ncaam', 'ncaaw']); // (football's and college basketball's rows carry the opponent's conference: gridModel's tier, HOOPS_TIER's level)
  const flRows = (tid, G) => rows(tid, G).filter(r => /^\d+-\d+$/.test(String(r.sc || ''))).map(r => (FOOT.has(sport) ? { s: r.s, sc: r.sc, o: r.o, v: r.v, oc: r.oc } : { s: r.s, sc: r.sc, o: r.o, v: r.v }));
  /** Season to date as of the start (the day lists' finals of this season): { G, ppg, oppg } — the as-of stand-in for the season feed's
   *  statsInfo (never read). Only Real's listed finals count. */
  function seasonAvg(tid, G) { const L = rows(tid, G, { prev: false }).filter(r => +r.s === +G.s && r.us != null); if (!L.length) return null; return { G: L.length, ppg: L.reduce((a, r) => a + r.us, 0) / L.length, oppg: L.reduce((a, r) => a + r.them, 0) / L.length }; }
  /** Soccer: a league table as of the start, from the day lists (the games of competition `conf` this season before the start):
   *  rows { id, w, l, t, gf, ga, xg, xgc } — xg / xgc the sum of Real's final-box xG where the backfill holds the stats (null when any
   *  game is missing them). */
  const xgMemo = new Map(); // (a game's final team rows, read once — a game whose stats aren't on disk yet is read again next run)
  function tableOf(conf, G) {
    open(G); const start = typeof G.at === 'number' ? G.at : Date.parse(G.at), T = new Map();
    const row = id => { const k = String(id); if (!T.has(k)) T.set(k, { id, w: 0, l: 0, t: 0, gf: 0, ga: 0, xg: 0, xgc: 0, nx: 0, n: 0 }); return T.get(k); };
    for (const g of games.values()) {
      if (g.conf !== conf || +g.s !== +G.s || !(g.at < start)) continue;
      const A = row(g.a), H = row(g.h); A.n++; H.n++; A.gf += g.sa; A.ga += g.sh; H.gf += g.sh; H.ga += g.sa;
      if (g.sa > g.sh) { A.w++; H.l++; } else if (g.sa < g.sh) { H.w++; A.l++; } else { A.t++; H.t++; }
      if (!xgMemo.has(g.id)) { const st0 = rdGz(path.join(bf(), 'games', sport, `${g.id}.stats.json.gz`)); xgMemo.set(g.id, st0 && st0.gameBoxScore && st0.gameBoxScore.teamBoxScores || null); } const tb = xgMemo.get(g.id);
      const xg = tid => { const t = Array.isArray(tb) && tb.find(x => String(x.teamId) === String(tid)); const v = t && (t.statValues || []).find(s => s.label === 'xG'); return v ? +v.value : NaN; };
      const xa = xg(g.a), xh = xg(g.h); if (Number.isFinite(xa) && Number.isFinite(xh)) { A.xg += xa; A.xgc += xh; H.xg += xh; H.xgc += xa; A.nx++; H.nx++; }
    }
    return [...T.values()].map(r => ({ id: r.id, w: r.w, l: r.l, t: r.t, gf: r.gf, ga: r.ga, xg: r.nx === r.n ? +r.xg.toFixed(2) : null, xgc: r.nx === r.n ? +r.xgc.toFixed(2) : null })).sort((x, y) => (3 * y.w + y.t) - (3 * x.w + x.t) || (y.gf - y.ga) - (x.gf - x.ga));
  }
  const api = { sport, games, byTeam, game, rows, flRows, seasonAvg, tableOf, dated, schedRaw, boxOf, etDay };
  caches[ck] = api; return api;
}
module.exports = { asOf, schedGames, etDay };
if (require.main === module) { // node asof.js <sport> <gameId>: both sides' rows
  const [sport, id] = process.argv.slice(2); const A = asOf(sport), G = A.game(id); if (!G) { console.log('no such game'); process.exit(1); }
  console.log(G); for (const t of [G.a, G.h]) { const L = A.rows(t, G); console.log(`team ${t}: ${L.length} rows`); for (const r of L.slice(-8)) console.log('  ', JSON.stringify(r)); console.log('  season avg', A.seasonAvg(t, G)); }
}
