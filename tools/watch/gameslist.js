// tools/watch/gameslist.js — the games list (🎯) watched on many real games at once, replayed into the panel.
//
// What it does: runs the real script in headless Chrome, ONE BROWSER PER LIST (each its own Tampermonkey storage — its own "user"), each tab
// holding its own games list on screen. "Real" is answered here from snapshots a separate collector took of Real's signed-out API (GET only):
// every game's newest feed / stats, the teams' pages, Real's day lists. Nothing leaves this machine: every request is answered here or
// aborted — no Real, no Anthropic, no Kalshi, no Edge, no outside clocks. Claude is a stand-in that reads each game from its own snapshot
// (a small simulation per sport: basketball by halves, hockey by periods, soccer by halves, tennis by sets) and writes readings, picks and
// (empty) reviews in the shapes the script asks for.
//
// The flow:
//  1. SEED (optional, SEED_AT): the page's clock is set back to SEED_AT and every game that had started by then is served as it was before
//     its start (status scheduled, no score, no box — the harness's doctoring: there is no real snapshot from before). The list is built
//     the way the user does it — 🎯, each sport's day list, ＋ on each game, Read them, Team picks / Props / Both — and the background
//     reader reads every game. Once all are read (or SEED_MAX minutes), the tab is reloaded on the real clock.
//  2. LIVE: the newest snapshot of every game is served; after each new collector round (WORK/collect-round), and SETTLE ms later, every
//     view of every list is dumped to OUT/list<N>/step<NN>/ (panel.txt, diag.txt — the 🔧 report as copied —, store.json, shot.png),
//     and OUT/STATUS.txt is rewritten. It ends when every game is final and FINAL_EXTRA ms have passed (the reviews), or on OUT/stop-gl.
//
// The snapshots (written by a collector — see collect.js beside this in the watch folder, or any tool writing the same layout):
//   WORK/snaps/<sport>_<id>/index.jsonl  lines {r, at, n, f}: round, capture time, endpoint name (feed, stats, light, players, plays), file
//   WORK/snaps/<sport>_<id>/<n>.<round>.json.gz, WORK/teams/<sport>_<team id>/… (team, seasonfeed, schedule), WORK/players/tennis_<id>/…
//   WORK/daylists/index.jsonl + <sport>_<day>.<round>.json.gz (Real's /home/{sport}/day/next?cohort=0&day=…)
//   WORK/plan.json: { lists: [{ n, kind: 'team'|'props'|'both', screen?: 'sport:id', games: [{ id, sport, start, label, a, h }] }],
//                     inject?: [{ sport, id, player: '<last name>' | '*top', at: ISO }] }  (inject: that player served as Out from `at` —
//                     to see the list's late news take his props out; a harness change to Real's data, said in STATUS.txt)
//
// Run:  WORK=<snapshots folder> SCRIPT=<your copy of real-predictor.user.js> [OUT=<dumps folder>] [LISTS=1,2,3]
//       [SEED_AT=2026-12-12T16:15:00Z] [SEED_MAX=45] [SETTLE=90000] [FINAL_EXTRA=1800000] [TZ_PAGE=America/New_York] node gameslist.js
// Or GL_CONFIG=<file.json> with the same keys. PUPPETEER_EXECUTABLE_PATH (or CHROME) names the browser; puppeteer from NODE_PATH or the
// repository's node_modules. A restart on the same OUT carries on (each list's store is kept in OUT/list<N>/store.json).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const CFG = process.env.GL_CONFIG ? JSON.parse(fs.readFileSync(process.env.GL_CONFIG, 'utf8')) : {};
const E = k => (process.env[k] !== undefined ? process.env[k] : CFG[k]);
const WORK = path.resolve(E('WORK') || process.cwd()), OUT = path.resolve(E('OUT') || WORK);
const SCRIPT = path.resolve(E('SCRIPT') || path.join(__dirname, '..', '..', 'real-predictor.user.js'));
const PLAN = JSON.parse(fs.readFileSync(E('PLAN') || path.join(WORK, 'plan.json'), 'utf8'));
const LISTS = String(E('LISTS') || PLAN.lists.map(l => l.n).join(',')).split(',').map(Number);
const SEED_AT = E('SEED_AT') ? Date.parse(E('SEED_AT')) : null, SEED_MAX = +(E('SEED_MAX') || 45) * 60000;
const SETTLE = +(E('SETTLE') || 90000), FINAL_EXTRA = +(E('FINAL_EXTRA') || 1800000), TZ_PAGE = E('TZ_PAGE') || 'America/New_York';
const CHROME = E('PUPPETEER_EXECUTABLE_PATH') || E('CHROME') || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
let puppeteer; try { puppeteer = require('puppeteer'); } catch { puppeteer = require(path.join(__dirname, '..', '..', 'node_modules', 'puppeteer')); }
let loadScriptFns = null; try { loadScriptFns = require(path.join(__dirname, '..', '..', 'tests', '_script.js')).load; } catch { try { loadScriptFns = require(E('SCRIPT_TESTS') || '/home/user/Realora/tests/_script.js').load; } catch { loadScriptFns = null; } }
const VERSION = (/@version\s+(\S+)/.exec(fs.readFileSync(SCRIPT, 'utf8')) || [])[1] || '0';
const script = fs.readFileSync(SCRIPT, 'utf8').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(path.join(OUT, 'gl.log'), l + '\n'); console.log(l); };

/* ------------------------------------------------------------------ the snapshots */
const ixCache = new Map(), fileCache = new Map();
function ixOf(dir) {
  const f = path.join(WORK, dir, 'index.jsonl'); if (!fs.existsSync(f)) return [];
  const sz = fs.statSync(f).size, c = ixCache.get(f); if (c && c.sz === sz) return c.v;
  const v = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => { try { const e = JSON.parse(l); e.t = Date.parse(e.at); return e; } catch { return null; } }).filter(Boolean);
  ixCache.set(f, { sz, v }); return v;
}
function readGz(dir, file) {
  const f = path.join(WORK, dir, file); if (fileCache.has(f)) return fileCache.get(f);
  let v = null; try { v = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()); } catch { v = null; }
  if (fileCache.size > 400) fileCache.delete(fileCache.keys().next().value);
  fileCache.set(f, v); return v;
}
/** The newest capture of `name` at or before t (else the first one, `early`). → { v, early, at } | null */
function snapOf(dir, name, t) {
  const es = ixOf(dir).filter(e => e.n === name); if (!es.length) return null;
  let e = null; for (const x of es) if (x.t <= t) e = x;
  const early = !e; if (!e) e = es[0];
  return { v: readGz(dir, e.f), early, at: e.at };
}
const clone = o => JSON.parse(JSON.stringify(o));
const startOf = g => Date.parse(g.dateTime || '') || 0;
const isFin = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
/** A game served as it was before its start (the harness's doctoring for the seed: no capture from then). */
function preGame(g0) {
  const g = clone(g0), sp = g.sport;
  Object.assign(g, { status: 'scheduled', isClosed: false, gameEndDateTime: null, closedAt: null, activeRun: null, largestLead: null, leadChanges: null, updatedAt: null,
    awayTeamScore: hoops(sp) ? 0 : null, homeTeamScore: hoops(sp) ? 0 : null, period: 1,
    periodName: sp === 'nhl' ? '1st' : sp === 'soccer' ? 'H1' : sp === 'tennis' ? 'Set 1' : null, timeRemainingMinutes: sp === 'nhl' ? 20 : 0, timeRemainingSeconds: 0 });
  if (g.additionalInfo && typeof g.additionalInfo === 'object') { const ai = g.additionalInfo; for (const s of ['awayScoreInfo', 'homeScoreInfo']) if (ai[s]) ai[s] = { ...ai[s], setScores: [], gameScore: null, isServing: false }; delete ai.possessionTeamId; }
  if (g.display) g.display = { ...g.display, isClutchTime: false };
  return g;
}
const planGames = PLAN.lists.flatMap(l => l.games);
const gameKey = g => `${g.sport}:${g.id}`;
/** One game at time t: { G, feed, stats, pre (doctored), fin } */
function gameAt(sport, id, t) {
  const dir = `snaps/${sport}_${id}`, fs0 = snapOf(dir, 'feed', t); if (!fs0 || !fs0.v) return null;
  let feed = fs0.v; const st = snapOf(dir, 'stats', t); let stats = st && st.v || {};
  const pg = planGames.find(x => x.sport === sport && +x.id === +id), start = pg ? Date.parse(pg.start) : startOf(feed.game);
  let pre = false;
  if (t < start && feed.game && feed.game.status !== 'scheduled') { pre = true; feed = { ...feed, game: preGame(feed.game), plays: [], matchPlayerBoxScores: [] }; stats = {}; }
  else if (t < start - 75 * 60000 && SEED_AT && t < Date.now() - 60000) stats = {}; // (seed: no elevens / lineups before their time)
  let G = feed.game;
  const inj = injFor(sport, id, t, feed);
  if (inj.length) { feed = { ...feed, players: (feed.players || []).map(p => inj.includes(p.id) ? { ...p, injuryStatus: 'Out' } : p) }; }
  return { G, feed, stats, pre, fin: isFin(G) };
}
/* ------------------------------------------------------------------ the stand-in Claude */
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const pc = x => Math.max(1, Math.min(99, Math.round(x * 100)));
const half5 = v => Math.floor(v) + 0.5;
let seedN = 1; const rnd = () => { seedN = (seedN * 1103515245 + 12345) & 0x7fffffff; return seedN / 0x7fffffff; };
const pois = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };
const gauss = () => { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const hoops = s => s === 'ncaam' || s === 'nba' || s === 'ncaaw'; // basketball: men's college by halves, the NBA and women's college by quarters
const SPEC = { nba: { parts: 4, len: 12, ot: 5, T: 228, M: 3, sdPart: 7, unit: 'Points', part: i => `${['1st', '2nd', '3rd', '4th'][i]} Quarter`, pp: i => `Q${i + 1}` },
  ncaam: { parts: 2, len: 20, ot: 5, T: 145, M: 3.5, sdPart: 8.5, unit: 'Points', part: i => `${i + 1 === 1 ? '1st' : '2nd'} Half`, pp: i => `H${i + 1}` },
  ncaaw: { parts: 4, len: 10, ot: 5, T: 136, M: 3.5, sdPart: 6.5, unit: 'Points', part: i => `${['1st', '2nd', '3rd', '4th'][i]} Quarter`, pp: i => `Q${i + 1}` }, // (1.66.1: a women's college list had no readings — stateOf read no SPEC for it)
  nhl: { parts: 3, len: 20, ot: 5, T: 6.1, M: 0.25, unit: 'Goals', part: i => `${['1st', '2nd', '3rd'][i]} Period`, pp: i => `P${i + 1}` },
  soccer: { parts: 2, len: 45, T: 2.65, M: 0.3, unit: 'Goals', part: i => `${i ? '2nd' : '1st'} Half`, pp: i => `H${i + 1}` } };
/** The game so far: minutes played, each part's score so far. */
function stateOf(sport, G, stats) {
  const S = SPEC[sport], live = !!G && !isFin(G) && G.status !== 'scheduled', fin = isFin(G), per = +G.period || 1;
  const a0 = live || fin ? +G.awayTeamScore || 0 : 0, h0 = live || fin ? +G.homeTeamScore || 0 : 0;
  let el = 0;
  if (fin) el = S.parts * S.len;
  else if (live) {
    if (sport === 'soccer') { const mm = +G.timeRemainingMinutes || 0, ht = /^(HT|half)/i.test(String(G.periodName || '')) || /half/i.test(String(G.status || '')); el = ht ? 45 : Math.min(per >= 2 ? 90 : 45, per >= 2 && mm < 45 ? mm + 45 : mm); }
    else { const rem = (+G.timeRemainingMinutes || 0) + (+G.timeRemainingSeconds || 0) / 60; el = per <= S.parts ? (per - 1) * S.len + (S.len - rem) : S.parts * S.len; }
  }
  const periods = (stats && stats.gameBoxScore && stats.gameBoxScore.periods) || [];
  const partNow = Math.min(S.parts, Math.floor(el / S.len) + 1);
  const done = [];
  for (let i = 0; i < S.parts; i++) { const r = periods[i]; done.push(r && r.awayTeamScore != null ? { a: +r.awayTeamScore || 0, h: +r.homeTeamScore || 0 } : null); }
  return { live, fin, el, a0, h0, done, partNow };
}
/** Draws of the whole game: [{ A, H, parts: [[a, h]…] }] — the rest of the game at the pre-game rates. */
function simulate(sport, G, stats, n = 3000) {
  const S = SPEC[sport], st = stateOf(sport, G, stats);
  let T = +G.overUnder || S.T, M = S.M; // home margin
  if (hoops(sport)) { const sp = parseFloat(G.pointSpread); if (Number.isFinite(sp)) M = (G.awayTeamRank && !G.homeTeamRank) ? -Math.abs(sp) : Math.abs(sp); }
  if ((sport === 'ncaam' || sport === 'ncaaw') && T > 200) T = S.T; /* (the NBA's totals are 200+: kept) */
  const rate = { a: (T - M) / 2 / (S.parts * S.len), h: (T + M) / 2 / (S.parts * S.len) };
  const out = [];
  for (let k = 0; k < n; k++) {
    const parts = []; let A = 0, H = 0;
    for (let i = 0; i < S.parts; i++) {
      const p0 = i * S.len, p1 = p0 + S.len, left = Math.max(0, p1 - Math.max(p0, st.el)), played = st.done[i] && st.el >= p1 ? st.done[i] : null;
      let a = 0, h = 0;
      if (played) { a = played.a; h = played.h; }
      else {
        if (st.el > p0 && st.el < p1) { const sofar = st.done[i] || { a: st.a0 - parts.reduce((s, x) => s + x[0], 0), h: st.h0 - parts.reduce((s, x) => s + x[1], 0) }; a = Math.max(0, sofar.a); h = Math.max(0, sofar.h); }
        if (hoops(sport)) { const sd = S.sdPart * Math.sqrt(left / S.len); a += Math.max(0, rate.a * left + sd * gauss()); h += Math.max(0, rate.h * left + sd * gauss()); a = Math.round(a); h = Math.round(h); }
        else { a += pois(rate.a * left); h += pois(rate.h * left); }
      }
      parts.push([a, h]); A += a; H += h;
    }
    if (st.fin) { A = st.a0; H = st.h0; }
    else if (sport !== 'soccer' && A === H) { if (sport === 'nhl') { if (rnd() < 0.5) A++; else H++; } else { A += Math.round(8 + 4 * gauss()); H += Math.round(8 + 4 * gauss()); if (A === H) H++; } }
    out.push({ A, H, parts });
  }
  return { draws: out, st, T, M, rate };
}
const Pr = (D, fn) => D.reduce((s, o) => s + (fn(o) ? 1 : 0), 0) / D.length;
const mean = (D, fn) => D.reduce((s, o) => s + fn(o), 0) / D.length;
const qtl = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))]; };
function keysOf(sport, G, feed) {
  if (sport === 'tennis') { const pl = id => (feed.players || []).find(p => p.id === id) || (G.awayPlayerId === id ? G.awayPlayer : G.homePlayer) || {}; const k = p => `${String(p.firstName || '').slice(0, 1)}. ${p.lastName || ''}`.trim(); return { a: k(pl(G.awayPlayerId)), h: k(pl(G.homePlayerId)), an: `${pl(G.awayPlayerId).firstName || ''} ${pl(G.awayPlayerId).lastName || ''}`.trim(), hn: `${pl(G.homePlayerId).firstName || ''} ${pl(G.homePlayerId).lastName || ''}`.trim() }; }
  return { a: (G.awayTeam && G.awayTeam.key) || 'AWAY', h: (G.homeTeam && G.homeTeam.key) || 'HOME', an: (G.awayTeam && G.awayTeam.name) || '', hn: (G.homeTeam && G.homeTeam.name) || '' };
}
const tp = (market, pick, p, team, counts, projection, extra = {}) => ({ market, pick, confidence: pc(p), team, counts, projection: Math.round(projection * 100) / 100, alt_pick: '', alt_confidence: 0, reason: 'stand-in model', against: 'variance', risk: 'GAME SCRIPT: stand-in', risk_clear: 70, still_open: true, rechecked: false, ...extra });
/** The players the props are about: by sport, from the feed's season lines (details), never one Real lists Out. */
function propPlayers(sport, G, feed, K) {
  const P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId));
  const det = p => (p.details || []).map(d => d.text || '').join(' ');
  const num = (p, re) => { const m = re.exec(det(p)); return m ? +m[1] : null; };
  const side = p => (p.teamId === G.awayTeamId ? K.a : K.h);
  if (hoops(sport)) return P.map(p => ({ p, side: side(p), pts: num(p, /([\d.]+) pts/), reb: num(p, /([\d.]+) reb/), ast: num(p, /([\d.]+) ast/) })).filter(x => x.pts != null).sort((a, b) => b.pts - a.pts).slice(0, 6);
  if (sport === 'nhl') return P.filter(p => p.position !== 'G').map(p => ({ p, side: side(p), pts: num(p, /(\d+) pts/), g: num(p, /(\d+) goal/) })).filter(x => x.pts != null).sort((a, b) => b.pts - a.pts).slice(0, 6)
    .concat(P.filter(p => p.position === 'G' && /Expected goalie/i.test(det(p))).map(p => ({ p, side: side(p), goalie: true })));
  if (sport === 'soccer') { const byRank = P.filter(p => /^(F|M)$/.test(p.position || '')).sort((a, b) => (+a.primaryRanking || 9999) - (+b.primaryRanking || 9999)); return byRank.slice(0, 6).map(p => ({ p, side: side(p), fwd: p.position === 'F' })); }
  return [];
}
/** (a game in play: the feed's details are tonight's line, not the season's — the players by Real's ranking, with typical numbers) */
function propPlayersAny(sport, G, feed, K) {
  const a = propPlayers(sport, G, feed, K); if (a.filter(x => !x.goalie).length || sport === 'soccer' && a.length) return a;
  const P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId) && p.position !== 'G').sort((x, y) => (+x.primaryRanking || 9999) - (+y.primaryRanking || 9999)).slice(0, 6);
  const side = p => (p.teamId === G.awayTeamId ? K.a : K.h);
  return P.map((p, i) => hoops(sport) ? { p, side: side(p), pts: 16 - i, reb: 5, ast: 3 } : sport === 'nhl' ? { p, side: side(p), pts: 24 - i * 2, g: 10 - i } : { p, side: side(p), fwd: /F/.test(p.position || '') || i < 2 });
}
const nameOf = p => `${p.firstName || ''} ${p.lastName || ''}`.trim();
function standIn(kind, sport, id, t) {
  const S0 = gameAt(sport, id, t); if (!S0) return null;
  const { G, feed, stats } = S0, K = keysOf(sport, G, feed), tag = `(stand-in · ${sport}:${id})`;
  if (sport === 'tennis') return tennisStandIn(kind, G, feed, K, tag);
  const S = SPEC[sport], { draws: D, st } = simulate(sport, G, stats), unit = S.unit;
  const pa = mean(D, o => o.A), ph = mean(D, o => o.H), tot = pa + ph, wA = Pr(D, o => o.A > o.H), wH = Pr(D, o => o.H > o.A), dr = 1 - wA - wH;
  const fav = wA >= wH ? K.a : K.h, favA = fav === K.a, mar = o => (favA ? o.A - o.H : o.H - o.A);
  if (kind === 'reading') {
    const period_points = Array.from({ length: S.parts }, (_, i) => ({ period: S.pp(i), away: Math.round(mean(D, o => o.parts[i][0]) * 10) / 10, home: Math.round(mean(D, o => o.parts[i][1]) * 10) / 10 }));
    const pl = propPlayersAny(sport, G, feed, K), f = st.el / (S.parts * S.len);
    const player_projections = pl.slice(0, 8).map(x => ({ player: nameOf(x.p), team: x.side, stats: hoops(sport) ? [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: x.pts, low: Math.round(x.pts * 0.5), high: Math.round(x.pts * 1.6) }, { stat: 'REB', value: x.reb || 0 }, { stat: 'AST', value: x.ast || 0 }]
      : sport === 'nhl' ? (x.goalie ? [{ stat: 'SV', value: 26, low: 18, high: 34 }] : [{ stat: 'G', value: Math.round((x.g || 0) / 30 * 100) / 100 }, { stat: 'A', value: Math.round(((x.pts || 0) - (x.g || 0)) / 30 * 100) / 100 }, { stat: 'SOG', value: 2.6, low: 0, high: 6 }])
      : [{ stat: 'SOT', value: x.fwd ? 1.1 : 0.6, low: 0, high: 3 }, { stat: 'G', value: x.fwd ? 0.35 : 0.15 }] }));
    const rec = { summary: `${fav} ${st.live ? 'should hold on' : 'are the pick'} — ${K.a} ${pa.toFixed(1)}-${ph.toFixed(1)} ${K.h} ${tag}.`,
      winner: { team: sport === 'soccer' && dr > Math.max(wA, wH) ? 'Draw' : fav, win_probability: pc(Math.max(wA, wH, sport === 'soccer' ? dr : 0)), projected_score: `${K.a} ${hoops(sport) ? Math.round(pa) : pa.toFixed(1)} - ${K.h} ${hoops(sport) ? Math.round(ph) : ph.toFixed(1)}` },
      projected_points: { away: Math.round(pa * 10) / 10, home: Math.round(ph * 10) / 10 }, player_projections, poll_picks: [], period_points,
      team_stats: sport === 'soccer' ? [{ team: K.a, stat: 'corners', value: 4.6, low: 2, high: 8 }, { team: K.h, stat: 'corners', value: 5.4, low: 2, high: 9 }] : sport === 'nhl' ? [{ team: K.a, stat: 'shots on goal', value: 28, low: 21, high: 36 }, { team: K.h, stat: 'shots on goal', value: 30, low: 22, high: 38 }] : [{ team: K.a, stat: 'threes', value: 7.5, low: 4, high: 12 }, { team: K.h, stat: 'threes', value: 8, low: 4, high: 12 }],
      market_reads: [{ market: sport === 'soccer' ? 'both teams to score' : 'overtime', team: 'game', probability: sport === 'soccer' ? pc(Pr(D, o => o.A > 0 && o.H > 0)) : 6, basis: 'stand-in' }], key_factors: ['stand-in'], risks: ['stand-in'] };
    void f; return rec;
  }
  if (kind !== 'picks') return null;
  const team_picks = [];
  const totNow = st.a0 + st.h0;
  // who wins
  if (sport === 'soccer') {
    const b3 = [[K.a, wA, K.a], [K.h, wH, K.h], ['Draw', dr, 'game']].sort((x, y) => y[1] - x[1])[0];
    team_picks.push(tp('Moneyline (3-way)', b3[0], b3[1], b3[2], 'score', pa - ph));
    const dc = [[`${K.a} or Draw`, wA + dr, K.a], [`${K.h} or Draw`, wH + dr, K.h]].sort((x, y) => y[1] - x[1])[0];
    team_picks.push(tp('Double Chance', dc[0], dc[1], dc[2], 'score', 0));
    const btts = Pr(D, o => o.A > 0 && o.H > 0); team_picks.push(tp('Both Teams To Score', btts >= 0.5 ? 'Yes' : 'No', Math.max(btts, 1 - btts), 'game', 'score', tot));
  } else team_picks.push(tp('Moneyline', fav, Math.max(wA, wH), fav, 'score', Math.abs(pa - ph)));
  // the spread / puck line
  if (hoops(sport)) { const L = half5(Math.max(0.5, Math.abs(pa - ph) - 2)), p = Pr(D, o => mar(o) > L), dog = favA ? K.h : K.a; team_picks.push(tp('Spread', `${fav} -${L}`, p, fav, 'score', Math.abs(pa - ph), { alt_pick: `${dog} +${L + 9}`, alt_confidence: pc(Pr(D, o => -mar(o) < L + 9)) })); }
  if (sport === 'nhl') { const dog = favA ? K.h : K.a, p = Pr(D, o => -mar(o) < 1.5); team_picks.push(tp('Puck Line', `${dog} +1.5`, p, dog, 'score', Math.abs(pa - ph))); }
  // the total: Real's line, and one well below (a total at 90%+)
  { const L = +G.overUnder || half5(tot), po = Pr(D, o => o.A + o.H > L), ov = po >= 0.5, step = hoops(sport) ? 10 : 1, alt = ov ? L - step : L + step;
    team_picks.push(tp(`Total ${unit}`, `${ov ? 'Over' : 'Under'} ${L}`, ov ? po : 1 - po, 'game', 'score', tot, { alt_pick: `${ov ? 'Over' : 'Under'} ${alt}`, alt_confidence: pc(ov ? Pr(D, o => o.A + o.H > alt) : Pr(D, o => o.A + o.H < alt)) }));
    const far = hoops(sport) ? half5(qtl(D.map(o => o.A + o.H), 0.08)) : Math.max(0.5, half5(qtl(D.map(o => o.A + o.H), 0.06)) - 1);
    if (far > totNow) team_picks.push(tp(`Total ${unit} (alternate)`, `Over ${far}`, Pr(D, o => o.A + o.H > far), 'game', 'score', tot)); }
  // each side's total
  for (const [k, fn, pr] of [[K.a, o => o.A, pa], [K.h, o => o.H, ph]]) { const L = hoops(sport) ? half5(pr - 6) : Math.max(0.5, half5(pr - 1.5)); if (L > (k === K.a ? st.a0 : st.h0)) team_picks.push(tp(`${k} Team Total`, `Over ${L}`, Pr(D, o => fn(o) > L), k, 'score', pr)); }
  // the first part
  if (st.partNow <= 1 && !st.fin) { const t1 = mean(D, o => o.parts[0][0] + o.parts[0][1]), L = hoops(sport) ? half5(t1 + 4) : Math.max(0.5, half5(t1)); team_picks.push(tp(`${S.part(0)} Total ${unit}`, `Under ${L}`, Pr(D, o => o.parts[0][0] + o.parts[0][1] < L), 'game', 'score', t1));
    const m1 = mean(D, o => o.parts[0][0] - o.parts[0][1]), s1 = m1 >= 0 ? K.a : K.h; if (hoops(sport)) team_picks.push(tp(`${S.part(0)} Winner`, s1, Pr(D, o => (s1 === K.a ? o.parts[0][0] > o.parts[0][1] : o.parts[0][1] > o.parts[0][0])), s1, 'score', Math.abs(m1))); }
  if (sport === 'nhl') { const ot = Pr(D, o => o.parts.reduce((s, x) => s + x[0], 0) === o.parts.reduce((s, x) => s + x[1], 0)); team_picks.push(tp('Game Goes to Overtime', ot >= 0.5 ? 'Yes' : 'No', Math.max(ot, 1 - ot), 'game', 'score', 0)); }
  if (hoops(sport)) { const m = favA; team_picks.push(tp(`${m ? K.a : K.h} Winning Margin 1-5`, 'No', Pr(D, o => !(mar(o) >= 1 && mar(o) <= 5)), fav, 'score', Math.abs(pa - ph))); }
  if (sport === 'soccer') { team_picks.push(tp('Total Corners', 'Over 7.5', 0.62, 'game', 'corners', 10)); team_picks.push(tp('Total Cards', 'Under 5.5', 0.66, 'game', 'cards', 4.2)); }
  if (sport === 'nhl') team_picks.push(tp('Total Shots on Goal', 'Over 52.5', 0.64, 'game', 'shots on goal', 58));
  // props
  const player_props = [];
  const f = st.el / (S.parts * S.len);
  const prop = (who, market, line, pick, proj, sd, extra = {}) => { const p = pick === 'over' ? Phi((proj - line) / sd) : Phi((line - proj) / sd), al = pick === 'over' ? Math.max(0.5, line - (sd > 3 ? 5 : 1)) : line + (sd > 3 ? 5 : 1), ap = pick === 'over' ? Phi((proj - al) / sd) : Phi((al - proj) / sd);
    player_props.push({ player: who, market, line: String(line), pick, projection: Math.round(proj * 10) / 10, confidence: Math.max(51, pc(p)), hit_rate: '6/10', alt_line: `${pick === 'over' ? 'Over' : 'Under'} ${al}`, alt_confidence: pc(ap), alt_hit_rate: '8/10', range_low: Math.max(0, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'stand-in', against: 'minutes', risk: 'MINUTES WATCH: stand-in', risk_clear: 70, still_open: true, rechecked: false, ...extra }); };
  for (const [i, x] of propPlayersAny(sport, G, feed, K).entries()) {
    const nm = nameOf(x.p), left = Math.max(0.03, 1 - f);
    if (hoops(sport)) { const L = half5(x.pts - (i % 2 ? 2 : 0.5)); prop(nm, 'Points', L, x.pts * 1.04 >= L ? 'over' : 'under', x.pts * 1.04, 5.5 * Math.sqrt(left)); if ((x.reb || 0) > 5) prop(nm, 'Rebounds', half5(x.reb - 1.5), 'over', x.reb, 2.4 * Math.sqrt(left)); if ((x.ast || 0) > 4) prop(nm, 'Assists', half5(x.ast - 1.5), 'over', x.ast, 2 * Math.sqrt(left)); }
    else if (sport === 'nhl') { if (x.goalie) prop(nm, 'Saves', 23.5, 'over', 27, 5); else { prop(nm, 'Shots on Goal', 1.5, 'over', 2.7, 1.3); prop(nm, 'Points', 0.5, (x.pts || 0) / 30 > 0.75 ? 'over' : 'under', (x.pts || 0) / 30 + 0.3, 0.6); } }
    else if (sport === 'soccer') { prop(nm, 'Shots on Target', 0.5, 'over', x.fwd ? 1.2 : 0.8, 0.7); if (x.fwd) prop(nm, 'Anytime Goalscorer', 0.5, 'under', 0.35, 0.45); }
  }
  return { team_picks, player_props };
}
function tennisStandIn(kind, G, feed, K, tag) {
  const ai = G.additionalInfo || {}, best = +ai.bestOf || 3, need = Math.ceil(best / 2), sa = +G.awayTeamScore || 0, sh = +G.homeTeamScore || 0, live = G.status !== 'scheduled' && !isFin(G);
  const rk = p => +((feed.players || []).find(x => x.id === p) || {}).primaryRanking || 50;
  const pSet = 0.5 + Math.max(-0.2, Math.min(0.2, (rk(G.homePlayerId) - rk(G.awayPlayerId)) / 100));
  const D = []; for (let k = 0; k < 3000; k++) { let a = live ? sa : 0, h = live ? sh : 0, games = 0; while (a < need && h < need) { const w = rnd() < pSet; const l = Math.floor(rnd() * 4); games += 4 + Math.min(3, l) + (l === 3 && rnd() < 0.5 ? 1 : 0); if (w) a++; else h++; } D.push({ a, h, games }); }
  const wA = Pr(D, o => o.a > o.h), fav = wA >= 0.5 ? K.a : K.h, sets = mean(D, o => o.a + o.h), games = mean(D, o => o.games);
  if (kind === 'reading') return { summary: `${fav} should win ${tag}.`, winner: { team: fav, win_probability: pc(Math.max(wA, 1 - wA)), projected_score: `${K.a} ${mean(D, o => o.a).toFixed(1)} - ${K.h} ${mean(D, o => o.h).toFixed(1)}` }, projected_points: { away: Math.round(mean(D, o => o.a) * 10) / 10, home: Math.round(mean(D, o => o.h) * 10) / 10 },
    player_projections: [], poll_picks: [], period_points: [], team_stats: [{ team: K.a, stat: 'games', value: Math.round(games / 2 * 10) / 10, low: 8, high: 22 }, { team: K.h, stat: 'games', value: Math.round(games / 2 * 10) / 10, low: 8, high: 22 }], market_reads: [], key_factors: ['stand-in'], risks: ['stand-in'] };
  const L = best - 0.5, po = Pr(D, o => o.a + o.h > L), GL = half5(games);
  return { team_picks: [tp('Match Winner', fav, Math.max(wA, 1 - wA), fav, 'score', sets), tp('Total Sets', `${po >= 0.5 ? 'Over' : 'Under'} ${L}`, Math.max(po, 1 - po), 'game', 'score', sets),
    tp('Total Games', `Over ${GL - 6}`, Pr(D, o => o.games > GL - 6), 'game', 'score', games)], player_props: [] };
}
const GRADE = { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] };
/** Which game a reading's briefing is about: its "# GAME" line — the keys (or the players' last names) and the start. */
function gameOfBriefing(txt) {
  const m = /# GAME[^\n]*\n([^\n]+)/.exec(txt); if (!m) return null; const line = m[1];
  const cands = planGames.filter(g => line.includes(new Date(g.start).toUTCString()));
  for (const g of cands) { if (g.sport === 'tennis') { const [a, h] = String(g.label).split(' v '); if (line.includes(a) && line.includes(h)) return g; continue; } const [a, h] = String(g.label).split(' @ '); if (line.includes(`(${a})`) && line.includes(`(${h})`)) return g; }
  return cands.length === 1 ? cands[0] : null;
}
/* ------------------------------------------------------------------ the late-news injections */
const INJ = (PLAN.inject || []).map(x => ({ ...x, t: Date.parse(x.at) }));
const injResolved = new Map();
function injFor(sport, id, t, feed) {
  const out = [];
  for (const x of INJ) { if (x.sport !== sport || +x.id !== +id || t < x.t) continue;
    const k = `${sport}:${id}:${x.player}`; let pid = injResolved.get(k);
    if (pid == null) { if (x.player === '*top') { const G = feed.game, K = keysOf(sport, G, feed), pl = propPlayersAny(sport, G, feed, K); pid = pl[0] ? pl[0].p.id : 0; } else { const p = (feed.players || []).find(p => p.lastName === x.player); pid = p ? p.id : 0; } injResolved.set(k, pid); }
    if (pid) out.push(pid); }
  return out;
}
/* ------------------------------------------------------------------ Real, answered here */
function dayListAt(sport, day, t) {
  const s = snapOf('daylists', `${sport}_${day}`, t); if (!s || !s.v) return { content: { games: [] } };
  const j = clone(s.v); const gs = (j.content && j.content.games) || [];
  for (let i = 0; i < gs.length; i++) { const x = gs[i]; if (Date.parse(x.dateTime) > t && x.status !== 'scheduled') gs[i] = preGame(x); }
  return j;
}
function teamFile(sport, tid, name) { const s = snapOf(`teams/${sport}_${tid}`, name, Infinity); return s ? s.v : null; }
function marketsFor(sport, id, t) {
  const p = standIn('picks', sport, id, t); if (!p) return { groups: [], markets: [] };
  let k = 0; const mk = (name, outs) => ({ id: ++k, displayName: name, marketType: 'X', outcomes: outs.map(([label, line]) => ({ label, formattedLine: line == null ? '' : String(line) })) });
  const ms = [];
  for (const x of p.team_picks) { const m = /^(Over|Under) ([\d.]+)$/.exec(x.pick), s = /^(\S+) ([+-][\d.]+)$/.exec(x.pick);
    if (m) ms.push(mk(x.market, [['Over', m[2]], ['Under', m[2]]])); else if (s) ms.push(mk(x.market, [[s[1], s[2]]])); else ms.push(mk(x.market, [[x.pick, null]])); }
  for (const x of p.player_props) ms.push(mk(`${x.player} ${x.market}`, [['Over', x.line], ['Under', x.line]]));
  return { groups: [], markets: ms };
}
function answerReal(tab, full, t) {
  const pth = full.split('?')[0]; let m;
  if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/(light|stats|players|posts|feed|plays|momentum|gamelineup|teamselect|shotchart|scorebook|situational-insight)$/.exec(pth))) {
    const id = +m[1], sp = m[2], what = m[3], S = gameAt(sp, id, t);
    if (!S) return {};
    if (what === 'light') return { game: S.G };
    if (what === 'stats') return S.stats || {};
    if (what === 'players') return { players: S.feed.players || [] };
    if (what === 'posts') return { posts: S.feed.posts || [] };
    if (what === 'feed') return /[?&]x=1/.test(full) ? { game: S.G } : S.feed;
    if (what === 'plays') return { plays: (S.feed.plays || []).slice(0, 15) };
    return {};
  }
  if ((m = /^\/home\/(\w+)\/day\/next$/.exec(pth))) { tab.dayReads++; return dayListAt(m[1], (/[?&]day=([\d-]+)/.exec(full) || [])[1], t); }
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/recentgames$/.exec(pth))) { const sf = teamFile(m[2], m[1], 'seasonfeed'); return { games: ((sf && sf.games) || []).filter(g => isFin(g)).slice(0, 12) }; }
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/(seasonfeed|schedule)$/.exec(pth))) return teamFile(m[2], m[1], m[3]) || {};
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)$/.exec(pth))) return teamFile(m[2], m[1], 'team') || {};
  if ((m = /^\/players\/(\d+)\/sport\/tennis(\/seasonfeed)?$/.exec(pth))) { const s = snapOf(`players/tennis_${m[1]}`, m[2] ? 'seasonfeed' : 'player', Infinity); return s ? s.v : (m[2] ? { playerBoxScores: [] } : {}); }
  if (/^\/players\/\d+\/sport\/\w+\/seasonfeed$/.test(pth)) return { playerBoxScores: [] };
  if ((m = /^\/polls\/(\d+)$/.exec(pth))) return {};
  if (/^\/tags\/(\d+)\/sport\/\w+\/info$/.test(pth)) { const id = +/\/tags\/(\d+)/.exec(pth)[1]; return { tag: { id, label: 'Tag ' + id, hashTag: 'tag' + id }, count: 100 }; }
  if (/^\/odds\/markets$/.test(pth)) { const q = new URLSearchParams(full.split('?')[1] || ''); return marketsFor(q.get('sport'), +q.get('gameId'), t); }
  if (/^\/comments\//.test(pth)) return { comments: [] };
  if (/^\/livefeed\//.test(pth)) return { plays: [] };
  tab.unknown[pth.replace(/\d+/g, '#')] = (tab.unknown[pth.replace(/\d+/g, '#')] || 0) + 1;
  return {};
}
/* ------------------------------------------------------------------ one tab a list */
const ROOT = 'document.getElementById("real-predictor")?.shadowRoot';
function initJs(tab) {
  const off = tab.off || 0;
  return `(() => {
    ${off ? `const RD = Date, OFF = ${off}; class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() - OFF); else super(...a); } static now() { return RD.now() - OFF; } } D.UTC = RD.UTC; D.parse = RD.parse; window.Date = D;` : ''}
    try { Object.defineProperty(document, 'hidden', { get: () => false }); Object.defineProperty(document, 'visibilityState', { get: () => 'visible' }); document.hasFocus = () => true; } catch (e) {}
    window.__store = ${JSON.stringify(tab.store)};
    const put = (k, v) => { try { window.__gmSet(k, v === undefined ? null : JSON.stringify(v)); } catch (e) {} };
    window.GM_getValue = (k, d) => (k in window.__store ? JSON.parse(JSON.stringify(window.__store[k])) : d);
    window.GM_setValue = (k, v) => { window.__store[k] = JSON.parse(JSON.stringify(v)); put(k, v); };
    window.GM_deleteValue = k => { delete window.__store[k]; try { window.__gmDel(k); } catch (e) {} };
    window.GM_listValues = () => Object.keys(window.__store); window.unsafeWindow = window; window.GM_setClipboard = () => {}; window.GM_notification = () => {};
    window.GM_info = { script: { version: '${VERSION}' } };
    window.GM_xmlhttpRequest = o => {
      if (!/^https:\\/\\/api\\.anthropic\\.com\\//.test(o.url || '')) { setTimeout(() => o.onerror && o.onerror({ status: 0, error: 'offline in harness' }), 50); return { abort() {} }; }
      let body = {}; try { body = JSON.parse(o.data); } catch (e) {}
      const sys = String(Array.isArray(body.system) ? body.system.map(x => x.text || '').join(' ') : body.system || '');
      const msg = (body.messages || []).map(m => typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(' ')).join(' ');
      let ab = false;
      window.__claudeAns(sys, msg).then(txt => setTimeout(() => { if (!ab) o.onload({ status: 200, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 20000, output_tokens: 5000 }, content: [{ type: 'text', text: txt }] }) }); }, 400));
      return { abort() { ab = true; o.onabort && o.onabort(); } };
    };
  })();`;
}
const tabs = [];
async function openTab(L) {
  const dir = path.join(OUT, `list${L.n}`); fs.mkdirSync(dir, { recursive: true });
  const SF = path.join(dir, 'store.json');
  const tab = { n: L.n, L, dir, store: fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : null, claude: [], errs: [], real: [], aborted: new Set(), unknown: {}, dayReads: 0, step: 0, notes: [] };
  if (!tab.store) tab.store = { settings: { apiKey: 'sk-ant-standin-000', model: 'claude-sonnet-5-5', auto: false, together: false, learnAuto: false, deep: true, dailyBudget: 200, open: true, pinned: true, minConf: 60, learn: true, lateNews: true, alerts: false } };
  const sd = fs.readdirSync(dir).filter(d => /^step\d+$/.test(d)).sort(); tab.step = sd.length ? +sd.pop().slice(4) + 1 : 0;
  tab.seeding = !!(SEED_AT && !fs.existsSync(path.join(dir, 'step00')));
  tab.off = tab.seeding ? Date.now() - SEED_AT : 0;
  const scr = L.screen ? L.screen.split(':') : [L.games[L.games.length - 1].sport, String(L.games[L.games.length - 1].id)];
  tab.screen = { sport: scr[0], id: +scr[1] };
  tab.browser = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: CHROME });
  await launchPage(tab);
  tabs.push(tab); return tab;
}
const vnow = tab => Date.now() - (tab.off || 0);
async function launchPage(tab) {
  const p = tab.page = await tab.browser.newPage(); await p.setViewport({ width: 1400, height: 1100 }); await p.emulateTimezone(TZ_PAGE);
  p.on('pageerror', e => tab.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await p.exposeFunction('__gmSet', (k, v) => { tab.store[k] = v == null ? null : JSON.parse(v); tab.dirty = true; });
  await p.exposeFunction('__gmDel', k => { delete tab.store[k]; tab.dirty = true; });
  await p.exposeFunction('__claudeAns', (sys, msg) => {
    const t = vnow(tab); let o = null, what = sys.slice(0, 24), g = null;
    try {
      if (/^You are a sharp/.test(sys)) { g = gameOfBriefing(msg); o = g ? standIn('reading', g.sport, g.id, t) : null; what = 'reading'; }
      else if (/^You turn a finished/.test(sys)) { const m = /\(stand-in · (\w+):(\d+)\)/.exec(msg); g = m ? { sport: m[1], id: +m[2] } : null; o = g ? standIn('picks', g.sport, g.id, t) : null; what = 'picks'; }
      else if (/^You review your own/.test(sys)) { o = GRADE; what = 'review'; }
    } catch (e) { tab.notes.push(`stand-in failed: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); }
    tab.claude.push(`${what}${g ? ' ' + gameKey(g) : ''}`);
    if (!o) { tab.notes.push(`stand-in had no answer for ${what} (${sys.slice(0, 40)})`); o = what === 'picks' ? { team_picks: [], player_props: [] } : { picks: [] }; }
    return JSON.stringify(o);
  });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) {
      const S = gameAt(tab.screen.sport, tab.screen.id, vnow(tab)), G = S && S.G, K = G ? keysOf(tab.screen.sport, G, S.feed) : { an: 'Away', hn: 'Home' };
      const title = `${K.an} vs ${K.hn} Predictions, Odds & Preview - Dec 12, 2026 | Real Sports App`;
      return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>${title}</title></head><body style="background:#000;color:#ddd"><h1>game</h1><script>const appFetch=window.fetch; const H={'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}; setTimeout(()=>appFetch('https://web.realapp.com/games/${tab.screen.id}/sport/${tab.screen.sport}/feed?x=1',{headers:H}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:H}),45000);</script></body></html>` });
    }
    if (!u.startsWith('https://web.realapp.com/')) { if (!u.startsWith('data:') && !u.startsWith('blob:')) tab.aborted.add(u.slice(0, 60)); return r.abort(); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    const full = u.replace('https://web.realapp.com', '');
    if (r.method() !== 'GET') { tab.real.push(r.method() + ' ' + full); return r.respond({ status: 405, headers: cors, body: '{}' }); }
    tab.gets = (tab.gets || 0) + 1;
    let body = {}; try { body = answerReal(tab, full, vnow(tab)); } catch (e) { tab.notes.push('answer failed ' + full + ': ' + e.message); }
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) }).catch(() => {});
  });
  tab.initId = (await p.evaluateOnNewDocument(initJs(tab))).identifier;
  await p.evaluateOnNewDocument(script);
  const S = planGames.find(g => g.sport === tab.screen.sport && +g.id === tab.screen.id);
  await p.goto((S && S.page) || `https://www.realapp.com/gl${tab.screen.id}`).catch(e => log(`list ${tab.n}: goto ${e.message}`));
}
/* the panel, read and pressed */
const ev = (tab, fn, ...a) => tab.page.evaluate(fn, ...a);
const look = tab => ev(tab, () => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n') : ''; });
const q = (tab, sel) => ev(tab, s => { const r = document.getElementById('real-predictor')?.shadowRoot; return !!(r && r.querySelector(s)); }, sel);
const click = (tab, sel) => ev(tab, s => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector(s); if (b) { b.click(); return true; } return false; }, sel);
const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(500); } return false; };
const back = tab => ev(tab, () => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back|Close)\b/.test((x.innerText || '').trim()) && x.offsetParent); if (b) { b.click(); return true; } return false; });
async function buildList(tab) {
  const L = tab.L;
  if (!await until(() => q(tab, '[data-act="pickHead"]'), 60000)) { log(`list ${tab.n}: no 🎯 in the panel`); return false; }
  await click(tab, '[data-act="pickHead"]'); await sleep(1500);
  const sports = [...new Set(L.games.map(g => g.sport))];
  for (const sp of sports) {
    await click(tab, `[data-act="pickSport"][data-s="${sp}"]`);
    const gs = L.games.filter(g => g.sport === sp);
    const ok = await until(() => q(tab, `[data-act="pickTog"][data-k="${sp}:${gs[0].id}"]`), 60000);
    if (!ok) log(`list ${tab.n}: ${sp}'s day list shows no ${gs[0].id}: ${(await look(tab)).replace(/\s+/g, ' ').slice(0, 300)}`);
    for (const g of gs) { const did = await click(tab, `[data-act="pickTog"][data-k="${sp}:${g.id}"]`); if (!did) log(`list ${tab.n}: could not pick ${sp}:${g.id} ${g.label}`); await sleep(250); }
  }
  const picker = await look(tab); fs.writeFileSync(path.join(tab.dir, 'picker-at-build.txt'), picker);
  await click(tab, '[data-act="pickRead"]'); await sleep(1500);
  if (L.kind !== 'team') { await click(tab, `[data-act="multiKind"][data-k="${L.kind}"]`); await sleep(800); }
  log(`list ${tab.n}: built — ${(await look(tab)).replace(/\s+/g, ' ').slice(0, 160)}`);
  return true;
}
const readCount = tab => tab.L.games.filter(g => { const p = tab.store[`pred:${g.sport}:${g.id}`]; return p && p.kind === 'pre' && !p.live; }).length; // (the pre-game slot: pred:{sport}:{id})
async function openList(tab) {
  if (await q(tab, '.wrap [data-act="multiClose"]')) return true;
  for (let k = 0; k < 4 && !(await q(tab, '[data-act="pickHead"]')); k++) { await back(tab); await sleep(800); }
  await click(tab, '[data-act="pickHead"]'); await sleep(1200);
  const id = (tab.store.multi && tab.store.multi.sets || [])[0]?.id;
  if (id && await click(tab, `[data-act="multiOpen"][data-id="${id}"]`)) { await sleep(1200); return true; }
  return click(tab, '[data-act="multiOpen"]');
}
async function saveStore(tab) { const f = path.join(tab.dir, 'store.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(tab.store)); fs.renameSync(f + '.tmp', f); tab.dirty = false; }
async function reloadReal(tab) {
  await saveStore(tab); tab.seeding = false; tab.off = 0;
  await tab.page.close().catch(() => {}); await launchPage(tab);
  await until(() => q(tab, '[data-act="pickHead"]'), 60000); await sleep(3000);
  await openList(tab);
}
/* the dumps */
async function dumpTab(tab, note) {
  const d = path.join(tab.dir, `step${String(tab.step).padStart(2, '0')}`); fs.mkdirSync(d, { recursive: true });
  const views = {};
  try {
    await openList(tab); await sleep(800);
    const kind0 = (tab.store.multi && tab.store.multi.sets || []).find(s => s)?.kind || 'team';
    views[`LIST (${kind0})`] = await look(tab);
    if (await click(tab, '[data-act="multiAlt"]')) { await sleep(800); views['LIST — alt lines open'] = await look(tab); await click(tab, '[data-act="multiAlt"]'); await sleep(500); }
    for (const k of ['team', 'props', 'both'].filter(k => k !== kind0)) { if (await click(tab, `[data-act="multiKind"][data-k="${k}"]`)) { await sleep(800); views[`LIST as ${k} (switched for the dump, then back)`] = await look(tab); } }
    await click(tab, `[data-act="multiKind"][data-k="${kind0}"]`); await sleep(600);
    if (await click(tab, '[data-act="multiEdit"]')) { await sleep(1500); views['PICKER (Edit games)'] = await look(tab); await back(tab); await sleep(800); await openList(tab); }
    await tab.page.screenshot({ path: path.join(d, 'shot.png') }).catch(() => {});
    await click(tab, '[data-act="multiClose"]'); await sleep(800);
    views['GAME ON SCREEN'] = await look(tab);
    if (await click(tab, '[data-act="record"]')) { await sleep(1200); views['RECORD 📈'] = await look(tab); await back(tab); await sleep(600); }
    if (await click(tab, '[data-act="diag"]')) { await sleep(1200); views['DIAG 🔧 (panel)'] = await look(tab); await back(tab); await sleep(600); }
    await openList(tab);
  } catch (e) { views.HARNESS_ERROR = String(e && e.stack || e); }
  await saveStore(tab);
  const now = Date.now(), lines = tab.L.games.map(g => { const S = gameAt(g.sport, g.id, vnow(tab)); return S ? `${gameKey(g).padEnd(18)} ${g.label.padEnd(24)} ${String(S.G.status).padEnd(11)} ${S.G.periodName || ''} ${S.G.timeRemainingMinutes ?? ''}:${S.G.timeRemainingSeconds ?? ''} ${S.G.awayTeamScore ?? '-'}-${S.G.homeTeamScore ?? '-'}${S.pre ? ' (served as before its start)' : ''}` : `${gameKey(g)} no snapshot`; });
  const head = `LIST ${tab.n} (${tab.L.kind}) step ${tab.step} · ${note} · page clock ${new Date(vnow(tab)).toISOString()} · dumped ${new Date(now).toISOString()}\n` +
    `script ${VERSION} · Claude calls ${tab.claude.length} (last: ${tab.claude.slice(-6).join(' | ')}) · GETs served ${tab.gets || 0} · day lists ${tab.dayReads}\n` +
    `page errors: ${tab.errs.slice(-10).join(' || ') || 'none'}\nnon-GET to Real: ${tab.real.join(', ') || 'none'}\naborted (outside hosts): ${[...tab.aborted].join(', ') || 'none'}\nunknown endpoints (answered {}): ${JSON.stringify(tab.unknown)}\nharness notes: ${tab.notes.slice(-10).join(' || ') || 'none'}\n` +
    `injected (served Out by the harness): ${INJ.filter(x => tab.L.games.some(g => g.sport === x.sport && +g.id === +x.id)).map(x => `${x.sport}:${x.id} ${x.player} from ${x.at}`).join('; ') || 'none'}\n\nGAMES (as served now)\n${lines.join('\n')}\n`;
  const txt = head + Object.entries(views).map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
  fs.writeFileSync(path.join(d, 'panel.txt'), txt);
  fs.copyFileSync(path.join(tab.dir, 'store.json'), path.join(d, 'store.json'));
  let diag = '(diagtxt unavailable)'; try { if (loadScriptFns) { const S = loadScriptFns(['diagReport'], tab.store); diag = S.diagReport(); } } catch (e) { diag = 'diagReport failed: ' + e.message; }
  fs.writeFileSync(path.join(d, 'diag.txt'), diag);
  // older steps keep their store gzipped
  for (const o of fs.readdirSync(tab.dir).filter(x => /^step\d+$/.test(x) && x !== path.basename(d))) { const f = path.join(tab.dir, o, 'store.json'); if (fs.existsSync(f)) { fs.writeFileSync(f + '.gz', zlib.gzipSync(fs.readFileSync(f))); fs.unlinkSync(f); } }
  const odd = txt.match(/.{0,50}(undefined|NaN|\[object Object\]|Infinity).{0,30}/g) || [];
  log(`list ${tab.n} step ${tab.step}: views ${Object.keys(views).length} · claude ${tab.claude.length} · errors ${tab.errs.length} · odd ${odd.length}${odd.length ? ' ' + odd.slice(0, 2).join(' ;; ') : ''}`);
  tab.step++;
}
function writeStatus(round) {
  const out = [`STATUS ${new Date().toISOString()} · collector round ${round}`];
  try { const nt = fs.readFileSync(path.join(OUT, 'STATUS-NOTE.txt'), 'utf8').trim(); if (nt) out.push(nt); } catch { /* no note */ }
  for (const tab of tabs) {
    out.push(`\nLIST ${tab.n} (${tab.L.kind}) — next step ${tab.step}${tab.seeding ? ' (seeding: page clock ' + new Date(vnow(tab)).toISOString() + ')' : ''} · read ${readCount(tab)}/${tab.L.games.length} · Claude calls ${tab.claude.length} · page errors ${tab.errs.length}`);
    for (const g of tab.L.games) { const S = gameAt(g.sport, g.id, vnow(tab)); out.push(`  ${gameKey(g).padEnd(18)} ${g.label.padEnd(24)} start ${g.start.slice(11, 16)}Z  ${S ? `${S.G.status} ${S.G.periodName || ''} ${S.G.awayTeamScore ?? '-'}-${S.G.homeTeamScore ?? '-'}` : 'no snapshot'}`); }
  }
  fs.writeFileSync(path.join(OUT, 'STATUS.txt'), out.join('\n') + '\n');
}
const roundNow = () => { try { return +fs.readFileSync(path.join(WORK, 'collect-round'), 'utf8'); } catch { return -1; } };
const allFinal = () => planGames.filter(g => LISTS.includes(PLAN.lists.find(l => l.games.includes(g)).n)).every(g => { const S = gameAt(g.sport, g.id, Date.now()); return S && S.fin; });
let stopping = false;
process.on('SIGTERM', async () => { if (stopping) return; stopping = true; log('SIGTERM — saving the stores'); for (const t of tabs) { try { await saveStore(t); await t.browser.close(); } catch {} } process.exit(0); });
(async () => {
  log(`gameslist: lists ${LISTS.join(',')} · script ${VERSION} · seed ${SEED_AT ? new Date(SEED_AT).toISOString() : 'none'}`);
  for (const n of LISTS) { const L = PLAN.lists.find(l => l.n === n); await openTab(L); await sleep(2000); }
  setInterval(() => { for (const t of tabs) if (t.dirty) saveStore(t).catch(() => {}); }, 30000);
  // build the lists that are new
  await Promise.all(tabs.map(async tab => { if (tab.store.multi && tab.store.multi.sets && tab.store.multi.sets.length) { await until(() => q(tab, '[data-act="pickHead"]'), 60000); await sleep(3000); return openList(tab); } return buildList(tab); }));
  // the seed: wait for the readings, then the real clock
  await Promise.all(tabs.filter(t => t.seeding).map(async tab => {
    const t0 = Date.now(); let lastN = -1;
    while (Date.now() - t0 < SEED_MAX) { const n = readCount(tab); if (n !== lastN) { log(`list ${tab.n}: ${n}/${tab.L.games.length} read (page clock ${new Date(vnow(tab)).toISOString().slice(11, 16)}Z)`); lastN = n; } if (n >= tab.L.games.length) break; await sleep(10000); writeStatus(roundNow()); }
    await sleep(20000); await dumpTab(tab, 'seed — read before the starts, on the page clock set back');
    await reloadReal(tab); log(`list ${tab.n}: on the real clock now`);
  }));
  let lastRound = -1, finAt = 0;
  for (;;) {
    if (fs.existsSync(path.join(OUT, 'stop-gl'))) { for (const tab of tabs) await dumpTab(tab, 'last step — stopped (stop-gl)'); writeStatus(roundNow()); break; }
    const r = roundNow();
    if (r !== lastRound) {
      lastRound = r; writeStatus(r);
      await sleep(SETTLE);
      for (const tab of tabs) await dumpTab(tab, `collector round ${r}`);
      writeStatus(r);
      if (!fs.existsSync(path.join(OUT, 'DUMPS-READY')) && tabs.every(t => fs.existsSync(path.join(t.dir, 'step00')))) fs.writeFileSync(path.join(OUT, 'DUMPS-READY'), new Date().toISOString() + '\n');
      if (allFinal()) { if (!finAt) { finAt = Date.now(); log('every game final — the reviews from here'); } }
    }
    if (finAt && Date.now() - finAt > FINAL_EXTRA) { for (const tab of tabs) await dumpTab(tab, 'after the last final + reviews'); break; }
    await sleep(10000);
  }
  for (const tab of tabs) { await saveStore(tab); await tab.browser.close().catch(() => {}); }
  log('gameslist: done');
})().catch(e => { log('GAMESLIST CRASH ' + (e && e.stack || e)); process.exit(1); });
